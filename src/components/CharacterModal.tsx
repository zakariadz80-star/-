import { useState } from 'react';
import { X, Check } from 'lucide-react';
import {
  CHARACTER_ACCESSORIES,
  CHARACTER_COLORS,
  CHARACTER_OUTFITS,
  type CharacterAppearance,
} from '../game/types.ts';
import { CharacterPreview3D } from './CharacterPreview3D.tsx';

interface CharacterModalProps {
  currentAppearance: CharacterAppearance;
  currentName: string;
  onSave: (appearance: CharacterAppearance, name: string) => void;
  onClose: () => void;
}

export function CharacterModal({
  currentAppearance,
  currentName,
  onSave,
  onClose,
}: CharacterModalProps) {
  const [appearance, setAppearance] = useState<CharacterAppearance>(currentAppearance);
  const [name, setName] = useState(currentName);
  const [tab, setTab] = useState<'color' | 'outfit' | 'accessory'>('color');

  const handleConfirm = () => {
    onSave(appearance, name.trim() || 'بطل');
    onClose();
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/84 p-3">
      <div className="panel-arena w-full max-w-2xl rounded-3xl p-4 text-right max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">تخصيص البطل</h2>
            <p className="text-[11px] text-slate-300">
              اختر اللون والملابس والإكسسوارات وشاهد شخصيتك مباشرة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-9 h-9 rounded-full bg-slate-800 text-slate-200 border border-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-[200px_1fr] sm:grid-cols-[240px_1fr] gap-4 items-stretch">
          {/* Live 3D Hero Preview */}
          <div className="flex flex-col gap-2.5">
            <CharacterPreview3D appearance={appearance} />
            <label className="block">
              <span className="block text-xs font-bold text-slate-300 mb-1">اسم اللاعب</span>
              <input
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أدخل اسمك"
                className="w-full rounded-xl border border-slate-600 bg-[#0b1633] px-3.5 py-2 text-sm font-bold text-white focus:border-[#f59e0b] focus:outline-none"
              />
            </label>
          </div>

          {/* Customization Controls */}
          <div className="flex flex-col justify-between gap-3.5">
            <div>
              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0b1633] border border-slate-700 mb-4">
                {[
                  { id: 'color', label: 'الألوان' },
                  { id: 'outfit', label: 'الملابس' },
                  { id: 'accessory', label: 'الإكسسوارات' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as 'color' | 'outfit' | 'accessory')}
                    className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                      tab === t.id
                        ? 'bg-[#ea580c] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {tab === 'color' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CHARACTER_COLORS.map((preset) => {
                    const active = appearance.colorId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, colorId: preset.id }))}
                        className={`btn-arena relative flex flex-col items-center gap-2 p-3 rounded-2xl border-2 ${
                          active
                            ? 'bg-[#1e2d5c] border-[#f59e0b]'
                            : 'bg-[#0e1a3a] border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center -space-x-2 space-x-reverse">
                          <span
                            className="w-8 h-8 rounded-full border-2 border-slate-950"
                            style={{ backgroundColor: preset.primaryColor }}
                          />
                          <span
                            className="w-6 h-6 rounded-full border-2 border-slate-950"
                            style={{ backgroundColor: preset.secondaryColor }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-100">{preset.nameAr}</span>
                        {active && (
                          <span className="absolute top-2 left-2 w-5 h-5 rounded-full bg-[#10b981] text-[#052e16] flex items-center justify-center">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'outfit' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {CHARACTER_OUTFITS.map((outfit) => {
                    const active = appearance.outfit === outfit.id;
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, outfit: outfit.id }))}
                        className={`btn-arena flex items-center justify-between px-4 py-3 rounded-2xl border-2 text-sm font-bold ${
                          active
                            ? 'bg-[#1e2d5c] border-[#f59e0b] text-white'
                            : 'bg-[#0e1a3a] border-slate-700 text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        <span>{outfit.nameAr}</span>
                        {active && <Check className="w-4 h-4 text-[#10b981]" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'accessory' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {CHARACTER_ACCESSORIES.map((acc) => {
                    const active = appearance.accessory === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAppearance((a) => ({ ...a, accessory: acc.id }))}
                        className={`btn-arena flex items-center justify-between px-4 py-3 rounded-2xl border-2 text-sm font-bold ${
                          active
                            ? 'bg-[#1e2d5c] border-[#f59e0b] text-white'
                            : 'bg-[#0e1a3a] border-slate-700 text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        <span>{acc.nameAr}</span>
                        {active && <Check className="w-4 h-4 text-[#10b981]" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-700/70">
              <button
                type="button"
                onClick={onClose}
                className="btn-arena px-5 py-2.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm border border-slate-600 whitespace-nowrap"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="btn-arena px-7 py-2.5 rounded-xl bg-[#059669] text-white font-display font-extrabold text-base border-2 border-[#022c22] shadow-[0_4px_0_#022c22] whitespace-nowrap"
              >
                حفظ الشخصية
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
