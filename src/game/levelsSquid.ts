import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type { MansionWall, StageLevel } from './levelTypes.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMat = <T extends THREE.Material>(m: T) => T;

// ===== High-Res Original Procedural Textures (anisotropic, crisp, zero external files) =====
function makeFinalCourtTexture(aniso = 8): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c162b';
    ctx.fillRect(0, 0, size, size);

    // Subtle brushed stone grain
    for (let i = 0; i < 1600; i++) {
      const gx = (i * 197) % size;
      const gy = (i * 313) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(gx, gy, 4, 4);
    }

    // Fine arena grid lines
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 2;
    for (let i = 64; i < size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Crisp outer court border
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 18;
    ctx.strokeRect(48, 48, 928, 928);

    // Outer teal glow ring
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(512, 512, 360, 0, Math.PI * 2);
    ctx.stroke();

    // Inner pink triangle
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(512, 172);
    ctx.lineTo(808, 688);
    ctx.lineTo(216, 688);
    ctx.closePath();
    ctx.stroke();

    // Center golden square
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 16;
    ctx.strokeRect(392, 412, 240, 240);

    // Center circle
    ctx.fillStyle = 'rgba(236,72,153,0.22)';
    ctx.beginPath();
    ctx.arc(512, 532, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function makeTiledDormFloorTexture(aniso = 8): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);
    const cell = size / 8;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#1c283d' : '#263852';
        ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x * cell + 6, y * cell + 6, cell - 12, cell - 12);
      }
    }
    ctx.strokeStyle = 'rgba(20,184,166,0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = aniso;
  return tex;
}

function makeSandTrackTexture(aniso = 8): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d9a46d';
    ctx.fillRect(0, 0, size, size);
    // Warm sunlit sand ripples for clear depth & motion feel
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(255,244,214,0.16)' : 'rgba(133,77,14,0.08)';
      ctx.fillRect(0, y, size, 12);
    }
    for (let i = 0; i < 1200; i++) {
      const x = (i * 113) % size;
      const y = (i * 227) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,214,0.28)' : 'rgba(120,53,15,0.2)';
      ctx.fillRect(x, y, 3, 3);
    }
    // Crisp lane edge & dashed center runner mark
    ctx.fillStyle = 'rgba(255,255,255,0.36)';
    ctx.fillRect(14, 0, 8, size);
    ctx.fillRect(size - 22, 0, 8, size);
    for (let y = 16; y < size; y += 64) {
      ctx.fillRect(size / 2 - 4, y, 8, 34);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = aniso;
  return tex;
}

// ===== Reusable Composite 3D Characters & Props (3-12 parts each!) =====
function buildMaskedGuard(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  maskType: 'circle' | 'triangle' | 'square'
): THREE.Group {
  const g = new THREE.Group();
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d74, roughness: 0.58 }));
  const blackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.25 }));
  const whiteGlow = trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  const beltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 }));

  // Boots + legs
  for (const sx of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 1.05, 8)), pinkMat);
    leg.position.set(sx, 0.55, 0);
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.2, 0.42)), blackMat);
    boot.position.set(sx, 0.1, 0.06);
    g.add(leg, boot);
  }
  // Jumpsuit torso + belt
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.36, 1.15, 10)), pinkMat);
  torso.position.y = 1.62;
  torso.castShadow = true;
  const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 10)), beltMat);
  belt.position.y = 1.25;
  // Arms
  for (const sx of [-0.56, 0.56]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.11, 0.92, 8)), pinkMat);
    arm.position.set(sx, 1.6, 0);
    arm.rotation.z = sx < 0 ? 0.14 : -0.14;
    const glove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 8)), blackMat);
    glove.position.set(sx * 1.08, 1.12, 0);
    g.add(arm, glove);
  }
  // Hood + black visor mask
  const hood = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 12, 12)), pinkMat);
  hood.position.set(0, 2.52, -0.04);
  const mask = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.3, 0.14, 14)), blackMat);
  mask.rotation.x = Math.PI / 2;
  mask.position.set(0, 2.5, 0.3);

  // Geometric emblem on mask (original crisp styling)
  let emblem: THREE.Mesh;
  if (maskType === 'circle') {
    emblem = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.12, 0.18, 20)), whiteGlow);
  } else if (maskType === 'triangle') {
    emblem = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.13, 0.19, 3)), whiteGlow);
    emblem.rotation.z = Math.PI / 6;
  } else {
    emblem = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.14, 0.2, 4)), whiteGlow);
    emblem.rotation.z = Math.PI / 4;
  }
  emblem.position.set(0, 2.5, 0.38);

  g.add(torso, belt, hood, mask, emblem);
  return g;
}

function buildSecurityCamera(trackGeo: TrackGeo, trackMat: TrackMat): THREE.Group {
  const cam = new THREE.Group();
  const metal = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 }));
  const lens = trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.9)), metal);
  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.34, 0.68)), metal);
  body.position.set(0, -0.1, 0.45);
  body.rotation.x = 0.35;
  const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), lens);
  eye.position.set(0, -0.22, 0.78);
  cam.add(arm, body, eye);
  return cam;
}

function buildGiantDoor(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  width: number,
  height: number,
  accentHex: number
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }));
  const doorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.5 }));
  const neonMat = trackMat(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.9 }));

  const left = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, height, 1.4)), frameMat);
  left.position.set(-width / 2, height / 2, 0);
  const right = left.clone();
  right.position.x = width / 2;
  const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 1.6, 1.1, 1.6)), frameMat);
  top.position.set(0, height + 0.5, 0);
  const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width - 0.8, height - 0.2, 0.65)), doorMat);
  panel.position.set(0, height / 2, -0.2);
  const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.8, 0.28, 0.28)), neonMat);
  strip.position.set(0, height + 0.02, 0.78);
  g.add(left, right, top, panel, strip);
  return g;
}

function buildBunkBedStack(trackGeo: TrackGeo, trackMat: TrackMat, tiers = 3): THREE.Group {
  const g = new THREE.Group();
  const steel = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 }));
  const matt = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }));
  const blanket = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.9 }));
  const pillow = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 }));
  const h = tiers * 2.15 + 0.4;

  for (const [px, pz] of [[-1.6, -0.8], [1.6, -0.8], [-1.6, 0.8], [1.6, 0.8]]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, h, 0.14)), steel);
    post.position.set(px, h / 2, pz);
    g.add(post);
  }
  for (let t = 0; t < tiers; t++) {
    const y = 0.55 + t * 2.15;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.2, 1.65)), matt);
    base.position.y = y;
    const cover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.16, 1.58)), blanket);
    cover.position.set(-0.42, y + 0.14, 0);
    const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.2, 0.95)), pillow);
    pil.position.set(1.12, y + 0.16, 0);
    g.add(base, cover, pil);
  }
  return g;
}

// ============================================================================
// 0. DORMITORY WAITING HALL (قاعة الانتظار الكبرى)
// ============================================================================
export function buildSquidDormArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_dorm');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const floorTex = makeTiledDormFloorTexture(textures.trackMain.anisotropy || 8);
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.22 }));
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  const pinkNeon = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 1.1 }));
  const tealNeon = trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0d9488, emissiveIntensity: 1.0 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.75, roughness: 0.22 }));
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      depthWrite: false,
    })
  );

  ctx.addDeck('sq_dorm_floor', 0, 0, 0, 48, 48, 2.2, floorMat, tealNeon, { addRails: true });

  // Towering walls with pink/teal light strips
  const partyWallBoxes: MansionWall[] = [];
  const wallBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(48, 19, 1.5)), wallMat);
  wallBack.position.set(0, 9.5, -24);
  group.add(wallBack);
  partyWallBoxes.push({ x: 0, y: 9.5, z: -24, width: 48, height: 19, depth: 1.5 });

  for (const side of [-1, 1]) {
    const wSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 19, 48)), wallMat);
    wSide.position.set(side * 24, 9.5, 0);
    group.add(wSide);
    partyWallBoxes.push({ x: side * 24, y: 9.5, z: 0, width: 1.5, height: 19, depth: 48 });

    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.35, 44)), side < 0 ? pinkNeon : tealNeon);
    strip.position.set(side * 23.1, 8.5, 0);
    group.add(strip);

    // Multi-tier bunk beds along both sides
    for (const z of [-14, -6, 2, 10]) {
      const stack = buildBunkBedStack(trackGeo, trackMat, 3);
      stack.position.set(side * 19.6, 0, z);
      stack.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(stack);
    }
  }

  // Giant numbered arena exit door at back (-Z)
  const door = buildGiantDoor(trackGeo, trackMat, 10.5, 9.2, 0xec4899);
  door.position.set(0, 0, -22.6);
  group.add(door);

  // Pink geometric-masked guards flanking the giant door
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'square');
  g1.position.set(-7.6, 0, -19.8);
  const g2 = buildMaskedGuard(trackGeo, trackMat, 'triangle');
  g2.position.set(7.6, 0, -19.8);
  const g3 = buildMaskedGuard(trackGeo, trackMat, 'circle');
  g3.position.set(-12.5, 0, -12.0);
  g3.rotation.y = 0.55;
  const g4 = buildMaskedGuard(trackGeo, trackMat, 'circle');
  g4.position.set(12.5, 0, -12.0);
  g4.rotation.y = -0.55;
  group.add(g1, g2, g3, g4);

  // Suspended transparent Golden Prize Sphere overhead
  const squidPiggyCoins = new THREE.Group();
  const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(4.4, 24, 18)), glassMat);
  const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(4.55, 0.24, 10, 32)), goldMat);
  ring.rotation.x = Math.PI / 2;
  const coinsCore = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.5, 0)), goldMat);
  const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 12, 8)), mats.steel);
  cable.position.y = 8;
  squidPiggyCoins.add(sphere, ring, coinsCore, cable);
  squidPiggyCoins.position.set(0, 12.2, -2);
  group.add(squidPiggyCoins);

  // Surveillance cameras mounted on upper walls
  const camL = buildSecurityCamera(trackGeo, trackMat);
  camL.position.set(-22.8, 12.5, -10);
  camL.rotation.y = Math.PI / 2 - 0.35;
  const camR = buildSecurityCamera(trackGeo, trackMat);
  camR.position.set(22.8, 12.5, -10);
  camR.rotation.y = -Math.PI / 2 + 0.35;
  group.add(camL, camR);

  ctx.animCallbacks.push((time) => {
    coinsCore.rotation.y = time * 0.7;
    coinsCore.rotation.x = Math.sin(time * 0.9) * 0.2;
    squidPiggyCoins.position.y = 12.2 + Math.sin(time * 1.1) * 0.35;
  });

  const level = ctx.finalize();
  level.partyWallBoxes = partyWallBoxes;
  level.squidPiggyCoins = squidPiggyCoins;
  return level;
}

// ============================================================================
// 1. ROUND 1 — RED LIGHT, GREEN LIGHT (الضوء الأحمر والأخضر — مسار متعرج طويل)
// ============================================================================
export function buildSquidRedGreenArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_red_green');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat } = ctx;

  const aniso = textures.trackMain.anisotropy || 8;
  const sandTex = makeSandTrackTexture(aniso);
  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.86, metalness: 0.04 })
  );
  const rampMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6be8a, map: sandTex, roughness: 0.82 })
  );
  const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.84 }));
  const wallTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.56, metalness: 0.14 }));
  const skyPanelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.9 }));
  const finishMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.55 })
  );
  const startMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 }));
  const laneMarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.65, transparent: true, opacity: 0.5 })
  );
  const dollWood = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.44 }));
  const dollDress = trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 }));
  const dollShirt = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.56 }));
  const dollShoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  const dollSockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 }));

  // Huge, completely FLAT rectangular sandy courtyard (z = +14 down to -116, finish at -102)
  // Zero parkour, zero ramps, zero curves, zero barriers/obstacles!
  ctx.addDeck('sq_rg_courtyard', 0, 0, -51, 50, 130, 2.5, sandMat, wallTrim, { addRails: false });

  // Outer pastel courtyard walls with scenic top band framing the sunlit arena
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 16, 134)), wallMat);
    wall.position.set(side * 25.8, 8, -51);
    wall.receiveShadow = true;
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.8, 134)), wallTrim);
    band.position.set(side * 25.8, 15.6, -51);
    const baseBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 1.2, 134)), wallTrim);
    baseBand.position.set(side * 25.8, 0.6, -51);
    // Subtle painted sky panels along the tall walls for authentic playground courtyard feel
    for (let pz = 0; pz >= -100; pz -= 20) {
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 9.5, 14)), skyPanelMat);
      panel.position.set(side * 24.62, 8.2, pz);
      group.add(panel);
    }
    group.add(wall, band, baseBand);
  }
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 18, 2.2)), wallMat);
  backWall.position.set(0, 9, -117);
  const backTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54.4, 1.8, 2.5)), wallTrim);
  backTrim.position.set(0, 17.5, -117);
  const behindStartWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 10, 2.2)), wallMat);
  behindStartWall.position.set(0, 5, 15);
  group.add(backWall, backTrim, behindStartWall);

  // Clean subtle white distance markers flat on the sand so straight sprint pace feels clear
  for (const lz of [-20, -40, -60, -80]) {
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(46, 0.04, 0.45)), laneMarkMat);
    strip.position.set(0, 0.03, lz);
    group.add(strip);
  }

  // Painted white start line (z = +5) & bold iconic RED finish line (z = -102)
  const startLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(48, 0.06, 1.2)), startMat);
  startLine.position.set(0, 0.04, 5);
  const finishLine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(49, 0.08, 2.4)), finishMat);
  finishLine.position.set(0, 0.05, -102);
  const finishTrimFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(49, 0.07, 0.45)), startMat);
  finishTrimFront.position.set(0, 0.045, -100.6);
  const finishTrimBack = finishTrimFront.clone();
  finishTrimBack.position.z = -103.4;
  group.add(startLine, finishLine, finishTrimFront, finishTrimBack);

  // Giant Original Stylized Mechanical Doll behind the finish line (z = -108.5)
  const dollRoot = new THREE.Group();
  const basePedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.0, 4.8, 1.0, 24)), wallTrim);
  basePedestal.position.y = 0.5;
  basePedestal.receiveShadow = true;

  const squidDollBody = new THREE.Group();
  squidDollBody.position.set(0, 1.0, 0);
  // Legs, white socks & flat shoes
  for (const sx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.48, 3.0, 14)), dollWood);
    leg.position.set(sx, 2.0, 0);
    leg.castShadow = true;
    const sock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.48, 1.3, 14)), dollSockMat);
    sock.position.set(sx, 1.15, 0);
    const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.55, 1.9)), dollShoeMat);
    shoe.position.set(sx, 0.3, 0.35);
    shoe.castShadow = true;
    squidDollBody.add(leg, sock, shoe);
  }
  const skirt = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.9, 5.4, 22)), dollDress);
  skirt.position.y = 5.4;
  skirt.castShadow = true;
  const shirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.0, 2.8, 18)), dollShirt);
  shirt.position.y = 8.4;
  shirt.castShadow = true;
  for (const sx of [-2.18, 2.18]) {
    const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.44, 2.9, 12)), dollShirt);
    sleeve.position.set(sx, 8.0, 0);
    sleeve.rotation.z = sx < 0 ? 0.14 : -0.14;
    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 12, 12)), dollWood);
    hand.position.set(sx * 1.08, 6.45, 0);
    squidDollBody.add(sleeve, hand);
  }
  squidDollBody.add(skirt, shirt);

  // Articulated rotating head on top of torso
  const squidDollHead = new THREE.Group();
  squidDollHead.position.set(0, 12.1, 0);
  const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.18, 26, 22)), dollWood);
  skull.castShadow = true;
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.26, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat
  );
  hairCap.position.y = 0.25;
  const bunL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 14, 14)), hairMat);
  bunL.position.set(-2.15, 0.18, -0.3);
  const bunR = bunL.clone();
  bunR.position.x = 2.15;

  const squidSignalLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2.0 })
  );
  const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 12, 12)), squidSignalLightMat);
  eyeL.position.set(-0.75, 0.16, 1.94);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.75;
  const mouth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.75, 0.14, 0.12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.45 }))
  );
  mouth.position.set(0, -0.78, 2.0);
  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.18, 0.2)), squidSignalLightMat);
  visor.position.set(0, 0.76, 2.06);
  squidDollHead.add(skull, hairCap, bunL, bunR, eyeL, eyeR, mouth, visor);

  // Subtle translucent red volumetric eye-scanner cone attached to doll head (visible during Red Light)
  const scanConeGeo = trackGeo(new THREE.ConeGeometry(24, 92, 24, 1, true));
  scanConeGeo.translate(0, -46, 0);
  scanConeGeo.rotateX(Math.PI / 2);
  const scanConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const squidDollScanCone = new THREE.Mesh(scanConeGeo, scanConeMat);
  squidDollScanCone.position.set(0, 0.15, 2.2);
  squidDollScanCone.visible = false;
  squidDollHead.add(squidDollScanCone);

  // Giant overhead signal halo so players read Green / Yellow / Red unmistakably
  const signalLamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 0.65, 24)), squidSignalLightMat);
  signalLamp.rotation.x = Math.PI / 2;
  signalLamp.position.set(0, 17.8, 0);

  dollRoot.add(basePedestal, squidDollBody, squidDollHead, signalLamp);
  dollRoot.position.set(0, 0, -108.5);
  group.add(dollRoot);

  // Elimination laser beam (positioned & oriented dynamically toward eliminated player)
  const laserGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.26, 1, 10));
  laserGeo.rotateX(Math.PI / 2);
  const laserMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff2a44,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const squidDollLaser = new THREE.Mesh(laserGeo, laserMat);
  squidDollLaser.visible = false;
  group.add(squidDollLaser);

  // Massive iconic stylized playground tree centered right behind the doll
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84 }));
  const bigTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.3, 2.1, 16, 10)), trunkMat);
  bigTrunk.position.set(0, 8, -113.5);
  bigTrunk.castShadow = true;
  const bigCanopy = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(9.2, 1)), leafMat);
  bigCanopy.position.set(0, 20.5, -113.5);
  bigCanopy.castShadow = true;
  group.add(bigTrunk, bigCanopy);

  // Flanking pink-suited masked guards standing quietly near the finish line
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'triangle');
  g1.position.set(-14.5, 0, -106.5);
  const g2 = buildMaskedGuard(trackGeo, trackMat, 'triangle');
  g2.position.set(14.5, 0, -106.5);
  group.add(g1, g2);

  ctx.addClouds([[-32, 30, -40, 1.8], [36, 33, -72, 2.0], [-18, 34, -108, 2.2]]);

  const level = ctx.finalize();
  level.squidDollHead = squidDollHead;
  level.squidDollBody = squidDollBody;
  level.squidDollScanCone = squidDollScanCone;
  level.squidDollLaser = squidDollLaser;
  level.squidSignalLightMat = squidSignalLightMat;
  return level;
}

// ============================================================================
// 2. ROUND 2 — HONEYCOMB CANDY HALL (قاعة تحدي الحلوى)
// ============================================================================
export function buildSquidCandyArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_candy');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat } = ctx;

  const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52 }));
  const pinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.35 }));
  const tealMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.35 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }));

  ctx.addDeck('sq_candy_floor', 0, 0, 0, 44, 44, 2.2, floorMat, goldMat, { addRails: true });

  // 4 giant colored shape pedestals (Circle / Triangle / Star / Umbrella)
  const pedestals: [number, number, THREE.Material, 'circle' | 'triangle' | 'star' | 'umbrella'][] = [
    [-12, -10, tealMat, 'circle'],
    [-4, -10, pinkMat, 'triangle'],
    [4, -10, goldMat, 'star'],
    [12, -10, trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 })), 'umbrella'],
  ];
  const floatingShapes: THREE.Object3D[] = [];
  for (const [px, pz, mat, kind] of pedestals) {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 1.4, 16)), mat);
    base.position.set(px, 0.7, pz);
    group.add(base);
    let shape: THREE.Mesh;
    if (kind === 'circle') {
      shape = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.5, 0.32, 10, 28)), goldMat);
    } else if (kind === 'triangle') {
      shape = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.6, 0.3, 8, 3)), goldMat);
    } else if (kind === 'star') {
      shape = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.65, 0)), goldMat);
    } else {
      shape = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 2.1, 10)), goldMat);
    }
    shape.position.set(px, 3.8, pz);
    group.add(shape);
    floatingShapes.push(shape);
  }

  // Contestant desks in 2 tidy rows
  const partyWallBoxes: MansionWall[] = [];
  for (const rz of [0, 7]) {
    for (const dx of [-10, -3.5, 3.5, 10]) {
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.15, 2.2)), woodMat);
      desk.position.set(dx, 0.58, rz);
      const tin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 16)), goldMat);
      tin.position.set(dx, 1.24, rz);
      group.add(desk, tin);
      partyWallBoxes.push({ x: dx, y: 0.58, z: rz, width: 3.8, height: 1.15, depth: 2.2 });
    }
  }

  // Pink guards supervising
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'circle');
  g1.position.set(-16.5, 0, -4);
  g1.rotation.y = Math.PI / 2;
  const g2 = buildMaskedGuard(trackGeo, trackMat, 'square');
  g2.position.set(16.5, 0, -4);
  g2.rotation.y = -Math.PI / 2;
  group.add(g1, g2);

  // Rainbow backdrop arch
  const arch = buildGiantDoor(trackGeo, trackMat, 14, 10, 0xf59e0b);
  arch.position.set(0, 0, -20.5);
  group.add(arch);

  ctx.animCallbacks.push((time) => {
    floatingShapes.forEach((s, i) => {
      s.rotation.y = time * 1.1 + i * 0.9;
      s.position.y = 3.8 + Math.sin(time * 2 + i) * 0.32;
    });
  });

  const level = ctx.finalize();
  level.partyWallBoxes = partyWallBoxes;
  return level;
}

// ============================================================================
// 3. ROUND 3 — TUG OF WAR TOWERS (أبراج شد الحبل)
// ============================================================================
export function buildSquidTugWarArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_tug_war');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const towerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 }));
  const teamAMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45 }));
  const teamBMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.45 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }));
  const flagMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));

  // Central safety bridge platform where characters stand facing left/right
  ctx.addDeck('sq_tw_main', 0, 0, 0, 38, 12, 2.2, towerMat, mats.gold, { addRails: true });
  ctx.addDeck('sq_tw_a', -13, 0.08, 0, 11, 10, 1.0, teamAMat, mats.cyan);
  ctx.addDeck('sq_tw_b', 13, 0.08, 0, 11, 10, 1.0, teamBMat, mats.gold);

  // Massive vertical support towers descending into deep chasm
  for (const sx of [-13, 13]) {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 28, 10)), towerMat);
    col.position.set(sx, -15, 0);
    group.add(col);
  }

  // Deep chasm floor far below
  const abyss = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(180, 180)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x020617 }))
  );
  abyss.rotation.x = -Math.PI / 2;
  abyss.position.y = -24;
  group.add(abyss);

  // Animated giant braided rope + center yellow flag!
  const squidRopeGroup = new THREE.Group();
  const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 34, 10)), ropeMat);
  rope.rotation.z = Math.PI / 2;
  const centerFlag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.45, 0.2)), flagMat);
  centerFlag.position.set(0, -0.75, 0);
  const knotL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.14, 6, 12)), teamAMat);
  knotL.rotation.y = Math.PI / 2;
  knotL.position.x = -8;
  const knotR = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.14, 6, 12)), teamBMat);
  knotR.rotation.y = Math.PI / 2;
  knotR.position.x = 8;
  squidRopeGroup.add(rope, centerFlag, knotL, knotR);
  squidRopeGroup.position.set(0, 1.55, 0);
  group.add(squidRopeGroup);

  // Guards watching from upper beams
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'square');
  g1.position.set(0, 0.1, -4.6);
  group.add(g1);

  const level = ctx.finalize();
  level.squidRopeGroup = squidRopeGroup;
  return level;
}

// ============================================================================
// 4. ROUND 4 — GLASS MARBLES ALLEYS (أزقة الكرات الزجاجية)
// ============================================================================
export function buildSquidMarblesArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_marbles');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat } = ctx;

  const alleyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.92 }));
  const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.88 }));
  const tileRoof = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }));
  const lanternGlow = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));

  ctx.addDeck('sq_mb_floor', 0, 0, 0, 44, 44, 2.2, alleyMat, brickMat, { addRails: true });

  // Warm sunset alley houses creating intimate duel lanes
  const partyWallBoxes: MansionWall[] = [];
  const houses: [number, number, number, number][] = [
    [-16, -12, 8, 9],
    [16, -12, 8, 9],
    [-16, 12, 8, 9],
    [16, 12, 8, 9],
  ];
  for (const [hx, hz, w, d] of houses) {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 5.8, d)), brickMat);
    body.position.set(hx, 2.9, hz);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.65, 3.2, 4)), tileRoof);
    roof.position.set(hx, 7.2, hz);
    roof.rotation.y = Math.PI / 4;
    group.add(body, roof);
    partyWallBoxes.push({ x: hx, y: 2.9, z: hz, width: w, height: 5.8, depth: d });
  }

  // Glowing marble duel rings with decorative glass spheres
  const ringColors = [0x38bdf8, 0xec4899, 0xf59e0b, 0x10b981];
  const ringPositions: [number, number][] = [[-6, -6], [6, -6], [-6, 6], [6, 6]];
  ringPositions.forEach(([rx, rz], idx) => {
    const r = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.6, 3.1, 28)),
      trackMat(new THREE.MeshBasicMaterial({ color: ringColors[idx], side: THREE.DoubleSide }))
    );
    r.rotation.x = -Math.PI / 2;
    r.position.set(rx, 0.08, rz);
    group.add(r);
    for (let m = 0; m < 4; m++) {
      const a = (m / 4) * Math.PI * 2;
      const orb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.42, 12, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: ringColors[(idx + m) % 4], emissive: ringColors[(idx + m) % 4], emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.15 }))
      );
      orb.position.set(rx + Math.cos(a) * 1.1, 0.42, rz + Math.sin(a) * 1.1);
      group.add(orb);
    }
  });

  // Hanging lanterns
  for (const [lx, lz] of [[-10, 0], [10, 0], [0, -14], [0, 14]]) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 4.8, 6)), tileRoof);
    pole.position.set(lx, 2.4, lz);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 10, 10)), lanternGlow);
    bulb.position.set(lx, 5.0, lz);
    group.add(pole, bulb);
  }

  const level = ctx.finalize();
  level.partyWallBoxes = partyWallBoxes;
  return level;
}

// ============================================================================
// 5. ROUND 5 — SUSPENDED GLASS BRIDGE (الجسر الزجاجي المعلّق)
// ============================================================================
export function buildSquidGlassBridgeArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_glass_bridge');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 }));
  const pinkNeon = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 1.0 }));
  const cyanNeon = trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.0 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.55 }));

  // Start platform (z=+6) & Finish platform (z=-54)
  ctx.addDeck('sq_gb_start', 0, 0, 6, 16, 10, 2.2, steelMat, pinkNeon, { addRails: true });
  ctx.addDeck('sq_gb_end', 0, 0, -54, 18, 12, 2.2, steelMat, goldMat, { addRails: true });

  // Steel support rails running along the chasm
  for (const rx of [-5.8, -0.3, 0.3, 5.8]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.65, 52)), steelMat);
    beam.position.set(rx, -0.32, -24);
    group.add(beam);
  }
  for (const sx of [-6.2, 6.2]) {
    const neonRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.22, 52)), sx < 0 ? pinkNeon : cyanNeon);
    neonRail.position.set(sx, 0.35, -24);
    group.add(neonRail);
  }

  // 10 paired glass panels (z = -1.5 down to -46.5, step 5.0)
  const squidGlassPanels: NonNullable<StageLevel['squidGlassPanels']> = [];
  for (let r = 0; r < 10; r++) {
    const pz = -1.5 - r * 5.0;
    const glassLMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.12,
        depthWrite: false,
      })
    );
    const glassRMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.12,
        depthWrite: false,
      })
    );
    const leftMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.24, 3.8)), glassLMat);
    leftMesh.position.set(-3.0, -0.08, pz);
    const rightMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.24, 3.8)), glassRMat);
    rightMesh.position.set(3.0, -0.08, pz);
    group.add(leftMesh, rightMesh);
    squidGlassPanels.push({ rowIndex: r, leftMesh, rightMesh });
  }

  // Finish door & guards
  const exitDoor = buildGiantDoor(trackGeo, trackMat, 10, 8.5, 0xfacc15);
  exitDoor.position.set(0, 0, -59.0);
  group.add(exitDoor);
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'circle');
  g1.position.set(-6.5, 0, -54.5);
  const g2 = buildMaskedGuard(trackGeo, trackMat, 'triangle');
  g2.position.set(6.5, 0, -54.5);
  group.add(g1, g2);

  // Abyss backdrop
  const voidFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(180, 180)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x030712 }))
  );
  voidFloor.rotation.x = -Math.PI / 2;
  voidFloor.position.set(0, -24, -24);
  group.add(voidFloor);

  const level = ctx.finalize();
  level.squidGlassPanels = squidGlassPanels;
  void mats;
  return level;
}

// ============================================================================
// 6. ROUND 6 — FINAL GEOMETRIC ARENA (ساحة الحبار النهائية)
// ============================================================================
export function buildSquidFinalArena(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('squid_final');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const { group, trackGeo, trackMat, mats } = ctx;

  const courtTex = makeFinalCourtTexture(textures.trackMain.anisotropy || 8);
  const courtMat = trackMat(new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.5, metalness: 0.18 }));
  const pinkNeon = trackMat(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xdb2777, emissiveIntensity: 1.0 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.72, roughness: 0.2 }));

  ctx.addDeck('sq_final_floor', 0, 0, 0, 52, 52, 2.5, courtMat, goldMat, { addRails: true });

  // Dynamic shrinking safe zone ring!
  const squidFinalZoneRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.94, 1.0, 56)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }))
  );
  squidFinalZoneRing.rotation.x = -Math.PI / 2;
  squidFinalZoneRing.position.set(0, 0.14, 0);
  squidFinalZoneRing.scale.set(21, 21, 1);
  group.add(squidFinalZoneRing);

  // Corner floodlights framing the night stadium
  const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
  for (const [tx, tz] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.75, 24, 8)), mats.steel);
    pole.position.set(tx, 12, tz);
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 2.2, 0.9)), lampMat);
    panel.position.set(tx, 24.2, tz);
    panel.lookAt(0, 0, 0);
    group.add(pole, panel);
  }

  // Monumental geometric trophy arch at north end
  const arch = buildGiantDoor(trackGeo, trackMat, 14, 11, 0xfacc15);
  arch.position.set(0, 0, -24.5);
  group.add(arch);
  const g1 = buildMaskedGuard(trackGeo, trackMat, 'square');
  g1.position.set(-9.5, 0, -21);
  const g2 = buildMaskedGuard(trackGeo, trackMat, 'square');
  g2.position.set(9.5, 0, -21);
  group.add(g1, g2);

  // Overhead halo
  const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(26, 0.45, 10, 56)), pinkNeon);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 18;
  group.add(halo);
  ctx.animCallbacks.push((time) => {
    halo.rotation.z = time * 0.25;
  });

  const level = ctx.finalize();
  level.squidFinalZoneRing = squidFinalZoneRing;
  return level;
}
