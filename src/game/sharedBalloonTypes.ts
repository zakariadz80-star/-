export type SharedBalloonStageId =
  | 'dpb_bridges'
  | 'dpb_barriers'
  | 'dpb_snowballs'
  | 'dpb_logs'
  | 'dpb_wind'
  | 'dpb_cannons'
  | 'dpb_final';

export const SHARED_BALLOON_STAGE_IDS: readonly SharedBalloonStageId[] = [
  'dpb_bridges',
  'dpb_barriers',
  'dpb_snowballs',
  'dpb_logs',
  'dpb_wind',
  'dpb_cannons',
  'dpb_final',
] as const;

export const SHARED_BALLOON_SAFE_DIST = 7.5;
export const SHARED_BALLOON_WARN_DIST = 11.2;
export const SHARED_BALLOON_MAX_DIST = 12.6;
export const SHARED_BALLOON_ROPE_HEIGHT_OFFSET = 1.05;
export const SHARED_BALLOON_FLOAT_HEIGHT = 2.65;
export const SHARED_BALLOON_STRETCH_GRACE_MS = 900;
export const SHARED_BALLOON_IMPACT_COOLDOWN_MS = 850;
export const SHARED_BALLOON_FALL_DAMAGE = 20;

export const PAIR_BALLOON_COLORS: readonly number[] = [
  0xff477e, // Coral Rose
  0x06b6d4, // Bright Cyan
  0xfacc15, // Sunny Gold
  0x10b981, // Emerald
  0xa855f7, // Electric Violet
  0xf97316, // Tangerine
];

export function isSharedBalloonStage(stageId?: string): stageId is SharedBalloonStageId {
  return (SHARED_BALLOON_STAGE_IDS as readonly string[]).includes(stageId ?? '');
}

export interface SharedBalloonParticipant {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  connected: boolean;
}

export interface SharedBalloonPairState {
  pairId: string;
  playerAId: string;
  playerAName: string;
  playerBId: string | null; // null only in explicit solo practice mode
  playerBName: string | null;
  isSoloPractice: boolean;
  colorHex: number;
  balloonX: number;
  balloonY: number;
  balloonZ: number;
  balloonVx: number;
  balloonVy: number;
  balloonVz: number;
  distance: number; // live 3D distance between linked players
  tensionRatio: number; // 0 = slack, 0.5 = warning start, 1.0 = max stretched
  integrity: number; // 0..100
  status: 'active' | 'finished' | 'popped';
  overstretchMs: number;
  lastDamageAtMs: number;
  lastWarnAtMs: number;
  popReasonAr: string | null;
  partnerFallWarning: boolean;
  fallingPlayerId: string | null;
  finishTimeMs: number | null;
  rank: number | null;
  windX: number;
  windZ: number;
}

export interface SharedBalloonGateState {
  id: string;
  z: number;
  width: number;
  openRatio: number; // 0 = closed, 1 = open
  pusherIds: string[];
}

export type SharedBalloonEventKind =
  | 'none'
  | 'warn'
  | 'impact'
  | 'pop'
  | 'finish'
  | 'rescue';

export interface SharedBalloonMatchState {
  active: boolean;
  stageId: SharedBalloonStageId;
  startedAtMs: number;
  elapsedMs: number;
  pairs: SharedBalloonPairState[];
  waitingPlayerIds: string[]; // 1 real player in multiplayer waiting for partner
  byePlayerIds: string[]; // odd real player (>=3) given clear fair exemption
  gates: SharedBalloonGateState[];
  lastEventSeq: number;
  lastEventKind: SharedBalloonEventKind;
  lastEventPairId: string | null;
  lastEventX: number;
  lastEventY: number;
  lastEventZ: number;
  lastEventTextAr: string | null;
  ended: boolean;
}

export interface SharedBalloonActionImpact {
  action: 'impact';
  amount: number;
  reasonAr?: string;
}

export interface SharedBalloonActionFall {
  action: 'fall';
  partnerY?: number;
}

export interface SharedBalloonActionGatePush {
  action: 'gate_push';
  gateId: string;
  pushing: boolean;
}

export type SharedBalloonActionPayload =
  | SharedBalloonActionImpact
  | SharedBalloonActionFall
  | SharedBalloonActionGatePush;
