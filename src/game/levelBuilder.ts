import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import type { DifficultyConfig, StageDefinition } from './stages.ts';
import type {
  BonusCoin,
  CheckpointDef,
  FanZone,
  FireColumnHazard,
  GroundHit,
  HazardHit,
  MeteorHazard,
  MovingBarrier,
  PendulumHazard,
  PlatformSurface,
  RollingBallHazard,
  StageLevel,
  SweeperHazard,
} from './levelTypes.ts';
import { buildStageWorldScenery } from './worldScenery.ts';

export interface LevelBuildContext {
  def: StageDefinition;
  diff: DifficultyConfig;
  group: THREE.Group;
  textures: GameTextureSet;
  platforms: PlatformSurface[];
  pendulums: PendulumHazard[];
  sweepers: SweeperHazard[];
  barriers: MovingBarrier[];
  fans: FanZone[];
  balls: RollingBallHazard[];
  meteors: MeteorHazard[];
  fireColumns: FireColumnHazard[];
  bonusCoins: BonusCoin[];
  checkpoints: CheckpointDef[];
  floatingDecor: { obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }[];
  animCallbacks: ((time: number, dt: number) => void)[];
  mats: {
    deckRoyal: THREE.MeshStandardMaterial;
    deckViolet: THREE.MeshStandardMaterial;
    deckIce: THREE.MeshStandardMaterial;
    deckBasalt: THREE.MeshStandardMaterial;
    finishDeck: THREE.MeshStandardMaterial;
    ramp: THREE.MeshStandardMaterial;
    boost: THREE.MeshStandardMaterial;
    hazard: THREE.MeshStandardMaterial;
    coral: THREE.MeshStandardMaterial;
    orange: THREE.MeshStandardMaterial;
    gold: THREE.MeshStandardMaterial;
    navy: THREE.MeshStandardMaterial;
    emerald: THREE.MeshStandardMaterial;
    purple: THREE.MeshStandardMaterial;
    cyan: THREE.MeshStandardMaterial;
    steel: THREE.MeshStandardMaterial;
    bounce: THREE.MeshStandardMaterial;
    underside: THREE.MeshStandardMaterial;
    cloud: THREE.MeshStandardMaterial;
  };
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  addDeck: (
    id: string,
    x: number,
    topY: number,
    z: number,
    width: number,
    length: number,
    thickness: number,
    topMat: THREE.Material,
    trimMat: THREE.Material,
    opts?: {
      moveAxis?: 'x' | 'y' | 'z';
      moveAmp?: number;
      moveSpeed?: number;
      movePhase?: number;
      addRails?: boolean;
      isIce?: boolean;
      isBoost?: boolean;
      boostSpeed?: number;
      isBounce?: boolean;
      bounceVelocity?: number;
      isVanish?: boolean;
      vanishDelay?: number;
      respawnDelay?: number;
    }
  ) => PlatformSurface;
  addRamp: (
    id: string,
    x: number,
    zCenter: number,
    width: number,
    length: number,
    startY: number,
    endY: number,
    isIce?: boolean
  ) => PlatformSurface;
  addArch: (
    x: number,
    z: number,
    y: number,
    width: number,
    height: number,
    colorMat: THREE.Material,
    isFinish?: boolean
  ) => { archGroup: THREE.Group; ringMat?: THREE.MeshBasicMaterial };
  addCheckpoint: (
    index: number,
    x: number,
    y: number,
    z: number,
    width: number,
    colorMat: THREE.Material,
    yTrigger?: number
  ) => void;
  addPendulum: (opts: {
    x?: number;
    z: number;
    pivotY: number;
    armLength: number;
    headRadius?: number;
    headWidth?: number;
    maxAngle?: number;
    speed?: number;
    phase?: number;
    axis?: 'x' | 'z';
    withFrame?: boolean;
    frameWidth?: number;
    deckY?: number;
  }) => void;
  addSweeper: (opts: {
    x?: number;
    y: number;
    z: number;
    radius: number;
    speed: number;
    startAngle?: number;
    thickness?: number;
  }) => void;
  addBarrier: (opts: {
    x?: number;
    y: number;
    z: number;
    width: number;
    height?: number;
    depth?: number;
    amp: number;
    speed: number;
    phase?: number;
    orbit?: { centerX: number; centerZ: number; radius: number; speed: number; phase: number };
  }) => void;
  addTurntable: (
    id: string,
    x: number,
    topY: number,
    z: number,
    radius: number,
    speed: number,
    topMat: THREE.Material
  ) => PlatformSurface;
  addFan: (opts: {
    x: number;
    y: number;
    z: number;
    width: number;
    length: number;
    height: number;
    forceX: number;
    forceZ?: number;
    side: -1 | 1;
  }) => void;
  addRollingBall: (opts: {
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    radius: number;
    speed: number;
    phase?: number;
    colorHex?: number;
  }) => void;
  addMeteor: (opts: {
    x: number;
    groundY: number;
    z: number;
    radius: number;
    period: number;
    phase: number;
  }) => void;
  addFireColumn: (opts: {
    x: number;
    groundY: number;
    z: number;
    radius: number;
    height: number;
    period: number;
    phase: number;
  }) => void;
  addBonusCoin: (x: number, y: number, z: number) => void;
  addBackdropIslands: (
    islandColor: number,
    capColor: number,
    spots: [number, number, number, number][]
  ) => void;
  addBalloons: (spots: [number, number, number][]) => void;
  addClouds: (spots: [number, number, number, number][], colorHex?: number) => void;
  finalize: (finishRadius?: number) => StageLevel;
}

export function createLevelBuildContext(
  scene: THREE.Scene,
  textures: GameTextureSet,
  def: StageDefinition,
  diff: DifficultyConfig
): LevelBuildContext {
  const group = new THREE.Group();
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const mats = {
    deckRoyal: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.trackMain,
        bumpMap: textures.tileBump,
        bumpScale: 0.085,
        roughnessMap: textures.tileRoughness,
        roughness: 0.72,
        metalness: 0.16,
      })
    ),
    deckViolet: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.trackAlt,
        bumpMap: textures.tileBump,
        bumpScale: 0.085,
        roughnessMap: textures.tileRoughness,
        roughness: 0.68,
        metalness: 0.18,
      })
    ),
    deckIce: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.iceDeck,
        bumpMap: textures.iceBump,
        bumpScale: 0.075,
        roughness: 0.12,
        metalness: 0.28,
      })
    ),
    deckBasalt: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.basaltRock,
        bumpMap: textures.basaltBump,
        bumpScale: 0.14,
        roughness: 0.82,
        metalness: 0.2,
      })
    ),
    finishDeck: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.finishChecker,
        bumpMap: textures.tileBump,
        bumpScale: 0.05,
        roughness: 0.36,
        metalness: 0.22,
      })
    ),
    ramp: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.rampChevron,
        bumpMap: textures.tileBump,
        bumpScale: 0.06,
        roughness: 0.42,
        metalness: 0.16,
      })
    ),
    boost: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.boostStrip,
        emissive: 0x10b981,
        emissiveIntensity: 0.88,
        roughness: 0.26,
        metalness: 0.22,
      })
    ),
    hazard: trackMat(new THREE.MeshStandardMaterial({ map: textures.hazardStripe, roughness: 0.36, metalness: 0.24 })),
    coral: trackMat(new THREE.MeshStandardMaterial({ color: 0xd92652, roughness: 0.38, metalness: 0.18 })),
    orange: trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36, metalness: 0.2 })),
    gold: trackMat(new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.24, metalness: 0.78 })),
    navy: trackMat(new THREE.MeshStandardMaterial({ color: 0x0f1f42, roughness: 0.55, metalness: 0.32 })),
    emerald: trackMat(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.38, metalness: 0.16 })),
    purple: trackMat(new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.42, metalness: 0.22 })),
    cyan: trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.26 })),
    steel: trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.56 })),
    bounce: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xf97316,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.22,
      })
    ),
    underside: trackMat(new THREE.MeshStandardMaterial({ color: 0x0b1633, roughness: 0.8, metalness: 0.2 })),
    cloud: trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4775, roughness: 0.94, metalness: 0 })),
  };

  const platforms: PlatformSurface[] = [];
  const pendulums: PendulumHazard[] = [];
  const sweepers: SweeperHazard[] = [];
  const barriers: MovingBarrier[] = [];
  const fans: FanZone[] = [];
  const balls: RollingBallHazard[] = [];
  const meteors: MeteorHazard[] = [];
  const fireColumns: FireColumnHazard[] = [];
  const bonusCoins: BonusCoin[] = [];
  const checkpoints: CheckpointDef[] = [];
  const floatingDecor: { obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }[] = [];
  const animCallbacks: ((time: number, dt: number) => void)[] = [];

  const coinGeo = trackGeo(new THREE.OctahedronGeometry(0.58, 0));
  const coinRingGeo = trackGeo(new THREE.TorusGeometry(0.75, 0.08, 6, 16));
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.85,
    })
  );

  function addDeck(
    id: string,
    x: number,
    topY: number,
    z: number,
    width: number,
    length: number,
    thickness: number,
    topMat: THREE.Material,
    trimMat: THREE.Material,
    opts?: {
      moveAxis?: 'x' | 'y' | 'z';
      moveAmp?: number;
      moveSpeed?: number;
      movePhase?: number;
      addRails?: boolean;
      isIce?: boolean;
      isBoost?: boolean;
      boostSpeed?: number;
      isBounce?: boolean;
      bounceVelocity?: number;
      isVanish?: boolean;
      vanishDelay?: number;
      respawnDelay?: number;
    }
  ): PlatformSurface {
    const geo = trackGeo(new THREE.BoxGeometry(width, thickness, length));
    // Clone top material only for vanish tiles so each tile changes warning color independently
    const actualTopMat = opts?.isVanish
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            roughness: 0.42,
            metalness: 0.16,
          })
        )
      : topMat;

    const mesh = new THREE.Mesh(geo, [trimMat, trimMat, actualTopMat, mats.underside, trimMat, trimMat]);
    mesh.position.set(x, topY - thickness / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = Boolean(opts?.moveAxis || opts?.isVanish);
    group.add(mesh);

    if (opts?.addRails) {
      const railGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.34, length));
      const stripGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, length));
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, mats.steel);
        rail.position.set(side * (width / 2 - 0.18), thickness / 2 + 0.16, 0);
        const glowTop = new THREE.Mesh(stripGeo, mats.gold);
        glowTop.position.set(side * (width / 2 - 0.18), thickness / 2 + 0.35, 0);
        mesh.add(rail, glowTop);
      }
    }

    const plat: PlatformSurface = {
      id,
      mesh,
      x,
      y: topY,
      z,
      width,
      length,
      thickness,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: x,
      baseY: topY,
      baseZ: z,
      moveAxis: opts?.moveAxis,
      moveAmp: opts?.moveAmp,
      moveSpeed: opts?.moveSpeed,
      movePhase: opts?.movePhase,
      isIce: opts?.isIce,
      isBoost: opts?.isBoost,
      boostSpeed: opts?.boostSpeed,
      isBounce: opts?.isBounce,
      bounceVelocity: opts?.bounceVelocity,
      isVanish: opts?.isVanish,
      vanishDelay: opts?.vanishDelay,
      respawnDelay: opts?.respawnDelay ?? 4.2,
      vanishState: opts?.isVanish ? 'solid' : undefined,
      vanishTimer: 0,
      baseColorHex: opts?.isVanish ? 0xfbbf24 : undefined,
    };
    platforms.push(plat);
    return plat;
  }

  function addRamp(
    id: string,
    x: number,
    zCenter: number,
    width: number,
    length: number,
    startY: number,
    endY: number,
    isIce = false
  ): PlatformSurface {
    const rise = endY - startY;
    const slopeLen = Math.sqrt(length * length + rise * rise);
    const angleX = Math.atan2(rise, length);
    const thickness = 0.75;
    const topMat = isIce ? mats.deckIce : mats.ramp;
    const sideMat = isIce ? mats.cyan : mats.gold;
    const geo = trackGeo(new THREE.BoxGeometry(width, thickness, slopeLen));
    const mesh = new THREE.Mesh(geo, [sideMat, sideMat, topMat, mats.underside, sideMat, sideMat]);
    const midY = (startY + endY) / 2;
    mesh.position.set(x, midY - (thickness / 2) * Math.cos(angleX), zCenter);
    mesh.rotation.x = angleX;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);

    const plat: PlatformSurface = {
      id,
      mesh,
      x,
      y: midY,
      z: zCenter,
      width,
      length,
      thickness,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: x,
      baseY: midY,
      baseZ: zCenter,
      isRamp: true,
      isIce,
      slopeStartY: startY,
      slopeEndY: endY,
    };
    platforms.push(plat);
    return plat;
  }

  function addArch(
    x: number,
    z: number,
    y: number,
    width: number,
    height: number,
    colorMat: THREE.Material,
    isFinish = false
  ): { archGroup: THREE.Group; ringMat?: THREE.MeshBasicMaterial } {
    const archGroup = new THREE.Group();
    archGroup.position.set(x, y, z);

    const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.48, 0.68, height, 12));
    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.9, 1.1, 0.68, 12));
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, mats.steel);
      pillar.position.set(side * (width / 2), height / 2, 0);
      pillar.castShadow = true;
      const base = new THREE.Mesh(baseGeo, colorMat);
      base.position.set(side * (width / 2), 0.34, 0);
      const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.56, 0)), mats.gold);
      beacon.position.set(side * (width / 2), height + 0.32, 0);
      archGroup.add(pillar, base, beacon);
    }

    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 1.2, 1.25, 1.1)), colorMat);
    beam.position.set(0, height - 0.1, 0);
    beam.castShadow = true;
    archGroup.add(beam);

    let ringMat: THREE.MeshBasicMaterial | undefined;
    if (isFinish) {
      const crownBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.7, 1.35, 1.2, 10)), mats.gold);
      crownBase.position.set(0, height + 1.35, 0);
      archGroup.add(crownBase);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 1.3, 6)), mats.gold);
        spike.position.set(Math.cos(a) * 1.35, height + 2.4, Math.sin(a) * 1.35);
        archGroup.add(spike);
      }
      floatingDecor.push({ obj: crownBase, baseY: height + 1.35, amp: 0.25, speed: 2.0, phase: 0 });
    } else {
      ringMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      const glowStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 1.2, 0.14, 0.56)), ringMat);
      glowStrip.position.set(0, 0.07, 0);
      archGroup.add(glowStrip);
    }

    group.add(archGroup);
    return { archGroup, ringMat };
  }

  function addCheckpoint(
    index: number,
    x: number,
    y: number,
    z: number,
    width: number,
    colorMat: THREE.Material,
    yTrigger?: number
  ): void {
    const res = addArch(x, z, y, width, 5.4, colorMat, false);
    checkpoints.push({
      index,
      zTrigger: z + 3.2,
      yTrigger,
      spawnX: x,
      spawnY: y + 0.5,
      spawnZ: z,
      archGroup: res.archGroup,
      ringMat: res.ringMat,
      activated: false,
    });
  }

  function addPendulum(opts: {
    x?: number;
    z: number;
    pivotY: number;
    armLength: number;
    headRadius?: number;
    headWidth?: number;
    maxAngle?: number;
    speed?: number;
    phase?: number;
    axis?: 'x' | 'z';
    withFrame?: boolean;
    frameWidth?: number;
    deckY?: number;
  }): void {
    const centerX = opts.x ?? 0;
    const headRadius = opts.headRadius ?? 1.1;
    const headWidth = opts.headWidth ?? 2.3;
    const maxAngle = opts.maxAngle ?? 1.02;
    const speed = (opts.speed ?? 2.2) * diff.speedMult;
    const phase = opts.phase ?? 0;
    const axis = opts.axis ?? 'z';

    if (opts.withFrame !== false) {
      const fw = opts.frameWidth ?? 15.6;
      const dy = opts.deckY ?? 0.6;
      const postH = Math.max(4, opts.pivotY - dy + 0.4);
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.4, 0.52, postH, 10));
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, mats.navy);
        post.position.set(centerX + side * (fw / 2), dy + postH / 2, opts.z);
        group.add(post);
      }
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fw + 1.0, 0.8, 0.9)), mats.navy);
      bar.position.set(centerX, opts.pivotY + 0.25, opts.z);
      group.add(bar);
    }

    const pivot = new THREE.Group();
    pivot.position.set(centerX, opts.pivotY, opts.z);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 1.35, 12)), mats.gold);
    hub.rotation.x = axis === 'z' ? Math.PI / 2 : 0;
    hub.rotation.z = axis === 'x' ? Math.PI / 2 : 0;
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, opts.armLength, 8)), mats.steel);
    arm.position.set(0, -opts.armLength / 2, 0);
    const mallet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(headRadius, headRadius, headWidth, 14)),
      mats.hazard
    );
    mallet.rotation.x = Math.PI / 2;
    mallet.position.set(0, -opts.armLength, 0);
    mallet.castShadow = true;
    pivot.add(hub, arm, mallet);

    const capGeo = trackGeo(new THREE.CylinderGeometry(headRadius * 1.05, headRadius * 1.05, 0.24, 14));
    for (const ez of [-headWidth / 2, headWidth / 2]) {
      const cap = new THREE.Mesh(capGeo, mats.coral);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0, -opts.armLength, ez);
      pivot.add(cap);
    }

    group.add(pivot);
    pendulums.push({
      pivot,
      centerX,
      pivotY: opts.pivotY,
      z: opts.z,
      centerZ: opts.z,
      armLength: opts.armLength,
      headRadius,
      headWidth,
      maxAngle,
      speed,
      phase,
      angle: 0,
      prevAngle: 0,
      angularVel: 0,
      headWorldX: centerX,
      headWorldY: opts.pivotY - opts.armLength,
      headWorldZ: opts.z,
      axis,
    });
  }

  function addSweeper(opts: {
    x?: number;
    y: number;
    z: number;
    radius: number;
    speed: number;
    startAngle?: number;
    thickness?: number;
  }): void {
    const cx = opts.x ?? 0;
    const disc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(opts.radius + 0.4, opts.radius + 0.4, 0.08, 30)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.56, metalness: 0.28 }))
    );
    disc.position.set(cx, opts.y - 1.04, opts.z);
    disc.receiveShadow = true;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(opts.radius + 0.4, 0.08, 6, 32)), mats.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, opts.y - 1.0, opts.z);
    group.add(disc, ring);

    const sw = new THREE.Group();
    sw.position.set(cx, opts.y, opts.z);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.25, 1.8, 14)), mats.purple);
    hub.position.set(0, -0.2, 0);
    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.86, 12, 10)), mats.gold);
    cap.position.set(0, 0.86, 0);
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.42, opts.radius * 2, 10)),
      mats.hazard
    );
    bar.rotation.z = Math.PI / 2;
    bar.castShadow = true;
    sw.add(hub, cap, bar);

    const tipGeo = trackGeo(new THREE.SphereGeometry(0.52, 10, 8));
    for (const ex of [-opts.radius, opts.radius]) {
      const tip = new THREE.Mesh(tipGeo, mats.coral);
      tip.position.set(ex, 0, 0);
      sw.add(tip);
    }
    group.add(sw);
    sweepers.push({
      group: sw,
      x: cx,
      y: opts.y,
      z: opts.z,
      radius: opts.radius,
      thickness: opts.thickness ?? 0.52,
      speed: opts.speed * diff.speedMult,
      angle: opts.startAngle ?? 0,
      baseAngle: opts.startAngle ?? 0,
      phase: opts.startAngle ?? 0,
    });
  }

  function addBarrier(opts: {
    x?: number;
    y: number;
    z: number;
    width: number;
    height?: number;
    depth?: number;
    amp: number;
    speed: number;
    phase?: number;
    orbit?: { centerX: number; centerZ: number; radius: number; speed: number; phase: number };
  }): void {
    const h = opts.height ?? 1.95;
    const d = opts.depth ?? 0.95;
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(opts.width, h, d)), mats.coral);
    body.position.y = h / 2;
    body.castShadow = true;
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.width + 0.1, 0.42, d + 0.1)),
      mats.hazard
    );
    stripe.position.y = h * 0.52;
    bGroup.add(body, stripe);
    bGroup.position.set(opts.x ?? 0, opts.y, opts.z);
    group.add(bGroup);

    barriers.push({
      mesh: bGroup,
      x: opts.x ?? 0,
      y: opts.y,
      z: opts.z,
      width: opts.width,
      height: h,
      depth: d,
      baseX: opts.x ?? 0,
      baseZ: opts.z,
      moveAmp: opts.amp,
      speed: opts.speed * diff.speedMult,
      phase: opts.phase ?? 0,
      vx: 0,
      vz: 0,
      orbit: opts.orbit
        ? {
            ...opts.orbit,
            speed: opts.orbit.speed * diff.speedMult,
          }
        : undefined,
    });
  }

  function addTurntable(
    id: string,
    x: number,
    topY: number,
    z: number,
    radius: number,
    speed: number,
    topMat: THREE.Material
  ): PlatformSurface {
    const thickness = 1.2;
    const geo = trackGeo(new THREE.CylinderGeometry(radius, radius * 0.96, thickness, 32));
    const mesh = new THREE.Mesh(geo, [mats.gold, topMat, mats.underside]);
    mesh.position.set(x, topY - thickness / 2, z);
    mesh.receiveShadow = true;
    group.add(mesh);

    const arrowGeo = trackGeo(new THREE.BoxGeometry(radius * 1.65, 0.08, 0.55));
    const marker = new THREE.Mesh(arrowGeo, mats.gold);
    marker.position.y = thickness / 2 + 0.04;
    const marker2 = new THREE.Mesh(arrowGeo, mats.orange);
    marker2.rotation.y = Math.PI / 2;
    marker2.position.y = thickness / 2 + 0.04;
    mesh.add(marker, marker2);

    const plat: PlatformSurface = {
      id,
      mesh,
      x,
      y: topY,
      z,
      width: radius * 2,
      length: radius * 2,
      thickness,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: x,
      baseY: topY,
      baseZ: z,
      isTurntable: true,
      turntableRadius: radius,
      turntableSpeed: speed * diff.speedMult,
    };
    platforms.push(plat);
    return plat;
  }

  function addFan(opts: {
    x: number;
    y: number;
    z: number;
    width: number;
    length: number;
    height: number;
    forceX: number;
    forceZ?: number;
    side: -1 | 1;
  }): void {
    const fg = new THREE.Group();
    fg.position.set(opts.x + opts.side * (opts.width / 2 + 1.2), opts.y + 1.9, opts.z);

    const housing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.9, 1.1, 16)), mats.navy);
    housing.rotation.z = Math.PI / 2;
    fg.add(housing);

    const blades = new THREE.Group();
    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.16, 2.8, 0.42));
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(bladeGeo, mats.cyan);
      b.rotation.x = (i / 3) * Math.PI;
      blades.add(b);
    }
    blades.position.x = -opts.side * 0.52;
    fg.add(blades);
    group.add(fg);

    // Subtle visual air-stream chevron bands across the track
    const streamMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    const stream = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(opts.width, opts.length * 0.65)), streamMat);
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(opts.x, opts.y + 0.08, opts.z);
    group.add(stream);

    fans.push({
      mesh: fg,
      blades,
      x: opts.x,
      y: opts.y,
      z: opts.z,
      width: opts.width,
      length: opts.length,
      height: opts.height,
      forceX: opts.forceX * diff.windMult,
      forceZ: (opts.forceZ ?? 0) * diff.windMult,
    });
  }

  function addRollingBall(opts: {
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    radius: number;
    speed: number;
    phase?: number;
    colorHex?: number;
  }): void {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: opts.colorHex ?? 0xdbeafe,
        roughness: 0.52,
        metalness: 0.08,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(opts.radius, 16, 14)), mat);
    mesh.castShadow = true;
    group.add(mesh);
    balls.push({
      mesh,
      startX: opts.startX,
      startY: opts.startY,
      startZ: opts.startZ,
      endX: opts.endX,
      endY: opts.endY,
      endZ: opts.endZ,
      radius: opts.radius,
      speed: opts.speed * diff.speedMult,
      phase: opts.phase ?? 0,
      x: opts.startX,
      y: opts.startY,
      z: opts.startZ,
      vx: 0,
      vz: 0,
    });
  }

  function addMeteor(opts: {
    x: number;
    groundY: number;
    z: number;
    radius: number;
    period: number;
    phase: number;
  }): void {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3f1d1d,
        emissive: 0xea580c,
        emissiveIntensity: 0.85,
        roughness: 0.65,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(opts.radius, 1)), mat);
    mesh.visible = false;
    group.add(mesh);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(opts.radius * 0.65, opts.radius * 1.15, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(opts.x, opts.groundY + 0.08, opts.z);
    group.add(ring);

    meteors.push({
      mesh,
      ring,
      ringMat,
      x: opts.x,
      groundY: opts.groundY,
      z: opts.z,
      radius: opts.radius,
      period: Math.max(2.2, opts.period / diff.speedMult),
      phase: opts.phase,
      active: false,
      hitNow: false,
    });
  }

  function addFireColumn(opts: {
    x: number;
    groundY: number;
    z: number;
    radius: number;
    height: number;
    period: number;
    phase: number;
  }): void {
    const flameMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(opts.radius * 0.8, opts.radius, opts.height, 14)), flameMat);
    mesh.position.set(opts.x, opts.groundY + opts.height / 2, opts.z);
    mesh.visible = false;
    group.add(mesh);

    const baseMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 }));
    const baseDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(opts.radius * 1.05, 18)), baseMat);
    baseDisc.rotation.x = -Math.PI / 2;
    baseDisc.position.set(opts.x, opts.groundY + 0.07, opts.z);
    group.add(baseDisc);

    fireColumns.push({
      mesh,
      baseDisc,
      baseMat,
      x: opts.x,
      groundY: opts.groundY,
      z: opts.z,
      radius: opts.radius,
      height: opts.height,
      period: Math.max(2.8, opts.period / diff.speedMult),
      phase: opts.phase,
      erupting: false,
    });
  }

  function addBonusCoin(x: number, y: number, z: number): void {
    const cg = new THREE.Group();
    const gem = new THREE.Mesh(coinGeo, coinMat);
    const ring = new THREE.Mesh(coinRingGeo, coinMat);
    cg.add(gem, ring);
    cg.position.set(x, y, z);
    group.add(cg);
    bonusCoins.push({ mesh: cg, x, y, z, collected: false });
  }

  function addClouds(spots: [number, number, number, number][], colorHex = 0x5c4775): void {
    const cMat = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.94 }));
    const puffGeo = trackGeo(new THREE.SphereGeometry(2.4, 8, 7));
    spots.forEach(([cx, cy, cz, sc], idx) => {
      const cg = new THREE.Group();
      for (const [ox, oy, oz, os] of [
        [0, 0, 0, 1.15],
        [-2.1, -0.3, 0.2, 0.85],
        [2.2, -0.25, -0.2, 0.9],
      ] as [number, number, number, number][]) {
        const puff = new THREE.Mesh(puffGeo, cMat);
        puff.position.set(ox, oy, oz);
        puff.scale.set(os * 1.15, os * 0.78, os);
        cg.add(puff);
      }
      cg.position.set(cx, cy, cz);
      cg.scale.setScalar(sc);
      group.add(cg);
      floatingDecor.push({ obj: cg, baseY: cy, amp: 0.6, speed: 0.4 + (idx % 3) * 0.1, phase: idx * 1.1 });
    });
  }

  function addBalloons(spots: [number, number, number][]): void {
    const colors = [0xd92652, 0xea580c, 0x059669, 0x5b21b6, 0x1e40af];
    const bBodyGeo = trackGeo(new THREE.SphereGeometry(2.0, 12, 10));
    const bBasketGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.65, 0.85));
    const bMatBasket = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 }));
    spots.forEach(([bx, by, bz], i) => {
      const bg = new THREE.Group();
      const bMat = trackMat(new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.48 }));
      const body = new THREE.Mesh(bBodyGeo, bMat);
      body.scale.set(1, 1.2, 1);
      const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.96, 0.14, 6, 16)), mats.gold);
      band.rotation.x = Math.PI / 2;
      const basket = new THREE.Mesh(bBasketGeo, bMatBasket);
      basket.position.y = -3.2;
      bg.add(body, band, basket);
      bg.position.set(bx, by, bz);
      group.add(bg);
      floatingDecor.push({ obj: bg, baseY: by, amp: 1.05, speed: 0.55 + (i % 4) * 0.1, phase: i * 0.9 });
    });
  }

  function addBackdropIslands(
    islandColor: number,
    capColor: number,
    spots: [number, number, number, number][]
  ): void {
    const coneGeo = trackGeo(new THREE.ConeGeometry(7.2, 15, 7));
    const capGeo = trackGeo(new THREE.CylinderGeometry(7.3, 6.9, 1.3, 7));
    const iMat = trackMat(new THREE.MeshStandardMaterial({ color: islandColor, roughness: 0.9 }));
    const cMat = trackMat(new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.8 }));
    for (const [ix, iy, iz, sc] of spots) {
      const ig = new THREE.Group();
      const cone = new THREE.Mesh(coneGeo, iMat);
      cone.rotation.x = Math.PI;
      cone.position.y = -8;
      const cap = new THREE.Mesh(capGeo, cMat);
      cap.position.y = 0.2;
      ig.add(cone, cap);
      ig.position.set(ix, iy, iz);
      ig.scale.setScalar(sc);
      group.add(ig);
    }
  }

  function finalize(finishRadius?: number): StageLevel {
    function update(time: number, dt: number): void {
      // Moving platforms & turntables
      for (const p of platforms) {
        p.vx = 0;
        p.vy = 0;
        p.vz = 0;
        if (p.isTurntable && p.turntableSpeed) {
          p.mesh.rotation.y = time * p.turntableSpeed;
        }
        if (p.moveAxis && p.moveAmp && p.moveSpeed) {
          const offset = Math.sin(time * p.moveSpeed * diff.speedMult + (p.movePhase ?? 0)) * p.moveAmp;
          const prevX = p.x;
          const prevY = p.y;
          const prevZ = p.z;
          if (p.moveAxis === 'x') {
            p.x = p.baseX + offset;
            p.mesh.position.x = p.x;
          } else if (p.moveAxis === 'y') {
            p.y = p.baseY + offset;
            p.mesh.position.y = p.y - p.thickness / 2;
          } else if (p.moveAxis === 'z') {
            p.z = p.baseZ + offset;
            p.mesh.position.z = p.z;
          }
          if (dt > 0.0001) {
            p.vx = (p.x - prevX) / dt;
            p.vy = (p.y - prevY) / dt;
            p.vz = (p.z - prevZ) / dt;
          }
        }
        // Vanishing / collapsing tiles
        if (p.isVanish && p.vanishState && p.vanishState !== 'solid') {
          p.vanishTimer = (p.vanishTimer ?? 0) + dt;
          const delay = (p.vanishDelay ?? 0.85) * diff.vanishDelayMult;
          const respawn = p.respawnDelay ?? 4.2;
          const topMat = (p.mesh.material as THREE.MeshStandardMaterial[])[2];
          if (p.vanishState === 'shaking') {
            const ratio = Math.min(1, p.vanishTimer / delay);
            p.mesh.position.x = p.x + Math.sin(time * 52) * 0.1 * ratio;
            p.mesh.position.y = p.y - p.thickness / 2 - ratio * 0.16;
            if (topMat) {
              topMat.color.setHex(ratio > 0.55 ? 0xd92652 : 0xf97316);
            }
            if (p.vanishTimer >= delay) {
              p.vanishState = 'gone';
              p.vanishTimer = 0;
              p.mesh.visible = false;
            }
          } else if (p.vanishState === 'gone') {
            if (p.vanishTimer >= respawn) {
              p.vanishState = 'solid';
              p.vanishTimer = 0;
              p.mesh.visible = true;
              p.mesh.position.set(p.x, p.y - p.thickness / 2, p.z);
              if (topMat && p.baseColorHex) topMat.color.setHex(p.baseColorHex);
            }
          }
        }
      }

      // Pendulum hammers (deterministic sin(time))
      for (const h of pendulums) {
        h.prevAngle = h.angle;
        h.angle = Math.sin(time * h.speed + h.phase) * h.maxAngle;
        h.angularVel = dt > 0.0001 ? (h.angle - h.prevAngle) / dt : 0;
        if (h.axis === 'x') {
          h.pivot.rotation.x = h.angle;
          h.headWorldX = h.centerX;
          h.headWorldZ = (h.centerZ ?? h.z) - Math.sin(h.angle) * h.armLength;
          h.headWorldY = h.pivotY - Math.cos(h.angle) * h.armLength;
        } else {
          h.pivot.rotation.z = h.angle;
          h.headWorldX = h.centerX + Math.sin(h.angle) * h.armLength;
          h.headWorldZ = h.z;
          h.headWorldY = h.pivotY - Math.cos(h.angle) * h.armLength;
        }
      }

      // Sweepers (deterministic time angle)
      for (const sw of sweepers) {
        sw.angle = sw.baseAngle + time * sw.speed;
        sw.group.rotation.y = sw.angle;
      }

      // Linear & circular orbiting barriers
      for (const b of barriers) {
        const prevX = b.x;
        const prevZ = b.z;
        if (b.orbit) {
          const a = time * b.orbit.speed + b.orbit.phase;
          b.x = b.orbit.centerX + Math.cos(a) * b.orbit.radius;
          b.z = b.orbit.centerZ + Math.sin(a) * b.orbit.radius;
          b.mesh.rotation.y = -a;
        } else {
          b.x = b.baseX + Math.sin(time * b.speed + b.phase) * b.moveAmp;
        }
        b.vx = dt > 0.0001 ? (b.x - prevX) / dt : 0;
        b.vz = dt > 0.0001 ? (b.z - prevZ) / dt : 0;
        b.mesh.position.x = b.x;
        b.mesh.position.z = b.z;
      }

      // Wind fan blades spin
      for (const f of fans) {
        if (f.blades) f.blades.rotation.x += dt * 11;
      }

      // Rolling snowballs / boulders
      for (const ball of balls) {
        const t = ((time * ball.speed + ball.phase) % 1 + 1) % 1;
        const prevX = ball.x;
        const prevZ = ball.z;
        ball.x = THREE.MathUtils.lerp(ball.startX, ball.endX, t);
        ball.y = THREE.MathUtils.lerp(ball.startY, ball.endY, t) + ball.radius;
        ball.z = THREE.MathUtils.lerp(ball.startZ, ball.endZ, t);
        ball.vx = dt > 0.0001 ? (ball.x - prevX) / dt : 0;
        ball.vz = dt > 0.0001 ? (ball.z - prevZ) / dt : 0;
        ball.mesh.position.set(ball.x, ball.y, ball.z);
        ball.mesh.rotation.x = time * ball.speed * 7.5;
      }

      // Falling volcano meteors with telegraph warning rings
      for (const m of meteors) {
        const cycle = ((time + m.phase) % m.period + m.period) % m.period;
        const norm = cycle / m.period;
        m.hitNow = false;
        if (norm < 0.35) {
          m.mesh.visible = false;
          m.active = false;
          m.ring.visible = false;
        } else if (norm < 0.8) {
          const dropT = (norm - 0.35) / 0.45;
          m.mesh.visible = true;
          m.active = false;
          m.ring.visible = true;
          m.mesh.position.set(m.x, m.groundY + (1 - dropT) * 28, m.z);
          m.mesh.rotation.x += dt * 3;
          m.mesh.rotation.z += dt * 2;
          const ringScale = 0.65 + dropT * 0.45;
          m.ring.scale.setScalar(ringScale);
          m.ringMat.opacity = 0.25 + dropT * 0.65;
        } else if (norm < 0.92) {
          m.mesh.visible = true;
          m.active = true;
          m.hitNow = norm < 0.84;
          m.ring.visible = true;
          m.mesh.position.set(m.x, m.groundY + m.radius * 0.4, m.z);
          m.ringMat.opacity = 0.9;
        } else {
          m.mesh.visible = false;
          m.active = false;
          m.ring.visible = false;
        }
      }

      // Erupting volcano fire columns
      for (const fc of fireColumns) {
        const cycle = ((time + fc.phase) % fc.period + fc.period) % fc.period;
        const norm = cycle / fc.period;
        if (norm < 0.45) {
          fc.erupting = false;
          fc.mesh.visible = false;
          fc.baseMat.color.setHex(0x7c2d12);
          fc.baseMat.opacity = 0.35;
        } else if (norm < 0.65) {
          fc.erupting = false;
          fc.mesh.visible = false;
          fc.baseMat.color.setHex(0xfbbf24);
          fc.baseMat.opacity = 0.6 + Math.sin(time * 28) * 0.3;
        } else if (norm < 0.9) {
          fc.erupting = true;
          fc.mesh.visible = true;
          const pulse = 0.92 + Math.sin(time * 32) * 0.08;
          fc.mesh.scale.set(pulse, 1, pulse);
          fc.baseMat.color.setHex(0xf97316);
          fc.baseMat.opacity = 0.92;
        } else {
          fc.erupting = false;
          fc.mesh.visible = false;
          fc.baseMat.opacity = 0.35;
        }
      }

      // Bonus coins spin gently
      for (const c of bonusCoins) {
        if (!c.collected) {
          c.mesh.rotation.y = time * 2.5;
          c.mesh.position.y = c.y + Math.sin(time * 3.1 + c.z) * 0.18;
        }
      }

      for (const d of floatingDecor) {
        d.obj.position.y = d.baseY + Math.sin(time * d.speed + d.phase) * d.amp;
      }

      for (const cb of animCallbacks) cb(time, dt);
    }

    function queryGround(px: number, py: number, pz: number, radius: number): GroundHit | null {
      let best: GroundHit | null = null;
      for (const p of platforms) {
        if (p.isVanish && p.vanishState === 'gone') continue;

        if (p.isTurntable && p.turntableRadius) {
          const dist = Math.hypot(px - p.x, pz - p.z);
          if (dist > p.turntableRadius + radius * 0.65) continue;
        } else {
          const halfW = p.width / 2 + radius * 0.68;
          const halfL = p.length / 2 + radius * 0.68;
          if (Math.abs(px - p.x) > halfW || Math.abs(pz - p.z) > halfL) continue;
        }

        let topY = p.y;
        if (p.isRamp && p.slopeStartY !== undefined && p.slopeEndY !== undefined) {
          const zStart = p.z + p.length / 2;
          const zEnd = p.z - p.length / 2;
          const t = THREE.MathUtils.clamp((zStart - pz) / (zStart - zEnd), 0, 1);
          topY = THREE.MathUtils.lerp(p.slopeStartY, p.slopeEndY, t);
        }

        if (py >= topY - 0.85 && py <= topY + 0.58) {
          if (!best || topY > best.topY) {
            best = { topY, platform: p };
          }
        }
      }
      return best;
    }

    function notifyPlatformStep(plat: PlatformSurface): void {
      if (plat.isVanish && plat.vanishState === 'solid') {
        plat.vanishState = 'shaking';
        plat.vanishTimer = 0;
      }
    }

    function queryHazards(
      px: number,
      py: number,
      pz: number,
      radius: number,
      height: number
    ): HazardHit | null {
      const bodyCenterY = py + height * 0.5;
      const km = diff.knockMult;

      for (const h of pendulums) {
        const hz = h.headWorldZ ?? h.z;
        const dx = px - h.headWorldX;
        const dz = pz - hz;
        const dy = bodyCenterY - h.headWorldY;
        const hitRad = h.headRadius + radius * 0.82;
        if (Math.abs(dz) > h.headWidth / 2 + radius && h.axis !== 'x') continue;
        if (Math.abs(dx) > h.headWidth / 2 + radius && h.axis === 'x') continue;
        if (dx * dx + dy * dy + (h.axis === 'x' ? dz * dz : 0) < hitRad * hitRad) {
          const dir = h.angularVel >= 0 ? 1 : -1;
          return h.axis === 'x'
            ? { nx: 0.25, nz: -dir * 0.96, strength: 13 * km, lift: 7.2 }
            : { nx: dir * 0.92, nz: 0.32, strength: 13.5 * km, lift: 7.5 };
        }
      }

      for (const sw of sweepers) {
        const verticallyOverlaps = py + height > sw.y - sw.thickness && py < sw.y + sw.thickness;
        if (!verticallyOverlaps) continue;
        const dx = px - sw.x;
        const dz = pz - sw.z;
        const cosA = Math.cos(-sw.angle);
        const sinA = Math.sin(-sw.angle);
        const localX = dx * cosA - dz * sinA;
        const localZ = dx * sinA + dz * cosA;
        if (Math.abs(localX) <= sw.radius + radius * 0.7 && Math.abs(localZ) <= sw.thickness + radius * 0.7) {
          const pushSign = localX >= 0 ? 1 : -1;
          const speedSign = sw.speed >= 0 ? 1 : -1;
          const tangentLocalZ = -pushSign * speedSign;
          return {
            nx: -tangentLocalZ * Math.sin(sw.angle),
            nz: tangentLocalZ * Math.cos(sw.angle),
            strength: 11.5 * km,
            lift: 6.2,
          };
        }
      }

      for (const b of barriers) {
        if (py + height < b.y || py > b.y + b.height) continue;
        const halfW = b.width / 2 + radius * 0.7;
        const halfD = b.depth / 2 + radius * 0.7;
        if (Math.abs(px - b.x) < halfW && Math.abs(pz - b.z) < halfD) {
          const pushX = Math.abs(b.vx) > 0.4 ? Math.sign(b.vx) : Math.sign(px - b.x || 1);
          const pushZ = Math.abs(b.vz) > 0.4 ? Math.sign(b.vz) : pz >= b.z ? 0.5 : -0.35;
          const len = Math.hypot(pushX, pushZ) || 1;
          return { nx: pushX / len, nz: pushZ / len, strength: 10.5 * km, lift: 5.0 };
        }
      }

      for (const ball of balls) {
        const dx = px - ball.x;
        const dy = bodyCenterY - ball.y;
        const dz = pz - ball.z;
        const rSum = ball.radius + radius * 0.85;
        if (dx * dx + dy * dy + dz * dz < rSum * rSum) {
          const len = Math.hypot(dx, dz) || 1;
          return { nx: dx / len, nz: dz / len, strength: 14.0 * km, lift: 8.2 };
        }
      }

      for (const m of meteors) {
        if (!m.active) continue;
        const dx = px - m.x;
        const dz = pz - m.z;
        if (Math.abs(py - m.groundY) < 2.8 && dx * dx + dz * dz < (m.radius + radius) * (m.radius + radius)) {
          const len = Math.hypot(dx, dz) || 1;
          return { nx: dx / len, nz: dz / len, strength: 13.5 * km, lift: 8.5 };
        }
      }

      for (const fc of fireColumns) {
        if (!fc.erupting) continue;
        if (py + height > fc.groundY && py < fc.groundY + fc.height) {
          const dx = px - fc.x;
          const dz = pz - fc.z;
          if (dx * dx + dz * dz < (fc.radius + radius * 0.6) * (fc.radius + radius * 0.6)) {
            const len = Math.hypot(dx, dz) || 1;
            return { nx: dx / len, nz: dz / len, strength: 12.2 * km, lift: 9.2 };
          }
        }
      }

      return null;
    }

    function queryWind(px: number, py: number, pz: number): { fx: number; fz: number } {
      let fx = 0;
      let fz = 0;
      for (const f of fans) {
        if (
          Math.abs(px - f.x) <= f.width / 2 + 1.0 &&
          Math.abs(pz - f.z) <= f.length / 2 &&
          py >= f.y - 0.5 &&
          py <= f.y + f.height
        ) {
          fx += f.forceX;
          fz += f.forceZ;
        }
      }
      return { fx, fz };
    }

    function queryBonusCoins(px: number, py: number, pz: number, radius: number): number {
      let gained = 0;
      for (const c of bonusCoins) {
        if (c.collected) continue;
        const dist = Math.hypot(px - c.x, py + 0.85 - c.y, pz - c.z);
        if (dist < radius + 1.05) {
          c.collected = true;
          c.mesh.visible = false;
          gained++;
        }
      }
      return gained;
    }

    function activateCheckpoint(index: number): void {
      const cp = checkpoints.find((c) => c.index === index);
      if (!cp || cp.activated) return;
      cp.activated = true;
      if (cp.ringMat) cp.ringMat.color.setHex(0x10b981);
    }

    function resetDynamicState(): void {
      for (const cp of checkpoints) {
        cp.activated = false;
        if (cp.ringMat) cp.ringMat.color.setHex(0xf59e0b);
      }
      for (const p of platforms) {
        if (p.isVanish) {
          p.vanishState = 'solid';
          p.vanishTimer = 0;
          p.mesh.visible = true;
          p.mesh.position.set(p.baseX, p.baseY - p.thickness / 2, p.baseZ);
          const topMat = (p.mesh.material as THREE.MeshStandardMaterial[])[2];
          if (topMat && p.baseColorHex) topMat.color.setHex(p.baseColorHex);
        }
      }
      for (const c of bonusCoins) {
        c.collected = false;
        c.mesh.visible = true;
      }
    }

    function getWeatherVisibilityFactor(time: number): number {
      if (def.weather === 'snow') {
        // Balanced periodic blizzard gust: never completely blind!
        return 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(time * 0.42));
      }
      return 1;
    }

    const scenery = buildStageWorldScenery(def.id);
    group.add(scenery.group);
    animCallbacks.push((time) => scenery.update(time));

    function dispose(): void {
      scenery.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      scene.remove(group);
    }

    update(0, 0);

    return {
      def,
      group,
      platforms,
      pendulums,
      sweepers,
      barriers,
      fans,
      balls,
      meteors,
      fireColumns,
      bonusCoins,
      checkpoints,
      finishZ: def.finishZ,
      finishY: def.finishY,
      finishRadius,
      startZ: def.startZ,
      startY: def.startY,
      update,
      queryGround,
      notifyPlatformStep,
      queryHazards,
      queryWind,
      queryBonusCoins,
      activateCheckpoint,
      resetDynamicState,
      getWeatherVisibilityFactor,
      dispose,
    };
  }

  return {
    def,
    diff,
    group,
    textures,
    platforms,
    pendulums,
    sweepers,
    barriers,
    fans,
    balls,
    meteors,
    fireColumns,
    bonusCoins,
    checkpoints,
    floatingDecor,
    animCallbacks,
    mats,
    trackGeo,
    trackMat,
    addDeck,
    addRamp,
    addArch,
    addCheckpoint,
    addPendulum,
    addSweeper,
    addBarrier,
    addTurntable,
    addFan,
    addRollingBall,
    addMeteor,
    addFireColumn,
    addBonusCoin,
    addBackdropIslands,
    addBalloons,
    addClouds,
    finalize,
  };
}
