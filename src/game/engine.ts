import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createGameTextures, type GameTextureSet } from './textures.ts';
import { createCharacterRig, type CharacterRig } from './character.ts';
import { buildStageLevel, type StageLevel } from './level.ts';
import {
  getDifficultyConfig,
  getStageDef,
  getTimeLimitSec,
  type ChallengeMode,
  type DifficultyId,
  type StageId,
} from './stages.ts';
import { ParticlePool } from './particles.ts';
import { SoundFX } from './audio.ts';
import { TeamVisualsManager, type LinkedPlayerPos } from './teamPhysics.ts';
import type {
  CharacterAppearance,
  ControlInputState,
  GameScreen,
  HudSnapshot,
  MirrorTeamState,
  PlayerAnimState,
  PlayerNetState,
  QualityPreset,
  TeamId,
} from './types.ts';

interface RemoteAvatar {
  rig: CharacterRig;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetRotY: number;
  anim: PlayerAnimState;
  progress: number;
  name: string;
  teamId?: TeamId | null;
  chainOrder?: number;
  finished?: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFinish: (finishTimeMs: number, bonusCollected: number) => void;
  onFail?: (reason: 'time_up' | 'out_of_lives') => void;
  onNetworkSendState: (state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    vx: number;
    vy: number;
    vz: number;
    anim: PlayerAnimState;
    progress: number;
  }) => void;
  onWebGLContextLost?: () => void;
  getServerTimeMs?: () => number;
}

const GRAVITY = 28;
const MOVE_SPEED = 10.6;
const AIR_CONTROL = 0.72;
const JUMP_VELOCITY = 12.2;
const DOUBLE_JUMP_VELOCITY = 10.6;
const DASH_SPEED = 19.5;
const DASH_DURATION = 0.24;
const DASH_COOLDOWN = 1.5;
const COYOTE_TIME = 0.13;
const JUMP_BUFFER = 0.14;
const PLAYER_RADIUS = 0.56;
const PLAYER_HEIGHT = 1.72;

const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class QafzatGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private qualityPreset: QualityPreset = 'medium';
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private textures: GameTextureSet;
  private level: StageLevel;
  private stageId: StageId = 'hammers_hell';
  private difficulty: DifficultyId = 'medium';
  private mode: ChallengeMode = 'race';
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private weatherPoints: THREE.Points | null = null;
  private particles: ParticlePool;
  private teamVisuals: TeamVisualsManager;
  public readonly audio = new SoundFX();

  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private simTime = 0;
  private syncRaceStartedAtMs: number | null = null;

  private screen: GameScreen = 'menu';
  private elapsedMs = 0;
  private timeBonusMs = 0;
  private hitstopTimer = 0;
  private hudEmitAccum = 0;
  private netEmitAccum = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private isMultiplayer = false;

  private playerRig: CharacterRig;
  private px = 0;
  private py = 0;
  private pz = 2;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private rotY = 0;
  private grounded = true;
  private onIce = false;
  private boostTimer = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpsRemaining = 2;
  private doubleJumpAnimTimer = 0;
  private dashTimer = 0;
  private rollAnimTimer = 0;
  private dashCooldown = 0;
  private stumbleTimer = 0;
  private knockbackTimer = 0;
  private landAnimTimer = 0;
  private footstepAccum = 0;
  private lastSurface: 'tile' | 'ice' | 'metal' | 'basalt' = 'tile';
  private squashY = 1;
  private lastGroundY = 0;
  private anim: PlayerAnimState = 'idle';
  private dustAccum = 0;

  private checkpointIndex = 0;
  private respawnX = 0;
  private respawnY = 0.5;
  private respawnZ = 2;
  private finished = false;
  private failedReason: 'time_up' | 'out_of_lives' | null = null;
  private finishTimeMs: number | null = null;
  private bonusCollected = 0;
  private livesRemaining: number | null = null;
  private maxLives: number | null = null;
  private confettiTimer = 0;

  private camYaw = 0;
  private camPitch = 0.34;
  private camSensitivity = 1.0;
  private shakeIntensity = 0;
  private isDraggingCam = false;
  private dragPointerId: number | null = null;
  private lastDragX = 0;
  private lastDragY = 0;
  private resizeObserver: ResizeObserver | null = null;

  private keys = new Set<string>();
  public touchInput: ControlInputState = {
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    jumpJustPressed: false,
    dashJustPressed: false,
    cameraYawDelta: 0,
  };
  private keyJumpJustPressed = false;
  private keyDashJustPressed = false;

  private remoteAvatars = new Map<string, RemoteAvatar>();
  private selfPlayerId: string | null = null;
  private selfTeamId: TeamId | null = null;
  private selfChainOrder = 0;
  private serverMirrorStates: Record<TeamId, MirrorTeamState> | undefined = undefined;
  private lastMirrorTiltDeg: number | null = null;
  private lastChainTensionRatio: number | null = null;
  private teamForceX = 0;
  private teamForceY = 0;
  private teamForceZ = 0;

  constructor(container: HTMLElement, appearance: CharacterAppearance, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createGameTextures(maxAniso);

    // Rich twilight stadium sky + matching royal-indigo horizon fog
    this.scene.background = this.textures.skyDome;
    this.scene.fog = new THREE.Fog('#2f2a57', 78, 225);

    // Wide 16:9 landscape camera showing more of the race track & surrounding hazards
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 380);
    this.camera.position.set(0, 8.2, 14.5);

    // Balanced warm sunset key + cool royal-blue hemisphere fill + violet-gold rim
    this.hemiLight = new THREE.HemisphereLight(0x8899ff, 0x3b234d, 0.92);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffddb0, 1.85);
    this.keyLight.position.set(18, 32, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 96;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.65);
    this.rimLight.position.set(-18, 16, -42);
    this.scene.add(this.rimLight);

    const backAccent = new THREE.DirectionalLight(0xf97316, 0.45);
    backAccent.position.set(20, 8, -120);
    this.scene.add(backAccent);

    this.level = buildStageLevel(this.scene, this.textures, this.stageId, this.difficulty);
    this.applyStageAtmosphere();
    this.particles = new ParticlePool(this.scene, 180);
    this.playerRig = createCharacterRig(appearance, this.textures.contactShadow);
    this.scene.add(this.playerRig.root);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.teamVisuals = new TeamVisualsManager(this.scene);
    _currentLookAt.set(0, 1.5, -2);

    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.28, // restrained crisp strength
        0.36,
        0.88 // high threshold: only lanterns, beacons, boosts & sparks glow
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
      this.renderer.compile(this.scene, this.camera);
    }

    this.setQualityPreset('medium');
    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    canvas.addEventListener('pointermove', this.onCanvasPointerMove);
    canvas.addEventListener('pointerup', this.onCanvasPointerUp);
    canvas.addEventListener('pointercancel', this.onCanvasPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onResize = (): void => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    this.bloomPass?.resolution.set(width, height);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    this.audio.unlock();
    const code = e.code;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!this.keys.has(code)) {
      if (code === 'Space') this.keyJumpJustPressed = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyF') {
        this.keyDashJustPressed = true;
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.touchInput.moveX = 0;
    this.touchInput.moveY = 0;
    this.touchInput.jumpHeld = false;
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.screen !== 'playing') return;
    if (e.button === 0 || e.button === 2 || e.pointerType === 'touch') {
      this.isDraggingCam = true;
      this.dragPointerId = e.pointerId;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    }
  };

  private onCanvasPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingCam || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.camYaw -= dx * 0.0052 * this.camSensitivity;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + dy * 0.0038 * this.camSensitivity,
      0.14,
      0.72
    );
  };

  private onCanvasPointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.dragPointerId) {
      this.isDraggingCam = false;
      this.dragPointerId = null;
    }
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    if (screen === 'playing') {
      this.audio.unlock();
      this.audio.startStageMusic(this.stageId);
    } else if (screen === 'menu' || screen === 'lobby' || screen === 'paused' || screen === 'finished') {
      this.audio.stopMusic();
    }
  }

  public setQualityPreset(preset: QualityPreset): void {
    this.qualityPreset = preset;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
      if (this.bloomPass) this.bloomPass.enabled = false;
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    let effectiveDpr = 1;
    if (preset === 'low') {
      effectiveDpr = 1;
      this.renderer.shadowMap.enabled = false;
      this.keyLight.castShadow = false;
    } else if (preset === 'medium') {
      effectiveDpr = Math.min(dpr, 1.5);
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 1024) {
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
      this.renderer.shadowMap.needsUpdate = true;
    } else {
      effectiveDpr = Math.min(dpr, 2);
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      if (this.keyLight.shadow.mapSize.x !== 2048) {
        this.keyLight.shadow.mapSize.set(2048, 2048);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.setPixelRatio(effectiveDpr);
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    if (this.bloomPass) {
      this.bloomPass.enabled = preset === 'high';
      this.bloomPass.resolution.set(w, h);
    }
    if (this.composer) {
      this.composer.setPixelRatio(effectiveDpr);
      this.composer.setSize(w, h);
    }
  }

  public setMultiplayerMode(enabled: boolean): void {
    this.isMultiplayer = enabled;
  }

  public setAppearance(appearance: CharacterAppearance): void {
    this.playerRig.setAppearance(appearance);
  }

  public setCameraSensitivity(val: number): void {
    this.camSensitivity = THREE.MathUtils.clamp(val, 0.5, 1.8);
  }

  public triggerJump(): void {
    this.audio.unlock();
    this.touchInput.jumpJustPressed = true;
    this.touchInput.jumpHeld = true;
  }

  public releaseJump(): void {
    this.touchInput.jumpHeld = false;
  }

  public triggerDash(): void {
    this.audio.unlock();
    this.touchInput.dashJustPressed = true;
  }

  private clearWeather(): void {
    if (this.weatherPoints) {
      this.weatherPoints.geometry.dispose();
      (this.weatherPoints.material as THREE.Material).dispose();
      this.scene.remove(this.weatherPoints);
      this.weatherPoints = null;
    }
  }

  private applyStageAtmosphere(): void {
    const def = this.level.def;
    this.scene.fog = new THREE.Fog(def.fogColor, def.fogNear, def.fogFar);
    this.hemiLight.color.setHex(def.hemiSky);
    this.hemiLight.groundColor.setHex(def.hemiGround);
    this.keyLight.color.setHex(def.keyColor);
    this.keyLight.intensity = def.keyIntensity;
    this.rimLight.color.setHex(def.rimColor);

    this.clearWeather();
    if (def.weather === 'snow' || def.weather === 'embers') {
      const count = 150; // lightweight Android-friendly particle budget
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 44;
        positions[i * 3 + 1] = Math.random() * 22 - 4;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 52;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: def.weather === 'snow' ? 0xe0f2fe : 0xf97316,
        size: def.weather === 'snow' ? 0.34 : 0.28,
        transparent: true,
        opacity: def.weather === 'snow' ? 0.72 : 0.85,
        depthWrite: false,
      });
      this.weatherPoints = new THREE.Points(geo, mat);
      this.scene.add(this.weatherPoints);
    }
  }

  public loadStage(stageId: StageId, difficulty: DifficultyId, mode: ChallengeMode): void {
    const changed = this.stageId !== stageId || this.difficulty !== difficulty;
    this.stageId = stageId;
    this.difficulty = difficulty;
    this.mode = mode;

    if (changed) {
      this.teamVisuals.clear();
      this.level.dispose();
      this.level = buildStageLevel(this.scene, this.textures, stageId, difficulty);
      this.applyStageAtmosphere();
    }
    this.resetRace(0, this.level.startZ);
    if (this.screen === 'playing') {
      this.audio.startStageMusic(stageId);
    }
  }

  public setMirrorStates(states: Record<TeamId, MirrorTeamState> | undefined): void {
    this.serverMirrorStates = states;
  }

  public setSelfTeamInfo(selfId: string | null, teamId: TeamId | null, chainOrder = 0): void {
    this.selfPlayerId = selfId;
    this.selfTeamId = teamId;
    this.selfChainOrder = chainOrder;
  }

  public setSyncRaceStart(raceStartedAtMs: number | null): void {
    this.syncRaceStartedAtMs = raceStartedAtMs;
  }

  public resetRace(spawnX = 0, spawnZ?: number): void {
    const def = this.level.def;
    const diff = getDifficultyConfig(this.difficulty);
    const sz = spawnZ ?? def.startZ;
    this.level.resetDynamicState();
    this.px = spawnX;
    this.py = def.startY + 0.05;
    this.pz = sz;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.rotY = 0;
    this.camYaw = 0;
    this.camPitch = def.finishType === 'height' ? 0.38 : 0.34;
    this.grounded = true;
    this.onIce = false;
    this.boostTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsRemaining = 2;
    this.doubleJumpAnimTimer = 0;
    this.dashTimer = 0;
    this.rollAnimTimer = 0;
    this.dashCooldown = 0;
    this.stumbleTimer = 0;
    this.knockbackTimer = 0;
    this.landAnimTimer = 0;
    this.footstepAccum = 0;
    this.lastSurface = this.stageId === 'ice_race' ? 'ice' : this.stageId === 'volcano_fire' ? 'basalt' : 'tile';
    this.squashY = 1;
    this.lastGroundY = def.startY;
    this.elapsedMs = 0;
    this.timeBonusMs = 0;
    this.checkpointIndex = 0;
    this.respawnX = spawnX;
    this.respawnY = def.startY + 0.6;
    this.respawnZ = sz;
    this.finished = false;
    this.failedReason = null;
    this.finishTimeMs = null;
    this.bonusCollected = 0;
    this.maxLives = this.mode === 'survival' ? diff.lives : null;
    this.livesRemaining = this.maxLives;
    this.anim = 'idle';
    this.bannerText = null;
    this.bannerTimer = 0;
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.rotY;
    this.emitHud();
  }

  public showBanner(text: string, duration = 1.6): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  public syncRemotePlayers(players: PlayerNetState[], selfId: string | null): void {
    this.selfPlayerId = selfId;
    const activeIds = new Set<string>();
    for (const p of players) {
      if (selfId && p.id === selfId) {
        this.selfTeamId = p.teamId ?? null;
        this.selfChainOrder = p.chainOrder ?? 0;
        continue;
      }
      activeIds.add(p.id);
      const existing = this.remoteAvatars.get(p.id);
      if (existing) {
        existing.targetX = p.x;
        existing.targetY = p.y;
        existing.targetZ = p.z;
        existing.targetRotY = p.rotY;
        existing.anim = p.anim;
        existing.progress = p.progress;
        existing.teamId = p.teamId ?? null;
        existing.chainOrder = p.chainOrder ?? 0;
        existing.finished = p.finished;
        existing.rig.setAppearance(p.appearance);
      } else {
        const rig = createCharacterRig(p.appearance, this.textures.contactShadow, p.name);
        rig.root.position.set(p.x, p.y, p.z);
        this.scene.add(rig.root);
        this.remoteAvatars.set(p.id, {
          rig,
          targetX: p.x,
          targetY: p.y,
          targetZ: p.z,
          targetRotY: p.rotY,
          anim: p.anim,
          progress: p.progress,
          name: p.name,
          teamId: p.teamId ?? null,
          chainOrder: p.chainOrder ?? 0,
          finished: p.finished,
        });
      }
    }

    for (const [id, avatar] of this.remoteAvatars.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(avatar.rig.root);
        avatar.rig.dispose();
        this.remoteAvatars.delete(id);
      }
    }
  }

  public updateRemotePlayer(p: PlayerNetState): void {
    const existing = this.remoteAvatars.get(p.id);
    if (!existing) {
      const rig = createCharacterRig(p.appearance, this.textures.contactShadow, p.name);
      rig.root.position.set(p.x, p.y, p.z);
      this.scene.add(rig.root);
      this.remoteAvatars.set(p.id, {
        rig,
        targetX: p.x,
        targetY: p.y,
        targetZ: p.z,
        targetRotY: p.rotY,
        anim: p.anim,
        progress: p.progress,
        name: p.name,
        teamId: p.teamId ?? null,
        chainOrder: p.chainOrder ?? 0,
        finished: p.finished,
      });
      return;
    }
    existing.targetX = p.x;
    existing.targetY = p.y;
    existing.targetZ = p.z;
    existing.targetRotY = p.rotY;
    existing.anim = p.anim;
    existing.progress = p.progress;
    existing.teamId = p.teamId ?? null;
    existing.chainOrder = p.chainOrder ?? 0;
    existing.finished = p.finished;
    existing.rig.setAppearance(p.appearance);
  }

  public removeRemotePlayer(playerId: string): void {
    const avatar = this.remoteAvatars.get(playerId);
    if (!avatar) return;
    this.scene.remove(avatar.rig.root);
    avatar.rig.dispose();
    this.remoteAvatars.delete(playerId);
  }

  public clearRemotePlayers(): void {
    for (const avatar of this.remoteAvatars.values()) {
      this.scene.remove(avatar.rig.root);
      avatar.rig.dispose();
    }
    this.remoteAvatars.clear();
  }

  private computeProgress(): number {
    const def = this.level.def;
    if (def.finishType === 'height') {
      const done = Math.max(0, this.py - def.startY);
      const total = Math.max(1, def.finishY - def.startY);
      return Math.min(100, Math.round((done / total) * 100));
    }
    const distTotal = Math.max(1, Math.abs(def.finishZ - def.startZ));
    const done = Math.max(0, def.startZ - this.pz);
    return Math.min(100, Math.round((done / distTotal) * 100));
  }

  private computeRank(): { rank: number; totalPlayers: number } {
    const myProg = this.computeProgress();
    let ahead = 0;
    for (const av of this.remoteAvatars.values()) {
      if (av.progress > myProg) ahead++;
    }
    return { rank: ahead + 1, totalPlayers: 1 + this.remoteAvatars.size };
  }

  private emitHud(): void {
    const { rank, totalPlayers } = this.computeRank();
    const limitMs = this.mode === 'time_trial' ? getTimeLimitSec(this.stageId, this.difficulty) * 1000 : null;
    const timeRemainingMs =
      limitMs !== null ? Math.max(0, limitMs + this.timeBonusMs - this.elapsedMs) : null;
    this.callbacks.onHudUpdate({
      elapsedMs: this.elapsedMs,
      timeRemainingMs,
      progress: this.computeProgress(),
      checkpointIndex: this.checkpointIndex,
      totalCheckpoints: this.level.checkpoints.length,
      dashCooldownRatio: Math.max(0, Math.min(1, this.dashCooldown / DASH_COOLDOWN)),
      rank,
      totalPlayers,
      finishTimeMs: this.finishTimeMs,
      speedKmh: Math.round(Math.hypot(this.vx, this.vz) * 3.2),
      stumbling: this.stumbleTimer > 0,
      bannerText: this.bannerTimer > 0 ? this.bannerText : null,
      bonusCollected: this.bonusCollected,
      bonusTotal: this.level.bonusCoins.length,
      livesRemaining: this.livesRemaining,
      maxLives: this.maxLives,
      failedReason: this.failedReason,
      boosted: this.boostTimer > 0,
      onIce: this.onIce,
      mirrorTiltDeg: this.lastMirrorTiltDeg,
      chainTensionRatio: this.lastChainTensionRatio,
      teamFinishedCount:
        this.level.def.teamMode === 'mirror'
          ? (this.finished ? 1 : 0) +
            Array.from(this.remoteAvatars.values()).filter(
              (a) => a.teamId === this.selfTeamId && a.finished
            ).length
          : this.level.def.teamMode === 'chain'
          ? (this.finished ? 1 : 0) +
            Array.from(this.remoteAvatars.values()).filter((a) => a.finished).length
          : null,
      teamTotalCount:
        this.level.def.teamMode === 'mirror'
          ? 2
          : this.level.def.teamMode === 'chain'
          ? 1 + this.remoteAvatars.size
          : null,
    });
  }

  private updatePlayer(dt: number): void {
    if (this.finished || this.failedReason) {
      this.vy -= GRAVITY * dt;
      this.py += this.vy * dt;
      const g = this.level.queryGround(this.px, this.py, this.pz, PLAYER_RADIUS);
      if (g && this.vy <= 0) {
        this.py = g.topY;
        this.vy = 0;
      }
      if (this.finished) {
        this.anim = 'victory';
        this.confettiTimer -= dt;
        if (this.confettiTimer <= 0) {
          this.confettiTimer = 1.4;
          this.particles.spawnConfetti(this.px, this.py + 3.2, this.pz, 22);
        }
      } else {
        this.anim = 'stumble';
      }
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.updateAnimation(dt, this.anim, 0, 1, Math.max(0, this.py - (g?.topY ?? this.level.def.finishY)));
      return;
    }

    if (this.screen !== 'playing') {
      this.anim = 'idle';
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.rotY;
      this.playerRig.updateAnimation(dt, 'idle', 0, 1, 0);
      return;
    }

    const def = this.level.def;
    this.elapsedMs += dt * 1000;

    // Time Trial countdown check
    if (this.mode === 'time_trial') {
      const limitMs = getTimeLimitSec(this.stageId, this.difficulty) * 1000 + this.timeBonusMs;
      if (this.elapsedMs >= limitMs) {
        this.failedReason = 'time_up';
        this.audio.fail();
        this.emitHud();
        this.callbacks.onFail?.('time_up');
        return;
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    let moveRight = this.touchInput.moveX;
    let moveFwd = this.touchInput.moveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;

    if (this.keys.has('KeyQ')) this.camYaw += 1.6 * dt;
    if (this.keys.has('KeyC')) this.camYaw -= 1.6 * dt;

    const mag = Math.hypot(moveRight, moveFwd);
    if (mag > 1) {
      moveRight /= mag;
      moveFwd /= mag;
    }

    if (this.keyJumpJustPressed || this.touchInput.jumpJustPressed) {
      this.jumpBufferTimer = JUMP_BUFFER;
      this.keyJumpJustPressed = false;
      this.touchInput.jumpJustPressed = false;
    }
    const wantDash = this.keyDashJustPressed || this.touchInput.dashJustPressed;
    this.keyDashJustPressed = false;
    this.touchInput.dashJustPressed = false;

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.boostTimer = Math.max(0, this.boostTimer - dt);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    this.doubleJumpAnimTimer = Math.max(0, this.doubleJumpAnimTimer - dt);
    this.rollAnimTimer = Math.max(0, this.rollAnimTimer - dt);
    this.landAnimTimer = Math.max(0, this.landAnimTimer - dt);
    this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    this.coyoteTimer = this.grounded ? COYOTE_TIME : Math.max(0, this.coyoteTimer - dt);
    this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const wishX = moveRight * cosY - moveFwd * sinY;
    const wishZ = -moveRight * sinY - moveFwd * cosY;
    const hasMove = Math.hypot(wishX, wishZ) > 0.08;

    const effectiveMoveSpeed = this.boostTimer > 0 ? MOVE_SPEED * 1.65 : MOVE_SPEED;

    if (wantDash && this.dashCooldown <= 0 && this.stumbleTimer <= 0) {
      this.dashTimer = DASH_DURATION;
      this.rollAnimTimer = 0;
      this.dashCooldown = DASH_COOLDOWN;
      const dirX = hasMove ? wishX : -Math.sin(this.rotY);
      const dirZ = hasMove ? wishZ : -Math.cos(this.rotY);
      const dLen = Math.hypot(dirX, dirZ) || 1;
      this.vx = (dirX / dLen) * DASH_SPEED;
      this.vz = (dirZ / dLen) * DASH_SPEED;
      this.vy = Math.max(this.vy, 3.8);
      this.rotY = Math.atan2(-dirX, -dirZ);
      this.grounded = false;
      this.squashY = 0.78;
      this.audio.dash();
      this.particles.spawnBurst(this.px, this.py + 0.5, this.pz, 10, 0xf97316, 4.5, 0.2, 4, 0.36);
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) {
        this.rollAnimTimer = 0.24; // athletic tuck-roll out of dash!
      }
      this.dustAccum += dt;
      if (this.dustAccum >= 0.04) {
        this.dustAccum = 0;
        this.particles.spawnBurst(this.px, this.py + 0.4, this.pz, 2, 0xfbbf24, 1.8, 0.16, 1, 0.28);
      }
    } else if (this.stumbleTimer > 0) {
      this.vx *= Math.pow(0.28, dt);
      this.vz *= Math.pow(0.28, dt);
    } else {
      // Ice surface gives authentic slippery momentum drift!
      const groundAccel = this.onIce ? 2.5 : 14.5;
      const accel = this.grounded ? groundAccel : 14.5 * AIR_CONTROL;
      const targetVx = wishX * effectiveMoveSpeed;
      const targetVz = wishZ * effectiveMoveSpeed;
      this.vx = THREE.MathUtils.damp(this.vx, targetVx, accel, dt);
      this.vz = THREE.MathUtils.damp(this.vz, targetVz, accel, dt);

      if (hasMove) {
        const targetRotY = Math.atan2(-wishX, -wishZ);
        let diff = targetRotY - this.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.rotY += diff * Math.min(1, dt * 13);
      }
    }

    // Wind fan lateral forces (Stage 3: Crazy Vortex)
    const wind = this.level.queryWind(this.px, this.py, this.pz);
    if (wind.fx !== 0 || wind.fz !== 0) {
      this.vx += wind.fx * dt;
      this.vz += wind.fz * dt;
    }

    // Team tether forces (Mirror balance & Iron Chain tension/rescue)
    if (this.teamForceX !== 0 || this.teamForceY !== 0 || this.teamForceZ !== 0) {
      this.vx += this.teamForceX * dt;
      this.vy += this.teamForceY * dt;
      this.vz += this.teamForceZ * dt;
      if (this.teamForceY > 4) this.grounded = false;
      this.teamForceX = 0;
      this.teamForceY = 0;
      this.teamForceZ = 0;
    }

    if (this.jumpBufferTimer > 0 && this.stumbleTimer <= 0) {
      if (this.coyoteTimer > 0) {
        this.vy = JUMP_VELOCITY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpsRemaining = 1;
        this.jumpBufferTimer = 0;
        this.doubleJumpAnimTimer = 0;
        this.squashY = 1.24;
        this.audio.jump();
        this.particles.spawnBurst(this.px, this.py + 0.08, this.pz, 6, 0x94a3b8, 2.6, 0.15, 5, 0.32);
      } else if (this.jumpsRemaining > 0) {
        // Fun mid-air Double Jump with forward flip & golden ring burst!
        this.vy = DOUBLE_JUMP_VELOCITY;
        this.jumpsRemaining -= 1;
        this.jumpBufferTimer = 0;
        this.doubleJumpAnimTimer = 0.44;
        this.squashY = 1.22;
        this.audio.doubleJump();
        this.particles.spawnBurst(this.px, this.py + 0.16, this.pz, 12, 0xfbbf24, 4.8, 0.2, 3, 0.38);
      }
    }

    this.vy -= GRAVITY * dt;
    if (this.vy < -32) this.vy = -32;

    this.px += this.vx * dt;
    this.py += this.vy * dt;
    this.pz += this.vz * dt;

    this.px = THREE.MathUtils.clamp(this.px, -def.boundsX, def.boundsX);
    this.pz = THREE.MathUtils.clamp(this.pz, def.boundsZMin, def.boundsZMax);

    const groundHit = this.level.queryGround(this.px, this.py, this.pz, PLAYER_RADIUS);
    const wasGrounded = this.grounded;
    this.onIce = false;
    if (groundHit && this.vy <= 0.6) {
      const plat = groundHit.platform;
      this.py = groundHit.topY;
      this.lastGroundY = groundHit.topY;
      this.onIce = Boolean(plat.isIce);
      this.lastSurface = plat.isIce
        ? 'ice'
        : this.stageId === 'volcano_fire'
        ? 'basalt'
        : plat.isTurntable || plat.isBoost
        ? 'metal'
        : 'tile';
      this.level.notifyPlatformStep(plat);

      if (plat.isBoost && this.boostTimer <= 0.3) {
        this.boostTimer = 1.4;
        this.audio.boost();
        this.particles.spawnBurst(this.px, this.py + 0.3, this.pz, 10, 0x10b981, 4.5, 0.2, 4, 0.35);
      }

      if (plat.isBounce && plat.bounceVelocity) {
        this.vy = plat.bounceVelocity;
        this.grounded = false;
        this.jumpsRemaining = 2;
        this.doubleJumpAnimTimer = 0;
        this.squashY = 1.28;
        this.audio.boing();
        this.particles.spawnBurst(this.px, this.py + 0.15, this.pz, 10, 0xf97316, 5.2, 0.2, 8, 0.45);
      } else {
        if (!wasGrounded && this.vy < -5) {
          this.squashY = 0.74;
          this.landAnimTimer = 0.16;
          this.audio.land();
          this.particles.spawnBurst(this.px, this.py + 0.05, this.pz, 6, 0x94a3b8, 2.4, 0.14, 4, 0.28);
        }
        this.vy = 0;
        this.grounded = true;
        this.jumpsRemaining = 2;
        this.doubleJumpAnimTimer = 0;
        if (plat.vx !== 0) this.px += plat.vx * dt;
        if (plat.vz !== 0) this.pz += plat.vz * dt;
        if (plat.isTurntable && plat.turntableSpeed) {
          const rx = this.px - plat.x;
          const rz = this.pz - plat.z;
          const dAngle = plat.turntableSpeed * dt;
          const cosA = Math.cos(dAngle);
          const sinA = Math.sin(dAngle);
          this.px = plat.x + rx * cosA + rz * sinA;
          this.pz = plat.z - rx * sinA + rz * cosA;
        }
      }
    } else {
      this.grounded = false;
    }

    const horizSpeed = Math.hypot(this.vx, this.vz);
    if (this.grounded && horizSpeed > 1.8 && this.stumbleTimer <= 0) {
      this.footstepAccum += dt * (horizSpeed / 9.2);
      if (this.footstepAccum >= 0.26) {
        this.footstepAccum = 0;
        this.audio.footstep(this.lastSurface);
      }
    } else {
      this.footstepAccum = 0.16;
    }

    if (this.grounded && horizSpeed > 5.5 && this.stumbleTimer <= 0) {
      this.dustAccum += dt;
      if (this.dustAccum >= 0.14) {
        this.dustAccum = 0;
        this.particles.spawnBurst(
          this.px,
          this.py + 0.08,
          this.pz,
          1,
          this.onIce ? 0xe0f2fe : this.boostTimer > 0 ? 0x34d399 : 0xcbd5e1,
          1.1,
          0.12,
          1,
          0.25
        );
      }
    }

    if (this.stumbleTimer <= 0.12) {
      const hit = this.level.queryHazards(this.px, this.py, this.pz, PLAYER_RADIUS, PLAYER_HEIGHT);
      if (hit) {
        this.vx = hit.nx * hit.strength;
        this.vz = hit.nz * hit.strength;
        this.vy = Math.max(this.vy, hit.lift);
        this.grounded = false;
        this.jumpsRemaining = 1;
        this.stumbleTimer = 0.66;
        this.knockbackTimer = 0.42;
        this.dashTimer = 0;
        this.rollAnimTimer = 0;
        this.squashY = 0.72;
        this.hitstopTimer = 0.045;
        this.shakeIntensity = 0.56;
        this.audio.knockback();
        this.particles.spawnBurst(this.px, this.py + 1.0, this.pz, 16, 0xf59e0b, 6.8, 0.24, 10, 0.5);
      }
    }

    // Secret Bonus Coins
    const coins = this.level.queryBonusCoins(this.px, this.py, this.pz, PLAYER_RADIUS);
    if (coins > 0) {
      this.bonusCollected += coins;
      this.audio.coin();
      this.particles.spawnBurst(this.px, this.py + 1.2, this.pz, 12, 0xfbbf24, 5.2, 0.22, 6, 0.46);
      if (this.mode === 'time_trial') {
        this.timeBonusMs += coins * 2000;
        this.showBanner('مكافأة! +2 ثوانٍ', 1.3);
      } else {
        this.showBanner('نجمة سرية!', 1.3);
      }
    }

    // Checkpoints (supports vertical yTrigger on Stage 6 Heroes Tower!)
    for (const cp of this.level.checkpoints) {
      const hitCp =
        def.finishType === 'height'
          ? !cp.activated &&
            cp.yTrigger !== undefined &&
            this.py >= cp.yTrigger &&
            Math.hypot(this.px - cp.spawnX, this.pz - cp.spawnZ) < 6.0
          : !cp.activated && this.pz <= cp.zTrigger && this.py >= def.fallRespawnY + 4;
      if (hitCp) {
        this.level.activateCheckpoint(cp.index);
        this.checkpointIndex = cp.index;
        this.respawnX = cp.spawnX;
        this.respawnY = cp.spawnY;
        this.respawnZ = cp.spawnZ;
        this.audio.checkpoint();
        this.showBanner(`نقطة حفظ ${cp.index}`, 1.4);
        this.particles.spawnConfetti(this.px, this.py + 2.4, this.pz, 18);
      }
    }

    // Fall & Survival Lives check
    if (this.py < def.fallRespawnY) {
      this.audio.fall();
      if (this.mode === 'survival' && this.livesRemaining !== null) {
        this.livesRemaining -= 1;
        if (this.livesRemaining <= 0) {
          this.failedReason = 'out_of_lives';
          this.audio.fail();
          this.emitHud();
          this.callbacks.onFail?.('out_of_lives');
          return;
        }
      }
      this.px = this.respawnX;
      this.py = this.respawnY + 0.6;
      this.pz = this.respawnZ;
      this.vx = 0;
      this.vy = 0;
      this.vz = 0;
      this.stumbleTimer = 0;
      this.dashTimer = 0;
      this.shakeIntensity = 0.35;
      this.showBanner(
        this.mode === 'survival' && this.livesRemaining !== null
          ? `تبقى ${this.livesRemaining} محاولات`
          : 'العودة إلى نقطة الحفظ',
        1.1
      );
      this.particles.spawnBurst(this.px, this.py + 0.6, this.pz, 10, 0x10b981, 4.0, 0.2, 6, 0.4);
    }

    // Victory check (height summit on Tower vs Z-line on Stages 1-5)
    const reachedGoal =
      def.finishType === 'height'
        ? this.py >= def.finishY - 0.5 &&
          Math.hypot(this.px, this.pz) <= (this.level.finishRadius ?? 7.2)
        : this.pz <= def.finishZ && this.py >= def.finishY - 1.6;

    if (reachedGoal) {
      this.finished = true;
      this.finishTimeMs = Math.round(this.elapsedMs);
      this.confettiTimer = 0.9;
      this.audio.victory();
      this.particles.spawnConfetti(this.px, this.py + 3.4, this.pz, 55);
      this.shakeIntensity = 0.28;
      this.emitHud();
      this.callbacks.onFinish(this.finishTimeMs, this.bonusCollected);
    }

    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 12, dt);

    if (this.knockbackTimer > 0) this.anim = 'knockback';
    else if (this.stumbleTimer > 0) this.anim = 'stumble';
    else if (this.dashTimer > 0) this.anim = 'dash';
    else if (this.rollAnimTimer > 0 && !this.grounded) this.anim = 'roll';
    else if (this.doubleJumpAnimTimer > 0 && !this.grounded) this.anim = 'double_jump';
    else if (!this.grounded) this.anim = this.vy < -2.2 ? 'fall' : 'jump';
    else if (this.landAnimTimer > 0) this.anim = 'land';
    else if (this.onIce && horizSpeed > 2.4 && !hasMove) this.anim = 'slide';
    else if (this.onIce && horizSpeed > 7.5 && Math.abs(wishX * this.vz - wishZ * this.vx) > 2.8) this.anim = 'slide';
    else if (this.boostTimer > 0 && horizSpeed > 8.5) this.anim = 'sprint';
    else if (horizSpeed > 9.4) this.anim = 'sprint';
    else if (horizSpeed > 4.2) this.anim = 'run';
    else if (horizSpeed > 0.65) this.anim = 'walk';
    else this.anim = 'idle';

    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.rotY;
    const heightAbove = groundHit
      ? Math.max(0, this.py - groundHit.topY)
      : Math.max(0, this.py - this.lastGroundY);
    this.playerRig.updateAnimation(dt, this.anim, horizSpeed, this.squashY, heightAbove);

    this.keyLight.position.set(this.px + 18, this.py + 32, this.pz + 22);
    this.keyLight.target.position.set(this.px, this.py, this.pz);
  }

  private updateRemoteAvatars(dt: number): void {
    const smooth = 1 - Math.exp(-12 * dt);
    for (const av of this.remoteAvatars.values()) {
      const r = av.rig.root;
      r.position.x += (av.targetX - r.position.x) * smooth;
      r.position.y += (av.targetY - r.position.y) * smooth;
      r.position.z += (av.targetZ - r.position.z) * smooth;

      let diff = av.targetRotY - r.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.rotation.y += diff * smooth;

      const remoteSpeed =
        av.anim === 'sprint' ? 14 : av.anim === 'run' ? 9.5 : av.anim === 'walk' ? 3.5 : 0;
      av.rig.updateAnimation(dt, av.anim, remoteSpeed, 1, 0);
    }

    // Update Mirror Team / Iron Chain 3D visuals & coupling physics
    const mode = this.level.def.teamMode;
    this.lastMirrorTiltDeg = null;
    this.lastChainTensionRatio = null;
    if (mode === 'mirror' || mode === 'chain') {
      const linked: LinkedPlayerPos[] = [
        {
          id: this.selfPlayerId ?? 'local',
          x: this.px,
          y: this.py,
          z: this.pz,
          teamId: this.selfTeamId,
          chainOrder: this.selfChainOrder,
          isLocal: true,
        },
      ];
      for (const [id, av] of this.remoteAvatars.entries()) {
        linked.push({
          id,
          x: av.rig.root.position.x,
          y: av.rig.root.position.y,
          z: av.rig.root.position.z,
          teamId: av.teamId,
          chainOrder: av.chainOrder,
          isLocal: false,
        });
      }

      if (mode === 'mirror') {
        const res = this.teamVisuals.updateMirrors(
          linked,
          this.serverMirrorStates,
          this.selfTeamId,
          this.level.def.fallRespawnY,
          dt
        );
        this.lastMirrorTiltDeg = res.tiltDeg;
        if (this.screen === 'playing' && !this.finished) {
          this.teamForceX = res.pullX;
          this.teamForceY = res.pullY;
          this.teamForceZ = res.pullZ;
          if (res.resetPair) {
            this.audio.mirrorCrack();
            this.shakeIntensity = 0.45;
            this.px = this.respawnX;
            this.py = this.respawnY + 0.6;
            this.pz = this.respawnZ;
            this.vx = 0;
            this.vy = 0;
            this.vz = 0;
            if (res.bannerText) this.showBanner(res.bannerText, 1.8);
          }
        }
      } else {
        const res = this.teamVisuals.updateChain(
          linked,
          this.selfPlayerId,
          this.grounded,
          this.py,
          this.level.def.fallRespawnY,
          dt
        );
        this.lastChainTensionRatio = res.maxTensionRatio;
        if (this.screen === 'playing' && !this.finished) {
          this.teamForceX = res.pullX;
          this.teamForceY = res.pullY;
          this.teamForceZ = res.pullZ;
          if (res.rescuedNow) {
            this.audio.rescue();
            this.showBanner('تم إنقاذ الزميل!', 1.5);
            this.particles.spawnBurst(this.px, this.py + 0.8, this.pz, 10, 0x10b981, 4.5, 0.2, 6, 0.4);
          }
          if (res.draggedDown && this.py > this.level.def.fallRespawnY + 0.5) {
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
          }
        }
      }
    } else {
      this.teamVisuals.clear();
    }
  }

  private updateCamera(dt: number): void {
    if (this.screen === 'menu' || this.screen === 'lobby') {
      // Sweeping 16:9 panoramic stadium shot showcasing hero, wide track, hammers & horizon balloons
      const orbitAngle = Math.sin(this.simTime * 0.18) * 0.52;
      const orbitRadius = 19.0;
      _camTargetPos.set(
        Math.sin(orbitAngle) * orbitRadius,
        8.4 + Math.sin(this.simTime * 0.35) * 0.9,
        14.8 - Math.cos(orbitAngle) * 2.5
      );
      _camLookAt.set(0, 1.8, -18);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 2.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 2.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 2.5, dt);
      _currentLookAt.lerp(_camLookAt, Math.min(1, dt * 3));
      this.camera.lookAt(_currentLookAt);
      const menuFov = 50;
      if (Math.abs(this.camera.fov - menuFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, menuFov, 4, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // True 16:9 Landscape chase camera: expansive lateral visibility + deep road sightline ahead
    const dist = this.finished ? 10.2 : 12.2;
    const horizDist = Math.cos(this.camPitch) * dist;
    const vertOffset = Math.sin(this.camPitch) * dist + 2.05;

    const desiredX = this.px + Math.sin(this.camYaw) * horizDist;
    const desiredY = Math.max(this.py + 2.2, this.py + vertOffset);
    const desiredZ = this.pz + Math.cos(this.camYaw) * horizDist;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 8.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 7.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 8.5, dt);

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 11, dt);
    } else {
      this.shakeIntensity = 0;
    }

    _camLookAt.set(this.px, this.py + 1.5, this.pz - 3.2);
    _currentLookAt.lerp(_camLookAt, Math.min(1, dt * 12));
    this.camera.lookAt(_currentLookAt);

    const targetFov = this.dashTimer > 0 ? 66 : 58;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 9, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateWeather(dt: number): void {
    const def = this.level.def;
    if (this.weatherPoints) {
      const attr = this.weatherPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const isSnow = def.weather === 'snow';
      for (let i = 0; i < arr.length; i += 3) {
        if (isSnow) {
          arr[i] += Math.sin(this.simTime * 1.4 + i) * 1.4 * dt;
          arr[i + 1] -= 4.8 * dt;
          if (arr[i + 1] < -4) arr[i + 1] = 18;
        } else {
          arr[i] += Math.sin(this.simTime * 2.1 + i) * 0.9 * dt;
          arr[i + 1] += 3.6 * dt;
          if (arr[i + 1] > 18) arr[i + 1] = -4;
        }
      }
      attr.needsUpdate = true;
      this.weatherPoints.position.set(this.px, this.py, this.pz);
    }

    // Balanced blizzard fog pulse on Ice Race stage (never blinds player!)
    if (this.scene.fog instanceof THREE.Fog) {
      const vis = this.level.getWeatherVisibilityFactor(this.simTime);
      this.scene.fog.near = def.fogNear * vis;
      this.scene.fog.far = def.fogFar * (0.72 + 0.28 * vis);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.screen !== 'paused') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        // Synchronized deterministic world time in multiplayer so every player sees identical obstacle timing!
        if (this.isMultiplayer && this.syncRaceStartedAtMs && this.callbacks.getServerTimeMs) {
          this.simTime = Math.max(0, (this.callbacks.getServerTimeMs() - this.syncRaceStartedAtMs) / 1000);
        } else {
          this.simTime += dt;
        }
        this.level.update(this.simTime, dt);
        this.updateWeather(dt);
        this.updatePlayer(dt);
        this.updateRemoteAvatars(dt);
        this.particles.update(dt);
      }
      this.updateCamera(dt);
    }

    if (this.screen === 'playing' || this.screen === 'finished') {
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    if (
      this.isMultiplayer &&
      (this.screen === 'playing' || this.screen === 'countdown' || this.screen === 'finished')
    ) {
      this.netEmitAccum += dt;
      if (this.netEmitAccum >= 0.05) {
        this.netEmitAccum = 0;
        this.callbacks.onNetworkSendState({
          x: Number(this.px.toFixed(2)),
          y: Number(this.py.toFixed(2)),
          z: Number(this.pz.toFixed(2)),
          rotY: Number(this.rotY.toFixed(2)),
          vx: Number(this.vx.toFixed(2)),
          vy: Number(this.vy.toFixed(2)),
          vz: Number(this.vz.toFixed(2)),
          anim: this.anim,
          progress: this.computeProgress(),
        });
      }
    }

    if (this.qualityPreset === 'high' && this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
    canvas.removeEventListener('pointerup', this.onCanvasPointerUp);
    canvas.removeEventListener('pointercancel', this.onCanvasPointerUp);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);

    this.audio.stopMusic();
    this.clearWeather();
    this.teamVisuals.dispose();
    this.clearRemotePlayers();
    this.playerRig.dispose();
    this.particles.dispose();
    this.level.dispose();
    this.textures.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }
}
