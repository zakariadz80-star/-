import type * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import { createLevelBuildContext } from './levelBuilder.ts';
import type { StageLevel } from './levelTypes.ts';

/**
 * STAGE 1: جحيم المطارق (Hammers Hell)
 * Massive swinging hammers, sliding platforms, spinning sweepers, narrow void beams,
 * emerald speed boost strips, secret side coin route, clear finish crown arch.
 */
export function buildHammersHell(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('hammers_hell');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Start Plaza + Speed Boost launcher strip
  ctx.addDeck('start', 0, 0, -1, 16, 18, 1.5, mats.deckRoyal, mats.orange, { addRails: true });
  ctx.addArch(0, -8.2, 0, 14.6, 6.2, mats.orange, false);
  ctx.addDeck('boost_start', 0, 0.08, -6.2, 5.2, 4.2, 0.2, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 18.5,
  });

  // Moving platforms across chasm
  ctx.addDeck('mv_1', 0, 0, -16, 8.2, 7.2, 1.3, mats.deckViolet, mats.gold, {
    moveAxis: 'x',
    moveAmp: 4.4,
    moveSpeed: 1.35,
    movePhase: 0,
  });
  ctx.addDeck('mv_2', 0, 0.4, -26, 7.6, 7.2, 1.3, mats.deckViolet, mats.coral, {
    moveAxis: 'x',
    moveAmp: 5.0,
    moveSpeed: 1.6,
    movePhase: Math.PI,
  });

  // Narrow beams over the void (secret coin sits on outer beam!)
  ctx.addDeck('beam_mid', 0, 0.6, -36.5, 3.0, 10.5, 1.3, mats.deckRoyal, mats.gold);
  ctx.addDeck('beam_secret', -6.8, 0.8, -36.5, 2.6, 9.5, 1.1, mats.deckViolet, mats.emerald);
  ctx.addBonusCoin(-6.8, 2.3, -36.5);
  ctx.addDeck('beam_right', 6.8, 0.6, -36.5, 2.8, 9.5, 1.1, mats.deckRoyal, mats.orange);

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0.6, -47.5, 14.8, 9.5, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0.6, -47.5, 13.4, mats.emerald);

  // Hammer Gauntlet Run
  ctx.addDeck('hammer_run', 0, 0.6, -66.5, 14.2, 28, 1.5, mats.deckRoyal, mats.coral, { addRails: true });
  ctx.addPendulum({ z: -57, pivotY: 9.0, armLength: 6.75, speed: 2.1, phase: 0, maxAngle: 1.04 });
  ctx.addPendulum({ z: -66.5, pivotY: 9.0, armLength: 6.75, speed: 2.35, phase: Math.PI * 0.72, maxAngle: 1.08 });
  ctx.addPendulum({ z: -76, pivotY: 9.0, armLength: 6.75, speed: 2.5, phase: Math.PI * 1.4, maxAngle: 1.04 });
  ctx.addBonusCoin(5.6, 2.4, -66.5);

  // Spinning sweeper deck + speed strip
  ctx.addDeck('sweep_deck', 0, 0.6, -93, 15.2, 25, 1.5, mats.deckViolet, mats.purple);
  ctx.addSweeper({ y: 1.68, z: -87, radius: 6.4, speed: 1.9, startAngle: 0 });
  ctx.addSweeper({ y: 1.68, z: -99, radius: 6.4, speed: -2.15, startAngle: Math.PI * 0.5 });

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 0.6, -110.5, 14.8, 8.5, 1.5, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0.6, -110.5, 13.4, mats.gold);
  ctx.addDeck('boost_mid', 0, 0.68, -112.5, 4.8, 3.6, 0.2, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 19.0,
  });

  // Ramp -> Sliding Barriers -> Bounce pads -> Finish
  ctx.addRamp('ramp_1', 0, -119, 12.6, 9, 0.6, 3.2);
  ctx.addDeck('barrier_deck', 0, 3.2, -130, 14.2, 13, 1.5, mats.deckRoyal, mats.orange, { addRails: true });
  ctx.addBarrier({ y: 3.2, z: -127, width: 4.8, amp: 4.2, speed: 2.35, phase: 0 });
  ctx.addBarrier({ y: 3.2, z: -133, width: 4.8, amp: 4.2, speed: 2.65, phase: Math.PI });
  ctx.addBonusCoin(0, 5.1, -130);

  for (const sx of [-3.6, 3.6]) {
    ctx.addDeck(`bounce_${sx}`, sx, 3.38, -136.2, 3.4, 2.3, 0.38, mats.bounce, mats.gold, {
      isBounce: true,
      bounceVelocity: 14.5,
    });
  }

  ctx.addDeck('cp3_deck', 0, 3.6, -150, 15.6, 12, 1.6, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 3.6, -150, 13.8, mats.emerald, 3.6);
  ctx.addDeck('boost_cp3', 0, 3.68, -153, 5.2, 4.0, 0.2, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 20.0,
  });

  // Extended Finale Zone: Twin Giant Turntables + Double Hammer Finale + Secret Side Bridge
  ctx.addTurntable('tt_hh_1', -4.2, 3.8, -166, 6.2, 0.9, mats.deckViolet);
  ctx.addTurntable('tt_hh_2', 4.2, 4.0, -178, 6.2, -1.0, mats.deckRoyal);
  ctx.addDeck('hh_secret_lane', -11.5, 4.2, -172, 2.8, 12, 1.1, mats.deckViolet, mats.gold);
  ctx.addBonusCoin(-11.5, 5.9, -172);

  ctx.addDeck('final_gauntlet_hh', 0, 4.4, -193, 14.8, 19, 1.5, mats.deckRoyal, mats.coral, { addRails: true });
  ctx.addPendulum({ z: -187, pivotY: 12.8, armLength: 6.75, speed: 2.4, phase: 0.2, maxAngle: 1.04 });
  ctx.addPendulum({ z: -197, pivotY: 12.8, armLength: 6.75, speed: 2.65, phase: Math.PI, maxAngle: 1.06 });
  ctx.addSweeper({ y: 5.45, z: -192, radius: 6.1, speed: 2.1, startAngle: 0.4 });
  ctx.addDeck('bounce_hh_fin', 0, 4.58, -201.5, 5.2, 2.4, 0.36, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 13.8,
  });

  ctx.addDeck('finish_plaza', 0, 4.8, -216, 17.6, 18, 1.8, mats.finishDeck, mats.gold, { addRails: true });
  ctx.addArch(0, def.finishZ, 4.8, 15.6, 7.6, mats.gold, true);

  ctx.addClouds([
    [-25, 7, -18, 1.3],
    [25, 9, -32, 1.4],
    [-28, 5, -62, 1.5],
    [27, 11, -92, 1.4],
    [-26, 8, -126, 1.6],
    [0, 14, -178, 2.4],
  ]);
  ctx.addBalloons([
    [-19, 10, -14],
    [19, 11, -40],
    [-21, 13, -76],
    [20, 12, -108],
    [-19, 14, -142],
    [19, 15, -152],
  ]);
  ctx.addBackdropIslands(0x1e2547, 0x065f46, [
    [-38, -8, -34, 1.2],
    [40, -6, -66, 1.3],
    [-42, -5, -110, 1.25],
    [38, -4, -132, 1.35],
    [0, -10, -190, 2.5],
  ]);

  return ctx.finalize();
}

/**
 * STAGE 2: طريق السقوط (Falling Path)
 * Disappearing hex/grid tiles triggered by stepping on them, collapsing bridges,
 * moving ferries, long jumps with bounce pads, and temporary safe recovery plazas.
 */
export function buildFallingPath(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('falling_path');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Start Plaza
  ctx.addDeck('start', 0, 0, -1, 16, 16, 1.5, mats.deckViolet, mats.gold, { addRails: true });
  ctx.addArch(0, -7.8, 0, 14.4, 6.0, mats.gold, false);

  // Field 1: 3x4 vanishing stepping grid (every tile drops after stepped on!)
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 1; col++) {
      ctx.addDeck(
        `vt_a_${row}_${col}`,
        col * 4.4,
        0,
        -13 - row * 4.8,
        3.9,
        4.1,
        0.9,
        mats.deckViolet,
        mats.orange,
        { isVanish: true, vanishDelay: 0.88, respawnDelay: 4.0 }
      );
    }
  }
  ctx.addBonusCoin(4.4, 1.6, -22.6);

  // Safe Island 1 (Checkpoint 1)
  ctx.addDeck('safe_1', 0, 0, -37.5, 13.5, 10, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -37.5, 12.2, mats.emerald);

  // Moving bridges with vanish center tile in between
  ctx.addDeck('bridge_1', 0, 0.2, -47.5, 6.2, 5.8, 1.1, mats.deckRoyal, mats.gold, {
    moveAxis: 'x',
    moveAmp: 4.6,
    moveSpeed: 1.45,
    movePhase: 0,
  });
  ctx.addDeck('bridge_mid_v', 0, 0.4, -56.5, 11.5, 4.4, 0.9, mats.deckViolet, mats.coral, {
    isVanish: true,
    vanishDelay: 0.92,
    respawnDelay: 3.8,
  });
  ctx.addDeck('bridge_2', 0, 0.6, -65.5, 6.0, 5.8, 1.1, mats.deckRoyal, mats.coral, {
    moveAxis: 'x',
    moveAmp: 4.8,
    moveSpeed: 1.72,
    movePhase: Math.PI,
  });

  // Safe Island 2 (with bounce pad jump into high crumbling bridge!)
  ctx.addDeck('safe_2', 0, 0.6, -75.5, 13, 9, 1.5, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addDeck('bounce_jump', 0, 0.8, -78.8, 4.8, 2.5, 0.36, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 13.8,
  });

  // Long crumbling narrow bridges (dual route!)
  for (let i = 0; i < 4; i++) {
    ctx.addDeck(`crumb_L_${i}`, -3.8, 1.6, -86.5 - i * 5.2, 3.2, 4.6, 0.9, mats.deckViolet, mats.orange, {
      isVanish: true,
      vanishDelay: 0.78,
      respawnDelay: 4.2,
    });
    ctx.addDeck(`crumb_R_${i}`, 3.8, 1.6, -86.5 - i * 5.2, 3.2, 4.6, 0.9, mats.deckViolet, mats.gold, {
      isVanish: true,
      vanishDelay: 0.78,
      respawnDelay: 4.2,
    });
  }
  ctx.addBonusCoin(-8.4, 3.0, -96.5);
  ctx.addDeck('secret_ledge', -8.4, 1.6, -96.5, 3.0, 3.8, 0.9, mats.deckRoyal, mats.emerald);

  // Checkpoint 2 Safe Plaza
  ctx.addDeck('cp2', 0, 1.6, -111, 13.8, 9, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(2, 0, 1.6, -111, 12.2, mats.emerald);

  // Final Gauntlet: Vanish Zigzag + Moving Ferry
  const zigX = [-4.2, 0, 4.2, 0, -3.4];
  for (let i = 0; i < zigX.length; i++) {
    ctx.addDeck(`zig_${i}`, zigX[i], 1.8, -120 - i * 4.7, 3.9, 4.0, 0.9, mats.deckViolet, mats.coral, {
      isVanish: true,
      vanishDelay: 0.75,
      respawnDelay: 3.9,
    });
  }
  ctx.addBonusCoin(4.2, 3.3, -129.4);

  // Safe Island 3 (Checkpoint 3)
  ctx.addDeck('cp3_fp', 0, 2.0, -142, 14.2, 10, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 2.0, -142, 12.6, mats.emerald, 2.0);

  // Extended Sky Hex Field + Moving Ferry + Double Bounce Finale!
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 1; col++) {
      ctx.addDeck(
        `vt_b_${row}_${col}`,
        col * 4.2,
        2.2 + row * 0.1,
        -152 - row * 4.9,
        3.8,
        4.0,
        0.9,
        mats.deckViolet,
        row % 2 === 0 ? mats.coral : mats.gold,
        { isVanish: true, vanishDelay: 0.78, respawnDelay: 3.8 }
      );
    }
  }
  ctx.addBonusCoin(-4.2, 4.0, -162);

  ctx.addDeck('fp_ferry_end', 0, 2.6, -176, 8.2, 7.2, 1.2, mats.deckRoyal, mats.gold, {
    moveAxis: 'x',
    moveAmp: 4.8,
    moveSpeed: 1.55,
    movePhase: 0,
  });
  ctx.addDeck('fp_secret_right', 10.6, 2.8, -176, 3.2, 6.2, 1.0, mats.deckViolet, mats.emerald);
  ctx.addBonusCoin(10.6, 4.6, -176);

  for (let i = 0; i < 3; i++) {
    ctx.addDeck(`fp_end_v_${i}`, (i % 2 === 0 ? -2.2 : 2.2), 2.8, -186 - i * 5.0, 4.6, 4.2, 0.9, mats.deckViolet, mats.orange, {
      isVanish: true,
      vanishDelay: 0.76,
      respawnDelay: 3.9,
    });
  }

  // Finish Plaza
  ctx.addDeck('finish_plaza', 0, 3.0, -212, 17, 18, 1.8, mats.finishDeck, mats.gold, { addRails: true });
  ctx.addArch(0, def.finishZ, 3.0, 15.2, 7.6, mats.gold, true);

  ctx.addClouds(
    [
      [-24, 6, -24, 1.4],
      [26, 8, -48, 1.5],
      [-28, 3, -84, 1.4],
      [27, 9, -118, 1.6],
      [0, 12, -175, 2.2],
    ],
    0x6b3a5f
  );
  ctx.addBackdropIslands(0x2e1a47, 0xb45309, [
    [-36, -9, -30, 1.3],
    [38, -7, -70, 1.3],
    [-40, -6, -120, 1.25],
    [36, -5, -144, 1.3],
  ]);

  return ctx.finalize();
}

/**
 * STAGE 3: الدوامة المجنونة (Crazy Vortex)
 * Rotating turntable decks imparting carry velocity, lateral wind fans,
 * circular orbiting barriers, multi-speed sweepers, hard center vs safe side paths!
 */
export function buildCrazyVortex(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('crazy_vortex');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Start Plaza
  ctx.addDeck('start', 0, 0, -1, 16, 16, 1.5, mats.deckRoyal, mats.cyan, { addRails: true });
  ctx.addArch(0, -7.8, 0, 14.4, 6.0, mats.cyan, false);

  // Giant spinning turntables (alternating direction!)
  ctx.addTurntable('tt_1', 0, 0, -18, 7.8, 0.72, mats.deckViolet);
  ctx.addTurntable('tt_2', 0, 0.4, -34, 7.6, -0.88, mats.deckRoyal);
  ctx.addBonusCoin(0, 2.2, -26);

  // Wind Fan Tunnel (pushes players sideways!)
  ctx.addDeck('fan_deck', 0, 0.6, -53, 14.5, 20, 1.5, mats.deckRoyal, mats.emerald, { addRails: false });
  ctx.addFan({ x: 0, y: 0.6, z: -48, width: 14.5, length: 8, height: 4.5, forceX: 11.5, side: -1 });
  ctx.addFan({ x: 0, y: 0.6, z: -58, width: 14.5, length: 8, height: 4.5, forceX: -12.5, side: 1 });

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0.6, -69, 14.4, 9, 1.5, mats.deckViolet, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0.6, -69, 13.0, mats.emerald);

  // Alternate paths: HARD fast center with orbiting barriers vs EASIER outer decks
  ctx.addDeck('path_center', 0, 0.8, -89, 5.2, 26, 1.4, mats.deckRoyal, mats.coral);
  ctx.addDeck('boost_center', 0, 0.88, -79.5, 3.8, 4.2, 0.2, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 20.0,
  });
  ctx.addBarrier({
    y: 0.8,
    z: -89,
    width: 3.2,
    amp: 0,
    speed: 2.0,
    orbit: { centerX: 0, centerZ: -89, radius: 5.5, speed: 1.75, phase: 0 },
  });
  ctx.addBarrier({
    y: 0.8,
    z: -89,
    width: 3.2,
    amp: 0,
    speed: 2.0,
    orbit: { centerX: 0, centerZ: -89, radius: 5.5, speed: 1.75, phase: Math.PI },
  });
  ctx.addBonusCoin(0, 2.5, -89);

  // Safer outer bypass lanes
  ctx.addDeck('path_left', -9.2, 0.6, -89, 4.2, 26, 1.3, mats.deckViolet, mats.gold, { addRails: true });
  ctx.addDeck('path_right', 9.2, 0.6, -89, 4.2, 26, 1.3, mats.deckViolet, mats.gold, { addRails: true });
  ctx.addBonusCoin(-9.2, 2.2, -96);

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 0.8, -108.5, 16, 9, 1.5, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0.8, -108.5, 14.0, mats.gold);

  // Vortex Finale: Sweeper on top of giant turntable + final fast turntable
  ctx.addTurntable('tt_final', 0, 1.2, -126, 10.2, 0.8, mats.deckViolet);
  ctx.addSweeper({ y: 2.28, z: -126, radius: 9.0, speed: -2.0, startAngle: 0.3 });
  ctx.addDeck('boost_end', 0, 1.4, -141.5, 7.6, 8.2, 1.3, mats.deckRoyal, mats.emerald);
  ctx.addDeck('boost_strip_end', 0, 1.48, -141.5, 4.2, 5.2, 0.2, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 19.0,
  });

  // Checkpoint 3
  ctx.addDeck('cp3_cv', 0, 1.8, -154, 15.6, 10, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 1.8, -154, 13.8, mats.emerald, 1.8);

  // Extended Vortex Finale: Twin Cross-Wind Corridor + Rotating Mega Disk + Secret Coin Bridge
  ctx.addDeck('wind_deck_2', 0, 2.0, -169, 14.5, 16, 1.5, mats.deckViolet, mats.cyan);
  ctx.addFan({ x: 0, y: 2.0, z: -165, width: 14.5, length: 6.5, height: 4.5, forceX: -12.5, side: 1 });
  ctx.addFan({ x: 0, y: 2.0, z: -173, width: 14.5, length: 6.5, height: 4.5, forceX: 12.5, side: -1 });
  ctx.addBonusCoin(0, 3.8, -169);

  ctx.addTurntable('tt_mega_cv', 0, 2.3, -189, 10.6, -0.92, mats.deckRoyal);
  ctx.addSweeper({ y: 3.38, z: -189, radius: 9.2, speed: 2.1, startAngle: 0.7 });
  ctx.addDeck('cv_boost_final', 0, 2.6, -203.5, 7.8, 7.2, 1.3, mats.boost, mats.emerald, {
    isBoost: true,
    boostSpeed: 20.5,
  });
  ctx.addBonusCoin(9.2, 4.1, -189);

  // Finish Plaza
  ctx.addDeck('finish_plaza', 0, 2.8, -216, 17.6, 18, 1.8, mats.finishDeck, mats.gold, { addRails: true });
  ctx.addArch(0, def.finishZ, 2.8, 15.6, 7.6, mats.gold, true);

  ctx.addClouds(
    [
      [-26, 8, -22, 1.3],
      [27, 10, -54, 1.5],
      [-28, 7, -92, 1.4],
      [28, 12, -128, 1.6],
    ],
    0x314a7a
  );
  ctx.addBalloons([
    [-20, 11, -30],
    [21, 13, -76],
    [-21, 13, -122],
    [20, 14, -152],
  ]);
  ctx.addBackdropIslands(0x162447, 0x059669, [
    [-40, -6, -42, 1.3],
    [40, -5, -88, 1.3],
    [-38, -5, -138, 1.25],
  ]);

  return ctx.finalize();
}
