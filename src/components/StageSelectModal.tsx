import { useState } from 'react';
import {
  X,
  Check,
  Clock,
  Heart,
  Trophy,
  Users,
  Gamepad2,
} from 'lucide-react';
import {
  CHALLENGE_MODES,
  DIFFICULTIES,
  STAGES,
  STAGE_CATEGORIES,
  getStageDef,
  getTimeLimitSec,
  sanitizeTargetPlayerCount,
  type ChallengeMode,
  type DifficultyId,
  type StageCategory,
  type StageId,
} from '../game/stages.ts';
import { getStageArt } from '../game/stageArt.ts';

interface StageSelectModalProps {
  selectedStageId: StageId;
  selectedDifficulty: DifficultyId;
  selectedMode: ChallengeMode;
  selectedTargetPlayers: number;
  bestTimes: Record<string, number>;
  confirmLabel?: string;
  onSelect: (
    stageId: StageId,
    difficulty: DifficultyId,
    mode: ChallengeMode,
    targetPlayerCount: number
  ) => void;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<StageCategory, string> = {
  race: 'سباق',
  survival: 'بقاء',
  puzzle: 'ألغاز',
  team: 'جماعية',
  party: 'نمط جديد',
  squid: 'تحدي البقاء',
  balloon: 'لا تفجّر البالون',
};

function formatShort(ms: number): string {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  const rem = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function StageSelectModal({
  selectedStageId,
  selectedDifficulty,
  selectedMode,
  selectedTargetPlayers,
  bestTimes,
  confirmLabel = 'اختيار المرحلة',
  onSelect,
  onClose,
}: StageSelectModalProps) {
  const [stageId, setStageId] = useState<StageId>(selectedStageId);
  const [category, setCategory] = useState<'all' | StageCategory>('all');
  const [difficulty, setDifficulty] = useState<DifficultyId>(selectedDifficulty);
  const [mode, setMode] = useState<ChallengeMode>(selectedMode);
  const [targetPlayers, setTargetPlayers] = useState<number>(() =>
    sanitizeTargetPlayerCount(selectedStageId, selectedTargetPlayers)
  );

  const activeStageDef = getStageDef(stageId);
  const timeLimit = getTimeLimitSec(stageId, difficulty);
  const activeBest = bestTimes[`${stageId}_${difficulty}`];

  const filteredStages =
    category === 'all' ? STAGES : STAGES.filter((s) => s.category === category);

  const handlePickStage = (nextId: StageId) => {
    setStageId(nextId);
    setTargetPlayers((prev) => sanitizeTargetPlayerCount(nextId, prev));
  };

  const handlePickCategory = (nextCat: 'all' | StageCategory) => {
    setCategory(nextCat);
    const list = nextCat === 'all' ? STAGES : STAGES.filter((s) => s.category === nextCat);
    if (list.length > 0 && !list.some((s) => s.id === stageId)) {
      handlePickStage(list[0].id);
    }
  };

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/90 p-2 sm:p-3">
      <div className="panel-arena modal-card w-full max-w-6xl rounded-3xl p-2.5 sm:p-4 text-right h-[95%] flex flex-col overflow-hidden">
        {/* Header + Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-700/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                المراحل والتحديات
              </h2>
              <p className="text-[11px] text-slate-300">
                {STAGES.length} مرحلة مميزة بصور كرتونية حية — اختر المرحلة ونوع التحدي
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {STAGE_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handlePickCategory(cat.id)}
                  className={`btn-arena px-3 py-1 rounded-xl text-xs font-extrabold border whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#f59e0b] text-[#0b1633] border-[#fef08a]'
                      : 'bg-[#0e1a3a] text-slate-200 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {cat.nameAr}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="btn-arena flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-slate-200 border border-slate-600 shrink-0 mr-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Landscape Split: Thumbnail Grid + Large Live Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden">
          {/* Right (RTL): Scrollable Stage Thumbnails */}
          <div className="md:col-span-7 menu-scroll min-h-0 pl-1 pr-0.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-2">
              {filteredStages.map((stage) => {
                const active = stageId === stage.id;
                const best = bestTimes[`${stage.id}_${difficulty}`];
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => handlePickStage(stage.id)}
                    className={`btn-arena relative text-right rounded-2xl overflow-hidden border-2 transition-all bg-[#0e1a3a] ${
                      active
                        ? 'border-[#f59e0b] ring-2 ring-amber-400/35'
                        : 'border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#0b1633]">
                      <img
                        src={getStageArt(stage.id)}
                        alt={stage.nameAr}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060d20]/95 via-[#060d20]/25 to-transparent" />
                      <div className="absolute top-1.5 right-1.5 text-[10px] font-extrabold text-white/95 bg-[#060d20]/80 px-1.5 py-0.5 rounded-md">
                        {stage.order} · {CATEGORY_LABELS[stage.category]}
                      </div>
                      {active && (
                        <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-[#10b981] text-[#052e16] flex items-center justify-center shadow">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                      <div className="absolute bottom-1.5 right-2 left-2 flex items-end justify-between gap-1">
                        <div className="font-display font-extrabold text-xs sm:text-sm text-white truncate drop-shadow">
                          {stage.nameAr}
                        </div>
                        {best ? (
                          <span className="text-[9.5px] font-bold text-[#fbbf24] tabular-nums shrink-0">
                            {formatShort(best)}
                          </span>
                        ) : stage.teamMode ? (
                          <span className="text-[9.5px] font-bold text-sky-300 shrink-0">
                            {stage.minPlayers && stage.maxPlayers && stage.minPlayers !== stage.maxPlayers
                              ? `${stage.minPlayers}–${stage.maxPlayers}p`
                              : `${stage.maxPlayers ?? 4}p`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left (RTL): Selected Stage Large Preview + Details + Controls */}
          <div className="md:col-span-5 flex flex-col min-h-0 menu-scroll bg-[#0b1633] rounded-2xl border border-slate-700/80 p-2.5">
            <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-600/70 shrink-0 mb-2">
              <img
                src={getStageArt(activeStageDef.id)}
                alt={activeStageDef.nameAr}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060d20]/95 via-transparent to-transparent" />
              <div className="absolute bottom-2 right-2.5 left-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-amber-300">
                    مرحلة {activeStageDef.order} · {CATEGORY_LABELS[activeStageDef.category]}
                    {activeStageDef.alwaysTimed ? ' · وقت محدد' : ''}
                  </div>
                  <h3 className="font-display font-extrabold text-base sm:text-lg text-white leading-tight truncate">
                    {activeStageDef.nameAr}
                  </h3>
                </div>
                {activeBest && (
                  <div className="flex items-center gap-1 text-xs font-extrabold text-[#fbbf24] tabular-nums shrink-0">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{formatShort(activeBest)}</span>
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed mb-1.5">
              {activeStageDef.shortDescAr}
            </p>

            <div className="rounded-xl bg-[#112047] border border-slate-700/80 px-2.5 py-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-amber-300 mb-0.5">
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>طريقة اللعب</span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                {activeStageDef.howToPlayAr}
              </p>
            </div>

            {/* Difficulty & Mode Pickers */}
            <div className="grid grid-cols-1 gap-2 mb-2">
              <div>
                <div className="text-[10.5px] font-bold text-slate-300 mb-1">مستوى الصعوبة</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {DIFFICULTIES.map((d) => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDifficulty(d.id)}
                        className={`btn-arena py-1 px-2 rounded-xl text-[11px] font-extrabold border-2 whitespace-nowrap ${
                          active
                            ? 'text-white border-[#fde68a]'
                            : 'bg-[#0e1a3a] text-slate-300 border-slate-700'
                        }`}
                        style={active ? { backgroundColor: d.color } : undefined}
                      >
                        {d.nameAr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-bold text-slate-300 mb-1">نوع التحدي</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {CHALLENGE_MODES.map((m) => {
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`btn-arena flex items-center justify-center gap-1 py-1 px-2 rounded-xl text-[11px] font-bold border-2 whitespace-nowrap ${
                          active
                            ? 'bg-[#4c1d95] text-white border-[#f59e0b]'
                            : 'bg-[#0e1a3a] text-slate-300 border-slate-700'
                        }`}
                      >
                        {m.id === 'time_trial' && <Clock className="w-3 h-3" />}
                        {m.id === 'survival' && <Heart className="w-3 h-3" />}
                        {m.id === 'race' && <Trophy className="w-3 h-3" />}
                        <span>{m.nameAr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Team Player Count Selector */}
            {activeStageDef.teamMode && (
              <div className="mt-auto px-2.5 py-1.5 rounded-xl bg-[#102046] border border-amber-500/40 flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold text-amber-200">
                  <Users className="w-3.5 h-3.5 text-[#f59e0b]" />
                  <span>
                    {activeStageDef.teamMode === 'mirror'
                      ? 'فريقان × لاعبين (4 لاعبين)'
                      : activeStageDef.teamMode === 'balloon'
                      ? 'بالون مشترك (2–8 لاعبين)'
                      : 'فريق السلسلة الحديدية:'}
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[...(activeStageDef.allowedPlayerCounts ?? [4])].sort((a, b) => a - b).map((count) => {
                    const active = targetPlayers === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setTargetPlayers(count)}
                        className={`btn-arena px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold border tabular-nums ${
                          active
                            ? 'bg-[#ea580c] text-white border-[#fde68a]'
                            : 'bg-[#14224a] text-slate-300 border-slate-600'
                        }`}
                      >
                        {count} لاعبين
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Info & Confirm */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-700/80 shrink-0">
          <div className="text-[11px] font-bold text-slate-300">
            {activeStageDef.teamMode === 'mirror'
              ? 'ينطلق التحدي بعد انضمام 4 لاعبين عبر الإنترنت أو Hotspot'
              : activeStageDef.teamMode === 'balloon'
              ? `تحدٍ جماعي ممتع لـ ${targetPlayers} أبطال على بالون واحد (Online أو Hotspot)`
              : activeStageDef.teamMode === 'chain'
              ? `ينطلق التحدي بعد اكتمال الفريق (${targetPlayers} لاعبين) عبر رمز الغرفة`
              : activeStageDef.alwaysTimed
              ? `مؤقت إلزامي: ${timeLimit} ثانية للهروب وجمع 4 مفاتيح ذهبية`
              : mode === 'time_trial'
              ? `الوقت المحدد: ${timeLimit} ثانية (النجمة السرية +2 ث)`
              : mode === 'survival'
              ? `عدد المحاولات: ${DIFFICULTIES.find((d) => d.id === difficulty)?.lives ?? 3} محاولات`
              : '3 نجوم سرية مخفية داخل المرحلة'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-arena px-4 py-1.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs border border-slate-600"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                onSelect(stageId, difficulty, mode, targetPlayers);
                onClose();
              }}
              className="btn-arena px-6 py-1.5 rounded-xl bg-[#059669] text-white font-display font-extrabold text-sm border-2 border-[#022c22] shadow-[0_3px_0_#022c22]"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
