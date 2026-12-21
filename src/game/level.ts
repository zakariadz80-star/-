import type * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import type { DifficultyId, StageId } from './stages.ts';
import type { StageLevel } from './levelTypes.ts';
import { buildCrazyVortex, buildFallingPath, buildHammersHell } from './levelsPart1.ts';
import { buildHeroesTower, buildIceRace, buildVolcanoFire } from './levelsPart2.ts';
import { buildChainTeam, buildMirrorTeam } from './levelsTeam.ts';
import { buildBalloonSlide, buildMonsterMansion } from './levelsNew.ts';

export type { StageLevel } from './levelTypes.ts';

export function buildStageLevel(
  scene: THREE.Scene,
  textures: GameTextureSet,
  stageId: StageId,
  difficulty: DifficultyId
): StageLevel {
  switch (stageId) {
    case 'falling_path':
      return buildFallingPath(scene, textures, difficulty);
    case 'crazy_vortex':
      return buildCrazyVortex(scene, textures, difficulty);
    case 'ice_race':
      return buildIceRace(scene, textures, difficulty);
    case 'volcano_fire':
      return buildVolcanoFire(scene, textures, difficulty);
    case 'heroes_tower':
      return buildHeroesTower(scene, textures, difficulty);
    case 'mirror_team':
      return buildMirrorTeam(scene, textures, difficulty);
    case 'chain_team':
      return buildChainTeam(scene, textures, difficulty);
    case 'balloon_slide':
      return buildBalloonSlide(scene, textures, difficulty);
    case 'monster_mansion':
      return buildMonsterMansion(scene, textures, difficulty);
    case 'hammers_hell':
    default:
      return buildHammersHell(scene, textures, difficulty);
  }
}
