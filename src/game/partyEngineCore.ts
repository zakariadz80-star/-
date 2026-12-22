import type { TeamId } from './types.ts';
import {
  CHEST_POINTS,
  PARTY_MODE_META,
  TREASURE_SPAWN_POINTS,
  type PartyActionPayload,
  type PartyChestState,
  type PartyMatchState,
  type PartyModeId,
} from './partyTypes.ts';

export interface PartyParticipant {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  teamId?: TeamId | null;
  connected: boolean;
}

const TEAM_WAR_TARGET_SCORE = 100;
const TEAM_WAR_ZONE_RADIUS = 7.8;
const SOCCER_HALF_W = 20.5;
const SOCCER_HALF_L = 28.5;
const SOCCER_GOAL_HALF_W = 6.2;
const SOCCER_BALL_RADIUS = 1.9;
const BOMB_ROUND_DURATIONS_MS = [16000, 14000, 12000, 10000];
const PASS_COOLDOWN_MS = 1200;
const TAG_RANGE = 3.2;
const CHEST_RANGE = 3.1;
const CHEST_RESPAWN_MS = 7500;
const LAVA_START_Y = -3.4;
const LAVA_MAX_Y = 12.2;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function cloneState(s: PartyMatchState): PartyMatchState {
  return {
    ...s,
    teamScores: { ...s.teamScores },
    playerScores: { ...s.playerScores },
    eliminatedIds: [...s.eliminatedIds],
    caughtIds: [...s.caughtIds],
    hiddenIds: [...s.hiddenIds],
    chests: s.chests.map((c) => ({ ...c })),
    ball: s.ball ? { ...s.ball } : null,
    winnerPlayerIds: [...s.winnerPlayerIds],
  };
}

/**
 * Shared server-authoritative party mode engine used identically by both
 * Online (server.ts) and LAN/Hotspot (lanServerCore.ts), and reusable for Solo practice.
 */
export class PartyMatchEngine {
  public state: PartyMatchState;
  private chestRespawnAt = new Map<string, number>();
  private lastPassAt = 0;
  private lastTagAt = new Map<string, number>();
  private lastKickAt = new Map<string, number>();
  private startedAtMs: number;
  private lastTickMs: number;
  private goalResetAtMs: number | null = null;
  private accumulatorTeamA = 0;
  private accumulatorTeamB = 0;

  constructor(mode: PartyModeId, participants: PartyParticipant[], nowMs = Date.now()) {
    this.startedAtMs = nowMs;
    this.lastTickMs = nowMs;
    const durationMs = PARTY_MODE_META[mode].defaultDurationSec * 1000;
    const connected = participants.filter((p) => p.connected);
    const activeList = connected.length > 0 ? connected : participants;

    const initialChests: PartyChestState[] =
      mode === 'treasure_hunt'
        ? TREASURE_SPAWN_POINTS.map((sp, i) => ({
            id: `chest_${i}`,
            x: sp.x,
            y: sp.y,
            z: sp.z,
            rarity: sp.rarity,
            points: CHEST_POINTS[sp.rarity],
            collected: false,
          }))
        : [];

    const playerScores: Record<string, number> = {};
    for (const p of activeList) playerScores[p.id] = 0;

    const monsterId =
      mode === 'monster_hide_seek' && activeList.length > 0
        ? activeList[Math.floor(Math.random() * activeList.length)].id
        : null;

    const bombHolderId =
      mode === 'hot_bomb' && activeList.length > 0
        ? activeList[Math.floor(Math.random() * activeList.length)].id
        : null;

    const bombEndsAt = mode === 'hot_bomb' && bombHolderId ? nowMs + BOMB_ROUND_DURATIONS_MS[0] : null;

    this.state = {
      mode,
      timeRemainingMs: durationMs,
      durationMs,
      teamScores: { teamA: 0, teamB: 0 },
      playerScores,
      zoneOwner: null,
      zoneProgress: 0,
      zoneTeamACount: 0,
      zoneTeamBCount: 0,
      lavaY: LAVA_START_Y,
      lavaWave: 1,
      eliminatedIds: [],
      monsterId,
      caughtIds: [],
      hiddenIds: [],
      bombHolderId,
      bombEndsAt,
      bombRound: 1,
      chests: initialChests,
      ball:
        mode === 'giant_soccer'
          ? { x: 0, y: SOCCER_BALL_RADIUS + 0.1, z: 0, vx: 0, vy: 0, vz: 0, lastTouchTeam: null }
          : null,
      lastGoalTeam: null,
      lastGoalAt: null,
      ended: false,
      winnerTeamId: null,
      winnerPlayerIds: [],
      statusTextAr: PARTY_MODE_META[mode].objectiveAr,
    };
  }

  public getSnapshot(): PartyMatchState {
    return cloneState(this.state);
  }

  public step(participants: PartyParticipant[], nowMs = Date.now()): { endedNow: boolean; goalScored: boolean } {
    if (this.state.ended) return { endedNow: false, goalScored: false };
    const dtMs = clamp(nowMs - this.lastTickMs, 0, 250);
    const dt = dtMs / 1000;
    this.lastTickMs = nowMs;

    this.state.timeRemainingMs = Math.max(0, this.state.durationMs - (nowMs - this.startedAtMs));
    const connected = participants.filter((p) => p.connected);
    let goalScored = false;

    switch (this.state.mode) {
      case 'team_war':
        this.stepTeamWar(connected, dt);
        break;
      case 'floor_is_lava':
        this.stepFloorIsLava(connected, nowMs);
        break;
      case 'monster_hide_seek':
        this.stepHideAndSeek(connected);
        break;
      case 'hot_bomb':
        this.stepHotBomb(connected, nowMs);
        break;
      case 'treasure_hunt':
        this.stepTreasureHunt(nowMs);
        break;
      case 'giant_soccer':
        goalScored = this.stepGiantSoccer(connected, dt, nowMs);
        break;
    }

    if (!this.state.ended && this.state.timeRemainingMs <= 0) {
      this.finishByTimer(connected);
    }

    return { endedNow: this.state.ended, goalScored };
  }

  public handleAction(
    actorId: string,
    payload: PartyActionPayload,
    participants: PartyParticipant[],
    nowMs = Date.now()
  ): boolean {
    if (this.state.ended) return false;
    const actor = participants.find((p) => p.id === actorId);
    if (!actor) return false;

    switch (payload.action) {
      case 'tag': {
        if (this.state.mode === 'monster_hide_seek') {
          if (actor.id !== this.state.monsterId) return false;
          const last = this.lastTagAt.get(actor.id) ?? 0;
          if (nowMs - last < 300) return false;
          const target = participants.find(
            (p) =>
              p.id === payload.targetPlayerId &&
              p.id !== actor.id &&
              p.connected &&
              !this.state.caughtIds.includes(p.id)
          );
          if (!target) return false;
          const dist = Math.hypot(actor.x - target.x, actor.z - target.z);
          if (dist > TAG_RANGE + 1.2) return false;
          this.lastTagAt.set(actor.id, nowMs);
          this.state.caughtIds.push(target.id);
          this.state.hiddenIds = this.state.hiddenIds.filter((id) => id !== target.id);
          this.state.playerScores[actor.id] = (this.state.playerScores[actor.id] ?? 0) + 20;
          this.state.statusTextAr = `الوحش أمسك بـ ${target.name}!`;
          this.stepHideAndSeek(participants.filter((p) => p.connected));
          return true;
        }
        if (this.state.mode === 'hot_bomb') {
          if (actor.id !== this.state.bombHolderId) return false;
          if (nowMs - this.lastPassAt < PASS_COOLDOWN_MS) return false;
          if (this.state.eliminatedIds.includes(actor.id)) return false;
          const target = participants.find(
            (p) =>
              p.id === payload.targetPlayerId &&
              p.id !== actor.id &&
              p.connected &&
              !this.state.eliminatedIds.includes(p.id)
          );
          if (!target) return false;
          const dist = Math.hypot(actor.x - target.x, actor.z - target.z);
          if (dist > TAG_RANGE + 1.4) return false;
          this.lastPassAt = nowMs;
          this.state.bombHolderId = target.id;
          this.state.statusTextAr = `انتقلت القنبلة إلى ${target.name}!`;
          return true;
        }
        return false;
      }

      case 'hide_toggle': {
        if (this.state.mode !== 'monster_hide_seek') return false;
        if (actor.id === this.state.monsterId) return false;
        if (this.state.caughtIds.includes(actor.id)) return false;
        if (payload.hidden) {
          if (!this.state.hiddenIds.includes(actor.id)) {
            this.state.hiddenIds.push(actor.id);
          }
        } else {
          this.state.hiddenIds = this.state.hiddenIds.filter((id) => id !== actor.id);
        }
        return true;
      }

      case 'collect_chest': {
        if (this.state.mode !== 'treasure_hunt') return false;
        const chest = this.state.chests.find((c) => c.id === payload.chestId && !c.collected);
        if (!chest) return false;
        const dist = Math.hypot(actor.x - chest.x, actor.z - chest.z);
        if (dist > CHEST_RANGE + 1.8) return false;
        chest.collected = true;
        this.chestRespawnAt.set(chest.id, nowMs + CHEST_RESPAWN_MS);
        this.state.playerScores[actor.id] = (this.state.playerScores[actor.id] ?? 0) + chest.points;
        this.state.statusTextAr = `${actor.name} جمع كنزاً (+${chest.points})`;
        return true;
      }

      case 'kick_ball': {
        if (this.state.mode !== 'giant_soccer' || !this.state.ball) return false;
        const last = this.lastKickAt.get(actor.id) ?? 0;
        if (nowMs - last < 160) return false;
        const dist = Math.hypot(actor.x - this.state.ball.x, actor.z - this.state.ball.z);
        if (dist > SOCCER_BALL_RADIUS + 3.4) return false;
        this.lastKickAt.set(actor.id, nowMs);
        const rawDx = Number.isFinite(payload.dirX) ? payload.dirX : this.state.ball.x - actor.x;
        const rawDz = Number.isFinite(payload.dirZ) ? payload.dirZ : this.state.ball.z - actor.z;
        const len = Math.hypot(rawDx, rawDz) || 1;
        const power = clamp(typeof payload.power === 'number' && Number.isFinite(payload.power) ? payload.power : 1.0, 0.5, 1.8);
        this.state.ball.vx = clamp(this.state.ball.vx * 0.35 + (rawDx / len) * 18.5 * power, -26, 26);
        this.state.ball.vz = clamp(this.state.ball.vz * 0.35 + (rawDz / len) * 18.5 * power, -28, 28);
        this.state.ball.vy = Math.max(this.state.ball.vy, 4.2 + power * 2.2);
        this.state.ball.lastTouchTeam = actor.teamId ?? null;
        return true;
      }

      case 'lava_eliminated': {
        if (this.state.mode !== 'floor_is_lava') return false;
        if (this.state.eliminatedIds.includes(actor.id)) return false;
        this.state.eliminatedIds.push(actor.id);
        this.state.statusTextAr = `${actor.name} سقط في الحمم!`;
        this.checkLavaEnd(participants.filter((p) => p.connected));
        return true;
      }
    }
    return false;
  }

  private stepTeamWar(connected: PartyParticipant[], dt: number): void {
    let a = 0;
    let b = 0;
    for (const p of connected) {
      const dist = Math.hypot(p.x, p.z);
      if (dist <= TEAM_WAR_ZONE_RADIUS && p.y >= -1.0 && p.y <= 5.0) {
        if (p.teamId === 'teamA') a++;
        else if (p.teamId === 'teamB') b++;
      }
    }
    this.state.zoneTeamACount = a;
    this.state.zoneTeamBCount = b;

    if (a > 0 && b > 0) {
      this.state.zoneOwner = 'contested';
      this.state.statusTextAr = 'المنطقة متنازع عليها! ادفعوا الخصم للخارج';
      return;
    }

    if (a > 0) {
      this.state.zoneOwner = 'teamA';
      this.accumulatorTeamA += dt * (4.2 + Math.min(a - 1, 3) * 1.4);
      const gain = Math.floor(this.accumulatorTeamA);
      if (gain > 0) {
        this.accumulatorTeamA -= gain;
        this.state.teamScores.teamA = Math.min(TEAM_WAR_TARGET_SCORE, this.state.teamScores.teamA + gain);
      }
      this.state.zoneProgress = this.state.teamScores.teamA;
      this.state.statusTextAr = `الأزرق يسيطر! (${this.state.teamScores.teamA}/${TEAM_WAR_TARGET_SCORE})`;
    } else if (b > 0) {
      this.state.zoneOwner = 'teamB';
      this.accumulatorTeamB += dt * (4.2 + Math.min(b - 1, 3) * 1.4);
      const gain = Math.floor(this.accumulatorTeamB);
      if (gain > 0) {
        this.accumulatorTeamB -= gain;
        this.state.teamScores.teamB = Math.min(TEAM_WAR_TARGET_SCORE, this.state.teamScores.teamB + gain);
      }
      this.state.zoneProgress = this.state.teamScores.teamB;
      this.state.statusTextAr = `البرتقالي يسيطر! (${this.state.teamScores.teamB}/${TEAM_WAR_TARGET_SCORE})`;
    } else {
      this.state.zoneOwner = null;
      this.state.statusTextAr = 'سيطروا على الدائرة الذهبية في وسط الساحة!';
    }

    if (this.state.teamScores.teamA >= TEAM_WAR_TARGET_SCORE) {
      this.state.ended = true;
      this.state.winnerTeamId = 'teamA';
      this.state.winnerPlayerIds = connected.filter((p) => p.teamId === 'teamA').map((p) => p.id);
      this.state.statusTextAr = 'فاز الفريق الأزرق بالسيطرة على الساحة!';
    } else if (this.state.teamScores.teamB >= TEAM_WAR_TARGET_SCORE) {
      this.state.ended = true;
      this.state.winnerTeamId = 'teamB';
      this.state.winnerPlayerIds = connected.filter((p) => p.teamId === 'teamB').map((p) => p.id);
      this.state.statusTextAr = 'فاز الفريق البرتقالي بالسيطرة على الساحة!';
    }
  }

  private stepFloorIsLava(connected: PartyParticipant[], nowMs: number): void {
    const elapsedRatio = clamp((nowMs - this.startedAtMs) / this.state.durationMs, 0, 1);
    // Smooth rising lava with 3 escalating waves
    const waveOffset = Math.sin(elapsedRatio * Math.PI * 10) * 0.25;
    this.state.lavaY = LAVA_START_Y + (LAVA_MAX_Y - LAVA_START_Y) * elapsedRatio + waveOffset;
    this.state.lavaWave = elapsedRatio < 0.34 ? 1 : elapsedRatio < 0.68 ? 2 : 3;

    // Server-side lava touch check
    for (const p of connected) {
      if (this.state.eliminatedIds.includes(p.id)) continue;
      if (p.y < this.state.lavaY - 0.15) {
        this.state.eliminatedIds.push(p.id);
        this.state.statusTextAr = `${p.name} احترق بالحمم!`;
      } else {
        this.state.playerScores[p.id] = Math.round((nowMs - this.startedAtMs) / 1000);
      }
    }

    this.checkLavaEnd(connected);
  }

  private checkLavaEnd(connected: PartyParticipant[]): void {
    if (connected.length === 0) return;
    const alive = connected.filter((p) => !this.state.eliminatedIds.includes(p.id));
    if (connected.length >= 2 && alive.length <= 1) {
      this.state.ended = true;
      this.state.winnerPlayerIds = alive.map((p) => p.id);
      this.state.statusTextAr = alive[0] ? `فاز ${alive[0].name} بالنجاة من الحمم!` : 'انتهت الجولة!';
    } else if (connected.length === 1 && alive.length === 0) {
      this.state.ended = true;
      this.state.winnerPlayerIds = [];
      this.state.statusTextAr = 'وصلت الحمم إليك! حاول الصعود أسرع';
    }
  }

  private stepHideAndSeek(connected: PartyParticipant[]): void {
    if (!this.state.monsterId || !connected.some((p) => p.id === this.state.monsterId)) {
      if (connected.length > 0) {
        this.state.monsterId = connected[0].id;
      }
    }
    const hiders = connected.filter((p) => p.id !== this.state.monsterId);
    const uncaught = hiders.filter((p) => !this.state.caughtIds.includes(p.id));
    if (hiders.length >= 1 && uncaught.length === 0) {
      this.state.ended = true;
      this.state.winnerPlayerIds = this.state.monsterId ? [this.state.monsterId] : [];
      this.state.statusTextAr = 'فاز الوحش بإمساك جميع اللاعبين!';
    }
  }

  private stepHotBomb(connected: PartyParticipant[], nowMs: number): void {
    const alive = connected.filter((p) => !this.state.eliminatedIds.includes(p.id));
    if (connected.length >= 2 && alive.length <= 1) {
      this.state.ended = true;
      this.state.winnerPlayerIds = alive.map((p) => p.id);
      this.state.statusTextAr = alive[0] ? `الناجي الأخير: ${alive[0].name}!` : 'انتهت الجولة!';
      return;
    }
    if (alive.length === 0) {
      this.state.ended = true;
      this.state.winnerPlayerIds = [];
      this.state.statusTextAr = 'انتهت الجولة!';
      return;
    }
    if (!this.state.bombHolderId || !alive.some((p) => p.id === this.state.bombHolderId)) {
      this.state.bombHolderId = alive[0].id;
      const dur = BOMB_ROUND_DURATIONS_MS[Math.min(this.state.bombRound - 1, BOMB_ROUND_DURATIONS_MS.length - 1)];
      this.state.bombEndsAt = nowMs + dur;
    }

    if (this.state.bombEndsAt && nowMs >= this.state.bombEndsAt) {
      const victimId = this.state.bombHolderId;
      const victim = alive.find((p) => p.id === victimId);
      this.state.eliminatedIds.push(victimId);
      this.state.bombRound++;
      const remaining = connected.filter((p) => !this.state.eliminatedIds.includes(p.id));
      if (connected.length >= 2 && remaining.length <= 1) {
        this.state.bombHolderId = null;
        this.state.bombEndsAt = null;
        this.state.ended = true;
        this.state.winnerPlayerIds = remaining.map((p) => p.id);
        this.state.statusTextAr = remaining[0]
          ? `بوووم! فاز ${remaining[0].name}!`
          : `بوووم!`;
      } else if (remaining.length > 0) {
        const next = remaining[Math.floor(Math.random() * remaining.length)];
        this.state.bombHolderId = next.id;
        const dur = BOMB_ROUND_DURATIONS_MS[Math.min(this.state.bombRound - 1, BOMB_ROUND_DURATIONS_MS.length - 1)];
        this.state.bombEndsAt = nowMs + dur;
        this.state.statusTextAr = `بوووم! أُقصي ${victim?.name ?? 'لاعب'} — القنبلة مع ${next.name}!`;
      } else {
        this.state.bombHolderId = null;
        this.state.bombEndsAt = null;
        this.state.ended = true;
        this.state.winnerPlayerIds = [];
        this.state.statusTextAr = 'انفجرت القنبلة!';
      }
    }
  }

  private stepTreasureHunt(nowMs: number): void {
    for (const chest of this.state.chests) {
      if (chest.collected) {
        const respawnAt = this.chestRespawnAt.get(chest.id);
        if (respawnAt && nowMs >= respawnAt) {
          chest.collected = false;
          this.chestRespawnAt.delete(chest.id);
        }
      }
    }
  }

  private stepGiantSoccer(connected: PartyParticipant[], dt: number, nowMs: number): boolean {
    const ball = this.state.ball;
    if (!ball) return false;

    if (this.goalResetAtMs !== null) {
      if (nowMs >= this.goalResetAtMs) {
        this.goalResetAtMs = null;
        ball.x = 0;
        ball.y = SOCCER_BALL_RADIUS + 0.2;
        ball.z = 0;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        ball.lastTouchTeam = null;
        this.state.statusTextAr = 'انطلقت الكرة من منتصف الملعب!';
      }
      return false;
    }

    // Contact bump from players running close to ball
    for (const p of connected) {
      const dx = ball.x - p.x;
      const dz = ball.z - p.z;
      const dist = Math.hypot(dx, dz);
      const minDist = SOCCER_BALL_RADIUS + 0.9;
      if (dist > 0.01 && dist < minDist && Math.abs(ball.y - (p.y + 1.1)) < 2.9) {
        const nx = dx / dist;
        const nz = dz / dist;
        ball.x = p.x + nx * minDist;
        ball.z = p.z + nz * minDist;
        ball.vx = clamp(ball.vx + nx * 7.2, -24, 24);
        ball.vz = clamp(ball.vz + nz * 7.2, -26, 26);
        ball.vy = Math.max(ball.vy, 2.2);
        ball.lastTouchTeam = p.teamId ?? null;
      }
    }

    // Gravity & ground bounce
    ball.vy -= 20 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;

    if (ball.y < SOCCER_BALL_RADIUS) {
      ball.y = SOCCER_BALL_RADIUS;
      if (Math.abs(ball.vy) > 1.8) {
        ball.vy = -ball.vy * 0.62;
      } else {
        ball.vy = 0;
      }
      ball.vx *= Math.pow(0.45, dt);
      ball.vz *= Math.pow(0.45, dt);
    } else {
      ball.vx *= Math.pow(0.86, dt);
      ball.vz *= Math.pow(0.86, dt);
    }

    // Side wall bounce
    if (ball.x < -SOCCER_HALF_W + SOCCER_BALL_RADIUS) {
      ball.x = -SOCCER_HALF_W + SOCCER_BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.82;
    } else if (ball.x > SOCCER_HALF_W - SOCCER_BALL_RADIUS) {
      ball.x = SOCCER_HALF_W - SOCCER_BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.82;
    }

    // Goal detection (-Z is Team B's goal so Team A scores when z < -SOCCER_HALF_L; +Z is Team A's goal)
    const inGoalWidth = Math.abs(ball.x) <= SOCCER_GOAL_HALF_W && ball.y <= 5.6;
    if (ball.z <= -SOCCER_HALF_L + SOCCER_BALL_RADIUS) {
      if (inGoalWidth) {
        this.state.teamScores.teamA++;
        this.state.lastGoalTeam = 'teamA';
        this.state.lastGoalAt = nowMs;
        this.goalResetAtMs = nowMs + 1900;
        this.state.statusTextAr = `هدف للفريق الأزرق! (${this.state.teamScores.teamA} - ${this.state.teamScores.teamB})`;
        return true;
      }
      ball.z = -SOCCER_HALF_L + SOCCER_BALL_RADIUS;
      ball.vz = Math.abs(ball.vz) * 0.82;
    } else if (ball.z >= SOCCER_HALF_L - SOCCER_BALL_RADIUS) {
      if (inGoalWidth) {
        this.state.teamScores.teamB++;
        this.state.lastGoalTeam = 'teamB';
        this.state.lastGoalAt = nowMs;
        this.goalResetAtMs = nowMs + 1900;
        this.state.statusTextAr = `هدف للفريق البرتقالي! (${this.state.teamScores.teamA} - ${this.state.teamScores.teamB})`;
        return true;
      }
      ball.z = SOCCER_HALF_L - SOCCER_BALL_RADIUS;
      ball.vz = -Math.abs(ball.vz) * 0.82;
    }

    return false;
  }

  private finishByTimer(connected: PartyParticipant[]): void {
    this.state.ended = true;
    const mode = this.state.mode;

    if (mode === 'team_war' || mode === 'giant_soccer') {
      const a = this.state.teamScores.teamA;
      const b = this.state.teamScores.teamB;
      if (a > b) {
        this.state.winnerTeamId = 'teamA';
        this.state.winnerPlayerIds = connected.filter((p) => p.teamId === 'teamA').map((p) => p.id);
        this.state.statusTextAr = `فاز الفريق الأزرق! (${a} - ${b})`;
      } else if (b > a) {
        this.state.winnerTeamId = 'teamB';
        this.state.winnerPlayerIds = connected.filter((p) => p.teamId === 'teamB').map((p) => p.id);
        this.state.statusTextAr = `فاز الفريق البرتقالي! (${b} - ${a})`;
      } else {
        this.state.winnerTeamId = null;
        this.state.winnerPlayerIds = connected.map((p) => p.id);
        this.state.statusTextAr = `تعادل مثير! (${a} - ${b})`;
      }
      return;
    }

    if (mode === 'floor_is_lava' || mode === 'hot_bomb') {
      const alive = connected.filter((p) => !this.state.eliminatedIds.includes(p.id));
      this.state.winnerPlayerIds = alive.map((p) => p.id);
      this.state.statusTextAr =
        alive.length === 1
          ? `الفائز: ${alive[0].name}!`
          : alive.length > 1
          ? `صمد ${alive.length} أبطال حتى النهاية!`
          : 'انتهت الجولة!';
      return;
    }

    if (mode === 'monster_hide_seek') {
      const uncaught = connected.filter(
        (p) => p.id !== this.state.monsterId && !this.state.caughtIds.includes(p.id)
      );
      if (uncaught.length > 0) {
        this.state.winnerPlayerIds = uncaught.map((p) => p.id);
        this.state.statusTextAr = `فاز المختبئون! صمد ${uncaught.length} لاعبين!`;
      } else {
        this.state.winnerPlayerIds = this.state.monsterId ? [this.state.monsterId] : [];
        this.state.statusTextAr = 'فاز الوحش بإمساك الجميع!';
      }
      return;
    }

    if (mode === 'treasure_hunt') {
      let best = -1;
      for (const p of connected) {
        best = Math.max(best, this.state.playerScores[p.id] ?? 0);
      }
      const winners = connected.filter((p) => (this.state.playerScores[p.id] ?? 0) === best && best >= 0);
      this.state.winnerPlayerIds = winners.map((p) => p.id);
      this.state.statusTextAr =
        winners.length === 1
          ? `ملك الكنز: ${winners[0].name} (${best} نقطة)!`
          : winners.length > 1
          ? `تعادل على الكنز (${best} نقطة)!`
          : 'انتهت الجولة!';
    }
  }
}
