import { Volume2, VolumeX, Smartphone, X, Music, Sparkles, Languages, Music2 } from 'lucide-react';
import { getUiText } from '../game/i18n.ts';
import {
  DEFAULT_QUICK_SOUND_COOLDOWN_SEC,
  QUICK_SOUND_COOLDOWN_OPTIONS_SEC,
} from '../game/quickSounds.ts';
import type { GameSettings, QualityPreset } from '../game/types.ts';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: Partial<GameSettings>) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdate, onClose }: SettingsModalProps) {
  const lang = settings.language ?? 'ar';
  const t = getUiText(lang);
  const qualityOptions: { id: QualityPreset; label: string }[] = [
    { id: 'low', label: t.qualityLow },
    { id: 'medium', label: t.qualityMedium },
    { id: 'high', label: t.qualityHigh },
  ];

  return (
    <div
      dir={lang === 'en' ? 'ltr' : 'rtl'}
      className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-2 sm:p-3"
    >
      <div className="panel-arena modal-card w-full max-w-md rounded-3xl p-3.5 sm:p-5 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 mb-2.5 shrink-0">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">{t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="menu-scroll flex-1 min-h-0 space-y-2.5 pe-1">
          {/* Language Switcher */}
          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              <Languages className="w-5 h-5 text-sky-300" />
              <div>
                <div className="font-bold text-sm text-white">{t.languageTitle}</div>
                <div className="text-xs text-slate-400">{t.languageDesc}</div>
              </div>
            </div>
            <div className="flex items-center gap-1 bg-[#071026] border border-slate-700 rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => onUpdate({ language: 'ar' })}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                  lang === 'ar' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ language: 'en' })}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                  lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-[#fb7185]" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#10b981]" />
              )}
              <div>
                <div className="font-bold text-sm text-white">{t.sfxTitle}</div>
                <div className="text-xs text-slate-400">{t.sfxDesc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ muted: !settings.muted })}
              className={`btn-arena px-4 py-1.5 rounded-xl font-bold text-xs border whitespace-nowrap ${
                settings.muted
                  ? 'bg-slate-800 text-slate-300 border-slate-600'
                  : 'bg-[#059669] text-white border-[#047857]'
              }`}
            >
              {settings.muted ? t.muted : t.enabled}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              <Music className={`w-5 h-5 ${settings.musicMuted ? 'text-slate-500' : 'text-[#38bdf8]'}`} />
              <div>
                <div className="font-bold text-sm text-white">{t.musicTitle}</div>
                <div className="text-xs text-slate-400">{t.musicDesc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ musicMuted: !settings.musicMuted })}
              className={`btn-arena px-4 py-1.5 rounded-xl font-bold text-xs border whitespace-nowrap ${
                settings.musicMuted
                  ? 'bg-slate-800 text-slate-300 border-slate-600'
                  : 'bg-[#0284c7] text-white border-[#0369a1]'
              }`}
            >
              {settings.musicMuted ? t.stopped : t.enabled}
            </button>
          </div>

          <div className="py-2 border-b border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Music2
                  className={`w-5 h-5 shrink-0 ${
                    settings.quickSoundsEnabled === false ? 'text-slate-500' : 'text-amber-300'
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white">{t.quickSoundsTitle}</div>
                  <div className="text-xs text-slate-400">{t.quickSoundsDesc}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdate({ quickSoundsEnabled: settings.quickSoundsEnabled === false })
                }
                className={`btn-arena px-4 py-1.5 rounded-xl font-bold text-xs border whitespace-nowrap shrink-0 ${
                  settings.quickSoundsEnabled === false
                    ? 'bg-slate-800 text-slate-300 border-slate-600'
                    : 'bg-[#d97706] text-white border-amber-300/70'
                }`}
              >
                {settings.quickSoundsEnabled === false ? t.muted : t.enabled}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 ps-8">
              <span className="text-[11px] font-bold text-slate-300">
                {t.quickSoundCooldownLabel}
              </span>
              <div className="flex items-center gap-1">
                {QUICK_SOUND_COOLDOWN_OPTIONS_SEC.map((sec) => {
                  const active =
                    (settings.quickSoundCooldownSec ?? DEFAULT_QUICK_SOUND_COOLDOWN_SEC) === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdate({ quickSoundCooldownSec: sec })}
                      className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold border tabular-nums ${
                        active
                          ? 'bg-amber-500 text-[#0b1633] border-amber-200'
                          : 'bg-slate-800/90 text-slate-300 border-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-2.5 mb-2">
              <Sparkles className="w-5 h-5 text-[#f59e0b]" />
              <div>
                <div className="font-bold text-sm text-white">{t.qualityTitle}</div>
                <div className="text-xs text-slate-400">{t.qualityDesc}</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {qualityOptions.map((opt) => {
                const active = settings.qualityPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ qualityPreset: opt.id })}
                    className={`btn-arena py-2 px-2 rounded-xl font-bold text-xs border transition-colors ${
                      active
                        ? 'bg-[#d97706] text-white border-amber-300'
                        : 'bg-slate-800/90 text-slate-300 border-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-[#f59e0b]" />
              <div>
                <div className="font-bold text-sm text-white">{t.touchTitle}</div>
                <div className="text-xs text-slate-400">{t.touchDesc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ showTouchControls: !settings.showTouchControls })}
              className={`btn-arena px-4 py-1.5 rounded-xl font-bold text-xs border whitespace-nowrap ${
                settings.showTouchControls
                  ? 'bg-[#ea580c] text-white border-[#c2410c]'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}
            >
              {settings.showTouchControls ? t.shown : t.hidden}
            </button>
          </div>

          <div className="py-1.5">
            <div className="flex items-center justify-between text-sm font-bold text-white mb-2">
              <span>{t.cameraSensTitle}</span>
              <span className="tabular-nums text-[#f59e0b]">
                {settings.cameraSensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.8"
              step="0.1"
              value={settings.cameraSensitivity}
              onChange={(e) => onUpdate({ cameraSensitivity: Number(e.target.value) })}
              className="w-full accent-[#ea580c] cursor-pointer"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-arena w-full shrink-0 mt-3 py-2.5 rounded-2xl bg-[#1e40af] text-white font-display font-bold text-base border border-blue-400/30"
        >
          {t.saveAndClose}
        </button>
      </div>
    </div>
  );
}
