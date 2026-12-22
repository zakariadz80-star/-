import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type { StageLevel } from './levelTypes.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

// =====================================================================
// STAGE 7: تحدي المرآة (Mirror Team Challenge — 2 Teams × 2 Players)
// =====================================================================
export function buildMirrorTeam(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('mirror_team');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const mirrorGlassMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      metalness: 0.85,
      roughness: 0.14,
      transparent: true,
      opacity: 0.45,
    })
  );
  const teamBlueMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.45 })
  );
  const teamCoralMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd92652, roughness: 0.35, metalness: 0.45 })
  );

  // Subtle decorative crystal towers framing the atrium
  const towerGeo = ctx.trackGeo(new THREE.OctahedronGeometry(2.6, 0));
  const crystalPositions: [number, number, number][] = [
    [-20, 4, -22],
    [20, 6, -42],
    [-22, 5, -78],
    [22, 7, -104],
    [-19, 6, -138],
    [19, 4, -156],
  ];
  for (let i = 0; i < crystalPositions.length; i++) {
    const [cx, cy, cz] = crystalPositions[i];
    const crystal = new THREE.Mesh(towerGeo, i % 2 === 0 ? mirrorGlassMat : ctx.mats.gold);
    crystal.position.set(cx, cy, cz);
    crystal.scale.set(1.1, 2.3, 1.1);
    ctx.group.add(crystal);
    ctx.floatingDecor.push({ obj: crystal, baseY: cy, amp: 1.4, speed: 0.75 + i * 0.1, phase: i * 1.1 });
  }

  // Start Deck with dual team lanes clearly painted
  ctx.addDeck('start', 0, 0, 0, 19, 16, 1.6, ctx.mats.deckRoyal, ctx.mats.gold, { addRails: true });
  // Colored team start carpets (cosmetic thin strips)
  const carpetGeo = ctx.trackGeo(new THREE.BoxGeometry(5.2, 0.06, 10));
  const blueCarpet = new THREE.Mesh(carpetGeo, teamBlueMat);
  blueCarpet.position.set(-4.4, 0.04, 1.2);
  ctx.group.add(blueCarpet);
  const coralCarpet = new THREE.Mesh(carpetGeo, teamCoralMat);
  coralCarpet.position.set(4.4, 0.04, 1.2);
  ctx.group.add(coralCarpet);

  // Twin Narrow Crystal Bridges (forces careful pair walking!)
  ctx.addDeck('bridge_L', -4.4, 0, -18, 5.4, 16, 1.2, ctx.mats.deckIce, teamBlueMat);
  ctx.addDeck('bridge_R', 4.4, 0, -18, 5.4, 16, 1.2, ctx.mats.deckIce, teamCoralMat);
  // Central bonus star tempting either team to jump inward
  ctx.addBonusCoin(0, 1.9, -18);

  // Shared Oscillating Arena Deck + Sweeper for hilarious collisions!
  ctx.addDeck('osc_mid', 0, 0, -34, 13.5, 11, 1.3, ctx.mats.deckViolet, ctx.mats.gold, {
    moveAxis: 'x',
    moveAmp: 2.2,
    moveSpeed: 0.95 * diff.speedMult,
  });
  ctx.addSweeper({ x: 0, y: 0.85, z: -34, radius: 5.0, speed: 1.5 * diff.speedMult });

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0.2, -48, 19, 12, 1.5, ctx.mats.deckRoyal, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0.2, -48, 16, ctx.mats.emerald);

  // Ramp upward toward Hammer Bridges
  ctx.addRamp('ramp_1', 0, -60, 14, 12, 0.2, 1.6);

  // Twin Hammer Bridges with swinging hammers & lateral barrier
  ctx.addDeck('ham_L', -4.4, 1.6, -79, 5.8, 23, 1.3, ctx.mats.deckViolet, teamBlueMat);
  ctx.addDeck('ham_R', 4.4, 1.6, -79, 5.8, 23, 1.3, ctx.mats.deckViolet, teamCoralMat);

  ctx.addPendulum({
    x: -4.4,
    z: -74,
    pivotY: 9.8,
    armLength: 6.5,
    headRadius: 1.05,
    headWidth: 2.4,
    maxAngle: 0.72,
    speed: 1.65 * diff.speedMult,
    phase: 0,
    withFrame: true,
    frameWidth: 7.4,
    deckY: 1.6,
  });
  ctx.addPendulum({
    x: 4.4,
    z: -74,
    pivotY: 9.8,
    armLength: 6.5,
    headRadius: 1.05,
    headWidth: 2.4,
    maxAngle: 0.72,
    speed: 1.65 * diff.speedMult,
    phase: Math.PI * 0.85,
    withFrame: true,
    frameWidth: 7.4,
    deckY: 1.6,
  });
  ctx.addBarrier({
    x: 0,
    y: 2.6,
    z: -84,
    width: 3.4,
    height: 1.9,
    depth: 1.2,
    amp: 5.2,
    speed: 1.35 * diff.speedMult,
    phase: 0.4,
  });
  ctx.addBonusCoin(0, 3.6, -79);

  // Moving Z Shuttle Platform
  ctx.addDeck('shuttle_z', 0, 1.6, -99, 14.5, 9.5, 1.3, ctx.mats.deckRoyal, ctx.mats.cyan, {
    moveAxis: 'z',
    moveAmp: 2.2,
    moveSpeed: 1.05 * diff.speedMult,
  });

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 1.6, -114, 19, 12, 1.5, ctx.mats.deckRoyal, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(2, 0, 1.6, -114, 16, ctx.mats.emerald);

  // Boost Strip Runway & Coordinated Jump Bounce Pad
  ctx.addDeck('runway_boost', 0, 1.6, -126, 13, 10, 1.2, ctx.mats.boost, ctx.mats.emerald, {
    isBoost: true,
    boostSpeed: 17.5,
  });
  ctx.addDeck('bounce_mirror', 0, 1.72, -130.5, 8.5, 3.2, 0.45, ctx.mats.bounce, ctx.mats.gold, {
    isBounce: true,
    bounceVelocity: 13.8,
  });
  ctx.addBonusCoin(0, 5.2, -133.5);

  // Final Gauntlet with counter-rotating sweepers
  ctx.addDeck('final_gauntlet', 0, 2.0, -143, 15.5, 14, 1.4, ctx.mats.deckViolet, ctx.mats.orange);
  ctx.addSweeper({ x: -3.5, y: 2.85, z: -140.5, radius: 4.1, speed: 1.65 * diff.speedMult });
  ctx.addSweeper({ x: 3.5, y: 2.85, z: -145.5, radius: 4.1, speed: -1.65 * diff.speedMult, startAngle: 1.5 });
  ctx.addBarrier({
    x: 0,
    y: 3.0,
    z: -149.2,
    width: 3.2,
    height: 1.7,
    depth: 1.1,
    amp: 4.5,
    speed: 1.5 * diff.speedMult,
  });

  // Checkpoint 3
  ctx.addDeck('cp3_mir', 0, 2.0, -158, 20, 12, 1.5, ctx.mats.deckRoyal, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 2.0, -158, 17, ctx.mats.emerald, 2.0);

  // Extended Crystal Mirror Finale
  ctx.addDeck('mir_ext_L', -4.4, 2.2, -174, 5.8, 18, 1.3, ctx.mats.deckIce, teamBlueMat);
  ctx.addDeck('mir_ext_R', 4.4, 2.2, -174, 5.8, 18, 1.3, ctx.mats.deckIce, teamCoralMat);
  ctx.addBonusCoin(0, 4.1, -174);
  ctx.addDeck('mir_ext_osc', 0, 2.4, -191, 14.5, 11, 1.3, ctx.mats.deckViolet, ctx.mats.gold, {
    moveAxis: 'x',
    moveAmp: 2.0,
    moveSpeed: 0.9 * diff.speedMult,
  });
  ctx.addSweeper({ x: 0, y: 3.25, z: -191, radius: 5.2, speed: 1.5 * diff.speedMult });

  // Grand Crystal Finish Deck
  ctx.addDeck('finish_deck', 0, 2.6, -212, 22, 18, 1.8, ctx.mats.finishDeck, ctx.mats.gold, { addRails: true });
  ctx.addArch(0, -210, 2.6, 18, 8.0, ctx.mats.gold, true);

  ctx.addBackdropIslands(0x162b5c, 0x38bdf8, [
    [-34, -4, -32, 1.35],
    [36, -3, -68, 1.55],
    [-38, -2, -118, 1.65],
    [34, -4, -158, 1.45],
    [-36, -3, -196, 1.5],
  ]);
  ctx.addBalloons([
    [-26, 14, -24],
    [28, 17, -56],
    [-28, 15, -96],
    [26, 18, -138],
    [-26, 17, -182],
  ]);
  ctx.addClouds(
    [
      [-28, 9, -20, 1.35],
      [26, 11, -60, 1.5],
      [-24, 12, -108, 1.55],
      [28, 10, -152, 1.45],
      [0, 15, -198, 1.75],
    ],
    0x7dd3fc
  );

  return ctx.finalize();
}

// =====================================================================
// STAGE 8: تحدي السلسلة الحديدية (Iron Chain Team Challenge — 4–6 Players)
// =====================================================================
export function buildChainTeam(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('chain_team');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  // Glowing animated Magma Sea below the entire Foundry
  const magmaGeo = ctx.trackGeo(new THREE.PlaneGeometry(240, 380, 1, 1));
  magmaGeo.rotateX(-Math.PI / 2);
  const magmaMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.magmaSea,
      color: 0xff9b54,
    })
  );
  const magmaMesh = new THREE.Mesh(magmaGeo, magmaMat);
  magmaMesh.position.set(0, -7.2, -120);
  ctx.group.add(magmaMesh);
  ctx.animCallbacks.push((time) => {
    magmaMesh.position.y = -7.2 + Math.sin(time * 1.1) * 0.16;
    textures.magmaSea.offset.x = (time * 0.014) % 1;
    textures.magmaSea.offset.y = (time * 0.01) % 1;
  });

  // Start Foundry Deck (wide enough for 4–6 chained teammates side-by-side)
  ctx.addDeck('start', 0, 0, 0, 19, 16, 1.8, ctx.mats.deckBasalt, ctx.mats.orange, { addRails: true });

  // Collapsing Bridge of Ashes — 3 rows × 3 vanishing slabs!
  const vanishDelay = 0.85 * diff.vanishDelayMult;
  const respawnDelay = 3.2;
  const rowsZ = [-13, -20, -27];
  const colsX = [-5.1, 0, 5.1];
  rowsZ.forEach((rz, rIdx) => {
    colsX.forEach((cx, cIdx) => {
      ctx.addDeck(
        `van_${rIdx}_${cIdx}`,
        cx,
        0.1,
        rz,
        4.4,
        5.4,
        0.9,
        ctx.mats.deckBasalt,
        rIdx % 2 === 0 ? ctx.mats.coral : ctx.mats.orange,
        { isVanish: true, vanishDelay, respawnDelay }
      );
    });
  });
  ctx.addBonusCoin(5.1, 2.0, -20);

  // Safety Iron Barge + Swinging Giant Foundry Hammer
  ctx.addDeck('barge_1', 0, 0.2, -37, 14.5, 8.5, 1.4, ctx.mats.deckBasalt, ctx.mats.gold);
  ctx.addPendulum({
    x: 0,
    z: -37,
    pivotY: 10.2,
    armLength: 7.8,
    headRadius: 1.25,
    headWidth: 3.1,
    maxAngle: 0.78,
    speed: 1.45 * diff.speedMult,
    phase: 0.2,
    withFrame: true,
    frameWidth: 13.5,
    deckY: 0.2,
  });

  // Checkpoint 1
  ctx.addDeck('cp1', 0, 0.4, -49, 19, 12, 1.6, ctx.mats.deckBasalt, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0.4, -49, 16, ctx.mats.emerald);

  // Twin Moving Lava Barges (requires synchronized team jumps!)
  ctx.addDeck('lava_move_1', 0, 0.6, -62, 9.6, 8.6, 1.3, ctx.mats.deckBasalt, ctx.mats.orange, {
    moveAxis: 'x',
    moveAmp: 2.8,
    moveSpeed: 0.9 * diff.speedMult,
    movePhase: 0,
  });
  ctx.addDeck('lava_move_2', 0, 0.8, -74, 9.6, 8.6, 1.3, ctx.mats.deckBasalt, ctx.mats.coral, {
    moveAxis: 'x',
    moveAmp: 2.8,
    moveSpeed: 0.9 * diff.speedMult,
    movePhase: Math.PI,
  });

  // Foundry Gauntlet with Sweeper, Erupting Fire Columns & Surprise Bounce Pad
  ctx.addDeck('foundry_gauntlet', 0, 1.0, -90, 14.5, 18, 1.5, ctx.mats.deckBasalt, ctx.mats.orange, {
    addRails: false,
  });
  ctx.addSweeper({ x: 0, y: 1.85, z: -87, radius: 5.2, speed: 1.4 * diff.speedMult });
  ctx.addFireColumn({ x: -3.8, groundY: 1.0, z: -93, radius: 1.25, height: 6.2, period: 3.4, phase: 0 });
  ctx.addFireColumn({ x: 3.8, groundY: 1.0, z: -93, radius: 1.25, height: 6.2, period: 3.4, phase: 1.7 });
  ctx.addBarrier({
    x: 0,
    y: 2.0,
    z: -96.5,
    width: 3.4,
    height: 1.8,
    depth: 1.2,
    amp: 4.5,
    speed: 1.35 * diff.speedMult,
  });
  ctx.addDeck('bounce_chain', 0, 1.12, -98.5, 6.2, 2.8, 0.45, ctx.mats.bounce, ctx.mats.gold, {
    isBounce: true,
    bounceVelocity: 13.6,
  });
  ctx.addBonusCoin(0, 4.9, -101);

  // Checkpoint 2
  ctx.addDeck('cp2', 0, 1.8, -110, 19, 12, 1.6, ctx.mats.deckBasalt, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(2, 0, 1.8, -110, 16, ctx.mats.emerald);

  // Collapsing Pit Islands + Falling Meteors + Iron Hammer
  ctx.addDeck('pit_isl_1', 0, 1.8, -124, 10.5, 8.2, 1.3, ctx.mats.deckBasalt, ctx.mats.coral);
  ctx.addMeteor({ x: -2.6, groundY: 1.8, z: -124, radius: 1.75, period: 3.6, phase: 0.4 });
  ctx.addDeck('pit_isl_2_L', -3.6, 2.0, -134, 4.8, 7.6, 1.1, ctx.mats.deckBasalt, ctx.mats.orange, {
    isVanish: true,
    vanishDelay: 1.05 * diff.vanishDelayMult,
    respawnDelay: 3.0,
  });
  ctx.addDeck('pit_isl_2_R', 3.6, 2.0, -134, 4.8, 7.6, 1.1, ctx.mats.deckBasalt, ctx.mats.gold);
  ctx.addPendulum({
    x: 0,
    z: -134,
    pivotY: 11.4,
    armLength: 7.4,
    headRadius: 1.2,
    headWidth: 2.8,
    maxAngle: 0.72,
    speed: 1.5 * diff.speedMult,
    phase: 1.2,
    withFrame: true,
    frameWidth: 13.0,
    deckY: 2.0,
  });
  ctx.addDeck('pit_isl_3', 0, 2.1, -144, 10.5, 7.8, 1.3, ctx.mats.deckBasalt, ctx.mats.orange);
  ctx.addMeteor({ x: 2.4, groundY: 2.1, z: -144, radius: 1.75, period: 3.4, phase: 1.8 });
  ctx.addBonusCoin(-3.6, 3.8, -134);

  // Final Moving Iron Barge over Magma
  ctx.addDeck('final_barge', 0, 2.2, -154, 12.5, 8.2, 1.3, ctx.mats.deckBasalt, ctx.mats.gold, {
    moveAxis: 'z',
    moveAmp: 1.8,
    moveSpeed: 0.95 * diff.speedMult,
  });

  // Checkpoint 3
  ctx.addDeck('cp3_chn', 0, 2.4, -168, 20, 12, 1.6, ctx.mats.deckBasalt, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 2.4, -168, 17, ctx.mats.emerald, 2.4);

  // Extended Iron Bridge Gauntlet
  ctx.addDeck('chn_ext_1', 0, 2.6, -184, 14.5, 16, 1.4, ctx.mats.deckBasalt, ctx.mats.orange);
  ctx.addFireColumn({ x: -4.0, groundY: 2.6, z: -184, radius: 1.3, height: 6.2, period: 3.6, phase: 0 });
  ctx.addFireColumn({ x: 4.0, groundY: 2.6, z: -184, radius: 1.3, height: 6.2, period: 3.6, phase: 1.8 });
  ctx.addBonusCoin(0, 4.4, -184);
  ctx.addDeck('chn_ext_move', 0, 2.8, -201, 11.2, 8.6, 1.3, ctx.mats.deckBasalt, ctx.mats.gold, {
    moveAxis: 'x',
    moveAmp: 2.5,
    moveSpeed: 0.9 * diff.speedMult,
  });

  // Colossal Foundry Finish Gate
  ctx.addDeck('finish_deck', 0, 3.0, -224, 22, 18, 2.0, ctx.mats.finishDeck, ctx.mats.gold, { addRails: true });
  ctx.addArch(0, -222, 3.0, 18, 8.2, ctx.mats.gold, true);

  ctx.addBackdropIslands(0x2a1414, 0xf97316, [
    [-36, -3, -28, 1.45],
    [34, -2, -64, 1.6],
    [-38, -1, -108, 1.75],
    [36, -3, -148, 1.55],
    [-35, -2, -194, 1.6],
  ]);
  ctx.addClouds(
    [
      [-28, 11, -34, 1.45],
      [28, 13, -78, 1.55],
      [-26, 12, -132, 1.5],
      [26, 14, -188, 1.65],
    ],
    0x4b2a2a
  );

  return ctx.finalize();
}
