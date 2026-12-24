import { useEffect, useState } from 'react';
import { Volume2, VolumeX, X, Users } from 'lucide-react';
import {
  QUICK_SOUNDS,
  getQuickSoundDef,
  type QuickSoundEventPayload,
  type QuickSoundId,
} from '../game/quickSounds.ts';
import type { AppLanguage, PlayerNetState } from '../game/types.ts';

interface QuickSoundsOverlayProps {
  language: AppLanguage;
  open: boolean;
  onToggleOpen: () => void;
  enabled: boolean;
  cooldownSec: number;
  isMultiplayer: boolean;
  selfPlayerId: string | null;
  players: PlayerNetState[];
  mutedPlayerIds: string[];
  cooldownUntilMs: number;
  activeToast: QuickSoundEventPayload | null;
  onSendSound: (soundId: QuickSoundId) => void;
  onToggleGlobalMute: () => void;
  onToggleMutePlayer: (playerId: string) => void;
}

/**
 * Independent QUICK SOUNDS (الأصوات) overlay — strictly 9 audio slots (صوت 1..صوت 9)
 * with speaker icons only. Completely separate from visual Emotes (التعابير).
 * All audioUrl slots remain null and unassigned buttons do not play anything.
 */
export function QuickSoundsOverlay({
  language,
  open,
  onToggleOpen,
  enabled,
  cooldownSec,
  isMultiplayer,
  selfPlayerId,
  players,
  mutedPlayerIds,
  cooldownUntilMs,
  activeToast,
  onSendSound,
  onToggleGlobalMute,
  onToggleMutePlayer,
}: QuickSoundsOverlayProps) {
  const isEn = language === 'en';
  const [tab, setTab] = useState<'sounds' | 'mute'>('sounds');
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

  const otherPlayers = players.filter((p) => p.id !== selfPlayerId);
  const mutedSet = new Set(mutedPlayerIds);
  const toastDef = activeToast ? getQuickSoundDef(activeToast.soundId) : null;
  const isToastMuted = activeToast ? mutedSet.has(activeToast.playerId) : false;
  const linkedCount = QUICK_SOUNDS.filter((s) => s.audioUrl !== null).length;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={`pointer-events-none absolute inset-0 ${open ? 'z-40' : 'z-30'}`}
    >
      {/* Floating Sound Notification (speaker icon only, no emojis) */}
      {activeToast && toastDef && toastDef.audioUrl && enabled && !isToastMuted && (
        <div
          key={activeToast.eventId}
          className="absolute top-[max(5.55rem,calc(env(safe-area-inset-top)+5.15rem))] left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-2xl bg-[#1a1333]/94 border-2 border-amber-400 shadow-lg animate-reaction-pop max-w-[82%]"
        >
          <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <div className="min-w-0 leading-tight flex items-center gap-1">
            <span className="text-[10.5px] font-extrabold text-amber-300 truncate max-w-[100px]">
              {activeToast.playerName}
            </span>
            <span className="text-slate-500 text-[10px]">·</span>
            <span className="text-[10px] font-bold text-white whitespace-nowrap">
              {isEn ? toastDef.labelEn : toastDef.labelAr}
            </span>
          </div>
          {isMultiplayer && activeToast.playerId !== selfPlayerId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMutePlayer(activeToast.playerId);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              aria-label={isEn ? 'Mute this player sounds' : 'كتم أصوات هذا اللاعب'}
              className="pointer-events-auto ms-0.5 flex items-center justify-center w-5 h-5 rounded-md bg-slate-800/90 hover:bg-rose-700/80 text-slate-200 border border-white/15 shrink-0"
            >
              <VolumeX className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Independent QUICK SOUNDS Toggle Button (stacked cleanly under Emotes button) */}
      <div
        className={`absolute top-[max(5.9rem,calc(env(safe-area-inset-top)+5.5rem))] ${
          isEn
            ? 'right-[max(0.55rem,env(safe-area-inset-right))]'
            : 'left-[max(0.55rem,env(safe-area-inset-left))]'
        } flex flex-col items-end gap-1.5`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!open) setTab('sounds');
            onToggleOpen();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          aria-label={isEn ? 'Quick Sounds' : 'الأصوات'}
          aria-expanded={open}
          className={`pointer-events-auto btn-arena relative flex items-center gap-1 h-9 px-2.5 rounded-2xl border-2 shadow-lg whitespace-nowrap ${
            open
              ? 'bg-amber-500 border-amber-200 text-[#0b1633]'
              : enabled
              ? 'bg-[#1a1333]/92 border-amber-400/75 text-amber-200'
              : 'bg-slate-900/88 border-slate-600 text-slate-400'
          }`}
        >
          {open ? (
            <X className="w-4 h-4 shrink-0" />
          ) : enabled ? (
            <Volume2 className="w-4 h-4 shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 shrink-0 text-rose-400" />
          )}
          <span className="text-[10.5px] font-extrabold">{isEn ? 'Sounds' : 'الأصوات'}</span>
          {enabled && coolingDown && !open && (
            <span className="text-[9px] font-extrabold text-amber-300 tabular-nums ms-0.5">
              {remainingSec}s
            </span>
          )}
        </button>

        {/* Compact 3x3 Sound Slots Drawer (صوت 1 .. صوت 9 with speaker icons only) */}
        {open && (
          <div
            className="pointer-events-auto animate-menu-rise w-[212px] sm:w-[230px] rounded-2xl bg-[#140f29]/96 border-2 border-amber-400/65 shadow-2xl p-2 flex flex-col gap-1.5 max-h-[calc(100dvh-150px)] overflow-hidden"
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {/* Header Tabs + Quick Global Mute */}
            <div className="flex items-center gap-1 border-b border-slate-700/80 pb-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTab('sounds')}
                className={`flex-1 flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap ${
                  tab === 'sounds'
                    ? 'bg-amber-500 text-[#0b1633]'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Volume2 className="w-3 h-3" />
                <span>{isEn ? 'Sounds' : 'الأصوات'}</span>
              </button>
              {isMultiplayer && (
                <button
                  type="button"
                  onClick={() => setTab('mute')}
                  className={`flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[10px] font-extrabold whitespace-nowrap ${
                    tab === 'mute'
                      ? 'bg-sky-500 text-[#060d20]'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>{isEn ? 'Players' : 'كتم'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleGlobalMute}
                aria-label={isEn ? 'Toggle sounds mute' : 'كتم أو تشغيل الأصوات'}
                title={isEn ? 'Toggle sounds mute' : 'كتم/تشغيل الأصوات'}
                className={`flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 ${
                  enabled
                    ? 'bg-emerald-900/60 border-emerald-400/50 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-400/50 text-rose-300'
                }`}
              >
                {enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            </div>

            {!enabled && (
              <div className="rounded-lg bg-rose-950/70 border border-rose-400/40 px-2 py-1 text-[9.5px] font-bold text-rose-200 text-center">
                {isEn ? 'Quick sounds muted' : 'الأصوات مكتومة'}
              </div>
            )}

            {tab === 'sounds' ? (
              <div className="grid grid-cols-3 gap-1.5 menu-scroll">
                {QUICK_SOUNDS.map((item) => {
                  const hasFile = item.audioUrl !== null;
                  const disabled = !hasFile || coolingDown || !enabled;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={disabled}
                      aria-disabled={disabled}
                      onClick={() => {
                        if (!hasFile) return;
                        onSendSound(item.id);
                        onToggleOpen();
                      }}
                      title={
                        hasFile
                          ? isEn
                            ? item.labelEn
                            : item.labelAr
                          : isEn
                          ? `${item.labelEn} — unassigned`
                          : `${item.labelAr} — غير مخصص`
                      }
                      className={`btn-arena relative flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl border transition-all ${
                        hasFile && !coolingDown && enabled
                          ? 'bg-[#251a4a] hover:bg-[#342466] border-amber-400/55 hover:border-amber-300 text-amber-200'
                          : 'bg-slate-900/80 border-slate-700/60 text-slate-400 opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <Volume2
                        className={`w-4 h-4 shrink-0 ${
                          hasFile && enabled ? 'text-amber-300' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-extrabold leading-tight truncate max-w-full">
                        {isEn ? item.labelEn : item.labelAr}
                      </span>
                      {!hasFile && (
                        <span className="text-[8px] font-semibold text-slate-500 leading-none">
                          {isEn ? 'Empty' : 'غير مخصص'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="menu-scroll space-y-1 max-h-40">
                {otherPlayers.length === 0 ? (
                  <p className="text-[10px] font-bold text-slate-400 text-center py-3">
                    {isEn ? 'No other players in room' : 'لا يوجد لاعبون آخرون حالياً'}
                  </p>
                ) : (
                  otherPlayers.map((p) => {
                    const isMuted = mutedSet.has(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onToggleMutePlayer(p.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[11px] font-bold ${
                          isMuted
                            ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                            : 'bg-[#251a4a] border-slate-700 text-white'
                        }`}
                      >
                        <span className="truncate">{p.name}</span>
                        {isMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            <div className="text-[8.5px] text-slate-300/85 text-center leading-tight pt-0.5 border-t border-slate-800 shrink-0">
              {tab === 'sounds'
                ? linkedCount === 0
                  ? isEn
                    ? '9 sound slots ready · no audio assigned yet'
                    : '9 خانات جاهزة لاستقبال الملفات الصوتية'
                  : isEn
                  ? `${linkedCount}/${QUICK_SOUNDS.length} assigned · ${cooldownSec}s cooldown`
                  : `${linkedCount}/${QUICK_SOUNDS.length} مخصص · انتظار ${cooldownSec}ث`
                : isEn
                ? 'Tap a player to mute/unmute their sounds'
                : 'اضغط على اللاعب لكتم أو تشغيل أصواته'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
