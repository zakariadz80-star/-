import { AlertTriangle, CheckCircle2, Heart, Link2, Users, Wind, XCircle } from 'lucide-react';
import {
  SHARED_BALLOON_MAX_DIST,
  SHARED_BALLOON_SAFE_DIST,
  type SharedBalloonMatchState,
} from '../game/sharedBalloonTypes.ts';

interface SharedBalloonHudProps {
  state: SharedBalloonMatchState;
  selfPlayerId: string;
}

export function SharedBalloonHud({ state, selfPlayerId }: SharedBalloonHudProps) {
  if (!state.active) return null;

  const isWaiting = state.waitingPlayerIds.includes(selfPlayerId);
  const isBye = state.byePlayerIds.includes(selfPlayerId);
  const myPair = state.pairs.find(
    (p) => p.playerAId === selfPlayerId || p.playerBId === selfPlayerId
  );

  // Determine nearest cooperative push gate status
  const activeGate = state.gates.find((g) => g.openRatio < 0.96 && g.pusherIds.length > 0) ?? null;

  if (isWaiting) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-3">
        <div className="rounded-2xl border border-amber-400/70 bg-slate-900/90 px-4 py-2.5 text-center shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-center gap-2 text-amber-300 font-extrabold text-sm">
            <Users className="w-4 h-4" />
            <span>في انتظار شريك حقيقي للربط بالبالون المشترك</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5">
            لا توجد بوتات وهمية — ادعُ لاعباً ثانياً للانضمام أو جرّب التدريب الفردي
          </p>
        </div>
      </div>
    );
  }

  if (isBye) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-16 z-30 flex justify-center px-3">
        <div className="rounded-2xl border border-emerald-400/70 bg-emerald-950/90 px-4 py-2.5 text-center shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-center gap-2 text-emerald-300 font-extrabold text-sm">
            <CheckCircle2 className="w-4 h-4" />
            <span>إعفاء عادل (عدد اللاعبين فردي)</span>
          </div>
          <p className="text-[11px] text-emerald-100/80 mt-0.5">
            يمكنك مشاهدة الأزواج المتنافسة حتى تنتهي الجولة
          </p>
        </div>
      </div>
    );
  }

  if (!myPair) return null;

  const pct = Math.max(0, Math.min(100, Math.round(myPair.integrity)));
  const distRounded = myPair.distance.toFixed(1);
  const dangerLevel =
    myPair.tensionRatio >= 0.78
      ? 'danger'
      : myPair.tensionRatio >= 0.36
        ? 'warn'
        : 'safe';

  const statusLabel =
    dangerLevel === 'danger'
      ? 'خطر! شد مفرط'
      : dangerLevel === 'warn'
        ? 'تحذير! اقتربا'
        : 'آمن';

  const barColor =
    pct < 35
      ? 'bg-gradient-to-l from-red-500 to-rose-600'
      : pct < 68
        ? 'bg-gradient-to-l from-amber-400 to-orange-500'
        : 'bg-gradient-to-l from-emerald-400 to-teal-500';

  const tensionBarColor =
    dangerLevel === 'danger'
      ? 'bg-red-500'
      : dangerLevel === 'warn'
        ? 'bg-amber-400'
        : 'bg-sky-400';

  const pairColorCss = `#${myPair.colorHex.toString(16).padStart(6, '0')}`;
  const windActive = Math.abs(myPair.windX) >= 2.2;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex flex-col items-center gap-1.5 px-2.5 sm:top-16">
      {/* Main Compact Shared-Balloon Bar */}
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-slate-950/82 px-3 py-2 shadow-2xl backdrop-blur-md">
        {/* Both Linked Players Header */}
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-white mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-white/60 shadow"
              style={{ backgroundColor: pairColorCss }}
            />
            <Link2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">
              {myPair.playerBName
                ? `${myPair.playerAName} ↔ ${myPair.playerBName}`
                : `${myPair.playerAName} (تدريب فردي)`}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
              myPair.status === 'popped'
                ? 'bg-red-600 text-white'
                : myPair.status === 'finished'
                  ? 'bg-emerald-600 text-white'
                  : dangerLevel === 'danger'
                    ? 'bg-red-500/90 text-white animate-pulse'
                    : dangerLevel === 'warn'
                      ? 'bg-amber-500/90 text-slate-950'
                      : 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
            }`}
          >
            {myPair.status === 'popped'
              ? '💥 منفجر'
              : myPair.status === 'finished'
                ? `🏁 #${myPair.rank ?? 1}`
                : statusLabel}
          </span>
        </div>

        {/* Integrity Meter */}
        <div className="flex items-center gap-2 mb-1">
          <Heart className={`w-3.5 h-3.5 shrink-0 ${pct < 35 ? 'text-red-400 animate-pulse' : 'text-rose-400'}`} />
          <div className="flex-1 h-2.5 rounded-full bg-slate-800/90 overflow-hidden border border-white/10">
            <div
              className={`h-full transition-all duration-150 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[11px] font-black text-white w-9 text-left tabular-nums">
            {pct}%
          </span>
        </div>

        {/* Distance & Tension Meter (2-player only) */}
        {!myPair.isSoloPractice && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-300 shrink-0 tabular-nums">
              {distRounded}م / {SHARED_BALLOON_MAX_DIST}م
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${tensionBarColor}`}
                style={{
                  width: `${Math.max(4, Math.min(100, Math.round(myPair.tensionRatio * 100)))}%`,
                }}
              />
            </div>
            <span className="text-[9px] text-slate-400 shrink-0 tabular-nums">
              آمن ≤ {SHARED_BALLOON_SAFE_DIST}م
            </span>
          </div>
        )}
      </div>

      {/* Partner Fall / Rescue Alert */}
      {myPair.status === 'active' && myPair.partnerFallWarning && (
        <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/90 bg-red-950/90 px-3 py-1 text-xs font-extrabold text-amber-200 shadow-lg animate-pulse">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            {myPair.fallingPlayerId === selfPlayerId
              ? 'أنت تتدلى بالحبل! اطلب من شريكك السحب!'
              : 'شريكك سقط! اسحبه للأعلى أو اقترب منه!'}
          </span>
        </div>
      )}

      {/* Strong Crosswind Indicator */}
      {myPair.status === 'active' && windActive && (
        <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-950/80 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
          <Wind className="w-3.5 h-3.5" />
          <span>رياح جانبية تدفع البالون {myPair.windX > 0 ? '→' : '←'}</span>
        </div>
      )}

      {/* Cooperative Gate Push Progress */}
      {myPair.status === 'active' && activeGate && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/70 bg-slate-900/90 px-3 py-1 text-[11px] font-bold text-amber-200">
          <span>دفع البوابة التعاونية ({activeGate.pusherIds.length}/2)</span>
          <div className="w-20 h-2 rounded-full bg-slate-700 overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-100"
              style={{ width: `${Math.round(activeGate.openRatio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Dual Pop Elimination Banner */}
      {myPair.status === 'popped' && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-400/90 bg-red-950/92 px-4 py-2 text-sm font-black text-white shadow-2xl">
          <XCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span>
            انفجر البالون! أُقصي اللاعبان معاً
            {myPair.popReasonAr ? ` — ${myPair.popReasonAr}` : ''}
          </span>
        </div>
      )}

      {/* Finished Intact Banner */}
      {myPair.status === 'finished' && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/90 bg-emerald-950/92 px-4 py-2 text-sm font-black text-emerald-100 shadow-2xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
          <span>
            رائع! وصل البالون المشترك سليماً (المركز #{myPair.rank ?? 1})
          </span>
        </div>
      )}
    </div>
  );
}
