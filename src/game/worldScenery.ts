import * as THREE from 'three';
import type { StageId } from './stages.ts';

interface StageSceneryTheme {
  mountainColor: number;
  mountainCapColor: number;
  foliageColors: number[];
  trunkColor: number;
  seaColor: number;
  seaOpacity: number;
  seaEmissive: number;
  cloudColor: number;
  flagColors: number[];
  hasWaterfalls: boolean;
  hasGrandstands: boolean;
  hasPalms: boolean;
  hasSnowCaps: boolean;
  hasCrystals: boolean;
  hasWindmills: boolean;
  hasLavaGlow: boolean;
  isMansion: boolean;
  isKitchen?: boolean;
  isSpace?: boolean;
  trackSpanZ: number;
  seaY: number;
}

const STAGE_THEMES: Record<StageId, StageSceneryTheme> = {
  hammers_hell: {
    mountainColor: 0x3b82c4,
    mountainCapColor: 0xf8fafc,
    foliageColors: [0x22c55e, 0x16a34a, 0x4ade80],
    trunkColor: 0x92400e,
    seaColor: 0x0ea5e9,
    seaOpacity: 0.9,
    seaEmissive: 0x0284c7,
    cloudColor: 0xffffff,
    flagColors: [0xff4d6d, 0xffd166, 0x38bdf8, 0x34d399],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: false,
    hasWindmills: true,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 280,
    seaY: -18,
  },
  falling_path: {
    mountainColor: 0x9333ea,
    mountainCapColor: 0xfde68a,
    foliageColors: [0xf472b6, 0xa855f7, 0xfbbf24],
    trunkColor: 0x7c2d12,
    seaColor: 0xfb7185,
    seaOpacity: 0.78,
    seaEmissive: 0xbe123c,
    cloudColor: 0xffe4e6,
    flagColors: [0xfbbf24, 0xf472b6, 0x38bdf8, 0xfb923c],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: true,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 280,
    seaY: -19,
  },
  crazy_vortex: {
    mountainColor: 0x2563eb,
    mountainCapColor: 0xbae6fd,
    foliageColors: [0x14b8a6, 0x38bdf8, 0x22c55e],
    trunkColor: 0x78350f,
    seaColor: 0x0284c7,
    seaOpacity: 0.88,
    seaEmissive: 0x0369a1,
    cloudColor: 0xe0f2fe,
    flagColors: [0x38bdf8, 0xfde047, 0xfb7185, 0x34d399],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: false,
    hasWindmills: true,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 285,
    seaY: -18,
  },
  ice_race: {
    mountainColor: 0x4f7eb3,
    mountainCapColor: 0xf8fafc,
    foliageColors: [0x0f766e, 0x0d9488, 0xe0f2fe],
    trunkColor: 0x5c3a21,
    seaColor: 0x38bdf8,
    seaOpacity: 0.92,
    seaEmissive: 0x0284c7,
    cloudColor: 0xf0f9ff,
    flagColors: [0x38bdf8, 0xf43f5e, 0xfde047, 0xffffff],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 285,
    seaY: -18,
  },
  volcano_fire: {
    mountainColor: 0x5c2b29,
    mountainCapColor: 0xf97316,
    foliageColors: [0xea580c, 0xd97706, 0x7c2d12],
    trunkColor: 0x3b1d12,
    seaColor: 0xf97316,
    seaOpacity: 0.96,
    seaEmissive: 0xea580c,
    cloudColor: 0xfed7aa,
    flagColors: [0xfacc15, 0xf97316, 0xef4444, 0xfef08a],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 285,
    seaY: -14,
  },
  heroes_tower: {
    mountainColor: 0x3b82f6,
    mountainCapColor: 0xffffff,
    foliageColors: [0x22c55e, 0x10b981, 0xfacc15],
    trunkColor: 0x92400e,
    seaColor: 0x0ea5e9,
    seaOpacity: 0.88,
    seaEmissive: 0x0284c7,
    cloudColor: 0xffffff,
    flagColors: [0xffd166, 0xff4d6d, 0x38bdf8, 0xa855f7],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: false,
    hasWindmills: true,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 140,
    seaY: -16,
  },
  mirror_team: {
    mountainColor: 0x6366f1,
    mountainCapColor: 0xe0f2fe,
    foliageColors: [0x38bdf8, 0xf472b6, 0x2dd4bf],
    trunkColor: 0x475569,
    seaColor: 0x0ea5e9,
    seaOpacity: 0.86,
    seaEmissive: 0x0284c7,
    cloudColor: 0xf0f9ff,
    flagColors: [0x38bdf8, 0xff3b6b, 0xffd166, 0x34d399],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 285,
    seaY: -18,
  },
  chain_team: {
    mountainColor: 0x6b2d23,
    mountainCapColor: 0xfb923c,
    foliageColors: [0xf97316, 0xeab308, 0x9a3412],
    trunkColor: 0x431407,
    seaColor: 0xf97316,
    seaOpacity: 0.96,
    seaEmissive: 0xc2410c,
    cloudColor: 0xffedd5,
    flagColors: [0xfbbf24, 0xf97316, 0xef4444, 0xfde68a],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 295,
    seaY: -14,
  },
  balloon_slide: {
    mountainColor: 0x16a34a,
    mountainCapColor: 0x86efac,
    foliageColors: [0x22c55e, 0x15803d, 0x4ade80],
    trunkColor: 0x9a3412,
    seaColor: 0x06b6d4,
    seaOpacity: 0.92,
    seaEmissive: 0x0891b2,
    cloudColor: 0xffffff,
    flagColors: [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: true,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 280,
    seaY: -16,
  },
  monster_mansion: {
    mountainColor: 0x312e81,
    mountainCapColor: 0x6366f1,
    foliageColors: [0x3b0764, 0x4c1d95, 0x1e293b],
    trunkColor: 0x292524,
    seaColor: 0x1e1b4b,
    seaOpacity: 0.92,
    seaEmissive: 0x312e81,
    cloudColor: 0x818cf8,
    flagColors: [0xf59e0b, 0xa855f7, 0x10b981, 0xf43f5e],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 210,
    seaY: -11,
  },
  giant_kitchen: {
    mountainColor: 0xfde68a,
    mountainCapColor: 0xfffbeb,
    foliageColors: [0xf59e0b, 0xef4444, 0x34d399],
    trunkColor: 0x78350f,
    seaColor: 0x5c2c16,
    seaOpacity: 0.96,
    seaEmissive: 0x3b1a0c,
    cloudColor: 0xfffbeb,
    flagColors: [0xef4444, 0xf59e0b, 0x10b981, 0x38bdf8],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    isKitchen: true,
    trackSpanZ: 270,
    seaY: -15,
  },
  space_escape: {
    mountainColor: 0x1e1b4b,
    mountainCapColor: 0x67e8f9,
    foliageColors: [0x38bdf8, 0xe879f9, 0x818cf8],
    trunkColor: 0x312e81,
    seaColor: 0x090d24,
    seaOpacity: 0.0,
    seaEmissive: 0x090d24,
    cloudColor: 0xc084fc,
    flagColors: [0x38bdf8, 0xe879f9, 0xfde047, 0x34d399],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    isSpace: true,
    trackSpanZ: 280,
    seaY: -36,
  },
  team_war: {
    mountainColor: 0x334155,
    mountainCapColor: 0xbae6fd,
    foliageColors: [0x2563eb, 0xf97316, 0x38bdf8],
    trunkColor: 0x1e293b,
    seaColor: 0x0284c7,
    seaOpacity: 0.72,
    seaEmissive: 0x0c4a6e,
    cloudColor: 0xe0f2fe,
    flagColors: [0x2563eb, 0xf97316, 0xfacc15, 0x38bdf8],
    hasWaterfalls: true,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -12,
  },
  floor_is_lava: {
    mountainColor: 0x292524,
    mountainCapColor: 0xf97316,
    foliageColors: [0xdc2626, 0xea580c, 0x78350f],
    trunkColor: 0x1c1917,
    seaColor: 0xea580c,
    seaOpacity: 0.92,
    seaEmissive: 0x9a3412,
    cloudColor: 0xfdba74,
    flagColors: [0xef4444, 0xf59e0b, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -10,
  },
  monster_hide_seek: {
    mountainColor: 0x312e81,
    mountainCapColor: 0x6366f1,
    foliageColors: [0x15803d, 0x166534, 0x4c1d95],
    trunkColor: 0x3f2e1d,
    seaColor: 0x1e1b4b,
    seaOpacity: 0.78,
    seaEmissive: 0x1e1b4b,
    cloudColor: 0xc4b5fd,
    flagColors: [0x7c3aed, 0x10b981, 0xfbbf24],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -12,
  },
  hot_bomb: {
    mountainColor: 0x1e1b4b,
    mountainCapColor: 0xec4899,
    foliageColors: [0xec4899, 0x22d3ee, 0xfacc15],
    trunkColor: 0x0f172a,
    seaColor: 0x0f172a,
    seaOpacity: 0.65,
    seaEmissive: 0x312e81,
    cloudColor: 0xf472b6,
    flagColors: [0xec4899, 0x22d3ee, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -14,
  },
  treasure_hunt: {
    mountainColor: 0x57534e,
    mountainCapColor: 0xfde68a,
    foliageColors: [0x22c55e, 0x16a34a, 0x84cc16],
    trunkColor: 0x78350f,
    seaColor: 0x06b6d4,
    seaOpacity: 0.85,
    seaEmissive: 0x0369a1,
    cloudColor: 0xe0f2fe,
    flagColors: [0xf59e0b, 0x06b6d4, 0xf43f5e],
    hasWaterfalls: true,
    hasGrandstands: false,
    hasPalms: true,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -11,
  },
  giant_soccer: {
    mountainColor: 0x1e3a8a,
    mountainCapColor: 0x93c5fd,
    foliageColors: [0x16a34a, 0x2563eb, 0xf97316],
    trunkColor: 0x1e293b,
    seaColor: 0x0f172a,
    seaOpacity: 0.4,
    seaEmissive: 0x0f172a,
    cloudColor: 0xe2e8f0,
    flagColors: [0x2563eb, 0xf97316, 0x10b981, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 130,
    seaY: -14,
  },
  squid_dorm: {
    mountainColor: 0x1e1b4b,
    mountainCapColor: 0xec4899,
    foliageColors: [0x14b8a6, 0xec4899, 0x38bdf8],
    trunkColor: 0x0f172a,
    seaColor: 0x0f172a,
    seaOpacity: 0.45,
    seaEmissive: 0x1e1b4b,
    cloudColor: 0xf472b6,
    flagColors: [0xec4899, 0x14b8a6, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 90,
    seaY: -14,
  },
  squid_red_green: {
    mountainColor: 0xb45309,
    mountainCapColor: 0xfde68a,
    foliageColors: [0x15803d, 0x22c55e, 0x84cc16],
    trunkColor: 0x78350f,
    seaColor: 0x0284c7,
    seaOpacity: 0.72,
    seaEmissive: 0x0369a1,
    cloudColor: 0xfef3c7,
    flagColors: [0x10b981, 0xec4899, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 150,
    seaY: -16,
  },
  squid_candy: {
    mountainColor: 0x334155,
    mountainCapColor: 0xf59e0b,
    foliageColors: [0xec4899, 0xf59e0b, 0x14b8a6],
    trunkColor: 0x1e293b,
    seaColor: 0x1e293b,
    seaOpacity: 0.5,
    seaEmissive: 0x334155,
    cloudColor: 0xfde68a,
    flagColors: [0xec4899, 0xf59e0b, 0x14b8a6, 0x38bdf8],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 90,
    seaY: -14,
  },
  squid_tug_war: {
    mountainColor: 0x0f172a,
    mountainCapColor: 0x334155,
    foliageColors: [0x10b981, 0xec4899, 0x38bdf8],
    trunkColor: 0x0f172a,
    seaColor: 0x020617,
    seaOpacity: 0.9,
    seaEmissive: 0x0f172a,
    cloudColor: 0x475569,
    flagColors: [0x10b981, 0xec4899, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 90,
    seaY: -26,
  },
  squid_marbles: {
    mountainColor: 0x7c2d12,
    mountainCapColor: 0xfdba74,
    foliageColors: [0xd97706, 0xb45309, 0x16a34a],
    trunkColor: 0x451a03,
    seaColor: 0x9a3412,
    seaOpacity: 0.45,
    seaEmissive: 0x7c2d12,
    cloudColor: 0xfed7aa,
    flagColors: [0x38bdf8, 0xf59e0b, 0xec4899],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 90,
    seaY: -14,
  },
  squid_glass_bridge: {
    mountainColor: 0x090d24,
    mountainCapColor: 0x06b6d4,
    foliageColors: [0xec4899, 0x22d3ee, 0xfacc15],
    trunkColor: 0x0f172a,
    seaColor: 0x020617,
    seaOpacity: 0.9,
    seaEmissive: 0x1e1b4b,
    cloudColor: 0x312e81,
    flagColors: [0xec4899, 0x22d3ee, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: true,
    trackSpanZ: 120,
    seaY: -26,
  },
  squid_final: {
    mountainColor: 0x0f172a,
    mountainCapColor: 0xfacc15,
    foliageColors: [0xec4899, 0x14b8a6, 0xfacc15],
    trunkColor: 0x0f172a,
    seaColor: 0x020617,
    seaOpacity: 0.5,
    seaEmissive: 0x1e1b4b,
    cloudColor: 0xf472b6,
    flagColors: [0xfacc15, 0xec4899, 0x14b8a6],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 120,
    seaY: -16,
  },
  cannon_arena: {
    mountainColor: 0x5c341e,
    mountainCapColor: 0xb45309,
    foliageColors: [0xd97706, 0x991b1b, 0x78350f],
    trunkColor: 0x3b2314,
    seaColor: 0x451a03,
    seaOpacity: 0.72,
    seaEmissive: 0x7c2d12,
    cloudColor: 0xfdba74,
    flagColors: [0xdc2626, 0xf59e0b, 0x1c1917],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 150,
    seaY: -20,
  },
  squid_memory: {
    mountainColor: 0x1e1b4b,
    mountainCapColor: 0xa855f7,
    foliageColors: [0x22d3ee, 0xc084fc, 0x4ade80],
    trunkColor: 0x0f172a,
    seaColor: 0x090d24,
    seaOpacity: 0.88,
    seaEmissive: 0x3b0764,
    cloudColor: 0x818cf8,
    flagColors: [0xa855f7, 0x22d3ee, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 70,
    seaY: -18,
  },
  squid_buttons: {
    mountainColor: 0x082f49,
    mountainCapColor: 0x22d3ee,
    foliageColors: [0x2dd4bf, 0xf472b6, 0x38bdf8],
    trunkColor: 0x0f172a,
    seaColor: 0x041c2c,
    seaOpacity: 0.86,
    seaEmissive: 0x0e7490,
    cloudColor: 0x67e8f9,
    flagColors: [0x14b8a6, 0xec4899, 0x22d3ee],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 70,
    seaY: -18,
  },
  squid_aim: {
    mountainColor: 0x1e1b4b,
    mountainCapColor: 0xf43f5e,
    foliageColors: [0xf43f5e, 0xfacc15, 0x38bdf8],
    trunkColor: 0x0f172a,
    seaColor: 0x0f0c29,
    seaOpacity: 0.88,
    seaEmissive: 0x881337,
    cloudColor: 0xfda4af,
    flagColors: [0xf43f5e, 0xfacc15, 0x1e293b],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 70,
    seaY: -18,
  },
  squid_coop: {
    mountainColor: 0x064e3b,
    mountainCapColor: 0x34d399,
    foliageColors: [0x10b981, 0xf472b6, 0xfacc15],
    trunkColor: 0x064e3b,
    seaColor: 0x022c22,
    seaOpacity: 0.84,
    seaEmissive: 0x047857,
    cloudColor: 0x6ee7b7,
    flagColors: [0x10b981, 0xec4899, 0x38bdf8],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 70,
    seaY: -18,
  },
  giant_chaos: {
    mountainColor: 0x3b1f18,
    mountainCapColor: 0x9a3412,
    foliageColors: [0xd97706, 0xb91c1c, 0x57534e],
    trunkColor: 0x291712,
    seaColor: 0x7c2d12,
    seaOpacity: 0.78,
    seaEmissive: 0xea580c,
    cloudColor: 0xfdba74,
    flagColors: [0xf97316, 0xdc2626, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 560,
    seaY: -22,
  },
  dpb_bridges: {
    mountainColor: 0x0e7490,
    mountainCapColor: 0xfef3c7,
    foliageColors: [0x10b981, 0x22c55e, 0x06b6d4],
    trunkColor: 0x7c2d12,
    seaColor: 0x06b6d4,
    seaOpacity: 0.9,
    seaEmissive: 0x0284c7,
    cloudColor: 0xffffff,
    flagColors: [0xf59e0b, 0x06b6d4, 0xff477e, 0x10b981],
    hasWaterfalls: true,
    hasGrandstands: false,
    hasPalms: true,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 270,
    seaY: -12,
  },
  dpb_barriers: {
    mountainColor: 0x334155,
    mountainCapColor: 0x94a3b8,
    foliageColors: [0x0ea5e9, 0x38bdf8, 0x6366f1],
    trunkColor: 0x475569,
    seaColor: 0x0284c7,
    seaOpacity: 0.85,
    seaEmissive: 0x0369a1,
    cloudColor: 0xe0f2fe,
    flagColors: [0x0284c7, 0xfacc15, 0xec4899, 0x10b981],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 270,
    seaY: -16,
  },
  dpb_snowballs: {
    mountainColor: 0x64748b,
    mountainCapColor: 0xf8fafc,
    foliageColors: [0x0f766e, 0x14b8a6, 0xe0f2fe],
    trunkColor: 0x5c3a21,
    seaColor: 0x38bdf8,
    seaOpacity: 0.9,
    seaEmissive: 0x0284c7,
    cloudColor: 0xf0f9ff,
    flagColors: [0x38bdf8, 0xf43f5e, 0xffffff, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: true,
    hasCrystals: true,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 290,
    seaY: -16,
  },
  dpb_logs: {
    mountainColor: 0x15803d,
    mountainCapColor: 0x86efac,
    foliageColors: [0x166534, 0x15803d, 0x4ade80],
    trunkColor: 0x5c3418,
    seaColor: 0x0d9488,
    seaOpacity: 0.88,
    seaEmissive: 0x0f766e,
    cloudColor: 0xf0fdf4,
    flagColors: [0x22c55e, 0xf59e0b, 0x84cc16, 0xffffff],
    hasWaterfalls: true,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 275,
    seaY: -16,
  },
  dpb_wind: {
    mountainColor: 0x0891b2,
    mountainCapColor: 0xecfeff,
    foliageColors: [0x22d3ee, 0x38bdf8, 0xf59e0b],
    trunkColor: 0x334155,
    seaColor: 0x0ea5e9,
    seaOpacity: 0.84,
    seaEmissive: 0x0284c7,
    cloudColor: 0xffffff,
    flagColors: [0x22d3ee, 0xf59e0b, 0xec4899, 0xffffff],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: true,
    hasLavaGlow: false,
    isMansion: false,
    trackSpanZ: 280,
    seaY: -18,
  },
  dpb_cannons: {
    mountainColor: 0x9a3412,
    mountainCapColor: 0xfdba74,
    foliageColors: [0xd97706, 0xb45309, 0x78350f],
    trunkColor: 0x451a03,
    seaColor: 0xc2410c,
    seaOpacity: 0.82,
    seaEmissive: 0x9a3412,
    cloudColor: 0xffedd5,
    flagColors: [0xef4444, 0xf97316, 0xfacc15],
    hasWaterfalls: false,
    hasGrandstands: false,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: false,
    hasWindmills: false,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 280,
    seaY: -18,
  },
  dpb_final: {
    mountainColor: 0x581c87,
    mountainCapColor: 0xf9a8d4,
    foliageColors: [0xec4899, 0xa855f7, 0xfacc15],
    trunkColor: 0x3b0764,
    seaColor: 0xbe185d,
    seaOpacity: 0.78,
    seaEmissive: 0x9d174d,
    cloudColor: 0xfce7f3,
    flagColors: [0xec4899, 0xfacc15, 0x06b6d4, 0xa855f7],
    hasWaterfalls: false,
    hasGrandstands: true,
    hasPalms: false,
    hasSnowCaps: false,
    hasCrystals: true,
    hasWindmills: true,
    hasLavaGlow: true,
    isMansion: false,
    trackSpanZ: 335,
    seaY: -20,
  },
};

function makeSeededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface WorldSceneryHandle {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

export function buildStageWorldScenery(stageId: StageId): WorldSceneryHandle {
  const theme = STAGE_THEMES[stageId] ?? STAGE_THEMES.hammers_hell;
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  let seedNum = 1337;
  for (let i = 0; i < stageId.length; i++) {
    seedNum += stageId.charCodeAt(i) * (i + 17);
  }
  const rand = makeSeededRand(seedNum);
  const centerZ = stageId === 'heroes_tower' ? 0 : -theme.trackSpanZ * 0.44;
  const dummy = new THREE.Object3D();

  const animatedWaterfalls: THREE.Mesh[] = [];
  const animatedWindmills: THREE.Object3D[] = [];
  const animatedCrowd: { mesh: THREE.InstancedMesh; basePos: THREE.Vector3[]; phase: number[] }[] = [];
  const animatedClouds: { obj: THREE.Object3D; baseX: number; speed: number; phase: number }[] = [];
  const animatedBalloons: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];
  const animatedFoamRings: { mesh: THREE.Mesh; phase: number }[] = [];
  const animatedLavaSparks: { mesh: THREE.Mesh; baseY: number; phase: number; speed: number }[] = [];
  const animatedSpaceObjects: { obj: THREE.Object3D; spinX: number; spinY: number; bobAmp?: number; baseY?: number; phase?: number }[] = [];

  // SPECIAL BIOME: Outer Space (no sea/mountains/trees — ringed planet, glowing moons, asteroid belt, spiral galaxy!)
  if (theme.isSpace) {
    // Giant ringed Saturn-like planet overlooking the course
    const saturn = new THREE.Group();
    saturn.position.set(82, 26, -135);
    const satBody = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(28, 24, 18)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x3730a3, emissiveIntensity: 0.35, roughness: 0.55 }))
    );
    saturn.add(satBody);
    const satBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(28.1, 1.4, 6, 32)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.55 }))
    );
    satBand.rotation.x = Math.PI / 2;
    saturn.add(satBand);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(36, 56, 36)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x67e8f9, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }))
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.25;
    saturn.add(ring);
    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(58, 64, 36)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.28 }))
    );
    outerRing.rotation.x = Math.PI * 0.42;
    outerRing.rotation.y = 0.25;
    saturn.add(outerRing);
    group.add(saturn);
    animatedSpaceObjects.push({ obj: saturn, spinX: 0, spinY: 0.08 });

    // Twin glowing cosmic moons on opposite flanks
    const moonConfigs: [number, number, number, number, number, number][] = [
      [-74, 18, -68, 13, 0x38bdf8, 0x0284c7],
      [-64, -12, -210, 18, 0xfbbf24, 0xd97706],
      [70, -18, -28, 11, 0xf472b6, 0xbe185d],
    ];
    moonConfigs.forEach(([mx, my, mz, mr, col, emi], idx) => {
      const m = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(mr, 18, 14)),
        trackMat(new THREE.MeshStandardMaterial({ color: col, emissive: emi, emissiveIntensity: 0.35, roughness: 0.65 }))
      );
      m.position.set(mx, my, mz);
      group.add(m);
      animatedSpaceObjects.push({ obj: m, spinX: 0.05, spinY: 0.14 + idx * 0.04, bobAmp: 1.8, baseY: my, phase: idx * 1.9 });
    });

    // Distant glowing spiral galaxy disc ahead of the finish line
    const galaxy = new THREE.Group();
    galaxy.position.set(0, 14, -310);
    galaxy.rotation.x = -0.35;
    const core = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(12, 16, 12)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 }))
    );
    galaxy.add(core);
    const halo = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(14, 72, 32)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide, transparent: true, opacity: 0.28 }))
    );
    galaxy.add(halo);
    const halo2 = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(24, 52, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.24 }))
    );
    galaxy.add(halo2);
    group.add(galaxy);
    animatedSpaceObjects.push({ obj: galaxy, spinX: 0, spinY: 0.12 });

    // Instanced drifting asteroid belt surrounding the track
    const astCount = 96;
    const astGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
    const astMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82, metalness: 0.18, flatShading: true })
    );
    const astInst = new THREE.InstancedMesh(astGeo, astMat, astCount);
    const astColor = new THREE.Color();
    for (let i = 0; i < astCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 34 + rand() * 78;
      const ax = side * dist + (rand() - 0.5) * 18;
      const ay = (rand() - 0.48) * 64;
      const az = 28 - rand() * 295;
      const s = 1.4 + rand() * 4.2;
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      dummy.scale.set(s * (0.8 + rand() * 0.45), s * (0.7 + rand() * 0.4), s);
      dummy.updateMatrix();
      astInst.setMatrixAt(i, dummy.matrix);
      astColor.setHex(i % 4 === 0 ? 0x94a3b8 : i % 4 === 1 ? 0x64748b : i % 4 === 2 ? 0x818cf8 : 0x475569);
      astInst.setColorAt(i, astColor);
    }
    astInst.instanceMatrix.needsUpdate = true;
    if (astInst.instanceColor) astInst.instanceColor.needsUpdate = true;
    astInst.computeBoundingSphere();
    group.add(astInst);
    animatedSpaceObjects.push({ obj: astInst, spinX: 0, spinY: 0.008 });

    // 180 crisp twinkling 3D stars floating around the deep space arena
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.45, 0));
    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const starInst = new THREE.InstancedMesh(starGeo, starMat, 160);
    const sCol = new THREE.Color();
    for (let i = 0; i < 160; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 58 + rand() * 140;
      dummy.position.set(Math.cos(angle) * radius, -30 + rand() * 110, -110 + Math.sin(angle) * radius * 1.1);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      dummy.scale.setScalar(0.6 + rand() * 1.4);
      dummy.updateMatrix();
      starInst.setMatrixAt(i, dummy.matrix);
      sCol.setHex(i % 3 === 0 ? 0xa5f3fc : i % 3 === 1 ? 0xf5d0fe : 0xfef9c3);
      starInst.setColorAt(i, sCol);
    }
    starInst.instanceMatrix.needsUpdate = true;
    if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
    starInst.computeBoundingSphere();
    group.add(starInst);

    return {
      group,
      update(time: number) {
        for (const s of animatedSpaceObjects) {
          s.obj.rotation.x = time * s.spinX;
          s.obj.rotation.y = time * s.spinY;
          if (s.bobAmp && s.baseY !== undefined && s.phase !== undefined) {
            s.obj.position.y = s.baseY + Math.sin(time * 0.65 + s.phase) * s.bobAmp;
          }
        }
      },
      dispose() {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  // SPECIAL BIOME: Giant Sunny Kitchen (chocolate lagoon, warm cupboards, giant mugs/bowls/utensils!)
  if (theme.isKitchen) {
    // Rich bubbling chocolate lagoon floor below the counters
    const chocSea = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(360, 48)).rotateX(-Math.PI / 2),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x5c2c16,
          emissive: 0x3b1a0c,
          emissiveIntensity: 0.25,
          roughness: 0.2,
          metalness: 0.12,
        })
      )
    );
    chocSea.position.set(0, theme.seaY, centerZ);
    group.add(chocSea);

    // Subtle sunlit cream kitchen cabinet walls flanking both sides
    const cabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 }));
    const cabDoorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 }));
    const knobMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.6 }));
    for (const side of [-1, 1]) {
      for (let z = 12; z >= -240; z -= 44) {
        const cab = new THREE.Group();
        cab.position.set(side * 66, -12, z);
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 48, 34)), cabMat);
        body.position.y = 24;
        cab.add(body);
        const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 34, 26)), cabDoorMat);
        door.position.set(-side * 8.2, 24, 0);
        cab.add(door);
        const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.4, 10, 8)), knobMat);
        knob.position.set(-side * 9.6, 24, 8);
        cab.add(knob);
        group.add(cab);
      }
    }

    // Giant colorful ceramic bowls, coffee mugs & sugar cubes floating on the horizon
    const mugColors = [0xef4444, 0x38bdf8, 0x10b981, 0xf59e0b, 0xa855f7];
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mx = side * (34 + (i % 3) * 8);
      const mz = -8 - i * 28;
      const mug = new THREE.Group();
      mug.position.set(mx, theme.seaY + 8, mz);
      const colMat = trackMat(
        new THREE.MeshStandardMaterial({ color: mugColors[i % mugColors.length], roughness: 0.25, metalness: 0.08 })
      );
      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 6.2, 16, 16)), colMat);
      mug.add(cup);
      const rim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(7.2, 0.75, 8, 20)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }))
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 8;
      mug.add(rim);
      const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.2, 1.0, 8, 16, Math.PI)), colMat);
      handle.position.set(-side * 7.2, 0, 0);
      handle.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      mug.add(handle);
      group.add(mug);
    }

    // Giant cheerful sugar cubes & floating pastel macarons as joyful landmarks
    const cubeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.7 }));
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const cube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 5.5, 5.5)), cubeMat);
      cube.position.set(side * (26 + rand() * 14), theme.seaY + 2.8, -12 - i * 22);
      cube.rotation.y = rand() * Math.PI;
      group.add(cube);
    }

    // Gentle rising cocoa bubbles on the lagoon
    const bubbleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c3f1d, emissive: 0x4a220e, emissiveIntensity: 0.2, roughness: 0.2 })
    );
    const bubbleGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 8));
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Mesh(bubbleGeo, bubbleMat);
      b.position.set((rand() - 0.5) * 65, theme.seaY + 0.5, -10 - i * 18);
      group.add(b);
      animatedFoamRings.push({ mesh: b, phase: i * 0.85 });
    }

    return {
      group,
      update(time: number) {
        for (let i = 0; i < animatedFoamRings.length; i++) {
          const b = animatedFoamRings[i];
          const s = 0.65 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.1 + b.phase));
          b.mesh.scale.set(s, s * 0.7, s);
        }
      },
      dispose() {
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
      },
    };
  }

  // 1) Vast ground / sea / ocean / lagoon / lava base plane so world NEVER feels empty!
  const seaGeo = trackGeo(new THREE.CircleGeometry(360, 48));
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.seaColor,
      emissive: theme.seaEmissive,
      emissiveIntensity: theme.hasLavaGlow ? 0.55 : theme.isMansion ? 0.14 : 0.18,
      roughness: theme.hasLavaGlow ? 0.42 : 0.22,
      metalness: theme.hasLavaGlow ? 0.05 : 0.28,
      transparent: theme.seaOpacity < 0.99,
      opacity: theme.seaOpacity,
    })
  );
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.set(0, theme.seaY, centerZ);
  group.add(seaMesh);

  // Subtle decorative foam / island shore rings below track
  if (!theme.hasLavaGlow && !theme.isMansion) {
    const islandGeo = trackGeo(new THREE.CylinderGeometry(1, 1.35, 1, 10));
    const islandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78, metalness: 0.02 })
    );
    const sandMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9, metalness: 0 })
    );
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const iz = stageId === 'heroes_tower' ? Math.sin(i * 0.9) * 58 : 16 - i * (theme.trackSpanZ / 13.5);
      const ix = side * (36 + rand() * 34);
      const r = 11 + rand() * 14;
      const h = 4 + rand() * 9;
      const isl = new THREE.Mesh(islandGeo, islandMat);
      isl.position.set(ix, theme.seaY + h * 0.42, iz);
      isl.scale.set(r, h, r * 0.85);
      group.add(isl);

      const beach = new THREE.Mesh(islandGeo, sandMat);
      beach.position.set(ix, theme.seaY + 0.35, iz);
      beach.scale.set(r * 1.18, 1.2, r * 1.02);
      group.add(beach);

      // Animated white sea-foam shoreline ring pulsing gently around each island
      const foamGeo = trackGeo(new THREE.RingGeometry(r * 1.26, r * 1.48, 18));
      foamGeo.rotateX(-Math.PI / 2);
      const foamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf0f9ff,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const foam = new THREE.Mesh(foamGeo, foamMat);
      foam.position.set(ix, theme.seaY + 0.14, iz);
      group.add(foam);
      animatedFoamRings.push({ mesh: foam, phase: i * 0.9 });

      // Animated cascading waterfalls on scenic islands!
      if (theme.hasWaterfalls && i % 2 === 0 && h > 5.5) {
        const wfGeo = trackGeo(new THREE.PlaneGeometry(r * 0.34, h + 1.5));
        const wfMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.76,
            side: THREE.DoubleSide,
          })
        );
        const wf = new THREE.Mesh(wfGeo, wfMat);
        wf.position.set(ix - side * r * 0.78, theme.seaY + h * 0.42, iz);
        wf.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        group.add(wf);
        animatedWaterfalls.push(wf);
      }
    }
  }

  // 2) Instanced Layered Mountain Range ringing the whole horizon
  const mtnCount = theme.isMansion ? 22 : 34;
  const mtnGeo = trackGeo(new THREE.ConeGeometry(1, 1, 7));
  const mtnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.mountainColor,
      roughness: 0.84,
      metalness: 0.06,
      flatShading: true,
    })
  );
  const capGeo = trackGeo(new THREE.ConeGeometry(0.45, 0.36, 7));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.mountainCapColor,
      emissive: theme.hasLavaGlow ? 0xf97316 : 0x000000,
      emissiveIntensity: theme.hasLavaGlow ? 0.55 : 0,
      roughness: theme.hasSnowCaps ? 0.55 : 0.72,
      flatShading: true,
    })
  );
  const mtnInst = new THREE.InstancedMesh(mtnGeo, mtnMat, mtnCount);
  const capInst = new THREE.InstancedMesh(capGeo, capMat, mtnCount);

  for (let i = 0; i < mtnCount; i++) {
    const angle = (i / mtnCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = (stageId === 'heroes_tower' ? 92 : 138) + rand() * 58;
    const height = (theme.isMansion ? 34 : 44) + rand() * 52;
    const radius = 22 + rand() * 26;
    const mx = Math.cos(angle) * dist;
    const mz = centerZ + Math.sin(angle) * dist * (stageId === 'heroes_tower' ? 1.0 : 1.3);

    dummy.position.set(mx, theme.seaY + height * 0.42, mz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(radius, height, radius);
    dummy.updateMatrix();
    mtnInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(mx, theme.seaY + height * 0.76, mz);
    dummy.scale.set(radius * 0.92, height * 0.92, radius * 0.92);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  mtnInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  mtnInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  group.add(mtnInst, capInst);

  // 3) Dense Instanced Forests (Pine / Park / Palm / Haunted)
  const treeCount = theme.hasLavaGlow ? 0 : theme.isMansion ? 34 : 58;
  if (treeCount > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.7, 1, 6));
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.trunkColor, roughness: 0.92, flatShading: true })
    );
    const leafGeo = theme.hasPalms
      ? trackGeo(new THREE.ConeGeometry(3.2, 1.3, 6))
      : theme.isMansion
      ? trackGeo(new THREE.DodecahedronGeometry(1.6, 0))
      : trackGeo(new THREE.ConeGeometry(2.1, 4.2, 7));
    const leafMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, flatShading: true })
    );
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount * (theme.hasPalms ? 1 : 2));
    const color = new THREE.Color();

    let li = 0;
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spreadX = theme.isMansion ? 46 + rand() * 32 : 30 + rand() * 38;
      const tx = stageId === 'heroes_tower' ? Math.cos(i * 0.7) * (36 + rand() * 28) : side * spreadX;
      const tz =
        stageId === 'heroes_tower'
          ? Math.sin(i * 0.7) * (36 + rand() * 28)
          : 22 - (i / treeCount) * theme.trackSpanZ + (rand() - 0.5) * 14;
      const scale = 0.9 + rand() * 1.1;
      const trunkH = (theme.hasPalms ? 7.5 : 4.2) * scale;
      const baseY = theme.seaY + 2.2;

      dummy.position.set(tx, baseY + trunkH * 0.5, tz);
      dummy.rotation.set(theme.hasPalms ? (rand() - 0.5) * 0.16 : 0, rand() * Math.PI, 0);
      dummy.scale.set(scale, trunkH, scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      color.setHex(theme.foliageColors[i % theme.foliageColors.length]);
      if (theme.hasPalms) {
        dummy.position.set(tx, baseY + trunkH + 0.3, tz);
        dummy.scale.set(scale * 1.35, scale, scale * 1.35);
        dummy.updateMatrix();
        leaves.setMatrixAt(li, dummy.matrix);
        leaves.setColorAt(li, color);
        li++;
      } else {
        for (let tier = 0; tier < 2; tier++) {
          dummy.position.set(tx, baseY + trunkH + tier * 2.2 * scale, tz);
          dummy.scale.set(scale * (1.25 - tier * 0.32), scale * (1.1 - tier * 0.18), scale * (1.25 - tier * 0.32));
          dummy.updateMatrix();
          leaves.setMatrixAt(li, dummy.matrix);
          leaves.setColorAt(li, color);
          li++;
        }
      }
    }
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
    group.add(trunks, leaves);
  }

  // 4) Glowing Giant Crystals (for Ice / Mirror stages)
  if (theme.hasCrystals) {
    const crysGeo = trackGeo(new THREE.OctahedronGeometry(1, 0));
    const crysMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: stageId === 'ice_race' ? 0xbae6fd : 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.32,
        roughness: 0.14,
        metalness: 0.35,
      })
    );
    const crysCount = 24;
    const crysInst = new THREE.InstancedMesh(crysGeo, crysMat, crysCount);
    for (let i = 0; i < crysCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cx = side * (28 + rand() * 30);
      const cz = 14 - (i / crysCount) * theme.trackSpanZ * 0.92;
      const ch = 6 + rand() * 14;
      dummy.position.set(cx, theme.seaY + ch * 0.45, cz);
      dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
      dummy.scale.set(2.2 + rand() * 2.2, ch, 2.2 + rand() * 2.2);
      dummy.updateMatrix();
      crysInst.setMatrixAt(i, dummy.matrix);
    }
    crysInst.instanceMatrix.needsUpdate = true;
    crysInst.computeBoundingSphere();
    group.add(crysInst);
  }

  // 5) Cheering Fall-Guys Stadium Grandstands along racing stages!
  if (theme.hasGrandstands && stageId !== 'heroes_tower') {
    const standMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.12 })
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: theme.flagColors[0], roughness: 0.35, metalness: 0.1 })
    );
    const fanGeo = trackGeo(new THREE.CapsuleGeometry(0.42, 0.72, 4, 6));
    const fanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));

    const standZList = [-18, -88, -162];
    const fanColor = new THREE.Color();

    for (let sIdx = 0; sIdx < standZList.length; sIdx++) {
      const sz = standZList[sIdx];
      for (const side of [-1, 1]) {
        const sx = side * 26.5;
        const standGroup = new THREE.Group();
        standGroup.position.set(sx, -2.2, sz);
        standGroup.rotation.y = side > 0 ? Math.PI : 0;

        // 3 Stepped tiers
        for (let t = 0; t < 3; t++) {
          const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.5 + t * 1.4, 24)), standMat);
          step.position.set(-t * 2.5, (1.5 + t * 1.4) / 2, 0);
          standGroup.add(step);
        }
        // Colored awning roof
        const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.55, 25.5)), roofMat);
        roof.position.set(-2.5, 9.5, 0);
        roof.rotation.z = 0.14;
        standGroup.add(roof);
        for (const pz of [-11.5, 11.5]) {
          const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 9.2, 6)), standMat);
          pole.position.set(0.8, 4.6, pz);
          standGroup.add(pole);
        }
        group.add(standGroup);

        // Cheering bean crowd (instanced!)
        const fansPerStand = 24;
        const crowdInst = new THREE.InstancedMesh(fanGeo, fanMat, fansPerStand);
        const basePos: THREE.Vector3[] = [];
        const phase: number[] = [];
        for (let f = 0; f < fansPerStand; f++) {
          const tier = f % 3;
          const rowZ = -10.5 + Math.floor(f / 3) * 3.0;
          const fx = sx + side * tier * 2.5;
          const fy = -2.2 + 1.9 + tier * 1.4;
          const bp = new THREE.Vector3(fx, fy, sz + rowZ);
          basePos.push(bp);
          phase.push(rand() * Math.PI * 2);
          dummy.position.copy(bp);
          dummy.rotation.set(0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          crowdInst.setMatrixAt(f, dummy.matrix);
          fanColor.setHex(theme.flagColors[Math.floor(rand() * theme.flagColors.length)]);
          crowdInst.setColorAt(f, fanColor);
        }
        crowdInst.instanceMatrix.needsUpdate = true;
        if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
        crowdInst.computeBoundingSphere();
        crowdInst.frustumCulled = false;
        group.add(crowdInst);
        animatedCrowd.push({ mesh: crowdInst, basePos, phase });
      }
    }
  }

  // 6) Giant Whimsical Windmills / Festival Towers for skyline richness
  if (theme.hasWindmills) {
    const towerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    const bladeMat = trackMat(new THREE.MeshStandardMaterial({ color: theme.flagColors[0], roughness: 0.4 }));
    const spots: [number, number, number][] =
      stageId === 'heroes_tower'
        ? [
            [-42, -2, -28],
            [42, 4, 24],
          ]
        : [
            [-42, -4, -46],
            [44, -2, -124],
            [-40, -2, -192],
          ];
    for (const [wx, wy, wz] of spots) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 5.2, 22, 8)), towerMat);
      body.position.y = 11;
      wg.add(body);
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.4, 5.5, 8)), bladeMat);
      roof.position.y = 24.5;
      wg.add(roof);
      const hub = new THREE.Group();
      hub.position.set(0, 18.5, 4.1);
      for (let b = 0; b < 4; b++) {
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 12, 0.35)), bladeMat);
        arm.position.set(0, 6, 0);
        const pivot = new THREE.Group();
        pivot.rotation.z = (b * Math.PI) / 2;
        pivot.add(arm);
        hub.add(pivot);
      }
      wg.add(hub);
      group.add(wg);
      animatedWindmills.push(hub);
    }
  }

  // 7) Bright Fluffy Sunlit Clouds drifting slowly across the sky
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.cloudColor,
      emissive: theme.cloudColor,
      emissiveIntensity: theme.isMansion ? 0.08 : 0.24,
      roughness: 0.9,
    })
  );
  const puffGeo = trackGeo(new THREE.SphereGeometry(3.2, 9, 7));
  const cloudCount = 16;
  for (let i = 0; i < cloudCount; i++) {
    const cg = new THREE.Group();
    const s = 1.1 + rand() * 1.1;
    const offsets: [number, number, number, number][] = [
      [0, 0, 0, 1.0],
      [-2.8, -0.5, 0.4, 0.78],
      [2.8, -0.4, -0.3, 0.82],
      [0.9, 1.2, 0, 0.72],
    ];
    for (const [ox, oy, oz, os] of offsets) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(ox, oy, oz);
      puff.scale.setScalar(os);
      cg.add(puff);
    }
    const baseX = (i % 2 === 0 ? -1 : 1) * (34 + rand() * 44);
    const cy = (stageId === 'heroes_tower' ? 12 + i * 2.5 : 18 + rand() * 18);
    const cz = stageId === 'heroes_tower' ? (rand() - 0.5) * 90 : 25 - (i / cloudCount) * (theme.trackSpanZ + 40);
    cg.position.set(baseX, cy, cz);
    cg.scale.setScalar(s);
    group.add(cg);
    animatedClouds.push({ obj: cg, baseX, speed: 0.14 + rand() * 0.14, phase: rand() * Math.PI * 2 });
  }

  // 8) Joyful Hot-Air Balloons drifting above festival arenas!
  if (!theme.isMansion) {
    const balGeo = trackGeo(new THREE.SphereGeometry(3.6, 12, 10));
    const basketGeo = trackGeo(new THREE.BoxGeometry(1.4, 1.2, 1.4));
    const basketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 }));
    const balCount = 7;
    for (let i = 0; i < balCount; i++) {
      const bg = new THREE.Group();
      const col = theme.flagColors[i % theme.flagColors.length];
      const balMat = trackMat(
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: 0.08 })
      );
      const env = new THREE.Mesh(balGeo, balMat);
      env.scale.set(1, 1.18, 1);
      bg.add(env);
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(3.55, 0.28, 6, 16)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }))
      );
      stripe.rotation.x = Math.PI / 2;
      bg.add(stripe);
      const basket = new THREE.Mesh(basketGeo, basketMat);
      basket.position.y = -5.6;
      bg.add(basket);

      const bx = (i % 2 === 0 ? -1 : 1) * (32 + rand() * 24);
      const by = (stageId === 'heroes_tower' ? 18 + i * 4 : 18 + rand() * 14);
      const bz = stageId === 'heroes_tower' ? (i - 3) * 18 : 10 - i * (theme.trackSpanZ / balCount);
      bg.position.set(bx, by, bz);
      group.add(bg);
      animatedBalloons.push({ obj: bg, baseY: by, phase: i * 1.15 });
    }
  }

  // 9) Haunted Garden Pumpkins around Monster Mansion exterior!
  if (theme.isMansion) {
    const pumpGeo = trackGeo(new THREE.SphereGeometry(1.0, 10, 8));
    const pumpMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.4,
        roughness: 0.55,
      })
    );
    const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 }));
    for (const side of [-1, 1]) {
      for (let z = 12; z >= -100; z -= 22) {
        const p = new THREE.Group();
        const body = new THREE.Mesh(pumpGeo, pumpMat);
        body.scale.set(1.25, 0.92, 1.25);
        p.add(body);
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.65, 6)), stemMat);
        stem.position.y = 1.05;
        p.add(stem);
        p.position.set(side * (31 + rand() * 4), 0.7, z);
        group.add(p);
      }
    }
  }

  // 10) Scenic Arched 3D Side Bridges / Viaducts connecting outer islands & framing depth
  if (!theme.isMansion && stageId !== 'heroes_tower') {
    const bridgeDeckMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.hasLavaGlow ? 0x3b2626 : 0xe2e8f0,
        roughness: theme.hasLavaGlow ? 0.72 : 0.45,
        metalness: theme.hasLavaGlow ? 0.18 : 0.1,
      })
    );
    const bridgeAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.flagColors[1],
        roughness: 0.38,
        metalness: 0.15,
      })
    );
    const bridgeSpots: [number, number, number, number][] = [
      [-52, theme.seaY + 9.5, -52, 0.25],
      [54, theme.seaY + 10.5, -108, -0.22],
      [-50, theme.seaY + 9.0, -168, 0.18],
    ];
    for (const [bx, by, bz, ry] of bridgeSpots) {
      const br = new THREE.Group();
      br.position.set(bx, by, bz);
      br.rotation.y = ry;
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 1.3, 4.4)), bridgeDeckMat);
      br.add(deck);
      const arch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(13.5, 0.9, 7, 18, Math.PI)),
        bridgeAccentMat
      );
      arch.position.y = -2.2;
      br.add(arch);
      for (const px of [-14, 0, 14]) {
        const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 15, 3.6)), bridgeDeckMat);
        pier.position.set(px, -7.8, 0);
        br.add(pier);
      }
      group.add(br);
    }
  }

  // 11) Distinct Biome Landmarks & Buildings giving every stage an unmistakable silhouette!
  const winGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: theme.isMansion ? 0xc4b5fd : theme.hasLavaGlow ? 0xfb923c : 0xfef08a,
    })
  );
  const addBiomeBuilding = (bx: number, by: number, bz: number, idx: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const accentColor = theme.flagColors[idx % theme.flagColors.length];
    if (stageId === 'ice_race') {
      // Cozy Alpine Chalet with steep snow-capped roof
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(7.2, 5.2, 6.2)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.78 }))
      );
      base.position.y = 2.6;
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(6.2, 4.4, 4)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }))
      );
      roof.position.y = 7.3;
      roof.rotation.y = Math.PI / 4;
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.5, 0.25)), winGlowMat);
      win.position.set(0, 2.8, 3.15);
      bg.add(base, roof, win);
    } else if (stageId === 'balloon_slide') {
      // Striped Tropical Lighthouse / Beach Cabana
      const base = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.1, 3.1, 14, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xf8fafc : 0xffd166, roughness: 0.42 }))
      );
      base.position.y = 7;
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.45, 2.65, 2.6, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff4d6d, roughness: 0.36 }))
      );
      stripe.position.y = 7.5;
      const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.7, 10, 8)), winGlowMat);
      lantern.position.y = 14.6;
      const cap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(2.5, 2.6, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 }))
      );
      cap.position.y = 16.8;
      bg.add(base, stripe, lantern, cap);
    } else if (theme.hasLavaGlow) {
      // Volcanic Obsidian Foundry Smokestack with glowing vent
      const stack = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.2, 4.1, 20, 7)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x2d1b1b, roughness: 0.85, flatShading: true }))
      );
      stack.position.y = 10;
      const glow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 1.4, 7)), winGlowMat);
      glow.position.y = 20.1;
      bg.add(stack, glow);
      // Animated lava ember plume
      const ember = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.1, 0)), winGlowMat);
      ember.position.set(bx, by + 22, bz);
      group.add(ember);
      animatedLavaSparks.push({ mesh: ember, baseY: by + 22, phase: idx * 1.4, speed: 2.2 + (idx % 3) * 0.4 });
    } else if (theme.isMansion) {
      // Tall Gothic Courtyard Spire flanking the Haunted Mansion
      const tower = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.5, 20, 6.5)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.72 }))
      );
      tower.position.y = 10;
      const spire = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(5.2, 10, 4)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65 }))
      );
      spire.position.y = 25;
      spire.rotation.y = Math.PI / 4;
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 3.6, 0.3)), winGlowMat);
      win.position.set(0, 14.5, 3.3);
      bg.add(tower, spire, win);
    } else {
      // Cheerful Fall-Guys Castle Turret / Festival Pavilion
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.1, 3.8, 12.5, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }))
      );
      body.position.y = 6.25;
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(4.2, 6.2, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35 }))
      );
      roof.position.y = 15.2;
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 2.2, 0.35)), winGlowMat);
      win.position.set(0, 7.6, 3.4);
      const pennant = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.8, 1.3, 0.2)),
        trackMat(new THREE.MeshStandardMaterial({ color: theme.flagColors[(idx + 1) % theme.flagColors.length], roughness: 0.4 }))
      );
      pennant.position.set(1.4, 18.2, 0);
      bg.add(body, roof, win, pennant);
    }
    group.add(bg);
  };

  const bldgSpots: [number, number, number][] =
    stageId === 'heroes_tower'
      ? [
          [-34, theme.seaY + 2, 22],
          [34, theme.seaY + 2, -24],
          [-26, theme.seaY + 2, -38],
          [38, theme.seaY + 2, 16],
        ]
      : theme.isMansion
      ? [
          [-46, 0, -24],
          [46, 0, -24],
          [-46, 0, -104],
          [46, 0, -104],
        ]
      : [
          [-46, theme.seaY + 3, -14],
          [48, theme.seaY + 3, -58],
          [-48, theme.seaY + 3, -112],
          [46, theme.seaY + 3, -162],
          [-46, theme.seaY + 3, -204],
        ];
  bldgSpots.forEach(([bx, by, bz], i) => addBiomeBuilding(bx, by, bz, i));

  return {
    group,
    update(time: number) {
      for (let i = 0; i < animatedWindmills.length; i++) {
        animatedWindmills[i].rotation.z = time * (0.9 + i * 0.12);
      }
      for (let i = 0; i < animatedClouds.length; i++) {
        const c = animatedClouds[i];
        c.obj.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 7.5;
      }
      for (let i = 0; i < animatedBalloons.length; i++) {
        const b = animatedBalloons[i];
        b.obj.position.y = b.baseY + Math.sin(time * 0.9 + b.phase) * 1.9;
        b.obj.rotation.y = time * 0.22 + b.phase;
      }
      for (let i = 0; i < animatedWaterfalls.length; i++) {
        const wf = animatedWaterfalls[i];
        (wf.material as THREE.MeshBasicMaterial).opacity = 0.64 + 0.18 * Math.sin(time * 6.5 + i);
      }
      for (let i = 0; i < animatedFoamRings.length; i++) {
        const f = animatedFoamRings[i];
        const pulse = 1 + Math.sin(time * 2.1 + f.phase) * 0.06;
        f.mesh.scale.set(pulse, 1, pulse);
        (f.mesh.material as THREE.MeshBasicMaterial).opacity = 0.34 + 0.18 * Math.sin(time * 2.1 + f.phase);
      }
      for (let i = 0; i < animatedLavaSparks.length; i++) {
        const ls = animatedLavaSparks[i];
        const cycle = ((time * ls.speed + ls.phase) % 1 + 1) % 1;
        ls.mesh.position.y = ls.baseY + cycle * 9.5;
        ls.mesh.scale.setScalar(Math.max(0.2, 1.15 - cycle));
        ls.mesh.rotation.y = time * 3.2 + i;
      }
      for (let c = 0; c < animatedCrowd.length; c++) {
        const groupData = animatedCrowd[c];
        for (let i = 0; i < groupData.basePos.length; i++) {
          const bp = groupData.basePos[i];
          const bounce = Math.abs(Math.sin(time * 4.8 + groupData.phase[i])) * 0.45;
          dummy.position.set(bp.x, bp.y + bounce, bp.z);
          dummy.rotation.set(0, 0, Math.sin(time * 3.5 + groupData.phase[i]) * 0.12);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          groupData.mesh.setMatrixAt(i, dummy.matrix);
        }
        groupData.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
