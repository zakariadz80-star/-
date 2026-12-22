import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type { StageLevel } from './levelTypes.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

function makeStoneCourtyardTex(aniso = 8): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#47433c';
    ctx.fillRect(0, 0, size, size);

    const tile = 64;
    for (let y = 0; y < size; y += tile) {
      const offset = ((y / tile) % 2) * (tile / 2);
      for (let x = -tile; x < size + tile; x += tile) {
        const tone = ((x * 13 + y * 7) % 22) - 11;
        ctx.fillStyle = `rgb(${102 + tone}, ${96 + tone}, ${86 + tone})`;
        ctx.fillRect(x + offset + 3, y + 3, tile - 6, tile - 6);
        ctx.fillStyle = 'rgba(255,248,220,0.06)';
        ctx.fillRect(x + offset + 3, y + 3, tile - 6, 4);
      }
    }

    // Subtle battle dust & scorch grain
    for (let i = 0; i < 1600; i++) {
      const gx = (i * 223) % size;
      const gy = (i * 389) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.09)' : 'rgba(255,230,190,0.04)';
      ctx.fillRect(gx, gy, 5, 5);
    }

    // Courtyard center markings
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(512, 512, 180, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.25)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(512, 512, 340, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function makeWallMasonryTex(aniso = 8): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3f3a34';
    ctx.fillRect(0, 0, size, size);
    const bh = 32;
    const bw = 64;
    for (let row = 0; row < size / bh; row++) {
      const off = (row % 2) * (bw / 2);
      for (let col = -1; col <= size / bw; col++) {
        const shade = ((row * 17 + col * 11) % 24) - 12;
        ctx.fillStyle = `rgb(${112 + shade}, ${102 + shade}, ${88 + shade})`;
        ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function makeNeonGridTex(baseHex: string, lineHex: string, aniso = 8): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 4;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

export const CANNON_TURRET_POSITIONS: Array<{ x: number; y: number; z: number }> = [
  { x: -56, y: 14, z: -56 },
  { x: 56, y: 14, z: -56 },
  { x: -56, y: 14, z: 56 },
  { x: 56, y: 14, z: 56 },
  { x: 0, y: 11, z: -60 },
  { x: 0, y: 11, z: 60 },
  { x: -60, y: 11, z: 0 },
  { x: 60, y: 11, z: 0 },
];

/**
 * MASSIVE 140m × 140m Multi-Zone 3D Cannon Siege Arena (ساحة المدافع الضخمة)
 * Features:
 * - 4 Corner Bastion Towers + 4 Mid-Wall Artillery Towers (8 rotating 3D cannons!)
 * - Sandbag & Stone Cover Bunkers
 * - Elevated Flanking Catwalks & Side Bridges
 * - Distant Aqueduct Arches, Spires, Banners & Flaming Braziers
 * - Live Dynamic Hooks: rotating barrels, glowing Safe Zone Beacon, collectible golden crates,
 *   destructible red target crates, warning rings, parabolic cannonballs & explosion bursts!
 */
export function buildCannonArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('cannon_arena');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const floorTex = makeStoneCourtyardTex(8);
  const wallTex = makeWallMasonryTex(8);

  const floorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const stoneMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.85,
      metalness: 0.06,
    })
  );
  const darkStoneMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b352f,
      roughness: 0.88,
      metalness: 0.1,
    })
  );
  const bronzeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.34,
      metalness: 0.82,
    })
  );
  const ironMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.42,
      metalness: 0.85,
    })
  );
  const bunkerMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2b280,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const bannerRedMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, side: THREE.DoubleSide })
  );
  const bannerGoldMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55, side: THREE.DoubleSide })
  );
  const fireMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );

  // 1. MASSIVE 140 × 140 Main Battlefield Ground
  ctx.addDeck('cannon_main_ground', 0, 0, 0, 140, 140, 2.0, floorMat, darkStoneMat);

  // Outer Abyss / Canyon Rim below courtyard
  const rimGeo = ctx.trackGeo(new THREE.RingGeometry(98, 220, 48));
  const rimMesh = new THREE.Mesh(
    rimGeo,
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x2a1810, side: THREE.DoubleSide }))
  );
  rimMesh.rotation.x = -Math.PI / 2;
  rimMesh.position.y = -18;
  ctx.group.add(rimMesh);

  // 2. Fortress Perimeter Curtain Walls & Battlements
  const wallGeoH = ctx.trackGeo(new THREE.BoxGeometry(144, 7.5, 4.5));
  const wallGeoV = ctx.trackGeo(new THREE.BoxGeometry(4.5, 7.5, 144));
  const wallPlacements: Array<[number, number, THREE.BufferGeometry]> = [
    [0, -70, wallGeoH],
    [0, 70, wallGeoH],
    [-70, 0, wallGeoV],
    [70, 0, wallGeoV],
  ];
  for (const [wx, wz, wg] of wallPlacements) {
    const wall = new THREE.Mesh(wg, stoneMat);
    wall.position.set(wx, 3.75, wz);
    wall.receiveShadow = true;
    wall.castShadow = true;
    ctx.group.add(wall);
  }

  // Crenellations / Merlons along the tops of the perimeter walls
  const merlonGeo = ctx.trackGeo(new THREE.BoxGeometry(3.2, 2.2, 5.2));
  for (let i = -60; i <= 60; i += 10) {
    for (const wz of [-70, 70]) {
      const m = new THREE.Mesh(merlonGeo, darkStoneMat);
      m.position.set(i, 8.6, wz);
      ctx.group.add(m);
    }
    for (const wx of [-70, 70]) {
      const m = new THREE.Mesh(merlonGeo, darkStoneMat);
      m.rotation.y = Math.PI / 2;
      m.position.set(wx, 8.6, i);
      ctx.group.add(m);
    }
  }

  // 3. Elevated Flanking Side Catwalks (East/West walkways with access ramps!)
  ctx.addDeck('catwalk_w', -42, 2.2, 0, 7, 56, 0.9, stoneMat, darkStoneMat);
  ctx.addDeck('catwalk_e', 42, 2.2, 0, 7, 56, 0.9, stoneMat, darkStoneMat);
  ctx.addRamp('ramp_w_n', -42, -32, 6, 8, 2.2, 0);
  ctx.addRamp('ramp_w_s', -42, 32, 6, 8, 0, 2.2);
  ctx.addRamp('ramp_e_n', 42, -32, 6, 8, 2.2, 0);
  ctx.addRamp('ramp_e_s', 42, 32, 6, 8, 0, 2.2);

  // 4. Central Fortress Citadel Platform (multi-zone landmark!)
  ctx.addDeck('citadel_center', 0, 1.6, 0, 18, 18, 1.8, darkStoneMat, bronzeMat);
  ctx.addRamp('citadel_ramp_s', 0, 12, 7, 6, 0, 1.6);
  ctx.addRamp('citadel_ramp_n', 0, -12, 7, 6, 1.6, 0);
  // Walkable stepped stone approaches on East & West flanks
  ctx.addDeck('citadel_step_e1', 10.6, 1.05, 0, 3.2, 7, 1.2, stoneMat, darkStoneMat);
  ctx.addDeck('citadel_step_e2', 13.6, 0.52, 0, 3.2, 7, 0.8, stoneMat, darkStoneMat);
  ctx.addDeck('citadel_step_w1', -10.6, 1.05, 0, 3.2, 7, 1.2, stoneMat, darkStoneMat);
  ctx.addDeck('citadel_step_w2', -13.6, 0.52, 0, 3.2, 7, 0.8, stoneMat, darkStoneMat);

  // 5. Sandbag & Stone Cover Bunkers (visual cover + tactical lanes)
  const bunkerPositions: Array<[number, number, number]> = [
    [-22, -22, Math.PI / 4],
    [22, -22, -Math.PI / 4],
    [-22, 22, -Math.PI / 4],
    [22, 22, Math.PI / 4],
    [0, -34, 0],
    [0, 34, 0],
    [-32, 0, Math.PI / 2],
    [32, 0, Math.PI / 2],
  ];
  const sandWallGeo = ctx.trackGeo(new THREE.BoxGeometry(10, 2.5, 2.2));
  const capGeo = ctx.trackGeo(new THREE.BoxGeometry(10.6, 0.45, 2.6));
  const torchGeo = ctx.trackGeo(new THREE.OctahedronGeometry(0.65, 0));
  for (const [bx, bz, rot] of bunkerPositions) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    const sw = new THREE.Mesh(sandWallGeo, bunkerMat);
    sw.position.y = 1.25;
    sw.castShadow = true;
    sw.receiveShadow = true;
    bg.add(sw);
    const cap = new THREE.Mesh(capGeo, darkStoneMat);
    cap.position.y = 2.6;
    bg.add(cap);
    // Flanking brazier glow
    const f = new THREE.Mesh(torchGeo, fireMat);
    f.position.set(5.2, 2.8, 0);
    bg.add(f);
    ctx.group.add(bg);
  }

  // 6. 4 Giant Corner Bastion Towers + 4 Mid-Wall Artillery Towers + 8 3D Rotating Cannons
  const cannonBarrels: THREE.Group[] = [];
  const towerGeo = ctx.trackGeo(new THREE.BoxGeometry(18, 16, 18));
  const midTowerGeo = ctx.trackGeo(new THREE.BoxGeometry(13, 12, 13));
  const barrelGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.15, 1.85, 8.8, 14));
  const muzzleGeo = ctx.trackGeo(new THREE.TorusGeometry(1.22, 0.25, 8, 16));
  const wheelGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.4, 1.4, 0.5, 12));
  const bannerGeo = ctx.trackGeo(new THREE.PlaneGeometry(3.4, 9.5));

  CANNON_TURRET_POSITIONS.forEach((tp, idx) => {
    const isCorner = idx < 4;
    const tower = new THREE.Mesh(isCorner ? towerGeo : midTowerGeo, stoneMat);
    tower.position.set(tp.x, (isCorner ? 16 : 12) / 2, tp.z);
    tower.castShadow = true;
    tower.receiveShadow = true;
    ctx.group.add(tower);

    // Waving banner hanging down the tower front
    const banner = new THREE.Mesh(bannerGeo, idx % 2 === 0 ? bannerRedMat : bannerGoldMat);
    banner.position.set(tp.x * 0.87, isCorner ? 10.5 : 8.2, tp.z * 0.87);
    banner.lookAt(0, banner.position.y, 0);
    ctx.group.add(banner);

    // Cannon Turret Assembly
    const turret = new THREE.Group();
    turret.position.set(tp.x, tp.y + 1.8, tp.z);
    turret.lookAt(0, 1.2, 0);

    const barrelGroup = new THREE.Group();
    const barrel = new THREE.Mesh(barrelGeo, bronzeMat);
    barrel.rotation.x = Math.PI / 2 - 0.34;
    barrel.position.set(0, 1.6, 2.8);
    barrel.castShadow = true;
    barrelGroup.add(barrel);

    const muzzle = new THREE.Mesh(muzzleGeo, ironMat);
    muzzle.position.set(0, 3.0, 6.8);
    muzzle.rotation.x = -0.34;
    barrelGroup.add(muzzle);

    // Carriage wheels
    for (const sx of [-2.1, 2.1]) {
      const wheel = new THREE.Mesh(wheelGeo, ironMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.4, 0.4);
      barrelGroup.add(wheel);
    }
    turret.add(barrelGroup);
    cannonBarrels.push(turret);
    ctx.group.add(turret);
  });

  // 7. Distant Rich World Scenery (Aqueducts, Spires, Flags, Citadel Arches)
  const spireGeo = ctx.trackGeo(new THREE.ConeGeometry(8, 34, 6));
  const spireBaseGeo = ctx.trackGeo(new THREE.CylinderGeometry(8.5, 11, 44, 8));
  const spireCoords: Array<[number, number]> = [
    [-115, -108],
    [115, -108],
    [-122, 84],
    [122, 84],
    [0, -132],
    [-82, -125],
    [82, -125],
  ];
  for (const [sx, sz] of spireCoords) {
    const sb = new THREE.Mesh(spireBaseGeo, darkStoneMat);
    sb.position.set(sx, 8, sz);
    ctx.group.add(sb);
    const roof = new THREE.Mesh(spireGeo, idxMod(sx) ? bannerRedMat : bronzeMat);
    roof.position.set(sx, 45, sz);
    ctx.group.add(roof);
  }

  // Aqueduct Bridge Pillars circling far horizon
  const pillarGeo = ctx.trackGeo(new THREE.BoxGeometry(5, 34, 5));
  const spanGeo = ctx.trackGeo(new THREE.BoxGeometry(22, 4.5, 6));
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    const r = 104;
    const px = Math.cos(ang) * r;
    const pz = Math.sin(ang) * r;
    const p = new THREE.Mesh(pillarGeo, stoneMat);
    p.position.set(px, 6, pz);
    ctx.group.add(p);
    const s = new THREE.Mesh(spanGeo, darkStoneMat);
    s.position.set(px, 22, pz);
    s.rotation.y = -ang + Math.PI / 2;
    ctx.group.add(s);
  }

  // 8. Live Server-Synced Safe Beacon Ring (updated in SquidClientVisuals)
  const safeRingGeo = ctx.trackGeo(new THREE.RingGeometry(0.86, 1.0, 48));
  const safeRingMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const safeRing = new THREE.Mesh(safeRingGeo, safeRingMat);
  safeRing.rotation.x = -Math.PI / 2;
  safeRing.position.set(0, 0.25, 0);
  safeRing.scale.set(12, 12, 1);
  ctx.group.add(safeRing);

  const level = ctx.finalize();
  const baseUpdate = level.update;
  const baseDispose = level.dispose;
  level.update = (time: number, dt: number) => {
    baseUpdate(time, dt);
    cannonBarrels.forEach((turret, idx) => {
      turret.rotation.y += Math.sin(time * 0.45 + idx * 1.1) * 0.0022;
    });
  };
  level.dispose = () => {
    baseDispose();
    floorTex.dispose();
    wallTex.dispose();
  };

  // Expose live hooks for SquidClientVisuals to render cannon shells, warnings & targets
  level.squidFinalZoneRing = safeRing;
  level.partyZoneRing = safeRing;
  level.squidRopeGroup = undefined;

  return level;
}

function idxMod(n: number): boolean {
  return Math.abs(Math.round(n)) % 2 === 0;
}

/** Shared vibrant arena builder for the 4 new challenges (Memory, Buttons, Aim, Coop) */
function buildChallengeStageBase(
  scene: THREE.Scene,
  textures: GameTextureSet,
  stageId: 'squid_memory' | 'squid_buttons' | 'squid_aim' | 'squid_coop',
  difficulty: DifficultyId,
  floorBaseHex: string,
  floorLineHex: string,
  pillarColor: number,
  accentColor: number
): StageLevel {
  const def = getStageDef(stageId);
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const floorTex = makeNeonGridTex(floorBaseHex, floorLineHex, 8);
  const floorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.32 })
  );
  const pillarMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.4, metalness: 0.65 })
  );
  const accentMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );

  ctx.addDeck(`${stageId}_floor`, 0, 0, 0, 44, 44, 1.6, floorMat, pillarMat);

  // Dramatic amphitheater rim arches & luminous spotlights
  const colGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.1, 1.4, 18, 12));
  const orbGeo = ctx.trackGeo(new THREE.SphereGeometry(1.3, 14, 12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 24;
    const z = Math.sin(a) * 24;
    const col = new THREE.Mesh(colGeo, pillarMat);
    col.position.set(x, 8, z);
    ctx.group.add(col);
    const orb = new THREE.Mesh(orbGeo, accentMat);
    orb.position.set(x, 18, z);
    ctx.group.add(orb);
  }

  const level = ctx.finalize();
  const baseDispose = level.dispose;
  level.dispose = () => {
    baseDispose();
    floorTex.dispose();
  };
  return level;
}

export function buildSquidMemoryArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const level = buildChallengeStageBase(
    scene,
    textures,
    'squid_memory',
    difficulty,
    '#140b2d',
    'rgba(192,132,252,0.45)',
    0x3b0764,
    0x22d3ee
  );
  // 4 huge luminous color pads in the 3D arena background
  const colors = [0xef4444, 0x10b981, 0x3b82f6, 0xfacc15];
  const positions: Array<[number, number]> = [
    [-7, -7],
    [7, -7],
    [-7, 7],
    [7, 7],
  ];
  const padGeo = new THREE.BoxGeometry(10, 0.35, 10);
  colors.forEach((hex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.6,
      roughness: 0.25,
    });
    const m = new THREE.Mesh(padGeo, mat);
    m.position.set(positions[idx][0], 0.18, positions[idx][1]);
    level.group.add(m);
  });
  return level;
}

export function buildSquidButtonsArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  return buildChallengeStageBase(
    scene,
    textures,
    'squid_buttons',
    difficulty,
    '#071b24',
    'rgba(94,234,212,0.42)',
    0x115e59,
    0xec4899
  );
}

export function buildSquidAimArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const level = buildChallengeStageBase(
    scene,
    textures,
    'squid_aim',
    difficulty,
    '#141028',
    'rgba(248,113,113,0.38)',
    0x312e81,
    0xfacc15
  );
  // Floating decorative bullseye discs in the distance
  const ringGeo = new THREE.CylinderGeometry(3.2, 3.2, 0.4, 24);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
  });
  for (let i = -2; i <= 2; i++) {
    const disc = new THREE.Mesh(ringGeo, ringMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(i * 7, 5 + (Math.abs(i) % 2) * 2.8, -19);
    level.group.add(disc);
  }
  return level;
}

export function buildSquidCoopArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const level = buildChallengeStageBase(
    scene,
    textures,
    'squid_coop',
    difficulty,
    '#08221b',
    'rgba(52,211,153,0.4)',
    0x065f46,
    0xf472b6
  );
  // Giant central glowing crystal beacon
  const crystalGeo = new THREE.OctahedronGeometry(3.6, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.2,
    roughness: 0.12,
    metalness: 0.5,
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.set(0, 6.2, 0);
  level.group.add(crystal);
  return level;
}
