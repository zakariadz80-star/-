import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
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
} from './src/game/types.ts';

import {
  getStageDef,
  sanitizeDifficulty,
  sanitizeMode,
  sanitizeStageId,
  sanitizeTargetPlayerCount,
  type ChallengeMode,
  type DifficultyId,
  type StageId,
} from './src/game/stages.ts';

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS_PER_ROOM = 12;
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
  'stumble',
  'knockback',
  'victory',
]);

interface ServerPlayer extends PlayerNetState {
  ws: WebSocket | null;
  roomCode: string | null;
  reconnectToken: string;
  disconnectTimer: NodeJS.Timeout | null;
  lastStateAt: number;
}

interface ServerRoom {
  code: string;
  name: string;
  stageId: StageId;
  difficulty: DifficultyId;
  mode: ChallengeMode;
  targetPlayerCount: number;
  hostId: string;
  phase: 'lobby' | 'countdown' | 'playing' | 'finished';
  players: Map<string, ServerPlayer>;
  rankings: RoomRankingEntry[];
  teamResults: TeamResultEntry[];
  mirrorStates?: Record<TeamId, MirrorTeamState>;
  lastMirrorEmitAt: number;
  collectedMansionKeys: Set<string>;
  raceStartedAt: number | null;
  countdownEndsAt: number | null;
  countdownTimer: NodeJS.Timeout | null;
}

const rooms = new Map<string, ServerRoom>();
const players = new Map<string, ServerPlayer>();
const tokenToPlayerId = new Map<string, string>();

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 5; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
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

function send(ws: WebSocket | null, msg: ServerMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function toPublicPlayer(p: ServerPlayer, hostId: string): PlayerNetState {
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

function assignTeams(room: ServerRoom): void {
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
  } else {
    members.forEach((m, idx) => {
      m.teamId = null;
      m.chainOrder = idx;
    });
  }
}

function computeMirrorStates(room: ServerRoom): Record<TeamId, MirrorTeamState> | undefined {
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

function computeTeamResults(room: ServerRoom): TeamResultEntry[] {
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

  // Chain or Balloon cooperative single team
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

function toRoomSnapshot(room: ServerRoom): RoomSnapshot {
  const stageDef = getStageDef(room.stageId);
  return {
    code: room.code,
    name: room.name,
    stageId: room.stageId,
    difficulty: room.difficulty,
    mode: room.mode,
    hostId: room.hostId,
    maxPlayers: stageDef.teamMode ? room.targetPlayerCount : MAX_PLAYERS_PER_ROOM,
    targetPlayerCount: room.targetPlayerCount,
    phase: room.phase,
    players: Array.from(room.players.values()).map((p) => toPublicPlayer(p, room.hostId)),
    rankings: room.rankings,
    teamResults: stageDef.teamMode ? computeTeamResults(room) : undefined,
    mirrorStates: room.mirrorStates,
    raceStartedAt: room.raceStartedAt,
    countdownEndsAt: room.countdownEndsAt,
    serverTimeMs: Date.now(),
  };
}

function broadcast(room: ServerRoom, msg: ServerMessage, exceptId?: string): void {
  const payload = JSON.stringify(msg);
  for (const member of room.players.values()) {
    if (exceptId && member.id === exceptId) continue;
    if (member.ws && member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(payload);
    }
  }
}

function purgePlayerFromRoom(player: ServerPlayer): void {
  if (player.disconnectTimer) {
    clearTimeout(player.disconnectTimer);
    player.disconnectTimer = null;
  }
  const code = player.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  player.roomCode = null;
  if (!room) return;

  room.players.delete(player.id);
  if (room.players.size === 0) {
    if (room.countdownTimer) clearTimeout(room.countdownTimer);
    rooms.delete(code);
    return;
  }

  if (room.hostId === player.id) {
    // Prefer an actively connected player for host transfer
    const connectedMember = Array.from(room.players.values()).find((m) => m.connected);
    room.hostId = connectedMember ? connectedMember.id : room.players.keys().next().value!;
  }

  assignTeams(room);
  room.mirrorStates = computeMirrorStates(room);
  room.teamResults = computeTeamResults(room);
  broadcast(room, { type: 'player:left', playerId: player.id });
  broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
}

function resetPlayersForStart(room: ServerRoom): void {
  const stage = getStageDef(room.stageId);
  assignTeams(room);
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
  room.mirrorStates = computeMirrorStates(room);
  room.teamResults = computeTeamResults(room);
}

function createFreshPlayer(ws: WebSocket): ServerPlayer {
  const playerId = crypto.randomUUID().slice(0, 12);
  const reconnectToken = crypto.randomBytes(18).toString('hex');
  const sp: ServerPlayer = {
    id: playerId,
    reconnectToken,
    ws,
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
  players.set(playerId, sp);
  tokenToPlayerId.set(reconnectToken, playerId);
  return sp;
}

function handleMessage(
  playerRef: { current: ServerPlayer },
  ws: WebSocket,
  msg: ClientMessage
): void {
  if (msg.type === 'session:resume') {
    const existingId = tokenToPlayerId.get(String(msg.reconnectToken || ''));
    const existing = existingId ? players.get(existingId) : undefined;
    if (existing) {
      // Remove the freshly created placeholder socket player
      if (playerRef.current.id !== existing.id) {
        tokenToPlayerId.delete(playerRef.current.reconnectToken);
        players.delete(playerRef.current.id);
      }
      if (existing.disconnectTimer) {
        clearTimeout(existing.disconnectTimer);
        existing.disconnectTimer = null;
      }
      if (existing.ws && existing.ws !== ws && existing.ws.readyState === WebSocket.OPEN) {
        existing.ws.close();
      }
      existing.ws = ws;
      existing.connected = true;
      playerRef.current = existing;

      const room = existing.roomCode ? rooms.get(existing.roomCode) ?? null : null;
      send(ws, {
        type: 'session:resumed',
        playerId: existing.id,
        room: room ? toRoomSnapshot(room) : null,
        serverTimeMs: Date.now(),
      });
      if (room) {
        broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      }
      return;
    }
    send(ws, {
      type: 'session:resumed',
      playerId: playerRef.current.id,
      room: null,
      serverTimeMs: Date.now(),
    });
    return;
  }

  const player = playerRef.current;

  switch (msg.type) {
    case 'room:create': {
      purgePlayerFromRoom(player);
      player.name = sanitizeText(msg.name, 'بطل', 18);
      player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
      const roomName = sanitizeText(msg.roomName, `غرفة ${player.name}`, 28);

      const code = generateRoomCode();
      const stageId = sanitizeStageId(msg.stageId);
      const room: ServerRoom = {
        code,
        name: roomName,
        stageId,
        difficulty: sanitizeDifficulty(msg.difficulty),
        mode: sanitizeMode(msg.mode),
        targetPlayerCount: sanitizeTargetPlayerCount(stageId, msg.targetPlayerCount),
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
      resetPlayersForStart(room);
      rooms.set(code, room);
      send(player.ws, { type: 'room:state', room: toRoomSnapshot(room) });
      break;
    }

    case 'room:join': {
      const normalizedCode = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(normalizedCode);
      if (!room) {
        send(player.ws, {
          type: 'room:error',
          messageAr: 'لم يتم العثور على الغرفة. تأكد من الرمز وحاول مجدداً.',
        });
        return;
      }
      const joinStage = getStageDef(room.stageId);
      const cap = joinStage.teamMode ? room.targetPlayerCount : MAX_PLAYERS_PER_ROOM;
      if (room.players.size >= cap) {
        send(player.ws, {
          type: 'room:error',
          messageAr: `الغرفة ممتلئة حالياً (${cap}/${cap}).`,
        });
        return;
      }
      if (room.phase === 'playing' || room.phase === 'countdown') {
        send(player.ws, {
          type: 'room:error',
          messageAr: 'السباق جارٍ الآن في هذه الغرفة. انتظر انتهاء الجولة.',
        });
        return;
      }

      purgePlayerFromRoom(player);
      player.name = sanitizeText(msg.name, 'بطل', 18);
      player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
      player.roomCode = room.code;
      player.connected = true;
      player.finished = false;
      player.finishTimeMs = null;
      player.progress = 0;

      room.players.set(player.id, player);
      resetPlayersForStart(room);
      send(player.ws, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcast(
        room,
        { type: 'player:joined', player: toPublicPlayer(player, room.hostId) },
        player.id
      );
      broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      break;
    }

    case 'room:leave': {
      purgePlayerFromRoom(player);
      send(player.ws, { type: 'room:left' });
      break;
    }

    case 'room:update_profile': {
      player.name = sanitizeText(msg.name, player.name, 18);
      player.appearance = sanitizeAppearance(msg.appearance as CharacterAppearance);
      if (player.roomCode) {
        const room = rooms.get(player.roomCode);
        if (room) {
          broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
        }
      }
      break;
    }

    case 'room:configure': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id || room.phase !== 'lobby') return;
      if (msg.stageId !== undefined) room.stageId = sanitizeStageId(msg.stageId);
      if (msg.difficulty !== undefined) room.difficulty = sanitizeDifficulty(msg.difficulty);
      if (msg.mode !== undefined) room.mode = sanitizeMode(msg.mode);
      room.targetPlayerCount = sanitizeTargetPlayerCount(
        room.stageId,
        msg.targetPlayerCount !== undefined ? msg.targetPlayerCount : room.targetPlayerCount
      );
      resetPlayersForStart(room);
      broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      break;
    }

    case 'room:start': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id) return;
      if (room.phase === 'countdown' || room.phase === 'playing') return;

      const stageDef = getStageDef(room.stageId);
      const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
      if (stageDef.teamMode) {
        const required = Math.max(stageDef.minPlayers ?? 4, room.targetPlayerCount);
        if (connectedCount < required) {
          send(player.ws, {
            type: 'room:error',
            messageAr: `بانتظار اكتمال الفريق! المطلوب ${required} لاعبين (المتصلون الآن: ${connectedCount}).`,
          });
          return;
        }
      }

      if (room.countdownTimer) clearTimeout(room.countdownTimer);
      resetPlayersForStart(room);

      const now = Date.now();
      room.phase = 'countdown';
      room.countdownEndsAt = now + COUNTDOWN_MS;
      room.raceStartedAt = now + COUNTDOWN_MS;

      broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      broadcast(room, {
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
        broadcast(room, {
          type: 'room:race_start',
          raceStartedAt: room.raceStartedAt ?? startNow,
          serverTimeMs: startNow,
        });
        broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      }, COUNTDOWN_MS);
      break;
    }

    case 'room:reset': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id) return;
      if (room.countdownTimer) {
        clearTimeout(room.countdownTimer);
        room.countdownTimer = null;
      }
      room.phase = 'lobby';
      room.raceStartedAt = null;
      room.countdownEndsAt = null;
      resetPlayersForStart(room);
      broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      break;
    }

    case 'player:state': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room) return;

      const now = Date.now();
      // Basic rate limit (~35Hz cap)
      if (now - player.lastStateAt < 28) return;
      player.lastStateAt = now;

      // Server-side bounds & sanity validation per active stage
      const stageDef = getStageDef(room.stageId);
      player.x = clamp(finiteNumber(msg.x, player.x), -stageDef.boundsX - 2, stageDef.boundsX + 2);
      player.y = clamp(finiteNumber(msg.y, player.y), stageDef.boundsYMin - 4, stageDef.boundsYMax + 4);
      player.z = clamp(finiteNumber(msg.z, player.z), stageDef.boundsZMin - 4, stageDef.boundsZMax + 4);
      player.rotY = clamp(finiteNumber(msg.rotY, player.rotY), -Math.PI * 4, Math.PI * 4);
      player.vx = clamp(finiteNumber(msg.vx, 0), -40, 40);
      player.vy = clamp(finiteNumber(msg.vy, 0), -45, 45);
      player.vz = clamp(finiteNumber(msg.vz, 0), -40, 40);
      player.anim = safeAnim(msg.anim);
      if (stageDef.finishType === 'height') {
        player.progress = clamp(
          Math.round(((player.y - stageDef.startY) / Math.max(1, stageDef.finishY - stageDef.startY)) * 100),
          0,
          100
        );
      } else {
        player.progress = clamp(
          Math.round(((stageDef.startZ - player.z) / Math.max(1, stageDef.startZ - stageDef.finishZ)) * 100),
          0,
          100
        );
      }

      broadcast(
        room,
        { type: 'player:updated', player: toPublicPlayer(player, room.hostId) },
        player.id
      );

      // Broadcast synchronized mirror team physics (~15Hz cap) so every device matches
      if (stageDef.teamMode === 'mirror' && now - room.lastMirrorEmitAt >= 66) {
        room.lastMirrorEmitAt = now;
        const mirrorStates = computeMirrorStates(room);
        if (mirrorStates) {
          room.mirrorStates = mirrorStates;
          broadcast(room, { type: 'room:mirror_state', mirrorStates });
        }
      }
      break;
    }

    case 'player:finish': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || player.finished) return;
      if (room.phase !== 'playing' && room.phase !== 'countdown') return;

      // Require server-verified elapsed time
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
      room.teamResults = computeTeamResults(room);
      if (finStage.teamMode === 'mirror') {
        room.mirrorStates = computeMirrorStates(room);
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

      broadcast(room, {
        type: 'room:rankings',
        rankings: room.rankings,
        teamResults: finStage.teamMode ? room.teamResults : undefined,
      });
      broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
      break;
    }

    case 'balloon:puff': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.stageId !== 'balloon_slide') return;
      const dirX = clamp(finiteNumber(msg.dirX, 0), -1.5, 1.5);
      const dirZ = clamp(finiteNumber(msg.dirZ, -1), -1.5, 1.5);
      const power = clamp(finiteNumber(msg.power, 1), 0.2, 1.6);
      broadcast(
        room,
        { type: 'room:balloon_puff', playerId: player.id, dirX, dirZ, power },
        player.id
      );
      break;
    }

    case 'mansion:key': {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.stageId !== 'monster_mansion') return;
      const keyId = String(msg.keyId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
      if (!keyId) return;
      room.collectedMansionKeys.add(keyId);
      broadcast(room, {
        type: 'room:mansion_key',
        playerId: player.id,
        keyId,
        collectedKeys: Array.from(room.collectedMansionKeys),
      });
      break;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: rooms.size,
      players: Array.from(players.values()).filter((p) => p.connected).length,
      stages: 10,
      serverTimeMs: Date.now(),
    });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'ROOM_NOT_FOUND' });
      return;
    }
    res.json({
      code: room.code,
      name: room.name,
      phase: room.phase,
      playerCount: room.players.size,
      connectedCount: Array.from(room.players.values()).filter((p) => p.connected).length,
      maxPlayers: MAX_PLAYERS_PER_ROOM,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerRef = { current: createFreshPlayer(ws) };
    send(ws, {
      type: 'welcome',
      playerId: playerRef.current.id,
      reconnectToken: playerRef.current.reconnectToken,
      serverTimeMs: Date.now(),
    });

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString()) as ClientMessage;
        if (!parsed || typeof parsed.type !== 'string') return;
        handleMessage(playerRef, ws, parsed);
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      const player = playerRef.current;
      if (player.ws !== ws) return; // Replaced by resumed socket
      player.ws = null;
      player.connected = false;

      if (player.roomCode) {
        const room = rooms.get(player.roomCode);
        if (room) {
          broadcast(room, { type: 'room:state', room: toRoomSnapshot(room) });
        }
        // Grace period keeps player slot & room alive during short disconnects!
        if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
        player.disconnectTimer = setTimeout(() => {
          purgePlayerFromRoom(player);
          tokenToPlayerId.delete(player.reconnectToken);
          players.delete(player.id);
        }, DISCONNECT_GRACE_MS);
      } else {
        tokenToPlayerId.delete(player.reconnectToken);
        players.delete(player.id);
      }
    });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Qafzat AlAbtal server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
