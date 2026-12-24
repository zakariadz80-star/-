import type { ChallengeMode, DifficultyId, StageId } from './stages.ts';
import type { PartyActionPayload, PartyMatchState } from './partyTypes.ts';
import type { SquidActionPayload, SquidTournamentState } from './squidTypes.ts';
import type { SharedBalloonActionPayload, SharedBalloonMatchState } from './sharedBalloonTypes.ts';
import type { EmoteId } from './emotes.ts';
import type { QuickSoundId } from './quickSounds.ts';

export type GameScreen = 'menu' | 'lobby' | 'countdown' | 'playing' | 'paused' | 'finished';

export type CharacterOutfit =
  | 'classic'
  | 'vest'
  | 'jersey'
  | 'armor'
  | 'scarf'
  | 'knight'
  | 'ninja'
  | 'astronaut'
  | 'pirate'
  | 'champion';

export type CharacterAccessory =
  | 'none'
  | 'crest'
  | 'crown'
  | 'headset'
  | 'visor'
  | 'wings'
  | 'halo'
  | 'cape';

export type CharacterHat =
  | 'none'
  | 'cap'
  | 'wizard'
  | 'pirate_hat'
  | 'viking'
  | 'party_hat'
  | 'bunny_ears';

export type CharacterGlasses =
  | 'none'
  | 'shades'
  | 'cyber'
  | 'round_gold'
  | 'star_shades'
  | 'mask_hero';

export type CharacterShoeStyle =
  | 'classic'
  | 'turbo'
  | 'boots'
  | 'golden'
  | 'spring';

export type ItemRarity = 'common' | 'rare' | 'legendary';

export type CharacterMask =
  | 'none'
  | 'hero_mask'
  | 'ninja_mask'
  | 'fox_mask'
  | 'robot_mask'
  | 'party_mask'
  | 'dragon_gold';

export type CharacterVictoryPose =
  | 'champion_cheer'
  | 'crown_salute'
  | 'super_stance'
  | 'victory_spin'
  | 'crowd_wave'
  | 'golden_ascend';

export type CharacterEmote =
  | 'victory_hop'
  | 'wave'
  | 'spin_dance'
  | 'muscle_flex'
  | 'robot'
  | 'clap';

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
  | 'punch'
  | 'stumble'
  | 'knockback'
  | 'emote'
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
  hat?: CharacterHat;
  mask?: CharacterMask;
  glasses?: CharacterGlasses;
  shoeStyle?: CharacterShoeStyle;
  emote?: CharacterEmote;
  victoryPose?: CharacterVictoryPose;
}

export const CHARACTER_COLORS: CharacterColorPreset[] = [
  {
    id: 'royal',
    nameAr: 'ملكي',
    primaryColor: '#2563eb',
    secondaryColor: '#ff7a18',
    trimColor: '#ffd166',
    shoeColor: '#0f172a',
    eyeGlowColor: '#fff7ed',
  },
  {
    id: 'violet',
    nameAr: 'بنفسجي',
    primaryColor: '#7c3aed',
    secondaryColor: '#ff5c8a',
    trimColor: '#fde047',
    shoeColor: '#2e1065',
    eyeGlowColor: '#f5f3ff',
  },
  {
    id: 'orange',
    nameAr: 'برتقالي',
    primaryColor: '#ff6b00',
    secondaryColor: '#0ea5e9',
    trimColor: '#fef08a',
    shoeColor: '#1e3a8a',
    eyeGlowColor: '#fffbeb',
  },
  {
    id: 'coral',
    nameAr: 'مرجاني',
    primaryColor: '#ff3b6b',
    secondaryColor: '#00d2a0',
    trimColor: '#ffd166',
    shoeColor: '#1f2937',
    eyeGlowColor: '#fff1f2',
  },
  {
    id: 'emerald',
    nameAr: 'زمردي',
    primaryColor: '#10b981',
    secondaryColor: '#fbbf24',
    trimColor: '#f8fafc',
    shoeColor: '#064e3b',
    eyeGlowColor: '#ecfdf5',
  },
  {
    id: 'obsidian',
    nameAr: 'ليلي',
    primaryColor: '#334155',
    secondaryColor: '#ff7a18',
    trimColor: '#fbbf24',
    shoeColor: '#0b1120',
    eyeGlowColor: '#fde68a',
  },
  {
    id: 'sky',
    nameAr: 'سماوي',
    primaryColor: '#06b6d4',
    secondaryColor: '#f43f5e',
    trimColor: '#ffffff',
    shoeColor: '#0e7490',
    eyeGlowColor: '#ecfeff',
  },
  {
    id: 'sunny',
    nameAr: 'شمسي',
    primaryColor: '#facc15',
    secondaryColor: '#ec4899',
    trimColor: '#38bdf8',
    shoeColor: '#854d0e',
    eyeGlowColor: '#fefce8',
  },
  {
    id: 'berry',
    nameAr: 'توتي',
    primaryColor: '#ec4899',
    secondaryColor: '#38bdf8',
    trimColor: '#fef08a',
    shoeColor: '#831843',
    eyeGlowColor: '#fdf2f8',
  },
  {
    id: 'mint',
    nameAr: 'نعناعي',
    primaryColor: '#2dd4bf',
    secondaryColor: '#8b5cf6',
    trimColor: '#fef08a',
    shoeColor: '#134e4a',
    eyeGlowColor: '#f0fdfa',
  },
];

export const CHARACTER_OUTFITS: { id: CharacterOutfit; nameAr: string }[] = [
  { id: 'classic', nameAr: 'كلاسيكي' },
  { id: 'vest', nameAr: 'سترة بطل' },
  { id: 'jersey', nameAr: 'قميص رياضي' },
  { id: 'armor', nameAr: 'درع خفيف' },
  { id: 'scarf', nameAr: 'وشاح سباق' },
  { id: 'knight', nameAr: 'فارس' },
  { id: 'ninja', nameAr: 'نينجا' },
  { id: 'astronaut', nameAr: 'رائد فضاء' },
  { id: 'pirate', nameAr: 'قرصان' },
  { id: 'champion', nameAr: 'بدلة البطل' },
];

export const CHARACTER_ACCESSORIES: { id: CharacterAccessory; nameAr: string }[] = [
  { id: 'none', nameAr: 'بدون' },
  { id: 'crest', nameAr: 'ريشة الصقر' },
  { id: 'crown', nameAr: 'تاج ذهبي' },
  { id: 'headset', nameAr: 'سماعات' },
  { id: 'visor', nameAr: 'نظارة سرعة' },
  { id: 'wings', nameAr: 'أجنحة' },
  { id: 'halo', nameAr: 'هالة مضيئة' },
  { id: 'cape', nameAr: 'عباءة الأبطال' },
];

export const CHARACTER_HATS: { id: CharacterHat; nameAr: string }[] = [
  { id: 'none', nameAr: 'بدون' },
  { id: 'cap', nameAr: 'قبعة رياضية' },
  { id: 'party_hat', nameAr: 'قبعة احتفال' },
  { id: 'pirate_hat', nameAr: 'قبعة قرصان' },
  { id: 'wizard', nameAr: 'قبعة ساحر' },
  { id: 'viking', nameAr: 'خوذة فايكنغ' },
  { id: 'bunny_ears', nameAr: 'أذنا أرنب' },
];

export const CHARACTER_MASKS: { id: CharacterMask; nameAr: string }[] = [
  { id: 'none', nameAr: 'بدون' },
  { id: 'hero_mask', nameAr: 'قناع البطل' },
  { id: 'party_mask', nameAr: 'قناع الحفلة' },
  { id: 'ninja_mask', nameAr: 'قناع النينجا' },
  { id: 'fox_mask', nameAr: 'قناع الثعلب' },
  { id: 'robot_mask', nameAr: 'قناع الروبوت' },
  { id: 'dragon_gold', nameAr: 'قناع التنين الذهبي' },
];

export const CHARACTER_GLASSES: { id: CharacterGlasses; nameAr: string }[] = [
  { id: 'none', nameAr: 'بدون' },
  { id: 'shades', nameAr: 'نظارة شمسية' },
  { id: 'round_gold', nameAr: 'ذهبية دائرية' },
  { id: 'cyber', nameAr: 'نظارة مستقبلية' },
  { id: 'star_shades', nameAr: 'نظارة النجوم' },
  { id: 'mask_hero', nameAr: 'نظارة بطولية' },
];

export const CHARACTER_SHOES: { id: CharacterShoeStyle; nameAr: string }[] = [
  { id: 'classic', nameAr: 'كلاسيكي' },
  { id: 'turbo', nameAr: 'حذاء تيربو' },
  { id: 'boots', nameAr: 'جزمة مغامر' },
  { id: 'golden', nameAr: 'حذاء ذهبي' },
  { id: 'spring', nameAr: 'حذاء القفز' },
];

export const CHARACTER_EMOTES: { id: CharacterEmote; nameAr: string }[] = [
  { id: 'victory_hop', nameAr: 'قفزة الحماس' },
  { id: 'wave', nameAr: 'تحية ودية' },
  { id: 'clap', nameAr: 'تصفيق حماسي' },
  { id: 'muscle_flex', nameAr: 'استعراض القوة' },
  { id: 'robot', nameAr: 'رقصة الروبوت' },
  { id: 'spin_dance', nameAr: 'رقصة الدوران' },
];

export const CHARACTER_VICTORY_POSES: { id: CharacterVictoryPose; nameAr: string }[] = [
  { id: 'champion_cheer', nameAr: 'احتفال البطل' },
  { id: 'crowd_wave', nameAr: 'تحية الجمهور' },
  { id: 'super_stance', nameAr: 'الوقفة الخارقة' },
  { id: 'crown_salute', nameAr: 'تحية التاج' },
  { id: 'victory_spin', nameAr: 'دوران التتويج' },
  { id: 'golden_ascend', nameAr: 'صعود الأسطورة' },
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
  const hat = CHARACTER_HATS.some((h) => h.id === raw?.hat) ? raw!.hat! : 'none';
  const mask = CHARACTER_MASKS.some((m) => m.id === raw?.mask) ? raw!.mask! : 'none';
  const glasses = CHARACTER_GLASSES.some((g) => g.id === raw?.glasses) ? raw!.glasses! : 'none';
  const shoeStyle = CHARACTER_SHOES.some((s) => s.id === raw?.shoeStyle)
    ? raw!.shoeStyle!
    : 'classic';
  const emote = CHARACTER_EMOTES.some((e) => e.id === raw?.emote) ? raw!.emote! : 'victory_hop';
  const victoryPose = CHARACTER_VICTORY_POSES.some((v) => v.id === raw?.victoryPose)
    ? raw!.victoryPose!
    : 'champion_cheer';
  return { colorId, outfit, accessory, hat, mask, glasses, shoeStyle, emote, victoryPose };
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
  partyState?: PartyMatchState | null;
  squidState?: SquidTournamentState | null;
  sharedBalloonState?: SharedBalloonMatchState | null;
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
  punchCooldownRatio?: number;
  punchAllowed?: boolean;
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
  mansionSwitches?: number | null;
  mansionSwitchesTotal?: number | null;
  mansionFloor?: number | null;
  mansionHidden?: boolean;
  monsterAlert?: boolean;
  monsterChasing?: boolean;
}

export type AppLanguage = 'ar' | 'en';

export interface GameSettings {
  muted: boolean;
  musicMuted: boolean;
  quickSoundsEnabled?: boolean;
  quickSoundCooldownSec?: number;
  qualityPreset: QualityPreset;
  showTouchControls: boolean;
  cameraSensitivity: number;
  language?: AppLanguage;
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
  punchJustPressed?: boolean;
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
  | { type: 'mansion:key'; keyId: string }
  | { type: 'player:punch'; dirX: number; dirZ: number }
  | ({ type: 'party:action' } & PartyActionPayload)
  | { type: 'squid:start'; startAtRound?: number; singleRound?: boolean }
  | ({ type: 'squid:action' } & SquidActionPayload)
  | ({ type: 'balloon:action' } & SharedBalloonActionPayload)
  | { type: 'emote:send'; emoteId: EmoteId; eventId: string }
  | { type: 'sound:play'; soundId: QuickSoundId; eventId: string };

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
  | { type: 'room:party_state'; partyState: PartyMatchState }
  | { type: 'room:squid_state'; squidState: SquidTournamentState }
  | { type: 'room:balloon_state'; balloonState: SharedBalloonMatchState }
  | {
      type: 'room:player_punch';
      playerId: string;
      x: number;
      y: number;
      z: number;
      dirX: number;
      dirZ: number;
    }
  | {
      type: 'room:emote';
      eventId: string;
      playerId: string;
      playerName: string;
      emoteId: EmoteId;
      sentAtMs: number;
    }
  | {
      type: 'room:sound_play';
      eventId: string;
      playerId: string;
      playerName: string;
      soundId: QuickSoundId;
      sentAtMs: number;
    }
  | { type: 'room:rankings'; rankings: RoomRankingEntry[]; teamResults?: TeamResultEntry[] };
