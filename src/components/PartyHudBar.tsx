import { Bomb, Crown, EyeOff, Flame, Flag, Shield, Trophy, Timer } from 'lucide-react';
import { PARTY_MODE_META, type PartyMatchState } from '../game/partyTypes.ts';
import type { TeamId } from '../game/types.ts';

interface PartyHudBarProps {
  partyState: PartyMatchState;
  selfPlayerId: string | null;
  selfTeamId?: TeamId | null;
  totalPlayers: number;
  language?: 'ar' | 'en';
  onToggleHide?: () => void;
}

function fmtSec(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function PartyHudBar({
  partyState,
  selfPlayerId,
  selfTeamId,
  totalPlayers,
  language = 'ar',
  onToggleHide,
}: PartyHudBarProps) {
  const meta = PARTY_MODE_META[partyState.mode];
  const isEn = language === 'en';
  const myId = selfPlayerId ?? 'solo_hero';
  const myScore = partyState.playerScores[myId] ?? 0;
  const isEliminated = partyState.eliminatedIds.includes(myId);
  const isCaught = partyState.caughtIds.includes(myId);
  const isMonster = partyState.monsterId === myId;
  const isHidden = partyState.hiddenIds.includes(myId);
  const hasBomb = partyState.bombHolderId === myId;
  const bombSec = partyState.bombEndsAt
    ? Math.max(0, Math.ceil((partyState.bombEndsAt - Date.now()) / 1000))
    : null;
  const aliveCount = Math.max(0, totalPlayers - partyState.eliminatedIds.length);
  const uncaughtCount = Math.max(0, totalPlayers - 1 - partyState.caughtIds.length);

  return (
    <div className="pointer-events-none flex flex-col items-center gap-1.5 mt-1.5 px-3">
      {/* Main Compact Score / Timer Strip */}
      <div className="hud-arena rounded-2xl px-3.5 py-1.5 border border-slate-500/50 flex items-center gap-3 flex-wrap justify-center">
        <div className="flex items-center gap-1.5 text-amber-300 text-xs font-extrabold">
          <Trophy className="w-3.5 h-3.5" />
          <span>{isEn ? meta.nameEn : meta.nameAr}</span>
        </div>

        <div className="h-4 w-px bg-slate-600/80" />

        <div className="flex items-center gap-1 text-white font-display font-extrabold text-sm tabular-nums">
          <Timer className="w-3.5 h-3.5 text-cyan-300" />
          <span>{fmtSec(partyState.timeRemainingMs)}</span>
        </div>

        {(partyState.mode === 'team_war' || partyState.mode === 'giant_soccer') && (
          <>
            <div className="h-4 w-px bg-slate-600/80" />
            <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
              <span className="px-2 py-0.5 rounded-lg bg-blue-600/85 text-white border border-blue-300/40">
                {isEn ? 'Blue' : 'الأزرق'}: {partyState.teamScores.teamA}
              </span>
              <span className="text-slate-300">-</span>
              <span className="px-2 py-0.5 rounded-lg bg-orange-600/85 text-white border border-orange-300/40">
                {isEn ? 'Orange' : 'البرتقالي'}: {partyState.teamScores.teamB}
              </span>
            </div>
          </>
        )}

        {partyState.mode === 'floor_is_lava' && (
          <>
            <div className="h-4 w-px bg-slate-600/80" />
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-300 tabular-nums">
              <Flame className="w-3.5 h-3.5" />
              <span>
                {isEn ? `Wave ${partyState.lavaWave}` : `الموجة ${partyState.lavaWave}`} ·{' '}
                {isEn ? `${aliveCount} alive` : `${aliveCount} ناجٍ`}
              </span>
            </div>
          </>
        )}

        {partyState.mode === 'monster_hide_seek' && (
          <>
            <div className="h-4 w-px bg-slate-600/80" />
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-violet-200 tabular-nums">
              <Shield className="w-3.5 h-3.5" />
              <span>
                {isMonster
                  ? isEn ? 'You are the MONSTER!' : 'أنت الوحش! أمسك بالجميع'
                  : isCaught
                  ? isEn ? 'CAUGHT' : 'تم الإمساك بك!'
                  : isHidden
                  ? isEn ? 'HIDDEN' : 'مختبئ!'
                  : isEn ? `${uncaughtCount} hiding` : `${uncaughtCount} يختبئون`}
              </span>
            </div>
          </>
        )}

        {partyState.mode === 'hot_bomb' && (
          <>
            <div className="h-4 w-px bg-slate-600/80" />
            <div
              className={`flex items-center gap-1.5 text-xs font-extrabold tabular-nums ${
                hasBomb ? 'text-rose-300 animate-pulse' : 'text-amber-200'
              }`}
            >
              <Bomb className="w-3.5 h-3.5" />
              <span>
                {hasBomb
                  ? isEn ? `PASS THE BOMB! ${bombSec ?? 0}s` : `مرّر القنبلة! ${bombSec ?? 0}ث`
                  : isEn ? `Bomb: ${bombSec ?? 0}s · ${aliveCount} alive` : `القنبلة: ${bombSec ?? 0}ث · ${aliveCount} ناجٍ`}
              </span>
            </div>
          </>
        )}

        {partyState.mode === 'treasure_hunt' && (
          <>
            <div className="h-4 w-px bg-slate-600/80" />
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 tabular-nums">
              <Crown className="w-3.5 h-3.5" />
              <span>{isEn ? `Score: ${myScore}` : `نقاطك: ${myScore}`}</span>
            </div>
          </>
        )}
      </div>

      {/* Role / Live Status Pill */}
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {selfTeamId && (partyState.mode === 'team_war' || partyState.mode === 'giant_soccer') && (
          <div
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white border flex items-center gap-1 ${
              selfTeamId === 'teamA'
                ? 'bg-blue-700/85 border-blue-300/60'
                : 'bg-orange-700/85 border-orange-300/60'
            }`}
          >
            <Flag className="w-3 h-3" />
            <span>
              {selfTeamId === 'teamA'
                ? isEn ? 'Blue Team' : 'فريقك: الأزرق'
                : isEn ? 'Orange Team' : 'فريقك: البرتقالي'}
            </span>
          </div>
        )}

        {isEliminated && (
          <div className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-rose-700/90 text-white border border-rose-300/60">
            {isEn ? 'ELIMINATED — Spectating' : 'تم إقصاؤك — تشاهد الجولة'}
          </div>
        )}

        <div className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#0b1633]/85 text-slate-100 border border-slate-600/60 max-w-md text-center">
          {partyState.statusTextAr}
        </div>

        {partyState.mode === 'monster_hide_seek' && !isMonster && !isCaught && onToggleHide && (
          <button
            type="button"
            onClick={onToggleHide}
            className={`pointer-events-auto btn-arena px-3 py-1 rounded-xl text-[11px] font-extrabold border flex items-center gap-1 ${
              isHidden
                ? 'bg-emerald-600 text-white border-emerald-200'
                : 'bg-violet-700 text-white border-violet-300'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>{isHidden ? (isEn ? 'Stop Hiding' : 'الخروج من الاختباء') : isEn ? 'Hide' : 'اختباء'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
