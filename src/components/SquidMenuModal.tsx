import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Crown,
  Play,
  Radio,
  ShieldAlert,
  Trophy,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import {
  SQUID_PRIZE_COINS_BASE,
  SQUID_PRIZE_XP_BASE,
  SQUID_ROUNDS,
  type SquidRoundMeta,
  type SquidStageId,
} from '../game/squidTypes.ts';
import { getStageArt } from '../game/stageArt.ts';
import type { AppLanguage } from '../game/types.ts';

interface SquidMenuModalProps {
  open: boolean;
  language?: AppLanguage;
  onClose: () => void;
  onStartSolo: (startAtRound?: number, singleRound?: boolean) => void;
  onCreateOnlineRoom: (stageId?: SquidStageId) => void;
  onCreateLanRoom: (stageId?: SquidStageId) => void;
  onOpenJoinRoom: () => void;
}

export const SquidMenuModal: React.FC<SquidMenuModalProps> = ({
  open,
  language = 'ar',
  onClose,
  onStartSolo,
  onCreateOnlineRoom,
  onCreateLanRoom,
  onOpenJoinRoom,
}) => {
  const [rulesRound, setRulesRound] = useState<SquidRoundMeta | null>(null);

  if (!open) return null;
  const isEn = language === 'en';

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="modal-backdrop absolute inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-2 sm:p-3"
    >
      <div className="modal-card relative flex w-full max-w-6xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400/55 bg-gradient-to-br from-[#0b132b] via-[#101c3a] to-[#082f2d] shadow-2xl">
        {/* Top Championship Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-950/65 px-3 py-2 sm:px-5 sm:py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-amber-300/60 bg-gradient-to-br from-amber-400/25 to-pink-600/25 shadow-inner sm:h-10 sm:w-10">
              <Trophy className="h-5 w-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black tracking-wide text-white truncate">
                {isEn ? '🏆 Championship — Squid Challenge' : '🏆 بطولة — تحدي البقاء'}
              </h2>
              <p className="text-[10px] sm:text-xs font-medium text-teal-200/90 truncate">
                {isEn
                  ? `Play any of the ${SQUID_ROUNDS.length} maps independently (Solo / Online / LAN), or enter the full elimination championship`
                  : `العب أي ماب من ${SQUID_ROUNDS.length} ماب بشكل مستقل (فردي / Online / LAN) أو ادخل البطولة الكاملة بنظام الإقصاء`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'إغلاق'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-800 text-slate-200 transition hover:border-pink-400 hover:bg-pink-600/30 hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="menu-scroll flex-1 min-h-0 space-y-3 p-2.5 sm:space-y-4 sm:p-4">
          {/* Full Tournament Hero Banner */}
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-pink-500/60 bg-gradient-to-l from-pink-950/75 via-slate-900/90 to-teal-950/80 p-3.5 shadow-xl lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-black text-slate-950">
                  <Crown className="h-3.5 w-3.5" />
                  {isEn ? `${SQUID_ROUNDS.length} MAPS • ELIMINATION` : `${SQUID_ROUNDS.length} جولات • نظام إقصاء`}
                </span>
                <span className="rounded-lg border border-amber-300/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  {isEn
                    ? `Prize: ${SQUID_PRIZE_COINS_BASE}+ Coins & ${SQUID_PRIZE_XP_BASE} XP`
                    : `الجائزة: +${SQUID_PRIZE_COINS_BASE} عملة و ${SQUID_PRIZE_XP_BASE} XP`}
                </span>
              </div>
              <h3 className="text-base font-black text-white sm:text-lg">
                {isEn ? 'Start Full Championship' : 'ابدأ البطولة الكاملة'}
              </h3>
              <p className="text-[11px] leading-relaxed text-slate-200/90 sm:text-xs">
                {isEn
                  ? `All ${SQUID_ROUNDS.length} challenges in order including Cannon Arena & new skill games with real elimination and zero fake bots.`
                  : `خوض جميع التحديات (${SQUID_ROUNDS.length}) بالترتيب شاملة ساحة المدافع الضخمة والألعاب الجديدة مع إقصاء حقيقي وبدون لاعبين وهميين.`}
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => onCreateOnlineRoom('squid_dorm')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-300/60 bg-gradient-to-l from-pink-600 to-rose-600 px-3.5 py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.97] sm:text-sm"
              >
                <Radio className="h-4 w-4 shrink-0" />
                <span>{isEn ? 'Online (1-12)' : 'بطولة Online'}</span>
              </button>

              <button
                type="button"
                onClick={() => onCreateLanRoom('squid_dorm')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-teal-300/60 bg-gradient-to-l from-teal-600 to-emerald-600 px-3.5 py-2.5 text-xs font-black text-white shadow-lg transition hover:brightness-110 active:scale-[0.97] sm:text-sm"
              >
                <Wifi className="h-4 w-4 shrink-0" />
                <span>{isEn ? 'LAN / Hotspot' : 'بطولة LAN'}</span>
              </button>

              <button
                type="button"
                onClick={() => onStartSolo(0, false)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/70 bg-gradient-to-l from-amber-500 to-orange-500 px-3.5 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.97] sm:text-sm"
              >
                <Play className="h-4 w-4 shrink-0 fill-current" />
                <span>{isEn ? 'Solo Run' : 'لعب فردي'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenJoinRoom}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-slate-800/95 px-3 py-2.5 text-xs font-bold text-white transition hover:border-teal-400 hover:bg-slate-700 active:scale-[0.97] sm:text-sm"
              >
                <Users className="h-4 w-4 shrink-0 text-teal-300" />
                <span>{isEn ? 'Join Code' : 'انضمام برمز'}</span>
              </button>
            </div>
          </div>

          {/* Section Title */}
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h3 className="text-sm font-black text-amber-300 sm:text-base">
              {isEn
                ? 'Individual Tournament Maps (Standalone Play)'
                : 'مابات البطولة (لعب مستقل بدون التأثير على البطولة الكاملة)'}
            </h3>
            <span className="hidden items-center gap-1 text-[11px] font-semibold text-slate-300 sm:inline-flex">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
              {isEn ? 'LAN supports up to 8 players' : 'شبكة LAN تدعم حتى 8 لاعبين'}
            </span>
          </div>

          {/* 6 Real-Thumbnail Map Cards Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SQUID_ROUNDS.map((round) => {
              const art = getStageArt(round.stageId);
              const playerLabel = isEn
                ? `${round.minPlayers}-${round.maxPlayers} Players`
                : `${round.minPlayers}–${round.maxPlayers} لاعب`;

              return (
                <div
                  key={round.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900/90 shadow-lg transition hover:border-amber-300/65"
                  style={{ borderTopWidth: 3, borderTopColor: round.accentColor }}
                >
                  {/* Thumbnail Area */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
                    <img
                      src={art}
                      alt={isEn ? round.nameEn : round.nameAr}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                    {/* Top Badges */}
                    <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="rounded-lg px-2 py-0.5 text-[11px] font-black text-slate-950 shadow"
                          style={{ backgroundColor: round.accentColor }}
                        >
                          {isEn ? `Map ${round.index + 1}` : `الماب ${round.index + 1}`}
                        </span>
                        {round.isNew && (
                          <span className="rounded-lg bg-gradient-to-l from-amber-400 to-orange-500 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shadow">
                            {isEn ? 'NEW' : 'جديد'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-slate-100 backdrop-blur-sm">
                          <Users className="h-3 w-3 text-teal-300" />
                          {playerLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-slate-100 backdrop-blur-sm">
                          <Clock className="h-3 w-3 text-amber-300" />
                          {round.durationSec}s
                        </span>
                      </div>
                    </div>

                    {/* Bottom Title Over Image */}
                    <div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between gap-2">
                      <h4 className="text-sm font-black text-white drop-shadow sm:text-base">
                        {isEn ? round.nameEn : round.nameAr}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setRulesRound(round)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/25 bg-slate-950/85 px-2 py-1 text-[10px] font-bold text-amber-200 transition hover:border-amber-300 hover:bg-slate-800 active:scale-95"
                      >
                        <BookOpen className="h-3 w-3" />
                        <span>{isEn ? 'Rules' : 'القوانين'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-2.5 sm:p-3">
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                      {isEn ? round.shortDescEn : round.shortDescAr}
                    </p>

                    {/* Independent Play Buttons */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartSolo(round.index, true)}
                        className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-amber-300/60 bg-gradient-to-l from-amber-500 to-orange-500 py-2 text-xs font-black text-slate-950 transition hover:brightness-110 active:scale-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{isEn ? 'Play' : 'العب'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCreateOnlineRoom(round.stageId)}
                        className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-pink-400/50 bg-pink-600/85 py-2 text-[11px] font-bold text-white transition hover:bg-pink-500 active:scale-95"
                      >
                        <Radio className="h-3.5 w-3.5" />
                        <span>Online</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCreateLanRoom(round.stageId)}
                        className="col-span-1 flex items-center justify-center gap-1 rounded-xl border border-teal-400/50 bg-teal-600/85 py-2 text-[11px] font-bold text-white transition hover:bg-teal-500 active:scale-95"
                      >
                        <Wifi className="h-3.5 w-3.5" />
                        <span>LAN</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Rules Modal Overlay */}
        {rulesRound && (
          <div className="modal-backdrop absolute inset-0 z-[60] flex items-center justify-center bg-slate-950/82 p-2.5 sm:p-4 backdrop-blur-sm">
            <div className="modal-card flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-slate-900 shadow-2xl">
              <div className="relative h-28 sm:h-32 w-full shrink-0 overflow-hidden">
                <img
                  src={getStageArt(rulesRound.stageId)}
                  alt={isEn ? rulesRound.nameEn : rulesRound.nameAr}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
                <button
                  type="button"
                  onClick={() => setRulesRound(null)}
                  className="absolute end-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950/80 text-white hover:bg-pink-600"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-2 start-4">
                  <div className="text-xs font-bold text-amber-300">
                    {isEn
                      ? `Round ${rulesRound.index + 1} • ${rulesRound.minPlayers}-${rulesRound.maxPlayers} Players (LAN max ${rulesRound.lanMaxPlayers})`
                      : `الماب ${rulesRound.index + 1} • ${rulesRound.minPlayers}–${rulesRound.maxPlayers} لاعب (LAN حتى ${rulesRound.lanMaxPlayers})`}
                  </div>
                  <h4 className="text-lg font-black text-white">
                    {isEn ? rulesRound.nameEn : rulesRound.nameAr}
                  </h4>
                </div>
              </div>

              <div className="menu-scroll flex-1 min-h-0 space-y-3 p-3.5 sm:p-4">
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {(isEn ? rulesRound.rulesEn : rulesRound.rulesAr).map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: rulesRound.accentColor }}
                      />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-xl border border-teal-400/35 bg-teal-500/10 p-2.5 text-xs font-bold text-teal-200">
                  {isEn ? 'Win Condition: ' : 'شرط الفوز: '}
                  {isEn ? rulesRound.winConditionEn : rulesRound.winConditionAr}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const idx = rulesRound.index;
                      setRulesRound(null);
                      onStartSolo(idx, true);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 transition hover:brightness-110"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isEn ? 'Play Solo' : 'العب الآن'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = rulesRound.stageId;
                      setRulesRound(null);
                      onCreateOnlineRoom(id);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-pink-600 py-2.5 text-xs font-bold text-white transition hover:bg-pink-500"
                  >
                    <Radio className="h-4 w-4" />
                    <span>Online</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const id = rulesRound.stageId;
                      setRulesRound(null);
                      onCreateLanRoom(id);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white transition hover:bg-teal-500"
                  >
                    <Wifi className="h-4 w-4" />
                    <span>LAN</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
