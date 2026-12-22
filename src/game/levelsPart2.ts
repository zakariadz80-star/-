import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import { createLevelBuildContext } from './levelBuilder.ts';
import type { StageLevel } from './levelTypes.ts';

/**
 * STAGE 4: سباق الثلج (Ice Race)
 * Low-friction slippery ice surfaces, giant rolling snowballs, slippery moving bridges,
 * balanced blizzard visibility gusts, icy chasm jumps, and secret star tokens.
 */
export function buildIceRace(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('ice_race');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Snow Start Plaza
  ctx.addDeck('start', 0, 0, -1, 16, 16, 1.5, mats.deckIce, mats.cyan, { addRails: true, isIce: true });
  ctx.addArch(0, -7.8, 0, 14.6, 6.0, mats.cyan, false);

  // Slippery ice lane with side-rolling giant snowballs
  ctx.addDeck('ice_lane_1', 0, 0, -24, 15, 28, 1.5, mats.deckIce, mats.navy, { isIce: true });
  for (let i = 0; i < 3; i++) {
    const z = -16 - i * 8;
    const fromLeft = i % 2 === 0;
    ctx.addRollingBall({
      startX: fromLeft ? -11 : 11,
      startY: 0,
      startZ: z,
      endX: fromLeft ? 11 : -11,
      endY: 0,
      endZ: z,
      radius: 1.55,
      speed: 0.42 + i * 0.05,
      phase: i * 0.35,
      colorHex: 0xe0f2fe,
    });
  }
  ctx.addBonusCoin(6.2, 1.7, -24);

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0, -44.5, 14, 9, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -44.5, 12.6, mats.emerald);

  // Slippery Moving Ice Bridges over icy chasm
  ctx.addDeck('ice_mv_1', 0, 0.2, -55, 7.2, 6.8, 1.2, mats.deckIce, mats.cyan, {
    isIce: true,
    moveAxis: 'x',
    moveAmp: 4.8,
    moveSpeed: 1.38,
    movePhase: 0,
  });
  ctx.addDeck('ice_mv_2', 0, 0.6, -65.5, 6.8, 6.8, 1.2, mats.deckIce, mats.cyan, {
    isIce: true,
    moveAxis: 'x',
    moveAmp: 5.0,
    moveSpeed: 1.6,
    movePhase: Math.PI,
  });

  // Sloped downhill snowball avalanche ramp!
  ctx.addRamp('snow_ramp', 0, -83.5, 14.5, 22, 3.0, 0.6, true);
  ctx.addDeck('ice_top_cp', 0, 3.0, -72.5, 12, 4.5, 1.4, mats.deckIce, mats.gold, { isIce: true });
  ctx.addDeck('bounce_to_ramp', 0, 0.85, -70.0, 4.2, 2.2, 0.35, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 13.8,
  });
  for (let i = 0; i < 4; i++) {
    ctx.addRollingBall({
      startX: (i - 1.5) * 3.4,
      startY: 3.0,
      startZ: -73,
      endX: (i - 1.5) * 3.4,
      endY: 0.6,
      endZ: -95,
      radius: 1.45,
      speed: 0.48,
      phase: i * 0.27,
      colorHex: 0xdbeafe,
    });
  }
  ctx.addBonusCoin(0, 3.4, -82);

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 0.6, -101, 14.4, 9, 1.5, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0.6, -101, 13.0, mats.gold);

  // Icy gap jumps + narrow secret ice bridge
  const icePads: [number, number, number, number][] = [
    [-3.6, 0.8, -112, 5.2],
    [3.8, 1.0, -121, 5.0],
    [-2.5, 1.2, -130, 5.0],
    [2.8, 1.4, -139, 5.2],
  ];
  icePads.forEach(([x, y, z, w], idx) => {
    ctx.addDeck(`ice_pad_${idx}`, x, y, z, w, 5.8, 1.2, mats.deckIce, mats.cyan, { isIce: true });
  });
  ctx.addBonusCoin(-3.6, 2.6, -112);

  // Checkpoint 3
  ctx.addDeck('cp3_ice', 0, 1.5, -152, 15.2, 10, 1.5, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 1.5, -152, 13.4, mats.emerald, 1.5);

  // Extended Frozen Canyon: Slippery Dual Snowball Lanes + Turntable + Secret Ice Arch
  ctx.addDeck('ice_canyon_1', 0, 1.6, -172, 14.8, 24, 1.5, mats.deckIce, mats.cyan, { isIce: true });
  for (let i = 0; i < 4; i++) {
    const z = -163 - i * 6.2;
    const fromLeft = i % 2 === 0;
    ctx.addRollingBall({
      startX: fromLeft ? -11.5 : 11.5,
      startY: 1.6,
      startZ: z,
      endX: fromLeft ? 11.5 : -11.5,
      endY: 1.6,
      endZ: z,
      radius: 1.55,
      speed: 0.46 + i * 0.04,
      phase: i * 0.3,
      colorHex: 0xe0f2fe,
    });
  }
  ctx.addDeck('ice_secret_wing', 10.6, 1.9, -172, 3.0, 7.5, 1.1, mats.deckIce, mats.gold, { isIce: true });
  ctx.addBonusCoin(10.6, 3.7, -172);

  ctx.addTurntable('tt_ice_end', 0, 1.9, -193, 8.6, 0.85, mats.deckIce);
  ctx.addSweeper({ y: 2.95, z: -193, radius: 7.4, speed: -1.85, startAngle: 0.2 });

  // Finish Plaza
  ctx.addDeck('finish_plaza', 0, 2.2, -214, 17, 18, 1.8, mats.finishDeck, mats.cyan, { addRails: true });
  ctx.addArch(0, def.finishZ, 2.2, 15.2, 7.6, mats.gold, true);

  // Glacial peaks framing wide 16:9 view
  ctx.addClouds(
    [
      [-24, 10, -28, 1.6],
      [25, 12, -62, 1.7],
      [-26, 9, -104, 1.5],
      [26, 11, -138, 1.6],
    ],
    0x7ea1c4
  );
  ctx.addBackdropIslands(0x1e3a5f, 0xe0f2fe, [
    [-36, -6, -34, 1.4],
    [38, -4, -76, 1.5],
    [-38, -5, -118, 1.35],
    [38, -4, -148, 1.5],
  ]);

  return ctx.finalize();
}

/**
 * STAGE 5: البركان الناري (Volcano Fire)
 * Glowing magma sea below basalt platforms, falling meteors with warning rings,
 * collapsing basalt slabs, timed erupting fire columns, moving iron bridges.
 */
export function buildVolcanoFire(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('volcano_fire');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Animated glowing magma ocean underneath the whole stage
  const lavaGeo = ctx.trackGeo(new THREE.PlaneGeometry(240, 340));
  const lavaMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ map: textures.magmaSea })
  );
  const lavaPlane = new THREE.Mesh(lavaGeo, lavaMat);
  lavaPlane.rotation.x = -Math.PI / 2;
  lavaPlane.position.set(0, -5.8, -110);
  ctx.group.add(lavaPlane);
  ctx.animCallbacks.push((time) => {
    textures.magmaSea.offset.x = (time * 0.03) % 1;
    textures.magmaSea.offset.y = (time * 0.045) % 1;
  });

  // Basalt Start Plaza
  ctx.addDeck('start', 0, 0, -1, 16, 16, 1.8, mats.deckBasalt, mats.orange, { addRails: true });
  ctx.addArch(0, -7.8, 0, 14.4, 6.0, mats.orange, false);

  // Fire column plaza
  ctx.addDeck('fire_deck', 0, 0, -24, 14.8, 24, 1.6, mats.deckBasalt, mats.coral);
  const flameCoords: [number, number, number][] = [
    [-4.0, -16, 0],
    [4.0, -16, 1.4],
    [0, -24, 0.7],
    [-4.2, -31, 2.2],
    [4.2, -31, 0.4],
  ];
  for (const [fx, fz, ph] of flameCoords) {
    ctx.addFireColumn({ x: fx, groundY: 0, z: fz, radius: 1.6, height: 6.2, period: 4.2, phase: ph });
  }
  ctx.addBonusCoin(0, 1.8, -24);

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0.4, -42.5, 13.8, 9, 1.6, mats.deckBasalt, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0.4, -42.5, 12.6, mats.emerald);

  // Moving iron bridges over magma
  ctx.addDeck('iron_1', 0, 0.6, -52.5, 7.2, 6.2, 1.1, mats.steel, mats.orange, {
    moveAxis: 'x',
    moveAmp: 4.8,
    moveSpeed: 1.45,
    movePhase: 0,
  });
  ctx.addDeck('vanish_lava_1', 0, 0.8, -61.5, 9.2, 4.6, 1.0, mats.deckBasalt, mats.coral, {
    isVanish: true,
    vanishDelay: 0.9,
    respawnDelay: 3.8,
  });
  ctx.addDeck('iron_2', 0, 1.0, -70.5, 7.0, 6.2, 1.1, mats.steel, mats.gold, {
    moveAxis: 'x',
    moveAmp: 4.6,
    moveSpeed: 1.68,
    movePhase: Math.PI,
  });

  // Meteor bombardment run!
  ctx.addDeck('meteor_deck', 0, 1.2, -92, 15, 28, 1.8, mats.deckBasalt, mats.orange);
  const meteorSpots: [number, number, number][] = [
    [-4.2, -83, 0],
    [3.8, -87, 1.1],
    [0, -93, 2.0],
    [-4.5, -98, 0.6],
    [4.4, -101, 1.7],
  ];
  for (const [mx, mz, ph] of meteorSpots) {
    ctx.addMeteor({ x: mx, groundY: 1.2, z: mz, radius: 1.85, period: 3.6, phase: ph });
  }
  ctx.addBonusCoin(-5.6, 2.8, -92);

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 1.4, -112, 14, 9, 1.6, mats.deckBasalt, mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 1.4, -112, 12.6, mats.gold);

  // Final collapsing bridge + fire column jump to finish!
  for (let i = 0; i < 4; i++) {
    ctx.addDeck(`v_end_${i}`, (i % 2 === 0 ? -1 : 1) * 2.4, 1.6 + i * 0.15, -121 - i * 4.8, 5.2, 4.3, 1.0, mats.deckBasalt, mats.orange, {
      isVanish: true,
      vanishDelay: 0.85,
      respawnDelay: 4.0,
    });
  }
  ctx.addFireColumn({ x: 0, groundY: 1.9, z: -137, radius: 1.7, height: 6.2, period: 3.8, phase: 0.8 });
  ctx.addBonusCoin(0, 3.6, -129);

  // Checkpoint 3
  ctx.addDeck('cp3_volc', 0, 2.2, -150, 15.4, 10, 1.8, mats.deckBasalt, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 2.2, -150, 13.6, mats.emerald, 2.2);

  // Extended Caldera Gauntlet: Twin Meteors + Sweeping Magma Bar + Secret Obsidian Ledge
  ctx.addDeck('caldera_end', 0, 2.5, -172, 15.2, 26, 1.8, mats.deckBasalt, mats.orange);
  ctx.addSweeper({ y: 3.55, z: -166, radius: 6.4, speed: 1.95, startAngle: 0 });
  ctx.addFireColumn({ x: -4.2, groundY: 2.5, z: -175, radius: 1.65, height: 6.4, period: 3.5, phase: 0 });
  ctx.addFireColumn({ x: 4.2, groundY: 2.5, z: -175, radius: 1.65, height: 6.4, period: 3.5, phase: 1.6 });
  ctx.addMeteor({ x: 0, groundY: 2.5, z: -181, radius: 1.9, period: 3.3, phase: 0.9 });
  ctx.addDeck('volc_secret', -10.8, 2.8, -172, 3.0, 6.2, 1.1, mats.deckBasalt, mats.gold);
  ctx.addBonusCoin(-10.8, 4.6, -172);

  ctx.addDeck('volc_iron_fin', 0, 2.7, -193, 8.2, 7.6, 1.2, mats.steel, mats.gold, {
    moveAxis: 'x',
    moveAmp: 4.4,
    moveSpeed: 1.55,
    movePhase: 0,
  });

  // Finish Plaza
  ctx.addDeck('finish_plaza', 0, 3.0, -214, 17.6, 18, 2.0, mats.finishDeck, mats.gold, { addRails: true });
  ctx.addArch(0, def.finishZ, 3.0, 15.6, 7.6, mats.gold, true);

  // Volcanic rock spires framing arena
  ctx.addBackdropIslands(0x271212, 0x9a3412, [
    [-34, -2, -26, 1.5],
    [36, -1, -68, 1.6],
    [-36, 0, -114, 1.7],
    [34, 2, -142, 1.8],
    [0, -4, -184, 2.6],
  ]);

  return ctx.finalize();
}

/**
 * STAGE 6: برج الأبطال (Heroes Tower)
 * Genuine vertical 3D tower ascent from y=0 to y=36!
 * Rising elevators, side-sweeping hammers, precision spiral jumps, upper floor checkpoints,
 * and royal crown summit victory platform.
 */
export function buildHeroesTower(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('heroes_tower');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { mats } = ctx;

  // Central monumental tower core pillar (visual landmark!)
  const coreGeo = ctx.trackGeo(new THREE.CylinderGeometry(5.2, 6.2, 58, 16));
  const coreMesh = new THREE.Mesh(coreGeo, mats.navy);
  coreMesh.position.set(0, 22, 0);
  ctx.group.add(coreMesh);
  for (let h = 4; h <= 44; h += 6) {
    const band = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(5.55, 0.24, 8, 24)), mats.gold);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, h, 0);
    ctx.group.add(band);
  }

  // Ground Base Floor (y=0)
  ctx.addDeck('floor_0', 0, 0, 12, 16, 10, 1.5, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addArch(0, 7.6, 0, 13.6, 5.6, mats.orange, false);

  // Spiral Ascent Floor 1: y=0 -> y=12 (East side + Elevators)
  ctx.addDeck('step_1', 9.5, 1.4, 9.5, 6.5, 6.0, 1.2, mats.deckViolet, mats.orange);
  ctx.addDeck('elev_1', 12.2, 4.2, 2.0, 5.8, 5.8, 1.1, mats.deckRoyal, mats.emerald, {
    moveAxis: 'y',
    moveAmp: 2.8,
    moveSpeed: 1.25,
    movePhase: 0,
  });
  ctx.addDeck('step_2', 10.5, 7.2, -6.2, 6.5, 6.0, 1.2, mats.deckViolet, mats.gold);
  ctx.addPendulum({
    x: 10.5,
    z: -6.2,
    pivotY: 14.5,
    armLength: 5.7,
    maxAngle: 0.9,
    speed: 2.0,
    phase: 0,
    withFrame: false,
    axis: 'x',
  });
  ctx.addDeck('step_3', 3.5, 8.8, -11.8, 6.8, 5.6, 1.2, mats.deckRoyal, mats.coral);
  ctx.addBonusCoin(3.5, 10.5, -11.8);

  // Elevator 2 up to Checkpoint 1 floor (y=12.5)
  ctx.addDeck('elev_2', -5.5, 10.5, -11.8, 5.8, 5.8, 1.1, mats.deckViolet, mats.gold, {
    moveAxis: 'y',
    moveAmp: 2.5,
    moveSpeed: 1.35,
    movePhase: Math.PI * 0.5,
  });
  ctx.addDeck('cp1_floor', -11.5, 12.5, -4.5, 8.0, 9.0, 1.4, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, -11.5, 12.5, -4.5, 7.0, mats.emerald, 11.2);

  // Spiral Ascent Floor 2: y=12.5 -> y=24 (South/West bounce + hammers)
  ctx.addDeck('bounce_tower_1', -11.5, 12.75, 0.2, 3.8, 2.8, 0.35, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 13.8,
  });
  ctx.addDeck('step_4', -10.5, 15.6, 8.2, 6.8, 6.0, 1.2, mats.deckViolet, mats.orange);
  ctx.addDeck('elev_3', -2.0, 18.2, 12.2, 6.0, 5.8, 1.1, mats.deckRoyal, mats.cyan, {
    moveAxis: 'y',
    moveAmp: 2.6,
    moveSpeed: 1.42,
    movePhase: 0,
  });
  ctx.addDeck('step_5', 7.2, 21.0, 10.5, 6.6, 6.0, 1.2, mats.deckViolet, mats.coral);
  ctx.addPendulum({
    x: 7.2,
    z: 10.5,
    pivotY: 28.2,
    armLength: 5.7,
    maxAngle: 0.92,
    speed: 2.25,
    phase: Math.PI * 0.6,
    withFrame: false,
    axis: 'z',
  });
  ctx.addBonusCoin(7.2, 22.8, 10.5);
  ctx.addDeck('bounce_tower_2', 10.2, 21.25, 7.6, 3.6, 2.8, 0.35, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 14.2,
  });

  // Checkpoint 2 Floor (y=24)
  ctx.addDeck('cp2_floor', 11.8, 24.0, 1.5, 8.0, 9.0, 1.4, mats.deckRoyal, mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 11.8, 24.0, 1.5, 7.0, mats.gold, 22.8);

  // Final Climb: y=24 -> y=36 (Precision jumps + Vertical Elevator + Summit Crown!)
  ctx.addDeck('step_6', 9.2, 26.2, -8.2, 5.8, 5.5, 1.2, mats.deckViolet, mats.coral);
  ctx.addDeck('elev_4', 0, 29.2, -12.0, 6.2, 5.8, 1.1, mats.deckRoyal, mats.emerald, {
    moveAxis: 'y',
    moveAmp: 3.1,
    moveSpeed: 1.55,
    movePhase: 0.4,
  });
  ctx.addDeck('step_7', -8.8, 32.8, -8.5, 6.0, 5.5, 1.2, mats.deckViolet, mats.gold);
  ctx.addDeck('bounce_summit', -8.8, 33.05, -6.5, 3.8, 2.6, 0.35, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 14.5,
  });
  ctx.addBonusCoin(-8.8, 34.8, -10.5);

  // Checkpoint 3 Floor (y=36)
  ctx.addDeck('cp3_floor', -11.8, 36.0, -1.5, 8.2, 9.0, 1.4, mats.deckRoyal, mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, -11.8, 36.0, -1.5, 7.0, mats.emerald, 34.6);

  // Extended Upper Sky Spiral: y=36 -> y=46!
  ctx.addDeck('step_8', -10.2, 38.4, 8.2, 6.2, 5.8, 1.2, mats.deckViolet, mats.orange);
  ctx.addDeck('elev_5', -1.5, 41.2, 12.2, 6.2, 5.8, 1.1, mats.deckRoyal, mats.cyan, {
    moveAxis: 'y',
    moveAmp: 2.8,
    moveSpeed: 1.5,
    movePhase: 0.2,
  });
  ctx.addDeck('step_9', 8.8, 43.8, 8.5, 6.2, 5.6, 1.2, mats.deckViolet, mats.coral);
  ctx.addPendulum({
    x: 8.8,
    z: 8.5,
    pivotY: 51.0,
    armLength: 5.7,
    maxAngle: 0.9,
    speed: 2.2,
    phase: 0.4,
    withFrame: false,
    axis: 'z',
  });
  ctx.addDeck('bounce_summit_hi', 8.8, 44.05, 5.6, 3.8, 2.6, 0.35, mats.bounce, mats.gold, {
    isBounce: true,
    bounceVelocity: 14.5,
  });
  ctx.addBonusCoin(8.8, 45.8, 10.6);

  // GRAND SUMMIT CROWN PLATFORM (y=46)
  ctx.addDeck('summit', 0, 46.0, 0, 14.4, 14.4, 2.0, mats.finishDeck, mats.gold, { addRails: true });
  ctx.addArch(0, 0, 46.0, 12.4, 7.4, mats.gold, true);

  ctx.addClouds([
    [-26, 8, -14, 1.5],
    [28, 18, 12, 1.6],
    [-24, 28, 18, 1.6],
    [26, 36, -18, 1.8],
  ]);
  ctx.addBalloons([
    [-20, 12, 16],
    [22, 24, -14],
    [-22, 34, -10],
    [18, 40, 18],
  ]);

  return ctx.finalize(6.8);
}
