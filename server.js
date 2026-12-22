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
    primaryColor: "#2563eb",
    secondaryColor: "#ff7a18",
    trimColor: "#ffd166",
    shoeColor: "#0f172a",
    eyeGlowColor: "#fff7ed"
  },
  {
    id: "violet",
    nameAr: "\u0628\u0646\u0641\u0633\u062C\u064A",
    primaryColor: "#7c3aed",
    secondaryColor: "#ff5c8a",
    trimColor: "#fde047",
    shoeColor: "#2e1065",
    eyeGlowColor: "#f5f3ff"
  },
  {
    id: "orange",
    nameAr: "\u0628\u0631\u062A\u0642\u0627\u0644\u064A",
    primaryColor: "#ff6b00",
    secondaryColor: "#0ea5e9",
    trimColor: "#fef08a",
    shoeColor: "#1e3a8a",
    eyeGlowColor: "#fffbeb"
  },
  {
    id: "coral",
    nameAr: "\u0645\u0631\u062C\u0627\u0646\u064A",
    primaryColor: "#ff3b6b",
    secondaryColor: "#00d2a0",
    trimColor: "#ffd166",
    shoeColor: "#1f2937",
    eyeGlowColor: "#fff1f2"
  },
  {
    id: "emerald",
    nameAr: "\u0632\u0645\u0631\u062F\u064A",
    primaryColor: "#10b981",
    secondaryColor: "#fbbf24",
    trimColor: "#f8fafc",
    shoeColor: "#064e3b",
    eyeGlowColor: "#ecfdf5"
  },
  {
    id: "obsidian",
    nameAr: "\u0644\u064A\u0644\u064A",
    primaryColor: "#334155",
    secondaryColor: "#ff7a18",
    trimColor: "#fbbf24",
    shoeColor: "#0b1120",
    eyeGlowColor: "#fde68a"
  },
  {
    id: "sky",
    nameAr: "\u0633\u0645\u0627\u0648\u064A",
    primaryColor: "#06b6d4",
    secondaryColor: "#f43f5e",
    trimColor: "#ffffff",
    shoeColor: "#0e7490",
    eyeGlowColor: "#ecfeff"
  },
  {
    id: "sunny",
    nameAr: "\u0634\u0645\u0633\u064A",
    primaryColor: "#facc15",
    secondaryColor: "#ec4899",
    trimColor: "#38bdf8",
    shoeColor: "#854d0e",
    eyeGlowColor: "#fefce8"
  },
  {
    id: "berry",
    nameAr: "\u062A\u0648\u062A\u064A",
    primaryColor: "#ec4899",
    secondaryColor: "#38bdf8",
    trimColor: "#fef08a",
    shoeColor: "#831843",
    eyeGlowColor: "#fdf2f8"
  },
  {
    id: "mint",
    nameAr: "\u0646\u0639\u0646\u0627\u0639\u064A",
    primaryColor: "#2dd4bf",
    secondaryColor: "#8b5cf6",
    trimColor: "#fef08a",
    shoeColor: "#134e4a",
    eyeGlowColor: "#f0fdfa"
  }
];
var CHARACTER_OUTFITS = [
  { id: "classic", nameAr: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A" },
  { id: "vest", nameAr: "\u0633\u062A\u0631\u0629 \u0628\u0637\u0644" },
  { id: "jersey", nameAr: "\u0642\u0645\u064A\u0635 \u0631\u064A\u0627\u0636\u064A" },
  { id: "armor", nameAr: "\u062F\u0631\u0639 \u062E\u0641\u064A\u0641" },
  { id: "scarf", nameAr: "\u0648\u0634\u0627\u062D \u0633\u0628\u0627\u0642" },
  { id: "knight", nameAr: "\u0641\u0627\u0631\u0633" },
  { id: "ninja", nameAr: "\u0646\u064A\u0646\u062C\u0627" },
  { id: "astronaut", nameAr: "\u0631\u0627\u0626\u062F \u0641\u0636\u0627\u0621" },
  { id: "pirate", nameAr: "\u0642\u0631\u0635\u0627\u0646" },
  { id: "champion", nameAr: "\u0628\u062F\u0644\u0629 \u0627\u0644\u0628\u0637\u0644" }
];
var CHARACTER_ACCESSORIES = [
  { id: "none", nameAr: "\u0628\u062F\u0648\u0646" },
  { id: "crest", nameAr: "\u0631\u064A\u0634\u0629 \u0627\u0644\u0635\u0642\u0631" },
  { id: "crown", nameAr: "\u062A\u0627\u062C \u0630\u0647\u0628\u064A" },
  { id: "headset", nameAr: "\u0633\u0645\u0627\u0639\u0627\u062A" },
  { id: "visor", nameAr: "\u0646\u0638\u0627\u0631\u0629 \u0633\u0631\u0639\u0629" },
  { id: "wings", nameAr: "\u0623\u062C\u0646\u062D\u0629" },
  { id: "halo", nameAr: "\u0647\u0627\u0644\u0629 \u0645\u0636\u064A\u0626\u0629" },
  { id: "cape", nameAr: "\u0639\u0628\u0627\u0621\u0629 \u0627\u0644\u0623\u0628\u0637\u0627\u0644" }
];
var CHARACTER_HATS = [
  { id: "none", nameAr: "\u0628\u062F\u0648\u0646" },
  { id: "cap", nameAr: "\u0642\u0628\u0639\u0629 \u0631\u064A\u0627\u0636\u064A\u0629" },
  { id: "party_hat", nameAr: "\u0642\u0628\u0639\u0629 \u0627\u062D\u062A\u0641\u0627\u0644" },
  { id: "pirate_hat", nameAr: "\u0642\u0628\u0639\u0629 \u0642\u0631\u0635\u0627\u0646" },
  { id: "wizard", nameAr: "\u0642\u0628\u0639\u0629 \u0633\u0627\u062D\u0631" },
  { id: "viking", nameAr: "\u062E\u0648\u0630\u0629 \u0641\u0627\u064A\u0643\u0646\u063A" },
  { id: "bunny_ears", nameAr: "\u0623\u0630\u0646\u0627 \u0623\u0631\u0646\u0628" }
];
var CHARACTER_GLASSES = [
  { id: "none", nameAr: "\u0628\u062F\u0648\u0646" },
  { id: "shades", nameAr: "\u0646\u0638\u0627\u0631\u0629 \u0634\u0645\u0633\u064A\u0629" },
  { id: "round_gold", nameAr: "\u0630\u0647\u0628\u064A\u0629 \u062F\u0627\u0626\u0631\u064A\u0629" },
  { id: "cyber", nameAr: "\u0646\u0638\u0627\u0631\u0629 \u0645\u0633\u062A\u0642\u0628\u0644\u064A\u0629" },
  { id: "star_shades", nameAr: "\u0646\u0638\u0627\u0631\u0629 \u0627\u0644\u0646\u062C\u0648\u0645" },
  { id: "mask_hero", nameAr: "\u0642\u0646\u0627\u0639 \u0628\u0637\u0644" }
];
var CHARACTER_SHOES = [
  { id: "classic", nameAr: "\u0643\u0644\u0627\u0633\u064A\u0643\u064A" },
  { id: "turbo", nameAr: "\u062D\u0630\u0627\u0621 \u062A\u064A\u0631\u0628\u0648" },
  { id: "boots", nameAr: "\u062C\u0632\u0645\u0629 \u0645\u063A\u0627\u0645\u0631" },
  { id: "golden", nameAr: "\u062D\u0630\u0627\u0621 \u0630\u0647\u0628\u064A" },
  { id: "spring", nameAr: "\u062D\u0630\u0627\u0621 \u0627\u0644\u0642\u0641\u0632" }
];
var CHARACTER_EMOTES = [
  { id: "victory_hop", nameAr: "\u0642\u0641\u0632\u0629 \u0627\u0644\u0646\u0635\u0631" },
  { id: "wave", nameAr: "\u062A\u062D\u064A\u0629 \u0648\u062F\u064A\u0629" },
  { id: "spin_dance", nameAr: "\u0631\u0642\u0635\u0629 \u0627\u0644\u062F\u0648\u0631\u0627\u0646" },
  { id: "muscle_flex", nameAr: "\u0627\u0633\u062A\u0639\u0631\u0627\u0636 \u0627\u0644\u0642\u0648\u0629" },
  { id: "robot", nameAr: "\u0631\u0642\u0635\u0629 \u0627\u0644\u0631\u0648\u0628\u0648\u062A" },
  { id: "clap", nameAr: "\u062A\u0635\u0641\u064A\u0642 \u062D\u0645\u0627\u0633\u064A" }
];
function sanitizeAppearance(raw) {
  const colorId = CHARACTER_COLORS.some((c) => c.id === raw?.colorId) ? raw.colorId : "royal";
  const outfit = CHARACTER_OUTFITS.some((o) => o.id === raw?.outfit) ? raw.outfit : "vest";
  const accessory = CHARACTER_ACCESSORIES.some((a) => a.id === raw?.accessory) ? raw.accessory : "crest";
  const hat = CHARACTER_HATS.some((h) => h.id === raw?.hat) ? raw.hat : "none";
  const glasses = CHARACTER_GLASSES.some((g) => g.id === raw?.glasses) ? raw.glasses : "none";
  const shoeStyle = CHARACTER_SHOES.some((s) => s.id === raw?.shoeStyle) ? raw.shoeStyle : "classic";
  const emote = CHARACTER_EMOTES.some((e) => e.id === raw?.emote) ? raw.emote : "victory_hop";
  return { colorId, outfit, accessory, hat, glasses, shoeStyle, emote };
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
    category: "race",
    nameAr: "\u062C\u062D\u064A\u0645 \u0627\u0644\u0645\u0637\u0627\u0631\u0642",
    shortDescAr: "\u0645\u0637\u0627\u0631\u0642 \u0636\u062E\u0645\u0629\u060C \u0645\u0646\u0635\u0627\u062A \u0645\u062A\u062D\u0631\u0643\u0629\u060C \u062D\u0648\u0627\u062C\u0632 \u062F\u0648\u0627\u0631\u0629\u060C \u0645\u0645\u0631\u0627\u062A \u0633\u0631\u064A\u0629 \u0648\u0645\u0646\u0627\u0637\u0642 \u062A\u0633\u0631\u064A\u0639",
    howToPlayAr: "\u062A\u0648\u0642\u0651\u062A \u0642\u0641\u0632\u0627\u062A\u0643 \u0628\u064A\u0646 \u0627\u0644\u0645\u0637\u0627\u0631\u0642 \u0627\u0644\u0645\u062A\u0623\u0631\u062C\u062D\u0629 \u0648\u0627\u0633\u062A\u062E\u062F\u0645 \u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0642\u0641\u0632 \u0648\u0627\u0644\u062A\u0633\u0631\u064A\u0639 \u0648\u0627\u0643\u062A\u0634\u0641 \u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0633\u0631\u064A \u0644\u0644\u0646\u062C\u0648\u0645.",
    accentColor: "#ff7a18",
    secondaryColor: "#2563eb",
    skyTop: "#1d8cf8",
    fogColor: "#8fd3fe",
    fogNear: 110,
    fogFar: 320,
    hemiSky: 14412542,
    hemiGround: 3900150,
    keyColor: 16775388,
    keyIntensity: 2.1,
    rimColor: 3462041,
    finishType: "z",
    startZ: 2,
    finishZ: -214,
    startY: 0,
    finishY: 4.8,
    parTimeSec: 95,
    boundsX: 18,
    boundsZMin: -234,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 28,
    fallRespawnY: -9,
    weather: "none"
  },
  {
    id: "falling_path",
    order: 2,
    category: "survival",
    nameAr: "\u0637\u0631\u064A\u0642 \u0627\u0644\u0633\u0642\u0648\u0637",
    shortDescAr: "\u0628\u0644\u0627\u0637\u0627\u062A \u062A\u062A\u0644\u0627\u0634\u0649\u060C \u062C\u0633\u0648\u0631 \u0645\u0646\u0647\u0627\u0631\u0629\u060C \u0642\u0641\u0632\u0627\u062A \u0637\u0648\u064A\u0644\u0629 \u0648\u0645\u0645\u0631\u0627\u062A \u0647\u0631\u0648\u0628 \u0633\u0631\u064A\u0629",
    howToPlayAr: "\u0627\u0628\u0642\u064E \u0645\u062A\u062D\u0631\u0643\u0627\u064B \u062F\u0627\u0626\u0645\u0627\u064B \u0648\u0644\u0627 \u062A\u062A\u0648\u0642\u0641 \u0639\u0644\u0649 \u0628\u0644\u0627\u0637\u0629 \u0648\u0627\u062D\u062F\u0629\u060C \u0648\u0627\u0633\u062A\u063A\u0644 \u0627\u0644\u062C\u0632\u0631 \u0627\u0644\u0622\u0645\u0646\u0629 \u0648\u0627\u0644\u0642\u0641\u0632 \u0627\u0644\u0645\u0632\u062F\u0648\u062C \u0644\u0639\u0628\u0648\u0631 \u0627\u0644\u0647\u0627\u0648\u064A\u0629.",
    accentColor: "#f59e0b",
    secondaryColor: "#7c3aed",
    skyTop: "#7c3aed",
    fogColor: "#e9a8d4",
    fogNear: 105,
    fogFar: 310,
    hemiSky: 16443647,
    hemiGround: 11032055,
    keyColor: 16772565,
    keyIntensity: 2.15,
    rimColor: 16020150,
    finishType: "z",
    startZ: 2,
    finishZ: -210,
    startY: 0,
    finishY: 3,
    parTimeSec: 98,
    boundsX: 18,
    boundsZMin: -232,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 28,
    fallRespawnY: -9.5,
    weather: "none"
  },
  {
    id: "crazy_vortex",
    order: 3,
    category: "survival",
    nameAr: "\u0627\u0644\u062F\u0648\u0627\u0645\u0629 \u0627\u0644\u0645\u062C\u0646\u0648\u0646\u0629",
    shortDescAr: "\u0623\u0642\u0631\u0627\u0635 \u062F\u0648\u0627\u0631\u0629\u060C \u0645\u0631\u0627\u0648\u062D \u062F\u0641\u0639\u060C \u062D\u0648\u0627\u062C\u0632 \u0645\u062F\u0627\u0631\u064A\u0629 \u0648\u0645\u0633\u0627\u0631\u0627\u062A \u0633\u0631\u064A\u0639\u0629 \u0623\u0648 \u0622\u0645\u0646\u0629",
    howToPlayAr: "\u0642\u0627\u0648\u0645 \u062A\u064A\u0627\u0631\u0627\u062A \u0627\u0644\u0631\u064A\u0627\u062D \u0627\u0644\u062C\u0627\u0646\u0628\u064A\u0629 \u0641\u0648\u0642 \u0627\u0644\u0623\u0642\u0631\u0627\u0635 \u0627\u0644\u062F\u0648\u0627\u0631\u0629\u060C \u0648\u0627\u062E\u062A\u0631 \u0628\u064A\u0646 \u0627\u0644\u0645\u0633\u0627\u0631 \u0627\u0644\u0633\u0631\u064A\u0639 \u0627\u0644\u062E\u0637\u0631 \u0623\u0648 \u0627\u0644\u062C\u0627\u0646\u0628\u064A \u0627\u0644\u0622\u0645\u0646.",
    accentColor: "#10b981",
    secondaryColor: "#0ea5e9",
    skyTop: "#0284c7",
    fogColor: "#99e2ff",
    fogNear: 105,
    fogFar: 315,
    hemiSky: 14742270,
    hemiGround: 165063,
    keyColor: 16776171,
    keyIntensity: 2.05,
    rimColor: 3003583,
    finishType: "z",
    startZ: 2,
    finishZ: -214,
    startY: 0,
    finishY: 2.8,
    parTimeSec: 102,
    boundsX: 19,
    boundsZMin: -234,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 28,
    fallRespawnY: -9,
    weather: "none"
  },
  {
    id: "ice_race",
    order: 4,
    category: "race",
    nameAr: "\u0633\u0628\u0627\u0642 \u0627\u0644\u062B\u0644\u062C",
    shortDescAr: "\u0645\u0633\u0627\u0631 \u062C\u0644\u064A\u062F\u064A \u0637\u0648\u064A\u0644\u060C \u0645\u0646\u062D\u062F\u0631\u0627\u062A \u0643\u0631\u0627\u062A \u0627\u0644\u062B\u0644\u062C\u060C \u062C\u0633\u0648\u0631 \u0632\u0644\u0642\u0629 \u0648\u0639\u0648\u0627\u0635\u0641 \u0645\u0636\u064A\u0626\u0629",
    howToPlayAr: "\u062A\u062D\u0643\u0645 \u0628\u0627\u0646\u0632\u0644\u0627\u0642\u0643 \u0639\u0646\u062F \u0627\u0644\u0645\u0646\u0639\u0637\u0641\u0627\u062A\u060C \u0648\u062A\u0641\u0627\u062F\u064E \u0643\u0631\u0627\u062A \u0627\u0644\u062B\u0644\u062C \u0627\u0644\u0639\u0645\u0644\u0627\u0642\u0629\u060C \u0648\u0627\u0644\u062A\u0642\u0637 \u0627\u0644\u0646\u062C\u0648\u0645 \u0627\u0644\u0633\u0631\u064A\u0629 \u0639\u0644\u0649 \u0627\u0644\u062C\u0632\u0631 \u0627\u0644\u062C\u0627\u0646\u0628\u064A\u0629.",
    accentColor: "#0ea5e9",
    secondaryColor: "#2563eb",
    skyTop: "#0369a1",
    fogColor: "#bae6fd",
    fogNear: 78,
    fogFar: 260,
    hemiSky: 15792639,
    hemiGround: 3718648,
    keyColor: 16777215,
    keyIntensity: 2.15,
    rimColor: 6809849,
    finishType: "z",
    startZ: 2,
    finishZ: -212,
    startY: 0,
    finishY: 2.2,
    parTimeSec: 100,
    boundsX: 18,
    boundsZMin: -232,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 28,
    fallRespawnY: -9,
    weather: "snow"
  },
  {
    id: "volcano_fire",
    order: 5,
    category: "survival",
    nameAr: "\u0627\u0644\u0628\u0631\u0643\u0627\u0646 \u0627\u0644\u0646\u0627\u0631\u064A",
    shortDescAr: "\u062C\u0632\u0631 \u0628\u0631\u0643\u0627\u0646\u064A\u0629 \u0641\u0648\u0642 \u0628\u062D\u0631 \u0627\u0644\u062D\u0645\u0645\u060C \u0646\u064A\u0627\u0632\u0643 \u0645\u062A\u0633\u0627\u0642\u0637\u0629 \u0648\u0623\u0639\u0645\u062F\u0629 \u0646\u0627\u0631 \u062B\u0627\u0626\u0631\u0629",
    howToPlayAr: "\u0631\u0627\u0642\u0628 \u062F\u0648\u0627\u0626\u0631 \u0627\u0644\u062A\u062D\u0630\u064A\u0631 \u0642\u0628\u0644 \u0633\u0642\u0648\u0637 \u0627\u0644\u0646\u064A\u0627\u0632\u0643 \u0648\u0627\u0639\u0628\u0631 \u0627\u0644\u062C\u0633\u0648\u0631 \u0627\u0644\u0645\u0639\u062F\u0646\u064A\u0629 \u0628\u064A\u0646 \u0641\u0648\u0631\u0627\u062A \u0627\u0644\u0644\u0647\u0628 \u0646\u062D\u0648 \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0646\u062C\u0627\u0629.",
    accentColor: "#f97316",
    secondaryColor: "#dc2626",
    skyTop: "#7c2d12",
    fogColor: "#b45309",
    fogNear: 82,
    fogFar: 270,
    hemiSky: 16701354,
    hemiGround: 10105874,
    keyColor: 16774084,
    keyIntensity: 2.15,
    rimColor: 16498468,
    finishType: "z",
    startZ: 2,
    finishZ: -212,
    startY: 0,
    finishY: 3,
    parTimeSec: 105,
    boundsX: 18,
    boundsZMin: -232,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 30,
    fallRespawnY: -6,
    weather: "embers"
  },
  {
    id: "heroes_tower",
    order: 6,
    category: "race",
    nameAr: "\u0628\u0631\u062C \u0627\u0644\u0623\u0628\u0637\u0627\u0644",
    shortDescAr: "\u062A\u0633\u0644\u0642 \u0644\u0648\u0644\u0628\u064A \u0639\u0645\u0644\u0627\u0642\u060C \u0645\u0635\u0627\u0639\u062F \u062F\u0648\u0627\u0631\u0629\u060C \u0645\u0637\u0627\u0631\u0642 \u062C\u0627\u0646\u0628\u064A\u0629 \u0648\u0645\u0646\u0635\u0627\u062A \u0642\u0641\u0632 \u0644\u0644\u0642\u0645\u0629",
    howToPlayAr: "\u0627\u0635\u0639\u062F \u0627\u0644\u0645\u0635\u0627\u0639\u062F \u0648\u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0644\u0648\u0644\u0628\u064A\u0629 \u062D\u0648\u0644 \u0627\u0644\u0628\u0631\u062C \u062D\u062A\u0649 \u062A\u0635\u0644 \u0625\u0644\u0649 \u0645\u0646\u0635\u0629 \u0627\u0644\u062A\u0627\u062C \u0627\u0644\u0630\u0647\u0628\u064A\u0629 \u0641\u064A \u0627\u0644\u0633\u0645\u0627\u0621.",
    accentColor: "#fbbf24",
    secondaryColor: "#2563eb",
    skyTop: "#2563eb",
    fogColor: "#93c5fd",
    fogNear: 105,
    fogFar: 320,
    hemiSky: 14742270,
    hemiGround: 3900150,
    keyColor: 16775643,
    keyIntensity: 2.2,
    rimColor: 16638023,
    finishType: "height",
    startZ: 12,
    finishZ: 0,
    startY: 0,
    finishY: 46,
    parTimeSec: 120,
    boundsX: 28,
    boundsZMin: -30,
    boundsZMax: 30,
    boundsYMin: -12,
    boundsYMax: 72,
    fallRespawnY: -8,
    weather: "none"
  },
  {
    id: "mirror_team",
    order: 7,
    category: "team",
    nameAr: "\u062A\u062D\u062F\u064A \u0627\u0644\u0645\u0631\u0622\u0629",
    shortDescAr: "\u0641\u0631\u064A\u0642\u0627\u0646 \xD7 \u0644\u0627\u0639\u0628\u064A\u0646 \u064A\u062D\u0645\u0644\u0627\u0646 \u0645\u0631\u0622\u0629 \u0639\u0645\u0644\u0627\u0642\u0629 \u0645\u062A\u0648\u0627\u0632\u0646\u0629 \u0639\u0628\u0631 \u062C\u0633\u0648\u0631 \u0643\u0631\u064A\u0633\u062A\u0627\u0644 \u0637\u0648\u064A\u0644\u0629",
    howToPlayAr: "\u062A\u0632\u0627\u0645\u0646 \u0645\u0639 \u0634\u0631\u064A\u0643\u0643 \u0644\u0644\u062D\u0641\u0627\u0638 \u0639\u0644\u0649 \u0645\u064A\u0644\u0627\u0646 \u0627\u0644\u0645\u0631\u0622\u0629 \u0645\u0633\u062A\u0642\u0631\u0627\u064B \u062D\u062A\u0649 \u062E\u0637 \u0627\u0644\u0646\u0647\u0627\u064A\u0629 \u0642\u0628\u0644 \u0627\u0644\u0641\u0631\u064A\u0642 \u0627\u0644\u0645\u0646\u0627\u0641\u0633.",
    accentColor: "#0ea5e9",
    secondaryColor: "#ff3b6b",
    skyTop: "#4f46e5",
    fogColor: "#a5b4fc",
    fogNear: 105,
    fogFar: 315,
    hemiSky: 15792639,
    hemiGround: 5195493,
    keyColor: 16775149,
    keyIntensity: 2.15,
    rimColor: 6809849,
    finishType: "z",
    startZ: 2,
    finishZ: -210,
    startY: 0,
    finishY: 2.6,
    parTimeSec: 125,
    boundsX: 18,
    boundsZMin: -230,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 28,
    fallRespawnY: -9,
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
    category: "team",
    nameAr: "\u062A\u062D\u062F\u064A \u0627\u0644\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062D\u062F\u064A\u062F\u064A\u0629",
    shortDescAr: "4 \u0625\u0644\u0649 6 \u0644\u0627\u0639\u0628\u064A\u0646 \u0645\u0642\u064A\u062F\u064A\u0646 \u0628\u0633\u0644\u0633\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0641\u0648\u0642 \u0627\u0644\u062D\u0645\u0645 \u0648\u0627\u0644\u062C\u0633\u0648\u0631 \u0627\u0644\u0645\u0646\u0647\u0627\u0631\u0629",
    howToPlayAr: "\u0646\u0633\u0651\u0642 \u0627\u0644\u0642\u0641\u0632\u0627\u062A \u0645\u0639 \u0641\u0631\u064A\u0642\u0643! \u0639\u0646\u062F \u0633\u0642\u0648\u0637 \u0632\u0645\u064A\u0644\u0643 \u064A\u0645\u0643\u0646\u0643 \u0633\u062D\u0628\u0647 \u0648\u0625\u0646\u0642\u0627\u0630\u0647 \u0628\u0627\u0644\u0633\u0644\u0633\u0644\u0629.",
    accentColor: "#f59e0b",
    secondaryColor: "#ef4444",
    skyTop: "#9a3412",
    fogColor: "#c2410c",
    fogNear: 85,
    fogFar: 280,
    hemiSky: 16701354,
    hemiGround: 8138002,
    keyColor: 16708551,
    keyIntensity: 2.1,
    rimColor: 16486972,
    finishType: "z",
    startZ: 2,
    finishZ: -222,
    startY: 0,
    finishY: 3,
    parTimeSec: 135,
    boundsX: 18,
    boundsZMin: -242,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 30,
    fallRespawnY: -9,
    weather: "embers",
    teamMode: "chain",
    minPlayers: 4,
    maxPlayers: 6,
    allowedPlayerCounts: [4, 5, 6],
    teamCount: 1
  },
  {
    id: "balloon_slide",
    order: 9,
    category: "team",
    nameAr: "\u0633\u0628\u0627\u0642 \u0627\u0644\u0628\u0627\u0644\u0648\u0646 \u0627\u0644\u0645\u062C\u0646\u0648\u0646",
    shortDescAr: "2 \u0625\u0644\u0649 8 \u0623\u0628\u0637\u0627\u0644 \u064A\u062A\u0645\u0633\u0643\u0648\u0646 \u0628\u0628\u0627\u0644\u0648\u0646 \u0639\u0645\u0644\u0627\u0642 \u0641\u0648\u0642 \u0632\u062D\u0644\u0642\u0629 \u0645\u0627\u0621 \u0636\u062E\u0645\u0629 \u0645\u0644\u064A\u0626\u0629 \u0628\u0627\u0644\u0623\u0634\u0648\u0627\u0643 \u0648\u0642\u0641\u0632\u0627\u062A \u0627\u0644\u062A\u0633\u0627\u0631\u0639",
    howToPlayAr: "\u0627\u0636\u063A\u0637 \u0642\u0641\u0632 \u0623\u0648 \u0627\u0646\u062F\u0641\u0627\u0639 \u0644\u0625\u0637\u0644\u0627\u0642 \u062F\u0641\u0639\u0627\u062A \u0647\u0648\u0627\u0621 \u0643\u0631\u062A\u0648\u0646\u064A\u0629 \u062A\u062F\u0641\u0639 \u0627\u0644\u0628\u0627\u0644\u0648\u0646 \u0648\u062A\u0648\u062C\u0651\u0647\u0647 \u0639\u0628\u0631 \u0627\u0644\u0645\u0646\u0639\u0637\u0641\u0627\u062A \u0648\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0642\u0641\u0632 \u0648\u0627\u0644\u062A\u0633\u0627\u0631\u0639 \u0628\u0639\u064A\u062F\u0627\u064B \u0639\u0646 \u0627\u0644\u0623\u0634\u0648\u0627\u0643!",
    accentColor: "#06b6d4",
    secondaryColor: "#ff4d6d",
    skyTop: "#0284c7",
    fogColor: "#7dd3fc",
    fogNear: 95,
    fogFar: 300,
    hemiSky: 15792639,
    hemiGround: 440020,
    keyColor: 16776171,
    keyIntensity: 2.25,
    rimColor: 16020150,
    finishType: "z",
    startZ: 2,
    finishZ: -206,
    startY: 0,
    finishY: -12.5,
    parTimeSec: 75,
    boundsX: 18,
    boundsZMin: -226,
    boundsZMax: 14,
    boundsYMin: -26,
    boundsYMax: 24,
    fallRespawnY: -22,
    weather: "spray",
    teamMode: "balloon",
    minPlayers: 2,
    maxPlayers: 8,
    allowedPlayerCounts: [4, 2, 3, 5, 6, 7, 8],
    teamCount: 1
  },
  {
    id: "monster_mansion",
    order: 10,
    category: "puzzle",
    nameAr: "\u0627\u0644\u0647\u0631\u0648\u0628 \u0645\u0646 \u0642\u0635\u0631 \u0627\u0644\u0648\u062D\u0648\u0634",
    shortDescAr: "\u0642\u0635\u0631 \u0639\u0645\u0644\u0627\u0642 \u0645\u062A\u0639\u062F\u062F \u0627\u0644\u0637\u0648\u0627\u0628\u0642 \u0645\u0644\u064A\u0621 \u0628\u0627\u0644\u063A\u0631\u0641 \u0648\u0627\u0644\u0623\u0644\u063A\u0627\u0632 \u0648\u0627\u0644\u0645\u0645\u0631\u0627\u062A \u0627\u0644\u0633\u0631\u064A\u0629 \u0648\u0627\u0644\u0645\u0641\u0627\u062A\u064A\u062D \u0648\u0627\u0644\u0648\u062D\u0648\u0634 \u0627\u0644\u0643\u0631\u062A\u0648\u0646\u064A\u0629!",
    howToPlayAr: "\u062A\u0639\u0627\u0648\u0646 \u0645\u0639 \u0627\u0644\u0623\u0628\u0637\u0627\u0644 (2\u20138 \u0644\u0627\u0639\u0628\u064A\u0646): \u0627\u0635\u0639\u062F \u0644\u0644\u0637\u0627\u0628\u0642 \u0627\u0644\u0639\u0644\u0648\u064A\u060C \u0627\u0643\u062A\u0634\u0641 \u0627\u0644\u0645\u0645\u0631 \u0627\u0644\u0633\u0631\u064A \u062E\u0644\u0641 \u0627\u0644\u0633\u062A\u0627\u0631 \u0627\u0644\u0628\u0646\u0641\u0633\u062C\u064A\u060C \u0641\u0639\u0651\u0644 \u0627\u0644\u0623\u0632\u0631\u0627\u0631\u060C \u0627\u062C\u0645\u0639 4 \u0645\u0641\u0627\u062A\u064A\u062D \u0648\u0627\u062E\u062A\u0628\u0626 \u0645\u0646 \u0627\u0644\u0648\u062D\u0648\u0634!",
    accentColor: "#a855f7",
    secondaryColor: "#10b981",
    skyTop: "#1e1b4b",
    fogColor: "#312e81",
    fogNear: 48,
    fogFar: 155,
    hemiSky: 12891645,
    hemiGround: 3223169,
    keyColor: 16639626,
    keyIntensity: 1.55,
    rimColor: 3462041,
    finishType: "z",
    startZ: 6,
    finishZ: -132,
    startY: 0,
    finishY: 0,
    parTimeSec: 210,
    alwaysTimed: true,
    boundsX: 28,
    boundsZMin: -148,
    boundsZMax: 16,
    boundsYMin: -10,
    boundsYMax: 24,
    fallRespawnY: -6,
    weather: "none"
  },
  {
    id: "giant_kitchen",
    order: 11,
    category: "survival",
    nameAr: "\u0627\u0644\u0645\u0637\u0628\u062E \u0627\u0644\u0639\u0645\u0644\u0627\u0642",
    shortDescAr: "\u0623\u0631\u0636\u064A\u0627\u062A \u0632\u0628\u062F\u064A\u0629 \u0632\u0644\u0642\u0629\u060C \u0623\u0648\u0627\u0646\u064D \u0645\u062A\u062D\u0631\u0643\u0629\u060C \u0633\u0643\u0627\u0643\u064A\u0646 \u062F\u0648\u0627\u0631\u0629 \u0622\u0645\u0646\u0629\u060C \u0641\u0648\u0627\u0643\u0647 \u0645\u062A\u062F\u062D\u0631\u062C\u0629 \u0648\u0634\u0644\u0627\u0644\u0627\u062A \u0634\u0648\u0643\u0648\u0644\u0627\u062A\u0629!",
    howToPlayAr: "\u0648\u0627\u0632\u0646 \u0627\u0646\u0632\u0644\u0627\u0642\u0643 \u0641\u0648\u0642 \u0627\u0644\u0632\u0628\u062F\u0629\u060C \u0648\u0627\u0642\u0641\u0632 \u0628\u064A\u0646 \u0627\u0644\u0645\u0642\u0627\u0644\u064A \u0627\u0644\u0646\u062D\u0627\u0633\u064A\u0629 \u0627\u0644\u0645\u062A\u062D\u0631\u0643\u0629 \u0648\u062A\u0641\u0627\u062F\u064E \u0627\u0644\u0628\u0637\u064A\u062E \u0648\u0627\u0644\u0628\u0631\u062A\u0642\u0627\u0644 \u0627\u0644\u0645\u062A\u062F\u062D\u0631\u062C \u0648\u0634\u0644\u0627\u0644\u0627\u062A \u0627\u0644\u0634\u0648\u0643\u0648\u0644\u0627\u062A\u0629 \u062D\u062A\u0649 \u0645\u0627\u0626\u062F\u0629 \u0627\u0644\u0634\u064A\u0641!",
    accentColor: "#f59e0b",
    secondaryColor: "#ef4444",
    skyTop: "#fde68a",
    fogColor: "#fef3c7",
    fogNear: 95,
    fogFar: 300,
    hemiSky: 16776171,
    hemiGround: 14251782,
    keyColor: 16775149,
    keyIntensity: 2.25,
    rimColor: 16478597,
    finishType: "z",
    startZ: 2,
    finishZ: -214,
    startY: 0,
    finishY: 3.4,
    parTimeSec: 108,
    boundsX: 20,
    boundsZMin: -234,
    boundsZMax: 14,
    boundsYMin: -14,
    boundsYMax: 30,
    fallRespawnY: -9.5,
    weather: "none"
  },
  {
    id: "space_escape",
    order: 12,
    category: "race",
    nameAr: "\u0627\u0644\u0647\u0631\u0648\u0628 \u0627\u0644\u0641\u0636\u0627\u0626\u064A",
    shortDescAr: "\u062C\u0627\u0630\u0628\u064A\u0629 \u0645\u0646\u062E\u0641\u0636\u0629\u060C \u0645\u0646\u0635\u0627\u062A \u0637\u0627\u0626\u0631\u0629\u060C \u0646\u064A\u0627\u0632\u0643\u060C \u0643\u0648\u0627\u0643\u0628 \u062D\u0644\u0642\u064A\u0629\u060C \u062D\u0648\u0627\u062C\u0632 \u0644\u064A\u0632\u0631 \u0648\u0628\u0644\u0627\u0637\u0627\u062A \u0637\u0627\u0642\u0629 \u0645\u062E\u062A\u0641\u064A\u0629!",
    howToPlayAr: "\u0627\u0633\u062A\u063A\u0644 \u0627\u0644\u062C\u0627\u0630\u0628\u064A\u0629 \u0627\u0644\u0645\u0646\u062E\u0641\u0636\u0629 \u0644\u0644\u0642\u0641\u0632 \u0627\u0644\u0639\u0627\u0644\u064A \u0628\u064A\u0646 \u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0639\u0627\u0626\u0645\u0629\u060C \u0648\u062A\u0641\u0627\u062F\u064E \u0623\u0634\u0639\u0629 \u0627\u0644\u0644\u064A\u0632\u0631 \u0648\u0627\u0644\u0646\u064A\u0627\u0632\u0643 \u0648\u0627\u0644\u0628\u0644\u0627\u0637\u0627\u062A \u0627\u0644\u0645\u062E\u062A\u0641\u064A\u0629 \u0644\u0644\u0648\u0635\u0648\u0644 \u0644\u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0645\u0631\u0643\u0628\u0629 \u0627\u0644\u0641\u0636\u0627\u0626\u064A\u0629!",
    accentColor: "#38bdf8",
    secondaryColor: "#e879f9",
    skyTop: "#090d24",
    fogColor: "#1e1b4b",
    fogNear: 115,
    fogFar: 340,
    hemiSky: 10875900,
    hemiGround: 3223169,
    keyColor: 15792639,
    keyIntensity: 2,
    rimColor: 15235577,
    finishType: "z",
    startZ: 2,
    finishZ: -222,
    startY: 0,
    finishY: 4,
    parTimeSec: 105,
    boundsX: 22,
    boundsZMin: -242,
    boundsZMax: 14,
    boundsYMin: -18,
    boundsYMax: 42,
    fallRespawnY: -14,
    weather: "stars",
    gravityScale: 0.56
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
  } else if (stageDef.teamMode === "chain" || stageDef.teamMode === "balloon") {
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
      nameAr: stageDef.teamMode === "balloon" ? "\u0641\u0631\u064A\u0642 \u0627\u0644\u0628\u0627\u0644\u0648\u0646 \u0627\u0644\u0645\u062C\u0646\u0648\u0646" : "\u0641\u0631\u064A\u0642 \u0627\u0644\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062D\u062F\u064A\u062F\u064A\u0629",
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
  room.collectedMansionKeys.clear();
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
        collectedMansionKeys: /* @__PURE__ */ new Set(),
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
    case "balloon:puff": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.stageId !== "balloon_slide") return;
      const dirX = clamp(finiteNumber(msg.dirX, 0), -1.5, 1.5);
      const dirZ = clamp(finiteNumber(msg.dirZ, -1), -1.5, 1.5);
      const power = clamp(finiteNumber(msg.power, 1), 0.2, 1.6);
      broadcast(
        room,
        { type: "room:balloon_puff", playerId: player.id, dirX, dirZ, power },
        player.id
      );
      break;
    }
    case "mansion:key": {
      if (!player.roomCode) return;
      const room = rooms.get(player.roomCode);
      if (!room || room.stageId !== "monster_mansion") return;
      const keyId = String(msg.keyId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
      if (!keyId) return;
      room.collectedMansionKeys.add(keyId);
      broadcast(room, {
        type: "room:mansion_key",
        playerId: player.id,
        keyId,
        collectedKeys: Array.from(room.collectedMansionKeys)
      });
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
      stages: 10,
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
