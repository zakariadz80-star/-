// server.ts
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";

// src/game/types.ts
var CHARACTER_COLORS = [
  {
    id: "royal",
    nameAr: "\u0645\u0644\u0643\u064A",
    primaryColor: "#1e40af",
    secondaryColor: "#f97316",
    trimColor: "#f59e0b",
    shoeColor: "#0f172a",
    eyeGlowColor: "#fff7ed"
  },
  {
    id: "violet",
    nameAr: "\u0628\u0646\u0641\u0633\u062C\u064A",
    primaryColor: "#5b21b6",
    secondaryColor: "#fb7185",
    trimColor: "#fbbf24",
    shoeColor: "#1e1b4b",
    eyeGlowColor: "#f5f3ff"
  },
  {
    id: "orange",
    nameAr: "\u0628\u0631\u062A\u0642\u0627\u0644\u064A",
    primaryColor: "#ea580c",
    secondaryColor: "#1e3a8a",
    trimColor: "#fde047",
    shoeColor: "#172554",
    eyeGlowColor: "#fffbeb"
  },
  {
    id: "coral",
    nameAr: "\u0645\u0631\u062C\u0627\u0646\u064A",
    primaryColor: "#be123c",
    secondaryColor: "#10b981",
    trimColor: "#fbbf24",
    shoeColor: "#1f2937",
    eyeGlowColor: "#fff1f2"
  },
  {
    id: "emerald",
    nameAr: "\u0632\u0645\u0631\u062F\u064A",
    primaryColor: "#047857",
    secondaryColor: "#f59e0b",
    trimColor: "#e2e8f0",
    shoeColor: "#062c22",
    eyeGlowColor: "#ecfdf5"
  },
  {
    id: "obsidian",
    nameAr: "\u0644\u064A\u0644\u064A",
    primaryColor: "#334155",
    secondaryColor: "#f97316",
    trimColor: "#e6a817",
    shoeColor: "#0b1120",
    eyeGlowColor: "#fde68a"
  }
];
var CHARACTER_OUTFITS = [
  { id: "classic", nameAr: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A" },
  { id: "vest", nameAr: "\u0633\u062A\u0631\u0629 \u0628\u0637\u0644" },
  { id: "jersey", nameAr: "\u0642\u0645\u064A\u0635 \u0631\u064A\u0627\u0636\u064A" },
  { id: "armor", nameAr: "\u062F\u0631\u0639 \u062E\u0641\u064A\u0641" },
  { id: "scarf", nameAr: "\u0648\u0634\u0627\u062D \u0633\u0628\u0627\u0642" }
];
var CHARACTER_ACCESSORIES = [
  { id: "none", nameAr: "\u0628\u062F\u0648\u0646" },
  { id: "crest", nameAr: "\u0631\u064A\u0634\u0629 \u0627\u0644\u0635\u0642\u0631" },
  { id: "crown", nameAr: "\u062A\u0627\u062C \u0630\u0647\u0628\u064A" },
  { id: "headset", nameAr: "\u0633\u0645\u0627\u0639\u0627\u062A" },
  { id: "visor", nameAr: "\u0646\u0638\u0627\u0631\u0629 \u0633\u0631\u0639\u0629" },
  { id: "wings", nameAr: "\u0623\u062C\u0646\u062D\u0629" }
];
function sanitizeAppearance(raw) {
  const colorId = CHARACTER_COLORS.some((c) => c.id === raw?.colorId) ? raw.colorId : "royal";
  const outfit = CHARACTER_OUTFITS.some((o) => o.id === raw?.outfit) ? raw.outfit : "vest";
  const accessory = CHARACTER_ACCESSORIES.some((a) => a.id === raw?.accessory) ? raw.accessory : "crest";
  return { colorId, outfit, accessory };
}

// src/game/stages.ts
var DIFFICULTIES = [
  {
    id: "easy",
    nameAr: "\u0633\u0647\u0644",
    speedMult: 0.78,
    vanishDelayMult: 1.38,
    windMult: 0.72,
    knockMult: 0.82,
    timeMult: 1.35,
    lives: 5,
    color: "#059669"
  },
  {
    id: "medium",
    nameAr: "\u0645\u062A\u0648\u0633\u0637",
    speedMult: 1,
    vanishDelayMult: 1,
    windMult: 1,
    knockMult: 1,
    timeMult: 1,
    lives: 3,
    color: "#ea580c"
  },
  {
    id: "hard",
    nameAr: "\u0635\u0639\u0628",
    speedMult: 1.32,
    vanishDelayMult: 0.7,
    windMult: 1.32,
    knockMult: 1.24,
    timeMult: 0.8,
    lives: 2,
    color: "#d92652"
  }
];
var CHALLENGE_MODES = [
  {
    id: "race",
    nameAr: "\u0633\u0628\u0627\u0642",
    descAr: "\u0627\u0648\u0635\u0644 \u0625\u0644\u0649 \u062E\u0637 \u0627\u0644\u0646\u0647\u0627\u064A\u0629 \u0623\u0648\u0644\u0627\u064B"
  },
  {
    id: "time_trial",
    nameAr: "\u0633\u0628\u0627\u0642 \u0632\u0645\u0646\u064A",
    descAr: "\u0627\u0646\u0647\u0650 \u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u0642\u0628\u0644 \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0648\u0642\u062A"
  },
  {
    id: "survival",
    nameAr: "\u0627\u0644\u0628\u0642\u0627\u0621",
    descAr: "\u0644\u0627 \u062A\u0633\u062A\u0646\u0641\u062F \u0645\u062D\u0627\u0648\u0644\u0627\u062A\u0643 \u062D\u062A\u0649 \u0627\u0644\u0646\u0647\u0627\u064A\u0629"
  }
];
var STAGES = [
  {
    id: "hammers_hell",
    order: 1,
    nameAr: "\u062C\u062D\u064A\u0645 \u0627\u0644\u0645\u0637\u0627\u0631\u0642",
    shortDescAr: "\u0645\u0637\u0627\u0631\u0642 \u0636\u062E\u0645\u0629\u060C \u0645\u0646\u0635\u0627\u062A \u0645\u062A\u062D\u0631\u0643\u0629\u060C \u062D\u0648\u0627\u062C\u0632 \u062F\u0648\u0627\u0631\u0629 \u0648\u0645\u0646\u0627\u0637\u0642 \u062A\u0633\u0631\u064A\u0639",
    accentColor: "#ea580c",
    secondaryColor: "#1e40af",
    skyTop: "#0a1430",
    fogColor: "#2f2a57",
    fogNear: 78,
    fogFar: 235,
    hemiSky: 8952319,
    hemiGround: 3875661,
    keyColor: 16768432,
    keyIntensity: 1.85,
    rimColor: 7268279,
    finishType: "z",
    startZ: 2,
    finishZ: -146,
    startY: 0,
    finishY: 3.6,
    parTimeSec: 65,
    boundsX: 15,
    boundsZMin: -162,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: "none"
  },
  {
    id: "falling_path",
    order: 2,
    nameAr: "\u0637\u0631\u064A\u0642 \u0627\u0644\u0633\u0642\u0648\u0637",
    shortDescAr: "\u0628\u0644\u0627\u0637\u0627\u062A \u062A\u062E\u062A\u0641\u064A \u0628\u0639\u062F \u0644\u0645\u0633\u0647\u0627\u060C \u062C\u0633\u0648\u0631 \u062A\u0646\u0647\u0627\u0631 \u0648\u0642\u0641\u0632\u0627\u062A \u0637\u0648\u064A\u0644\u0629",
    accentColor: "#f59e0b",
    secondaryColor: "#5b21b6",
    skyTop: "#161036",
    fogColor: "#402652",
    fogNear: 70,
    fogFar: 225,
    hemiSky: 10980346,
    hemiGround: 4528643,
    keyColor: 16569165,
    keyIntensity: 1.85,
    rimColor: 16478597,
    finishType: "z",
    startZ: 2,
    finishZ: -148,
    startY: 0,
    finishY: 2,
    parTimeSec: 70,
    boundsX: 16,
    boundsZMin: -166,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -9,
    weather: "none"
  },
  {
    id: "crazy_vortex",
    order: 3,
    nameAr: "\u0627\u0644\u062F\u0648\u0627\u0645\u0629 \u0627\u0644\u0645\u062C\u0646\u0648\u0646\u0629",
    shortDescAr: "\u0623\u0631\u0636\u064A\u0627\u062A \u062F\u0648\u0627\u0631\u0629\u060C \u0645\u0631\u0627\u0648\u062D \u062F\u0641\u0639\u060C \u0623\u0639\u0645\u062F\u0629 \u0628\u0633\u0631\u0639\u0629 \u0645\u062A\u063A\u064A\u0631\u0629 \u0648\u0645\u0633\u0627\u0631\u0627\u062A \u0628\u062F\u064A\u0644\u0629",
    accentColor: "#059669",
    secondaryColor: "#4c1d95",
    skyTop: "#081b33",
    fogColor: "#1e2c59",
    fogNear: 72,
    fogFar: 230,
    hemiSky: 6809849,
    hemiGround: 3223169,
    keyColor: 16639626,
    keyIntensity: 1.75,
    rimColor: 3462041,
    finishType: "z",
    startZ: 2,
    finishZ: -152,
    startY: 0,
    finishY: 1.8,
    parTimeSec: 75,
    boundsX: 18,
    boundsZMin: -168,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: "none"
  },
  {
    id: "ice_race",
    order: 4,
    nameAr: "\u0633\u0628\u0627\u0642 \u0627\u0644\u062B\u0644\u062C",
    shortDescAr: "\u0623\u0631\u0636\u064A\u0627\u062A \u062C\u0644\u064A\u062F\u064A\u0629 \u0632\u0644\u0642\u0629\u060C \u0643\u0631\u0627\u062A \u062B\u0644\u062C \u0645\u062A\u062F\u062D\u0631\u062C\u0629 \u0648\u0639\u0648\u0627\u0635\u0641 \u062B\u0644\u062C\u064A\u0629",
    accentColor: "#0ea5e9",
    secondaryColor: "#1e3a8a",
    skyTop: "#0c2345",
    fogColor: "#254773",
    fogNear: 48,
    fogFar: 175,
    hemiSky: 12248829,
    hemiGround: 1981066,
    keyColor: 14742270,
    keyIntensity: 1.8,
    rimColor: 3718648,
    finishType: "z",
    startZ: 2,
    finishZ: -150,
    startY: 0,
    finishY: 1.5,
    parTimeSec: 75,
    boundsX: 16,
    boundsZMin: -166,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: "snow"
  },
  {
    id: "volcano_fire",
    order: 5,
    nameAr: "\u0627\u0644\u0628\u0631\u0643\u0627\u0646 \u0627\u0644\u0646\u0627\u0631\u064A",
    shortDescAr: "\u0645\u0646\u0635\u0627\u062A \u0641\u0648\u0642 \u0627\u0644\u062D\u0645\u0645\u060C \u0635\u062E\u0648\u0631 \u0646\u0627\u0631\u064A\u0629 \u0645\u062A\u0633\u0627\u0642\u0637\u0629 \u0648\u0623\u0639\u0645\u062F\u0629 \u0646\u0627\u0631",
    accentColor: "#dc2626",
    secondaryColor: "#ea580c",
    skyTop: "#1f0b10",
    fogColor: "#4c1717",
    fogNear: 58,
    fogFar: 205,
    hemiSky: 16628340,
    hemiGround: 8330525,
    keyColor: 16701354,
    keyIntensity: 1.85,
    rimColor: 16347926,
    finishType: "z",
    startZ: 2,
    finishZ: -148,
    startY: 0,
    finishY: 2.2,
    parTimeSec: 80,
    boundsX: 16,
    boundsZMin: -165,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 26,
    fallRespawnY: -5.5,
    weather: "embers"
  },
  {
    id: "heroes_tower",
    order: 6,
    nameAr: "\u0628\u0631\u062C \u0627\u0644\u0623\u0628\u0637\u0627\u0644",
    shortDescAr: "\u062A\u0633\u0644\u0642 \u0639\u0645\u0648\u062F\u064A\u060C \u0645\u0635\u0627\u0639\u062F \u0645\u062A\u062D\u0631\u0643\u0629 \u0648\u0645\u0637\u0627\u0631\u0642 \u062C\u0627\u0646\u0628\u064A\u0629 \u062D\u062A\u0649 \u0627\u0644\u0642\u0645\u0629",
    accentColor: "#e6a817",
    secondaryColor: "#1e40af",
    skyTop: "#0d1533",
    fogColor: "#2a2254",
    fogNear: 82,
    fogFar: 250,
    hemiSky: 12891645,
    hemiGround: 1976635,
    keyColor: 16707722,
    keyIntensity: 1.9,
    rimColor: 3718648,
    finishType: "height",
    startZ: 12,
    finishZ: 0,
    startY: 0,
    finishY: 36,
    parTimeSec: 95,
    boundsX: 26,
    boundsZMin: -28,
    boundsZMax: 28,
    boundsYMin: -12,
    boundsYMax: 60,
    fallRespawnY: -8,
    weather: "none"
  },
  {
    id: "mirror_team",
    order: 7,
    nameAr: "\u062A\u062D\u062F\u064A \u0627\u0644\u0645\u0631\u0622\u0629",
    shortDescAr: "\u0641\u0631\u064A\u0642\u0627\u0646 \xD7 \u0644\u0627\u0639\u0628\u064A\u0646 \u064A\u062D\u0645\u0644\u0627\u0646 \u0645\u0631\u0622\u0629 \u0639\u0645\u0644\u0627\u0642\u0629 \u0645\u062A\u0648\u0627\u0632\u0646\u0629 \u0646\u062D\u0648 \u0627\u0644\u0646\u0647\u0627\u064A\u0629",
    accentColor: "#0284c7",
    secondaryColor: "#d92652",
    skyTop: "#071739",
    fogColor: "#1f3668",
    fogNear: 74,
    fogFar: 245,
    hemiSky: 12248829,
    hemiGround: 1981066,
    keyColor: 16708551,
    keyIntensity: 1.9,
    rimColor: 3718648,
    finishType: "z",
    startZ: 2,
    finishZ: -158,
    startY: 0,
    finishY: 2,
    parTimeSec: 95,
    boundsX: 16,
    boundsZMin: -176,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: "none",
    teamMode: "mirror",
    minPlayers: 4,
    maxPlayers: 4,
    allowedPlayerCounts: [4],
    teamCount: 2
  },
  {
    id: "chain_team",
    order: 8,
    nameAr: "\u062A\u062D\u062F\u064A \u0627\u0644\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062D\u062F\u064A\u062F\u064A\u0629",
    shortDescAr: "4 \u0625\u0644\u0649 6 \u0644\u0627\u0639\u0628\u064A\u0646 \u0645\u0642\u064A\u062F\u064A\u0646 \u0628\u0633\u0644\u0633\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u0648\u0642 \u0627\u0644\u062D\u0645\u0645 \u0648\u0627\u0644\u062C\u0633\u0648\u0631 \u0627\u0644\u0645\u0646\u0647\u0627\u0631\u0629",
    accentColor: "#b45309",
    secondaryColor: "#dc2626",
    skyTop: "#1a0c10",
    fogColor: "#431a14",
    fogNear: 64,
    fogFar: 225,
    hemiSky: 16628340,
    hemiGround: 8138002,
    keyColor: 16639626,
    keyIntensity: 1.85,
    rimColor: 16347926,
    finishType: "z",
    startZ: 2,
    finishZ: -168,
    startY: 0,
    finishY: 2.4,
    parTimeSec: 110,
    boundsX: 16,
    boundsZMin: -186,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 26,
    fallRespawnY: -8.5,
    weather: "embers",
    teamMode: "chain",
    minPlayers: 4,
    maxPlayers: 6,
    allowedPlayerCounts: [4, 5, 6],
    teamCount: 1
  }
];
function getStageDef(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}
function sanitizeStageId(raw) {
  return STAGES.some((s) => s.id === raw) ? raw : "hammers_hell";
}
function sanitizeDifficulty(raw) {
  return DIFFICULTIES.some((d) => d.id === raw) ? raw : "medium";
}
function sanitizeMode(raw) {
  return CHALLENGE_MODES.some((m) => m.id === raw) ? raw : "race";
}
function sanitizeTargetPlayerCount(stageId, raw) {
  const def = getStageDef(stageId);
  const num = typeof raw === "number" && Number.isFinite(raw) ? Math.round(raw) : void 0;
  if (def.allowedPlayerCounts && def.allowedPlayerCounts.length > 0) {
    if (num !== void 0 && def.allowedPlayerCounts.includes(num)) return num;
    return def.allowedPlayerCounts[0];
  }
  return 12;
}

// server.ts
var PORT = Number(process.env.PORT || 3e3);
var MAX_PLAYERS_PER_ROOM = 12;
var COUNTDOWN_MS = 3e3;
var DISCONNECT_GRACE_MS = 2e4;
var ALLOWED_ANIMS = /* @__PURE__ */ new Set([
  "idle",
  "walk",
  "run",
  "sprint",
  "jump",
  "double_jump",
  "fall",
  "land",
  "slide",
  "roll",
  "dash",
  "stumble",
  "knockback",
  "victory"
]);
var rooms = /* @__PURE__ */ new Map();
var players = /* @__PURE__ */ new Map();
var tokenToPlayerId = /* @__PURE__ */ new Map();
var ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateRoomCode() {
  let code = "";
  do {
    code = "";
    for (let i = 0; i < 5; i++) {
      code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}
function sanitizeText(raw, fallback, maxLen = 18) {
  const cleaned = String(raw ?? "").trim().slice(0, maxLen);
  return cleaned || fallback;
}
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
function finiteNumber(n, fallback = 0) {
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}
function safeAnim(raw) {
  return ALLOWED_ANIMS.has(raw) ? raw : "idle";
}
function send(ws, msg) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}
function toPublicPlayer(p, hostId) {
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
    chainOrder: p.chainOrder ?? 0
  };
}
function assignTeams(room) {
  const stageDef = getStageDef(room.stageId);
  const members = Array.from(room.players.values());
  if (stageDef.teamMode === "mirror") {
    members.forEach((m, idx) => {
      m.teamId = idx < 2 ? "teamA" : "teamB";
      m.chainOrder = idx % 2;
    });
  } else if (stageDef.teamMode === "chain") {
    members.forEach((m, idx) => {
      m.teamId = "teamA";
      m.chainOrder = idx;
    });
  } else {
    members.forEach((m, idx) => {
      m.teamId = null;
      m.chainOrder = idx;
    });
  }
}
function computeMirrorStates(room) {
  const stageDef = getStageDef(room.stageId);
  if (stageDef.teamMode !== "mirror") return void 0;
  const members = Array.from(room.players.values());
  const buildFor = (tid) => {
    const team = members.filter((m) => m.teamId === tid);
    const finishedCount = team.filter((m) => m.finished).length;
    const finished = team.length >= 2 && finishedCount >= 2;
    const finishTimeMs = finished ? Math.max(...team.map((m) => m.finishTimeMs ?? 0)) : null;
    if (team.length < 2) {
      const p = team[0];
      return {
        teamId: tid,
        tiltDeg: 0,
        distance: 0,
        broken: false,
        centerX: p?.x ?? (tid === "teamA" ? -4.4 : 4.4),
        centerY: p?.y ?? 0,
        centerZ: p?.z ?? 2,
        yaw: 0,
        membersFinished: finishedCount,
        finished,
        finishTimeMs
      };
    }
    const [p1, p2] = team;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dz = p2.z - p1.z;
    const horiz = Math.max(0.05, Math.hypot(dx, dz));
    const dist = Math.hypot(dx, dy, dz);
    const tiltDeg = Math.round(Math.abs(Math.atan2(dy, horiz) * 180 / Math.PI));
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
      finishTimeMs
    };
  };
  return {
    teamA: buildFor("teamA"),
    teamB: buildFor("teamB")
  };
}
function computeTeamResults(room) {
  const stageDef = getStageDef(room.stageId);
  if (!stageDef.teamMode) return [];
  const members = Array.from(room.players.values());
  if (stageDef.teamMode === "mirror") {
    const ids = ["teamA", "teamB"];
    const entries = ids.map((tid) => {
      const list = members.filter((m) => m.teamId === tid);
      const finishedCount2 = list.filter((m) => m.finished).length;
      const allDone2 = list.length >= 2 && finishedCount2 >= 2;
      return {
        teamId: tid,
        nameAr: tid === "teamA" ? "\u0627\u0644\u0641\u0631\u064A\u0642 \u0627\u0644\u0623\u0632\u0631\u0642" : "\u0627\u0644\u0641\u0631\u064A\u0642 \u0627\u0644\u0645\u0631\u062C\u0627\u0646\u064A",
        members: list.map((m) => m.name),
        membersFinished: finishedCount2,
        membersTotal: Math.max(2, list.length),
        finished: allDone2,
        finishTimeMs: allDone2 ? Math.max(...list.map((m) => m.finishTimeMs ?? 0)) : null,
        rank: 0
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
      teamId: "teamA",
      nameAr: "\u0641\u0631\u064A\u0642 \u0627\u0644\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062D\u062F\u064A\u062F\u064A\u0629",
      members: members.map((m) => m.name),
      membersFinished: finishedCount,
      membersTotal: total,
      finished: allDone,
      finishTimeMs: allDone ? Math.max(...members.map((m) => m.finishTimeMs ?? 0)) : null,
      rank: 1
    }
  ];
}
function toRoomSnapshot(room) {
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
    teamResults: stageDef.teamMode ? computeTeamResults(room) : void 0,
    mirrorStates: room.mirrorStates,
    raceStartedAt: room.raceStartedAt,
    countdownEndsAt: room.countdownEndsAt,
    serverTimeMs: Date.now()
  };
}
function broadcast(room, msg, exceptId) {
  const payload = JSON.stringify(msg);
  for (const member of room.players.values()) {
    if (exceptId && member.id === exceptId) continue;
    if (member.ws && member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(payload);
    }
  }
}
function purgePlayerFromRoom(player) {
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
    const connectedMember = Array.from(room.players.values()).find((m) => m.connected);
    room.hostId = connectedMember ? connectedMember.id : room.players.keys().next().value;
  }
  assignTeams(room);
  room.mirrorStates = computeMirrorStates(room);
  room.teamResults = computeTeamResults(room);
  broadcast(room, { type: "player:left", playerId: player.id });
  broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
}
function resetPlayersForStart(room) {
  const stage = getStageDef(room.stageId);
  assignTeams(room);
  room.rankings = [];
  const members = Array.from(room.players.values());
  if (stage.teamMode === "mirror") {
    const mirrorXs = [-6, -2.8, 2.8, 6];
    members.forEach((member, slot) => {
      member.x = mirrorXs[slot] ?? (slot % 4 - 1.5) * 2.8;
      member.y = stage.startY;
      member.z = stage.startZ;
      member.rotY = 0;
      member.vx = 0;
      member.vy = 0;
      member.vz = 0;
      member.anim = "idle";
      member.progress = 0;
      member.finished = false;
      member.finishTimeMs = null;
    });
  } else if (stage.teamMode === "chain") {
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
      member.anim = "idle";
      member.progress = 0;
      member.finished = false;
      member.finishTimeMs = null;
    });
  } else {
    members.forEach((member, slot) => {
      const laneOffset = (slot % 4 - 1.5) * 2.4;
      const rowOffset = Math.floor(slot / 4) * 2.2;
      member.x = laneOffset;
      member.y = stage.startY;
      member.z = stage.startZ + rowOffset;
      member.rotY = 0;
      member.vx = 0;
      member.vy = 0;
      member.vz = 0;
      member.anim = "idle";
      member.progress = 0;
      member.finished = false;
      member.finishTimeMs = null;
    });
  }
  room.mirrorStates = computeMirrorStates(room);
  room.teamResults = computeTeamResults(room);
}
function createFreshPlayer(ws) {
  const playerId = crypto.randomUUID().slice(0, 12);
  const reconnectToken = crypto.randomBytes(18).toString("hex");
  const sp = {
    id: playerId,
    reconnectToken,
    ws,
    roomCode: null,
    disconnectTimer: null,
    lastStateAt: 0,
    name: "\u0628\u0637\u0644",
    appearance: sanitizeAppearance(void 0),
    x: 0,
    y: 0,
    z: 2,
    rotY: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    anim: "idle",
    progress: 0,
    finished: false,
    finishTimeMs: null,
    connected: true
  };
  players.set(playerId, sp);
  tokenToPlayerId.set(reconnectToken, playerId);
  return sp;
}
function handleMessage(playerRef, ws, msg) {
  if (msg.type === "session:resume") {
    const existingId = tokenToPlayerId.get(String(msg.reconnectToken || ""));
    const existing = existingId ? players.get(existingId) : void 0;
    if (existing) {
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
        type: "session:resumed",
        playerId: existing.id,
        room: room ? toRoomSnapshot(room) : null,
        serverTimeMs: Date.now()
      });
      if (room) {
        broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      }
      return;
    }
    send(ws, {
      type: "session:resumed",
      playerId: playerRef.current.id,
      room: null,
      serverTimeMs: Date.now()
    });
    return;
  }
  const player = playerRef.current;
  switch (msg.type) {
    case "room:create": {
      purgePlayerFromRoom(player);
      player.name = sanitizeText(msg.name, "\u0628\u0637\u0644", 18);
      player.appearance = sanitizeAppearance(msg.appearance);
      const roomName = sanitizeText(msg.roomName, `\u063A\u0631\u0641\u0629 ${player.name}`, 28);
      const code = generateRoomCode();
      const stageId = sanitizeStageId(msg.stageId);
      const room = {
        code,
        name: roomName,
        stageId,
        difficulty: sanitizeDifficulty(msg.difficulty),
        mode: sanitizeMode(msg.mode),
        targetPlayerCount: sanitizeTargetPlayerCount(stageId, msg.targetPlayerCount),
        hostId: player.id,
        phase: "lobby",
        players: /* @__PURE__ */ new Map([[player.id, player]]),
        rankings: [],
        teamResults: [],
        lastMirrorEmitAt: 0,
        raceStartedAt: null,
        countdownEndsAt: null,
        countdownTimer: null
      };
      player.roomCode = code;
      player.connected = true;
      resetPlayersForStart(room);
      rooms.set(code, room);
      send(player.ws, { type: "room:state", room: toRoomSnapshot(room) });
      break;
    }
    case "room:join": {
      const normalizedCode = String(msg.code || "").trim().toUpperCase();
      const room = rooms.get(normalizedCode);
      if (!room) {
        send(player.ws, {
          type: "room:error",
          messageAr: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u0639\u062B\u0648\u0631 \u0639\u0644\u0649 \u0627\u0644\u063A\u0631\u0641\u0629. \u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0631\u0645\u0632 \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
        });
        return;
      }
      const joinStage = getStageDef(room.stageId);
      const cap = joinStage.teamMode ? room.targetPlayerCount : MAX_PLAYERS_PER_ROOM;
      if (room.players.size >= cap) {
        send(player.ws, {
          type: "room:error",
          messageAr: `\u0627\u0644\u063A\u0631\u0641\u0629 \u0645\u0645\u062A\u0644\u0626\u0629 \u062D\u0627\u0644\u064A\u0627\u064B (${cap}/${cap}).`
        });
        return;
      }
      if (room.phase === "playing" || room.phase === "countdown") {
        send(player.ws, {
          type: "room:error",
          messageAr: "\u0627\u0644\u0633\u0628\u0627\u0642 \u062C\u0627\u0631\u064D \u0627\u0644\u0622\u0646 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u063A\u0631\u0641\u0629. \u0627\u0646\u062A\u0638\u0631 \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u062C\u0648\u0644\u0629."
        });
        return;
      }
      purgePlayerFromRoom(player);
      player.name = sanitizeText(msg.name, "\u0628\u0637\u0644", 18);
      player.appearance = sanitizeAppearance(msg.appearance);
      player.roomCode = room.code;
      player.connected = true;
      player.finished = false;
      player.finishTimeMs = null;
      player.progress = 0;
      room.players.set(player.id, player);
      resetPlayersForStart(room);
      send(player.ws, { type: "room:state", room: toRoomSnapshot(room) });
      broadcast(
        room,
        { type: "player:joined", player: toPublicPlayer(player, room.hostId) },
        player.id
      );
      broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      break;
    }
    case "room:leave": {
      purgePlayerFromRoom(player);
      send(player.ws, { type: "room:left" });
      break;
    }
    case "room:update_profile": {
      player.name = sanitizeText(msg.name, player.name, 18);
      player.appearance = sanitizeAppearance(msg.appearance);
      if (player.roomCode) {
        const room = rooms.get(player.roomCode);
        if (room) {
          broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
        }
      }
      break;
    }
    case "room:configure": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id || room.phase !== "lobby") return;
      if (msg.stageId !== void 0) room.stageId = sanitizeStageId(msg.stageId);
      if (msg.difficulty !== void 0) room.difficulty = sanitizeDifficulty(msg.difficulty);
      if (msg.mode !== void 0) room.mode = sanitizeMode(msg.mode);
      room.targetPlayerCount = sanitizeTargetPlayerCount(
        room.stageId,
        msg.targetPlayerCount !== void 0 ? msg.targetPlayerCount : room.targetPlayerCount
      );
      resetPlayersForStart(room);
      broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      break;
    }
    case "room:start": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id) return;
      if (room.phase === "countdown" || room.phase === "playing") return;
      const stageDef = getStageDef(room.stageId);
      const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
      if (stageDef.teamMode) {
        const required = Math.max(stageDef.minPlayers ?? 4, room.targetPlayerCount);
        if (connectedCount < required) {
          send(player.ws, {
            type: "room:error",
            messageAr: `\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0643\u062A\u0645\u0627\u0644 \u0627\u0644\u0641\u0631\u064A\u0642! \u0627\u0644\u0645\u0637\u0644\u0648\u0628 ${required} \u0644\u0627\u0639\u0628\u064A\u0646 (\u0627\u0644\u0645\u062A\u0635\u0644\u0648\u0646 \u0627\u0644\u0622\u0646: ${connectedCount}).`
          });
          return;
        }
      }
      if (room.countdownTimer) clearTimeout(room.countdownTimer);
      resetPlayersForStart(room);
      const now = Date.now();
      room.phase = "countdown";
      room.countdownEndsAt = now + COUNTDOWN_MS;
      room.raceStartedAt = now + COUNTDOWN_MS;
      broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      broadcast(room, {
        type: "room:countdown",
        stageId: room.stageId,
        difficulty: room.difficulty,
        mode: room.mode,
        targetPlayerCount: room.targetPlayerCount,
        countdownEndsAt: room.countdownEndsAt,
        raceStartedAt: room.raceStartedAt,
        serverTimeMs: now
      });
      room.countdownTimer = setTimeout(() => {
        room.phase = "playing";
        room.countdownTimer = null;
        const startNow = Date.now();
        broadcast(room, {
          type: "room:race_start",
          raceStartedAt: room.raceStartedAt ?? startNow,
          serverTimeMs: startNow
        });
        broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      }, COUNTDOWN_MS);
      break;
    }
    case "room:reset": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.hostId !== player.id) return;
      if (room.countdownTimer) {
        clearTimeout(room.countdownTimer);
        room.countdownTimer = null;
      }
      room.phase = "lobby";
      room.raceStartedAt = null;
      room.countdownEndsAt = null;
      resetPlayersForStart(room);
      broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      break;
    }
    case "player:state": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room) return;
      const now = Date.now();
      if (now - player.lastStateAt < 28) return;
      player.lastStateAt = now;
      const stageDef = getStageDef(room.stageId);
      player.x = clamp(finiteNumber(msg.x, player.x), -stageDef.boundsX - 2, stageDef.boundsX + 2);
      player.y = clamp(finiteNumber(msg.y, player.y), stageDef.boundsYMin - 4, stageDef.boundsYMax + 4);
      player.z = clamp(finiteNumber(msg.z, player.z), stageDef.boundsZMin - 4, stageDef.boundsZMax + 4);
      player.rotY = clamp(finiteNumber(msg.rotY, player.rotY), -Math.PI * 4, Math.PI * 4);
      player.vx = clamp(finiteNumber(msg.vx, 0), -40, 40);
      player.vy = clamp(finiteNumber(msg.vy, 0), -45, 45);
      player.vz = clamp(finiteNumber(msg.vz, 0), -40, 40);
      player.anim = safeAnim(msg.anim);
      if (stageDef.finishType === "height") {
        player.progress = clamp(
          Math.round((player.y - stageDef.startY) / Math.max(1, stageDef.finishY - stageDef.startY) * 100),
          0,
          100
        );
      } else {
        player.progress = clamp(
          Math.round((stageDef.startZ - player.z) / Math.max(1, stageDef.startZ - stageDef.finishZ) * 100),
          0,
          100
        );
      }
      broadcast(
        room,
        { type: "player:updated", player: toPublicPlayer(player, room.hostId) },
        player.id
      );
      if (stageDef.teamMode === "mirror" && now - room.lastMirrorEmitAt >= 66) {
        room.lastMirrorEmitAt = now;
        const mirrorStates = computeMirrorStates(room);
        if (mirrorStates) {
          room.mirrorStates = mirrorStates;
          broadcast(room, { type: "room:mirror_state", mirrorStates });
        }
      }
      break;
    }
    case "player:finish": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || player.finished) return;
      if (room.phase !== "playing" && room.phase !== "countdown") return;
      const elapsed = room.raceStartedAt ? Math.max(0, Date.now() - room.raceStartedAt) : Math.max(0, finiteNumber(msg.finishTimeMs, 0));
      player.finished = true;
      player.finishTimeMs = elapsed;
      player.progress = 100;
      player.anim = "victory";
      if (!room.rankings.some((r) => r.id === player.id)) {
        room.rankings.push({
          id: player.id,
          name: player.name,
          appearance: player.appearance,
          finishTimeMs: elapsed,
          rank: room.rankings.length + 1,
          teamId: player.teamId ?? null
        });
        room.rankings.sort((a, b) => a.finishTimeMs - b.finishTimeMs);
        room.rankings.forEach((entry, idx) => {
          entry.rank = idx + 1;
        });
      }
      const finStage = getStageDef(room.stageId);
      room.teamResults = computeTeamResults(room);
      if (finStage.teamMode === "mirror") {
        room.mirrorStates = computeMirrorStates(room);
        const bothTeamsFinished = room.teamResults.length > 0 && room.teamResults.every((t) => t.finished);
        if (bothTeamsFinished || room.rankings.length >= room.players.size) {
          room.phase = "finished";
        }
      } else if (finStage.teamMode === "chain") {
        if (room.rankings.length >= room.players.size) {
          room.phase = "finished";
        }
      } else if (room.rankings.length >= room.players.size) {
        room.phase = "finished";
      }
      broadcast(room, {
        type: "room:rankings",
        rankings: room.rankings,
        teamResults: finStage.teamMode ? room.teamResults : void 0
      });
      broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
      break;
    }
  }
}
async function startServer() {
  const app = express();
  app.use(express.json());
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      rooms: rooms.size,
      players: Array.from(players.values()).filter((p) => p.connected).length,
      stages: 8,
      serverTimeMs: Date.now()
    });
  });
  app.get("/api/rooms/:code", (req, res) => {
    const code = String(req.params.code || "").toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: "ROOM_NOT_FOUND" });
      return;
    }
    res.json({
      code: room.code,
      name: room.name,
      phase: room.phase,
      playerCount: room.players.size,
      connectedCount: Array.from(room.players.values()).filter((p) => p.connected).length,
      maxPlayers: MAX_PLAYERS_PER_ROOM
    });
  });
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (ws) => {
    const playerRef = { current: createFreshPlayer(ws) };
    send(ws, {
      type: "welcome",
      playerId: playerRef.current.id,
      reconnectToken: playerRef.current.reconnectToken,
      serverTimeMs: Date.now()
    });
    ws.on("message", (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed.type !== "string") return;
        handleMessage(playerRef, ws, parsed);
      } catch {
      }
    });
    ws.on("close", () => {
      const player = playerRef.current;
      if (player.ws !== ws) return;
      player.ws = null;
      player.connected = false;
      if (player.roomCode) {
        const room = rooms.get(player.roomCode);
        if (room) {
          broadcast(room, { type: "room:state", room: toRoomSnapshot(room) });
        }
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
  const isProduction = process.env.NODE_ENV === "production";
  const distDir = path.resolve(process.cwd(), "dist");
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Qafzat AlAbtal server listening on port ${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
