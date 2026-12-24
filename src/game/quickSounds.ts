/**
 * Independent Quick Sounds system (الأصوات السريعة).
 * Completely separate from visual Emotes (التعابير).
 *
 * All audioUrl slots are intentionally `null` until the user provides & confirms
 * the final clean audio files. No temporary/random/placeholder audio is generated.
 */
export type QuickSoundId =
  | 'sound_1'
  | 'sound_2'
  | 'sound_3'
  | 'sound_4'
  | 'sound_5'
  | 'sound_6'
  | 'sound_7'
  | 'sound_8'
  | 'sound_9';

export interface QuickSoundDef {
  id: QuickSoundId;
  slotNumber: number;
  labelAr: string;
  labelEn: string;
  /** Public audio path once assigned (e.g. '/assets/sounds/sound_1.mp3'), or null while unassigned. */
  audioUrl: string | null;
}

export interface QuickSoundEventPayload {
  eventId: string;
  playerId: string;
  playerName: string;
  soundId: QuickSoundId;
  sentAtMs: number;
}

export const QUICK_SOUND_COOLDOWN_OPTIONS_SEC = [1.5, 2.5, 4, 6] as const;
export const DEFAULT_QUICK_SOUND_COOLDOWN_SEC = 2.5;
export const QUICK_SOUND_SERVER_MIN_COOLDOWN_MS = 1400;

/**
 * Organized audio slot manifest — strictly independent from visual Emotes (التعابير).
 * Slots 1–5 are linked to the user-provided audio clips; slots 6–9 remain unassigned (null).
 */
export const QUICK_SOUNDS: QuickSoundDef[] = [
  {
    id: 'sound_1',
    slotNumber: 1,
    labelAr: 'صوت 1',
    labelEn: 'Sound 1',
    audioUrl: '/assets/aistudio/nsb-nt-wld-lqhb_31532a38.mp3',
  },
  {
    id: 'sound_2',
    slotNumber: 2,
    labelAr: 'صوت 2',
    labelEn: 'Sound 2',
    audioUrl: '/assets/aistudio/yhh_21d4852b.mp3',
  },
  {
    id: 'sound_3',
    slotNumber: 3,
    labelAr: 'صوت 3',
    labelEn: 'Sound 3',
    audioUrl: '/assets/aistudio/anime-ahh_059c7e7e.mp3',
  },
  {
    id: 'sound_4',
    slotNumber: 4,
    labelAr: 'صوت 4',
    labelEn: 'Sound 4',
    audioUrl: '/assets/aistudio/hoova_AHTSZJu_e54e643b.mp3',
  },
  {
    id: 'sound_5',
    slotNumber: 5,
    labelAr: 'صوت 5',
    labelEn: 'Sound 5',
    audioUrl: '/assets/aistudio/nuagghhhh-scream_H3TDo14_69a71d38.mp3',
  },
  { id: 'sound_6', slotNumber: 6, labelAr: 'صوت 6', labelEn: 'Sound 6', audioUrl: null },
  { id: 'sound_7', slotNumber: 7, labelAr: 'صوت 7', labelEn: 'Sound 7', audioUrl: null },
  { id: 'sound_8', slotNumber: 8, labelAr: 'صوت 8', labelEn: 'Sound 8', audioUrl: null },
  { id: 'sound_9', slotNumber: 9, labelAr: 'صوت 9', labelEn: 'Sound 9', audioUrl: null },
];

const SOUND_MAP = new Map<QuickSoundId, QuickSoundDef>(
  QUICK_SOUNDS.map((item) => [item.id, item])
);

export function isQuickSoundId(value: unknown): value is QuickSoundId {
  return typeof value === 'string' && SOUND_MAP.has(value as QuickSoundId);
}

export function getQuickSoundDef(id: QuickSoundId): QuickSoundDef {
  return SOUND_MAP.get(id) ?? QUICK_SOUNDS[0];
}

export function createQuickSoundEventId(playerId?: string | null): string {
  const prefix = (playerId || 'local').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'local';
  const rand = Math.random().toString(36).slice(2, 8);
  return `qs-${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function sanitizeQuickSoundEventId(raw: unknown, fallbackPrefix = 'qs'): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (cleaned.length >= 4) return cleaned;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${fallbackPrefix}-${Date.now().toString(36)}-${rand}`;
}

export function sanitizeQuickSoundCooldownSec(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_QUICK_SOUND_COOLDOWN_SEC;
  }
  return Math.max(1.5, Math.min(8, Math.round(value * 2) / 2));
}

/**
 * Lightweight audio playback manager strictly for Quick Sounds:
 * - On-demand HTMLAudioElement caching
 * - Duplicate eventId protection (sliding window of 120 IDs)
 * - Global enable/disable switch
 * - Per-player mute set
 * - Returns 'no_audio' cleanly whenever audioUrl is null (zero fake/random sounds)
 */
export class QuickSoundPlayer {
  private audioCache = new Map<QuickSoundId, HTMLAudioElement>();
  private seenOrder: string[] = [];
  private seenSet = new Set<string>();
  private mutedPlayerIds = new Set<string>();
  private enabled = true;
  private volume = 0.85;
  private readonly maxSeenIds = 120;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.audioCache.forEach((audio) => {
      audio.volume = this.volume;
    });
  }

  public setMutedPlayers(playerIds: Iterable<string>): void {
    this.mutedPlayerIds = new Set(playerIds);
  }

  public isPlayerMuted(playerId: string): boolean {
    return this.mutedPlayerIds.has(playerId);
  }

  public markEventSeen(eventId: string): boolean {
    if (!eventId) return true;
    if (this.seenSet.has(eventId)) return false;
    this.seenSet.add(eventId);
    this.seenOrder.push(eventId);
    if (this.seenOrder.length > this.maxSeenIds) {
      const oldest = this.seenOrder.shift();
      if (oldest) this.seenSet.delete(oldest);
    }
    return true;
  }

  public play(
    soundId: QuickSoundId,
    options?: { eventId?: string; playerId?: string }
  ): 'played' | 'deduped' | 'muted' | 'disabled' | 'no_audio' | 'unavailable' {
    if (options?.eventId && !this.markEventSeen(options.eventId)) {
      return 'deduped';
    }
    if (options?.playerId && this.isPlayerMuted(options.playerId)) {
      return 'muted';
    }
    if (!this.enabled) {
      return 'disabled';
    }

    const def = getQuickSoundDef(soundId);
    if (!def.audioUrl) {
      return 'no_audio';
    }

    if (typeof Audio === 'undefined') {
      return 'unavailable';
    }

    try {
      let audio = this.audioCache.get(soundId);
      if (!audio) {
        audio = new Audio(def.audioUrl);
        audio.preload = 'auto';
        this.audioCache.set(soundId, audio);
      }
      audio.volume = this.volume;
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore browser autoplay rejections safely
        });
      }
      return 'played';
    } catch {
      return 'unavailable';
    }
  }

  public stopAll(): void {
    this.audioCache.forEach((audio) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore
      }
    });
  }

  public clearSeen(): void {
    this.seenOrder = [];
    this.seenSet.clear();
  }
}
