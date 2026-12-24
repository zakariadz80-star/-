import {
  sanitizeAppearance,
  type CharacterAppearance,
  type ClientMessage,
  type MirrorTeamState,
  type PlayerAnimState,
  type PlayerNetState,
  type RoomRankingEntry,
  type RoomSnapshot,
  type ServerMessage,
  type TeamId,
  type TeamResultEntry,
} from './types.ts';
import {
  getStageDef,
  sanitizeDifficulty,
  sanitizeMode,
  sanitizeStageId,
  sanitizeTargetPlayerCount,
  type ChallengeMode,
  type DifficultyId,
  type StageId,
} from './stages.ts';
import { PartyMatchEngine } from './partyEngineCore.ts';
import type { PartyActionPayload } from './partyTypes.ts';
import { SquidTournamentEngine } from './squidEngineCore.ts';
import { SQUID_ROUNDS, isSquidStageId, type SquidActionPayload } from './squidTypes.ts';
import { SharedBalloonEngine } from './sharedBalloonEngine.ts';
import { isSharedBalloonStage, type SharedBalloonActionPayload } from './sharedBalloonTypes.ts';
import {
  EMOTE_SERVER_COOLDOWN_MS,
  isEmoteId,
  sanitizeEmoteEventId,
} from './emotes.ts';
import {
  QUICK_SOUND_SERVER_MIN_COOLDOWN_MS,
  isQuickSoundId,
  sanitizeQuickSoundEventId,
} from './quickSounds.ts';

export const LAN_MAX_PLAYERS = 8;
export const LAN_DEFAULT_PORT = 8787;
const COUNTDOWN_MS = 3000;
const DISCONNECT_GRACE_MS = 20_000;

const ALLOWED_ANIMS = new Set<PlayerAnimState>([
  'idle',
  'walk',
  'run',
  'sprint',
  'jump',
  'double_jump',
  'fall',
  'land',
  'slide',
  'roll',
  'dash',
  'punch',
  'stumble',
  'knockback',
  'emote',
  'victory',
]);

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface LanServerTransport {
  send: (clientId: string, payloadJson: string) => void;
}

interface LanPlayerRecord extends PlayerNetState {
  clientId: string | null;
  roomCode: string | null;
  reconnectToken: string;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  lastStateAt: number;
  lastPunchAt?: number;
  lastEmoteAt?: number;
  lastQuickSoundAt?: number;
}

interface LanRoomRecord {
  code: string;
  name: string;
  stageId: StageId;
  difficulty: DifficultyId;
  mode: ChallengeMode;
  targetPlayerCount: number;
  hostId: string;
  phase: 'lobby' | 'countdown' | 'playing' | 'finished';
  players: Map<string, LanPlayerRecord>;
  rankings: RoomRankingEntry[];
  teamResults: TeamResultEntry[];
  mirrorStates?: Record<TeamId, MirrorTeamState>;
  lastMirrorEmitAt: number;
  collectedMansionKeys: Set<string>;
  partyEngine?: PartyMatchEngine | null;
  partyTimer?: ReturnType<typeof setInterval> | null;
  squidEngine?: SquidTournamentEngine | null;
  squidTimer?: ReturnType<typeof setInterval> | null;
  lastSquidStageId?: StageId | null;
  balloonEngine?: SharedBalloonEngine | null;
  balloonTimer?: ReturnType<typeof setInterval> | null;
  raceStartedAt: number | null;
  countdownEndsAt: number | null;
  countdownTimer: ReturnType<typeof setTimeout> | null;
}

function generateId(prefix: string, len = 12): string {
  const chars = 'abcdef0123456789';
  let out = prefix;
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function sanitizeText(raw: unknown, fallback: string, maxLen = 18): string {
  const cleaned = String(raw ?? '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function finiteNumber(n: unknown, fallback = 0): number {
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

function safeAnim(raw: unknown): PlayerAnimState {
  return ALLOWED_ANIMS.has(raw as PlayerAnimState) ? (raw as PlayerAnimState) : 'idle';
}

/**
 * Pure, host-authoritative LAN room & race state machine.
 * Mirrors the Online WebSocket server protocol (server.ts) so both
 * Online and Wi-Fi Hotspot LAN share identical sync, animation, ranking,
 * team, and reconnect semantics (capped at 2-8 players for local Hotspot).
 */
export class LanServerCore {
  private transport: LanServerTransport;
  private hostIp: string;
  private hostPort: number;
  private rooms = new Map<string, LanRoomRecord>();
  private players = new Map<string, LanPlayerRecord>();
  private tokenToPlayerId = new Map<string, string>();
  private clientToPlayerId = new Map<string, string>();

  constructor(transport: LanServerTransport, hostIp = '192.168.43.1', hostPort = LAN_DEFAULT_PORT) {
    this.transport = transport;
    this.hostIp = hostIp;
    this.hostPort = hostPort;
  }

  public setHostEndpoint(hostIp: string, hostPort: number): void {
    this.hostIp = hostIp || this.hostIp;
    this.hostPort = hostPort || this.hostPort;
    // Notify active rooms so Lobby immediately displays the fresh Hotspot IP/port
    for (const room of this.rooms.values()) {
      this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
    }
  }

  public getHostEndpoint(): { hostIp: string; hostPort: number } {
    return { hostIp: this.hostIp, hostPort: this.hostPort };
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public getConnectedPlayerCount(): number {
    let count = 0;
    for (const p of this.players.values()) {
      if (p.connected) count++;
    }
    return count;
  }

  private generateRoomCode(): string {
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 5; i++) {
        code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  private sendToClient(clientId: string | null, msg: ServerMessage): void {
    if (!clientId) return;
    this.transport.send(clientId, JSON.stringify(msg));
  }

  private broadcast(room: LanRoomRecord, msg: ServerMessage, exceptPlayerId?: string): void {
    const payload = JSON.stringify(msg);
    for (const member of room.players.values()) {
      if (exceptPlayerId && member.id === exceptPlayerId) continue;
      if (member.connected && member.clientId) {
        this.transport.send(member.clientId, payload);
      }
    }
  }

  private toPublicPlayer(p: LanPlayerRecord, hostId: string): PlayerNetState {
    return {
      id: p.id,
      name: p.name,
      appearance: p.appearance,
      x: p.x,
      y: p.y,
      z: p.z,
      rotY: p.rotY,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      anim: p.anim,
      progress: p.progress,
      finished: p.finished,
      finishTimeMs: p.finishTimeMs,
      connected: p.connected,
      isHost: p.id === hostId,
      teamId: p.teamId ?? null,
      chainOrder: p.chainOrder ?? 0,
    };
  }

  private assignTeams(room: LanRoomRecord): void {
    const stageDef = getStageDef(room.stageId);
    const members = Array.from(room.players.values());
    if (stageDef.teamMode === 'mirror') {
      members.forEach((m, idx) => {
        m.teamId = idx < 2 ? 'teamA' : 'teamB';
        m.chainOrder = idx % 2;
      });
    } else if (stageDef.teamMode === 'chain' || stageDef.teamMode === 'balloon') {
      members.forEach((m, idx) => {
        m.teamId = 'teamA';
        m.chainOrder = idx;
      });
    } else if (stageDef.partyMode === 'team_war' || stageDef.partyMode === 'giant_soccer') {
      members.forEach((m, idx) => {
        m.teamId = idx % 2 === 0 ? 'teamA' : 'teamB';
        m.chainOrder = Math.floor(idx / 2);
      });
    } else {
      members.forEach((m, idx) => {
        m.teamId = null;
        m.chainOrder = idx;
      });
    }
  }

  private stopPartyLoop(room: LanRoomRecord): void {
    if (room.partyTimer) {
      clearInterval(room.partyTimer);
      room.partyTimer = null;
    }
  }

  private buildPartyParticipants(room: LanRoomRecord) {
    return Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      x: p.x,
      y: p.y,
      z: p.z,
      teamId: p.teamId ?? null,
      connected: p.connected,
    }));
  }

  private finishPartyRoom(room: LanRoomRecord): void {
    this.stopPartyLoop(room);
    const ps = room.partyEngine?.state;
    if (!ps) return;
    room.phase = 'finished';
    const members = Array.from(room.players.values());
    const winners = new Set(ps.winnerPlayerIds);
    const sorted = [...members].sort((a, b) => {
      const wa = winners.has(a.id) ? 1 : 0;
      const wb = winners.has(b.id) ? 1 : 0;
      if (wa !== wb) return wb - wa;
      return (ps.playerScores[b.id] ?? 0) - (ps.playerScores[a.id] ?? 0);
    });
    room.rankings = sorted.map((m, idx) => ({
      id: m.id,
      name: m.name,
      appearance: m.appearance,
      finishTimeMs: Math.max(1000, ps.durationMs - ps.timeRemainingMs),
      rank: idx + 1,
      teamId: m.teamId ?? null,
    }));
    this.broadcast(room, { type: 'room:party_state', partyState: room.partyEngine!.getSnapshot() });
    this.broadcast(room, { type: 'room:rankings', rankings: room.rankings });
    this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
  }

  private startPartyLoop(room: LanRoomRecord): void {
    this.stopPartyLoop(room);
    const stageDef = getStageDef(room.stageId);
    if (!stageDef.partyMode) {
      room.partyEngine = null;
      return;
    }
    this.assignTeams(room);
    room.partyEngine = new PartyMatchEngine(
      stageDef.partyMode,
      this.buildPartyParticipants(room),
      Date.now()
    );
    this.broadcast(room, { type: 'room:party_state', partyState: room.partyEngine.getSnapshot() });
    room.partyTimer = setInterval(() => {
      if (room.phase !== 'playing' || !room.partyEngine) {
        this.stopPartyLoop(room);
        return;
      }
      const res = room.partyEngine.step(this.buildPartyParticipants(room), Date.now());
      this.broadcast(room, { type: 'room:party_state', partyState: room.partyEngine.getSnapshot() });
      if (res.endedNow) {
        this.finishPartyRoom(room);
      }
    }, 125);
  }

  private stopSharedBalloonLoop(room: LanRoomRecord): void {
    if (room.balloonTimer) {
      clearInterval(room.balloonTimer);
      room.balloonTimer = null;
    }
  }

  private buildBalloonParticipants(room: LanRoomRecord) {
    return Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      connected: p.connected,
    }));
  }

  private finishSharedBalloonRoom(room: LanRoomRecord): void {
    this.stopSharedBalloonLoop(room);
    const bs = room.balloonEngine?.state;
    if (!bs) return;
    room.phase = 'finished';
    const entries: Array<{ id: string; score: number; timeMs: number }> = [];
    for (const pair of bs.pairs) {
      const score =
        pair.status === 'finished' ? 10000 - (pair.rank ?? 99) * 100 : pair.status === 'active' ? 5000 + pair.integrity : pair.integrity;
      const tMs = pair.finishTimeMs ?? Math.max(1000, Math.round(bs.elapsedMs));
      entries.push({ id: pair.playerAId, score, timeMs: tMs });
      if (pair.playerBId) entries.push({ id: pair.playerBId, score, timeMs: tMs });
    }
    for (const byeId of bs.byePlayerIds) {
      entries.push({ id: byeId, score: 8000, timeMs: Math.max(1000, Math.round(bs.elapsedMs)) });
    }
    for (const wId of bs.waitingPlayerIds) {
      entries.push({ id: wId, score: 1000, timeMs: Math.max(1000, Math.round(bs.elapsedMs)) });
    }
    entries.sort((a, b) => b.score - a.score || a.timeMs - b.timeMs);
    const ranked: RoomRankingEntry[] = [];
    entries.forEach((e, idx) => {
      const p = room.players.get(e.id);
      if (!p) return;
      ranked.push({
        id: p.id,
        name: p.name,
        appearance: p.appearance,
        finishTimeMs: e.timeMs,
        rank: idx + 1,
        teamId: p.teamId ?? null,
      });
    });
    room.rankings = ranked;
    this.broadcast(room, { type: 'room:balloon_state', balloonState: room.balloonEngine!.getSnapshot() });
    this.broadcast(room, { type: 'room:rankings', rankings: room.rankings });
    this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
  }

  private startSharedBalloonLoop(room: LanRoomRecord): void {
    this.stopSharedBalloonLoop(room);
    if (!isSharedBalloonStage(room.stageId)) {
      room.balloonEngine = null;
      return;
    }
    const stageDef = getStageDef(room.stageId);
    room.balloonEngine = new SharedBalloonEngine(
      room.stageId,
      this.buildBalloonParticipants(room),
      stageDef.finishZ,
      Date.now(),
      { soloPractice: false }
    );
    this.broadcast(room, { type: 'room:balloon_state', balloonState: room.balloonEngine.getSnapshot() });
    room.balloonTimer = setInterval(() => {
      if (room.phase !== 'playing' || !room.balloonEngine) {
        this.stopSharedBalloonLoop(room);
        return;
      }
      const res = room.balloonEngine.step(this.buildBalloonParticipants(room), Date.now());
      for (const pair of res.finishedPairs) {
        const pa = room.players.get(pair.playerAId);
        const pb = pair.playerBId ? room.players.get(pair.playerBId) : undefined;
        if (pa) {
          pa.finished = true;
          pa.finishTimeMs = pair.finishTimeMs;
        }
        if (pb) {
          pb.finished = true;
          pb.finishTimeMs = pair.finishTimeMs;
        }
      }
      this.broadcast(room, { type: 'room:balloon_state', balloonState: room.balloonEngine.getSnapshot() });
      if (res.endedNow) {
        this.finishSharedBalloonRoom(room);
      }
    }, 100);
  }

  private stopSquidLoop(room: LanRoomRecord): void {
    if (room.squidTimer) {
      clearInterval(room.squidTimer);
      room.squidTimer = null;
    }
  }

  private buildSquidParticipants(room: LanRoomRecord) {
    return Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      appearance: p.appearance,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vz: p.vz,
      connected: p.connected,
    }));
  }

  private repositionPlayersForCurrentStage(room: LanRoomRecord): void {
    const stage = getStageDef(room.stageId);
    const members = Array.from(room.players.values());
    const aliveById = new Map(
      (room.squidEngine?.state.contestants ?? []).map((c) => [c.id, c])
    );
    members.forEach((member, slot) => {
      const c = aliveById.get(member.id);
      if (room.stageId === 'squid_tug_war' && c?.teamId) {
        member.x = c.teamId === 'teamA' ? -9 - (slot % 3) * 1.4 : 9 + (slot % 3) * 1.4;
        member.z = ((Math.floor(slot / 2) % 3) - 1) * 1.6;
      } else if (room.stageId === 'squid_final') {
        const ang = (slot / Math.max(1, members.length)) * Math.PI * 2;
        member.x = Math.cos(ang) * 9;
        member.z = Math.sin(ang) * 9;
      } else {
        const laneOffset = ((slot % 4) - 1.5) * 2.4;
        const rowOffset = Math.floor(slot / 4) * 2.2;
        member.x = laneOffset;
        member.z = stage.startZ + rowOffset;
      }
      member.y = stage.startY;
      member.rotY = 0;
      member.vx = 0;
      member.vy = 0;
      member.vz = 0;
      member.anim = 'idle';
      member.progress = 0;
      member.finished = false;
      member.finishTimeMs = null;
    });
  }

  private finishSquidTournament(room: LanRoomRecord): void {
    this.stopSquidLoop(room);
    const sq = room.squidEngine?.state;
    if (!sq) return;
    room.phase = 'finished';
    const sorted = [...sq.contestants].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if ((a.eliminatedRound ?? 99) !== (b.eliminatedRound ?? 99)) {
        return (b.eliminatedRound ?? 99) - (a.eliminatedRound ?? 99);
      }
      return b.totalScore + b.finalScore - (a.totalScore + a.finalScore);
    });
    room.rankings = sorted.map((c, idx) => ({
      id: c.id,
      name: c.name,
      appearance: c.appearance,
      finishTimeMs: Math.max(1000, Date.now() - (room.raceStartedAt ?? Date.now())),
      rank: idx + 1,
      teamId: c.teamId ?? null,
    }));
    this.broadcast(room, { type: 'room:squid_state', squidState: room.squidEngine!.getSnapshot() });
    this.broadcast(room, { type: 'room:rankings', rankings: room.rankings });
    this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
  }

  private startSquidTournament(room: LanRoomRecord, startAtRound = 0, singleRound = false): void {
    this.stopPartyLoop(room);
    room.partyEngine = null;
    this.stopSquidLoop(room);
    if (room.countdownTimer) {
      clearTimeout(room.countdownTimer);
      room.countdownTimer = null;
    }

    const now = Date.now();
    room.squidEngine = new SquidTournamentEngine(this.buildSquidParticipants(room), now, {
      practiceMode: false,
      startAtRound,
      singleRound,
    });
    room.stageId = room.squidEngine.state.stageId;
    room.lastSquidStageId = room.stageId;
    room.phase = 'playing';
    room.raceStartedAt = now;
    room.countdownEndsAt = null;
    room.rankings = [];
    this.repositionPlayersForCurrentStage(room);

    this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
    this.broadcast(room, { type: 'room:squid_state', squidState: room.squidEngine.getSnapshot() });

    room.squidTimer = setInterval(() => {
      if (room.phase !== 'playing' || !room.squidEngine) {
        this.stopSquidLoop(room);
        return;
      }
      const res = room.squidEngine.step(this.buildSquidParticipants(room), Date.now());
      const nextStage = room.squidEngine.state.stageId;
      if (nextStage !== room.lastSquidStageId) {
        room.stageId = nextStage;
        room.lastSquidStageId = nextStage;
        this.repositionPlayersForCurrentStage(room);
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
      }
      this.broadcast(room, { type: 'room:squid_state', squidState: room.squidEngine.getSnapshot() });
      if (res.tournamentEnded) {
        this.finishSquidTournament(room);
      }
    }, 125);
  }

  private computeMirrorStates(room: LanRoomRecord): Record<TeamId, MirrorTeamState> | undefined {
    const stageDef = getStageDef(room.stageId);
    if (stageDef.teamMode !== 'mirror') return undefined;
    const members = Array.from(room.players.values());

    const buildFor = (tid: TeamId): MirrorTeamState => {
      const team = members.filter((m) => m.teamId === tid);
      const finishedCount = team.filter((m) => m.finished).length;
      const finished = team.length >= 2 && finishedCount >= 2;
      const finishTimeMs = finished
        ? Math.max(...team.map((m) => m.finishTimeMs ?? 0))
        : null;
      if (team.length < 2) {
        const p = team[0];
        return {
          teamId: tid,
          tiltDeg: 0,
          distance: 0,
          broken: false,
          centerX: p?.x ?? (tid === 'teamA' ? -4.4 : 4.4),
          centerY: p?.y ?? 0,
          centerZ: p?.z ?? 2,
          yaw: 0,
          membersFinished: finishedCount,
          finished,
          finishTimeMs,
        };
      }
      const [p1, p2] = team;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dz = p2.z - p1.z;
      const horiz = Math.max(0.05, Math.hypot(dx, dz));
      const dist = Math.hypot(dx, dy, dz);
      const tiltDeg = Math.round(Math.abs((Math.atan2(dy, horiz) * 180) / Math.PI));
      const yaw = Number(Math.atan2(-dz, dx).toFixed(3));
      return {
        teamId: tid,
        tiltDeg,
        distance: Number(dist.toFixed(2)),
        broken: dist > 8.2 || Math.min(p1.y, p2.y) < stageDef.fallRespawnY + 1.1,
        centerX: Number(((p1.x + p2.x) * 0.5).toFixed(2)),
        centerY: Number(((p1.y + p2.y) * 0.5).toFixed(2)),
        centerZ: Number(((p1.z + p2.z) * 0.5).toFixed(2)),
        yaw,
        membersFinished: finishedCount,
        finished,
        finishTimeMs,
      };
    };

    return {
      teamA: buildFor('teamA'),
      teamB: buildFor('teamB'),
    };
  }

  private computeTeamResults(room: LanRoomRecord): TeamResultEntry[] {
    const stageDef = getStageDef(room.stageId);
    if (!stageDef.teamMode) return [];
    const members = Array.from(room.players.values());

    if (stageDef.teamMode === 'mirror') {
      const ids: TeamId[] = ['teamA', 'teamB'];
      const entries: TeamResultEntry[] = ids.map((tid) => {
        const list = members.filter((m) => m.teamId === tid);
        const finishedCount = list.filter((m) => m.finished).length;
        const allDone = list.length >= 2 && finishedCount >= 2;
        return {
          teamId: tid,
          nameAr: tid === 'teamA' ? 'الفريق الأزرق' : 'الفريق المرجاني',
          members: list.map((m) => m.name),
          membersFinished: finishedCount,
          membersTotal: Math.max(2, list.length),
          finished: allDone,
          finishTimeMs: allDone ? Math.max(...list.map((m) => m.finishTimeMs ?? 0)) : null,
          rank: 0,
        };
      });
      entries.sort((a, b) => {
        if (a.finished && b.finished) return (a.finishTimeMs ?? 0) - (b.finishTimeMs ?? 0);
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.membersFinished - a.membersFinished;
      });
      entries.forEach((e, i) => {
        e.rank = i + 1;
      });
      return entries;
    }

    const finishedCount = members.filter((m) => m.finished).length;
    const total = members.length;
    const allDone = total >= (stageDef.minPlayers ?? 4) && finishedCount >= total;
    return [
      {
        teamId: 'teamA',
        nameAr: stageDef.teamMode === 'balloon' ? 'فريق البالون المجنون' : 'فريق السلسلة الحديدية',
        members: members.map((m) => m.name),
        membersFinished: finishedCount,
        membersTotal: total,
        finished: allDone,
        finishTimeMs: allDone ? Math.max(...members.map((m) => m.finishTimeMs ?? 0)) : null,
        rank: 1,
      },
    ];
  }

  private toRoomSnapshot(room: LanRoomRecord): RoomSnapshot {
    const stageDef = getStageDef(room.stageId);
    const maxCap = stageDef.teamMode
      ? Math.min(LAN_MAX_PLAYERS, room.targetPlayerCount)
      : LAN_MAX_PLAYERS;
    return {
      code: room.code,
      name: room.name,
      stageId: room.stageId,
      difficulty: room.difficulty,
      mode: room.mode,
      hostId: room.hostId,
      maxPlayers: maxCap,
      targetPlayerCount: room.targetPlayerCount,
      phase: room.phase,
      players: Array.from(room.players.values()).map((p) => this.toPublicPlayer(p, room.hostId)),
      rankings: room.rankings,
      teamResults: stageDef.teamMode ? this.computeTeamResults(room) : undefined,
      mirrorStates: room.mirrorStates,
      partyState: room.partyEngine ? room.partyEngine.getSnapshot() : null,
      squidState: room.squidEngine ? room.squidEngine.getSnapshot() : null,
      sharedBalloonState: room.balloonEngine ? room.balloonEngine.getSnapshot() : null,
      raceStartedAt: room.raceStartedAt,
      countdownEndsAt: room.countdownEndsAt,
      serverTimeMs: Date.now(),
      isLan: true,
      lanHostIp: this.hostIp,
      lanPort: this.hostPort,
    };
  }

  private purgePlayerFromRoom(player: LanPlayerRecord): void {
    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = null;
    }
    const code = player.roomCode;
    if (!code) return;
    const room = this.rooms.get(code);
    player.roomCode = null;
    if (!room) return;

    room.players.delete(player.id);
    if (room.players.size === 0) {
      if (room.countdownTimer) clearTimeout(room.countdownTimer);
      this.stopPartyLoop(room);
      this.stopSquidLoop(room);
      this.rooms.delete(code);
      return;
    }

    if (room.hostId === player.id) {
      const connectedMember = Array.from(room.players.values()).find((m) => m.connected);
      room.hostId = connectedMember ? connectedMember.id : room.players.keys().next().value!;
    }

    this.assignTeams(room);
    room.mirrorStates = this.computeMirrorStates(room);
    room.teamResults = this.computeTeamResults(room);
    this.broadcast(room, { type: 'player:left', playerId: player.id });
    this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
  }

  private resetPlayersForStart(room: LanRoomRecord): void {
    const stage = getStageDef(room.stageId);
    this.assignTeams(room);
    room.rankings = [];
    room.collectedMansionKeys.clear();
    const members = Array.from(room.players.values());

    if (stage.teamMode === 'mirror') {
      const mirrorXs = [-6.0, -2.8, 2.8, 6.0];
      members.forEach((member, slot) => {
        member.x = mirrorXs[slot] ?? ((slot % 4) - 1.5) * 2.8;
        member.y = stage.startY;
        member.z = stage.startZ;
        member.rotY = 0;
        member.vx = 0;
        member.vy = 0;
        member.vz = 0;
        member.anim = 'idle';
        member.progress = 0;
        member.finished = false;
        member.finishTimeMs = null;
      });
    } else if (stage.teamMode === 'chain') {
      const n = members.length;
      const spacing = 2.4;
      const startX = -((Math.max(1, n) - 1) * spacing) / 2;
      members.forEach((member, slot) => {
        member.x = startX + slot * spacing;
        member.y = stage.startY;
        member.z = stage.startZ;
        member.rotY = 0;
        member.vx = 0;
        member.vy = 0;
        member.vz = 0;
        member.anim = 'idle';
        member.progress = 0;
        member.finished = false;
        member.finishTimeMs = null;
      });
    } else {
      members.forEach((member, slot) => {
        const laneOffset = ((slot % 4) - 1.5) * 2.4;
        const rowOffset = Math.floor(slot / 4) * 2.2;
        member.x = laneOffset;
        member.y = stage.startY;
        member.z = stage.startZ + rowOffset;
        member.rotY = 0;
        member.vx = 0;
        member.vy = 0;
        member.vz = 0;
        member.anim = 'idle';
        member.progress = 0;
        member.finished = false;
        member.finishTimeMs = null;
      });
    }

    room.mirrorStates = this.computeMirrorStates(room);
    room.teamResults = this.computeTeamResults(room);
  }

  public handleClientOpen(clientId: string): string {
    const playerId = generateId('lan_', 10);
    const reconnectToken = generateId('tok_', 24);
    const record: LanPlayerRecord = {
      id: playerId,
      reconnectToken,
      clientId,
      roomCode: null,
      disconnectTimer: null,
      lastStateAt: 0,
      name: 'بطل',
      appearance: sanitizeAppearance(undefined),
      x: 0,
      y: 0,
      z: 2,
      rotY: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      anim: 'idle',
      progress: 0,
      finished: false,
      finishTimeMs: null,
      connected: true,
    };
    this.players.set(playerId, record);
    this.tokenToPlayerId.set(reconnectToken, playerId);
    this.clientToPlayerId.set(clientId, playerId);

    this.sendToClient(clientId, {
      type: 'welcome',
      playerId,
      reconnectToken,
      serverTimeMs: Date.now(),
    });
    return playerId;
  }

  public handleClientMessage(clientId: string, rawJson: string): void {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(rawJson) as ClientMessage;
      if (!msg || typeof msg.type !== 'string') return;
    } catch {
      return;
    }

    const currentPlayerId = this.clientToPlayerId.get(clientId);
    if (!currentPlayerId) return;
    const currentPlayer = this.players.get(currentPlayerId);
    if (!currentPlayer) return;

    if (msg.type === 'session:resume') {
      const existingId = this.tokenToPlayerId.get(String(msg.reconnectToken || ''));
      const existing = existingId ? this.players.get(existingId) : undefined;
      if (existing) {
        if (currentPlayer.id !== existing.id) {
          this.tokenToPlayerId.delete(currentPlayer.reconnectToken);
          this.players.delete(currentPlayer.id);
        }
        if (existing.disconnectTimer) {
          clearTimeout(existing.disconnectTimer);
          existing.disconnectTimer = null;
        }
        if (existing.clientId && existing.clientId !== clientId) {
          this.clientToPlayerId.delete(existing.clientId);
        }
        existing.clientId = clientId;
        existing.connected = true;
        this.clientToPlayerId.set(clientId, existing.id);

        const room = existing.roomCode ? this.rooms.get(existing.roomCode) ?? null : null;
        this.sendToClient(clientId, {
          type: 'session:resumed',
          playerId: existing.id,
          room: room ? this.toRoomSnapshot(room) : null,
          serverTimeMs: Date.now(),
        });
        if (room) {
          this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        }
        return;
      }
      this.sendToClient(clientId, {
        type: 'session:resumed',
        playerId: currentPlayer.id,
        room: null,
        serverTimeMs: Date.now(),
      });
      return;
    }

    const player = currentPlayer;

    switch (msg.type) {
      case 'room:create': {
        this.purgePlayerFromRoom(player);
        player.name = sanitizeText(msg.name, 'بطل', 18);
        player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
        const roomName = sanitizeText(msg.roomName, `غرفة ${player.name}`, 28);

        const code = this.generateRoomCode();
        const stageId = sanitizeStageId(msg.stageId);
        const room: LanRoomRecord = {
          code,
          name: roomName,
          stageId,
          difficulty: sanitizeDifficulty(msg.difficulty),
          mode: sanitizeMode(msg.mode),
          targetPlayerCount: Math.min(
            LAN_MAX_PLAYERS,
            sanitizeTargetPlayerCount(stageId, msg.targetPlayerCount)
          ),
          hostId: player.id,
          phase: 'lobby',
          players: new Map([[player.id, player]]),
          rankings: [],
          teamResults: [],
          lastMirrorEmitAt: 0,
          collectedMansionKeys: new Set<string>(),
          raceStartedAt: null,
          countdownEndsAt: null,
          countdownTimer: null,
        };
        player.roomCode = code;
        player.connected = true;
        this.resetPlayersForStart(room);
        this.rooms.set(code, room);
        this.sendToClient(player.clientId, { type: 'room:state', room: this.toRoomSnapshot(room) });
        break;
      }

      case 'room:join': {
        const normalizedCode = String(msg.code || '').trim().toUpperCase();
        // Also support joining the single active Hotspot room when user omits code
        const room =
          this.rooms.get(normalizedCode) ??
          (!normalizedCode && this.rooms.size === 1
            ? Array.from(this.rooms.values())[0]
            : undefined);

        if (!room) {
          this.sendToClient(player.clientId, {
            type: 'room:error',
            messageAr: 'لم يتم العثور على الغرفة في شبكة Hotspot. تأكد من الرمز وعنوان IP.',
          });
          return;
        }
        const joinStage = getStageDef(room.stageId);
        const cap = joinStage.teamMode
          ? Math.min(LAN_MAX_PLAYERS, room.targetPlayerCount)
          : LAN_MAX_PLAYERS;
        if (room.players.size >= cap) {
          this.sendToClient(player.clientId, {
            type: 'room:error',
            messageAr: `الغرفة المحلية ممتلئة حالياً (${cap}/${cap}).`,
          });
          return;
        }
        if (room.phase === 'playing' || room.phase === 'countdown') {
          this.sendToClient(player.clientId, {
            type: 'room:error',
            messageAr: 'السباق جارٍ الآن في هذه الغرفة. انتظر انتهاء الجولة.',
          });
          return;
        }

        this.purgePlayerFromRoom(player);
        player.name = sanitizeText(msg.name, 'بطل', 18);
        player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
        player.roomCode = room.code;
        player.connected = true;
        player.finished = false;
        player.finishTimeMs = null;
        player.progress = 0;

        room.players.set(player.id, player);
        this.resetPlayersForStart(room);
        this.sendToClient(player.clientId, { type: 'room:state', room: this.toRoomSnapshot(room) });
        this.broadcast(
          room,
          { type: 'player:joined', player: this.toPublicPlayer(player, room.hostId) },
          player.id
        );
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        break;
      }

      case 'room:leave': {
        this.purgePlayerFromRoom(player);
        this.sendToClient(player.clientId, { type: 'room:left' });
        break;
      }

      case 'room:update_profile': {
        player.name = sanitizeText(msg.name, player.name, 18);
        player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
        if (player.roomCode) {
          const room = this.rooms.get(player.roomCode);
          if (room) {
            this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
          }
        }
        break;
      }

      case 'room:configure': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.hostId !== player.id || room.phase !== 'lobby') return;
        if (msg.stageId !== undefined) room.stageId = sanitizeStageId(msg.stageId);
        if (msg.difficulty !== undefined) room.difficulty = sanitizeDifficulty(msg.difficulty);
        if (msg.mode !== undefined) room.mode = sanitizeMode(msg.mode);
        room.targetPlayerCount = Math.min(
          LAN_MAX_PLAYERS,
          sanitizeTargetPlayerCount(
            room.stageId,
            msg.targetPlayerCount !== undefined ? msg.targetPlayerCount : room.targetPlayerCount
          )
        );
        this.resetPlayersForStart(room);
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        break;
      }

      case 'room:start': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.hostId !== player.id) return;
        if (room.phase === 'countdown' || room.phase === 'playing') return;

        const stageDef = getStageDef(room.stageId);
        const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
        if (stageDef.teamMode && !isSharedBalloonStage(room.stageId)) {
          const required = Math.max(stageDef.minPlayers ?? 4, room.targetPlayerCount);
          if (connectedCount < required) {
            this.sendToClient(player.clientId, {
              type: 'room:error',
              messageAr: `بانتظار اكتمال الفريق! المطلوب ${required} لاعبين (المتصلون الآن: ${connectedCount}).`,
            });
            return;
          }
        }

        if (isSquidStageId(room.stageId)) {
          if (room.stageId === 'squid_dorm') {
            this.startSquidTournament(room, 0, false);
          } else {
            const idx = SQUID_ROUNDS.findIndex((r) => r.stageId === room.stageId);
            this.startSquidTournament(room, idx >= 0 ? idx : 0, true);
          }
          return;
        }

        if (room.countdownTimer) clearTimeout(room.countdownTimer);
        this.resetPlayersForStart(room);

        const now = Date.now();
        room.phase = 'countdown';
        room.countdownEndsAt = now + COUNTDOWN_MS;
        room.raceStartedAt = now + COUNTDOWN_MS;

        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        this.broadcast(room, {
          type: 'room:countdown',
          stageId: room.stageId,
          difficulty: room.difficulty,
          mode: room.mode,
          targetPlayerCount: room.targetPlayerCount,
          countdownEndsAt: room.countdownEndsAt,
          raceStartedAt: room.raceStartedAt,
          serverTimeMs: now,
        });

        room.countdownTimer = setTimeout(() => {
          room.phase = 'playing';
          room.countdownTimer = null;
          const startNow = Date.now();
          this.broadcast(room, {
            type: 'room:race_start',
            raceStartedAt: room.raceStartedAt ?? startNow,
            serverTimeMs: startNow,
          });
          this.startPartyLoop(room);
          this.startSharedBalloonLoop(room);
          this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        }, COUNTDOWN_MS);
        break;
      }

      case 'room:reset': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.hostId !== player.id) return;
        if (room.countdownTimer) {
          clearTimeout(room.countdownTimer);
          room.countdownTimer = null;
        }
        this.stopPartyLoop(room);
        this.stopSharedBalloonLoop(room);
        this.stopSquidLoop(room);
        room.partyEngine = null;
        room.balloonEngine = null;
        if (room.squidEngine) {
          room.stageId = 'squid_dorm';
          room.squidEngine = null;
          room.lastSquidStageId = null;
        }
        room.phase = 'lobby';
        room.raceStartedAt = null;
        room.countdownEndsAt = null;
        this.resetPlayersForStart(room);
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        break;
      }

      case 'player:state': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room) return;

        const now = Date.now();
        // Host phone friendly rate limit (~35Hz cap per client)
        if (now - player.lastStateAt < 28) return;
        player.lastStateAt = now;

        const stageDef = getStageDef(room.stageId);
        player.x = clamp(finiteNumber(msg.x, player.x), -stageDef.boundsX - 2, stageDef.boundsX + 2);
        player.y = clamp(
          finiteNumber(msg.y, player.y),
          stageDef.boundsYMin - 4,
          stageDef.boundsYMax + 4
        );
        player.z = clamp(
          finiteNumber(msg.z, player.z),
          stageDef.boundsZMin - 4,
          stageDef.boundsZMax + 4
        );
        player.rotY = clamp(finiteNumber(msg.rotY, player.rotY), -Math.PI * 4, Math.PI * 4);
        player.vx = clamp(finiteNumber(msg.vx, 0), -40, 40);
        player.vy = clamp(finiteNumber(msg.vy, 0), -45, 45);
        player.vz = clamp(finiteNumber(msg.vz, 0), -40, 40);
        player.anim = safeAnim(msg.anim);

        if (stageDef.finishType === 'height') {
          player.progress = clamp(
            Math.round(
              ((player.y - stageDef.startY) / Math.max(1, stageDef.finishY - stageDef.startY)) * 100
            ),
            0,
            100
          );
        } else {
          player.progress = clamp(
            Math.round(
              ((stageDef.startZ - player.z) / Math.max(1, stageDef.startZ - stageDef.finishZ)) * 100
            ),
            0,
            100
          );
        }

        this.broadcast(
          room,
          { type: 'player:updated', player: this.toPublicPlayer(player, room.hostId) },
          player.id
        );

        if (stageDef.teamMode === 'mirror' && now - room.lastMirrorEmitAt >= 66) {
          room.lastMirrorEmitAt = now;
          const mirrorStates = this.computeMirrorStates(room);
          if (mirrorStates) {
            room.mirrorStates = mirrorStates;
            this.broadcast(room, { type: 'room:mirror_state', mirrorStates });
          }
        }
        break;
      }

      case 'player:finish': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || player.finished) return;
        if (room.phase !== 'playing' && room.phase !== 'countdown') return;
        if (room.squidEngine || isSquidStageId(room.stageId)) return;
        if (room.balloonEngine || isSharedBalloonStage(room.stageId)) return;

        const elapsed = room.raceStartedAt
          ? Math.max(0, Date.now() - room.raceStartedAt)
          : Math.max(0, finiteNumber(msg.finishTimeMs, 0));

        player.finished = true;
        player.finishTimeMs = elapsed;
        player.progress = 100;
        player.anim = 'victory';

        if (!room.rankings.some((r) => r.id === player.id)) {
          room.rankings.push({
            id: player.id,
            name: player.name,
            appearance: player.appearance,
            finishTimeMs: elapsed,
            rank: room.rankings.length + 1,
            teamId: player.teamId ?? null,
          });
          room.rankings.sort((a, b) => a.finishTimeMs - b.finishTimeMs);
          room.rankings.forEach((entry, idx) => {
            entry.rank = idx + 1;
          });
        }

        const finStage = getStageDef(room.stageId);
        room.teamResults = this.computeTeamResults(room);
        if (finStage.teamMode === 'mirror') {
          room.mirrorStates = this.computeMirrorStates(room);
          const bothTeamsFinished =
            room.teamResults.length > 0 && room.teamResults.every((t) => t.finished);
          if (bothTeamsFinished || room.rankings.length >= room.players.size) {
            room.phase = 'finished';
          }
        } else if (finStage.teamMode === 'chain') {
          if (room.rankings.length >= room.players.size) {
            room.phase = 'finished';
          }
        } else if (room.rankings.length >= room.players.size) {
          room.phase = 'finished';
        }

        this.broadcast(room, {
          type: 'room:rankings',
          rankings: room.rankings,
          teamResults: finStage.teamMode ? room.teamResults : undefined,
        });
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
        break;
      }

      case 'balloon:puff': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.stageId !== 'balloon_slide') return;
        const dirX = clamp(finiteNumber(msg.dirX, 0), -1.5, 1.5);
        const dirZ = clamp(finiteNumber(msg.dirZ, -1), -1.5, 1.5);
        const power = clamp(finiteNumber(msg.power, 1), 0.2, 1.6);
        this.broadcast(
          room,
          { type: 'room:balloon_puff', playerId: player.id, dirX, dirZ, power },
          player.id
        );
        break;
      }

      case 'mansion:key': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.stageId !== 'monster_mansion') return;
        const keyId = String(msg.keyId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
        if (!keyId) return;
        room.collectedMansionKeys.add(keyId);
        this.broadcast(room, {
          type: 'room:mansion_key',
          playerId: player.id,
          keyId,
          collectedKeys: Array.from(room.collectedMansionKeys),
        });
        break;
      }

      case 'player:punch': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.phase !== 'playing') return;
        if (
          room.squidEngine &&
          room.squidEngine.state.roundId !== 'final_arena'
        ) {
          return;
        }
        if (
          room.stageId === 'squid_dorm' ||
          room.stageId === 'squid_red_green' ||
          room.stageId === 'squid_candy' ||
          room.stageId === 'squid_tug_war' ||
          room.stageId === 'squid_marbles' ||
          room.stageId === 'squid_glass_bridge'
        ) {
          return;
        }
        const now = Date.now();
        if (now - (player.lastPunchAt ?? 0) < 520) return;
        player.lastPunchAt = now;
        const dirX = clamp(finiteNumber(msg.dirX, 0), -1.2, 1.2);
        const dirZ = clamp(finiteNumber(msg.dirZ, -1), -1.2, 1.2);
        const dLen = Math.hypot(dirX, dirZ) || 1;
        player.anim = 'punch';
        this.broadcast(
          room,
          {
            type: 'room:player_punch',
            playerId: player.id,
            x: player.x,
            y: player.y,
            z: player.z,
            dirX: dirX / dLen,
            dirZ: dirZ / dLen,
          },
          player.id
        );
        break;
      }

      case 'emote:send': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room) return;
        if (!isEmoteId(msg.emoteId)) return;
        const now = Date.now();
        if (now - (player.lastEmoteAt ?? 0) < EMOTE_SERVER_COOLDOWN_MS) return;
        player.lastEmoteAt = now;
        const eventId = sanitizeEmoteEventId(msg.eventId, player.id.slice(0, 8));
        this.broadcast(room, {
          type: 'room:emote',
          eventId,
          playerId: player.id,
          playerName: player.name,
          emoteId: msg.emoteId,
          sentAtMs: now,
        });
        break;
      }

      case 'sound:play': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room) return;
        if (!isQuickSoundId(msg.soundId)) return;
        const now = Date.now();
        if (now - (player.lastQuickSoundAt ?? 0) < QUICK_SOUND_SERVER_MIN_COOLDOWN_MS) return;
        player.lastQuickSoundAt = now;
        const eventId = sanitizeQuickSoundEventId(msg.eventId, player.id.slice(0, 8));
        this.broadcast(room, {
          type: 'room:sound_play',
          eventId,
          playerId: player.id,
          playerName: player.name,
          soundId: msg.soundId,
          sentAtMs: now,
        });
        break;
      }

      case 'party:action': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.phase !== 'playing' || !room.partyEngine) return;
        const { type: _t, ...payload } = msg as { type: 'party:action' } & PartyActionPayload;
        void _t;
        const changed = room.partyEngine.handleAction(
          player.id,
          payload,
          this.buildPartyParticipants(room),
          Date.now()
        );
        if (changed) {
          this.broadcast(room, { type: 'room:party_state', partyState: room.partyEngine.getSnapshot() });
          if (room.partyEngine.state.ended) {
            this.finishPartyRoom(room);
          }
        }
        break;
      }

      case 'balloon:action': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.phase !== 'playing' || !room.balloonEngine) return;
        const { type: _t, ...payload } = msg as { type: 'balloon:action' } & SharedBalloonActionPayload;
        void _t;
        const changed = room.balloonEngine.handleAction(
          player.id,
          payload,
          this.buildBalloonParticipants(room),
          Date.now()
        );
        if (changed) {
          this.broadcast(room, { type: 'room:balloon_state', balloonState: room.balloonEngine.getSnapshot() });
          const allDone =
            room.balloonEngine.state.pairs.length > 0 &&
            room.balloonEngine.state.pairs.every((p) => p.status !== 'active');
          if (allDone && !room.balloonEngine.state.ended) {
            room.balloonEngine.state.ended = true;
            this.finishSharedBalloonRoom(room);
          }
        }
        break;
      }

      case 'squid:start': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.hostId !== player.id) return;
        if (room.phase === 'playing' && room.squidEngine) return;
        const startAtRound =
          typeof msg.startAtRound === 'number' && Number.isFinite(msg.startAtRound)
            ? clamp(Math.floor(msg.startAtRound), 0, SQUID_ROUNDS.length - 1)
            : 0;
        this.startSquidTournament(room, startAtRound, Boolean(msg.singleRound));
        break;
      }

      case 'squid:action': {
        if (!player.roomCode) return;
        const room = this.rooms.get(player.roomCode);
        if (!room || room.phase !== 'playing' || !room.squidEngine) return;
        const { type: _t, ...payload } = msg as { type: 'squid:action' } & SquidActionPayload;
        void _t;
        const changed = room.squidEngine.handleAction(
          player.id,
          payload,
          this.buildSquidParticipants(room),
          room.hostId === player.id,
          Date.now()
        );
        if (changed) {
          this.broadcast(room, { type: 'room:squid_state', squidState: room.squidEngine.getSnapshot() });
          if (room.squidEngine.state.phase === 'champion') {
            this.finishSquidTournament(room);
          }
        }
        break;
      }
    }
  }

  public handleClientClose(clientId: string): void {
    const playerId = this.clientToPlayerId.get(clientId);
    this.clientToPlayerId.delete(clientId);
    if (!playerId) return;
    const player = this.players.get(playerId);
    if (!player || player.clientId !== clientId) return;

    player.clientId = null;
    player.connected = false;

    if (player.roomCode) {
      const room = this.rooms.get(player.roomCode);
      if (room) {
        this.broadcast(room, { type: 'room:state', room: this.toRoomSnapshot(room) });
      }
      if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
      player.disconnectTimer = setTimeout(() => {
        this.purgePlayerFromRoom(player);
        this.tokenToPlayerId.delete(player.reconnectToken);
        this.players.delete(player.id);
      }, DISCONNECT_GRACE_MS);
    } else {
      this.tokenToPlayerId.delete(player.reconnectToken);
      this.players.delete(player.id);
    }
  }

  public dispose(): void {
    for (const room of this.rooms.values()) {
      if (room.countdownTimer) {
        clearTimeout(room.countdownTimer);
        room.countdownTimer = null;
      }
      this.stopPartyLoop(room);
      this.stopSquidLoop(room);
    }
    for (const player of this.players.values()) {
      if (player.disconnectTimer) {
        clearTimeout(player.disconnectTimer);
        player.disconnectTimer = null;
      }
    }
    this.rooms.clear();
    this.players.clear();
    this.tokenToPlayerId.clear();
    this.clientToPlayerId.clear();
  }
}
