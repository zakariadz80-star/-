import type * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import type { DifficultyId, StageId } from './stages.ts';
import type { StageLevel } from './levelTypes.ts';
import { buildCrazyVortex, buildFallingPath, buildHammersHell } from './levelsPart1.ts';
import { buildHeroesTower, buildIceRace, buildVolcanoFire } from './levelsPart2.ts';
import { buildChainTeam, buildMirrorTeam } from './levelsTeam.ts';
import { buildBalloonSlide, buildGiantKitchen, buildMonsterMansion, buildSpaceEscape } from './levelsNew.ts';
import {
  buildFloorIsLavaArena,
  buildGiantSoccerArena,
  buildHotBombArena,
  buildMonsterHideSeekArena,
  buildTeamWarArena,
  buildTreasureHuntArena,
} from './levelsParty.ts';
import {
  buildSquidCandyArena,
  buildSquidDormArena,
  buildSquidFinalArena,
  buildSquidGlassBridgeArena,
  buildSquidMarblesArena,
  buildSquidRedGreenArena,
  buildSquidTugWarArena,
} from './levelsSquid.ts';
import {
  buildCannonArena,
  buildSquidAimArena,
  buildSquidButtonsArena,
  buildSquidCoopArena,
  buildSquidMemoryArena,
} from './levelsCannon.ts';
import { buildGiantChaos } from './levelsGiantChaos.ts';
import { buildSharedBalloonStage } from './levelsBalloon.ts';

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
    case 'giant_kitchen':
      return buildGiantKitchen(scene, textures, difficulty);
    case 'space_escape':
      return buildSpaceEscape(scene, textures, difficulty);
    case 'team_war':
      return buildTeamWarArena(scene, textures, difficulty);
    case 'floor_is_lava':
      return buildFloorIsLavaArena(scene, textures, difficulty);
    case 'monster_hide_seek':
      return buildMonsterHideSeekArena(scene, textures, difficulty);
    case 'hot_bomb':
      return buildHotBombArena(scene, textures, difficulty);
    case 'treasure_hunt':
      return buildTreasureHuntArena(scene, textures, difficulty);
    case 'giant_soccer':
      return buildGiantSoccerArena(scene, textures, difficulty);
    case 'squid_dorm':
      return buildSquidDormArena(scene, textures, difficulty);
    case 'squid_red_green':
      return buildSquidRedGreenArena(scene, textures, difficulty);
    case 'squid_candy':
      return buildSquidCandyArena(scene, textures, difficulty);
    case 'squid_tug_war':
      return buildSquidTugWarArena(scene, textures, difficulty);
    case 'squid_marbles':
      return buildSquidMarblesArena(scene, textures, difficulty);
    case 'squid_glass_bridge':
      return buildSquidGlassBridgeArena(scene, textures, difficulty);
    case 'squid_final':
      return buildSquidFinalArena(scene, textures, difficulty);
    case 'cannon_arena':
      return buildCannonArena(scene, textures, difficulty);
    case 'squid_memory':
      return buildSquidMemoryArena(scene, textures, difficulty);
    case 'squid_buttons':
      return buildSquidButtonsArena(scene, textures, difficulty);
    case 'squid_aim':
      return buildSquidAimArena(scene, textures, difficulty);
    case 'squid_coop':
      return buildSquidCoopArena(scene, textures, difficulty);
    case 'giant_chaos':
      return buildGiantChaos(scene, textures, difficulty);
    case 'dpb_bridges':
    case 'dpb_barriers':
    case 'dpb_snowballs':
    case 'dpb_logs':
    case 'dpb_wind':
    case 'dpb_cannons':
    case 'dpb_final':
      return buildSharedBalloonStage(stageId, scene, textures, difficulty);
    case 'hammers_hell':
    default:
      return buildHammersHell(scene, textures, difficulty);
  }
}
