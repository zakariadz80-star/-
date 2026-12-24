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
import { PartyClientVisuals } from './partyClientVisuals.ts';
import { PartyMatchEngine } from './partyEngineCore.ts';
import type { PartyActionPayload, PartyMatchState } from './partyTypes.ts';
import { SquidClientVisuals } from './squidClientVisuals.ts';
import { SquidTournamentEngine } from './squidEngineCore.ts';
import {
  isSquidStageId,
  type SquidActionPayload,
  type SquidTournamentState,
} from './squidTypes.ts';
import { SharedBalloonVisuals } from './sharedBalloonVisuals.ts';
import { SharedBalloonEngine } from './sharedBalloonEngine.ts';
import {
  SHARED_BALLOON_MAX_DIST,
  SHARED_BALLOON_SAFE_DIST,
  isSharedBalloonStage,
  type SharedBalloonActionPayload,
  type SharedBalloonMatchState,
} from './sharedBalloonTypes.ts';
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
import { getEmoteDef, type EmoteId } from './emotes.ts';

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
  punchAnimUntil?: number;
  activeEmote?: EmoteId | null;
  activeEmoteUntil?: number;
  emoteSprite?: THREE.Sprite | null;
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
  onBalloonPuff?: (dirX: number, dirZ: number, power: number) => void;
  onMansionKey?: (keyId: string) => void;
  onPartyAction?: (payload: PartyActionPayload) => void;
  onPartyStateUpdate?: (state: PartyMatchState | null) => void;
  onSquidAction?: (payload: SquidActionPayload) => void;
  onSquidStateUpdate?: (state: SquidTournamentState | null) => void;
  onSharedBalloonAction?: (payload: SharedBalloonActionPayload) => void;
  onSharedBalloonStateUpdate?: (state: SharedBalloonMatchState | null) => void;
  onPunch?: (dirX: number, dirZ: number) => void;
}

const GRAVITY = 28;
const MOVE_SPEED = 10.6;
const AIR_CONTROL = 0.72;
const JUMP_VELOCITY = 12.2;
const DOUBLE_JUMP_VELOCITY = 10.6;
const DASH_SPEED = 19.5;
const DASH_DURATION = 0.24;
const DASH_COOLDOWN = 1.5;
const PUNCH_DURATION = 0.28;
const PUNCH_COOLDOWN = 0.62;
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
  private partyVisuals: PartyClientVisuals;
  private partyState: PartyMatchState | null = null;
  private soloPartyEngine: PartyMatchEngine | null = null;
  private partyActionCooldown = 0;
  private wasHiddenInParty = false;
  private squidVisuals = new SquidClientVisuals();
  private squidState: SquidTournamentState | null = null;
  private soloSquidEngine: SquidTournamentEngine | null = null;
  private spectateIndex = 0;
  private lastSquidSoundId = 0;
  private lastSquidElimSeq = 0;
  private squidActionCooldown = 0;
  private lastSoloSquidStageId: StageId | null = null;
  private sharedBalloonVisuals!: SharedBalloonVisuals;
  private sharedBalloonState: SharedBalloonMatchState | null = null;
  private soloBalloonEngine: SharedBalloonEngine | null = null;
  private lastBalloonEventSeq = 0;
  private lastBalloonImpactSentAt = 0;
  private activeBalloonGatePushes = new Set<string>();
  private currentAppearance: CharacterAppearance;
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
  private punchTimer = 0;
  private punchCooldown = 0;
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
  private menuHeroSide: 'left' | 'right' = 'left';
  private menuDanceBoost = 0;
  private resizeObserver: ResizeObserver | null = null;

  private keys = new Set<string>();
  public touchInput: ControlInputState = {
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    jumpJustPressed: false,
    dashJustPressed: false,
    punchJustPressed: false,
    cameraYawDelta: 0,
  };
  private keyJumpJustPressed = false;
  private keyDashJustPressed = false;
  private keyPunchJustPressed = false;
  private selfActiveEmote: EmoteId | null = null;
  private selfActiveEmoteUntil = 0;
  private selfEmoteSprite: THREE.Sprite | null = null;
  private emoteTextureCache = new Map<EmoteId, THREE.CanvasTexture>();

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

  // Stage 9 (Balloon Slide) & Stage 10 (Monster Mansion) state
  private balloonPuffs = 0;
  private balloonPuffCooldown = 0;
  private balloonSplashAccum = 0;
  private balloonSpikeCooldown = 0;
  private balloonWobble = 0;
  private mansionHidden = false;
  private monsterAlert = false;
  private monsterCatchCooldown = 0;
  private trapDoorCooldown = 0;
  private exitLockedBannerCooldown = 0;

  constructor(container: HTMLElement, appearance: CharacterAppearance, callbacks: EngineCallbacks) {
    this.container = container;
    this.currentAppearance = appearance;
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
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2.25));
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

    // Vibrant per-stage Fall-Guys sky dome + crisp distance fog
    this.scene.background = this.textures.getSkyDomeForStage(this.stageId);
    this.scene.fog = new THREE.Fog('#8fd3fe', 110, 320);

    // Wide 16:9 landscape camera showing more of the race track & surrounding hazards
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.25, 780);
    this.camera.position.set(0, 8.2, 14.5);

    // Bright cheerful hemisphere fill + warm sun key + joyful rim light
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b82f6, 1.15);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffddb0, 1.85);
    this.keyLight.position.set(18, 32, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 96;
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.78);
    this.rimLight.position.set(-18, 16, -42);
    this.scene.add(this.rimLight);

    const backAccent = new THREE.DirectionalLight(0xf97316, 0.50);
    backAccent.position.set(20, 8, -120);
    this.scene.add(backAccent);

    this.level = buildStageLevel(this.scene, this.textures, this.stageId, this.difficulty);
    this.applyStageAtmosphere();
    this.particles = new ParticlePool(this.scene, 180);
    this.playerRig = createCharacterRig(appearance, this.textures.contactShadow);
    this.scene.add(this.playerRig.root);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.teamVisuals = new TeamVisualsManager(this.scene);
    this.partyVisuals = new PartyClientVisuals(this.scene);
    this.sharedBalloonVisuals = new SharedBalloonVisuals(this.scene);
    _currentLookAt.set(0, 1.5, -2);

    if (!this.isSoftwareGl) {
      let composer: EffectComposer;
      if (this.renderer.capabilities.isWebGL2) {
        const msaaTarget = new THREE.WebGLRenderTarget(width, height, {
          type: THREE.HalfFloatType,
          samples: 4,
        });
        composer = new EffectComposer(this.renderer, msaaTarget);
      } else {
        composer = new EffectComposer(this.renderer);
      }
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.22, // restrained crisp strength without hazy blur
        0.28,
        0.90 // high threshold: only beacons, lamps, boosts & sparks glow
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
    window.addEventListener('orientationchange', this.onOrientationChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pagehide', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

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

  private onOrientationChange = (): void => {
    this.resetAllInputs();
    this.onResize();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.resetAllInputs();
    }
  };

  public resetAllInputs(): void {
    this.keys.clear();
    this.touchInput.moveX = 0;
    this.touchInput.moveY = 0;
    this.touchInput.jumpHeld = false;
    this.touchInput.jumpJustPressed = false;
    this.touchInput.dashJustPressed = false;
    this.touchInput.punchJustPressed = false;
    this.keyJumpJustPressed = false;
    this.keyDashJustPressed = false;
    this.keyPunchJustPressed = false;
    this.jumpBufferTimer = 0;
    this.isDraggingCam = false;
    this.dragPointerId = null;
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
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.keyDashJustPressed = true;
      }
      if (code === 'KeyF' || code === 'KeyE' || code === 'KeyJ') {
        this.keyPunchJustPressed = true;
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.resetAllInputs();
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.screen !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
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
    const changed = this.screen !== screen;
    this.screen = screen;
    if (changed || screen !== 'playing') {
      this.resetAllInputs();
    }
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
      effectiveDpr = Math.min(dpr, 1.75);
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.radius = 2.0;
      if (this.keyLight.shadow.mapSize.x !== 1024) {
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
      }
      this.renderer.shadowMap.needsUpdate = true;
    } else {
      effectiveDpr = Math.min(dpr, 2.25);
      this.renderer.shadowMap.enabled = true;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.radius = 2.4;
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
    this.currentAppearance = appearance;
    this.playerRig.setAppearance(appearance);
  }

  public setMenuHeroSide(side: 'left' | 'right'): void {
    this.menuHeroSide = side;
  }

  public triggerMenuDance(): void {
    if (this.screen !== 'menu' && this.screen !== 'lobby') return;
    this.menuDanceBoost = 3.8;
    this.audio.click();
    this.particles.spawnBurst(this.px, this.py + 1.2, this.pz, 14, 0xfbbf24, 4.4, 0.2, 6, 0.45);
    this.particles.spawnRing(this.px, this.py + 0.12, this.pz, 0x38bdf8, 2.8, 0.45);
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

  public isPunchAllowed(): boolean {
    if (
      this.stageId === 'squid_dorm' ||
      this.stageId === 'squid_red_green' ||
      this.stageId === 'squid_candy' ||
      this.stageId === 'squid_tug_war' ||
      this.stageId === 'squid_marbles' ||
      this.stageId === 'squid_glass_bridge' ||
      this.stageId === 'balloon_slide'
    ) {
      return false;
    }
    if (this.squidState?.active && this.squidState.roundId !== 'final_arena') {
      return false;
    }
    return true;
  }

  public triggerPunch(): void {
    this.audio.unlock();
    if (!this.isPunchAllowed()) return;
    this.touchInput.punchJustPressed = true;
  }

  private getEmoteTexture(emoteId: EmoteId): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const cached = this.emoteTextureCache.get(emoteId);
    if (cached) return cached;
    const def = getEmoteDef(emoteId);
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 128, 128);
    // Crisp glowing circular badge behind the emoji
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 22, 51, 0.9)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = def.color;
    ctx.stroke();

    ctx.font = '68px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.emoji, 64, 69);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.emoteTextureCache.set(emoteId, tex);
    return tex;
  }

  private attachOrUpdateEmoteSprite(
    existing: THREE.Sprite | null | undefined,
    emoteId: EmoteId,
    x: number,
    y: number,
    z: number
  ): THREE.Sprite | null {
    const tex = this.getEmoteTexture(emoteId);
    if (!tex) return existing ?? null;
    if (existing) {
      existing.material.map = tex;
      existing.material.opacity = 1;
      existing.material.needsUpdate = true;
      existing.visible = true;
      existing.position.set(x, y + 2.65, z);
      existing.scale.set(1.15, 1.15, 1);
      return existing;
    }
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y + 2.65, z);
    sprite.scale.set(1.15, 1.15, 1);
    this.scene.add(sprite);
    return sprite;
  }

  /**
   * Play a visual-only emote on the local hero (character animation + 3D badge + particle burst).
   * Intentionally plays ZERO audio.
   */
  public triggerEmote(emoteId: EmoteId): void {
    const def = getEmoteDef(emoteId);
    this.selfActiveEmote = emoteId;
    this.selfActiveEmoteUntil = performance.now() + def.durationMs;
    this.selfEmoteSprite = this.attachOrUpdateEmoteSprite(
      this.selfEmoteSprite,
      emoteId,
      this.px,
      this.py,
      this.pz
    );
    this.particles.spawnRing(this.px, this.py + 0.16, this.pz, def.particleColorHex, 2.5, 0.45);
    this.particles.spawnBurst(
      this.px,
      this.py + 1.45,
      this.pz,
      14,
      def.particleColorHex,
      4.5,
      0.16,
      5,
      0.48
    );
  }

  /**
   * Play a visual-only emote on a remote player (animation + 3D badge + particle burst).
   * Intentionally plays ZERO audio.
   */
  public applyRemoteEmote(playerId: string, emoteId: EmoteId): void {
    if (playerId === this.selfPlayerId) {
      this.triggerEmote(emoteId);
      return;
    }
    const av = this.remoteAvatars.get(playerId);
    if (!av) return;
    const def = getEmoteDef(emoteId);
    av.activeEmote = emoteId;
    av.activeEmoteUntil = performance.now() + def.durationMs;
    const pos = av.rig.root.position;
    av.emoteSprite = this.attachOrUpdateEmoteSprite(
      av.emoteSprite,
      emoteId,
      pos.x,
      pos.y,
      pos.z
    );
    this.particles.spawnRing(pos.x, pos.y + 0.16, pos.z, def.particleColorHex, 2.3, 0.42);
    this.particles.spawnBurst(
      pos.x,
      pos.y + 1.45,
      pos.z,
      10,
      def.particleColorHex,
      4.0,
      0.15,
      4,
      0.44
    );
  }

  public applyRemotePunch(
    playerId: string,
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number
  ): void {
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const ndx = dirX / dLen;
    const ndz = dirZ / dLen;

    const av = this.remoteAvatars.get(playerId);
    if (av) {
      av.anim = 'punch';
      av.punchAnimUntil = performance.now() + 310;
      av.targetRotY = Math.atan2(-ndx, -ndz);
    }

    const impactX = x + ndx * 1.1;
    const impactY = y + 1.15;
    const impactZ = z + ndz * 1.1;
    this.particles.spawnRing(impactX, impactY, impactZ, 0xfb923c, 2.2, 0.28);
    this.particles.spawnBurst(impactX, impactY, impactZ, 12, 0xfbbf24, 5.4, 0.16, 4, 0.34);

    const distToSelf = Math.hypot(this.px - x, this.pz - z);
    if (distToSelf < 18) {
      this.audio.punch();
    }

    // Apply light knockback impulse to local player if within strike reach and rules permit
    if (
      this.screen === 'playing' &&
      !this.finished &&
      !this.failedReason &&
      !this.isLocalEliminatedInSquid() &&
      this.isPunchAllowed() &&
      Math.hypot(this.px - impactX, this.pz - impactZ) <= 2.35 &&
      Math.abs(this.py - y) <= 2.2
    ) {
      this.vx += ndx * 9.5;
      this.vz += ndz * 9.5;
      this.vy = Math.max(this.vy, 4.2);
      this.grounded = false;
      this.knockbackTimer = 0.26;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
      this.audio.punchHit();
      this.particles.spawnBurst(this.px, this.py + 1.1, this.pz, 14, 0xfef08a, 6.2, 0.18, 5, 0.38);
    }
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
    this.scene.background = this.textures.getSkyDomeForStage(def.id);
    this.scene.fog = new THREE.Fog(def.fogColor, def.fogNear, def.fogFar);
    this.hemiLight.color.setHex(def.hemiSky);
    this.hemiLight.groundColor.setHex(def.hemiGround);
    this.hemiLight.intensity = def.id === 'monster_mansion' ? 1.05 : 1.18;
    this.keyLight.color.setHex(def.keyColor);
    this.keyLight.intensity = def.keyIntensity;
    this.rimLight.color.setHex(def.rimColor);

    this.clearWeather();
    if (
      def.weather === 'snow' ||
      def.weather === 'embers' ||
      def.weather === 'spray' ||
      def.weather === 'stars'
    ) {
      const count = 150; // lightweight Android-friendly particle budget
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 44;
        positions[i * 3 + 1] = Math.random() * 22 - 4;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 52;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const colorHex =
        def.weather === 'snow'
          ? 0xe0f2fe
          : def.weather === 'spray'
          ? 0x7dd3fc
          : def.weather === 'stars'
          ? 0xa5f3fc
          : 0xf97316;
      const mat = new THREE.PointsMaterial({
        color: colorHex,
        size: def.weather === 'snow' ? 0.34 : def.weather === 'stars' ? 0.32 : def.weather === 'spray' ? 0.3 : 0.28,
        transparent: true,
        opacity: def.weather === 'snow' ? 0.72 : def.weather === 'spray' ? 0.78 : def.weather === 'stars' ? 0.88 : 0.85,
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
      this.squidVisuals.reset();
      this.level.dispose();
      this.level = buildStageLevel(this.scene, this.textures, stageId, difficulty);
      this.applyStageAtmosphere();
    }
    if (!this.isMultiplayer && !isSquidStageId(stageId)) {
      this.soloSquidEngine = null;
      this.lastSoloSquidStageId = null;
      this.squidState = null;
      this.callbacks.onSquidStateUpdate?.(null);
    }
    this.activeBalloonGatePushes.clear();
    this.lastBalloonEventSeq = 0;
    if (!this.isMultiplayer && isSharedBalloonStage(stageId)) {
      this.soloBalloonEngine = new SharedBalloonEngine(
        stageId,
        [{ id: 'solo_hero', name: 'البطل', x: 0, y: 0, z: this.level.startZ, connected: true }],
        this.level.finishZ,
        Date.now(),
        { soloPractice: true }
      );
      this.sharedBalloonState = this.soloBalloonEngine.getSnapshot();
      this.callbacks.onSharedBalloonStateUpdate?.(this.sharedBalloonState);
    } else if (!isSharedBalloonStage(stageId)) {
      this.soloBalloonEngine = null;
      this.sharedBalloonState = null;
      this.sharedBalloonVisuals.clearPairs();
      this.callbacks.onSharedBalloonStateUpdate?.(null);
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

  public setPartyState(state: PartyMatchState | null): void {
    this.partyState = state;
  }

  public setSharedBalloonState(state: SharedBalloonMatchState | null): void {
    this.sharedBalloonState = state;
    if (state) {
      this.processSharedBalloonEvents(state);
    }
  }

  private dispatchSharedBalloonAction(payload: SharedBalloonActionPayload): void {
    if (this.isMultiplayer) {
      this.callbacks.onSharedBalloonAction?.(payload);
    } else if (this.soloBalloonEngine) {
      this.soloBalloonEngine.handleAction(
        'solo_hero',
        payload,
        [{ id: 'solo_hero', name: 'البطل', x: this.px, y: this.py, z: this.pz, connected: true }],
        Date.now()
      );
      const snap = this.soloBalloonEngine.getSnapshot();
      this.sharedBalloonState = snap;
      this.processSharedBalloonEvents(snap);
      this.callbacks.onSharedBalloonStateUpdate?.(snap);
    }
  }

  private processSharedBalloonEvents(state: SharedBalloonMatchState): void {
    if (state.lastEventSeq <= this.lastBalloonEventSeq) return;
    this.lastBalloonEventSeq = state.lastEventSeq;
    const myId = this.selfPlayerId ?? 'solo_hero';
    const myPair = state.pairs.find((p) => p.playerAId === myId || p.playerBId === myId);
    const isMine = myPair && state.lastEventPairId === myPair.pairId;
    if (state.lastEventKind === 'pop') {
      this.audio.balloonPop();
      this.particles.spawnBurst(state.lastEventX, state.lastEventY, state.lastEventZ, 28, myPair?.colorHex ?? 0xff477e, 9.5, 0.25, 14, 0.68);
      if (isMine) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.72);
        this.showBanner(state.lastEventTextAr ?? 'انفجر البالون!', 2.6);
      }
    } else if (state.lastEventKind === 'warn' && isMine) {
      this.audio.balloonStretchWarn();
    } else if (state.lastEventKind === 'impact' && isMine) {
      this.audio.balloonBump();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
    } else if (state.lastEventKind === 'finish' && isMine) {
      this.audio.victory();
      this.particles.spawnConfetti(this.px, this.py + 3.2, this.pz, 48);
    }
  }

  public triggerPartyHideToggle(forceHidden?: boolean): void {
    if (!this.level.def.partyMode || this.level.def.partyMode !== 'monster_hide_seek') return;
    const next = forceHidden !== undefined ? forceHidden : !this.wasHiddenInParty;
    this.wasHiddenInParty = next;
    this.dispatchPartyAction({ action: 'hide_toggle', hidden: next });
  }

  private dispatchPartyAction(payload: PartyActionPayload): void {
    if (this.isMultiplayer) {
      this.callbacks.onPartyAction?.(payload);
    } else if (this.soloPartyEngine) {
      const changed = this.soloPartyEngine.handleAction(
        this.selfPlayerId ?? 'solo_hero',
        payload,
        [
          {
            id: this.selfPlayerId ?? 'solo_hero',
            name: 'البطل',
            x: this.px,
            y: this.py,
            z: this.pz,
            teamId: 'teamA',
            connected: true,
          },
        ],
        Date.now()
      );
      if (changed) {
        this.partyState = this.soloPartyEngine.getSnapshot();
        this.callbacks.onPartyStateUpdate?.(this.partyState);
      }
    }
  }

  private playSquidSoundIfNew(state: SquidTournamentState | null): void {
    const ev = state?.soundEvent;
    if (!ev || ev.id <= this.lastSquidSoundId) return;
    this.lastSquidSoundId = ev.id;
    switch (ev.kind) {
      case 'green':
        this.audio.squidGreenLight();
        break;
      case 'doll_turn':
        this.audio.squidDollTurn();
        break;
      case 'red':
        this.audio.squidRedLight();
        break;
      case 'elim':
        this.audio.squidElim();
        break;
      case 'elim_shot':
        this.audio.squidElimShot();
        window.setTimeout(() => {
          if (!this.disposed) this.audio.squidElimFallScream();
        }, 160);
        break;
      case 'elim_fall':
        this.audio.squidElimFallScream();
        break;
      case 'candy_ok':
        this.audio.squidCandyOk();
        break;
      case 'candy_crack':
        this.audio.squidCandyCrack();
        break;
      case 'tug':
        this.audio.squidTugPull();
        break;
      case 'glass_ok':
        this.audio.squidGlassOk();
        break;
      case 'glass_break':
        this.audio.squidGlassBreak();
        break;
      case 'marble_win':
        this.audio.squidMarbleWin();
        break;
      case 'marble_lose':
        this.audio.squidMarbleLose();
        break;
      case 'cannon_fire':
        this.audio.cannonFire();
        break;
      case 'cannon_boom':
        this.audio.cannonBoom();
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
        break;
      case 'goal':
        this.audio.squidWinnerFanfare();
        break;
      case 'champion':
        this.audio.squidChampion();
        break;
    }
  }

  private playSquidElimVfxIfNew(state: SquidTournamentState | null): void {
    const elim = state?.lastEliminated;
    if (!elim) {
      this.lastSquidElimSeq = 0;
      return;
    }
    if (elim.seq <= this.lastSquidElimSeq) return;
    this.lastSquidElimSeq = elim.seq;
    // Synced crimson shockwave ring + smoke/spark impact at eliminated player's exact position
    this.particles.spawnRing(elim.x, elim.y + 0.25, elim.z, 0xef4444, 4.2, 0.45);
    this.particles.spawnBurst(elim.x, elim.y + 1.1, elim.z, 22, 0xef4444, 6.8, 0.22, 5, 0.55);
    this.particles.spawnBurst(elim.x, elim.y + 1.0, elim.z, 12, 0x94a3b8, 3.8, 0.28, 2, 0.65);

    const myId = this.selfPlayerId ?? 'solo_hero';
    if (elim.playerId === myId) {
      this.knockbackTimer = 0.8;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
      this.vx = 0;
      this.vz = 0;
    } else {
      const av = this.remoteAvatars.get(elim.playerId);
      if (av) {
        av.anim = 'knockback';
      }
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
    }
  }

  private isLocalEliminatedInSquid(): boolean {
    if (!this.squidState || !this.squidState.active) return false;
    const myId = this.selfPlayerId ?? 'solo_hero';
    const me = this.squidState.contestants.find((c) => c.id === myId);
    return Boolean(me && !me.alive);
  }

  public setSquidState(state: SquidTournamentState | null): void {
    this.squidState = state;
    this.playSquidSoundIfNew(state);
    this.playSquidElimVfxIfNew(state);
    if (state && state.stageId === 'squid_glass_bridge' && this.level.squidGlassPanels) {
      const myId = this.selfPlayerId ?? 'solo_hero';
      const me = state.contestants.find((c) => c.id === myId);
      if (me && me.alive && me.bridgeFinished && this.pz > -52) {
        this.px = 0;
        this.py = this.level.def.startY + 0.05;
        this.pz = -54;
        this.vx = 0;
        this.vy = 0;
        this.vz = 0;
      }
    }
  }

  public startSoloSquidTournament(startAtRound = 0, singleRound = false): void {
    this.isMultiplayer = false;
    this.lastSquidSoundId = 0;
    this.soloSquidEngine = new SquidTournamentEngine(
      [
        {
          id: this.selfPlayerId ?? 'solo_hero',
          name: 'البطل',
          appearance: this.currentAppearance,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vz: 0,
          connected: true,
        },
      ],
      Date.now(),
      { practiceMode: true, startAtRound, singleRound }
    );
    const snap = this.soloSquidEngine.getSnapshot();
    this.squidState = snap;
    this.lastSoloSquidStageId = snap.stageId;
    this.loadStage(snap.stageId, this.difficulty, 'race');
    this.setScreen('playing');
    this.callbacks.onSquidStateUpdate?.(snap);
  }

  public clearSoloSquidTournament(): void {
    this.soloSquidEngine = null;
    this.lastSoloSquidStageId = null;
    this.squidState = null;
    this.spectateIndex = 0;
    this.squidVisuals.reset();
    this.callbacks.onSquidStateUpdate?.(null);
  }

  public cycleSpectator(dir: 1 | -1): void {
    const aliveIds = this.squidState
      ? new Set(this.squidState.contestants.filter((c) => c.alive).map((c) => c.id))
      : null;
    const candidates = Array.from(this.remoteAvatars.keys()).filter(
      (id) => !aliveIds || aliveIds.has(id)
    );
    if (candidates.length === 0) return;
    this.spectateIndex = (this.spectateIndex + dir + candidates.length) % candidates.length;
  }

  public dispatchSquidAction(payload: SquidActionPayload): void {
    // Visual teleport feedback on Glass Bridge jumps
    if (payload.action === 'glass_step' && this.stageId === 'squid_glass_bridge') {
      const targetRow = this.squidState?.bridgeRows[payload.rowIndex];
      const targetZ = -1.5 - payload.rowIndex * 5.0;
      const targetX = payload.side === 'left' ? -3.0 : 3.0;
      this.px = targetX;
      this.pz = targetZ;
      this.py = this.level.def.startY + 0.35;
      this.vx = 0;
      this.vy = 2.6;
      this.vz = 0;
      if (targetRow && payload.side === targetRow.safeSide && payload.rowIndex === 9) {
        this.px = 0;
        this.pz = -54;
      }
    }

    if (this.isMultiplayer) {
      this.callbacks.onSquidAction?.(payload);
    } else if (this.soloSquidEngine) {
      const myId = this.selfPlayerId ?? 'solo_hero';
      const changed = this.soloSquidEngine.handleAction(
        myId,
        payload,
        [
          {
            id: myId,
            name: 'البطل',
            appearance: this.currentAppearance,
            x: this.px,
            y: this.py,
            z: this.pz,
            vx: this.vx,
            vz: this.vz,
            connected: true,
          },
        ],
        true,
        Date.now()
      );
      if (changed) {
        const snap = this.soloSquidEngine.getSnapshot();
        this.setSquidState(snap);
        this.callbacks.onSquidStateUpdate?.(snap);
      }
    }
  }

  public resetRace(spawnX = 0, spawnZ?: number): void {
    const def = this.level.def;
    const diff = getDifficultyConfig(this.difficulty);
    const sz = spawnZ ?? def.startZ;
    this.level.resetDynamicState();
    this.partyVisuals.hideAll();
    this.partyVisuals.clearChests();
    this.wasHiddenInParty = false;
    this.partyActionCooldown = 0;
    if (def.partyMode && !this.isMultiplayer) {
      this.soloPartyEngine = new PartyMatchEngine(
        def.partyMode,
        [
          {
            id: this.selfPlayerId ?? 'solo_hero',
            name: 'البطل',
            x: spawnX,
            y: def.startY,
            z: sz,
            teamId: 'teamA',
            connected: true,
          },
        ],
        Date.now()
      );
      this.partyState = this.soloPartyEngine.getSnapshot();
      this.callbacks.onPartyStateUpdate?.(this.partyState);
    } else if (!def.partyMode) {
      this.soloPartyEngine = null;
      this.partyState = null;
      this.callbacks.onPartyStateUpdate?.(null);
    }
    this.resetAllInputs();
    this.px = spawnX;
    this.py = def.startY + 0.05;
    this.pz = sz;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.rotY = 0;
    this.camYaw = 0;
    this.camPitch = def.finishType === 'height' ? 0.38 : def.id === 'squid_red_green' ? 0.36 : 0.34;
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
    this.punchTimer = 0;
    this.punchCooldown = 0;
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
    this.balloonPuffs = 0;
    this.balloonPuffCooldown = 0;
    this.balloonSplashAccum = 0;
    this.balloonSpikeCooldown = 0;
    this.balloonWobble = 0;
    this.mansionHidden = false;
    this.monsterAlert = false;
    this.monsterCatchCooldown = 0;
    this.trapDoorCooldown = 0;
    this.exitLockedBannerCooldown = 0;
    if (this.level.balloonMesh) {
      this.level.balloonMesh.position.set(this.px, this.py + 2.25, this.pz);
      this.level.balloonMesh.rotation.set(0, 0, 0);
    }
    this.playerRig.root.scale.setScalar(1);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.rotY;
    this.keyLight.position.set(this.px + 18, this.py + 32, this.pz + 22);
    this.keyLight.target.position.set(this.px, this.py, this.pz);
    this.emitHud();
  }

  public applyRemoteBalloonPuff(dirX: number, dirZ: number, power: number): void {
    if (this.stageId !== 'balloon_slide' || this.screen !== 'playing' || this.finished) return;
    const p = Math.min(1.6, Math.max(0.4, power));
    this.vx += dirX * 5.4 * p;
    this.vz += dirZ * 6.2 * p;
    this.balloonPuffs += 1;
    this.balloonWobble = 0.5;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    this.audio.airPuff(0.88 + Math.random() * 0.28);
    const bx = this.level.balloonMesh?.position.x ?? this.px;
    const by = this.level.balloonMesh?.position.y ?? this.py + 2.1;
    const bz = (this.level.balloonMesh?.position.z ?? this.pz) + 3.1;
    this.particles.spawnBurst(bx, by, bz, 12, 0xf8fafc, 5.2, 0.26, 2, 0.42);
  }

  public applyRemoteMansionKeys(collectedKeys: string[]): void {
    if (this.stageId !== 'monster_mansion' || !this.level.collectMansionKeyById) return;
    let newlyAdded = 0;
    for (const keyId of collectedKeys) {
      if (this.level.collectMansionKeyById(keyId)) newlyAdded++;
    }
    if (newlyAdded > 0) {
      const total = this.level.mansionKeys?.length ?? 3;
      const done = this.level.mansionKeys?.filter((k) => k.collected).length ?? 0;
      if (done >= total) {
        this.audio.doorUnlock();
        this.showBanner('تم فتح بوابة الهروب!', 2.2);
      } else {
        this.audio.keyPickup();
        this.showBanner(`تم جمع مفتاح (${done}/${total})`, 1.6);
      }
      this.emitHud();
    }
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
    if (avatar.emoteSprite) {
      this.scene.remove(avatar.emoteSprite);
      avatar.emoteSprite.material.dispose();
    }
    this.scene.remove(avatar.rig.root);
    avatar.rig.dispose();
    this.remoteAvatars.delete(playerId);
  }

  public clearRemotePlayers(): void {
    for (const avatar of this.remoteAvatars.values()) {
      if (avatar.emoteSprite) {
        this.scene.remove(avatar.emoteSprite);
        avatar.emoteSprite.material.dispose();
      }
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
    const isTimed = this.mode === 'time_trial' || Boolean(this.level.def.alwaysTimed);
    const limitMs = isTimed ? getTimeLimitSec(this.stageId, this.difficulty) * 1000 : null;
    const timeRemainingMs =
      limitMs !== null ? Math.max(0, limitMs + this.timeBonusMs - this.elapsedMs) : null;
    const mansionKeysTotal = this.level.mansionKeys?.length ?? null;
    const mansionKeys =
      this.level.mansionKeys !== undefined
        ? this.level.mansionKeys.filter((k) => k.collected).length
        : null;
    this.callbacks.onHudUpdate({
      elapsedMs: this.elapsedMs,
      timeRemainingMs,
      progress: this.computeProgress(),
      checkpointIndex: this.checkpointIndex,
      totalCheckpoints: this.level.checkpoints.length,
      dashCooldownRatio: Math.max(0, Math.min(1, this.dashCooldown / DASH_COOLDOWN)),
      punchCooldownRatio: Math.max(0, Math.min(1, this.punchCooldown / PUNCH_COOLDOWN)),
      punchAllowed: this.isPunchAllowed(),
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
          : this.level.def.teamMode === 'balloon'
          ? (this.finished ? 1 : 0) +
            Array.from(this.remoteAvatars.values()).filter((a) => a.finished).length
          : null,
      teamTotalCount:
        this.level.def.teamMode === 'mirror'
          ? 2
          : this.level.def.teamMode === 'chain' || this.level.def.teamMode === 'balloon'
          ? 1 + this.remoteAvatars.size
          : null,
      balloonPuffs: this.stageId === 'balloon_slide' ? this.balloonPuffs : null,
      mansionKeys,
      mansionKeysTotal,
      mansionSwitches:
        this.stageId === 'monster_mansion' && this.level.mansionSwitches
          ? this.level.mansionSwitches.filter((s) => s.activated).length
          : null,
      mansionSwitchesTotal:
        this.stageId === 'monster_mansion' && this.level.mansionSwitches
          ? this.level.mansionSwitches.length
          : null,
      mansionFloor: this.stageId === 'monster_mansion' ? (this.py >= 3.5 ? 2 : 1) : null,
      mansionHidden: this.stageId === 'monster_mansion' ? this.mansionHidden : false,
      monsterAlert: this.stageId === 'monster_mansion' ? this.monsterAlert : false,
      monsterChasing:
        this.stageId === 'monster_mansion' && this.level.mansionMonsters
          ? this.level.mansionMonsters.some((m) => m.aiState === 'chase')
          : false,
    });
  }

  private updatePlayer(dt: number): void {
    const grav = GRAVITY * (this.level.def.gravityScale ?? 1.0);
    if (this.finished || this.failedReason) {
      this.vy -= grav * dt;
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
      if (this.screen === 'menu') {
        if (this.menuDanceBoost > 0) this.menuDanceBoost = Math.max(0, this.menuDanceBoost - dt);
        const cycle = this.simTime % 13.5;
        const menuAnim: PlayerAnimState =
          this.menuDanceBoost > 0 ? 'emote' : cycle < 5.0 ? 'emote' : cycle < 9.2 ? 'victory' : 'idle';
        this.anim = menuAnim;
        this.playerRig.root.position.set(this.px, this.py, this.pz);
        // Face the camera heroically with gentle alive sway
        this.playerRig.root.rotation.y = Math.PI + Math.sin(this.simTime * 0.7) * 0.16;
        this.playerRig.updateAnimation(dt, menuAnim, 0, 1, 0);
        this.keyLight.position.set(this.px + 14, this.py + 26, this.pz + 20);
        this.keyLight.target.position.set(this.px, this.py, this.pz);
      } else if (this.screen === 'lobby') {
        this.anim = 'emote';
        this.playerRig.root.position.set(this.px, this.py, this.pz);
        this.playerRig.root.rotation.y = Math.PI + Math.sin(this.simTime * 0.5) * 0.12;
        this.playerRig.updateAnimation(dt, 'emote', 0, 1, 0);
      } else {
        this.anim = 'idle';
        this.playerRig.root.position.set(this.px, this.py, this.pz);
        this.playerRig.root.rotation.y = this.rotY;
        this.playerRig.updateAnimation(dt, 'idle', 0, 1, 0);
      }
      return;
    }

    const def = this.level.def;
    this.elapsedMs += dt * 1000;

    // Time Trial or mandatory stage timer countdown check
    if (this.mode === 'time_trial' || def.alwaysTimed) {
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

    const spectating = this.isLocalEliminatedInSquid();
    let moveRight = spectating ? 0 : this.touchInput.moveX;
    let moveFwd = spectating ? 0 : this.touchInput.moveY;
    if (!spectating) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;
    }

    if (this.keys.has('KeyQ')) this.camYaw += 1.6 * dt;
    if (this.keys.has('KeyC')) this.camYaw -= 1.6 * dt;

    const mag = Math.hypot(moveRight, moveFwd);
    if (mag > 1) {
      moveRight /= mag;
      moveFwd /= mag;
    }

    const isPureRunRound = this.stageId === 'squid_red_green';
    if (!spectating && !isPureRunRound && (this.keyJumpJustPressed || this.touchInput.jumpJustPressed)) {
      this.jumpBufferTimer = JUMP_BUFFER;
    }
    const wantDash = !spectating && !isPureRunRound && (this.keyDashJustPressed || this.touchInput.dashJustPressed);
    const wantPunch = !spectating && !isPureRunRound && (this.keyPunchJustPressed || Boolean(this.touchInput.punchJustPressed));
    this.keyJumpJustPressed = false;
    this.touchInput.jumpJustPressed = false;
    this.keyDashJustPressed = false;
    this.touchInput.dashJustPressed = false;
    this.keyPunchJustPressed = false;
    this.touchInput.punchJustPressed = false;

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.punchCooldown = Math.max(0, this.punchCooldown - dt);
    this.punchTimer = Math.max(0, this.punchTimer - dt);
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
    const hasMove = Math.hypot(wishX, wishZ) > 0.12;

    const effectiveMoveSpeed = this.boostTimer > 0 ? MOVE_SPEED * 1.65 : MOVE_SPEED;

    this.balloonPuffCooldown = Math.max(0, this.balloonPuffCooldown - dt);
    this.balloonSpikeCooldown = Math.max(0, this.balloonSpikeCooldown - dt);
    this.balloonWobble = Math.max(0, this.balloonWobble - dt * 1.8);
    this.monsterCatchCooldown = Math.max(0, this.monsterCatchCooldown - dt);
    this.trapDoorCooldown = Math.max(0, this.trapDoorCooldown - dt);
    this.exitLockedBannerCooldown = Math.max(0, this.exitLockedBannerCooldown - dt);

    // Stage 9: Crazy Balloon Water Slide — hilarious cartoon air-puff propulsion!
    if (this.stageId === 'balloon_slide') {
      // Gentle downhill slide glide + responsive steering along curves
      this.vz = THREE.MathUtils.damp(this.vz, -11.4 + (-moveFwd) * 2.2, 2.2, dt);
      this.vx = THREE.MathUtils.damp(this.vx, moveRight * 10.6, 5.2, dt);

      const wantPuff = wantDash || this.jumpBufferTimer > 0;
      if (wantPuff && this.balloonPuffCooldown <= 0) {
        this.jumpBufferTimer = 0;
        this.balloonPuffCooldown = 0.34;
        const pDirX = Math.abs(moveRight) > 0.1 ? moveRight * 0.85 : 0;
        const pDirZ = -1.0;
        this.vx += pDirX * 7.2;
        this.vz += pDirZ * 6.4;
        this.balloonPuffs += 1;
        this.balloonWobble = 0.65;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
        this.audio.airPuff(0.92 + Math.random() * 0.24);
        const bx = this.level.balloonMesh?.position.x ?? this.px;
        const by = this.level.balloonMesh?.position.y ?? this.py + 2.1;
        const bz = (this.level.balloonMesh?.position.z ?? this.pz) + 3.1;
        this.particles.spawnBurst(bx, by, bz, 16, 0xf8fafc, 6.2, 0.3, 2, 0.45);
        this.callbacks.onBalloonPuff?.(pDirX, pDirZ, 1.0);
      }

      // Water splash trail
      this.balloonSplashAccum += dt;
      if (this.balloonSplashAccum >= 0.09) {
        this.balloonSplashAccum = 0;
        this.particles.spawnBurst(this.px, this.py + 0.15, this.pz + 0.8, 3, 0x7dd3fc, 2.8, 0.16, 4, 0.28);
      }
    } else if (
      wantPunch &&
      this.isPunchAllowed() &&
      this.punchCooldown <= 0 &&
      this.stumbleTimer <= 0 &&
      this.knockbackTimer <= 0
    ) {
      this.punchTimer = PUNCH_DURATION;
      this.punchCooldown = PUNCH_COOLDOWN;
      const rawDirX = hasMove ? wishX : -Math.sin(this.rotY);
      const rawDirZ = hasMove ? wishZ : -Math.cos(this.rotY);
      const dLen = Math.hypot(rawDirX, rawDirZ) || 1;
      const dirX = rawDirX / dLen;
      const dirZ = rawDirZ / dLen;
      this.rotY = Math.atan2(-dirX, -dirZ);
      this.vx += dirX * 3.4;
      this.vz += dirZ * 3.4;
      this.squashY = 0.88;
      this.audio.punch();
      const fxX = this.px + dirX * 1.15;
      const fxY = this.py + 1.15;
      const fxZ = this.pz + dirZ * 1.15;
      this.particles.spawnRing(fxX, fxY, fxZ, 0xfb923c, 2.1, 0.25);
      this.particles.spawnBurst(fxX, fxY, fxZ, 12, 0xfbbf24, 5.2, 0.16, 4, 0.32);
      this.callbacks.onPunch?.(dirX, dirZ);

      // Hit check nearby remote players
      for (const [rid, av] of this.remoteAvatars.entries()) {
        const dx = av.rig.root.position.x - this.px;
        const dz = av.rig.root.position.z - this.pz;
        const dist = Math.hypot(dx, dz);
        if (dist <= 3.4) {
          const dot = (dx * dirX + dz * dirZ) / Math.max(0.01, dist);
          if (dot > -0.15) {
            this.audio.punchHit();
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
            this.particles.spawnBurst(
              av.rig.root.position.x,
              av.rig.root.position.y + 1.2,
              av.rig.root.position.z,
              16,
              0xfef08a,
              6.6,
              0.2,
              5,
              0.38
            );
            const sq = this.squidState;
            if (sq && sq.active && sq.roundId === 'final_arena' && this.squidActionCooldown <= 0) {
              const rc = sq.contestants.find((c) => c.id === rid);
              if (rc && rc.alive) {
                this.squidActionCooldown = 0.55;
                this.dispatchSquidAction({ action: 'final_strike', targetPlayerId: rid });
              }
            }
            break;
          }
        }
      }
    } else if (wantDash && this.dashCooldown <= 0 && this.stumbleTimer <= 0) {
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

    if (this.stageId === 'balloon_slide') {
      // Face downhill along the water slide with slight tilt into turns
      const targetRotY = THREE.MathUtils.clamp(-moveRight * 0.28, -0.42, 0.42);
      this.rotY = THREE.MathUtils.damp(this.rotY, targetRotY, 8, dt);
    } else if (this.dashTimer > 0) {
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
      // Ice surface gives authentic slippery momentum drift; Red-Green stops crisply when player releases stick!
      const groundAccel = this.onIce ? 2.5 : this.stageId === 'squid_red_green' && !hasMove ? 32 : 14.5;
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

    // Shared Balloon Co-op elastic tether & partner fall-weight pull
    if (isSharedBalloonStage(this.stageId) && this.sharedBalloonState?.active) {
      const myId = this.selfPlayerId ?? 'solo_hero';
      const myPair = this.sharedBalloonState.pairs.find(
        (p) => p.playerAId === myId || p.playerBId === myId
      );
      if (myPair && myPair.status === 'active') {
        const partnerId = myPair.playerAId === myId ? myPair.playerBId : myPair.playerAId;
        const partnerAv = partnerId ? this.remoteAvatars.get(partnerId) : null;
        if (partnerAv) {
          const tx = partnerAv.rig.root.position.x;
          const ty = partnerAv.rig.root.position.y;
          const tz = partnerAv.rig.root.position.z;
          const dx = tx - this.px;
          const dy = ty - this.py;
          const dz = tz - this.pz;
          const dist = Math.hypot(dx, dy, dz);
          if (dist > SHARED_BALLOON_SAFE_DIST && dist > 0.01) {
            const stretch = Math.min(dist - SHARED_BALLOON_SAFE_DIST, SHARED_BALLOON_MAX_DIST - SHARED_BALLOON_SAFE_DIST + 2);
            const pull = stretch * 5.4;
            this.vx += (dx / dist) * pull * dt;
            this.vz += (dz / dist) * pull * dt;
            // Weight drag when partner is falling below you!
            if (dy < -2.35) {
              this.vy += Math.max(-7.5, dy * 1.45) * dt;
            }
            // Hard elastic leash clamp so linked players stay connected around max tether length
            if (dist > SHARED_BALLOON_MAX_DIST + 0.65) {
              const pullIn = (dist - (SHARED_BALLOON_MAX_DIST + 0.65)) * 0.35;
              this.px += (dx / dist) * pullIn;
              this.pz += (dz / dist) * pullIn;
            }
          }
        }
      } else if (myPair && myPair.status === 'popped') {
        this.vx *= 0.2;
        this.vz *= 0.2;
      }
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
        if (this.stageId === 'space_escape') {
          this.audio.lowGravJump();
          this.particles.spawnBurst(this.px, this.py + 0.08, this.pz, 9, 0x67e8f9, 3.2, 0.18, 3, 0.42);
        } else {
          this.audio.jump();
          this.particles.spawnBurst(this.px, this.py + 0.08, this.pz, 6, 0x94a3b8, 2.6, 0.15, 5, 0.32);
        }
      } else if (this.jumpsRemaining > 0) {
        // Fun mid-air Double Jump with forward flip & golden ring burst!
        this.vy = DOUBLE_JUMP_VELOCITY;
        this.jumpsRemaining -= 1;
        this.jumpBufferTimer = 0;
        this.doubleJumpAnimTimer = 0.44;
        this.squashY = 1.22;
        if (this.stageId === 'space_escape') {
          this.audio.lowGravJump();
          this.particles.spawnBurst(this.px, this.py + 0.16, this.pz, 14, 0xe879f9, 4.6, 0.2, 2, 0.44);
        } else {
          this.audio.doubleJump();
          this.particles.spawnBurst(this.px, this.py + 0.16, this.pz, 12, 0xfbbf24, 4.8, 0.2, 3, 0.38);
        }
      }
    }

    this.vy -= grav * dt;
    if (this.vy < -32) this.vy = -32;

    this.px += this.vx * dt;
    this.py += this.vy * dt;
    this.pz += this.vz * dt;

    this.px = THREE.MathUtils.clamp(this.px, -def.boundsX, def.boundsX);
    this.pz = THREE.MathUtils.clamp(this.pz, def.boundsZMin, def.boundsZMax);

    const groundHit = this.level.queryGround(this.px, this.py, this.pz, PLAYER_RADIUS);
    const wasGrounded = this.grounded;
    this.onIce = false;
    if (groundHit && this.vy <= Math.max(0.6, groundHit.platform.vy + 0.45)) {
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
        if (this.stageId === 'giant_kitchen') {
          this.audio.kitchenClang();
          this.particles.spawnBurst(this.px, this.py + 0.15, this.pz, 12, 0xf472b6, 5.2, 0.2, 8, 0.45);
        } else if (this.stageId === 'space_escape') {
          this.audio.lowGravJump();
          this.particles.spawnBurst(this.px, this.py + 0.15, this.pz, 12, 0x38bdf8, 5.4, 0.2, 6, 0.45);
        } else {
          this.audio.boing();
          this.particles.spawnBurst(this.px, this.py + 0.15, this.pz, 10, 0xf97316, 5.2, 0.2, 8, 0.45);
        }
      } else {
        if (!wasGrounded && this.vy < -5) {
          this.squashY = 0.74;
          this.landAnimTimer = 0.16;
          this.audio.land();
          this.particles.spawnDust(this.px, this.py + 0.05, this.pz, 5, this.onIce ? 0xe0f2fe : 0xcbd5e1);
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
      if (this.dustAccum >= (this.boostTimer > 0 ? 0.06 : 0.14)) {
        this.dustAccum = 0;
        if (this.boostTimer > 0) {
          this.particles.spawnSpeedTrail(this.px, this.py + 0.18, this.pz, 0x34d399);
        } else {
          this.particles.spawnDust(this.px, this.py + 0.08, this.pz, 1, this.onIce ? 0xe0f2fe : 0xcbd5e1);
        }
      }
    }

    // Stage 9: Waterslide curve rails & spike collision bounce
    if (this.stageId === 'balloon_slide' && this.level.slideCenterAt) {
      const c = this.level.slideCenterAt(this.pz);
      if (this.pz < this.level.startZ - 3 && this.pz > this.level.finishZ + 6) {
        this.py = Math.max(this.py, c.y);
      }
      const offset = this.px - c.x;
      const safeLimit = c.halfWidth - 0.85;
      if (Math.abs(offset) > safeLimit && this.pz < this.level.startZ - 6 && this.pz > this.level.finishZ + 6) {
        const side = Math.sign(offset) || 1;
        this.px = c.x + side * safeLimit;
        this.vx = -side * Math.max(7.5, Math.abs(this.vx) * 0.7);
        if (this.balloonSpikeCooldown <= 0) {
          this.balloonSpikeCooldown = 0.52;
          this.balloonWobble = 0.9;
          this.shakeIntensity = 0.42;
          this.audio.knockback();
          this.audio.waterSplash();
          this.particles.spawnWaterSplash(this.px + side * 0.5, this.py + 0.5, this.pz, 12);
          this.particles.spawnCartoonExplosion(this.px + side * 0.5, this.py + 0.9, this.pz, 0xff3b6b);
          this.showBanner('احذر الأشواك!', 0.9);
        }
      }
      if (this.level.balloonMesh) {
        this.level.balloonMesh.position.set(
          this.px,
          this.py + 2.25 + Math.sin(this.simTime * 5.2) * 0.14,
          this.pz - 0.35
        );
        this.level.balloonMesh.rotation.z =
          -THREE.MathUtils.clamp(this.vx * 0.032, -0.32, 0.32) +
          Math.sin(this.simTime * 22) * this.balloonWobble * 0.16;
        this.level.balloonMesh.rotation.x = 0.08 + Math.cos(this.simTime * 18) * this.balloonWobble * 0.08;
        const puffScale = 1 + this.balloonWobble * 0.14;
        this.level.balloonMesh.scale.set(puffScale, 1 - this.balloonWobble * 0.08, puffScale);
      }
    }

    // Stage 10: MASSIVE 2-Floor Monster Mansion — walls, switches, keys, hiding zones & REAL CHASE AI!
    if (this.stageId === 'monster_mansion') {
      // Data-driven solid exterior & interior wall collision respecting floor height
      if (this.level.mansionWalls) {
        const pRad = PLAYER_RADIUS + 0.15;
        for (const w of this.level.mansionWalls) {
          if (this.py + PLAYER_HEIGHT < w.y || this.py > w.y + w.height - 0.15) continue;
          const halfW = w.width / 2 + pRad;
          const halfD = w.depth / 2 + pRad;
          const dx = this.px - w.x;
          const dz = this.pz - w.z;
          if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
            const penX = halfW - Math.abs(dx);
            const penZ = halfD - Math.abs(dz);
            if (penX < penZ) {
              this.px += dx >= 0 ? penX : -penX;
              this.vx = 0;
            } else {
              this.pz += dz >= 0 ? penZ : -penZ;
              this.vz = 0;
            }
          }
        }
      }

      // Floor-aware hiding spots (wardrobes / velvet alcoves on both floors!)
      this.mansionHidden = Boolean(
        this.level.mansionHidingZones?.some(
          (hz) =>
            Math.abs(this.py - hz.y) < 3.0 &&
            Math.hypot(this.px - hz.x, this.pz - hz.z) <= hz.radius
        )
      );
      const targetScale = this.mansionHidden ? 0.68 : 1.0;
      const curS = THREE.MathUtils.damp(this.playerRig.root.scale.y, targetScale, 12, dt);
      this.playerRig.root.scale.set(1, curS, 1);

      // Floor Pressure-Plate Switches (Puzzle objectives lighting up vault power cables!)
      if (this.level.mansionSwitches && this.level.activateMansionSwitchById) {
        for (const sw of this.level.mansionSwitches) {
          if (sw.activated) continue;
          if (
            Math.abs(this.py - sw.y) < 1.8 &&
            Math.hypot(this.px - sw.x, this.pz - sw.z) <= sw.radius
          ) {
            this.level.activateMansionSwitchById(sw.id);
            this.timeBonusMs += 5000;
            const swDone = this.level.mansionSwitches.filter((s) => s.activated).length;
            const swTotal = this.level.mansionSwitches.length;
            this.audio.checkpoint();
            this.particles.spawnSparks(sw.x, sw.y + 0.6, sw.z, 0x34d399, 16);
            this.particles.spawnRing(sw.x, sw.y + 0.1, sw.z, 0x34d399, 4.2, 0.5);
            this.showBanner(`تم تفعيل ${sw.labelAr}! (${swDone}/${swTotal}) +5 ثوانٍ`, 2.2);
            this.emitHud();
          }
        }
      }

      // Golden puzzle keys pickup (floor-aware!)
      if (this.level.mansionKeys && this.level.collectMansionKeyById) {
        const total = this.level.mansionKeys.length;
        for (const k of this.level.mansionKeys) {
          if (k.collected) continue;
          if (
            Math.abs(this.py - (k.y - 1.5)) < 3.2 &&
            Math.hypot(this.px - k.x, this.pz - k.z) <= 2.15
          ) {
            this.level.collectMansionKeyById(k.id);
            const done = this.level.mansionKeys.filter((item) => item.collected).length;
            this.particles.spawnBurst(k.x, k.y, k.z, 18, 0xfbbf24, 5.8, 0.24, 8, 0.48);
            this.particles.spawnRing(k.x, k.y - 1.2, k.z, 0xfde047, 3.8, 0.45);
            if (done >= total) {
              this.level.unlockMansionExit?.();
              this.audio.doorUnlock();
              this.showBanner('تم فتح بوابة الهروب العملاقة!', 2.6);
            } else {
              this.audio.keyPickup();
              this.showBanner(`مفتاح ذهبي! (${done}/${total})`, 1.9);
            }
            this.callbacks.onMansionKey?.(k.id);
            this.emitHud();
          }
        }
      }

      // Trap Doors + Locked Exit Gate (data-driven!)
      if (this.level.mansionDoors) {
        for (const door of this.level.mansionDoors) {
          if (door.isExit) {
            if (
              !door.opened &&
              this.pz < door.z + 1.85 &&
              this.pz > door.z - 1.5 &&
              Math.abs(this.px - door.x) < door.width / 2 + 1.2
            ) {
              this.pz = door.z + 1.85;
              this.vz = Math.max(0, this.vz);
              if (this.exitLockedBannerCooldown <= 0) {
                this.exitLockedBannerCooldown = 2.0;
                this.audio.trapDoor();
                const done = this.level.mansionKeys?.filter((k) => k.collected).length ?? 0;
                const total = this.level.mansionKeys?.length ?? 4;
                this.showBanner(`البوابة مغلقة! اجمع المفاتيح (${done}/${total})`, 1.9);
              }
            }
            continue;
          }
          if (
            door.isTrap &&
            Math.abs(this.py - door.y) < 3.0 &&
            Math.abs(this.pz - door.z) < 1.35 &&
            Math.abs(this.px - door.x) < door.width / 2 + 0.35
          ) {
            if (this.trapDoorCooldown <= 0) {
              this.trapDoorCooldown = 0.85;
              this.pz = door.z + 3.4;
              this.vz = 9.5;
              this.vy = 4.5;
              this.stumbleTimer = 0.48;
              this.shakeIntensity = 0.46;
              this.audio.trapDoor();
              this.particles.spawnCartoonExplosion(door.x, 1.8, door.z + 0.8, 0xc026d3);
              this.showBanner('باب فخ! جرّب باباً آخر أو اصعد للطابق العلوي', 1.8);
            }
          }
        }
      }

      // REAL Floor-Aware Monster AI: PATROL -> CHASE -> SEARCH -> RETURN
      let anyAlert = false;
      if (this.level.mansionMonsters) {
        for (const m of this.level.mansionMonsters) {
          const sameFloor = Math.abs(this.py - m.y) < 3.4;
          const dx = this.px - m.x;
          const dz = this.pz - m.z;
          const dist = Math.hypot(dx, dz);
          let sees = false;
          if (sameFloor && !this.mansionHidden && dist < m.sightDist) {
            const fx = -Math.sin(m.yaw);
            const fz = -Math.cos(m.yaw);
            const dot = (dx * fx + dz * fz) / Math.max(0.001, dist);
            if (dot >= m.sightCos || dist < 3.2 || m.aiState === 'chase') {
              sees = true;
            }
          }

          if (sees) {
            m.aiState = 'chase';
            m.lastSeenX = this.px;
            m.lastSeenZ = this.pz;
            m.searchTimer = 2.8;
            m.alert = true;
            anyAlert = true;
          } else if (m.aiState === 'chase') {
            m.aiState = 'search';
            m.searchTimer = 2.2;
            m.alert = true;
            anyAlert = true;
          } else if (m.aiState === 'search') {
            m.searchTimer -= dt;
            m.alert = true;
            if (m.searchTimer <= 0) {
              m.aiState = 'patrol';
              m.alert = false;
            }
          } else {
            m.alert = false;
          }

          // Compute AI target & movement speed
          let targetX = m.waypoints[m.wpIdx][0];
          let targetZ = m.waypoints[m.wpIdx][1];
          let moveSpd = m.speed;

          if (m.aiState === 'chase') {
            targetX = this.px;
            targetZ = this.pz;
            moveSpd = m.chaseSpeed;
          } else if (m.aiState === 'search') {
            targetX = m.lastSeenX;
            targetZ = m.lastSeenZ;
            moveSpd = m.speed * 0.9;
          } else {
            const tdx = targetX - m.x;
            const tdz = targetZ - m.z;
            if (Math.hypot(tdx, tdz) < 0.75) {
              m.wpIdx = (m.wpIdx + 1) % m.waypoints.length;
              targetX = m.waypoints[m.wpIdx][0];
              targetZ = m.waypoints[m.wpIdx][1];
            }
          }

          // Move monster smoothly inside mansion bounds (no escaping off upper skybridge!)
          const mxDir = targetX - m.x;
          const mzDir = targetZ - m.z;
          const mDist = Math.hypot(mxDir, mzDir);
          if (mDist > 0.2) {
            const step = Math.min(mDist, moveSpd * dt);
            const nextX = m.x + (mxDir / mDist) * step;
            const nextZ = m.z + (mzDir / mDist) * step;
            // Clamp monster cleanly inside mansion walls (prevent clipping through library/dining dividers!)
            let candX = nextX;
            let candZ = nextZ;
            if (m.y > 2) {
              candX = THREE.MathUtils.clamp(candX, -24, 24);
              candZ = THREE.MathUtils.clamp(candZ, -90, -48);
            } else {
              candX = THREE.MathUtils.clamp(candX, -24, 24);
              candZ = THREE.MathUtils.clamp(candZ, -126, -18);
            }
            if (this.level.mansionWalls) {
              const mRad = 1.2;
              for (const w of this.level.mansionWalls) {
                if (m.y + 3.0 < w.y || m.y > w.y + w.height - 0.15) continue;
                const hw = w.width / 2 + mRad;
                const hd = w.depth / 2 + mRad;
                const wdx = candX - w.x;
                const wdz = candZ - w.z;
                if (Math.abs(wdx) < hw && Math.abs(wdz) < hd) {
                  const penX = hw - Math.abs(wdx);
                  const penZ = hd - Math.abs(wdz);
                  if (penX < penZ) candX += wdx >= 0 ? penX : -penX;
                  else candZ += wdz >= 0 ? penZ : -penZ;
                }
              }
            }
            m.x = candX;
            m.z = candZ;
            const targetYaw = Math.atan2(-mxDir, -mzDir);
            let dyaw = targetYaw - m.yaw;
            while (dyaw > Math.PI) dyaw -= Math.PI * 2;
            while (dyaw < -Math.PI) dyaw += Math.PI * 2;
            m.yaw += dyaw * Math.min(1, dt * (m.aiState === 'chase' ? 9 : 4.5));
          }

          if (sameFloor && !this.mansionHidden && this.monsterCatchCooldown <= 0 && dist < 2.25) {
            this.monsterCatchCooldown = 1.65;
            this.audio.monsterGrowl();
            this.shakeIntensity = 0.58;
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
            const catchX = this.px;
            const catchY = this.py;
            const catchZ = this.pz;
            this.particles.spawnCartoonExplosion(catchX, catchY + 1.0, catchZ, 0xef4444);
            this.px = this.respawnX;
            this.py = this.respawnY + 0.4;
            this.pz = this.respawnZ;
            this.vx = 0;
            this.vz = 0;
            m.aiState = 'patrol';
            m.alert = false;
            this.showBanner('أمسك بك الوحش! اهرب أو اختبئ في الخزائن الخضراء', 2.0);
            this.particles.spawnRing(this.px, this.py + 0.1, this.pz, 0x10b981, 3.6, 0.45);
          }
        }
      }
      if (anyAlert && !this.monsterAlert) {
        this.audio.monsterGrowl();
      }
      this.monsterAlert = anyAlert;
    } else {
      this.mansionHidden = false;
      this.monsterAlert = false;
      if (Math.abs(this.playerRig.root.scale.y - 1) > 0.01) {
        this.playerRig.root.scale.setScalar(1);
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
        this.stumbleTimer = this.stageId === 'balloon_slide' ? 0.32 : 0.66;
        this.knockbackTimer = this.stageId === 'balloon_slide' ? 0.22 : 0.42;
        this.dashTimer = 0;
        this.rollAnimTimer = 0;
        this.squashY = 0.72;
        this.hitstopTimer = this.stageId === 'balloon_slide' ? 0.025 : 0.045;
        this.shakeIntensity = this.stageId === 'balloon_slide' ? 0.34 : 0.56;
        if (this.stageId === 'space_escape') {
          this.audio.laserZap();
          this.particles.spawnBurst(this.px, this.py + 1.0, this.pz, 16, 0xe879f9, 7.2, 0.22, 8, 0.48);
        } else if (this.stageId === 'giant_kitchen') {
          this.audio.kitchenClang();
          this.particles.spawnBurst(this.px, this.py + 1.0, this.pz, 16, 0xfbbf24, 6.8, 0.24, 10, 0.5);
        } else if (this.stageId === 'balloon_slide') {
          this.audio.knockback();
          this.balloonWobble = 0.75;
          this.particles.spawnWaterSplash(this.px, this.py + 0.4, this.pz, 10);
        } else if (this.stageId === 'giant_chaos') {
          this.audio.cannonBoom();
          this.particles.spawnBurst(this.px, this.py + 1.0, this.pz, 22, 0xf97316, 8.2, 0.26, 12, 0.56);
        } else if (isSharedBalloonStage(this.stageId)) {
          this.audio.balloonBump();
          this.particles.spawnBurst(this.px, this.py + 1.2, this.pz, 18, 0xff477e, 6.8, 0.22, 10, 0.48);
          const nowMs = Date.now();
          if (nowMs - this.lastBalloonImpactSentAt > 900) {
            this.lastBalloonImpactSentAt = nowMs;
            this.dispatchSharedBalloonAction({ action: 'impact', amount: 22, reasonAr: 'اصطدام بعقبة' });
          }
        } else {
          this.audio.knockback();
          this.particles.spawnBurst(this.px, this.py + 1.0, this.pz, 16, 0xf59e0b, 6.8, 0.24, 10, 0.5);
        }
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
      if (this.stageId === 'giant_kitchen') this.audio.chocolateSplash();
      else this.audio.fall();
      if (isSharedBalloonStage(this.stageId)) {
        this.dispatchSharedBalloonAction({ action: 'fall' });
      }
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

    // Solid wall collision for Party Arena cover walls, cottages, hedges & bumper pillars
    if (this.level.partyWallBoxes) {
      const pRad = PLAYER_RADIUS + 0.14;
      for (const w of this.level.partyWallBoxes) {
        if (this.py + PLAYER_HEIGHT < w.y - w.height / 2 || this.py > w.y + w.height / 2) continue;
        const halfW = w.width / 2 + pRad;
        const halfD = w.depth / 2 + pRad;
        const dx = this.px - w.x;
        const dz = this.pz - w.z;
        if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
          const penX = halfW - Math.abs(dx);
          const penZ = halfD - Math.abs(dz);
          if (penX < penZ) {
            this.px += dx >= 0 ? penX : -penX;
            this.vx = 0;
          } else {
            this.pz += dz >= 0 ? penZ : -penZ;
            this.vz = 0;
          }
        }
      }
    }

    // Party mode live gameplay interactions (non-parkour!)
    if (def.partyMode) {
      this.partyActionCooldown = Math.max(0, this.partyActionCooldown - dt);
      if (!this.isMultiplayer && this.soloPartyEngine) {
        const res = this.soloPartyEngine.step(
          [
            {
              id: this.selfPlayerId ?? 'solo_hero',
              name: 'البطل',
              x: this.px,
              y: this.py,
              z: this.pz,
              teamId: 'teamA',
              connected: true,
            },
          ],
          Date.now()
        );
        this.partyState = this.soloPartyEngine.getSnapshot();
        this.callbacks.onPartyStateUpdate?.(this.partyState);
        if (res.goalScored) {
          this.audio.victory();
          this.particles.spawnConfetti(0, 4.5, 0, 40);
          this.showBanner(this.partyState.statusTextAr, 1.8);
        }
        if (res.endedNow && !this.finished) {
          this.finished = true;
          this.finishTimeMs = Math.round(this.elapsedMs);
          this.audio.victory();
          this.emitHud();
          this.callbacks.onFinish(this.finishTimeMs, this.bonusCollected);
        }
      }

      const ps = this.partyState;
      if (ps && !ps.ended) {
        if (def.partyMode === 'treasure_hunt') {
          for (const chest of ps.chests) {
            if (!chest.collected && Math.hypot(this.px - chest.x, this.pz - chest.z) <= 2.95) {
              this.audio.coin();
              this.particles.spawnBurst(chest.x, chest.y + 0.8, chest.z, 12, 0xfacc15, 5.5, 0.2, 7, 0.45);
              this.dispatchPartyAction({ action: 'collect_chest', chestId: chest.id });
            }
          }
        } else if (def.partyMode === 'giant_soccer' && ps.ball && this.partyActionCooldown <= 0) {
          const dist = Math.hypot(ps.ball.x - this.px, ps.ball.z - this.pz);
          if (dist <= 3.9) {
            const dx = ps.ball.x - this.px;
            const dz = ps.ball.z - this.pz;
            const power = this.dashTimer > 0 ? 1.65 : 1.05;
            this.audio.knockback();
            this.partyActionCooldown = 0.22;
            this.dispatchPartyAction({ action: 'kick_ball', dirX: dx, dirZ: dz, power });
          }
        } else if (def.partyMode === 'floor_is_lava') {
          if (this.py < ps.lavaY - 0.1 && this.partyActionCooldown <= 0) {
            this.partyActionCooldown = 1.0;
            this.audio.fall();
            this.dispatchPartyAction({ action: 'lava_eliminated' });
          }
        } else if (def.partyMode === 'monster_hide_seek') {
          const inHideSpot = Boolean(
            this.level.partyHideSpots?.some(
              (hz) => Math.hypot(this.px - hz.x, this.pz - hz.z) <= hz.radius
            )
          );
          if (inHideSpot !== this.wasHiddenInParty && this.selfPlayerId !== ps.monsterId) {
            this.triggerPartyHideToggle(inHideSpot);
          }
          if (this.selfPlayerId === ps.monsterId && this.partyActionCooldown <= 0) {
            for (const [id, av] of this.remoteAvatars.entries()) {
              if (!ps.caughtIds.includes(id) && Math.hypot(this.px - av.rig.root.position.x, this.pz - av.rig.root.position.z) <= 2.95) {
                this.partyActionCooldown = 0.4;
                this.audio.checkpoint();
                this.dispatchPartyAction({ action: 'tag', targetPlayerId: id });
                break;
              }
            }
          }
        } else if (def.partyMode === 'hot_bomb') {
          if (this.selfPlayerId === ps.bombHolderId && this.partyActionCooldown <= 0) {
            for (const [id, av] of this.remoteAvatars.entries()) {
              if (!ps.eliminatedIds.includes(id) && Math.hypot(this.px - av.rig.root.position.x, this.pz - av.rig.root.position.z) <= 3.0) {
                this.partyActionCooldown = 0.5;
                this.audio.knockback();
                this.dispatchPartyAction({ action: 'tag', targetPlayerId: id });
                break;
              }
            }
          }
        }
      }
    }

    // Squid Challenge Tournament live stepping & round triggers
    if (def.isSquidArena) {
      this.squidActionCooldown = Math.max(0, this.squidActionCooldown - dt);
      if (!this.isMultiplayer && this.soloSquidEngine) {
        const myId = this.selfPlayerId ?? 'solo_hero';
        this.soloSquidEngine.step(
          [
            {
              id: myId,
              name: 'البطل',
              appearance: this.currentAppearance,
              x: this.px,
              y: this.py,
              z: this.pz,
              vx: this.vx,
              vz: this.vz,
              connected: true,
            },
          ],
          Date.now()
        );
        const snap = this.soloSquidEngine.getSnapshot();
        this.setSquidState(snap);
        this.callbacks.onSquidStateUpdate?.(snap);
        if (snap.stageId !== this.lastSoloSquidStageId) {
          this.lastSoloSquidStageId = snap.stageId;
          this.loadStage(snap.stageId, this.difficulty, 'race');
          return;
        }
      }

      const sq = this.squidState;
      if (sq && sq.active && sq.phase === 'playing' && !this.isLocalEliminatedInSquid()) {
        if (sq.roundId === 'red_green' && this.pz <= -102 && this.squidActionCooldown <= 0) {
          this.squidActionCooldown = 0.5;
          this.dispatchSquidAction({ action: 'red_green_cross' });
        } else if (sq.roundId === 'glass_bridge' && this.pz <= -53 && this.squidActionCooldown <= 0) {
          this.squidActionCooldown = 0.5;
          this.dispatchSquidAction({ action: 'glass_finish' });
        } else if (sq.roundId === 'final_arena') {
          if (this.py < -2 && this.squidActionCooldown <= 0) {
            this.squidActionCooldown = 0.8;
            this.dispatchSquidAction({ action: 'final_out' });
          } else if (this.dashTimer > 0 && this.squidActionCooldown <= 0) {
            for (const [rid, av] of this.remoteAvatars.entries()) {
              const rc = sq.contestants.find((c) => c.id === rid);
              if (rc && rc.alive && Math.hypot(this.px - av.rig.root.position.x, this.pz - av.rig.root.position.z) <= 3.8) {
                this.squidActionCooldown = 0.55;
                this.audio.knockback();
                this.dispatchSquidAction({ action: 'final_strike', targetPlayerId: rid });
                break;
              }
            }
          }
        }
      }
    }

    // Victory check (disabled for party, Squid tournament arenas & shared-balloon stages which finish authoritatively as pairs)
    const reachedGoal =
      def.partyMode || def.isSquidArena || isSharedBalloonStage(this.stageId)
        ? false
        : def.finishType === 'height'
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
    else if (this.punchTimer > 0) this.anim = 'punch';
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
    const nowPerf = performance.now();
    if (this.selfActiveEmote && nowPerf >= this.selfActiveEmoteUntil) {
      this.selfActiveEmote = null;
      if (this.selfEmoteSprite) {
        this.selfEmoteSprite.visible = false;
      }
    }
    if (this.selfActiveEmote && this.selfEmoteSprite) {
      const remaining = Math.max(0, this.selfActiveEmoteUntil - nowPerf);
      const bob = Math.sin(this.simTime * 7.5) * 0.14;
      this.selfEmoteSprite.position.set(this.px, this.py + 2.65 + bob, this.pz);
      this.selfEmoteSprite.material.opacity = remaining < 500 ? remaining / 500 : 1;
    }

    this.playerRig.updateAnimation(
      dt,
      this.anim,
      horizSpeed,
      this.squashY,
      heightAbove,
      this.selfActiveEmote
    );

    this.keyLight.position.set(this.px + 18, this.py + 32, this.pz + 22);
    this.keyLight.target.position.set(this.px, this.py, this.pz);

    // Sync live 3D party mode visuals (bomb, monster aura, chests, zone color, lava, soccer ball)
    this.partyVisuals.update(
      this.level,
      this.partyState,
      (id) => {
        if (id === (this.selfPlayerId ?? 'solo_hero')) {
          return { x: this.px, y: this.py, z: this.pz };
        }
        const av = this.remoteAvatars.get(id);
        return av
          ? { x: av.rig.root.position.x, y: av.rig.root.position.y, z: av.rig.root.position.z }
          : null;
      },
      this.simTime,
      dt
    );
    this.squidVisuals.update(this.level, this.squidState, this.simTime, dt);

    // Solo Shared-Balloon stepping + gate push detection + 3D balloon/rope sync
    if (isSharedBalloonStage(this.stageId)) {
      if (!this.isMultiplayer && this.soloBalloonEngine && this.screen === 'playing') {
        const res = this.soloBalloonEngine.step(
          [{ id: 'solo_hero', name: 'البطل', x: this.px, y: this.py, z: this.pz, vx: this.vx, vy: this.vy, vz: this.vz, connected: true }],
          Date.now()
        );
        const snap = this.soloBalloonEngine.getSnapshot();
        this.sharedBalloonState = snap;
        this.processSharedBalloonEvents(snap);
        this.callbacks.onSharedBalloonStateUpdate?.(snap);
        if (res.finishedPairs.length > 0 && !this.finished) {
          this.finished = true;
          this.finishTimeMs = res.finishedPairs[0].finishTimeMs ?? Math.round(this.elapsedMs);
          this.callbacks.onFinish(this.finishTimeMs, this.bonusCollected);
        }
      }

      // Slide cooperative gates visually + collide against closed gates
      const bState = this.sharedBalloonState;
      if (bState && this.level.balloonGateMeshes) {
        for (const gate of bState.gates) {
          const handle = this.level.balloonGateMeshes.get(gate.id);
          if (handle) {
            handle.leftDoor.position.x = -handle.baseHalfSpan - gate.openRatio * handle.openShift;
            handle.rightDoor.position.x = handle.baseHalfSpan + gate.openRatio * handle.openShift;
            if (handle.padGlowMat) {
              handle.padGlowMat.color.setHex(
                gate.openRatio >= 0.9 ? 0x10b981 : gate.pusherIds.length > 0 ? 0xfacc15 : 0x38bdf8
              );
            }
          }
          if (gate.openRatio < 0.82 && this.level.balloonGateColliders) {
            const col = this.level.balloonGateColliders.find((c) => c.gateId === gate.id);
            if (col && Math.abs(this.px) <= col.halfWidth && this.py < col.yBase + col.height) {
              const dz = this.pz - col.z;
              const minSep = col.halfDepth + PLAYER_RADIUS;
              if (Math.abs(dz) < minSep) {
                this.pz = col.z + (dz >= 0 ? minSep : -minSep);
                this.vz = 0;
              }
            }
          }
        }
      }

      // Detect standing on cooperative push pads and sync with server
      if (this.level.balloonPushPads && this.screen === 'playing') {
        const nowTouching = new Set<string>();
        for (const pad of this.level.balloonPushPads) {
          if (Math.hypot(this.px - pad.x, this.pz - pad.z) <= pad.radius) {
            nowTouching.add(pad.gateId);
          }
        }
        for (const pad of this.level.balloonPushPads) {
          const id = pad.gateId;
          const was = this.activeBalloonGatePushes.has(id);
          const nowOn = nowTouching.has(id);
          if (nowOn && !was) {
            this.activeBalloonGatePushes.add(id);
            this.dispatchSharedBalloonAction({ action: 'gate_push', gateId: id, pushing: true });
          }
        }
        for (const prevId of Array.from(this.activeBalloonGatePushes)) {
          if (!nowTouching.has(prevId)) {
            this.activeBalloonGatePushes.delete(prevId);
            this.dispatchSharedBalloonAction({ action: 'gate_push', gateId: prevId, pushing: false });
          }
        }
      }

      this.sharedBalloonVisuals.sync(
        this.sharedBalloonState,
        (id) => {
          if (id === (this.selfPlayerId ?? 'solo_hero')) {
            return { x: this.px, y: this.py, z: this.pz };
          }
          const av = this.remoteAvatars.get(id);
          return av
            ? { x: av.rig.root.position.x, y: av.rig.root.position.y, z: av.rig.root.position.z }
            : null;
        },
        this.simTime,
        dt
      );
    }
  }

  private updateRemoteAvatars(dt: number): void {
    const smooth = 1 - Math.exp(-12 * dt);
    // Update remote avatars (on balloon_slide, up to 7 teammates visually cling around the giant balloon ring!)
    let gripIdx = 0;
    const gripOffsets: [number, number, number][] = [
      [2.1, 0.6, -0.75],
      [-2.1, 0.6, 0.85],
      [2.1, 0.6, 0.85],
      [-2.1, 0.6, -0.75],
      [0, 0.65, 2.2],
      [2.85, 0.55, 0.05],
      [-2.85, 0.55, 0.05],
    ];
    for (const av of this.remoteAvatars.values()) {
      const r = av.rig.root;
      if (this.stageId === 'balloon_slide' && this.level.balloonMesh) {
        const off = gripOffsets[gripIdx % gripOffsets.length];
        gripIdx++;
        r.position.x += (this.level.balloonMesh.position.x + off[0] - r.position.x) * smooth;
        r.position.y += (this.level.balloonMesh.position.y - 1.55 + off[1] - r.position.y) * smooth;
        r.position.z += (this.level.balloonMesh.position.z + off[2] - r.position.z) * smooth;
        r.rotation.y += (this.rotY - r.rotation.y) * smooth;
        av.rig.updateAnimation(dt, 'slide', 10, 1, 0);
        continue;
      }
      r.position.x += (av.targetX - r.position.x) * smooth;
      r.position.y += (av.targetY - r.position.y) * smooth;
      r.position.z += (av.targetZ - r.position.z) * smooth;

      let diff = av.targetRotY - r.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.rotation.y += diff * smooth;

      const nowPerf = performance.now();
      if (av.activeEmote && av.activeEmoteUntil && nowPerf >= av.activeEmoteUntil) {
        av.activeEmote = null;
        if (av.emoteSprite) av.emoteSprite.visible = false;
      }
      if (av.activeEmote && av.emoteSprite) {
        const remaining = Math.max(0, (av.activeEmoteUntil ?? 0) - nowPerf);
        const bob = Math.sin(this.simTime * 7.5) * 0.14;
        av.emoteSprite.position.set(r.position.x, r.position.y + 2.65 + bob, r.position.z);
        av.emoteSprite.material.opacity = remaining < 500 ? remaining / 500 : 1;
      }

      const effectiveAnim =
        av.punchAnimUntil && nowPerf < av.punchAnimUntil ? 'punch' : av.anim;
      const remoteSpeed =
        effectiveAnim === 'sprint' ? 14 : effectiveAnim === 'run' ? 9.5 : effectiveAnim === 'walk' ? 3.5 : 0;
      av.rig.updateAnimation(dt, effectiveAnim, remoteSpeed, 1, 0, av.activeEmote ?? null);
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
    if (this.screen === 'menu') {
      // Hero-centric 16:9 panoramic shot: dances visibly on open side while 3D world moves behind!
      const isMansion = this.stageId === 'monster_mansion';
      const isTower = this.stageId === 'heroes_tower';
      const sideSign = this.menuHeroSide === 'left' ? 1 : -1;
      const sway = Math.sin(this.simTime * 0.32) * 0.55;
      let camX = this.px + sideSign * (isMansion ? 1.85 : 2.2) + sway;
      const camY = this.py + (isMansion ? 2.2 : 2.4) + Math.sin(this.simTime * 0.45) * 0.2;
      let camZ = this.pz + (isMansion ? 6.1 : isTower ? 7.1 : 6.8);
      if (isMansion) {
        camX = THREE.MathUtils.clamp(camX, -22, 22);
        camZ = THREE.MathUtils.clamp(camZ, -138, 10.2);
      } else if (isTower) {
        const rad = Math.hypot(camX, camZ);
        if (rad < 6.4) {
          const s = 6.4 / Math.max(0.01, rad);
          camX *= s;
          camZ *= s;
        }
      }
      _camTargetPos.set(camX, camY, camZ);
      // Offset look target opposite the hero so hero sits cleanly in the unobstructed half of 16:9
      _camLookAt.set(
        this.px + sideSign * (isMansion ? 1.7 : 2.05),
        this.py + 1.15,
        this.pz - 1.2
      );
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 3.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 3.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 3.2, dt);
      _currentLookAt.lerp(_camLookAt, Math.min(1, dt * 4));
      this.camera.lookAt(_currentLookAt);
      const menuFov = isMansion ? 52 : 48;
      if (Math.abs(this.camera.fov - menuFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, menuFov, 4, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.screen === 'lobby') {
      // Sweeping 16:9 panoramic shot tailored to each world (safe indoors for Monster Mansion!)
      const isMansion = this.stageId === 'monster_mansion';
      const isTower = this.stageId === 'heroes_tower';
      const orbitAngle = Math.sin(this.simTime * 0.18) * (isMansion ? 0.35 : 0.52);
      const orbitRadius = isMansion ? 12.0 : isTower ? 22.0 : 19.5;
      _camTargetPos.set(
        Math.sin(orbitAngle) * orbitRadius,
        (isMansion ? 6.4 : isTower ? 12.5 : 8.6) + Math.sin(this.simTime * 0.35) * 0.85,
        (isMansion ? 10.5 : isTower ? 22.0 : 15.2) - Math.cos(orbitAngle) * 2.2
      );
      _camLookAt.set(0, isMansion ? 3.2 : isTower ? 10.0 : 1.8, isMansion ? -34 : isTower ? 0 : -18);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, 2.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, 2.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, 2.5, dt);
      _currentLookAt.lerp(_camLookAt, Math.min(1, dt * 3));
      this.camera.lookAt(_currentLookAt);
      const menuFov = isMansion ? 56 : 50;
      if (Math.abs(this.camera.fov - menuFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, menuFov, 4, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Spectator Camera: if eliminated in Squid Challenge, follow a living contestant smoothly
    let focusX = this.px;
    let focusY = this.py;
    let focusZ = this.pz;
    if (this.screen === 'playing' && this.isLocalEliminatedInSquid() && this.squidState) {
      const aliveIds = new Set(this.squidState.contestants.filter((c) => c.alive).map((c) => c.id));
      const candidates = Array.from(this.remoteAvatars.entries()).filter(([id]) => aliveIds.has(id));
      if (candidates.length > 0) {
        const [, targetAv] = candidates[this.spectateIndex % candidates.length];
        focusX = targetAv.rig.root.position.x;
        focusY = targetAv.rig.root.position.y;
        focusZ = targetAv.rig.root.position.z;
      }
    }

    // True 16:9 Landscape chase camera: expansive lateral visibility + deep road sightline ahead
    const isMansion = this.stageId === 'monster_mansion';
    const isRedGreen = this.stageId === 'squid_red_green';
    const dist = this.finished ? 9.8 : isMansion ? 10.6 : isRedGreen ? 13.6 : 12.4;
    const horizDist = Math.cos(this.camPitch) * dist;
    const vertOffset = Math.sin(this.camPitch) * dist + (isMansion ? 1.8 : isRedGreen ? 2.6 : 2.1);

    let desiredX = focusX + Math.sin(this.camYaw) * horizDist;
    const desiredY = Math.max(focusY + 2.2, Math.min(isMansion ? 11.4 : 999, focusY + vertOffset));
    let desiredZ = focusZ + Math.cos(this.camYaw) * horizDist;
    // Prevent camera from clipping outside the Monster Mansion walls or inside Heroes Tower pillar
    if (isMansion) {
      desiredX = THREE.MathUtils.clamp(desiredX, -25.2, 25.2);
      desiredZ = THREE.MathUtils.clamp(desiredZ, -142, 11.2);
    } else if (this.stageId === 'heroes_tower') {
      const rad = Math.hypot(desiredX, desiredZ);
      if (rad < 6.4) {
        const s = 6.4 / Math.max(0.01, rad);
        desiredX *= s;
        desiredZ *= s;
      }
    }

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

    // Look smoothly along player camera yaw so rotating around spiral towers or mansions feels natural
    const lookAhead = this.finished ? 0.6 : 2.6;
    _camLookAt.set(
      focusX - Math.sin(this.camYaw) * lookAhead,
      focusY + 1.5,
      focusZ - Math.cos(this.camYaw) * lookAhead
    );
    _currentLookAt.lerp(_camLookAt, Math.min(1, dt * 12));
    this.camera.lookAt(_currentLookAt);

    const targetFov =
      this.stageId === 'balloon_slide' ? (this.balloonWobble > 0.1 ? 68 : 63) : this.dashTimer > 0 ? 66 : 58;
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
      const isSpray = def.weather === 'spray';
      const isStars = def.weather === 'stars';
      for (let i = 0; i < arr.length; i += 3) {
        if (isSnow) {
          arr[i] += Math.sin(this.simTime * 1.4 + i) * 1.4 * dt;
          arr[i + 1] -= 4.8 * dt;
          if (arr[i + 1] < -4) arr[i + 1] = 18;
        } else if (isSpray) {
          arr[i] += Math.sin(this.simTime * 3.1 + i) * 2.2 * dt;
          arr[i + 1] -= 3.2 * dt;
          arr[i + 2] += 14.5 * dt;
          if (arr[i + 1] < -4) arr[i + 1] = 12;
          if (arr[i + 2] > 26) arr[i + 2] = -26;
        } else if (isStars) {
          arr[i] += Math.sin(this.simTime * 0.65 + i) * 0.35 * dt;
          arr[i + 1] += Math.cos(this.simTime * 0.5 + i) * 0.25 * dt;
          arr[i + 2] += 1.6 * dt;
          if (arr[i + 2] > 26) arr[i + 2] = -26;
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
        const worldAudio = this.level.consumeWorldAudioEvents?.(this.px, this.pz);
        if (worldAudio && worldAudio.length > 0 && this.screen === 'playing') {
          if (worldAudio.includes('cannon_boom')) {
            this.audio.cannonBoom();
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
          } else if (worldAudio.includes('cannon_fire')) {
            this.audio.cannonFire();
          }
        }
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
    window.removeEventListener('orientationchange', this.onOrientationChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pagehide', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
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
    this.partyVisuals.dispose();
    this.sharedBalloonVisuals.dispose();
    this.soloSquidEngine = null;
    this.soloBalloonEngine = null;
    this.clearRemotePlayers();
    if (this.selfEmoteSprite) {
      this.scene.remove(this.selfEmoteSprite);
      this.selfEmoteSprite.material.dispose();
      this.selfEmoteSprite = null;
    }
    this.emoteTextureCache.forEach((tex) => tex.dispose());
    this.emoteTextureCache.clear();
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
