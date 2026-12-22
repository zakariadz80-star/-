import * as THREE from 'three';
import { createLevelBuildContext } from './levelBuilder.ts';
import type { StageLevel } from './levelTypes.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type { GameTextureSet } from './textures.ts';

interface ParabolicCannonShot {
  fromX: number;
  fromY: number;
  fromZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  arcHeight: number;
  radius: number;
  period: number;
  phase: number;
  kind: 'stone' | 'fireball';
  barrelPivot: THREE.Group;
  muzzleFlash: THREE.Mesh;
  projMesh: THREE.Mesh;
  warnRing: THREE.Mesh;
  warnMat: THREE.MeshBasicMaterial;
  blastRing: THREE.Mesh;
  blastMat: THREE.MeshBasicMaterial;
  blastCore: THREE.Mesh;
  activeBlast: boolean;
  firedThisCycle: boolean;
  boomedThisCycle: boolean;
}

interface SpikeTrap {
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  period: number;
  phase: number;
  spikesGroup: THREE.Group;
  telegraphMat: THREE.MeshBasicMaterial;
  active: boolean;
}

function makeCanvasTex(
  size: number,
  repeatX: number,
  repeatY: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCobbleTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#574c40';
    ctx.fillRect(0, 0, s, s);
    const rows = 4;
    const cols = 4;
    const cw = s / cols;
    const ch = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 1 ? cw * 0.5 : 0;
      for (let col = -1; col <= cols; col++) {
        const shade = 98 + ((r * 19 + col * 31) & 31);
        ctx.fillStyle = `rgb(${shade + 14}, ${shade + 2}, ${shade - 12})`;
        ctx.fillRect(col * cw + off + 3, r * ch + 3, cw - 6, ch - 6);
        ctx.strokeStyle = 'rgba(255,228,180,0.14)';
        ctx.lineWidth = 2;
        ctx.strokeRect(col * cw + off + 4, r * ch + 4, cw - 8, ch - 8);
      }
    }
  });
}

function makeSandstoneTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#9c5a32';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      const tone = 135 + ((y * 7) % 38);
      ctx.fillStyle = `rgb(${tone + 28}, ${Math.round(tone * 0.68)}, ${Math.round(tone * 0.42)})`;
      ctx.fillRect(0, y, s, 12);
      ctx.fillStyle = 'rgba(65,30,14,0.28)';
      ctx.fillRect(0, y + 12, s, 4);
    }
  });
}

function makeBridgeTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#0f2d36';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#184752' : '#133a44';
      ctx.fillRect(2, y + 2, s - 4, 28);
    }
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(0, 0, 12, s);
    ctx.fillRect(s - 12, 0, 12, s);
  });
}

function makeIronDeckTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#242936';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeRect(s / 2, 0, 2, s);
    ctx.strokeRect(0, s / 2, s, 2);
    // Hazard yellow-dark stripes along outer rim
    for (let y = 0; y < s; y += 32) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, y, 10, 16);
      ctx.fillRect(s - 10, y + 16, 10, 16);
    }
    // Forged corner rivets
    ctx.fillStyle = '#94a3b8';
    for (const px of [24, s / 2 - 14, s / 2 + 14, s - 24]) {
      for (const py of [24, s - 24]) {
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function makeLavaCrustTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#1d1414';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(90, 86);
    ctx.lineTo(175, 22);
    ctx.lineTo(s, 72);
    ctx.moveTo(40, 0);
    ctx.lineTo(118, 148);
    ctx.lineTo(s, 210);
    ctx.moveTo(0, 195);
    ctx.lineTo(140, 168);
    ctx.lineTo(220, s);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function makeTriumphTex(rx: number, ry: number): THREE.CanvasTexture {
  return makeCanvasTex(256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#251a2e';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, s - 12, s - 12);
    ctx.fillStyle = 'rgba(250,204,21,0.18)';
    ctx.fillRect(36, 36, s - 72, s - 72);
  });
}

/**
 * GIANT CHAOS — طريق الجحيم العملاق (542m colossal 6-zone obstacle course!)
 * Zones:
 *  1 (z:   2 ->  -88): Stone Cannons (مدافع الحجارة)
 *  2 (z: -90 -> -178): Boulder Canyon (وادي الصخور)
 *  3 (z:-180 -> -272): Shifting Sky Bridges (الجسور المتحركة)
 *  4 (z:-274 -> -364): Hell Hammers & Spikes (مطارق الجحيم)
 *  5 (z:-366 -> -456): Volcanic Inferno (البركان الناري)
 *  6 (z:-458 -> -540): Final Gauntlet & Triumph Gate (التحدي النهائي)
 *
 * Every cannon salvo, parabolic boulder, rolling rock, swinging bridge,
 * hammer, spike trap, and fireball is strictly driven by `time` (simTime),
 * keeping Online & LAN players 100% synchronized with zero network-lag eliminations.
 */
export function buildGiantChaos(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('giant_chaos');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const spd = diff.speedMult;
  const createdTextures: THREE.Texture[] = [];
  const regTex = <T extends THREE.Texture>(t: T): T => {
    createdTextures.push(t);
    return t;
  };

  // Procedural Zone Materials (varied roughness & metalness for crisp PBR contrast)
  const cobbleMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeCobbleTex(2, 4)),
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const sandstoneMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeSandstoneTex(2, 4)),
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  const bridgeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeBridgeTex(1, 3)),
      roughness: 0.45,
      metalness: 0.35,
    })
  );
  const ironDeckMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeIronDeckTex(2, 3)),
      roughness: 0.42,
      metalness: 0.62,
    })
  );
  const lavaDeckMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeLavaCrustTex(2, 3)),
      emissive: 0x7c2d12,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      metalness: 0.14,
    })
  );
  const triumphMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: regTex(makeTriumphTex(2, 3)),
      roughness: 0.34,
      metalness: 0.48,
    })
  );
  const stoneTrimMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.88, metalness: 0.12 })
  );
  const bronzeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.32, metalness: 0.85 })
  );
  const forgedIronMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.38, metalness: 0.88 })
  );
  const rockMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4c42, roughness: 0.94, metalness: 0.04 })
  );
  const magmaMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xf97316,
      emissiveIntensity: 1.25,
      roughness: 0.28,
    })
  );
  const bannerRedMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, side: THREE.DoubleSide })
  );
  const bannerGoldMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5, side: THREE.DoubleSide })
  );
  const spikeSteelMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.92 })
  );
  const flashMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 })
  );
  const cpMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.5, roughness: 0.3 })
  );

  // Shared pooled geometries for low Android draw-call overhead
  const cannonShots: ParabolicCannonShot[] = [];
  const spikeTraps: SpikeTrap[] = [];

  const bastionGeo = ctx.trackGeo(new THREE.BoxGeometry(11, 14, 11));
  const barrelGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.0, 1.65, 7.6, 12));
  const muzzleGeo = ctx.trackGeo(new THREE.TorusGeometry(1.08, 0.22, 8, 14));
  const wheelGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 0.45, 10));
  const flashGeo = ctx.trackGeo(new THREE.SphereGeometry(1.75, 10, 8));
  const stoneProjGeo = ctx.trackGeo(new THREE.DodecahedronGeometry(1.65, 1));
  const fireProjGeo = ctx.trackGeo(new THREE.IcosahedronGeometry(1.55, 1));
  const warnGeo = ctx.trackGeo(new THREE.RingGeometry(0.76, 1.0, 28));
  const blastRingGeo = ctx.trackGeo(new THREE.RingGeometry(0.65, 1.0, 28));
  const blastCoreGeo = ctx.trackGeo(new THREE.SphereGeometry(1.0, 12, 10));
  const spikeConeGeo = ctx.trackGeo(new THREE.ConeGeometry(0.32, 1.75, 6));
  const bannerGeo = ctx.trackGeo(new THREE.PlaneGeometry(3.0, 8.5));
  const brazierBowlGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.1, 0.65, 1.1, 8));
  const brazierFlameGeo = ctx.trackGeo(new THREE.OctahedronGeometry(0.82, 0));

  function addGiantCannon(opts: {
    fromX: number;
    fromY: number;
    fromZ: number;
    targetX: number;
    targetY: number;
    targetZ: number;
    arcHeight?: number;
    radius?: number;
    period: number;
    phase: number;
    kind: 'stone' | 'fireball';
  }): void {
    const tower = new THREE.Mesh(bastionGeo, opts.kind === 'fireball' ? stoneTrimMat : cobbleMat);
    tower.position.set(opts.fromX, opts.fromY - 7, opts.fromZ);
    tower.castShadow = true;
    tower.receiveShadow = true;
    ctx.group.add(tower);

    // Waving banner facing track
    const banner = new THREE.Mesh(bannerGeo, opts.kind === 'fireball' ? bannerRedMat : bannerGoldMat);
    const dirSign = opts.fromX > 0 ? -1 : 1;
    banner.position.set(opts.fromX + dirSign * 5.7, opts.fromY - 4.2, opts.fromZ);
    banner.rotation.y = dirSign * Math.PI * 0.5;
    ctx.group.add(banner);

    // Composite multi-part cannon turret
    const turret = new THREE.Group();
    turret.position.set(opts.fromX, opts.fromY + 0.4, opts.fromZ);
    turret.lookAt(opts.targetX, opts.targetY + 3, opts.targetZ);

    const barrelPivot = new THREE.Group();
    const barrel = new THREE.Mesh(barrelGeo, opts.kind === 'fireball' ? forgedIronMat : bronzeMat);
    barrel.rotation.x = Math.PI / 2 - 0.35;
    barrel.position.set(0, 1.4, 2.5);
    barrel.castShadow = true;
    barrelPivot.add(barrel);

    const muzzle = new THREE.Mesh(muzzleGeo, opts.kind === 'fireball' ? magmaMat : forgedIronMat);
    muzzle.position.set(0, 2.7, 6.0);
    muzzle.rotation.x = -0.35;
    barrelPivot.add(muzzle);

    const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    muzzleFlash.position.set(0, 3.1, 6.9);
    muzzleFlash.visible = false;
    barrelPivot.add(muzzleFlash);

    for (const sx of [-1.8, 1.8]) {
      const wheel = new THREE.Mesh(wheelGeo, forgedIronMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.35, 0.4);
      barrelPivot.add(wheel);
    }

    turret.add(barrelPivot);
    ctx.group.add(turret);

    // Projectile
    const projMesh = new THREE.Mesh(
      opts.kind === 'fireball' ? fireProjGeo : stoneProjGeo,
      opts.kind === 'fireball' ? magmaMat : rockMat
    );
    projMesh.visible = false;
    projMesh.castShadow = false;
    ctx.group.add(projMesh);

    const radius = opts.radius ?? 3.6;
    const warnMat = ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color: opts.kind === 'fireball' ? 0xf97316 : 0xef4444,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const warnRing = new THREE.Mesh(warnGeo, warnMat);
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.set(opts.targetX, opts.targetY + 0.14, opts.targetZ);
    warnRing.scale.setScalar(radius);
    warnRing.visible = false;
    ctx.group.add(warnRing);

    const blastMat = ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color: opts.kind === 'fireball' ? 0xfacc15 : 0xf97316,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const blastRing = new THREE.Mesh(blastRingGeo, blastMat);
    blastRing.rotation.x = -Math.PI / 2;
    blastRing.position.set(opts.targetX, opts.targetY + 0.25, opts.targetZ);
    blastRing.visible = false;
    ctx.group.add(blastRing);

    const blastCore = new THREE.Mesh(blastCoreGeo, blastMat);
    blastCore.position.set(opts.targetX, opts.targetY + 1.0, opts.targetZ);
    blastCore.visible = false;
    ctx.group.add(blastCore);

    cannonShots.push({
      fromX: opts.fromX,
      fromY: opts.fromY + 2.8,
      fromZ: opts.fromZ,
      targetX: opts.targetX,
      targetY: opts.targetY,
      targetZ: opts.targetZ,
      arcHeight: opts.arcHeight ?? 14,
      radius,
      period: opts.period / Math.max(0.75, spd * 0.92),
      phase: opts.phase,
      kind: opts.kind,
      barrelPivot,
      muzzleFlash,
      projMesh,
      warnRing,
      warnMat,
      blastRing,
      blastMat,
      blastCore,
      activeBlast: false,
      firedThisCycle: false,
      boomedThisCycle: false,
    });
  }

  function addSpikeTrap(x: number, y: number, z: number, width: number, length: number, period: number, phase: number): void {
    const base = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(width, 0.22, length)),
      forgedIronMat
    );
    base.position.set(x, y + 0.04, z);
    ctx.group.add(base);

    const telegraphMat = ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    );
    const padGlow = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(width - 0.3, length - 0.3)),
      telegraphMat
    );
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.set(x, y + 0.16, z);
    ctx.group.add(padGlow);

    const spikesGroup = new THREE.Group();
    spikesGroup.position.set(x, y - 1.35, z);
    const cols = Math.max(2, Math.floor(width / 1.4));
    const rows = Math.max(2, Math.floor(length / 1.4));
    for (let cx = 0; cx < cols; cx++) {
      for (let rz = 0; rz < rows; rz++) {
        const sp = new THREE.Mesh(spikeConeGeo, spikeSteelMat);
        sp.position.set(
          (cx - (cols - 1) / 2) * (width / cols),
          0.88,
          (rz - (rows - 1) / 2) * (length / rows)
        );
        spikesGroup.add(sp);
      }
    }
    ctx.group.add(spikesGroup);

    spikeTraps.push({
      x,
      y,
      z,
      width,
      length,
      period,
      phase,
      spikesGroup,
      telegraphMat,
      active: false,
    });
  }

  function addBrazierPair(xSpread: number, y: number, z: number): void {
    for (const sx of [-xSpread, xSpread]) {
      const b = new THREE.Mesh(brazierBowlGeo, forgedIronMat);
      b.position.set(sx, y + 0.65, z);
      ctx.group.add(b);
      const fl = new THREE.Mesh(brazierFlameGeo, magmaMat);
      fl.position.set(sx, y + 1.55, z);
      ctx.group.add(fl);
    }
  }

  // =========================================================================
  // MASSIVE SURROUNDING WORLD (Mountains, Canyon Crags, Lava Sea, Volcano!)
  // =========================================================================
  // 1. Continuous molten canyon floor spanning the entire 580m chasm
  const lavaFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(360, 740, 1, 1)),
    ctx.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9a3412,
        emissive: 0xea580c,
        emissiveIntensity: 0.72,
        roughness: 0.55,
      })
    )
  );
  lavaFloor.rotation.x = -Math.PI / 2;
  lavaFloor.position.set(0, -16.5, -270);
  ctx.group.add(lavaFloor);

  // 2. Instanced towering mountains along both flanks (ultra-fast draw call!)
  const peakGeo = ctx.trackGeo(new THREE.ConeGeometry(28, 86, 7));
  const peakMat = ctx.trackMat(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.05 }));
  const peakCount = 72;
  const peaks = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < peakCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const t = Math.floor(i / 2) / (peakCount / 2);
    const z = 45 - t * 635;
    const dist = 58 + ((i * 37) % 58);
    const sx = 0.75 + ((i * 19) % 10) * 0.1;
    const sy = 0.65 + ((i * 23) % 14) * 0.11;
    dummy.position.set(side * dist, -18 + (sy * 43) * 0.7, z);
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    dummy.scale.set(sx, sy, sx * 0.9);
    dummy.updateMatrix();
    peaks.setMatrixAt(i, dummy.matrix);
    // Color shifts smoothly across biomes: warm stone -> canyon ochre -> dark iron -> obsidian lava
    if (t < 0.34) tint.setHex(i % 3 === 0 ? 0x5c4033 : 0x7c4a2d);
    else if (t < 0.55) tint.setHex(i % 3 === 0 ? 0x164e63 : 0x334155);
    else if (t < 0.72) tint.setHex(i % 3 === 0 ? 0x27272a : 0x3f3f46);
    else tint.setHex(i % 3 === 0 ? 0x451a03 : 0x7f1d1d);
    peaks.setColorAt(i, tint);
  }
  peaks.instanceMatrix.needsUpdate = true;
  if (peaks.instanceColor) peaks.instanceColor.needsUpdate = true;
  peaks.computeBoundingSphere();
  ctx.group.add(peaks);

  // 3. Instanced canyon rock spires emerging from magma river
  const cragGeo = ctx.trackGeo(new THREE.DodecahedronGeometry(6.5, 0));
  const cragMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x3f332c, roughness: 0.95 }));
  const crags = new THREE.InstancedMesh(cragGeo, cragMat, 56);
  for (let i = 0; i < 56; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 20 - Math.floor(i / 2) * 21;
    const x = side * (24 + ((i * 29) % 24));
    const sc = 0.7 + ((i * 13) % 8) * 0.14;
    dummy.position.set(x, -14 + sc * 2.5, z);
    dummy.rotation.set(i * 0.5, i * 0.9, 0);
    dummy.scale.set(sc, sc * 1.8, sc);
    dummy.updateMatrix();
    crags.setMatrixAt(i, dummy.matrix);
  }
  crags.instanceMatrix.needsUpdate = true;
  crags.computeBoundingSphere();
  ctx.group.add(crags);

  // 4. Giant erupting background volcano overlooking Zone 5 & Final Gate
  const volcanoGroup = new THREE.Group();
  volcanoGroup.position.set(82, -16, -420);
  const vCone = new THREE.Mesh(
    ctx.trackGeo(new THREE.ConeGeometry(54, 118, 12)),
    ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x2a1814, roughness: 0.95 }))
  );
  vCone.position.y = 59;
  volcanoGroup.add(vCone);
  const vGlow = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(16, 12, 8, 12)),
    magmaMat
  );
  vGlow.position.y = 114;
  volcanoGroup.add(vGlow);
  ctx.group.add(volcanoGroup);

  // 5. Viaduct support piers running beneath Zone 3 Sky Bridges
  const pierGeo = ctx.trackGeo(new THREE.BoxGeometry(5.5, 22, 5.5));
  for (let pz = -188; pz >= -268; pz -= 20) {
    for (const sx of [-13, 13]) {
      const pier = new THREE.Mesh(pierGeo, stoneTrimMat);
      pier.position.set(sx, -8.5, pz);
      ctx.group.add(pier);
    }
  }

  // =========================================================================
  // ZONE 1 (z: 2 -> -88): مدافع الحجارة (STONE CANNONS SIEGE HIGHWAY)
  // =========================================================================
  ctx.addArch(0, 4, 0, 18, 10, bronzeMat, false);
  ctx.addDeck('gc_z1_start', 0, 0, -2, 20, 16, 2.2, cobbleMat, stoneTrimMat, { addRails: true });
  addBrazierPair(9.2, 0, -8);
  ctx.addDeck('gc_z1_laneA', 0, 0.2, -30, 17, 44, 2.2, cobbleMat, stoneTrimMat);
  ctx.addDeck('gc_z1_boost1', 0, 0.25, -48, 8, 10, 0.6, ctx.mats.boost, bronzeMat, {
    isBoost: true,
    boostSpeed: 22,
  });
  ctx.addDeck('gc_z1_laneB', 0, 0.5, -70, 16, 40, 2.2, cobbleMat, stoneTrimMat);
  addBrazierPair(7.5, 0.5, -86);

  // 8 Giant Stone Cannons flanking Zone 1
  const z1Cannons: Array<[number, number, number, number, number]> = [
    [-19, -20, -2.5, -24, 0.0],
    [19, -28, 3.0, -32, 0.9],
    [-19, -38, 1.5, -42, 1.7],
    [19, -46, -3.5, -50, 2.4],
    [-19, -58, -1.0, -60, 0.5],
    [19, -66, 2.5, -68, 1.5],
    [-19, -76, -2.0, -78, 2.8],
    [19, -80, 3.0, -80, 1.1],
  ];
  z1Cannons.forEach(([fx, fz, tx, tz, ph]) => {
    addGiantCannon({
      fromX: fx,
      fromY: 8.5,
      fromZ: fz,
      targetX: tx,
      targetY: 0.4,
      targetZ: tz,
      arcHeight: 15,
      radius: 4.2,
      period: 3.4,
      phase: ph,
      kind: 'stone',
    });
  });
  ctx.addBonusCoin(-6.5, 1.8, -32);
  ctx.addBonusCoin(6.5, 1.8, -64);

  // CHECKPOINT 1 -> Zone 2
  ctx.addDeck('gc_cp1', 0, 0.8, -92, 18, 10, 2.2, sandstoneMat, bronzeMat);
  ctx.addCheckpoint(1, 0, 0.8, -92, 17, cpMat);

  // =========================================================================
  // ZONE 2 (z: -90 -> -178): وادي الصخور (BOULDER CANYON)
  // =========================================================================
  ctx.addRamp('gc_z2_ramp1', 0, -104, 14, 14, 0.8, 1.6);
  // Sloping center chute with rolling boulders + safer side ledges!
  ctx.addDeck('gc_z2_main', 0, 1.6, -138, 14, 62, 2.4, sandstoneMat, stoneTrimMat);
  ctx.addDeck('gc_z2_safe_l', -11.5, 2.4, -124, 4.6, 28, 1.8, cobbleMat, bronzeMat);
  ctx.addDeck('gc_z2_safe_r', 11.5, 2.4, -148, 4.6, 28, 1.8, cobbleMat, bronzeMat);
  ctx.addDeck('gc_z2_end', 0, 1.6, -172, 16, 12, 2.2, sandstoneMat, stoneTrimMat);
  addBrazierPair(7.2, 1.6, -175);

  // Rolling canyon boulders hurtling straight down the chute
  ctx.addRollingBall({ startX: -3.8, startY: 1.8, startZ: -168, endX: -3.8, endY: 1.8, endZ: -108, radius: 2.35, speed: 0.24 * spd, phase: 0.0, colorHex: 0x785a44 });
  ctx.addRollingBall({ startX: 3.8, startY: 1.8, startZ: -168, endX: 3.8, endY: 1.8, endZ: -108, radius: 2.35, speed: 0.24 * spd, phase: 0.45, colorHex: 0x6b4f3a });
  ctx.addRollingBall({ startX: 0.0, startY: 1.8, startZ: -168, endX: 0.0, endY: 1.8, endZ: -108, radius: 2.75, speed: 0.19 * spd, phase: 0.72, colorHex: 0x5c4033 });
  ctx.addRollingBall({ startX: -11.5, startY: 2.5, startZ: -138, endX: -11.5, endY: 2.5, endZ: -110, radius: 1.5, speed: 0.28 * spd, phase: 0.2, colorHex: 0x855d42 });

  // Sky rocks falling into canyon lane with warning rings
  for (let i = 0; i < 6; i++) {
    ctx.addMeteor({
      x: (i % 2 === 0 ? -1 : 1) * (2.5 + (i % 3) * 1.4),
      groundY: 1.65,
      z: -114 - i * 9.5,
      radius: 2.9,
      period: 3.6,
      phase: i * 0.65,
    });
  }
  ctx.addBonusCoin(-11.5, 4.0, -124);
  ctx.addBonusCoin(11.5, 4.0, -148);

  // CHECKPOINT 2 -> Zone 3
  ctx.addDeck('gc_cp2', 0, 1.6, -182, 18, 10, 2.2, bridgeMat, ctx.mats.cyan);
  ctx.addCheckpoint(2, 0, 1.6, -182, 17, cpMat);

  // =========================================================================
  // ZONE 3 (z: -180 -> -272): الجسور المتحركة (SHIFTING SKY BRIDGES)
  // =========================================================================
  // Oscillating swinging bridges
  ctx.addDeck('gc_z3_sw1', 0, 1.8, -198, 9.5, 16, 1.2, bridgeMat, bronzeMat, {
    moveAxis: 'x',
    moveAmp: 6.2,
    moveSpeed: 1.25 * spd,
    movePhase: 0,
  });
  // Horizontal + Vertical alternating platforms
  ctx.addDeck('gc_z3_v1', 0, 2.6, -214, 9.0, 9.0, 1.2, bridgeMat, ctx.mats.cyan, {
    moveAxis: 'y',
    moveAmp: 2.0,
    moveSpeed: 1.4 * spd,
    movePhase: 0.7,
  });
  // Collapsing/vanishing stepping bridge tiles
  for (let i = 0; i < 4; i++) {
    ctx.addDeck(`gc_z3_van_${i}`, i % 2 === 0 ? -3.4 : 3.4, 2.4, -226 - i * 7.5, 6.2, 6.2, 0.9, ctx.mats.deckViolet, bannerGoldMat, {
      isVanish: true,
      vanishDelay: 0.8 * diff.vanishDelayMult,
      respawnDelay: 2.8,
    });
  }
  // Harder fast narrow alternate speed lane on the right with bonus coins!
  ctx.addDeck('gc_z3_alt_bounce', 12, 1.8, -214, 5.2, 5.2, 1.1, ctx.mats.bounce, bannerGoldMat, {
    isBounce: true,
    bounceVelocity: 17.5,
  });
  ctx.addDeck('gc_z3_alt_beam', 12, 4.4, -238, 3.2, 34, 0.9, bronzeMat, bannerGoldMat);
  ctx.addBonusCoin(12, 6.0, -230);
  ctx.addBonusCoin(12, 6.0, -244);

  // Final wide swinging bridge into Checkpoint 3
  ctx.addDeck('gc_z3_sw2', 0, 2.6, -260, 10.0, 15, 1.2, bridgeMat, ctx.mats.cyan, {
    moveAxis: 'x',
    moveAmp: 7.0,
    moveSpeed: 1.5 * spd,
    movePhase: 1.4,
  });

  // CHECKPOINT 3 -> Zone 4
  ctx.addDeck('gc_cp3', 0, 2.6, -276, 18, 10, 2.2, ironDeckMat, bannerRedMat);
  ctx.addCheckpoint(3, 0, 2.6, -276, 17, cpMat);

  // =========================================================================
  // ZONE 4 (z: -274 -> -364): مطارق الجحيم (HELL HAMMERS & SPIKES)
  // =========================================================================
  ctx.addDeck('gc_z4_a', 0, 2.8, -304, 16, 48, 2.2, ironDeckMat, forgedIronMat);
  ctx.addDeck('gc_z4_mov', 0, 3.4, -335, 11, 14, 1.5, ironDeckMat, bronzeMat, {
    moveAxis: 'x',
    moveAmp: 4.5,
    moveSpeed: 1.3 * spd,
    movePhase: 0.4,
  });
  ctx.addDeck('gc_z4_b', 0, 4.0, -354, 16, 22, 2.2, ironDeckMat, forgedIronMat);
  addBrazierPair(7.5, 4.0, -361);

  // Huge fast swinging hammers
  for (let i = 0; i < 4; i++) {
    ctx.addPendulum({
      x: 0,
      z: -288 - i * 11,
      pivotY: 12.2,
      armLength: 8.1,
      headRadius: 2.05,
      headWidth: 3.4,
      maxAngle: 0.92,
      speed: (2.35 + (i % 2) * 0.45) * spd,
      phase: i * 1.15,
      withFrame: true,
      frameWidth: 18,
      deckY: 2.8,
    });
  }
  ctx.addSweeper({ x: 0, y: 4.0, z: -352, radius: 7.2, speed: 2.0 * spd, startAngle: 0, thickness: 0.72 });

  // Appearing & retracting spike traps requiring crisp timing
  addSpikeTrap(-3.8, 2.8, -296, 5.2, 5.2, 3.0, 0.0);
  addSpikeTrap(3.8, 2.8, -308, 5.2, 5.2, 3.0, 1.5);
  addSpikeTrap(0, 2.8, -319, 8.0, 5.0, 2.8, 0.7);
  addSpikeTrap(-3.6, 4.0, -346, 5.0, 4.6, 2.7, 0.4);
  addSpikeTrap(3.6, 4.0, -358, 5.0, 4.6, 2.7, 1.6);

  // CHECKPOINT 4 -> Zone 5
  ctx.addDeck('gc_cp4', 0, 4.2, -368, 18, 10, 2.2, lavaDeckMat, magmaMat);
  ctx.addCheckpoint(4, 0, 4.2, -368, 17, cpMat);

  // =========================================================================
  // ZONE 5 (z: -366 -> -456): البركان الناري (VOLCANIC INFERNO)
  // =========================================================================
  ctx.addDeck('gc_z5_br1', -5.2, 4.4, -390, 6.4, 34, 1.8, lavaDeckMat, stoneTrimMat);
  ctx.addDeck('gc_z5_br2', 5.2, 4.4, -390, 6.4, 34, 1.8, lavaDeckMat, stoneTrimMat);
  // Decorative glowing lava river divider right down the middle
  const midLava = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 0.8, 34)),
    magmaMat
  );
  midLava.position.set(0, 3.7, -390);
  ctx.group.add(midLava);

  ctx.addDeck('gc_z5_hub', 0, 4.8, -424, 18, 36, 2.2, lavaDeckMat, magmaMat);
  ctx.addDeck('gc_z5_end', 0, 5.2, -450, 14, 16, 2.2, lavaDeckMat, stoneTrimMat);
  addBrazierPair(6.8, 5.2, -454);

  // Volcanic cannons firing blazing parabolic fireballs!
  addGiantCannon({ fromX: -20, fromY: 11.5, fromZ: -386, targetX: -5.0, targetY: 4.5, targetZ: -392, arcHeight: 16, radius: 4.2, period: 3.1, phase: 0.2, kind: 'fireball' });
  addGiantCannon({ fromX: 20, fromY: 11.5, fromZ: -394, targetX: 5.0, targetY: 4.5, targetZ: -396, arcHeight: 16, radius: 4.2, period: 3.1, phase: 1.5, kind: 'fireball' });
  addGiantCannon({ fromX: -20, fromY: 12.0, fromZ: -418, targetX: -2.5, targetY: 4.9, targetZ: -424, arcHeight: 17, radius: 4.5, period: 2.9, phase: 0.8, kind: 'fireball' });
  addGiantCannon({ fromX: 20, fromY: 12.0, fromZ: -428, targetX: 2.5, targetY: 4.9, targetZ: -430, arcHeight: 17, radius: 4.5, period: 2.9, phase: 2.1, kind: 'fireball' });

  // Erupting lava fire columns & overhead falling volcanic meteors
  for (let i = 0; i < 4; i++) {
    ctx.addFireColumn({
      x: i % 2 === 0 ? -5.0 : 5.0,
      groundY: 4.85,
      z: -414 - i * 8,
      radius: 2.2,
      height: 11,
      period: 3.4,
      phase: i * 0.85,
    });
  }
  for (let i = 0; i < 5; i++) {
    ctx.addMeteor({
      x: (i % 2 === 0 ? -1 : 1) * 4.5,
      groundY: 4.8,
      z: -380 - i * 15,
      radius: 3.1,
      period: 3.2,
      phase: i * 0.7,
    });
  }

  // CHECKPOINT 5 -> Zone 6 Final Gauntlet
  ctx.addDeck('gc_cp5', 0, 5.4, -460, 18, 10, 2.2, triumphMat, bannerGoldMat);
  ctx.addCheckpoint(5, 0, 5.4, -460, 17, cpMat);

  // =========================================================================
  // ZONE 6 (z: -458 -> -540): التحدي النهائي (FINAL GAUNTLET & VICTORY GATE)
  // =========================================================================
  ctx.addRamp('gc_z6_ramp1', 0, -472, 16, 14, 5.4, 7.6);
  ctx.addDeck('gc_z6_plat1', 0, 7.6, -496, 16, 34, 2.2, triumphMat, bannerGoldMat);
  ctx.addDeck('gc_z6_mov', 0, 8.8, -518, 11, 10, 1.5, triumphMat, bannerGoldMat, {
    moveAxis: 'x',
    moveAmp: 4.2,
    moveSpeed: 1.75 * spd,
    movePhase: 0.2,
  });
  ctx.addRamp('gc_z6_ramp2', 0, -528, 14, 10, 8.8, 10.5);
  // Grand Finish Podium!
  ctx.addDeck('gc_finish', 0, 10.5, -542, 24, 18, 2.6, ctx.mats.finishDeck, bannerGoldMat, { addRails: true });
  ctx.addArch(0, -540, 10.5, 20, 12.5, bannerGoldMat, true);
  addBrazierPair(10.5, 10.5, -536);
  addBrazierPair(10.5, 10.5, -546);

  // Final combined gauntlet: Cannons + Hammers + Rolling Boulders + Spikes + Fireballs!
  addGiantCannon({ fromX: -20, fromY: 14.5, fromZ: -486, targetX: -3.5, targetY: 7.7, targetZ: -492, arcHeight: 16, radius: 4.0, period: 2.8, phase: 0.0, kind: 'stone' });
  addGiantCannon({ fromX: 20, fromY: 14.5, fromZ: -494, targetX: 3.5, targetY: 7.7, targetZ: -500, arcHeight: 16, radius: 4.0, period: 2.8, phase: 1.3, kind: 'fireball' });
  addGiantCannon({ fromX: -20, fromY: 16.0, fromZ: -514, targetX: 0, targetY: 8.9, targetZ: -518, arcHeight: 17, radius: 3.8, period: 3.0, phase: 0.6, kind: 'fireball' });
  addGiantCannon({ fromX: 20, fromY: 16.0, fromZ: -518, targetX: 0, targetY: 7.7, targetZ: -496, arcHeight: 17, radius: 3.8, period: 3.0, phase: 2.0, kind: 'stone' });

  ctx.addPendulum({ x: 0, z: -488, pivotY: 17.5, armLength: 8.4, headRadius: 2.1, headWidth: 3.2, maxAngle: 0.9, speed: 2.65 * spd, phase: 0.2, withFrame: true, frameWidth: 18, deckY: 7.6 });
  ctx.addPendulum({ x: 0, z: -504, pivotY: 17.5, armLength: 8.4, headRadius: 2.1, headWidth: 3.2, maxAngle: 0.9, speed: 2.75 * spd, phase: 1.7, withFrame: true, frameWidth: 18, deckY: 7.6 });
  ctx.addRollingBall({ startX: 0, startY: 7.8, startZ: -512, endX: 0, endY: 7.8, endZ: -478, radius: 2.1, speed: 0.30 * spd, phase: 0.1, colorHex: 0x9a3412 });
  addSpikeTrap(-4.0, 7.6, -496, 4.8, 4.8, 2.5, 0.3);
  addSpikeTrap(4.0, 7.6, -496, 4.8, 4.8, 2.5, 1.5);
  ctx.addBonusCoin(0, 12.2, -536);

  // =========================================================================
  // FINALIZE & HOOK DETERMINISTIC UPDATE / HAZARD COLLISION / AUDIO / DISPOSE
  // =========================================================================
  const level = ctx.finalize(10.5);
  const baseUpdate = level.update;
  const baseQueryHazards = level.queryHazards;
  const baseDispose = level.dispose;

  const pendingAudioEvents: Array<{ kind: 'cannon_fire' | 'cannon_boom'; x: number; z: number }> = [];

  level.update = (time: number, dt: number) => {
    baseUpdate(time, dt);

    // Subtle pulsing glow on molten valley floor
    (lavaFloor.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.66 + Math.sin(time * 2.1) * 0.14;

    // Parabolic cannon shots (100% deterministic from `time`!)
    for (const s of cannonShots) {
      const cycle = ((time + s.phase) % s.period + s.period) % s.period;
      const norm = cycle / s.period;

      if (norm < 0.05) {
        s.firedThisCycle = false;
        s.boomedThisCycle = false;
      }

      if (norm < 0.18) {
        // Loading / idle cooldown
        s.projMesh.visible = false;
        s.warnRing.visible = false;
        s.blastRing.visible = false;
        s.blastCore.visible = false;
        s.muzzleFlash.visible = false;
        s.activeBlast = false;
        s.barrelPivot.position.z = THREE.MathUtils.lerp(s.barrelPivot.position.z, 0, Math.min(1, dt * 8));
      } else if (norm < 0.72) {
        // In-flight parabolic arc + pulsing ground warning ring
        if (!s.firedThisCycle) {
          s.firedThisCycle = true;
          pendingAudioEvents.push({ kind: 'cannon_fire', x: s.fromX, z: s.fromZ });
        }
        const f = (norm - 0.18) / 0.54;
        const px = THREE.MathUtils.lerp(s.fromX, s.targetX, f);
        const pz = THREE.MathUtils.lerp(s.fromZ, s.targetZ, f);
        const py = THREE.MathUtils.lerp(s.fromY, s.targetY, f) + s.arcHeight * 4 * f * (1 - f);
        s.projMesh.visible = true;
        s.projMesh.position.set(px, py, pz);
        s.projMesh.rotation.x += dt * 4.5;
        s.projMesh.rotation.z += dt * 3.1;

        s.muzzleFlash.visible = f < 0.12;
        if (f < 0.12) s.barrelPivot.position.z = -1.2 * (1 - f / 0.12);
        else s.barrelPivot.position.z = THREE.MathUtils.lerp(s.barrelPivot.position.z, 0, Math.min(1, dt * 10));

        s.warnRing.visible = true;
        s.warnRing.scale.setScalar(s.radius * (0.45 + f * 0.58));
        s.warnMat.opacity = 0.25 + f * 0.68;

        s.blastRing.visible = false;
        s.blastCore.visible = false;
        s.activeBlast = false;
      } else if (norm < 0.88) {
        // Impact explosion shockwave!
        if (!s.boomedThisCycle) {
          s.boomedThisCycle = true;
          pendingAudioEvents.push({ kind: 'cannon_boom', x: s.targetX, z: s.targetZ });
        }
        const b = (norm - 0.72) / 0.16;
        s.projMesh.visible = false;
        s.muzzleFlash.visible = false;
        s.warnRing.visible = false;
        s.blastRing.visible = true;
        s.blastCore.visible = true;
        s.blastRing.scale.setScalar(s.radius * (0.4 + b * 1.15));
        s.blastCore.scale.setScalar(s.radius * (0.55 + b * 0.45));
        s.blastMat.opacity = (1 - b) * 0.9;
        s.activeBlast = b < 0.65;
      } else {
        s.projMesh.visible = false;
        s.warnRing.visible = false;
        s.blastRing.visible = false;
        s.blastCore.visible = false;
        s.muzzleFlash.visible = false;
        s.activeBlast = false;
      }
    }

    // Emerging & retracting spike traps
    for (const sp of spikeTraps) {
      const cycle = ((time + sp.phase) % sp.period + sp.period) % sp.period;
      const norm = cycle / sp.period;
      if (norm < 0.42) {
        sp.active = false;
        sp.spikesGroup.position.y = sp.y - 1.35;
        sp.telegraphMat.color.setHex(0x64748b);
        sp.telegraphMat.opacity = 0.18;
      } else if (norm < 0.62) {
        // Telegraph flicker before popping up
        sp.active = false;
        sp.spikesGroup.position.y = sp.y - 1.05;
        sp.telegraphMat.color.setHex(0xf59e0b);
        sp.telegraphMat.opacity = 0.45 + Math.sin(time * 28) * 0.25;
      } else if (norm < 0.88) {
        // Fully extended spikes!
        sp.active = true;
        sp.spikesGroup.position.y = sp.y + 0.02;
        sp.telegraphMat.color.setHex(0xef4444);
        sp.telegraphMat.opacity = 0.65;
      } else {
        const ret = (norm - 0.88) / 0.12;
        sp.active = false;
        sp.spikesGroup.position.y = THREE.MathUtils.lerp(sp.y + 0.02, sp.y - 1.35, ret);
        sp.telegraphMat.opacity = 0.2;
      }
    }
  };

  level.queryHazards = (px, py, pz, radius, height) => {
    const baseHit = baseQueryHazards(px, py, pz, radius, height);
    if (baseHit) return baseHit;

    // Cannon explosion shockwaves
    for (const s of cannonShots) {
      if (!s.activeBlast) continue;
      if (Math.abs(py - s.targetY) > 4.2) continue;
      const dx = px - s.targetX;
      const dz = pz - s.targetZ;
      const dist = Math.hypot(dx, dz);
      if (dist <= s.radius + radius * 0.7) {
        const inv = dist > 0.05 ? 1 / dist : 0;
        return {
          nx: dist > 0.05 ? dx * inv : 0,
          nz: dist > 0.05 ? dz * inv : 1,
          strength: s.kind === 'fireball' ? 16.5 : 14.8,
          lift: s.kind === 'fireball' ? 11.5 : 9.8,
        };
      }
    }

    // Active steel spike plates
    for (const sp of spikeTraps) {
      if (!sp.active) continue;
      if (py > sp.y + 1.9 || py + height < sp.y - 0.4) continue;
      if (
        Math.abs(px - sp.x) <= sp.width / 2 + radius * 0.55 &&
        Math.abs(pz - sp.z) <= sp.length / 2 + radius * 0.55
      ) {
        return {
          nx: px >= sp.x ? 0.45 : -0.45,
          nz: 0.9,
          strength: 12.0,
          lift: 10.6,
        };
      }
    }

    return null;
  };

  level.consumeWorldAudioEvents = (px?: number, pz?: number) => {
    if (pendingAudioEvents.length === 0) return [];
    const out: Array<'cannon_fire' | 'cannon_boom'> = [];
    for (const ev of pendingAudioEvents) {
      if (px === undefined || pz === undefined || Math.hypot(px - ev.x, pz - ev.z) <= 68) {
        out.push(ev.kind);
      }
    }
    pendingAudioEvents.length = 0;
    return out;
  };

  level.dispose = () => {
    baseDispose();
    createdTextures.forEach((t) => t.dispose());
  };

  return level;
}
