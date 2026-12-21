import type { ChallengeMode, DifficultyId, StageId } from './stages.ts';

export type GameScreen = 'menu' | 'lobby' | 'countdown' | 'playing' | 'paused' | 'finished';

export type CharacterOutfit = 'classic' | 'vest' | 'jersey' | 'armor' | 'scarf';

export type CharacterAccessory = 'none' | 'crest' | 'crown' | 'headset' | 'visor' | 'wings';

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'double_jump'
  | 'fall'
  | 'land'
  | 'slide'
  | 'roll'
  | 'dash'
  | 'stumble'
  | 'knockback'
  | 'victory';

export type QualityPreset = 'low' | 'medium' | 'high';

export interface CharacterColorPreset {
  id: string;
  nameAr: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  shoeColor: string;
  eyeGlowColor: string;
}

export interface CharacterAppearance {
  colorId: string;
  outfit: CharacterOutfit;
  accessory: CharacterAccessory;
}

export const CHARACTER_COLORS: CharacterColorPreset[] = [
  {
    id: 'royal',
    nameAr: 'ملكي',
    primaryColor: '#1e40af',
    secondaryColor: '#f97316',
    trimColor: '#f59e0b',
    shoeColor: '#0f172a',
    eyeGlowColor: '#fff7ed',
  },
  {
    id: 'violet',
    nameAr: 'بنفسجي',
    primaryColor: '#5b21b6',
    secondaryColor: '#fb7185',
    trimColor: '#fbbf24',
    shoeColor: '#1e1b4b',
    eyeGlowColor: '#f5f3ff',
  },
  {
    id: 'orange',
    nameAr: 'برتقالي',
    primaryColor: '#ea580c',
    secondaryColor: '#1e3a8a',
    trimColor: '#fde047',
    shoeColor: '#172554',
    eyeGlowColor: '#fffbeb',
  },
  {
    id: 'coral',
    nameAr: 'مرجاني',
    primaryColor: '#be123c',
    secondaryColor: '#10b981',
    trimColor: '#fbbf24',
    shoeColor: '#1f2937',
    eyeGlowColor: '#fff1f2',
  },
  {
    id: 'emerald',
    nameAr: 'زمردي',
    primaryColor: '#047857',
    secondaryColor: '#f59e0b',
    trimColor: '#e2e8f0',
    shoeColor: '#062c22',
    eyeGlowColor: '#ecfdf5',
  },
  {
    id: 'obsidian',
    nameAr: 'ليلي',
    primaryColor: '#334155',
    secondaryColor: '#f97316',
    trimColor: '#e6a817',
    shoeColor: '#0b1120',
    eyeGlowColor: '#fde68a',
  },
];

export const CHARACTER_OUTFITS: { id: CharacterOutfit; nameAr: string }[] = [
  { id: 'classic', nameAr: 'كلاسيكي' },
  { id: 'vest', nameAr: 'سترة بطل' },
  { id: 'jersey', nameAr: 'قميص رياضي' },
  { id: 'armor', nameAr: 'درع خفيف' },
  { id: 'scarf', nameAr: 'وشاح سباق' },
];

export const CHARACTER_ACCESSORIES: { id: CharacterAccessory; nameAr: string }[] = [
  { id: 'none', nameAr: 'بدون' },
  { id: 'crest', nameAr: 'ريشة الصقر' },
  { id: 'crown', nameAr: 'تاج ذهبي' },
  { id: 'headset', nameAr: 'سماعات' },
  { id: 'visor', nameAr: 'نظارة سرعة' },
  { id: 'wings', nameAr: 'أجنحة' },
];

export function getColorPreset(id: string): CharacterColorPreset {
  return CHARACTER_COLORS.find((c) => c.id === id) ?? CHARACTER_COLORS[0];
}

export function sanitizeAppearance(raw?: Partial<CharacterAppearance>): CharacterAppearance {
  const colorId = CHARACTER_COLORS.some((c) => c.id === raw?.colorId) ? raw!.colorId! : 'royal';
  const outfit = CHARACTER_OUTFITS.some((o) => o.id === raw?.outfit) ? raw!.outfit! : 'vest';
  const accessory = CHARACTER_ACCESSORIES.some((a) => a.id === raw?.accessory)
    ? raw!.accessory!
    : 'crest';
  return { colorId, outfit, accessory };
}

export type TeamId = 'teamA' | 'teamB';

export interface MirrorTeamState {
  teamId: TeamId;
  tiltDeg: number;
  distance: number;
  broken: boolean;
  centerX: number;
  centerY: number;
  centerZ: number;
  yaw: number;
  membersFinished: number;
  finished: boolean;
  finishTimeMs: number | null;
}

export interface TeamResultEntry {
  teamId: TeamId;
  nameAr: string;
  members: string[];
  membersFinished: number;
  membersTotal: number;
  finished: boolean;
  finishTimeMs: number | null;
  rank: number;
}

export interface PlayerNetState {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  x: number;
  y: number;
  z: number;
  rotY: number;
  vx: number;
  vy: number;
  vz: number;
  anim: PlayerAnimState;
  progress: number;
  finished: boolean;
  finishTimeMs: number | null;
  connected: boolean;
  isHost?: boolean;
  teamId?: TeamId | null;
  chainOrder?: number;
}

export interface RoomRankingEntry {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  finishTimeMs: number;
  rank: number;
  teamId?: TeamId | null;
}

export type MultiplayerMode = 'online' | 'lan';

export interface RoomSnapshot {
  code: string;
  name: string;
  stageId: StageId;
  difficulty: DifficultyId;
  mode: ChallengeMode;
  hostId: string;
  maxPlayers: number;
  targetPlayerCount: number;
  phase: 'lobby' | 'countdown' | 'playing' | 'finished';
  players: PlayerNetState[];
  rankings: RoomRankingEntry[];
  teamResults?: TeamResultEntry[];
  mirrorStates?: Record<TeamId, MirrorTeamState>;
  raceStartedAt: number | null;
  countdownEndsAt: number | null;
  serverTimeMs: number;
  isLan?: boolean;
  lanHostIp?: string;
  lanPort?: number;
}

export interface HudSnapshot {
  elapsedMs: number;
  timeRemainingMs: number | null;
  progress: number;
  checkpointIndex: number;
  totalCheckpoints: number;
  dashCooldownRatio: number;
  rank: number;
  totalPlayers: number;
  finishTimeMs: number | null;
  speedKmh: number;
  stumbling: boolean;
  bannerText: string | null;
  bonusCollected: number;
  bonusTotal: number;
  livesRemaining: number | null;
  maxLives: number | null;
  failedReason: 'time_up' | 'out_of_lives' | null;
  boosted: boolean;
  onIce: boolean;
  teamStatusText?: string | null;
  mirrorTiltDeg?: number | null;
  chainTensionRatio?: number | null;
  teamFinishedCount?: number | null;
  teamTotalCount?: number | null;
  balloonPuffs?: number | null;
  mansionKeys?: number | null;
  mansionKeysTotal?: number | null;
  mansionHidden?: boolean;
  monsterAlert?: boolean;
}

export interface GameSettings {
  muted: boolean;
  musicMuted: boolean;
  qualityPreset: QualityPreset;
  showTouchControls: boolean;
  cameraSensitivity: number;
  playerName: string;
  appearance: CharacterAppearance;
  selectedStageId: StageId;
  selectedDifficulty: DifficultyId;
  selectedMode: ChallengeMode;
  selectedTargetPlayers: number;
}

export interface ControlInputState {
  moveX: number;
  moveY: number;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
  cameraYawDelta: number;
}

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

// Client -> Server WebSocket Messages
export type ClientMessage =
  | { type: 'session:resume'; reconnectToken: string }
  | {
      type: 'room:create';
      roomName?: string;
      name: string;
      appearance: CharacterAppearance;
      stageId?: StageId;
      difficulty?: DifficultyId;
      mode?: ChallengeMode;
      targetPlayerCount?: number;
    }
  | { type: 'room:join'; code: string; name: string; appearance: CharacterAppearance }
  | { type: 'room:leave' }
  | { type: 'room:update_profile'; name: string; appearance: CharacterAppearance }
  | {
      type: 'room:configure';
      stageId?: StageId;
      difficulty?: DifficultyId;
      mode?: ChallengeMode;
      targetPlayerCount?: number;
    }
  | { type: 'room:start' }
  | { type: 'room:reset' }
  | {
      type: 'player:state';
      x: number;
      y: number;
      z: number;
      rotY: number;
      vx: number;
      vy: number;
      vz: number;
      anim: PlayerAnimState;
      progress: number;
    }
  | { type: 'player:finish'; finishTimeMs: number }
  | { type: 'balloon:puff'; dirX: number; dirZ: number; power: number }
  | { type: 'mansion:key'; keyId: string };

// Server -> Client WebSocket Messages
export type ServerMessage =
  | { type: 'welcome'; playerId: string; reconnectToken: string; serverTimeMs: number }
  | { type: 'session:resumed'; playerId: string; room: RoomSnapshot | null; serverTimeMs: number }
  | { type: 'room:state'; room: RoomSnapshot }
  | { type: 'room:error'; messageAr: string }
  | { type: 'room:left' }
  | { type: 'player:joined'; player: PlayerNetState }
  | { type: 'player:left'; playerId: string }
  | { type: 'player:updated'; player: PlayerNetState }
  | {
      type: 'room:mirror_state';
      mirrorStates: Record<TeamId, MirrorTeamState>;
    }
  | {
      type: 'room:balloon_puff';
      playerId: string;
      dirX: number;
      dirZ: number;
      power: number;
    }
  | {
      type: 'room:mansion_key';
      playerId: string;
      keyId: string;
      collectedKeys: string[];
    }
  | {
      type: 'room:countdown';
      stageId: StageId;
      difficulty: DifficultyId;
      mode: ChallengeMode;
      targetPlayerCount: number;
      countdownEndsAt: number;
      raceStartedAt: number;
      serverTimeMs: number;
    }
  | { type: 'room:race_start'; raceStartedAt: number; serverTimeMs: number }
  | { type: 'room:rankings'; rankings: RoomRankingEntry[]; teamResults?: TeamResultEntry[] };
