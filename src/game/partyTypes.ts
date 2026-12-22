import type { TeamId } from './types.ts';

export type PartyModeId =
  | 'team_war'
  | 'floor_is_lava'
  | 'monster_hide_seek'
  | 'hot_bomb'
  | 'treasure_hunt'
  | 'giant_soccer';

export type PartyChestRarity = 'gold' | 'ruby' | 'crown';

export interface PartyChestState {
  id: string;
  x: number;
  y: number;
  z: number;
  points: number;
  rarity: PartyChestRarity;
  collected: boolean;
}

export interface PartyBallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  lastTouchTeam: TeamId | null;
}

export interface PartyMatchState {
  mode: PartyModeId;
  timeRemainingMs: number;
  durationMs: number;
  teamScores: Record<TeamId, number>;
  playerScores: Record<string, number>;
  // Team War
  zoneOwner: TeamId | 'contested' | null;
  zoneProgress: number; // 0..100 for UI pulse
  zoneTeamACount: number;
  zoneTeamBCount: number;
  // Floor is Lava
  lavaY: number;
  lavaWave: number;
  eliminatedIds: string[];
  // Hide & Seek
  monsterId: string | null;
  caughtIds: string[];
  hiddenIds: string[];
  // Hot Bomb
  bombHolderId: string | null;
  bombEndsAt: number | null;
  bombRound: number;
  // Treasure Hunt
  chests: PartyChestState[];
  // Giant Soccer
  ball: PartyBallState | null;
  lastGoalTeam: TeamId | null;
  lastGoalAt: number | null;
  // End state
  ended: boolean;
  winnerTeamId: TeamId | null;
  winnerPlayerIds: string[];
  statusTextAr: string;
}

export type PartyActionPayload =
  | { action: 'tag'; targetPlayerId: string }
  | { action: 'collect_chest'; chestId: string }
  | { action: 'kick_ball'; dirX: number; dirZ: number; power?: number }
  | { action: 'lava_eliminated' }
  | { action: 'hide_toggle'; hidden: boolean };

export interface PartyModeMeta {
  id: PartyModeId;
  nameAr: string;
  nameEn: string;
  objectiveAr: string;
  objectiveEn: string;
  winConditionAr: string;
  isTeamBased: boolean;
  defaultDurationSec: number;
  minPlayers: number;
  maxPlayers: number;
}

export const PARTY_MODE_META: Record<PartyModeId, PartyModeMeta> = {
  team_war: {
    id: 'team_war',
    nameAr: 'حرب الفرق',
    nameEn: 'Team War',
    objectiveAr: 'سيطر مع فريقك على المنطقة الوسطى حتى 100 نقطة!',
    objectiveEn: 'Hold the center capture zone with your team to 100 points!',
    winConditionAr: 'أول فريق يصل إلى 100 نقطة أو الأعلى عند انتهاء الوقت',
    isTeamBased: true,
    defaultDurationSec: 90,
    minPlayers: 2,
    maxPlayers: 12,
  },
  floor_is_lava: {
    id: 'floor_is_lava',
    nameAr: 'الأرض حمم',
    nameEn: 'Floor is Lava',
    objectiveAr: 'اصعد إلى أعلى الجزر وتفادَ الحمم البركانية الصاعدة!',
    objectiveEn: 'Climb higher islands and survive the rising lava!',
    winConditionAr: 'آخر لاعب على قيد الحياة أو الصامدون حتى انتهاء الوقت',
    isTeamBased: false,
    defaultDurationSec: 85,
    minPlayers: 1,
    maxPlayers: 12,
  },
  monster_hide_seek: {
    id: 'monster_hide_seek',
    nameAr: 'الغميضة مع الوحش',
    nameEn: 'Hide & Seek',
    objectiveAr: 'اختبئ خلف البيوت والبراميل — أو أمسك بالجميع إن كنت الوحش!',
    objectiveEn: 'Hide from the Monster — or tag every hider before time runs out!',
    winConditionAr: 'الوحش يفوز بإمساك الجميع، والمختبئون يفوزون بصمود لاعب واحد حتى النهاية',
    isTeamBased: false,
    defaultDurationSec: 90,
    minPlayers: 2,
    maxPlayers: 12,
  },
  hot_bomb: {
    id: 'hot_bomb',
    nameAr: 'القنبلة الموقوتة',
    nameEn: 'Hot Bomb',
    objectiveAr: 'مرّر القنبلة لغيرك بالاقتراب أو الاندفاع قبل الانفجار!',
    objectiveEn: 'Pass the ticking bomb to another player before it explodes!',
    winConditionAr: 'آخر لاعب ينجو من الانفجارات يفوز بالجولة',
    isTeamBased: false,
    defaultDurationSec: 95,
    minPlayers: 2,
    maxPlayers: 12,
  },
  treasure_hunt: {
    id: 'treasure_hunt',
    nameAr: 'البحث عن الكنز',
    nameEn: 'Treasure Hunt',
    objectiveAr: 'اجمع الصناديق الذهبية والياقوت والتيجان لحصد أعلى نتيجة!',
    objectiveEn: 'Grab gold chests, rubies, and crowns for the highest score!',
    winConditionAr: 'صاحب أعلى نقاط عند انتهاء الوقت يفوز بالكنز',
    isTeamBased: false,
    defaultDurationSec: 90,
    minPlayers: 1,
    maxPlayers: 12,
  },
  giant_soccer: {
    id: 'giant_soccer',
    nameAr: 'كرة القدم العملاقة',
    nameEn: 'Giant Soccer',
    objectiveAr: 'اركل الكرة العملاقة نحو مرمى الخصم وسجّل الأهداف!',
    objectiveEn: 'Kick the giant soccer ball into the rival goal!',
    winConditionAr: 'الفريق صاحب أكثر أهداف عند صافرة النهاية يفوز',
    isTeamBased: true,
    defaultDurationSec: 120,
    minPlayers: 2,
    maxPlayers: 12,
  },
};

export const TREASURE_SPAWN_POINTS: Array<{ x: number; y: number; z: number; rarity: PartyChestRarity }> = [
  { x: 0, y: 1.0, z: 0, rarity: 'crown' },
  { x: -12, y: 0.9, z: -10, rarity: 'gold' },
  { x: 12, y: 0.9, z: -10, rarity: 'gold' },
  { x: -12, y: 0.9, z: 10, rarity: 'gold' },
  { x: 12, y: 0.9, z: 10, rarity: 'gold' },
  { x: 0, y: 2.3, z: -16, rarity: 'ruby' },
  { x: 0, y: 2.3, z: 16, rarity: 'ruby' },
  { x: -18, y: 1.4, z: 0, rarity: 'ruby' },
  { x: 18, y: 1.4, z: 0, rarity: 'ruby' },
  { x: -7, y: 0.9, z: -18, rarity: 'gold' },
  { x: 7, y: 0.9, z: -18, rarity: 'gold' },
  { x: -7, y: 0.9, z: 18, rarity: 'gold' },
  { x: 7, y: 0.9, z: 18, rarity: 'gold' },
  { x: -16, y: 2.6, z: -14, rarity: 'crown' },
  { x: 16, y: 2.6, z: 14, rarity: 'crown' },
  { x: 0, y: 0.9, z: 7, rarity: 'gold' },
];

export const CHEST_POINTS: Record<PartyChestRarity, number> = {
  gold: 10,
  ruby: 25,
  crown: 50,
};

export function isPartyModeId(val: unknown): val is PartyModeId {
  return (
    val === 'team_war' ||
    val === 'floor_is_lava' ||
    val === 'monster_hide_seek' ||
    val === 'hot_bomb' ||
    val === 'treasure_hunt' ||
    val === 'giant_soccer'
  );
}
