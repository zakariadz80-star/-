import type * as THREE from 'three';
import type { StageDefinition } from './stages.ts';

export interface PlatformSurface {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  thickness: number;
  vx: number;
  vy: number;
  vz: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  moveAxis?: 'x' | 'y' | 'z';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  isRamp?: boolean;
  slopeStartY?: number;
  slopeEndY?: number;
  isBounce?: boolean;
  bounceVelocity?: number;
  isBoost?: boolean;
  boostSpeed?: number;
  isIce?: boolean;
  isVanish?: boolean;
  vanishDelay?: number;
  respawnDelay?: number;
  vanishState?: 'solid' | 'shaking' | 'gone';
  vanishTimer?: number;
  isTurntable?: boolean;
  turntableSpeed?: number;
  turntableRadius?: number;
  baseColorHex?: number;
}

export interface PendulumHazard {
  pivot: THREE.Group;
  centerX: number;
  pivotY: number;
  z: number;
  armLength: number;
  headRadius: number;
  headWidth: number;
  maxAngle: number;
  speed: number;
  phase: number;
  angle: number;
  prevAngle: number;
  angularVel: number;
  headWorldX: number;
  headWorldY: number;
  axis?: 'x' | 'z';
  centerZ?: number;
  headWorldZ?: number;
}

export interface SweeperHazard {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  radius: number;
  thickness: number;
  speed: number;
  angle: number;
  phase: number;
  baseAngle: number;
}

export interface MovingBarrier {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  baseX: number;
  baseZ: number;
  moveAmp: number;
  speed: number;
  phase: number;
  vx: number;
  vz: number;
  orbit?: { centerX: number; centerZ: number; radius: number; speed: number; phase: number };
}

export interface FanZone {
  mesh: THREE.Group;
  blades?: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  height: number;
  forceX: number;
  forceZ: number;
}

export interface RollingBallHazard {
  mesh: THREE.Mesh;
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  radius: number;
  speed: number;
  phase: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

export interface MeteorHazard {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  x: number;
  groundY: number;
  z: number;
  radius: number;
  period: number;
  phase: number;
  active: boolean;
  hitNow: boolean;
}

export interface FireColumnHazard {
  mesh: THREE.Mesh;
  baseDisc: THREE.Mesh;
  baseMat: THREE.MeshBasicMaterial;
  x: number;
  groundY: number;
  z: number;
  radius: number;
  height: number;
  period: number;
  phase: number;
  erupting: boolean;
}

export interface BonusCoin {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface CheckpointDef {
  index: number;
  zTrigger: number;
  yTrigger?: number;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  archGroup?: THREE.Group;
  activated: boolean;
  ringMat?: THREE.MeshBasicMaterial;
}

export interface GroundHit {
  topY: number;
  platform: PlatformSurface;
}

export interface HazardHit {
  nx: number;
  nz: number;
  strength: number;
  lift: number;
}

export interface SlideSpikeBand {
  x: number;
  y: number;
  z: number;
  halfWidth: number;
}

export interface MansionKeyItem {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface MansionWall {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
}

export interface MansionSwitch {
  id: string;
  mesh: THREE.Group;
  padMat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  radius: number;
  activated: boolean;
  labelAr: string;
}

export interface MansionHidingZone {
  x: number;
  y: number;
  z: number;
  radius: number;
  labelAr: string;
}

export interface MansionMonster {
  mesh: THREE.Group;
  coneMesh: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  alertIcon?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  waypoints: [number, number][];
  y: number;
  homeX: number;
  homeZ: number;
  speed: number;
  chaseSpeed: number;
  sightDist: number;
  sightCos: number;
  x: number;
  z: number;
  yaw: number;
  alert: boolean;
  aiState: 'patrol' | 'chase' | 'search' | 'return';
  searchTimer: number;
  lastSeenX: number;
  lastSeenZ: number;
  wpIdx: number;
}

export interface MansionDoor {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  isTrap: boolean;
  isExit?: boolean;
  opened?: boolean;
  doorGroup?: THREE.Group;
  glowMat?: THREE.MeshBasicMaterial;
  lockOrbs?: THREE.MeshBasicMaterial[];
}

export interface StageLevel {
  def: StageDefinition;
  group: THREE.Group;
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
  finishZ: number;
  finishY: number;
  finishRadius?: number;
  startZ: number;
  startY: number;
  // Balloon Slide hooks
  balloonMesh?: THREE.Group;
  slideCenterAt?: (z: number) => { x: number; y: number; halfWidth: number };
  slideSpikes?: SlideSpikeBand[];
  // Monster Mansion hooks
  mansionKeys?: MansionKeyItem[];
  mansionSwitches?: MansionSwitch[];
  mansionWalls?: MansionWall[];
  mansionHidingZones?: MansionHidingZone[];
  mansionMonsters?: MansionMonster[];
  mansionDoors?: MansionDoor[];
  collectMansionKeyById?: (keyId: string) => boolean;
  activateMansionSwitchById?: (switchId: string) => boolean;
  unlockMansionExit?: () => void;
  // Party Mode Arena hooks
  partyZoneRing?: THREE.Mesh;
  partyZonePillarMat?: THREE.MeshStandardMaterial;
  partyLavaMesh?: THREE.Mesh;
  partySoccerBall?: THREE.Group;
  partyChestGroup?: THREE.Group;
  partyHideSpots?: MansionHidingZone[];
  partyWallBoxes?: MansionWall[];
  // Squid Challenge Tournament Arena hooks
  squidDollHead?: THREE.Object3D;
  squidDollBody?: THREE.Object3D;
  squidDollScanCone?: THREE.Mesh;
  squidDollLaser?: THREE.Mesh;
  squidSignalLightMat?: THREE.MeshStandardMaterial;
  squidRopeGroup?: THREE.Group;
  squidGlassPanels?: Array<{
    rowIndex: number;
    leftMesh: THREE.Mesh;
    rightMesh: THREE.Mesh;
    leftFrame?: THREE.Mesh;
    rightFrame?: THREE.Mesh;
  }>;
  squidFinalZoneRing?: THREE.Mesh;
  squidPiggyCoins?: THREE.Object3D;
  // Shared Balloon Co-op hooks
  balloonGateMeshes?: Map<string, {
    leftDoor: THREE.Object3D;
    rightDoor: THREE.Object3D;
    baseHalfSpan: number;
    openShift: number;
    padGlowMat?: THREE.MeshBasicMaterial;
  }>;
  balloonPushPads?: Array<{
    gateId: string;
    x: number;
    z: number;
    radius: number;
  }>;
  balloonGateColliders?: Array<{
    gateId: string;
    z: number;
    halfWidth: number;
    halfDepth: number;
    height: number;
    yBase: number;
  }>;
  update: (time: number, dt: number) => void;
  queryGround: (px: number, py: number, pz: number, radius: number) => GroundHit | null;
  notifyPlatformStep: (plat: PlatformSurface) => void;
  queryHazards: (px: number, py: number, pz: number, radius: number, height: number) => HazardHit | null;
  queryWind: (px: number, py: number, pz: number) => { fx: number; fz: number };
  queryBonusCoins: (px: number, py: number, pz: number, radius: number) => number;
  activateCheckpoint: (index: number) => void;
  resetDynamicState: () => void;
  getWeatherVisibilityFactor: (time: number) => number;
  consumeWorldAudioEvents?: (px?: number, pz?: number) => Array<'cannon_fire' | 'cannon_boom'>;
  dispose: () => void;
}
