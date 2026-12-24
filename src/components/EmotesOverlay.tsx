import { useEffect, useState } from 'react';
import { Smile, X } from 'lucide-react';
import {
  EMOTES,
  EMOTE_COOLDOWN_MS,
  getEmoteDef,
  type EmoteEventPayload,
  type EmoteId,
} from '../game/emotes.ts';
import type { AppLanguage } from '../game/types.ts';

interface EmotesOverlayProps {
  language: AppLanguage;
  open: boolean;
  onToggleOpen: () => void;
  cooldownUntilMs: number;
  activeToast: EmoteEventPayload | null;
  onSendEmote: (emoteId: EmoteId) => void;
}

/**
 * Independent EMOTES (التعابير) overlay — strictly visual character animations & FX.
 * Completely separate from Quick Sounds (الأصوات). ZERO audio playback.
 */
export function EmotesOverlay({
  language,
  open,
  onToggleOpen,
  cooldownUntilMs,
  activeToast,
  onSendEmote,
}: EmotesOverlayProps) {
  const isEn = language === 'en';
  const [nowMs, setNowMs] = useState(() => Date.now());

  const remainingMs = Math.max(0, cooldownUntilMs - nowMs);
  const coolingDown = remainingMs > 0;
  const remainingSec = (remainingMs / 1000).toFixed(1);

  useEffect(() => {
    if (cooldownUntilMs <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const n = Date.now();
      setNowMs(n);
      if (n >= cooldownUntilMs) window.clearInterval(id);
    }, 100);
    return () => window.clearInterval(id);
  }, [cooldownUntilMs]);

  const toastDef = activeToast ? getEmoteDef(activeToast.emoteId) : null;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={`pointer-events-none absolute inset-0 ${open ? 'z-40' : 'z-30'}`}
    >
      {/* Floating Emote Notification (visual only, top center-left/right) */}
      {activeToast && toastDef && (
        <div
          key={activeToast.eventId}
          className="absolute top-[max(3.3rem,calc(env(safe-area-inset-top)+2.95rem))] left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-2xl bg-[#0b1633]/92 border-2 shadow-lg animate-reaction-pop max-w-[78%]"
          style={{ borderColor: toastDef.color }}
        >
          <span className="text-lg leading-none shrink-0" aria-hidden="true">
            {toastDef.emoji}
          </span>
          <div className="min-w-0 leading-tight">
            <span className="text-[10.5px] font-extrabold text-sky-300 truncate max-w-[110px] inline-block align-middle">
              {activeToast.playerName}
            </span>
            <span className="mx-1 text-slate-500 text-[10px]">·</span>
            <span className="text-[10px] font-bold text-white whitespace-nowrap align-middle">
              {isEn ? toastDef.labelEn : toastDef.labelAr}
            </span>
          </div>
        </div>
      )}

      {/* Independent EMOTES Toggle Button (upper corner away from TouchControls) */}
      <div
        className={`absolute top-[max(3.3rem,calc(env(safe-area-inset-top)+2.9rem))] ${
          isEn
            ? 'right-[max(0.55rem,env(safe-area-inset-right))]'
            : 'left-[max(0.55rem,env(safe-area-inset-left))]'
        } flex flex-col items-end gap-1.5`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleOpen();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-label={isEn ? 'Emotes' : 'التعابير'}
          aria-expanded={open}
          className={`pointer-events-auto btn-arena relative flex items-center gap-1 h-9 px-2.5 rounded-2xl border-2 shadow-lg whitespace-nowrap ${
            open
              ? 'bg-sky-600 border-sky-200 text-white'
              : 'bg-[#0b1633]/90 border-sky-400/75 text-sky-200'
          }`}
        >
          {open ? <X className="w-4 h-4 shrink-0" /> : <Smile className="w-4 h-4 shrink-0" />}
          <span className="text-[10.5px] font-extrabold">{isEn ? 'Emotes' : 'التعابير'}</span>
          {coolingDown && !open && (
            <span className="text-[9px] font-extrabold text-amber-300 tabular-nums ms-0.5">
              {remainingSec}s
            </span>
          )}
        </button>

        {/* Compact 3x3 Visual Emotes Drawer */}
        {open && (
          <div
            className="pointer-events-auto animate-menu-rise w-[206px] sm:w-[224px] rounded-2xl bg-[#0b1633]/96 border-2 border-sky-400/65 shadow-2xl p-2 flex flex-col gap-1.5 max-h-[calc(100dvh-135px)] overflow-hidden"
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-1 border-b border-slate-700/80 pb-1 shrink-0">
              <span className="text-[10.5px] font-extrabold text-sky-300">
                {isEn ? 'Emotes (Visual)' : 'التعابير (حركات مرئية)'}
              </span>
              {coolingDown && (
                <span className="text-[9.5px] font-extrabold text-amber-300 tabular-nums">
                  {remainingSec}s
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 menu-scroll">
              {EMOTES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={coolingDown}
                  onClick={() => {
                    onSendEmote(item.id);
                    onToggleOpen();
                  }}
                  className={`btn-arena flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border transition-all ${
                    coolingDown
                      ? 'bg-slate-900/80 border-slate-700/60 opacity-55 cursor-not-allowed'
                      : 'bg-[#122652] hover:bg-[#1b3a7c] border-sky-500/35 hover:border-sky-300'
                  }`}
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="text-[9.5px] font-bold text-slate-100 leading-tight truncate max-w-full">
                    {isEn ? item.labelEn : item.labelAr}
                  </span>
                </button>
              ))}
            </div>

            <div className="text-[8.5px] text-slate-400 text-center leading-tight pt-0.5 border-t border-slate-800 shrink-0">
              {isEn
                ? `Character animation only · ${(EMOTE_COOLDOWN_MS / 1000).toFixed(1)}s cooldown`
                : `حركات وتأثيرات فقط بدون صوت · انتظار ${(EMOTE_COOLDOWN_MS / 1000).toFixed(1)}ث`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
