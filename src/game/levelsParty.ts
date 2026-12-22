import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type { MansionHidingZone, MansionWall, StageLevel } from './levelTypes.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

function makeStripedPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const stripes = 8;
    const h = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#15803d';
      ctx.fillRect(0, i * h, 512, h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, 476, 476);
    // Halfway line
    ctx.beginPath();
    ctx.moveTo(18, 256);
    ctx.lineTo(494, 256);
    ctx.stroke();
    // Center circle
    ctx.beginPath();
    ctx.arc(256, 256, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(256, 256, 6, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes
    ctx.strokeRect(126, 18, 260, 88);
    ctx.strokeRect(126, 406, 260, 88);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoccerBallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#0f172a';
    const spots = [
      [32, 32], [96, 32], [160, 32], [224, 32],
      [64, 68], [128, 68], [192, 68],
      [32, 102], [96, 102], [160, 102], [224, 102],
    ];
    for (const [x, y] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 56, 256, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addPalmTree(
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  x: number,
  y: number,
  z: number,
  scale = 1
): void {
  const tree = new THREE.Group();
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 }));
  const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.45, 5.2, 7)), trunkMat);
  trunk.position.y = 2.6;
  trunk.rotation.z = 0.08;
  tree.add(trunk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.14, 2.8)), leafMat);
    leaf.position.set(Math.sin(a) * 1.15 + 0.2, 5.1, Math.cos(a) * 1.15);
    leaf.rotation.y = a;
    leaf.rotation.x = 0.42;
    tree.add(leaf);
  }
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);
  group.add(tree);
}

// ============================================================================
// 1. TEAM WAR (حرب الفرق — السيطرة على المنطقة)
// ============================================================================
export function buildTeamWarArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('team_war');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
  const blueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.22, roughness: 0.4 }));
  const orangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.22, roughness: 0.4 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.25 }));

  // Main fortress floor
  ctx.addDeck('tw_main', 0, 0, 0, 56, 56, 2.2, mats.deckRoyal, mats.gold, { addRails: true });
  // Team spawn platforms
  ctx.addDeck('tw_blue_base', 0, 0.35, 20, 22, 10, 1.4, blueMat, mats.cyan);
  ctx.addDeck('tw_orange_base', 0, 0.35, -20, 22, 10, 1.4, orangeMat, mats.gold);
  ctx.addArch(0, 19, 0.35, 11, 7.2, blueMat);
  ctx.addArch(0, -19, 0.35, 11, 7.2, orangeMat);

  // Elevated side flanking balconies + ramps
  ctx.addDeck('tw_balc_w', -20, 3.2, 0, 10, 24, 1.2, stoneMat, mats.gold, { addRails: false });
  ctx.addDeck('tw_balc_e', 20, 3.2, 0, 10, 24, 1.2, stoneMat, mats.gold, { addRails: false });
  ctx.addRamp('tw_ramp_sw', -20, 16, 6, 8.5, 0, 3.2);
  ctx.addRamp('tw_ramp_nw', -20, -16, 6, 8.5, 0, 3.2);
  ctx.addRamp('tw_ramp_se', 20, 16, 6, 8.5, 0, 3.2);
  ctx.addRamp('tw_ramp_ne', 20, -16, 6, 8.5, 0, 3.2);

  // Bounce pads flanking center
  ctx.addDeck('tw_b_w', -12.5, 0.22, 8.5, 3.4, 3.4, 0.5, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 17.5 });
  ctx.addDeck('tw_b_e', 12.5, 0.22, -8.5, 3.4, 3.4, 0.5, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 17.5 });

  // Corner castle towers & flags
  const corners: [number, number, THREE.Material][] = [
    [-25, 25, blueMat], [25, 25, blueMat],
    [-25, -25, orangeMat], [25, -25, orangeMat],
  ];
  for (const [cx, cz, bannerMat] of corners) {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.1, 12, 8)), stoneMat);
    tower.position.set(cx, 5, cz);
    tower.castShadow = true;
    group.add(tower);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 4.2, 8)), bannerMat);
    roof.position.set(cx, 12.8, cz);
    group.add(roof);
  }

  // Cover walls near capture zone
  const partyWallBoxes: MansionWall[] = [];
  const covers: [number, number, number, number][] = [
    [-10, 0, 1.8, 7.5],
    [10, 0, 1.8, 7.5],
    [0, 10.5, 7.5, 1.6],
    [0, -10.5, 7.5, 1.6],
  ];
  for (const [wx, wz, w, d] of covers) {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 2.6, d)), stoneMat);
    wall.position.set(wx, 1.3, wz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.25, 0.28, d + 0.25)), goldMat);
    cap.position.set(wx, 2.7, wz);
    group.add(cap);
    partyWallBoxes.push({ x: wx, y: 1.3, z: wz, width: w, height: 2.6, depth: d });
  }

  // Central Capture Zone Ring + Dynamic Energy Pillar
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  const partyZoneRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(6.8, 7.9, 44)), ringMat);
  partyZoneRing.rotation.x = -Math.PI / 2;
  partyZoneRing.position.set(0, 0.14, 0);
  group.add(partyZoneRing);

  const zoneDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(6.8, 40)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide }))
  );
  zoneDisc.rotation.x = -Math.PI / 2;
  zoneDisc.position.set(0, 0.1, 0);
  group.add(zoneDisc);

  const partyZonePillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.38,
    })
  );
  const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 14, 16, 1, true)), partyZonePillarMat);
  pillar.position.set(0, 7, 0);
  group.add(pillar);

  ctx.addClouds([[-38, 22, -40, 1.4], [42, 26, -32, 1.6], [-44, 24, 34, 1.5], [40, 22, 38, 1.3]]);
  ctx.addBalloons([[-34, 12, -32], [34, 14, -28], [32, 13, 30]]);
  ctx.addBackdropIslands(0x334155, 0x3b82f6, [[-52, -10, -40, 9], [54, -8, -42, 11], [0, -12, -62, 12]]);
  ctx.addBonusCoin(-20, 4.4, 0);
  ctx.addBonusCoin(20, 4.4, 0);
  ctx.animCallbacks.push((time) => {
    partyZoneRing.rotation.z = time * 0.45;
  });

  const level = ctx.finalize();
  level.partyZoneRing = partyZoneRing;
  level.partyZonePillarMat = partyZonePillarMat;
  level.partyWallBoxes = partyWallBoxes;
  return level;
}

// ============================================================================
// 2. FLOOR IS LAVA (الأرض حمم — تحدي بقاء مع ارتفاع الحمم)
// ============================================================================
export function buildFloorIsLavaArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('floor_is_lava');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.9 }));
  const warmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, emissive: 0x7c2d12, emissiveIntensity: 0.18, roughness: 0.72 }));
  const peakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25, roughness: 0.42 }));

  // Lower ring platforms (start safe area)
  ctx.addDeck('lava_low_c', 0, 1.2, 8, 18, 14, 2.8, rockMat, mats.orange);
  ctx.addDeck('lava_low_n', 0, 1.6, -10, 14, 10, 3.0, rockMat, mats.orange);
  ctx.addDeck('lava_low_w', -15, 2.6, 0, 11, 14, 3.6, warmMat, mats.gold);
  ctx.addDeck('lava_low_e', 15, 2.6, 0, 11, 14, 3.6, warmMat, mats.gold);

  // Connecting ramps
  ctx.addRamp('lava_r_1', -8.5, 4, 5.5, 8.5, 1.2, 2.6);
  ctx.addRamp('lava_r_2', 8.5, 4, 5.5, 8.5, 1.2, 2.6);

  // Mid-tier islands (y = 5.0 - 6.6)
  ctx.addDeck('lava_mid_nw', -12, 5.4, -13, 10, 10, 6.2, warmMat, mats.gold);
  ctx.addDeck('lava_mid_ne', 12, 5.4, -13, 10, 10, 6.2, warmMat, mats.gold);
  ctx.addDeck('lava_mid_s', 0, 6.2, 18, 14, 8, 7.0, warmMat, mats.gold);
  ctx.addDeck('lava_mid_c', 0, 6.8, -1, 9, 9, 7.6, mats.deckBasalt, mats.gold);

  // Bounce geysers to escape upward!
  ctx.addDeck('lava_jp_1', -15, 2.8, -4.5, 3.4, 3.4, 0.6, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 19.5 });
  ctx.addDeck('lava_jp_2', 15, 2.8, -4.5, 3.4, 3.4, 0.6, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 19.5 });
  ctx.addDeck('lava_jp_3', 0, 1.4, 12.5, 3.4, 3.4, 0.6, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 20.5 });
  ctx.addDeck('lava_jp_4', 0, 7.0, -3.5, 3.4, 3.4, 0.6, mats.bounce, mats.gold, { isBounce: true, bounceVelocity: 19.0 });

  // High summit peaks (y = 10.6 - 13.8)
  ctx.addDeck('lava_hi_nw', -11, 10.8, -13, 6.5, 6.5, 11.4, peakMat, mats.gold);
  ctx.addDeck('lava_hi_ne', 11, 10.8, -13, 6.5, 6.5, 11.4, peakMat, mats.gold);
  ctx.addDeck('lava_hi_top', 0, 13.4, -15, 9, 7.5, 14.0, peakMat, mats.cyan);
  ctx.addDeck('lava_hi_b1', -6.5, 11.8, -14.5, 4.2, 3.2, 0.8, mats.deckRoyal, mats.gold, { moveAxis: 'y', moveAmp: 1.5, moveSpeed: 1.4 });
  ctx.addDeck('lava_hi_b2', 6.5, 11.8, -14.5, 4.2, 3.2, 0.8, mats.deckRoyal, mats.gold, { moveAxis: 'y', moveAmp: 1.5, moveSpeed: 1.4, movePhase: Math.PI });

  // Volcanic rim spires
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = 34 + (i % 2) * 5;
    const h = 18 + (i % 3) * 8;
    const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8, h, 7)), rockMat);
    spire.position.set(Math.cos(a) * rad, h / 2 - 4, Math.sin(a) * rad);
    group.add(spire);
  }

  // Rising glowing Lava Ocean
  const lavaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xea580c,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.1,
    })
  );
  const partyLavaMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140, 16, 16)), lavaMat);
  partyLavaMesh.rotation.x = -Math.PI / 2;
  partyLavaMesh.position.set(0, -3.4, 0);
  group.add(partyLavaMesh);

  ctx.addBonusCoin(0, 8.2, -1);
  ctx.addBonusCoin(0, 14.8, -15);
  ctx.animCallbacks.push((time) => {
    lavaMat.emissiveIntensity = 1.2 + Math.sin(time * 3.5) * 0.28;
  });

  const level = ctx.finalize();
  level.partyLavaMesh = partyLavaMesh;
  return level;
}

// ============================================================================
// 3. MONSTER HIDE & SEEK (الغميضة مع الوحش — قرية الفوانيس)
// ============================================================================
export function buildMonsterHideSeekArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('monster_hide_seek');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const grassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 }));
  const plazaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 }));
  const hedgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }));
  const glowWinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.0 }));

  ctx.addDeck('hs_ground', 0, 0, 0, 56, 56, 2.0, grassMat, mats.purple, { addRails: true });
  // Cobblestone center plaza
  const plaza = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.5, 11.5, 0.12, 32)), plazaMat);
  plaza.position.set(0, 0.04, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Center stone fountain landmark
  const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 1.1, 14)), plazaMat);
  fBase.position.set(0, 0.55, 0);
  group.add(fBase);
  const fWater = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.2, 2.2, 0.2, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.15 }))
  );
  fWater.position.set(0, 1.05, 0);
  group.add(fWater);

  // 4 Colorful cartoon cottages with wall collision
  const partyWallBoxes: MansionWall[] = [];
  const houses: [number, number, number][] = [
    [-16, -15, 0x7c3aed],
    [16, -15, 0xec4899],
    [-16, 15, 0x2563eb],
    [16, 15, 0xea580c],
  ];
  for (const [hx, hz, roofHex] of houses) {
    const hGroup = new THREE.Group();
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.2, 4.8, 6.2)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }))
    );
    body.position.y = 2.4;
    body.castShadow = true;
    hGroup.add(body);
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(5.6, 3.4, 4)),
      trackMat(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.55 }))
    );
    roof.position.y = 6.5;
    roof.rotation.y = Math.PI / 4;
    hGroup.add(roof);
    const win1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.2, 0.15)), glowWinMat);
    win1.position.set(-1.5, 2.8, 3.12);
    const win2 = win1.clone();
    win2.position.x = 1.5;
    hGroup.add(win1, win2);
    hGroup.position.set(hx, 0, hz);
    group.add(hGroup);
    partyWallBoxes.push({ x: hx, y: 2.4, z: hz, width: 7.2, height: 4.8, depth: 6.2 });
  }

  // Hedge walls & barrels for hiding
  const hedges: [number, number, number, number][] = [
    [-12, 0, 2.0, 8.5],
    [12, 0, 2.0, 8.5],
    [0, -14, 9.0, 2.0],
    [0, 14, 9.0, 2.0],
  ];
  for (const [hx, hz, w, d] of hedges) {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 2.6, d)), hedgeMat);
    mesh.position.set(hx, 1.3, hz);
    mesh.castShadow = true;
    group.add(mesh);
    partyWallBoxes.push({ x: hx, y: 1.3, z: hz, width: w, height: 2.6, depth: d });
  }

  // 8 Glowing Hiding Spots behind cottages and hedges
  const partyHideSpots: MansionHidingZone[] = [
    { x: -21, y: 0, z: -15, radius: 2.4, labelAr: 'خلف الكوخ البنفسجي' },
    { x: 21, y: 0, z: -15, radius: 2.4, labelAr: 'خلف الكوخ الوردي' },
    { x: -21, y: 0, z: 15, radius: 2.4, labelAr: 'خلف الكوخ الأزرق' },
    { x: 21, y: 0, z: 15, radius: 2.4, labelAr: 'خلف الكوخ البرتقالي' },
    { x: -15, y: 0, z: 0, radius: 2.3, labelAr: 'بين الشجيرات الغربية' },
    { x: 15, y: 0, z: 0, radius: 2.3, labelAr: 'بين الشجيرات الشرقية' },
    { x: 0, y: 0, z: -18, radius: 2.3, labelAr: 'خلف السياج الشمالي' },
    { x: 0, y: 0, z: 18, radius: 2.3, labelAr: 'خلف السياج الجنوبي' },
  ];
  const hideRingMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  for (const spot of partyHideSpots) {
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.6, 2.2, 24)), hideRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(spot.x, 0.1, spot.z);
    group.add(ring);
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.72, 1.35, 10)), woodMat);
    barrel.position.set(spot.x + 1.4, 0.68, spot.z - 0.8);
    group.add(barrel);
  }

  // Lantern posts lighting the plaza
  const lanternCoords: [number, number][] = [[-8, -8], [8, -8], [-8, 8], [8, 8]];
  for (const [lx, lz] of lanternCoords) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 4.4, 6)), woodMat);
    post.position.set(lx, 2.2, lz);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 10, 10)), glowWinMat);
    orb.position.set(lx, 4.6, lz);
    group.add(post, orb);
  }

  const level = ctx.finalize();
  level.partyHideSpots = partyHideSpots;
  level.partyWallBoxes = partyWallBoxes;
  return level;
}

// ============================================================================
// 4. HOT BOMB (القنبلة الموقوتة — ساحة النيون)
// ============================================================================
export function buildHotBombArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('hot_bomb');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const neonFloor = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.32 }));
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 0.65, roughness: 0.28 }));
  const cyanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.65, roughness: 0.28 }));
  const yellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.6, roughness: 0.28 }));

  ctx.addDeck('hb_main', 0, 0, 0, 48, 48, 2.0, neonFloor, pinkMat, { addRails: true });

  // Outer glowing neon ring
  const outerRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(19, 20.5, 48)), trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })));
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.08;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(7.2, 8.2, 36)), trackMat(new THREE.MeshBasicMaterial({ color: 0xec4899, side: THREE.DoubleSide })));
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.08;
  group.add(innerRing);

  // Corner escape jump pads
  const pads: [number, number][] = [[-16, -16], [16, -16], [-16, 16], [16, 16]];
  pads.forEach(([px, pz], i) => {
    ctx.addDeck(`hb_pad_${i}`, px, 0.25, pz, 3.8, 3.8, 0.6, mats.bounce, yellowMat, { isBounce: true, bounceVelocity: 17.8 });
  });

  // Elevated center ring platform
  ctx.addDeck('hb_center_hi', 0, 2.2, 0, 10, 10, 1.8, yellowMat, pinkMat);
  ctx.addRamp('hb_ramp_s', 0, 8.5, 4.5, 7.2, 0, 2.2);
  ctx.addRamp('hb_ramp_n', 0, -8.5, 4.5, 7.2, 0, 2.2);

  // Neon bumper pillars
  const pillars: [number, number, THREE.Material][] = [
    [-11, 0, pinkMat], [11, 0, cyanMat], [-11, -11, cyanMat], [11, 11, pinkMat],
  ];
  const partyWallBoxes: MansionWall[] = [];
  for (const [bx, bz, mat] of pillars) {
    const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.9, 3.4, 14)), mat);
    p.position.set(bx, 1.7, bz);
    group.add(p);
    partyWallBoxes.push({ x: bx, y: 1.7, z: bz, width: 3.4, height: 3.4, depth: 3.4 });
  }

  // Floating decorative neon halo rings
  const halo1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(24, 0.45, 10, 48)), pinkMat);
  halo1.rotation.x = Math.PI / 2;
  halo1.position.y = 14;
  group.add(halo1);
  ctx.animCallbacks.push((time) => {
    halo1.rotation.z = time * 0.35;
    innerRing.rotation.z = -time * 0.8;
  });

  ctx.addBalloons([[-26, 14, -22], [26, 14, -22], [-26, 14, 22], [26, 14, 22]]);
  const level = ctx.finalize();
  level.partyWallBoxes = partyWallBoxes;
  return level;
}

// ============================================================================
// 5. TREASURE HUNT (البحث عن الكنز — جزيرة القراصنة)
// ============================================================================
export function buildTreasureHuntArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('treasure_hunt');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.9 }));
  const cliffMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 }));
  const oceanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.2 }));

  // Main tropical island sandy plateau
  ctx.addDeck('th_island', 0, 0, 0, 50, 50, 2.8, sandMat, woodMat, { addRails: true });

  // Elevated pirate cliff overlooks for Ruby & Crown chests
  ctx.addDeck('th_cliff_n', 0, 1.5, -16, 12, 8, 1.6, cliffMat, mats.gold);
  ctx.addRamp('th_r_n', 0, -10.5, 5.5, 5.0, 0, 1.5);
  ctx.addDeck('th_cliff_s', 0, 1.5, 16, 12, 8, 1.6, cliffMat, mats.gold);
  ctx.addRamp('th_r_s', 0, 10.5, 5.5, 5.0, 0, 1.5);
  ctx.addDeck('th_cliff_nw', -16, 1.8, -14, 9, 9, 1.8, woodMat, mats.gold);
  ctx.addDeck('th_cliff_se', 16, 1.8, 14, 9, 9, 1.8, woodMat, mats.gold);

  // Wooden dock & shipwreck silhouette landmark
  const shipHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8, 3.8, 18)), woodMat);
  shipHull.position.set(-34, 0.2, -4);
  shipHull.rotation.z = 0.16;
  group.add(shipHull);
  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.55, 15, 8)), woodMat);
  mast.position.set(-34, 7.5, -4);
  group.add(mast);
  const sail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.25, 7.2, 6.4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }))
  );
  sail.position.set(-33, 9.2, -4);
  group.add(sail);

  // Ocean surrounding island
  const ocean = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 240)), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2.2;
  group.add(ocean);

  // Palm trees framing the beach
  const palms: [number, number, number][] = [
    [-21, -20, 1.1], [21, -20, 1.0], [-21, 20, 0.95], [21, 20, 1.15],
    [-22, 0, 1.0], [22, 2, 1.05],
  ];
  for (const [px, pz, sc] of palms) addPalmTree(group, trackGeo, trackMat, px, 0, pz, sc);

  // Central golden compass rose landmark
  const compass = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.6, 3.6, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }))
  );
  compass.rotation.x = -Math.PI / 2;
  compass.position.y = 0.08;
  group.add(compass);

  const partyChestGroup = new THREE.Group();
  group.add(partyChestGroup);

  ctx.addClouds([[-35, 22, -38, 1.5], [38, 25, -34, 1.4], [0, 24, 42, 1.6]]);
  ctx.animCallbacks.push((time) => {
    ocean.position.y = -2.2 + Math.sin(time * 1.4) * 0.18;
  });

  const level = ctx.finalize();
  level.partyChestGroup = partyChestGroup;
  return level;
}

// ============================================================================
// 6. GIANT SOCCER (كرة القدم العملاقة — ملعب الاستاذ)
// ============================================================================
export function buildGiantSoccerArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('giant_soccer');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const pitchTex = makeStripedPitchTexture();
  const pitchMat = trackMat(new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.78 }));
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
  const blueGoalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.55 }));
  const orangeGoalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.55 }));
  const netMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.48 }));

  ctx.addDeck('gs_pitch', 0, 0, 0, 44, 60, 2.2, pitchMat, mats.gold, { addRails: true });

  // Goals: -Z is Orange Goal (Blue scores there!), +Z is Blue Goal (Orange scores there!)
  const addGoal = (z: number, colorMat: THREE.Material) => {
    const g = new THREE.Group();
    const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 6.2, 10)), whiteMat);
    postL.position.set(-6.4, 3.1, 0);
    const postR = postL.clone();
    postR.position.x = 6.4;
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 13.4, 10)), colorMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 6.1, 0);
    const netDepth = z < 0 ? -3.4 : 3.4;
    const netBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.6, 5.8, 3.4)), netMat);
    netBox.position.set(0, 2.9, netDepth / 2);
    g.add(postL, postR, bar, netBox);
    g.position.set(0, 0, z);
    group.add(g);
  };
  addGoal(-28.6, orangeGoalMat);
  addGoal(28.6, blueGoalMat);

  // Tiered spectator stands along East and West sidelines
  const standColors = [0x1e3a8a, 0x7c3aed, 0xbe123c, 0x0f766e];
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 3; tier++) {
      const stand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 1.8, 56)),
        trackMat(new THREE.MeshStandardMaterial({ color: standColors[(tier + (side > 0 ? 1 : 0)) % standColors.length], roughness: 0.7 }))
      );
      stand.position.set(side * (24.5 + tier * 3.1), 1.4 + tier * 2.1, 0);
      group.add(stand);
    }
  }

  // 4 Floodlight towers
  const towers: [number, number][] = [[-28, -32], [28, -32], [-28, 32], [28, 32]];
  const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
  for (const [tx, tz] of towers) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.7, 22, 8)), mats.steel);
    pole.position.set(tx, 10, tz);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 2.0, 0.8)), lampMat);
    panel.position.set(tx, 21.5, tz);
    panel.lookAt(0, 0, 0);
    group.add(pole, panel);
  }

  // Giant Soccer Ball visual group
  const partySoccerBall = new THREE.Group();
  const ballTex = makeSoccerBallTexture();
  const ballMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.9, 24, 20)),
    trackMat(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.25, metalness: 0.08 }))
  );
  ballMesh.castShadow = true;
  partySoccerBall.add(ballMesh);
  partySoccerBall.position.set(0, 2.0, 0);
  group.add(partySoccerBall);

  const level = ctx.finalize();
  level.partySoccerBall = partySoccerBall;
  return level;
}
