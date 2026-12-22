import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Grid3X3,
  Hand,
  Heart,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Star,
  Triangle,
  Trophy,
  Umbrella,
  Users,
  Zap,
} from 'lucide-react';
import {
  CANDY_SHAPE_META,
  SQUID_PRIZE_XP_BASE,
  formatContestantNumber,
  getSquidRoundMeta,
  type CandyShape,
  type SquidActionPayload,
  type SquidTournamentState,
} from '../game/squidTypes.ts';
import type { RoomSnapshot } from '../game/types.ts';
import { CandyCarveCanvas } from './CandyCarveCanvas.tsx';

interface SquidChallengeOverlayProps {
  squidState: SquidTournamentState | null;
  room: RoomSnapshot | null;
  selfPlayerId: string | null;
  isHost: boolean;
  onAction: (payload: SquidActionPayload) => void;
  onStartFromDorm: () => void;
  onCycleSpectator: (dir: 1 | -1) => void;
  onExitToMenu: () => void;
  onReplaySolo?: () => void;
  onResetRoom?: () => void;
}

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const SquidChallengeOverlay: React.FC<SquidChallengeOverlayProps> = ({
  squidState,
  room,
  selfPlayerId,
  isHost,
  onAction,
  onStartFromDorm,
  onCycleSpectator,
  onExitToMenu,
  onReplaySolo,
  onResetRoom,
}) => {
  const [marbleWager, setMarbleWager] = useState(2);
  const [marbleHideCount, setMarbleHideCount] = useState(2);
  const [tugShake, setTugShake] = useState(false);
  const [memoryFlashIdx, setMemoryFlashIdx] = useState<number | null>(null);
  const [memoryShowingSeq, setMemoryShowingSeq] = useState(false);
  const [memoryReplayKey, setMemoryReplayKey] = useState(0);
  const [, setClockTick] = useState(0);

  // Smooth local countdown refresh for intro/rules/results phases
  useEffect(() => {
    if (!squidState || (squidState.phase !== 'intro' && squidState.phase !== 'rules' && squidState.phase !== 'round_results')) {
      return;
    }
    const id = window.setInterval(() => setClockTick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [squidState?.phase, squidState?.phaseEndsAt]);

  // Animate memory color sequence playback whenever sequence advances or replay is pressed
  useEffect(() => {
    if (!squidState || squidState.phase !== 'playing' || squidState.roundId !== 'memory_colors') {
      setMemoryFlashIdx(null);
      setMemoryShowingSeq(false);
      return;
    }
    const seq = squidState.memorySequence ?? [];
    if (seq.length === 0) return;

    let cancelled = false;
    const timers: number[] = [];
    setMemoryShowingSeq(true);
    setMemoryFlashIdx(null);

    seq.forEach((colorIdx, step) => {
      const startDelay = 300 + step * 580;
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) setMemoryFlashIdx(colorIdx);
        }, startDelay)
      );
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) setMemoryFlashIdx(null);
        }, startDelay + 360)
      );
    });

    timers.push(
      window.setTimeout(() => {
        if (!cancelled) {
          setMemoryFlashIdx(null);
          setMemoryShowingSeq(false);
        }
      }, 300 + seq.length * 580 + 180)
    );

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [squidState?.phase, squidState?.roundId, squidState?.memoryFlashVersion, memoryReplayKey]);

  // Pre-tournament Dormitory HUD when waiting inside squid_dorm
  if (!squidState && room && room.stageId === 'squid_dorm') {
    const myIdx = Math.max(0, room.players.findIndex((p) => p.id === selfPlayerId));
    return (
      <div dir="rtl" className="pointer-events-none fixed inset-x-0 top-3 z-30 flex flex-col items-center gap-2 px-3">
        <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between gap-3 rounded-2xl border-2 border-pink-500/60 bg-slate-950/90 px-4 py-2.5 text-white shadow-xl">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-teal-600 px-3 py-1 text-base font-black tracking-widest text-white">
              {formatContestantNumber(myIdx + 1)}
            </span>
            <div>
              <div className="text-sm font-black text-pink-200">عنبر انتظار تحدي البقاء</div>
              <div className="text-[11px] text-slate-300">
                المتسابقون الحقيقيون: {room.players.length} (بدون لاعبين وهميين)
              </div>
            </div>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={onStartFromDorm}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-pink-600 to-rose-500 px-4 py-2 text-sm font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
            >
              <Play className="h-4 w-4" />
              <span>ابدأ البطولة الآن</span>
            </button>
          ) : (
            <span className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200">
              بانتظار المضيف لبدء البطولة...
            </span>
          )}
        </div>
      </div>
    );
  }

  if (!squidState || !squidState.active) return null;

  const myId = selfPlayerId ?? 'solo_hero';
  const me = squidState.contestants.find((c) => c.id === myId) ?? squidState.contestants[0];
  const meta = getSquidRoundMeta(squidState.roundIndex);
  const phaseSecLeft = squidState.phaseEndsAt
    ? Math.max(0, Math.ceil((squidState.phaseEndsAt - Date.now()) / 1000))
    : 0;
  const eliminated = Boolean(me && !me.alive);

  // ========================================================================
  // 1. CINEMATIC TOURNAMENT INTRO
  // ========================================================================
  if (squidState.phase === 'intro') {
    return (
      <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/92 p-4">
        <div className="w-full max-w-2xl rounded-3xl border-2 border-pink-500/70 bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950 p-6 text-center text-white shadow-2xl">
          <div className="mx-auto mb-3 flex items-center justify-center gap-3">
            <Circle className="h-7 w-7 text-pink-400" />
            <Triangle className="h-7 w-7 text-teal-400" />
            <div className="h-6 w-6 border-4 border-amber-400" />
          </div>
          <h1 className="text-2xl font-black tracking-wide sm:text-3xl">
            بطولة تحدي البقاء — قفزة الأبطال
          </h1>
          <p className="mt-2 text-sm text-teal-200">
            {squidState.singleRound
              ? `تحدي مستقل: ${meta.nameAr} • أظهر مهارتك للفوز`
              : `${squidState.totalRounds} تحديات حماسية • متسابق واحد يتوَّج باللقب والجائزة الكبرى`}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-white/10 bg-slate-800/80 p-3">
              <div className="text-xl font-black text-pink-400">{squidState.totalStartedCount}</div>
              <div className="text-[11px] text-slate-300">المشاركون</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-800/80 p-3">
              <div className="text-xl font-black text-teal-300">{squidState.totalRounds}</div>
              <div className="text-[11px] text-slate-300">عدد الجولات</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-800/80 p-3">
              <div className="text-xl font-black text-amber-300">{squidState.prizeCoins}</div>
              <div className="text-[11px] text-slate-300">الجائزة (عملة)</div>
            </div>
          </div>
          {me && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-teal-400/50 bg-teal-600/20 px-4 py-1.5 text-sm font-bold text-teal-100">
              <span>رقمك الرسمي:</span>
              <span className="text-base font-black text-amber-300">
                {formatContestantNumber(me.number)}
              </span>
            </div>
          )}
          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="text-xs font-bold text-slate-300">
              تبدأ القوانين خلال {phaseSecLeft}ث
            </span>
            {isHost && (
              <button
                type="button"
                onClick={() => onAction({ action: 'host_skip_intro' })}
                className="rounded-xl bg-pink-600 px-4 py-2 text-xs font-black text-white transition hover:bg-pink-500 active:scale-95"
              >
                تخطي الآن
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================
  // 2. ROUND RULES BRIEFING
  // ========================================================================
  if (squidState.phase === 'rules') {
    return (
      <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4">
        <div
          className="w-full max-w-2xl rounded-3xl border-2 bg-slate-900 p-5 text-white shadow-2xl"
          style={{ borderColor: meta.accentColor }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <span
                className="rounded-lg px-2.5 py-0.5 text-xs font-black text-slate-950"
                style={{ backgroundColor: meta.accentColor }}
              >
                الجولة {squidState.roundIndex + 1} من {squidState.totalRounds}
              </span>
              <h2 className="mt-1.5 text-2xl font-black text-white">{meta.nameAr}</h2>
            </div>
            <div className="rounded-2xl border border-white/15 bg-slate-800 px-3 py-2 text-center">
              <div className="text-lg font-black text-amber-300">{squidState.aliveCount}</div>
              <div className="text-[10px] text-slate-300">متسابق متبقٍ</div>
            </div>
          </div>

          <ul className="mt-4 space-y-2 text-sm text-slate-200">
            {meta.rulesAr.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-white/5 bg-slate-800/70 px-3 py-2"
              >
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-slate-950"
                  style={{ backgroundColor: meta.accentColor }}
                >
                  {idx + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-200">
            شرط الفوز: {meta.winConditionAr}
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-teal-200">
              تبدأ الجولة خلال {phaseSecLeft}ث...
            </span>
            {isHost && (
              <button
                type="button"
                onClick={() => onAction({ action: 'host_skip_intro' })}
                className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-black text-white transition hover:bg-teal-500 active:scale-95"
              >
                <Play className="h-3.5 w-3.5" />
                <span>انطلاق فوري</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================
  // 3. ROUND RESULTS SUMMARY
  // ========================================================================
  if (squidState.phase === 'round_results') {
    const last = squidState.roundResults[squidState.roundResults.length - 1];
    const survived = (last?.survivedIds ?? [])
      .map((id) => squidState.contestants.find((c) => c.id === id))
      .filter(Boolean);
    const out = (last?.eliminatedIds ?? [])
      .map((id) => squidState.contestants.find((c) => c.id === id))
      .filter(Boolean);

    return (
      <div dir="rtl" className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4">
        <div className="w-full max-w-2xl rounded-3xl border-2 border-teal-400/60 bg-slate-900 p-5 text-white shadow-2xl">
          <div className="text-center">
            <span className="rounded-lg bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-200">
              نتائج الجولة {squidState.roundIndex + 1}: {meta.nameAr}
            </span>
            <h2 className="mt-2 text-2xl font-black text-amber-300">{last?.noteAr}</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-emerald-300">
                <Shield className="h-4 w-4" />
                <span>المتأهلون ({survived.length})</span>
              </div>
              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                {survived.map((c) => (
                  <span
                    key={c!.id}
                    className="rounded-lg bg-emerald-600/30 px-2.5 py-1 text-xs font-bold text-emerald-100"
                  >
                    {formatContestantNumber(c!.number)} {c!.name}
                  </span>
                ))}
                {survived.length === 0 && (
                  <span className="text-xs text-slate-400">لا يوجد</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-rose-300">
                <Skull className="h-4 w-4" />
                <span>المُقصَوْن ({out.length})</span>
              </div>
              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                {out.map((c) => (
                  <span
                    key={c!.id}
                    className="rounded-lg bg-rose-600/30 px-2.5 py-1 text-xs font-bold text-rose-100"
                  >
                    {formatContestantNumber(c!.number)} {c!.name}
                  </span>
                ))}
                {out.length === 0 && (
                  <span className="text-xs text-slate-400">لا يوجد مُقصَوْن</span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">
              الجولة التالية خلال {phaseSecLeft}ث
            </span>
            {isHost && (
              <button
                type="button"
                onClick={() => onAction({ action: 'host_next_phase' })}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-400 active:scale-95"
              >
                الانتقال للجولة التالية
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================
  // 4. GRAND CHAMPION & PRIZE TROPHY SCREEN
  // ========================================================================
  if (squidState.phase === 'champion') {
    const isMeWinner = squidState.winnerPlayerId === myId;
    return (
      <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/94 p-4">
        <div className="w-full max-w-2xl rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-amber-950/80 via-slate-900 to-slate-950 p-6 text-center text-white shadow-2xl">
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full border-4 border-amber-300 bg-amber-500/20 shadow-lg">
            <Trophy className="h-10 w-10 text-amber-300" />
          </div>
          <div className="text-xs font-black tracking-widest text-amber-300">
            بطل تحدي البقاء — قفزة الأبطال
          </div>
          <h1 className="mt-1 text-3xl font-black text-white">
            {squidState.winnerNumber ? formatContestantNumber(squidState.winnerNumber) : ''}{' '}
            {squidState.winnerName ?? 'انتهت البطولة'}
          </h1>
          {isMeWinner && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/30 px-3 py-1 text-sm font-black text-emerald-200">
              <Crown className="h-4 w-4 text-amber-300" />
              <span>مبروك! أنت بطل هذه البطولة!</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-3">
              <div className="text-2xl font-black text-amber-300">+{squidState.prizeCoins}</div>
              <div className="text-xs text-slate-300">عملات ذهبية للبطل</div>
            </div>
            <div className="rounded-2xl border border-teal-400/40 bg-slate-900/90 p-3">
              <div className="text-2xl font-black text-teal-300">+{SQUID_PRIZE_XP_BASE} XP</div>
              <div className="text-xs text-slate-300">خبرة البطل</div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!room && onReplaySolo && (
              <button
                type="button"
                onClick={onReplaySolo}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 transition hover:bg-amber-400 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة البطولة</span>
              </button>
            )}
            {room && isHost && onResetRoom && (
              <button
                type="button"
                onClick={onResetRoom}
                className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-black text-white transition hover:bg-teal-500 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>العودة لعنبر الانتظار</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitToMenu}
              className="rounded-xl border border-white/20 bg-slate-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700 active:scale-95"
            >
              القائمة الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========================================================================
  // 5. LIVE PLAYING HUD + INTERACTIVE ROUND MINI-GAMES (ROUNDS 2–6)
  // ========================================================================
  const myMarblePair =
    squidState.roundId === 'marbles'
      ? squidState.marblePairs.find(
          (p) => p.playerAId === myId || p.playerBId === myId
        ) ?? null
      : null;
  const marbleOpponent =
    myMarblePair
      ? squidState.contestants.find(
          (c) =>
            c.id ===
            (myMarblePair.playerAId === myId ? myMarblePair.playerBId : myMarblePair.playerAId)
        ) ?? null
      : null;

  // Narrow golden sweet-spot: center 0.45..0.55 (10% width) rewards sharp precision!
  const sweetSpotDelta = Math.abs(squidState.tugSweetSpotPhase - 0.5) * 2; // 0 = dead center, 1 = far edge
  const inSweetSpot = sweetSpotDelta <= 0.12;
  const sweetSpotQuality = inSweetSpot
    ? 0.92 + (1 - sweetSpotDelta / 0.12) * 0.08
    : Math.max(0.08, 1 - sweetSpotDelta * 1.45);

  const triggerTugPull = () => {
    setTugShake(true);
    window.setTimeout(() => setTugShake(false), 160);
    onAction({ action: 'tug_pull', timingQuality: sweetSpotQuality });
  };

  return (
    <div dir="rtl" className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/88 px-3 py-1.5 text-white shadow-lg">
          {me && (
            <span
              className={`rounded-lg px-2 py-0.5 text-xs font-black ${
                me.alive ? 'bg-teal-600 text-white' : 'bg-rose-700 text-rose-100'
              }`}
            >
              {formatContestantNumber(me.number)}
            </span>
          )}
          <div className="flex items-center gap-1.5 text-xs font-black sm:text-sm">
            <span style={{ color: meta.accentColor }}>
              {squidState.singleRound
                ? 'تحدي مستقل'
                : `ج${squidState.roundIndex + 1}/${squidState.totalRounds}`}
            </span>
            <span>{meta.nameAr}</span>
          </div>
          <span className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-black text-amber-300">
            <Clock className="h-3.5 w-3.5" />
            {formatTimer(squidState.timeRemainingMs)}
          </span>
        </div>

        {/* Round 1 Giant Signal Indicator */}
        {squidState.roundId === 'red_green' && (
          <div
            className={`rounded-2xl border-2 px-5 py-1.5 text-sm font-black shadow-lg sm:text-base ${
              squidState.lightSignal === 'green'
                ? 'border-emerald-300 bg-emerald-600 text-white'
                : squidState.lightSignal === 'yellow'
                ? 'border-amber-200 bg-amber-500 text-slate-950'
                : 'border-rose-200 bg-rose-600 text-white'
            }`}
          >
            {squidState.lightSignal === 'green'
              ? 'ضوء أخضر — انطلق!'
              : squidState.lightSignal === 'yellow'
              ? 'انتبه — توقف قريباً!'
              : 'ضوء أحمر — تجمّد!'}
          </div>
        )}

        {/* Survivors / Eliminated Counter */}
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/88 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <span className="flex items-center gap-1 text-emerald-300">
            <Users className="h-3.5 w-3.5" />
            {squidState.aliveCount} متبقٍ
          </span>
          <span className="text-slate-600">|</span>
          <span className="flex items-center gap-1 text-rose-300">
            <Skull className="h-3.5 w-3.5" />
            {squidState.eliminatedCount} أُقصي
          </span>
        </div>
      </div>

      {/* Live Round Interactive Center / Bottom-Center Panels */}
      <div className="flex flex-col items-center gap-2">
        {/* Spectator Mode Banner when eliminated */}
        {eliminated && (
          <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-2 rounded-2xl border-2 border-rose-500/80 bg-slate-950/92 px-4 py-2.5 text-white shadow-2xl">
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-rose-400" />
              <div>
                <div className="text-xs font-black text-rose-300">وضع المشاهدة — تم إقصاؤك</div>
                <div className="text-[11px] text-slate-300">
                  {me?.eliminatedReasonAr ?? 'خارج البطولة'}
                </div>
              </div>
            </div>
            {room && squidState.aliveCount > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onCycleSpectator(-1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-800 text-white active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="text-[11px] font-bold text-slate-200">تبديل</span>
                <button
                  type="button"
                  onClick={() => onCycleSpectator(1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-slate-800 text-white active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ROUND 2 — REAL TOUCH & MOUSE CANDY HONEYCOMB CARVING */}
        {!eliminated && me && squidState.roundId === 'candy' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-amber-400/75 bg-slate-950/94 p-3.5 text-white shadow-2xl">
            {!me.candyShape ? (
              <div>
                <div className="mb-2 text-center text-sm font-black text-amber-300">
                  اختر شكل الحلوى للتقطيع باللمس
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['circle', 'triangle', 'star', 'umbrella'] as CandyShape[]).map((sh) => (
                    <button
                      key={sh}
                      type="button"
                      onClick={() => onAction({ action: 'candy_select', shape: sh })}
                      className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-slate-800 px-3 py-2.5 text-right transition hover:bg-amber-500/20 active:scale-95"
                    >
                      <div className="flex items-center gap-2">
                        {sh === 'circle' && <Circle className="h-5 w-5 text-teal-300" />}
                        {sh === 'triangle' && <Triangle className="h-5 w-5 text-pink-300" />}
                        {sh === 'star' && <Star className="h-5 w-5 text-amber-300" />}
                        {sh === 'umbrella' && <Umbrella className="h-5 w-5 text-sky-300" />}
                        <span className="text-sm font-black">{CANDY_SHAPE_META[sh].nameAr}</span>
                      </div>
                      <span className="text-[10px] text-amber-200">
                        {CANDY_SHAPE_META[sh].difficultyAr}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : me.candyCompleted ? (
              <div className="flex items-center justify-center gap-2 py-3 text-sm font-black text-emerald-300">
                <Sparkles className="h-5 w-5" />
                <span>تم استخراج الحلوى 100%! تأهلت للجولة التالية</span>
              </div>
            ) : (
              <CandyCarveCanvas
                shape={me.candyShape}
                mistakes={me.candyMistakes}
                maxMistakes={me.candyMaxMistakes}
                completed={me.candyCompleted}
                onProgress={(progress) =>
                  onAction({ action: 'candy_progress', progress })
                }
                onMistake={(fatal) =>
                  onAction({
                    action: 'candy_progress',
                    progress: me.candyProgress,
                    mistake: true,
                    fatal: Boolean(fatal),
                  })
                }
                onComplete={() =>
                  onAction({ action: 'candy_progress', progress: 100 })
                }
              />
            )}
          </div>
        )}

        {/* ROUND 3 — TUG OF WAR PRECISION RHYTHM PULL */}
        {!eliminated && me && squidState.roundId === 'tug_war' && (
          <div
            className={`pointer-events-auto w-full max-w-md rounded-2xl border-2 border-pink-500/75 bg-slate-950/94 p-3.5 text-white shadow-2xl transition-transform ${
              tugShake ? 'scale-[0.985] -translate-x-1' : ''
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between text-xs font-black">
              <span className="text-emerald-300">
                الأخضر ({Math.max(0, Math.round(50 - squidState.ropePosition * 0.5))}%)
              </span>
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-amber-200">
                فريقك: {me.teamId === 'teamB' ? 'الوردي' : 'الأخضر'}
              </span>
              <span className="text-pink-300">
                الوردي ({Math.max(0, Math.round(50 + squidState.ropePosition * 0.5))}%)
              </span>
            </div>
            {/* Opposing Team Rope Progress Gauge */}
            <div className="relative flex h-4 w-full overflow-hidden rounded-full border border-white/15 bg-slate-900">
              <div
                className="h-full bg-gradient-to-l from-emerald-400 to-emerald-600 transition-all duration-100"
                style={{ width: `${Math.max(4, Math.min(96, 50 - squidState.ropePosition * 0.48))}%` }}
              />
              <div className="h-full flex-1 bg-gradient-to-r from-pink-400 to-rose-600 transition-all duration-100" />
              <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/80" />
              <div
                className="absolute top-0 h-full w-3.5 -translate-x-1/2 rounded-full border-2 border-slate-950 bg-amber-300 shadow-lg"
                style={{ left: `${50 + squidState.ropePosition * 0.48}%` }}
              />
            </div>

            {/* Narrow High-Skill Sweet Spot Timing Bar (10% center zone!) */}
            <div className="mt-2.5 flex items-center justify-between text-[10px] font-bold text-slate-300">
              <span>توقيت الشد الدقيق</span>
              <span className={inSweetSpot ? 'text-amber-300 font-black' : 'text-slate-400'}>
                {inSweetSpot ? 'اللحظة الذهبية!' : 'انتظر المنطقة الذهبية'}
              </span>
            </div>
            <div className="relative mt-1 h-4 w-full overflow-hidden rounded-full border border-white/15 bg-slate-900">
              {/* Narrow 10% golden zone */}
              <div className="absolute inset-y-0 left-[45%] right-[45%] bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 shadow-[0_0_12px_rgba(250,204,21,0.75)]" />
              <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white" />
              <div
                className={`absolute top-0 h-full w-2.5 -translate-x-1/2 rounded-full shadow ${
                  inSweetSpot ? 'bg-emerald-300' : 'bg-white'
                }`}
                style={{ left: `${squidState.tugSweetSpotPhase * 100}%` }}
              />
            </div>
            <button
              type="button"
              onClick={triggerTugPull}
              className={`mt-3 w-full rounded-xl py-2.5 text-base font-black text-white shadow-md transition active:scale-95 ${
                inSweetSpot
                  ? 'bg-gradient-to-l from-amber-400 via-yellow-500 to-orange-500 text-slate-950'
                  : 'bg-gradient-to-l from-pink-600 to-rose-500 hover:brightness-110'
              }`}
            >
              {inSweetSpot ? 'شد ذهبي الآن!' : 'شد الحبل!'} ({Math.round(sweetSpotQuality * 100)}%)
            </button>
          </div>
        )}

        {/* ROUND 4 — REDESIGNED TURN-BASED MARBLES DUEL (Hide -> Guess -> Hand Reveal) */}
        {!eliminated && me && squidState.roundId === 'marbles' && (
          <div className="pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-sky-400/75 bg-slate-950/94 p-3.5 text-white shadow-2xl">
            {squidState.marbleWaitingForPlayers ? (
              <div className="text-center py-2">
                <div className="text-sm font-black text-amber-300">
                  بانتظار لاعب حقيقي للمنافسة
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  مبارزة الكرات الزجاجية تتطلب لاعبين حقيقيين على الأقل (10 كرات لكل لاعب).
                  لا نضيف لاعبين وهميين — ادعُ صديقاً أو اختر لاعباً آخراً للبدء.
                </p>
              </div>
            ) : me.marbleBye || !myMarblePair ? (
              <div className="text-center py-1.5">
                <div className="text-sm font-black text-amber-300">
                  عبور تلقائي عادل (عدد فردي من اللاعبين)
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  لا نضيف لاعبين وهميين في اللعب الجماعي. تم تأهيلك تلقائياً للجولة التالية!
                </p>
              </div>
            ) : (
              (() => {
                const isHider = myMarblePair.hiderId === myId;
                const isGuesser = myMarblePair.guesserId === myId;
                const maxHide = Math.max(1, Math.min(5, me.marbleCount));
                const oppCount = marbleOpponent?.marbleCount ?? 10;
                const maxWager = Math.max(1, Math.min(5, me.marbleCount, oppCount));
                const safeHide = Math.min(marbleHideCount, maxHide);
                const safeWager = Math.min(marbleWager, maxWager);
                const isReveal = myMarblePair.phase === 'reveal';
                const parityLabel = myMarblePair.hiddenCount % 2 === 1 ? 'فردي' : 'زوجي';

                return (
                  <div className="space-y-2.5">
                    {/* Clear header rules + live scores */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/90 px-3 py-1.5 text-xs font-black">
                      <span className="text-sky-300">كراتك: {me.marbleCount}</span>
                      <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
                        {isReveal
                          ? 'كشف القبضة!'
                          : myMarblePair.phase === 'hide'
                          ? isHider
                            ? 'دورك: أخفِ كرات'
                            : 'الخصم يخفي كراته'
                          : isGuesser
                          ? 'دورك: خمّن زوجي/فردي'
                          : 'الخصم يخمّن الآن'}
                      </span>
                      <span className="text-pink-300">الخصم: {oppCount}</span>
                    </div>

                    {/* Hand Reveal Graphic */}
                    <div
                      className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center transition-all duration-300 ${
                        isReveal
                          ? myMarblePair.lastCorrect
                            ? 'border-emerald-400/70 bg-emerald-950/50'
                            : 'border-rose-400/70 bg-rose-950/50'
                          : 'border-white/10 bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Hand
                          className={`h-7 w-7 transition-transform duration-300 ${
                            isReveal
                              ? 'scale-110 text-amber-300'
                              : 'animate-pulse text-sky-300'
                          }`}
                        />
                        {isReveal ? (
                          <div className="flex items-center gap-1.5">
                            {Array.from({ length: myMarblePair.hiddenCount }).map((_, idx) => (
                              <span
                                key={idx}
                                className="h-5 w-5 rounded-full border-2 border-white/80 bg-gradient-to-br from-cyan-300 via-sky-500 to-indigo-600 shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                              />
                            ))}
                            <span className="ms-1 rounded-lg bg-slate-950/80 px-2 py-0.5 text-xs font-black text-amber-300">
                              {myMarblePair.hiddenCount} ({parityLabel})
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-slate-300">
                            قبضة مغلقة — {myMarblePair.phase === 'hide' ? 'اختر عدد الكرات السرية' : 'خمّن فردي أم زوجي'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 text-[11px] font-bold text-amber-200">
                        {myMarblePair.lastResultAr}
                      </div>
                    </div>

                    {/* Phase: HIDE (1..5 marbles) */}
                    {myMarblePair.phase === 'hide' && isHider && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-200">
                            كم كرة تخفي في قبضتك؟ (1–{maxHide})
                          </span>
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button
                                key={n}
                                type="button"
                                disabled={n > maxHide}
                                onClick={() => setMarbleHideCount(n)}
                                className={`h-8 w-8 rounded-lg text-xs font-black transition active:scale-95 disabled:opacity-30 ${
                                  safeHide === n
                                    ? 'bg-sky-400 text-slate-950 shadow'
                                    : 'border border-white/15 bg-slate-800 text-white'
                                }`}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAction({ action: 'marble_hide', count: safeHide })}
                          className="w-full rounded-xl bg-gradient-to-l from-sky-500 to-cyan-500 py-2.5 text-sm font-black text-slate-950 shadow-md transition hover:brightness-110 active:scale-95"
                        >
                          إخفاء {safeHide} كرات في قبضتي
                        </button>
                      </div>
                    )}

                    {/* Phase: GUESS (wager + Odd/Even) */}
                    {myMarblePair.phase === 'guess' && isGuesser && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs">
                          <label className="shrink-0 font-bold text-slate-200">
                            الرهان: {safeWager} كرات
                          </label>
                          <input
                            type="range"
                            min={1}
                            max={maxWager}
                            value={safeWager}
                            onChange={(e) => setMarbleWager(Number(e.target.value))}
                            className="flex-1 accent-amber-400"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onAction({
                                action: 'marble_guess',
                                choice: 'odd',
                                wager: safeWager,
                              })
                            }
                            className="rounded-xl bg-sky-600 py-2.5 text-sm font-black text-white shadow transition hover:bg-sky-500 active:scale-95"
                          >
                            فردي (1 / 3 / 5)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onAction({
                                action: 'marble_guess',
                                choice: 'even',
                                wager: safeWager,
                              })
                            }
                            className="rounded-xl bg-pink-600 py-2.5 text-sm font-black text-white shadow transition hover:bg-pink-500 active:scale-95"
                          >
                            زوجي (2 / 4)
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Waiting message for inactive player */}
                    {myMarblePair.phase === 'hide' && !isHider && (
                      <div className="rounded-xl border border-white/10 bg-slate-900/70 py-2 text-center text-xs font-bold text-slate-300">
                        بانتظار خصمك لإخفاء كراته...
                      </div>
                    )}
                    {myMarblePair.phase === 'guess' && !isGuesser && (
                      <div className="rounded-xl border border-white/10 bg-slate-900/70 py-2 text-center text-xs font-bold text-slate-300">
                        أخفيت {myMarblePair.hiddenCount} كرات — بانتظار تخمين الخصم...
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ROUND 5 — GLASS BRIDGE QUICK JUMP */}
        {!eliminated && me && squidState.roundId === 'glass_bridge' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-cyan-400/70 bg-slate-950/92 p-3 text-white shadow-2xl">
            {me.bridgeFinished ? (
              <div className="py-1 text-center text-sm font-black text-emerald-300">
                عبرت الجسر الزجاجي بنجاح!
              </div>
            ) : (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-black">
                  <span className="text-cyan-300">
                    الصف الحالي: {me.bridgeStep + 1} / {squidState.bridgeTotalRows}
                  </span>
                  <span className="text-slate-300">اختر اللوح المقوّى للقفز</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAction({
                        action: 'glass_step',
                        rowIndex: me.bridgeStep,
                        side: 'left',
                      })
                    }
                    disabled={Boolean(squidState.bridgeRows[me.bridgeStep]?.brokenLeft)}
                    className="rounded-xl border border-pink-400/60 bg-pink-600/80 py-2.5 text-sm font-black text-white disabled:opacity-35 active:scale-95"
                  >
                    قفز يسار
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAction({
                        action: 'glass_step',
                        rowIndex: me.bridgeStep,
                        side: 'right',
                      })
                    }
                    disabled={Boolean(squidState.bridgeRows[me.bridgeStep]?.brokenRight)}
                    className="rounded-xl border border-cyan-400/60 bg-cyan-600/80 py-2.5 text-sm font-black text-white disabled:opacity-35 active:scale-95"
                  >
                    قفز يمين
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ROUND 6 — FINAL ARENA HP & ZONE HUD */}
        {!eliminated && me && squidState.roundId === 'final_arena' && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border-2 border-amber-400/70 bg-slate-950/90 px-4 py-2 text-xs font-black text-white shadow-xl">
            <span className="flex items-center gap-1 text-rose-300">
              <Heart className="h-4 w-4" />
              الصحة: {me.finalHp}%
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-300">نقاطك: {me.finalScore}</span>
            <span className="text-slate-600">|</span>
            <span className="text-teal-300">
              نصف قطر الأمان: {Math.round(squidState.finalZoneRadius)}م
            </span>
          </div>
        )}

        {/* CANNON SIEGE ARENA HUD */}
        {!eliminated && me && squidState.roundId === 'cannon_arena' && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-orange-500/80 bg-slate-950/90 px-4 py-2 text-xs font-black text-white shadow-xl">
            <div className="flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-rose-400" />
              <div className="h-2.5 w-20 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-l from-emerald-400 via-amber-400 to-rose-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, me.cannonHp))}%` }}
                />
              </div>
              <span className="text-rose-200">{me.cannonHp}%</span>
            </div>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1 text-orange-300">
              <Flame className="h-4 w-4" />
              الموجة {squidState.cannonWave}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-300">النقاط: {me.cannonScore}</span>
            <span className="text-slate-600">|</span>
            <span className="text-yellow-300">الذهبية: {me.cannonCollected}</span>
            <span className="text-slate-600">|</span>
            <span className="text-rose-300">المدمّرة: {me.cannonDestroyed}</span>
            {squidState.cannonSafeZone && (
              <>
                <span className="text-slate-600">|</span>
                <span className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[11px] text-emerald-300">
                  منطقة الأمان فعّالة
                </span>
              </>
            )}
          </div>
        )}

        {/* NEW CHALLENGE — MEMORY COLORS */}
        {!eliminated && me && squidState.roundId === 'memory_colors' && (
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-purple-400/75 bg-slate-950/94 p-3.5 text-white shadow-2xl">
            <div className="mb-2 flex items-center justify-between text-xs font-black">
              <span className="text-purple-300">المستوى: {me.memoryLevel}</span>
              <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300">
                {memoryShowingSeq
                  ? 'راقب التسلسل...'
                  : `أدخل اللون ${me.memoryInputIndex + 1} / ${squidState.memorySequence.length}`}
              </span>
              <span className="text-emerald-300">النقاط: {me.memoryScore}</span>
            </div>
            {/* Sequence progress dots */}
            <div className="mb-2.5 flex items-center justify-center gap-1.5">
              {squidState.memorySequence.map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    i < me.memoryInputIndex
                      ? 'bg-emerald-400 scale-110'
                      : i === me.memoryInputIndex && !memoryShowingSeq
                      ? 'bg-amber-300 animate-pulse'
                      : 'bg-slate-700'
                  }`}
                />
              ))}
              <button
                type="button"
                disabled={memoryShowingSeq}
                onClick={() => setMemoryReplayKey((k) => k + 1)}
                className="ms-2 rounded-lg border border-white/15 bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200 disabled:opacity-40 active:scale-95"
              >
                إعادة العرض
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { idx: 0, label: 'أحمر', base: 'bg-rose-600/80 border-rose-400', lit: 'bg-rose-400 scale-[1.03] shadow-[0_0_24px_rgba(244,63,94,0.95)]' },
                { idx: 1, label: 'أخضر', base: 'bg-emerald-600/80 border-emerald-400', lit: 'bg-emerald-300 scale-[1.03] shadow-[0_0_24px_rgba(52,211,153,0.95)]' },
                { idx: 2, label: 'أزرق', base: 'bg-sky-600/80 border-sky-400', lit: 'bg-sky-300 scale-[1.03] shadow-[0_0_24px_rgba(56,189,248,0.95)]' },
                { idx: 3, label: 'أصفر', base: 'bg-amber-500/80 border-amber-300', lit: 'bg-yellow-200 scale-[1.03] shadow-[0_0_24px_rgba(250,204,21,0.95)]' },
              ].map((pad) => {
                const isLit = memoryFlashIdx === pad.idx;
                return (
                  <button
                    key={pad.idx}
                    type="button"
                    disabled={memoryShowingSeq}
                    onClick={() => onAction({ action: 'memory_input', colorIdx: pad.idx })}
                    className={`h-16 rounded-2xl border-2 text-base font-black text-white transition-all duration-150 active:scale-95 disabled:cursor-not-allowed ${
                      isLit ? pad.lit : pad.base
                    }`}
                  >
                    {pad.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* NEW CHALLENGE — BUTTON ORDER (1..9 shuffled grid) */}
        {!eliminated && me && squidState.roundId === 'button_order' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl border-2 border-cyan-400/75 bg-slate-950/94 p-3.5 text-white shadow-2xl">
            <div className="mb-2 flex items-center justify-between text-xs font-black">
              <span className="flex items-center gap-1 text-cyan-300">
                <Grid3X3 className="h-4 w-4" />
                اللوحة {me.buttonLevel}
              </span>
              <span className="rounded-lg bg-amber-400 px-2 py-0.5 text-xs font-black text-slate-950">
                اضغط: {me.buttonProgress + 1}
              </span>
              <span className="text-emerald-300">النقاط: {me.buttonScore}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {squidState.buttonTargetOrder.map((num) => {
                const done = num <= me.buttonProgress;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={done}
                    onClick={() => onAction({ action: 'button_press', value: num })}
                    className={`flex h-14 items-center justify-center rounded-xl border-2 text-xl font-black transition active:scale-90 ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-900/40 text-emerald-300/60'
                        : 'border-cyan-400/50 bg-slate-800 text-white hover:bg-cyan-600/35'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* NEW CHALLENGE — TARGET AIM GALLERY */}
        {!eliminated && me && squidState.roundId === 'target_aim' && (
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl border-2 border-rose-400/75 bg-slate-950/92 p-3 text-white shadow-2xl">
            <div className="mb-2 flex items-center justify-between text-xs font-black">
              <span className="flex items-center gap-1 text-rose-300">
                <Crosshair className="h-4 w-4" />
                أصب الأهداف بسرعة!
              </span>
              <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-amber-300">
                Combo ×{Math.max(1, me.aimCombo)}
              </span>
              <span className="text-emerald-300">النقاط: {me.aimScore}</span>
            </div>
            <div className="relative h-56 w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-slate-900 to-slate-950">
              {squidState.aimTargets.map((tgt) => {
                const sizeClass =
                  tgt.size === 'sm'
                    ? 'h-9 w-9 text-[10px]'
                    : tgt.size === 'lg'
                    ? 'h-14 w-14 text-xs'
                    : 'h-11 w-11 text-[11px]';
                return (
                  <button
                    key={tgt.id}
                    type="button"
                    onClick={() => onAction({ action: 'aim_hit', targetId: tgt.id })}
                    style={{
                      left: `${tgt.x}%`,
                      top: `${tgt.y}%`,
                    }}
                    className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-rose-500 via-red-600 to-rose-800 font-black text-white shadow-[0_0_16px_rgba(244,63,94,0.8)] transition-all duration-100 active:scale-75 ${sizeClass}`}
                  >
                    +{tgt.points}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* NEW CHALLENGE — CO-OP RELAY */}
        {!eliminated && me && squidState.roundId === 'coop_relay' && (() => {
          const isTeamB = me.teamId === 'teamB';
          const activeNode = isTeamB ? squidState.coopActiveNodeB : squidState.coopActiveNodeA;
          return (
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-teal-400/75 bg-slate-950/94 p-3.5 text-white shadow-2xl">
              <div className="mb-2 space-y-1.5 text-xs font-black">
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300">
                    الفريق الأخضر: {Math.round(squidState.coopTeamAProgress)}%
                  </span>
                  <span className="text-amber-300">مساهماتك: {me.coopContributions}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-l from-emerald-300 to-teal-500 transition-all"
                    style={{ width: `${Math.min(100, squidState.coopTeamAProgress)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-pink-300">
                    الفريق الوردي: {Math.round(squidState.coopTeamBProgress)}%
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-200">
                    فريقك: {isTeamB ? 'الوردي' : 'الأخضر'}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-l from-pink-300 to-rose-500 transition-all"
                    style={{ width: `${Math.min(100, squidState.coopTeamBProgress)}%` }}
                  />
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {[0, 1, 2, 3].map((nodeIdx) => {
                  const isActive = nodeIdx === activeNode;
                  return (
                    <button
                      key={nodeIdx}
                      type="button"
                      onClick={() => onAction({ action: 'coop_charge', nodeIndex: nodeIdx })}
                      className={`flex flex-col items-center justify-center rounded-xl border-2 py-2.5 text-xs font-black transition active:scale-90 ${
                        isActive
                          ? 'animate-pulse border-amber-300 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                          : 'border-white/15 bg-slate-800 text-slate-400'
                      }`}
                    >
                      <Zap className="h-4 w-4" />
                      <span>محطة {nodeIdx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
