import { useState } from 'react';
import {
  X,
  Hammer,
  AlertTriangle,
  Wind,
  Snowflake,
  Flame,
  Castle,
  Check,
  Clock,
  Heart,
  Trophy,
  FlipHorizontal2,
  Link2,
  Users,
} from 'lucide-react';
import {
  CHALLENGE_MODES,
  DIFFICULTIES,
  STAGES,
  getStageDef,
  getTimeLimitSec,
  sanitizeTargetPlayerCount,
  type ChallengeMode,
  type DifficultyId,
  type StageId,
} from '../game/stages.ts';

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

function StageIcon({ id, className }: { id: StageId; className?: string }) {
  switch (id) {
    case 'falling_path':
      return <AlertTriangle className={className} />;
    case 'crazy_vortex':
      return <Wind className={className} />;
    case 'ice_race':
      return <Snowflake className={className} />;
    case 'volcano_fire':
      return <Flame className={className} />;
    case 'heroes_tower':
      return <Castle className={className} />;
    case 'mirror_team':
      return <FlipHorizontal2 className={className} />;
    case 'chain_team':
      return <Link2 className={className} />;
    case 'hammers_hell':
    default:
      return <Hammer className={className} />;
  }
}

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
  const [difficulty, setDifficulty] = useState<DifficultyId>(selectedDifficulty);
  const [mode, setMode] = useState<ChallengeMode>(selectedMode);
  const [targetPlayers, setTargetPlayers] = useState<number>(() =>
    sanitizeTargetPlayerCount(selectedStageId, selectedTargetPlayers)
  );

  const activeStageDef = getStageDef(stageId);
  const timeLimit = getTimeLimitSec(stageId, difficulty);

  const handlePickStage = (nextId: StageId) => {
    setStageId(nextId);
    setTargetPlayers((prev) => sanitizeTargetPlayerCount(nextId, prev));
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/86 p-2 sm:p-3.5">
      <div className="panel-arena w-full max-w-5xl rounded-3xl p-3 sm:p-4 text-right max-h-[96%] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-2 pb-2 border-b border-slate-700/80">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
              المراحل والتحديات
            </h2>
            <p className="text-[11px] text-slate-300">
              اختر إحدى المراحل الثمانية (منها مرحلتا الفرق الجماعية)، الصعوبة ونوع التحدي
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="btn-arena flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 text-slate-200 border border-slate-600 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 8 Stages Grid (Compact 4x2 for 16:9 landscape!) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5">
          {STAGES.map((stage) => {
            const active = stageId === stage.id;
            const best = bestTimes[`${stage.id}_${difficulty}`];
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => handlePickStage(stage.id)}
                className={`btn-arena relative text-right rounded-2xl p-2 border-2 transition-colors ${
                  active
                    ? 'bg-[#1e2d5c] border-[#f59e0b]'
                    : 'bg-[#0e1a3a] border-slate-700 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="flex items-center justify-center w-6 h-6 rounded-lg text-white shrink-0"
                      style={{ backgroundColor: stage.accentColor }}
                    >
                      <StageIcon id={stage.id} className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[9px] font-bold text-slate-400">مرحلة {stage.order}</div>
                      <div className="font-display font-extrabold text-[11px] sm:text-xs text-white truncate">
                        {stage.nameAr}
                      </div>
                    </div>
                  </div>
                  {active && (
                    <span className="w-4 h-4 rounded-full bg-[#10b981] text-[#052e16] flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <p className="text-[9.5px] text-slate-300 leading-snug line-clamp-2">
                  {stage.shortDescAr}
                </p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  {stage.teamMode === 'mirror' ? (
                    <span className="text-[9px] font-extrabold text-sky-300 flex items-center gap-0.5">
                      <Users className="w-2.5 h-2.5" />
                      4 لاعبين (فريقان)
                    </span>
                  ) : stage.teamMode === 'chain' ? (
                    <span className="text-[9px] font-extrabold text-amber-300 flex items-center gap-0.5">
                      <Users className="w-2.5 h-2.5" />
                      4–6 لاعبين (فريق)
                    </span>
                  ) : best ? (
                    <span className="flex items-center gap-0.5 text-[9.5px] font-bold text-[#f59e0b] tabular-nums">
                      <Trophy className="w-2.5 h-2.5" />
                      {formatShort(best)}
                    </span>
                  ) : (
                    <span className="text-[9px] text-slate-500">فردي / جماعي</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Difficulty + Challenge Mode Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3 pt-2 border-t border-slate-700/70">
          <div>
            <div className="text-[11px] font-bold text-slate-300 mb-1.5">مستوى الصعوبة</div>
            <div className="grid grid-cols-3 gap-1.5">
              {DIFFICULTIES.map((d) => {
                const active = difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`btn-arena py-1.5 px-2 rounded-xl text-xs font-extrabold border-2 whitespace-nowrap ${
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
            <div className="text-[11px] font-bold text-slate-300 mb-1.5">نوع التحدي</div>
            <div className="grid grid-cols-3 gap-1.5">
              {CHALLENGE_MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`btn-arena flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold border-2 whitespace-nowrap ${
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

        {/* Team Player Count Selector (shown on team stages) */}
        {activeStageDef.teamMode && (
          <div className="mb-2.5 px-3 py-2 rounded-2xl bg-[#0b1633] border border-amber-500/40 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-200">
              <Users className="w-4 h-4 text-[#f59e0b]" />
              <span>
                {activeStageDef.teamMode === 'mirror'
                  ? 'تتطلب المرحلة 4 لاعبين حقيقيين (فريقان × لاعبين)'
                  : 'اختر عدد لاعبي فريق السلسلة الحديدية:'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(activeStageDef.allowedPlayerCounts ?? [4]).map((count) => {
                const active = targetPlayers === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTargetPlayers(count)}
                    className={`btn-arena px-3.5 py-1 rounded-xl text-xs font-extrabold border-2 tabular-nums ${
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

        {/* Footer Info & Confirm */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-700/80">
          <div className="text-[11px] font-bold text-slate-300">
            {activeStageDef.teamMode === 'mirror'
              ? 'ينطلق التحدي بعد انضمام 4 لاعبين عبر رمز الغرفة'
              : activeStageDef.teamMode === 'chain'
              ? `ينطلق التحدي بعد اكتمال الفريق (${targetPlayers} لاعبين) عبر رمز الغرفة`
              : mode === 'time_trial'
              ? `الوقت المحدد: ${timeLimit} ثانية (النجمة السرية +2 ث)`
              : mode === 'survival'
              ? `عدد المحاولات: ${DIFFICULTIES.find((d) => d.id === difficulty)?.lives ?? 3} محاولات`
              : '3 نجوم سرية مخفية داخل كل مرحلة'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-arena px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs border border-slate-600"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={() => {
                onSelect(stageId, difficulty, mode, targetPlayers);
                onClose();
              }}
              className="btn-arena px-6 py-2 rounded-xl bg-[#059669] text-white font-display font-extrabold text-sm border-2 border-[#022c22] shadow-[0_3px_0_#022c22]"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
