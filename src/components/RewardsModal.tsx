import { Check, Coins, Gift, Sparkles, Star, Trophy, X } from 'lucide-react';
import { getUiText } from '../game/i18n.ts';
import {
  DAILY_STREAK_COINS,
  MILESTONE_REWARDS,
  getDailyRewardStatus,
  getLevelInfo,
  type PlayerProfile,
} from '../game/profile.ts';
import type { AppLanguage } from '../game/types.ts';

interface RewardsModalProps {
  profile: PlayerProfile;
  language: AppLanguage;
  onClaimDaily: () => void;
  onClaimMilestone: (milestoneId: string) => void;
  onClose: () => void;
}

export function RewardsModal({
  profile,
  language,
  onClaimDaily,
  onClaimMilestone,
  onClose,
}: RewardsModalProps) {
  const t = getUiText(language);
  const isEn = language === 'en';
  const daily = getDailyRewardStatus(profile);
  const levelInfo = getLevelInfo(profile.xp);
  const claimedSet = new Set(profile.claimedMilestones ?? []);

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/84 p-2 sm:p-3"
    >
      <div className="panel-arena modal-card w-full max-w-4xl rounded-3xl p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#d97706] border-2 border-[#78350f] flex items-center justify-center text-white shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white leading-tight truncate">
                {t.rewardsTitle}
              </h2>
              <p className="text-[11px] text-slate-300 font-bold tabular-nums">
                {t.levelShort} {levelInfo.level} · {t.xpLabel}: {levelInfo.currentXp}/
                {levelInfo.nextLevelXp}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#071026] border-2 border-amber-400/70 text-amber-300 text-sm font-extrabold tabular-nums">
              <Coins className="w-4 h-4" />
              <span>{profile.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="btn-arena flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="menu-scroll flex-1 min-h-0 space-y-3 pr-0.5">
          {/* XP Progress Bar */}
          <div className="rounded-2xl bg-[#071026] border border-sky-500/35 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-sky-300 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {t.levelShort} {levelInfo.level}
              </span>
              <span className="text-slate-300 tabular-nums">{levelInfo.progressPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-amber-400 via-orange-400 to-sky-400 transition-all duration-300"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>

          {/* 7-Day Daily Streak Bonus */}
          <section className="rounded-2xl bg-[#0b1633] border-2 border-amber-400/50 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-display text-sm sm:text-base font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>{t.dailyTitle}</span>
                </h3>
                <p className="text-[11px] text-slate-300">{t.dailySubtitle}</p>
              </div>
              <button
                type="button"
                disabled={!daily.canClaim}
                onClick={onClaimDaily}
                className={`btn-arena flex items-center gap-1.5 px-4 h-10 rounded-xl font-display font-extrabold text-xs sm:text-sm border-2 whitespace-nowrap ${
                  daily.canClaim
                    ? 'bg-[#059669] border-[#022c22] text-white shadow-[0_3px_0_#022c22]'
                    : 'bg-slate-800 border-slate-600 text-slate-400 cursor-default'
                }`}
              >
                {daily.canClaim ? (
                  <>
                    <Coins className="w-4 h-4 text-amber-300" />
                    <span className="tabular-nums">
                      {t.claim} +{daily.rewardCoins}
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>{t.comeBackTomorrow}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {DAILY_STREAK_COINS.map((amt, idx) => {
                const dayNum = idx + 1;
                const isDone = daily.canClaim
                  ? dayNum < daily.nextStreakDay
                  : dayNum <= daily.nextStreakDay;
                const isToday = daily.canClaim && dayNum === daily.nextStreakDay;
                return (
                  <div
                    key={dayNum}
                    className={`rounded-xl border-2 px-1 py-2 text-center flex flex-col items-center gap-0.5 ${
                      isToday
                        ? 'bg-amber-500/20 border-amber-300 text-amber-200'
                        : isDone
                        ? 'bg-emerald-900/40 border-emerald-500/60 text-emerald-200'
                        : 'bg-[#071026] border-slate-700 text-slate-400'
                    }`}
                  >
                    <span className="text-[9px] sm:text-[10px] font-bold">
                      {t.dayPrefix} {dayNum}
                    </span>
                    <span className="text-[11px] sm:text-xs font-extrabold tabular-nums">
                      {amt}
                    </span>
                    {isDone && <Check className="w-3 h-3 text-emerald-400" />}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Milestones Grid */}
          <section className="space-y-2">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>{t.milestonesTitle}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {MILESTONE_REWARDS.map((m) => {
                const progress = m.getProgress(profile);
                const clamped = Math.min(progress, m.target);
                const pct = Math.round((clamped / m.target) * 100);
                const claimed = claimedSet.has(m.id);
                const ready = !claimed && progress >= m.target;
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2.5 ${
                      ready
                        ? 'bg-[#122a52] border-amber-400/80'
                        : claimed
                        ? 'bg-[#071026]/70 border-emerald-600/40'
                        : 'bg-[#071026] border-slate-700/80'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs sm:text-sm font-extrabold text-white truncate">
                          {isEn ? m.titleEn : m.titleAr}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 truncate">
                        {isEn ? m.descEn : m.descAr}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              claimed ? 'bg-emerald-400' : ready ? 'bg-amber-400' : 'bg-sky-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-300 tabular-nums shrink-0">
                          {clamped}/{m.target}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onClaimMilestone(m.id)}
                      className={`btn-arena shrink-0 px-3 h-9 rounded-xl text-[11px] font-extrabold border whitespace-nowrap tabular-nums flex items-center gap-1 ${
                        claimed
                          ? 'bg-emerald-900/50 border-emerald-500/40 text-emerald-300 cursor-default'
                          : ready
                          ? 'bg-[#d97706] border-amber-200 text-white shadow-[0_2px_0_#78350f]'
                          : 'bg-slate-800 border-slate-600 text-slate-300 cursor-default'
                      }`}
                    >
                      {claimed ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.claimed}</span>
                        </>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5 text-amber-200" />
                          <span>+{m.coins}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
