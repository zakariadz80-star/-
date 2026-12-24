import { useState } from 'react';
import {
  X,
  UserPlus,
  Trash2,
  Check,
  Coins,
  Trophy,
  Star,
  Flag,
  Pencil,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { STAGES, DIFFICULTIES } from '../game/stages.ts';
import { SHOP_ITEMS, getLevelInfo, type PlayerProfile } from '../game/profile.ts';
import { CharacterPreview3D } from './CharacterPreview3D.tsx';

interface ProfileModalProps {
  profiles: PlayerProfile[];
  activeProfile: PlayerProfile;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onRenameProfile: (profileId: string, newName: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onOpenShop: () => void;
  onClose: () => void;
}

function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms) / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((totalSec % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}

export function ProfileModal({
  profiles,
  activeProfile,
  onSwitchProfile,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  onOpenShop,
  onClose,
}: ProfileModalProps) {
  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [draftRename, setDraftRename] = useState(activeProfile.name);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewEmote, setPreviewEmote] = useState(false);

  const lvl = getLevelInfo(activeProfile.xp);
  const paidOwned = SHOP_ITEMS.filter(
    (i) => i.price > 0 && activeProfile.ownedItems.includes(i.key)
  ).length;
  const paidTotal = SHOP_ITEMS.filter((i) => i.price > 0).length;

  const handleCreate = () => {
    const clean = newName.trim().slice(0, 18);
    if (!clean) return;
    onCreateProfile(clean);
    setNewName('');
  };

  const handleSaveRename = () => {
    const clean = draftRename.trim().slice(0, 18);
    if (clean) {
      onRenameProfile(activeProfile.id, clean);
    }
    setEditingName(false);
  };

  const getStageBest = (stageId: string): { label: string; ms: number } | null => {
    let best: { label: string; ms: number } | null = null;
    for (const d of DIFFICULTIES) {
      const ms = activeProfile.bestTimes[`${stageId}_${d.id}`];
      if (ms !== undefined && (!best || ms < best.ms)) {
        best = { label: d.nameAr, ms };
      }
    }
    return best;
  };

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/84 p-2 sm:p-3">
      <div className="panel-arena modal-card w-full max-w-5xl rounded-3xl p-3 sm:p-5 text-right flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              الملف الشخصي والملفات المحفوظة
            </h2>
            <span className="px-2.5 py-1 rounded-xl bg-[#0b1633] border border-amber-400/50 text-amber-300 text-xs font-extrabold tabular-nums">
              مستوى {lvl.level}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="btn-arena flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#d97706] text-white font-bold text-xs border border-amber-300/50 whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>المتجر</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="btn-arena flex items-center justify-center w-9 h-9 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 flex-1 min-h-0 overflow-hidden">
          {/* Left: 3D Hero Preview & Level Bar */}
          <div className="flex flex-col gap-2.5 min-h-[240px]">
            <div className="flex-1 min-h-[190px]">
              <CharacterPreview3D
                appearance={activeProfile.appearance}
                animState={previewEmote ? 'victory' : 'idle'}
                onTriggerEmote={() => setPreviewEmote((p) => !p)}
              />
            </div>

            <div className="rounded-2xl bg-[#0b1633] border border-slate-700 p-3 space-y-2">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={18}
                    value={draftRename}
                    onChange={(e) => setDraftRename(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveRename()}
                    className="flex-1 min-w-0 rounded-lg bg-[#14224a] border border-amber-400/60 px-2.5 py-1 text-xs font-bold text-white focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handleSaveRename}
                    aria-label="حفظ الاسم"
                    className="btn-arena w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-extrabold text-white truncate">
                    {activeProfile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftRename(activeProfile.name);
                      setEditingName(true);
                    }}
                    aria-label="تعديل الاسم"
                    className="btn-arena w-7 h-7 rounded-lg bg-slate-800 text-slate-300 border border-slate-600 flex items-center justify-center shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                  <span className="text-sky-300">المستوى {lvl.level}</span>
                  <span className="text-slate-300 tabular-nums">
                    {lvl.currentXp}/{lvl.nextLevelXp} XP
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#060b1d] border border-slate-600 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#38bdf8] to-[#2563eb]"
                    style={{ width: `${Math.max(4, lvl.progressPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Stats + Best Times + Independent Profiles Switcher */}
          <div className="flex flex-col min-h-0 menu-scroll gap-3 pl-1">
            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="rounded-2xl bg-[#0b1633] border border-amber-400/40 p-2.5 text-center">
                <Coins className="w-4 h-4 text-amber-300 mx-auto mb-0.5" />
                <div className="font-display text-lg font-extrabold text-amber-300 tabular-nums">
                  {activeProfile.coins}
                </div>
                <div className="text-[10px] font-bold text-slate-300">العملات</div>
              </div>
              <div className="rounded-2xl bg-[#0b1633] border border-emerald-400/40 p-2.5 text-center">
                <Trophy className="w-4 h-4 text-emerald-300 mx-auto mb-0.5" />
                <div className="font-display text-lg font-extrabold text-white tabular-nums">
                  {activeProfile.wins}
                </div>
                <div className="text-[10px] font-bold text-slate-300">الانتصارات</div>
              </div>
              <div className="rounded-2xl bg-[#0b1633] border border-sky-400/40 p-2.5 text-center">
                <Flag className="w-4 h-4 text-sky-300 mx-auto mb-0.5" />
                <div className="font-display text-lg font-extrabold text-white tabular-nums">
                  {activeProfile.races}
                </div>
                <div className="text-[10px] font-bold text-slate-300">السباقات</div>
              </div>
              <div className="rounded-2xl bg-[#0b1633] border border-yellow-400/40 p-2.5 text-center">
                <Star className="w-4 h-4 text-yellow-300 fill-current mx-auto mb-0.5" />
                <div className="font-display text-lg font-extrabold text-white tabular-nums">
                  {activeProfile.starsCollected}
                </div>
                <div className="text-[10px] font-bold text-slate-300">النجوم</div>
              </div>
              <div className="rounded-2xl bg-[#0b1633] border border-purple-400/40 p-2.5 text-center col-span-2 sm:col-span-1">
                <Sparkles className="w-4 h-4 text-purple-300 mx-auto mb-0.5" />
                <div className="font-display text-lg font-extrabold text-white tabular-nums">
                  {paidOwned}/{paidTotal}
                </div>
                <div className="text-[10px] font-bold text-slate-300">مشتريات المتجر</div>
              </div>
            </div>

            {/* Independent Profiles Switcher */}
            <div className="rounded-2xl bg-[#0b1633] border border-slate-700 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-display text-sm font-extrabold text-white">
                  ملفات اللاعبين المستقلة ({profiles.length})
                </h3>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={18}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    placeholder="اسم لاعب جديد..."
                    className="w-36 sm:w-44 rounded-xl bg-[#14224a] border border-slate-600 px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={handleCreate}
                    disabled={!newName.trim()}
                    className="btn-arena flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#059669] disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-extrabold border border-emerald-300/40 whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>إضافة ملف</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {profiles.map((p) => {
                  const isActive = p.id === activeProfile.id;
                  const pLvl = getLevelInfo(p.xp);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        isActive
                          ? 'bg-[#1e3a8a] border-[#ffd166]'
                          : 'bg-[#14224a] border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setEditingName(false);
                          onSwitchProfile(p.id);
                        }}
                        className="flex-1 min-w-0 text-right"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-xs text-white truncate">{p.name}</span>
                          {isActive && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[10px] text-slate-300 font-bold tabular-nums mt-0.5">
                          مستوى {pLvl.level} · {p.coins} عملة · {p.wins} فوز
                        </div>
                      </button>

                      {profiles.length > 1 && (
                        confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProfile(p.id);
                                setConfirmDeleteId(null);
                              }}
                              className="btn-arena px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="btn-arena px-2 py-1 rounded-lg bg-slate-700 text-slate-200 text-[10px] font-bold"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(p.id)}
                            aria-label={`حذف ${p.name}`}
                            className="btn-arena w-8 h-8 rounded-lg bg-slate-800/90 hover:bg-rose-900/70 text-slate-300 hover:text-rose-200 border border-slate-600 flex items-center justify-center shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Best Times across all 10 stages */}
            <div className="rounded-2xl bg-[#0b1633] border border-slate-700 p-3">
              <h3 className="font-display text-sm font-extrabold text-white mb-2">
                أفضل الأوقات حسب المرحلة
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {STAGES.map((stage) => {
                  const best = getStageBest(stage.id);
                  return (
                    <div
                      key={stage.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#14224a]/80 border border-slate-700/80 text-xs"
                    >
                      <span className="font-bold text-slate-100 truncate">
                        {stage.order}. {stage.nameAr}
                      </span>
                      {best ? (
                        <span className="text-emerald-300 font-extrabold tabular-nums shrink-0">
                          {formatTime(best.ms)} ({best.label})
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px] shrink-0">لم يُسجّل بعد</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
