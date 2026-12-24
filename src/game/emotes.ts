/**
 * Visual-only character emotes (التعابير).
 * Strictly visual animations and 3D floating effects — ZERO audio playback.
 */
export type EmoteId =
  | 'laugh'
  | 'angry'
  | 'cry'
  | 'surprise'
  | 'clap'
  | 'cheer'
  | 'dance'
  | 'win'
  | 'success';

export interface EmoteDef {
  id: EmoteId;
  labelAr: string;
  labelEn: string;
  emoji: string;
  color: string;
  particleColorHex: number;
  durationMs: number;
}

export interface EmoteEventPayload {
  eventId: string;
  playerId: string;
  playerName: string;
  emoteId: EmoteId;
  sentAtMs: number;
}

export const EMOTE_COOLDOWN_MS = 1800;
export const EMOTE_SERVER_COOLDOWN_MS = 1500;
export const EMOTE_DEFAULT_DURATION_MS = 2600;

export const EMOTES: EmoteDef[] = [
  {
    id: 'laugh',
    labelAr: 'الضحك',
    labelEn: 'Laugh',
    emoji: '😂',
    color: '#f59e0b',
    particleColorHex: 0xfbbf24,
    durationMs: 2600,
  },
  {
    id: 'angry',
    labelAr: 'الغضب',
    labelEn: 'Angry',
    emoji: '😡',
    color: '#ef4444',
    particleColorHex: 0xef4444,
    durationMs: 2500,
  },
  {
    id: 'cry',
    labelAr: 'البكاء',
    labelEn: 'Cry',
    emoji: '😭',
    color: '#38bdf8',
    particleColorHex: 0x38bdf8,
    durationMs: 2700,
  },
  {
    id: 'surprise',
    labelAr: 'الدهشة',
    labelEn: 'Surprise',
    emoji: '😱',
    color: '#a855f7',
    particleColorHex: 0xc084fc,
    durationMs: 2200,
  },
  {
    id: 'clap',
    labelAr: 'التصفيق',
    labelEn: 'Clap',
    emoji: '👏',
    color: '#10b981',
    particleColorHex: 0x34d399,
    durationMs: 2600,
  },
  {
    id: 'cheer',
    labelAr: 'التشجيع',
    labelEn: 'Cheer',
    emoji: '🎉',
    color: '#ec4899',
    particleColorHex: 0xf472b6,
    durationMs: 2600,
  },
  {
    id: 'dance',
    labelAr: 'الرقص',
    labelEn: 'Dance',
    emoji: '💃',
    color: '#06b6d4',
    particleColorHex: 0x22d3ee,
    durationMs: 3200,
  },
  {
    id: 'win',
    labelAr: 'الربح',
    labelEn: 'Win',
    emoji: '🏆',
    color: '#eab308',
    particleColorHex: 0xfde047,
    durationMs: 3000,
  },
  {
    id: 'success',
    labelAr: 'النجاح',
    labelEn: 'Success',
    emoji: '🌟',
    color: '#22c55e',
    particleColorHex: 0x4ade80,
    durationMs: 2900,
  },
];

const EMOTE_MAP = new Map<EmoteId, EmoteDef>(EMOTES.map((e) => [e.id, e]));

export function isEmoteId(value: unknown): value is EmoteId {
  return typeof value === 'string' && EMOTE_MAP.has(value as EmoteId);
}

export function getEmoteDef(id: EmoteId): EmoteDef {
  return EMOTE_MAP.get(id) ?? EMOTES[0];
}

export function createEmoteEventId(playerId?: string | null): string {
  const prefix = (playerId || 'local').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'local';
  const rand = Math.random().toString(36).slice(2, 8);
  return `em-${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function sanitizeEmoteEventId(raw: unknown, fallbackPrefix = 'em'): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (cleaned.length >= 4) return cleaned;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${fallbackPrefix}-${Date.now().toString(36)}-${rand}`;
}
