import { Volume2, VolumeX, Smartphone, X, Music, Sparkles } from 'lucide-react';
import type { GameSettings, QualityPreset } from '../game/types.ts';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: Partial<GameSettings>) => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { id: QualityPreset; label: string }[] = [
  { id: 'low', label: 'منخفضة' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'high', label: 'عالية' },
];

export function SettingsModal({ settings, onUpdate, onClose }: SettingsModalProps) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/82 p-3">
      <div className="panel-arena w-full max-w-md rounded-3xl p-4 sm:p-5 text-right max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="font-display text-2xl font-extrabold text-white">الإعدادات</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              {settings.muted ? (
                <VolumeX className="w-5 h-5 text-[#fb7185]" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#10b981]" />
              )}
              <div>
                <div className="font-bold text-sm text-white">المؤثرات الصوتية</div>
                <div className="text-xs text-slate-400">أصوات القفز والخطوات والتصادم</div>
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
              {settings.muted ? 'مكتوم' : 'مفعّل'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-3">
              <Music className={`w-5 h-5 ${settings.musicMuted ? 'text-slate-500' : 'text-[#38bdf8]'}`} />
              <div>
                <div className="font-bold text-sm text-white">موسيقى المراحل</div>
                <div className="text-xs text-slate-400">لحن حماسي مختلف لكل ساحة</div>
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
              {settings.musicMuted ? 'متوقفة' : 'مفعّلة'}
            </button>
          </div>

          <div className="py-2 border-b border-slate-700/80">
            <div className="flex items-center gap-2.5 mb-2">
              <Sparkles className="w-5 h-5 text-[#f59e0b]" />
              <div>
                <div className="font-bold text-sm text-white">جودة الرسومات</div>
                <div className="text-xs text-slate-400">العالية تفعّل الإضاءة المتوهجة والظلال الحادة</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {QUALITY_OPTIONS.map((opt) => {
                const active = settings.qualityPreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({ qualityPreset: opt.id })}
                    className={`btn-arena py-1.5 px-2 rounded-xl font-bold text-xs border transition-colors ${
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
                <div className="font-bold text-sm text-white">أزرار اللمس وعصا التحكم</div>
                <div className="text-xs text-slate-400">مناسبة للهواتف أو للاختبار بالماوس</div>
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
              {settings.showTouchControls ? 'ظاهرة' : 'مخفية'}
            </button>
          </div>

          <div className="py-1.5">
            <div className="flex items-center justify-between text-sm font-bold text-white mb-2">
              <span>حساسية الكاميرا</span>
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
          className="btn-arena w-full mt-6 py-2.5 rounded-2xl bg-[#1e40af] text-white font-display font-bold text-base border border-blue-400/30"
        >
          حفظ وإغلاق
        </button>
      </div>
    </div>
  );
}
