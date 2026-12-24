import * as THREE from 'three';
import { createLevelBuildContext, type LevelBuildContext } from './levelBuilder.ts';
import type { StageLevel } from './levelTypes.ts';
import { getStageDef, type DifficultyId, type StageId } from './stages.ts';
import type { GameTextureSet } from './textures.ts';

interface GateVisualHandle {
  leftDoor: THREE.Object3D;
  rightDoor: THREE.Object3D;
  baseHalfSpan: number;
  openShift: number;
  padGlowMat?: THREE.MeshBasicMaterial;
}

interface CannonShot {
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
  barrelPivot: THREE.Group;
  muzzleFlash: THREE.Mesh;
  projMesh: THREE.Mesh;
  warnRing: THREE.Mesh;
  warnMat: THREE.MeshBasicMaterial;
  blastRing: THREE.Mesh;
  blastMat: THREE.MeshBasicMaterial;
  activeBlast: boolean;
  firedThisCycle: boolean;
  boomedThisCycle: boolean;
}

function makeTex(
  created: THREE.Texture[],
  size: number,
  rx: number,
  ry: number,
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
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  created.push(tex);
  return tex;
}

function makeWoodPlankTex(created: THREE.Texture[], rx = 2, ry = 5): THREE.CanvasTexture {
  return makeTex(created, 256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#7c4a26';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      const shade = 108 + ((y * 13) % 34);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.round(shade * 0.68)}, ${Math.round(shade * 0.36)})`;
      ctx.fillRect(0, y + 2, s, 28);
      ctx.fillStyle = '#472512';
      ctx.fillRect(0, y, s, 3);
      // Nail heads
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(16, y + 16, 3.2, 0, Math.PI * 2);
      ctx.arc(s - 16, y + 16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeStoneTileTex(created: THREE.Texture[], base = '#64748b', rx = 2, ry = 4): THREE.CanvasTexture {
  return makeTex(created, 256, rx, ry, (ctx, s) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const off = r % 2 === 1 ? 32 : 0;
        ctx.fillStyle = r % 2 === c % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.12)';
        ctx.fillRect(((c * 64 + off) % s) + 3, r * 64 + 3, 58, 58);
      }
    }
  });
}

function makeSnowTex(created: THREE.Texture[], rx = 2, ry = 4): THREE.CanvasTexture {
  return makeTex(created, 256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#e2f2ff';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(186,230,253,0.45)';
      ctx.beginPath();
      ctx.arc((i * 73) % s, (i * 119) % s, 6 + (i % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeForestDeckTex(created: THREE.Texture[], rx = 2, ry = 4): THREE.CanvasTexture {
  return makeTex(created, 256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(132,204,22,0.28)' : 'rgba(20,83,45,0.34)';
      ctx.fillRect((i * 47) % s, (i * 83) % s, 28, 12);
    }
    ctx.fillStyle = '#a16207';
    ctx.fillRect(0, 0, 14, s);
    ctx.fillRect(s - 14, 0, 14, s);
  });
}

function makeWindDeckTex(created: THREE.Texture[], rx = 2, ry = 4): THREE.CanvasTexture {
  return makeTex(created, 256, rx, ry, (ctx, s) => {
    ctx.fillStyle = '#0f3c5c';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(56,189,248,0.42)';
    ctx.lineWidth = 6;
    for (let y = 16; y < s; y += 64) {
      ctx.beginPath();
      ctx.moveTo(20, y + 26);
      ctx.lineTo(s / 2, y);
      ctx.lineTo(s - 20, y + 26);
      ctx.stroke();
    }
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 0, 12, s);
    ctx.fillRect(s - 12, 0, 12, s);
  });
}

function addBridgePiers(ctx: LevelBuildContext, x: number, topY: number, z: number, width: number, waterY: number): void {
  const mat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3418, roughness: 0.9 }));
  const h = Math.max(4, topY - waterY + 2);
  const geo = ctx.trackGeo(new THREE.CylinderGeometry(0.46, 0.54, h, 8));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(geo, mat);
    post.position.set(x + side * (width * 0.48), topY - h / 2, z);
    ctx.group.add(post);
  }
}

function addCoopPushGate(
  ctx: LevelBuildContext,
  gateMeshes: Map<string, GateVisualHandle>,
  pushPads: Array<{ gateId: string; x: number; z: number; radius: number }>,
  colliders: Array<{ gateId: string; z: number; halfWidth: number; halfDepth: number; height: number; yBase: number }>,
  gateId: string,
  z: number,
  yBase: number,
  width: number,
  accentHex: number
): void {
  const frameMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 }));
  const doorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.35,
      metalness: 0.25,
      emissive: accentHex,
      emissiveIntensity: 0.16,
    })
  );
  const stripeMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));

  const height = 5.4;
  const halfSpan = width * 0.5;
  const doorW = halfSpan - 0.15;

  // Frame posts + top crossbar
  const postGeo = ctx.trackGeo(new THREE.BoxGeometry(1.1, height + 1.4, 1.3));
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(postGeo, frameMat);
    p.position.set(s * (halfSpan + 0.55), yBase + (height + 1.4) / 2 - 0.2, z);
    p.castShadow = true;
    ctx.group.add(p);
  }
  const beam = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(width + 2.5, 0.9, 1.4)), frameMat);
  beam.position.set(0, yBase + height + 0.75, z);
  ctx.group.add(beam);

  // Two heavy sliding doors
  const doorGeo = ctx.trackGeo(new THREE.BoxGeometry(doorW, height, 0.9));
  const stripeGeo = ctx.trackGeo(new THREE.BoxGeometry(doorW - 0.4, 0.42, 0.98));

  const leftDoor = new THREE.Mesh(doorGeo, doorMat);
  leftDoor.position.set(-doorW / 2, yBase + height / 2, z);
  leftDoor.castShadow = true;
  const lStripe = new THREE.Mesh(stripeGeo, stripeMat);
  lStripe.position.set(0, -0.4, 0);
  leftDoor.add(lStripe);
  ctx.group.add(leftDoor);

  const rightDoor = new THREE.Mesh(doorGeo, doorMat);
  rightDoor.position.set(doorW / 2, yBase + height / 2, z);
  rightDoor.castShadow = true;
  const rStripe = new THREE.Mesh(stripeGeo, stripeMat);
  rStripe.position.set(0, -0.4, 0);
  rightDoor.add(rStripe);
  ctx.group.add(rightDoor);

  // Two cooperative pressure push pads right in front of the gate
  const padGlowMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const padRingGeo = ctx.trackGeo(new THREE.RingGeometry(1.1, 1.65, 24));
  const padDiscGeo = ctx.trackGeo(new THREE.CylinderGeometry(1.1, 1.18, 0.16, 18));
  const padDiscMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));

  const padOffsets = [-Math.min(3.1, width * 0.25), Math.min(3.1, width * 0.25)];
  for (const px of padOffsets) {
    const pz = z + 3.4;
    const disc = new THREE.Mesh(padDiscGeo, padDiscMat);
    disc.position.set(px, yBase + 0.08, pz);
    ctx.group.add(disc);
    const ring = new THREE.Mesh(padRingGeo, padGlowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(px, yBase + 0.17, pz);
    ctx.group.add(ring);
    pushPads.push({ gateId, x: px, z: pz, radius: 2.35 });
  }

  gateMeshes.set(gateId, {
    leftDoor,
    rightDoor,
    baseHalfSpan: doorW / 2,
    openShift: doorW * 0.94,
    padGlowMat,
  });
  colliders.push({
    gateId,
    z,
    halfWidth: halfSpan,
    halfDepth: 0.75,
    height,
    yBase,
  });
}

function addParabolicCannon(
  ctx: LevelBuildContext,
  shots: CannonShot[],
  created: THREE.Texture[],
  opts: {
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
    ballHex?: number;
  }
): void {
  const cannonGroup = new THREE.Group();
  cannonGroup.position.set(opts.fromX, opts.fromY, opts.fromZ);
  const stoneMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
  const brassMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.6 }));

  const base = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(1.4, 1.85, 1.4, 12)), stoneMat);
  base.position.y = 0.7;
  cannonGroup.add(base);

  const yaw = Math.atan2(opts.targetX - opts.fromX, opts.targetZ - opts.fromZ);
  cannonGroup.rotation.y = yaw;

  const barrelPivot = new THREE.Group();
  barrelPivot.position.set(0, 1.7, 0);
  const barrel = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.72, 0.92, 3.6, 12)), stoneMat);
  barrel.rotation.x = Math.PI * 0.32;
  barrel.position.set(0, 0.65, 1.3);
  barrelPivot.add(barrel);
  const ring = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(0.78, 0.14, 8, 16)), brassMat);
  ring.position.set(0, 1.65, 2.75);
  barrelPivot.add(ring);

  const muzzleFlash = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(1.15, 10, 8)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 }))
  );
  muzzleFlash.position.set(0, 1.9, 3.15);
  barrelPivot.add(muzzleFlash);
  cannonGroup.add(barrelPivot);
  ctx.group.add(cannonGroup);

  const projRadius = 1.05;
  const projMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.DodecahedronGeometry(projRadius, 1)),
    ctx.trackMat(new THREE.MeshStandardMaterial({ color: opts.ballHex ?? 0x57534e, roughness: 0.72 }))
  );
  projMesh.visible = false;
  projMesh.castShadow = true;
  ctx.group.add(projMesh);

  const radius = opts.radius ?? 3.6;
  const warnMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  const warnRing = new THREE.Mesh(ctx.trackGeo(new THREE.RingGeometry(radius * 0.68, radius, 28)), warnMat);
  warnRing.rotation.x = -Math.PI / 2;
  warnRing.position.set(opts.targetX, opts.targetY + 0.08, opts.targetZ);
  ctx.group.add(warnRing);

  const blastMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  const blastRing = new THREE.Mesh(ctx.trackGeo(new THREE.RingGeometry(0.4, radius * 1.15, 24)), blastMat);
  blastRing.rotation.x = -Math.PI / 2;
  blastRing.position.set(opts.targetX, opts.targetY + 0.14, opts.targetZ);
  ctx.group.add(blastRing);

  shots.push({
    fromX: opts.fromX,
    fromY: opts.fromY + 2.4,
    fromZ: opts.fromZ,
    targetX: opts.targetX,
    targetY: opts.targetY,
    targetZ: opts.targetZ,
    arcHeight: opts.arcHeight ?? 14,
    radius,
    period: opts.period,
    phase: opts.phase,
    barrelPivot,
    muzzleFlash,
    projMesh,
    warnRing,
    warnMat,
    blastRing,
    blastMat,
    activeBlast: false,
    firedThisCycle: false,
    boomedThisCycle: false,
  });
  void created;
}

function attachSharedBalloonExtras(
  ctx: LevelBuildContext,
  gateMeshes: Map<string, GateVisualHandle>,
  pushPads: Array<{ gateId: string; x: number; z: number; radius: number }>,
  colliders: Array<{ gateId: string; z: number; halfWidth: number; halfDepth: number; height: number; yBase: number }>,
  shots: CannonShot[],
  createdTextures: THREE.Texture[]
): StageLevel {
  const level = ctx.finalize(5.5);
  level.balloonGateMeshes = gateMeshes;
  level.balloonPushPads = pushPads;
  level.balloonGateColliders = colliders;

  const pendingAudio: Array<{ kind: 'cannon_fire' | 'cannon_boom'; x: number; z: number }> = [];
  const baseUpdate = level.update;
  const baseQueryHazards = level.queryHazards;
  const baseDispose = level.dispose;

  level.update = (time, dt) => {
    baseUpdate(time, dt);
    for (const s of shots) {
      const cycle = ((time + s.phase) % s.period + s.period) % s.period;
      const norm = cycle / s.period;
      if (norm < 0.15) {
        s.firedThisCycle = false;
        s.boomedThisCycle = false;
        s.activeBlast = false;
        s.projMesh.visible = false;
        s.warnMat.opacity = 0;
        s.blastMat.opacity = 0;
        (s.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
      } else if (norm < 0.72) {
        if (!s.firedThisCycle) {
          s.firedThisCycle = true;
          pendingAudio.push({ kind: 'cannon_fire', x: s.fromX, z: s.fromZ });
        }
        const f = (norm - 0.15) / 0.57;
        s.projMesh.visible = true;
        s.projMesh.position.set(
          THREE.MathUtils.lerp(s.fromX, s.targetX, f),
          THREE.MathUtils.lerp(s.fromY, s.targetY + 0.9, f) + Math.sin(f * Math.PI) * s.arcHeight,
          THREE.MathUtils.lerp(s.fromZ, s.targetZ, f)
        );
        s.projMesh.rotation.x += dt * 5.2;
        s.projMesh.rotation.z += dt * 4.1;
        s.warnMat.opacity = 0.25 + f * 0.65 + Math.sin(time * 24) * 0.12;
        const sc = 0.65 + f * 0.4;
        s.warnRing.scale.set(sc, sc, 1);
        s.blastMat.opacity = 0;
        (s.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - f * 9);
        s.barrelPivot.rotation.x = Math.max(0, 0.25 - f * 2) * 0.4;
      } else if (norm < 0.88) {
        if (!s.boomedThisCycle) {
          s.boomedThisCycle = true;
          pendingAudio.push({ kind: 'cannon_boom', x: s.targetX, z: s.targetZ });
        }
        const bf = (norm - 0.72) / 0.16;
        s.projMesh.visible = false;
        s.activeBlast = bf < 0.62;
        s.warnMat.opacity = 0;
        s.blastMat.opacity = (1 - bf) * 0.85;
        const bsc = 0.5 + bf * 1.15;
        s.blastRing.scale.set(bsc, bsc, 1);
        (s.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
      } else {
        s.projMesh.visible = false;
        s.activeBlast = false;
        s.warnMat.opacity = 0;
        s.blastMat.opacity = 0;
      }
    }
  };

  level.queryHazards = (px, py, pz, radius, height) => {
    const baseHit = baseQueryHazards(px, py, pz, radius, height);
    if (baseHit) return baseHit;
    for (const s of shots) {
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
          strength: 14.5,
          lift: 10.2,
        };
      }
    }
    return null;
  };

  level.consumeWorldAudioEvents = (px?: number, pz?: number) => {
    if (pendingAudio.length === 0) return [];
    const out: Array<'cannon_fire' | 'cannon_boom'> = [];
    for (const ev of pendingAudio) {
      if (px === undefined || pz === undefined || Math.hypot(px - ev.x, pz - ev.z) <= 72) {
        out.push(ev.kind);
      }
    }
    pendingAudio.length = 0;
    return out;
  };

  level.dispose = () => {
    baseDispose();
    createdTextures.forEach((t) => t.dispose());
  };

  return level;
}

function addStartFinishPodiums(
  ctx: LevelBuildContext,
  topMat: THREE.Material,
  trimMat: THREE.Material,
  finishZ: number,
  finishY: number
): void {
  ctx.addDeck('start_pad', 0, 0, 2, 18, 16, 1.4, topMat, trimMat, { addRails: true });
  ctx.addArch(0, 1.5, 0, 14, 7.6, trimMat, false);
  ctx.addDeck('finish_pad', 0, finishY, finishZ - 6, 20, 20, 1.6, ctx.mats.finishDeck, ctx.mats.gold, { addRails: true });
  ctx.addArch(0, finishZ, finishY, 15, 8.8, ctx.mats.gold, true);
}

/** 1) جسور خشبية ضيقة فوق الماء (Narrow wooden bridges over turquoise water) — 260m */
export function buildDpbBridges(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_bridges');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const woodMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeWoodPlankTex(created, 1, 6), roughness: 0.78 }));
  const wideWood = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeWoodPlankTex(created, 2, 4), roughness: 0.78 }));
  const trim = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));

  // Sparkling lagoon water plane
  const waterMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.18, roughness: 0.18, transparent: true, opacity: 0.88 }));
  const water = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(240, 420)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -10.5, -135);
  ctx.group.add(water);

  addStartFinishPodiums(ctx, wideWood, trim, def.finishZ, def.finishY);

  // Segment 1: Twin narrow parallel bridges (collaborate side-by-side!)
  ctx.addDeck('b1_l', -3.6, 0, -24, 3.6, 36, 0.9, woodMat, trim);
  ctx.addDeck('b1_r', 3.6, 0, -24, 3.6, 36, 0.9, woodMat, trim);
  addBridgePiers(ctx, -3.6, 0, -24, 3.6, -10.5);
  addBridgePiers(ctx, 3.6, 0, -24, 3.6, -10.5);
  ctx.addBonusCoin(0, 2.5, -24);

  // Island Rest 1 + Checkpoint
  ctx.addDeck('isl1', 0, 0, -52, 16, 18, 1.4, wideWood, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -52, 13, ctx.mats.emerald);

  // Segment 2: Swaying narrow plank + side bars
  ctx.addDeck('b2_a', 0, 0, -78, 5.2, 34, 0.9, woodMat, trim, { moveAxis: 'x', moveAmp: 2.8, moveSpeed: 0.8 });
  addBridgePiers(ctx, 0, 0, -96, 5.2, -10.5);
  ctx.addPendulum({ z: -78, pivotY: 11.5, armLength: 8.8, headRadius: 1.35, headWidth: 2.6, speed: 1.35 * diff.speedMult, deckY: 0 });
  ctx.addBonusCoin(0, 2.4, -78);

  // Segment 3: Staggered twin bridges with cross-gap + bounce pads
  ctx.addDeck('isl2', 0, 0.8, -108, 15, 16, 1.4, wideWood, ctx.mats.cyan);
  ctx.addCheckpoint(2, 0, 0.8, -108, 12, ctx.mats.cyan);
  ctx.addDeck('b3_l', -4.2, 1.0, -138, 3.4, 42, 0.9, woodMat, trim);
  ctx.addDeck('b3_r', 4.2, 1.0, -138, 3.4, 42, 0.9, woodMat, trim);
  ctx.addDeck('b3_mid', 0, 1.2, -138, 3.2, 8, 0.8, ctx.mats.gold, trim);
  ctx.addBarrier({ y: 2.4, z: -129, width: 3.4, height: 2.2, depth: 0.9, amp: 5.2, speed: 1.25 * diff.speedMult });
  ctx.addBarrier({ y: 2.4, z: -147, width: 3.4, height: 2.2, depth: 0.9, amp: 5.2, speed: 1.25 * diff.speedMult, phase: Math.PI });
  addBridgePiers(ctx, -4.2, 1.0, -138, 3.4, -10.5);
  addBridgePiers(ctx, 4.2, 1.0, -138, 3.4, -10.5);

  // Segment 4: Rising narrow timber sky-bridge + checkpoint
  ctx.addDeck('isl3', 0, 1.2, -172, 16, 16, 1.4, wideWood, ctx.mats.emerald);
  ctx.addCheckpoint(3, 0, 1.2, -172, 13, ctx.mats.emerald);
  ctx.addRamp('r4', 0, -192, 6.2, 24, 1.2, 4.0);
  ctx.addDeck('b4_a', -3.0, 4.0, -224, 3.3, 40, 0.9, woodMat, trim);
  ctx.addDeck('b4_b', 3.0, 4.0, -224, 3.3, 40, 0.9, woodMat, trim);
  ctx.addPendulum({ z: -218, pivotY: 15, armLength: 8.5, headRadius: 1.35, headWidth: 2.6, speed: 1.45 * diff.speedMult, deckY: 4.0 });
  ctx.addPendulum({ z: -234, pivotY: 15, armLength: 8.5, headRadius: 1.35, headWidth: 2.6, speed: 1.45 * diff.speedMult, phase: Math.PI, deckY: 4.0 });
  ctx.addBonusCoin(0, 6.3, -226);

  return attachSharedBalloonExtras(ctx, new Map(), [], [], [], created);
}

/** 2) ممرات دفع الحواجز بالتعاون (Cooperative barrier push alleys) — 260m */
export function buildDpbBarriers(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_barriers');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const stoneMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeStoneTileTex(created, '#475569', 3, 6), roughness: 0.72 }));
  const trim = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.4 }));
  const gateMeshes = new Map<string, GateVisualHandle>();
  const pushPads: Array<{ gateId: string; x: number; z: number; radius: number }> = [];
  const colliders: Array<{ gateId: string; z: number; halfWidth: number; halfDepth: number; height: number; yBase: number }> = [];

  addStartFinishPodiums(ctx, stoneMat, trim, def.finishZ, def.finishY);

  // Alley 1 + Gate 1
  ctx.addDeck('ba_1', 0, 0, -28, 16, 46, 1.4, stoneMat, trim, { addRails: true });
  ctx.addBarrier({ y: 1.4, z: -20, width: 5.5, height: 2.3, depth: 1.1, amp: 4.2, speed: 1.15 * diff.speedMult });
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'gate_1', -42, 0, 14.5, 0x0284c7);

  // Alley 2 + Checkpoint + Gate 2
  ctx.addDeck('ba_2', 0, 0, -78, 15, 56, 1.4, stoneMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -56, 13, ctx.mats.emerald);
  ctx.addSweeper({ y: 1.0, z: -76, radius: 6.2, speed: 1.15 * diff.speedMult, thickness: 0.8 });
  ctx.addBonusCoin(0, 2.5, -84);
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'gate_2', -98, 0, 13.5, 0xf59e0b);

  // Alley 3 (Moving bridge + Gate 3)
  ctx.addDeck('ba_3', 0, 0, -138, 14, 62, 1.4, stoneMat, ctx.mats.coral, { addRails: true });
  ctx.addCheckpoint(2, 0, 0, -114, 12, ctx.mats.coral);
  ctx.addBarrier({ y: 1.4, z: -130, width: 6.0, height: 2.4, depth: 1.1, amp: 3.6, speed: 1.3 * diff.speedMult });
  ctx.addBarrier({ y: 1.4, z: -146, width: 6.0, height: 2.4, depth: 1.1, amp: 3.6, speed: 1.3 * diff.speedMult, phase: Math.PI });
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'gate_3', -162, 0, 13.0, 0xec4899);

  // Alley 4 (Final sprint + Gate 4)
  ctx.addDeck('ba_4', 0, 0, -210, 15, 84, 1.4, stoneMat, ctx.mats.gold, { addRails: true });
  ctx.addCheckpoint(3, 0, 0, -178, 13, ctx.mats.gold);
  ctx.addDeck('ba_boost', 0, 0.08, -194, 7.5, 16, 0.25, ctx.mats.boost, ctx.mats.cyan, { isBoost: true, boostSpeed: 18 });
  ctx.addPendulum({ z: -212, pivotY: 12, armLength: 9.2, headRadius: 1.5, headWidth: 2.9, speed: 1.4 * diff.speedMult, deckY: 0 });
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'gate_4', -234, 0, 14.0, 0x10b981);

  return attachSharedBalloonExtras(ctx, gateMeshes, pushPads, colliders, [], created);
}

/** 3) وادي كرات الثلج العملاقة (Giant snowball valley) — 280m */
export function buildDpbSnowballs(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_snowballs');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const snowMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeSnowTex(created, 3, 7), roughness: 0.42 }));
  const iceTrim = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }));

  addStartFinishPodiums(ctx, snowMat, iceTrim, def.finishZ, def.finishY);

  // Slope 1: Wide downhill snow bowl with rolling snowballs
  ctx.addDeck('sn_1', 0, 0, -40, 18, 68, 1.5, snowMat, iceTrim, { addRails: true, isIce: true });
  ctx.addRollingBall({ startX: -5.5, startY: 2.0, startZ: -74, endX: -5.5, endY: 2.0, endZ: -8, radius: 2.0, speed: 0.52 * diff.speedMult, colorHex: 0xf8fafc });
  ctx.addRollingBall({ startX: 5.5, startY: 2.2, startZ: -74, endX: 5.5, endY: 2.2, endZ: -8, radius: 2.2, speed: 0.46 * diff.speedMult, phase: 0.45, colorHex: 0xe0f2fe });
  ctx.addBonusCoin(0, 2.4, -40);

  // Checkpoint 1 + Side alpine ledges
  ctx.addDeck('sn_cp1', 0, 0, -86, 18, 22, 1.5, snowMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -86, 14, ctx.mats.emerald);

  // Slope 2: Cross-lane avalanche
  ctx.addRamp('sn_r2', 0, -112, 17, 30, 0, 4.2, true);
  ctx.addDeck('sn_2', 0, 4.2, -148, 18, 46, 1.5, snowMat, iceTrim, { addRails: true });
  ctx.addRollingBall({ startX: 0, startY: 6.4, startZ: -170, endX: 0, endY: 2.2, endZ: -98, radius: 2.4, speed: 0.44 * diff.speedMult, colorHex: 0xf1f5f9 });
  ctx.addRollingBall({ startX: -6, startY: 6.0, startZ: -170, endX: -6, endY: 2.0, endZ: -102, radius: 1.9, speed: 0.56 * diff.speedMult, phase: 0.35, colorHex: 0xe0f2fe });
  ctx.addRollingBall({ startX: 6, startY: 6.0, startZ: -170, endX: 6, endY: 2.0, endZ: -102, radius: 1.9, speed: 0.58 * diff.speedMult, phase: 0.72, colorHex: 0xe0f2fe });

  // Checkpoint 2 + Final icy chute
  ctx.addDeck('sn_cp2', 0, 4.2, -184, 18, 22, 1.5, snowMat, ctx.mats.cyan, { addRails: true });
  ctx.addCheckpoint(2, 0, 4.2, -184, 14, ctx.mats.cyan);
  ctx.addDeck('sn_3', 0, 4.2, -234, 18, 82, 1.5, snowMat, iceTrim, { addRails: true, isIce: true });
  ctx.addRollingBall({ startX: -6.5, startY: 6.5, startZ: -272, endX: -6.5, endY: 6.5, endZ: -196, radius: 2.3, speed: 0.62 * diff.speedMult, colorHex: 0xf8fafc });
  ctx.addRollingBall({ startX: 0, startY: 6.8, startZ: -272, endX: 0, endY: 6.8, endZ: -196, radius: 2.5, speed: 0.5 * diff.speedMult, phase: 0.33, colorHex: 0xe0f2fe });
  ctx.addRollingBall({ startX: 6.5, startY: 6.5, startZ: -272, endX: 6.5, endY: 6.5, endZ: -196, radius: 2.3, speed: 0.64 * diff.speedMult, phase: 0.66, colorHex: 0xf8fafc });
  ctx.addBonusCoin(-4, 6.4, -235);
  ctx.addBonusCoin(4, 6.4, -235);

  return attachSharedBalloonExtras(ctx, new Map(), [], [], [], created);
}

/** 4) غابة الجذوع المتأرجحة (Swinging log forest) — 265m */
export function buildDpbLogs(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_logs');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const forestMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeForestDeckTex(created, 3, 7), roughness: 0.85 }));
  const barkTrim = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 }));

  // Instanced Redwood Pine trees framing the valley
  const trunkGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.85, 1.3, 18, 7));
  const trunkMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3418, roughness: 0.92 }));
  const leafGeo = ctx.trackGeo(new THREE.ConeGeometry(4.8, 13, 7));
  const leafMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 }));
  const treeCount = 44;
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (16 + (i % 5) * 4.5);
    const z = 8 - i * 6.2;
    const s = 0.85 + (i % 4) * 0.25;
    dummy.position.set(x, 6 * s - 2, z);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 15 * s - 2, z);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
  }
  ctx.group.add(trunks, leaves);

  addStartFinishPodiums(ctx, forestMat, barkTrim, def.finishZ, def.finishY);

  // Zone 1: Triple swinging log gantries
  ctx.addDeck('lg_1', 0, 0, -40, 14, 72, 1.4, forestMat, barkTrim, { addRails: true });
  ctx.addPendulum({ z: -20, pivotY: 12.2, armLength: 9.2, headRadius: 1.5, headWidth: 3.4, speed: 1.3 * diff.speedMult, deckY: 0 });
  ctx.addPendulum({ z: -38, pivotY: 12.2, armLength: 9.2, headRadius: 1.5, headWidth: 3.4, speed: 1.42 * diff.speedMult, phase: Math.PI * 0.8, deckY: 0 });
  ctx.addPendulum({ z: -56, pivotY: 12.2, armLength: 9.2, headRadius: 1.5, headWidth: 3.4, speed: 1.35 * diff.speedMult, phase: Math.PI * 0.35, deckY: 0 });

  ctx.addDeck('lg_cp1', 0, 0, -88, 16, 20, 1.4, forestMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -88, 13, ctx.mats.emerald);

  // Zone 2: Timber narrow bridge + spinning log sweeper
  ctx.addDeck('lg_2', 0, 0, -138, 12, 76, 1.3, forestMat, barkTrim);
  ctx.addSweeper({ y: 1.1, z: -120, radius: 5.5, speed: 1.2 * diff.speedMult, thickness: 0.9 });
  ctx.addPendulum({ z: -142, pivotY: 11.8, armLength: 8.8, headRadius: 1.4, headWidth: 3.2, speed: 1.5 * diff.speedMult, deckY: 0 });
  ctx.addSweeper({ y: 1.1, z: -162, radius: 5.5, speed: -1.3 * diff.speedMult, thickness: 0.9 });
  ctx.addBonusCoin(0, 2.5, -142);

  ctx.addDeck('lg_cp2', 0, 0, -186, 16, 18, 1.4, forestMat, ctx.mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0, -186, 13, ctx.mats.gold);

  // Zone 3: Rapid swinging gauntlet
  ctx.addDeck('lg_3', 0, 0, -228, 14, 66, 1.4, forestMat, barkTrim, { addRails: true });
  for (let i = 0; i < 4; i++) {
    ctx.addPendulum({
      z: -206 - i * 14,
      pivotY: 12.2,
      armLength: 9.1,
      headRadius: 1.45,
      headWidth: 3.2,
      speed: (1.42 + i * 0.08) * diff.speedMult,
      phase: i * 1.15,
      deckY: 0,
    });
  }

  return attachSharedBalloonExtras(ctx, new Map(), [], [], [], created);
}

/** 5) طريق الرياح والمراوح (Wind & fans highway) — 265m */
export function buildDpbWind(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_wind');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const windMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeWindDeckTex(created, 2, 7), roughness: 0.48 }));
  const brass = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.55 }));

  addStartFinishPodiums(ctx, windMat, brass, def.finishZ, def.finishY);

  // Sector 1: Alternating crosswinds
  ctx.addDeck('wd_1', 0, 0, -40, 16, 72, 1.4, windMat, brass);
  ctx.addFan({ x: 0, y: 2.2, z: -24, width: 16, length: 18, height: 6.5, forceX: 11.5 * diff.windMult, side: -1 });
  ctx.addFan({ x: 0, y: 2.2, z: -56, width: 16, length: 18, height: 6.5, forceX: -11.5 * diff.windMult, side: 1 });
  ctx.addBonusCoin(0, 2.5, -40);

  ctx.addDeck('wd_cp1', 0, 0, -88, 16, 18, 1.4, windMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -88, 13, ctx.mats.emerald);

  // Sector 2: Headwind + boost strip
  ctx.addDeck('wd_2', 0, 0, -138, 14, 80, 1.4, windMat, ctx.mats.cyan);
  ctx.addFan({ x: 0, y: 2.4, z: -120, width: 14, length: 24, height: 6.5, forceX: 13.5 * diff.windMult, forceZ: 4.0, side: -1 });
  ctx.addDeck('wd_boost1', 0, 0.08, -138, 6.5, 16, 0.25, ctx.mats.boost, brass, { isBoost: true, boostSpeed: 19 });
  ctx.addFan({ x: 0, y: 2.4, z: -158, width: 14, length: 22, height: 6.5, forceX: -13.5 * diff.windMult, forceZ: 3.5, side: 1 });

  ctx.addDeck('wd_cp2', 0, 0, -188, 16, 18, 1.4, windMat, ctx.mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0, -188, 13, ctx.mats.gold);

  // Sector 3: Double gust corridor with moving barriers
  ctx.addDeck('wd_3', 0, 0, -230, 15, 68, 1.4, windMat, brass);
  ctx.addFan({ x: 0, y: 2.5, z: -214, width: 15, length: 20, height: 6.8, forceX: 14.5 * diff.windMult, side: -1 });
  ctx.addBarrier({ y: 1.4, z: -228, width: 4.5, height: 2.3, depth: 1.0, amp: 4.2, speed: 1.2 * diff.speedMult });
  ctx.addFan({ x: 0, y: 2.5, z: -244, width: 15, length: 20, height: 6.8, forceX: -14.5 * diff.windMult, side: 1 });

  return attachSharedBalloonExtras(ctx, new Map(), [], [], [], created);
}

/** 6) ساحة مدافع الحجارة (Stone cannon arena) — 265m */
export function buildDpbCannons(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_cannons');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const shots: CannonShot[] = [];
  const canyonMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeStoneTileTex(created, '#b45309', 3, 7), roughness: 0.82 }));
  const rimMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));

  addStartFinishPodiums(ctx, canyonMat, rimMat, def.finishZ, def.finishY);

  ctx.addDeck('cn_1', 0, 0, -40, 18, 72, 1.5, canyonMat, rimMat, { addRails: true });
  ctx.addDeck('cn_cp1', 0, 0, -88, 18, 18, 1.5, canyonMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -88, 14, ctx.mats.emerald);

  ctx.addDeck('cn_2', 0, 0, -138, 18, 82, 1.5, canyonMat, rimMat, { addRails: true });
  ctx.addDeck('cn_cp2', 0, 0, -190, 18, 18, 1.5, canyonMat, ctx.mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0, -190, 14, ctx.mats.gold);

  ctx.addDeck('cn_3', 0, 0, -230, 18, 66, 1.5, canyonMat, rimMat, { addRails: true });

  const targets: Array<{ side: -1 | 1; tx: number; tz: number; phase: number; period: number }> = [
    { side: -1, tx: -3.5, tz: -20, phase: 0.2, period: 4.0 },
    { side: 1, tx: 3.5, tz: -36, phase: 1.5, period: 4.0 },
    { side: -1, tx: 0, tz: -56, phase: 2.7, period: 3.8 },
    { side: 1, tx: -4.2, tz: -112, phase: 0.4, period: 3.6 },
    { side: -1, tx: 4.2, tz: -126, phase: 1.8, period: 3.6 },
    { side: 1, tx: 0, tz: -144, phase: 2.9, period: 3.5 },
    { side: -1, tx: -3.2, tz: -162, phase: 0.9, period: 3.6 },
    { side: 1, tx: 3.2, tz: -210, phase: 0.3, period: 3.3 },
    { side: -1, tx: -2.5, tz: -228, phase: 1.6, period: 3.3 },
    { side: 1, tx: 0, tz: -246, phase: 2.5, period: 3.2 },
  ];
  for (const t of targets) {
    addParabolicCannon(ctx, shots, created, {
      fromX: t.side * 15,
      fromY: 1.5,
      fromZ: t.tz + 2,
      targetX: t.tx,
      targetY: 0,
      targetZ: t.tz,
      period: t.period / diff.speedMult,
      phase: t.phase,
      radius: 3.7,
    });
  }
  ctx.addBonusCoin(0, 2.5, -138);

  return attachSharedBalloonExtras(ctx, new Map(), [], [], shots, created);
}

/** 7) التحدي النهائي للبالون (Final epic gauntlet combining all obstacles!) — 325m */
export function buildDpbFinal(scene: THREE.Scene, textures: GameTextureSet, difficulty: DifficultyId): StageLevel {
  const def = getStageDef('dpb_final');
  const diff = { speedMult: difficulty === 'easy' ? 0.8 : difficulty === 'hard' ? 1.2 : 1, vanishDelayMult: 1, windMult: 1, knockMult: 1, timeMult: 1, lives: 3, id: difficulty, nameAr: '', color: '' };
  const ctx = createLevelBuildContext(scene, textures, def, diff);
  const created: THREE.Texture[] = [];
  const shots: CannonShot[] = [];
  const gateMeshes = new Map<string, GateVisualHandle>();
  const pushPads: Array<{ gateId: string; x: number; z: number; radius: number }> = [];
  const colliders: Array<{ gateId: string; z: number; halfWidth: number; halfDepth: number; height: number; yBase: number }> = [];

  const woodMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeWoodPlankTex(created, 1, 5), roughness: 0.72 }));
  const stoneMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeStoneTileTex(created, '#334155', 3, 6), roughness: 0.65 }));
  const snowMat = ctx.trackMat(new THREE.MeshStandardMaterial({ map: makeSnowTex(created, 3, 5), roughness: 0.4 }));
  const goldTrim = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6 }));

  addStartFinishPodiums(ctx, stoneMat, goldTrim, def.finishZ, def.finishY);

  // Stage A: Twin narrow bridges + swinging logs
  ctx.addDeck('fn_b1', -3.8, 0, -28, 3.6, 44, 0.9, woodMat, goldTrim);
  ctx.addDeck('fn_b2', 3.8, 0, -28, 3.6, 44, 0.9, woodMat, goldTrim);
  ctx.addPendulum({ z: -30, pivotY: 12, armLength: 9.0, headRadius: 1.45, headWidth: 3.0, speed: 1.4 * diff.speedMult, deckY: 0 });
  ctx.addDeck('fn_cp1', 0, 0, -58, 17, 18, 1.5, stoneMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(1, 0, 0, -58, 13, ctx.mats.emerald);

  // Stage B: Cooperative Gate 1 + Snowball lane
  ctx.addDeck('fn_snow', 0, 0, -104, 17, 74, 1.5, snowMat, ctx.mats.cyan, { addRails: true });
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'final_gate_1', -78, 0, 15.5, 0xa855f7);
  ctx.addRollingBall({ startX: -5, startY: 2.1, startZ: -138, endX: -5, endY: 2.1, endZ: -86, radius: 2.1, speed: 0.56 * diff.speedMult, colorHex: 0xf8fafc });
  ctx.addRollingBall({ startX: 5, startY: 2.1, startZ: -138, endX: 5, endY: 2.1, endZ: -86, radius: 2.1, speed: 0.52 * diff.speedMult, phase: 0.5, colorHex: 0xe0f2fe });

  ctx.addDeck('fn_cp2', 0, 0, -152, 17, 18, 1.5, stoneMat, ctx.mats.gold, { addRails: true });
  ctx.addCheckpoint(2, 0, 0, -152, 13, ctx.mats.gold);

  // Stage C: Rising wind highway
  ctx.addRamp('fn_ramp', 0, -176, 15, 28, 0, 4.0);
  ctx.addDeck('fn_wind', 0, 4.0, -216, 15, 56, 1.5, stoneMat, ctx.mats.coral);
  ctx.addFan({ x: 0, y: 6.2, z: -204, width: 15, length: 22, height: 6.5, forceX: 13.5 * diff.windMult, side: -1 });
  ctx.addFan({ x: 0, y: 6.2, z: -230, width: 15, length: 22, height: 6.5, forceX: -13.5 * diff.windMult, side: 1 });

  ctx.addDeck('fn_cp3', 0, 4.0, -252, 17, 18, 1.5, stoneMat, ctx.mats.emerald, { addRails: true });
  ctx.addCheckpoint(3, 0, 4.0, -252, 13, ctx.mats.emerald);

  // Stage D: Cannon bombardment + final coop gate
  ctx.addDeck('fn_can', 0, 4.0, -288, 18, 56, 1.5, stoneMat, goldTrim, { addRails: true });
  addParabolicCannon(ctx, shots, created, { fromX: -15, fromY: 5.5, fromZ: -268, targetX: -3.2, targetY: 4.0, targetZ: -272, period: 3.4 / diff.speedMult, phase: 0.2, ballHex: 0xef4444 });
  addParabolicCannon(ctx, shots, created, { fromX: 15, fromY: 5.5, fromZ: -286, targetX: 3.2, targetY: 4.0, targetZ: -288, period: 3.4 / diff.speedMult, phase: 1.7, ballHex: 0xf97316 });
  addCoopPushGate(ctx, gateMeshes, pushPads, colliders, 'final_gate_2', -306, 4.0, 16, 0xec4899);
  ctx.addBonusCoin(0, 6.6, -278);

  return attachSharedBalloonExtras(ctx, gateMeshes, pushPads, colliders, shots, created);
}

export function buildSharedBalloonStage(
  stageId: StageId,
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  switch (stageId) {
    case 'dpb_bridges':
      return buildDpbBridges(scene, textures, difficulty);
    case 'dpb_barriers':
      return buildDpbBarriers(scene, textures, difficulty);
    case 'dpb_snowballs':
      return buildDpbSnowballs(scene, textures, difficulty);
    case 'dpb_logs':
      return buildDpbLogs(scene, textures, difficulty);
    case 'dpb_wind':
      return buildDpbWind(scene, textures, difficulty);
    case 'dpb_cannons':
      return buildDpbCannons(scene, textures, difficulty);
    case 'dpb_final':
    default:
      return buildDpbFinal(scene, textures, difficulty);
  }
}
