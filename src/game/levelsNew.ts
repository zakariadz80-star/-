import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type {
  MansionDoor,
  MansionHidingZone,
  MansionKeyItem,
  MansionMonster,
  SlideSpikeBand,
  StageLevel,
} from './levelTypes.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

/* -------------------------------------------------------------------------- */
/* Stage 9: سباق البالون المجنون (Crazy Balloon Water Slide)                   */
/* -------------------------------------------------------------------------- */

function makeBalloonProp(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();

  // Giant striped coral & gold vinyl balloon
  const coralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xbe123c,
      emissiveIntensity: 0.14,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  const goldStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.28,
    })
  );
  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.08,
    })
  );

  const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.15, 22, 16)), coralMat);
  body.scale.set(1.02, 0.94, 1.18);
  body.castShadow = true;
  g.add(body);

  // Decorative bright stripes around balloon belly
  const stripeGeo = trackGeo(new THREE.TorusGeometry(2.04, 0.14, 8, 28));
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(stripeGeo, i === 1 ? whiteMat : goldStripeMat);
    s.rotation.y = (i * Math.PI) / 3;
    s.scale.set(1.02, 0.95, 1.16);
    g.add(s);
  }

  // Wide funny rear nozzle cone (air-puff blasts backward from +Z!)
  const nozzle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.68, 0.92, 14)), goldStripeMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, -0.05, 2.75);
  g.add(nozzle);

  const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.11, 8, 18)), whiteMat);
  rim.position.set(0, -0.05, 3.16);
  g.add(rim);

  // 4 side grab handles / rings for the 4 heroes
  const handleGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.075, 6, 12));
  const gripSpots: [number, number, number][] = [
    [-2.05, -0.45, -0.75],
    [2.05, -0.45, -0.75],
    [-2.05, -0.45, 0.85],
    [2.05, -0.45, 0.85],
  ];
  for (const [hx, hy, hz] of gripSpots) {
    const h = new THREE.Mesh(handleGeo, goldStripeMat);
    h.position.set(hx, hy, hz);
    h.rotation.y = Math.PI / 2;
    g.add(h);
  }

  // Tiny cheerful crest tuft on top
  const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 10, 8)), whiteMat);
  cap.position.set(0, 2.02, -0.2);
  g.add(cap);

  return g;
}

export function buildBalloonSlide(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('balloon_slide');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const startZ = def.startZ; // 2
  const finishZ = def.finishZ; // -116
  const totalLen = startZ - finishZ; // 118
  const halfWidth = 4.95;

  const slideCenterAt = (z: number): { x: number; y: number; halfWidth: number } => {
    const t = THREE.MathUtils.clamp((startZ - z) / totalLen, 0, 1);
    const x = Math.sin(t * Math.PI * 3.0) * 5.2;
    const y = def.startY + (def.finishY - def.startY) * t;
    return { x, y, halfWidth };
  };

  // Glossy turquoise waterslide material with subtle cyan emissive sheen
  const waterMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.16,
    })
  );
  const waterFoamMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const wallMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.22,
      metalness: 0.15,
    })
  );
  const stripeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.3,
      metalness: 0.12,
    })
  );
  const spikeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xdc2626,
      emissiveIntensity: 0.2,
      roughness: 0.22,
      metalness: 0.85,
    })
  );

  // Start launch platform
  ctx.addDeck('bs_start', 0, def.startY, startZ + 1.8, 12.5, 9, 1.2, ctx.mats.deckRoyal, stripeMat, {
    addRails: true,
  });

  // Curved downhill trough segments + collision decks + foam lines + rail walls
  const slideSpikes: SlideSpikeBand[] = [];
  const foamStrips: THREE.Mesh[] = [];
  const segCount = 30;
  const segStep = totalLen / segCount;

  const railWallGeo = ctx.trackGeo(new THREE.BoxGeometry(0.65, 1.35, segStep + 1.3));
  const capRailGeo = ctx.trackGeo(new THREE.BoxGeometry(0.76, 0.28, segStep + 1.3));
  const foamGeo = ctx.trackGeo(new THREE.PlaneGeometry(1.15, segStep * 0.72));
  const spikeGeo = ctx.trackGeo(new THREE.ConeGeometry(0.46, 1.35, 8));

  const spikePositions: { x: number; y: number; z: number; rotZ: number }[] = [];

  for (let i = 0; i < segCount; i++) {
    const zMid = startZ - (i + 0.5) * segStep;
    const zPrev = startZ - i * segStep;
    const zNext = startZ - (i + 1) * segStep;
    const cMid = slideCenterAt(zMid);
    const cPrev = slideCenterAt(zPrev);
    const cNext = slideCenterAt(zNext);
    const dx = cNext.x - cPrev.x;
    const yaw = Math.atan2(-dx, segStep);

    // Wide flat-topped collision platform so player never drops between segments
    ctx.addDeck(
      `bs_seg_${i}`,
      cMid.x,
      cMid.y,
      zMid,
      halfWidth * 2 + 1.8,
      segStep + 2.8,
      0.9,
      waterMat,
      wallMat,
      { isIce: true }
    );

    // Side curved trough walls + yellow safety caps
    const wallGroup = new THREE.Group();
    wallGroup.position.set(cMid.x, cMid.y, zMid);
    wallGroup.rotation.y = yaw;
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(railWallGeo, i % 2 === 0 ? wallMat : ctx.mats.cyan);
      w.position.set(side * (halfWidth + 0.3), 0.55, 0);
      w.rotation.z = side * -0.18;
      wallGroup.add(w);

      const cap = new THREE.Mesh(capRailGeo, i % 2 === 0 ? stripeMat : ctx.mats.coral);
      cap.position.set(side * (halfWidth + 0.44), 1.24, 0);
      wallGroup.add(cap);
    }
    ctx.group.add(wallGroup);

    // Animated white water shimmer streaks along the slide center
    const foam = new THREE.Mesh(foamGeo, waterFoamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = yaw;
    foam.position.set(cMid.x + (i % 2 === 0 ? -1.4 : 1.4), cMid.y + 0.08, zMid);
    ctx.group.add(foam);
    foamStrips.push(foam);

    // Dangerous spikes along both outer edges (skip first & last 2 segments for fair start/finish!)
    if (i >= 2 && i <= segCount - 3) {
      slideSpikes.push({
        x: cMid.x,
        y: cMid.y,
        z: zMid,
        halfWidth: halfWidth - 0.65,
      });
      for (const side of [-1, 1]) {
        for (const offset of [-segStep * 0.25, segStep * 0.25]) {
          const sz = zMid + offset;
          const sc = slideCenterAt(sz);
          spikePositions.push({
            x: sc.x + side * (halfWidth - 0.38),
            y: sc.y + 0.62,
            z: sz,
            rotZ: side * 0.72,
          });
        }
      }
    }

    // Floating stars / bonus coins on alternating racing curves
    if (i === 5 || i === 11 || i === 17 || i === 23) {
      const coinOff = i % 2 === 0 ? -2.0 : 2.0;
      ctx.addBonusCoin(cMid.x + coinOff, cMid.y + 1.45, zMid);
    }
  }

  // Single InstancedMesh for ALL cartoon spikes (1 draw call on Android!)
  const dummy = new THREE.Object3D();
  const spikeInst = new THREE.InstancedMesh(spikeGeo, spikeMat, spikePositions.length);
  spikePositions.forEach((sp, idx) => {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, 0, sp.rotZ);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    spikeInst.setMatrixAt(idx, dummy.matrix);
  });
  spikeInst.instanceMatrix.needsUpdate = true;
  ctx.group.add(spikeInst);

  // Festive arches & 2 checkpoints
  const cp1C = slideCenterAt(-38);
  ctx.addCheckpoint(1, cp1C.x, cp1C.y, -38, halfWidth * 2 + 1.2, ctx.mats.coral);
  const cp2C = slideCenterAt(-76);
  ctx.addCheckpoint(2, cp2C.x, cp2C.y, -76, halfWidth * 2 + 1.2, stripeMat);

  // Tropical finish splash pool deck + celebration arch
  const finC = slideCenterAt(finishZ);
  ctx.addDeck(
    'bs_finish_pool',
    finC.x,
    finC.y - 0.1,
    finishZ - 7,
    22,
    18,
    1.2,
    ctx.mats.finishDeck,
    ctx.mats.gold,
    { addRails: true }
  );
  const poolDisc = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(8.2, 8.6, 0.2, 28)),
    waterMat
  );
  poolDisc.position.set(finC.x, finC.y + 0.04, finishZ - 6.5);
  ctx.group.add(poolDisc);
  ctx.addArch(finC.x, finishZ, finC.y, 13.5, 6.2, ctx.mats.gold, true);

  // Cheerful palm trees flanking the waterslide
  const trunkMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
  const leafMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }));
  const trunkGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 7.2, 7));
  const leafGeo = ctx.trackGeo(new THREE.ConeGeometry(0.85, 3.6, 5));
  for (let z = -6; z >= -110; z -= 16) {
    const c = slideCenterAt(z);
    for (const side of [-1, 1]) {
      const palm = new THREE.Group();
      palm.position.set(c.x + side * (halfWidth + 5.8 + (Math.abs(z) % 4)), c.y - 1.2, z);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 3.2;
      trunk.rotation.z = side * -0.16;
      palm.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(leafGeo, leafMat);
        frond.position.set(side * 0.55, 6.6, 0);
        frond.rotation.z = Math.PI * 0.36;
        frond.rotation.y = (f / 5) * Math.PI * 2;
        palm.add(frond);
      }
      ctx.group.add(palm);
    }
  }

  // Hot-air festival balloons & bright fluffy clouds overhead
  ctx.addClouds(
    [
      [-22, 16, -24, 1.35],
      [24, 18, -48, 1.25],
      [-20, 14, -84, 1.3],
      [22, 15, -108, 1.15],
    ],
    0xe0f2fe
  );
  ctx.addBalloons([
    [-16, 12, -16],
    [16, 14, -62],
    [-15, 10, -96],
  ]);

  // Animate water foam sliding downhill
  ctx.animCallbacks.push((time) => {
    for (let i = 0; i < foamStrips.length; i++) {
      const f = foamStrips[i];
      const pulse = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(time * 9.5 + i * 0.9));
      f.scale.y = 0.85 + pulse * 0.35;
    }
  });

  // Shared giant 3D balloon prop (attached/moved dynamically by QafzatGameEngine!)
  const balloonMesh = makeBalloonProp(ctx.trackGeo, ctx.trackMat);
  balloonMesh.position.set(0, def.startY + 2.3, startZ);
  ctx.group.add(balloonMesh);

  const stageLevel = ctx.finalize();
  stageLevel.balloonMesh = balloonMesh;
  stageLevel.slideCenterAt = slideCenterAt;
  stageLevel.slideSpikes = slideSpikes;
  return stageLevel;
}

/* -------------------------------------------------------------------------- */
/* Stage 10: الهروب من قصر الوحوش (Escape from Monster Mansion)                */
/* -------------------------------------------------------------------------- */

function makeGoldenKey(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  goldMat: THREE.Material,
  glowMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.13, 8, 18)), goldMat);
  ring.position.set(0, 0.42, 0);
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 8)), goldMat);
  shaft.position.set(0, -0.35, 0);
  const tooth1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.12)), goldMat);
  tooth1.position.set(0.18, -0.62, 0);
  const tooth2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.14, 0.12)), goldMat);
  tooth2.position.set(0.14, -0.82, 0);
  const halo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.75, 0.92, 22)), glowMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(0, -1.35, 0);
  g.add(ring, shaft, tooth1, tooth2, halo);
  return g;
}

function makeMonsterMesh(
  bodyHex: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { mesh: THREE.Group; coneMesh: THREE.Mesh; coneMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.72, metalness: 0.06 })
  );
  const hornMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.42, metalness: 0.08 })
  );
  const eyeWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x09090b }));
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );

  // Goofy chunky fuzzy body
  const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.15, 16, 14)), bodyMat);
  torso.position.y = 1.45;
  torso.scale.set(1.05, 1.18, 0.95);
  torso.castShadow = true;
  g.add(torso);

  // Curved cute horns
  const hornGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.72, 7));
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, hornMat);
    horn.position.set(side * 0.62, 2.55, 0.1);
    horn.rotation.z = side * -0.45;
    g.add(horn);

    // Big goofy glowing eyes
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 10, 8)), eyeWhiteMat);
    eye.position.set(side * 0.36, 1.85, -0.96);
    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 8)), pupilMat);
    pupil.position.set(side * 0.36, 1.85, -1.16);
    g.add(eye, pupil);

    // Stubby side arms
    const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.7, 4, 8)), bodyMat);
    arm.position.set(side * 1.15, 1.35, -0.2);
    arm.rotation.z = side * 0.55;
    arm.rotation.x = 0.5;
    g.add(arm);
  }

  // Handheld brass lantern hanging forward (-Z direction is monster front!)
  const lantern = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), lanternMat);
  lantern.position.set(1.05, 1.15, -1.15);
  g.add(lantern);

  // Visible floor sight cone showing detection danger area!
  const coneMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const coneMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(7.2, 18, Math.PI * 0.28, Math.PI * 0.44)),
    coneMat
  );
  coneMesh.rotation.x = -Math.PI / 2;
  // CircleGeometry points +Y before rotateX(-PI/2) -> maps to -Z! Center sector along +Y -> -Z!
  coneMesh.position.set(0, 0.12, 0);
  g.add(coneMesh);

  return { mesh: g, coneMesh, coneMat };
}

export function buildMonsterMansion(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('monster_mansion');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const floorW = 36;
  const wallH = 9.2;
  const zFront = 10;
  const zBack = -96;
  const zMid = (zFront + zBack) / 2;
  const totalLen = zFront - zBack; // 106

  // Checkered haunted mansion marble floor
  const marbleMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.finishChecker,
      color: 0xc4b5fd,
      roughness: 0.28,
      metalness: 0.16,
    })
  );
  const wallStoneMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x261c46,
      roughness: 0.82,
      metalness: 0.1,
    })
  );
  const woodMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const velvetMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9f1239,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const emeraldGlowMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const moonGlassMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const sconceGlowMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  const keyGlowMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    })
  );

  // Main continuous marble floor slab
  ctx.addDeck('mm_floor', 0, 0, zMid, floorW, totalLen, 1.4, marbleMat, ctx.mats.navy);

  // Royal velvet carpet runner guiding player forward
  const carpet = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(5.2, 0.06, totalLen - 10)),
    velvetMat
  );
  carpet.position.set(0, 0.04, zMid);
  ctx.group.add(carpet);

  // Side outer walls
  const sideWallGeo = ctx.trackGeo(new THREE.BoxGeometry(1.4, wallH, totalLen));
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(sideWallGeo, wallStoneMat);
    w.position.set(side * (floorW / 2 + 0.5), wallH / 2, zMid);
    w.receiveShadow = true;
    ctx.group.add(w);
  }
  // Back wall behind Exit + Front wall behind spawn
  const endWallGeo = ctx.trackGeo(new THREE.BoxGeometry(floorW + 2.4, wallH, 1.4));
  const frontWall = new THREE.Mesh(endWallGeo, wallStoneMat);
  frontWall.position.set(0, wallH / 2, zFront + 0.4);
  const backWall = new THREE.Mesh(endWallGeo, wallStoneMat);
  backWall.position.set(0, wallH / 2, zBack - 0.4);
  ctx.group.add(frontWall, backWall);

  // Vaulted wooden ceiling beams & tall moonlit arched windows + warm sconces
  const beamGeo = ctx.trackGeo(new THREE.BoxGeometry(floorW, 0.75, 0.9));
  const winGeo = ctx.trackGeo(new THREE.PlaneGeometry(2.8, 5.2));
  const sconceGeo = ctx.trackGeo(new THREE.OctahedronGeometry(0.32, 0));
  for (let z = 4; z >= -88; z -= 14) {
    const beam = new THREE.Mesh(beamGeo, woodMat);
    beam.position.set(0, wallH - 0.3, z);
    ctx.group.add(beam);

    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(winGeo, moonGlassMat);
      win.position.set(side * (floorW / 2 - 0.28), 4.8, z);
      win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      ctx.group.add(win);

      const sconce = new THREE.Mesh(sconceGeo, sconceGlowMat);
      sconce.position.set(side * (floorW / 2 - 0.55), 3.6, z + 6);
      ctx.group.add(sconce);
    }
  }

  // Hiding spots (Wardrobes + Velvet Armchairs) with clear emerald stealth floor rings!
  const mansionHidingZones: MansionHidingZone[] = [];
  const hideRingGeo = ctx.trackGeo(new THREE.RingGeometry(1.9, 2.25, 22));
  const addHidingWardrobe = (x: number, z: number, labelAr: string) => {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    const box = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.6, 4.0, 1.5)), woodMat);
    box.position.y = 2.0;
    box.castShadow = true;
    const crown = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.9, 0.35, 1.7)), ctx.mats.gold);
    crown.position.y = 4.1;
    const handleL = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), ctx.mats.gold);
    handleL.position.set(-0.22, 1.9, 0.8);
    const handleR = handleL.clone();
    handleR.position.x = 0.22;
    const ring = new THREE.Mesh(hideRingGeo, emeraldGlowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.08, 0.65);
    wg.add(box, crown, handleL, handleR, ring);
    ctx.group.add(wg);
    mansionHidingZones.push({ x, z: z + 0.65, radius: 2.35, labelAr });
  };
  const addHidingArmchair = (x: number, z: number, labelAr: string) => {
    const ag = new THREE.Group();
    ag.position.set(x, 0, z);
    const seat = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.1, 0.9, 1.8)), velvetMat);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.1, 2.2, 0.55)), velvetMat);
    back.position.set(0, 1.4, -0.65);
    const trim = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.2, 0.2, 0.6)), ctx.mats.gold);
    trim.position.set(0, 2.52, -0.65);
    const ring = new THREE.Mesh(hideRingGeo, emeraldGlowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.08, 0.45);
    ag.add(seat, back, trim, ring);
    ctx.group.add(ag);
    mansionHidingZones.push({ x, z: z + 0.45, radius: 2.25, labelAr });
  };

  // Place hiding spots in every room
  addHidingWardrobe(-10.5, -6, 'خزانة');
  addHidingArmchair(10.2, -10, 'كرسي مخملي');
  addHidingWardrobe(-5.2, -26, 'خزانة');
  addHidingArmchair(5.5, -34, 'كرسي مخملي');
  addHidingWardrobe(-12.0, -48, 'خزانة');
  addHidingArmchair(11.8, -50, 'كرسي مخملي');
  addHidingWardrobe(9.8, -68, 'خزانة');

  // Library bookshelves framing the middle puzzle room
  const shelfGeo = ctx.trackGeo(new THREE.BoxGeometry(1.2, 4.8, 7.2));
  const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed];
  for (const [bx, bz] of [
    [-14.8, -28],
    [14.8, -28],
    [-14.8, -40],
    [14.8, -40],
  ] as [number, number][]) {
    const shelf = new THREE.Mesh(shelfGeo, woodMat);
    shelf.position.set(bx, 2.4, bz);
    shelf.castShadow = true;
    ctx.group.add(shelf);
    for (let r = 0; r < 3; r++) {
      const strip = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(1.32, 0.65, 6.2)),
        ctx.trackMat(new THREE.MeshStandardMaterial({ color: bookColors[(r + Math.abs(bz)) % bookColors.length], roughness: 0.7 }))
      );
      strip.position.set(bx, 1.3 + r * 1.35, bz);
      ctx.group.add(strip);
    }
  }

  // Partition wall across the Hall of Doors (z = -56) with 3 arched doors!
  const mansionDoors: MansionDoor[] = [];
  const wallSegPositions: [number, number][] = [
    [-15.2, 5.6],
    [-4.8, 4.6],
    [4.8, 4.6],
    [15.2, 5.6],
  ];
  for (const [wx, ww] of wallSegPositions) {
    const seg = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(ww, wallH, 1.2)), wallStoneMat);
    seg.position.set(wx, wallH / 2, -56);
    ctx.group.add(seg);
  }
  // Lintel beam above doors
  const lintel = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(floorW, 3.6, 1.25)), wallStoneMat);
  lintel.position.set(0, wallH - 1.8, -56);
  ctx.group.add(lintel);

  const addChoiceDoor = (id: string, x: number, isTrap: boolean) => {
    const dg = new THREE.Group();
    dg.position.set(x, 0, -56);
    const frame = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(4.8, 5.8, 1.45)), ctx.mats.gold);
    frame.position.y = 2.9;
    const panelColor = isTrap ? 0x6b21a8 : 0x059669;
    const glowMat = ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color: isTrap ? 0xc026d3 : 0x34d399,
        transparent: true,
        opacity: isTrap ? 0.55 : 0.42,
      })
    );
    const panelMat = ctx.trackMat(
      new THREE.MeshStandardMaterial({
        color: panelColor,
        roughness: 0.48,
        metalness: 0.25,
      })
    );
    const panel = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(4.0, 5.2, 0.36)), panelMat);
    panel.position.y = 2.6;
    const emblem = new THREE.Mesh(
      ctx.trackGeo(isTrap ? new THREE.OctahedronGeometry(0.5, 0) : new THREE.TorusGeometry(0.52, 0.14, 6, 16)),
      glowMat
    );
    emblem.position.set(0, 3.2, 0.38);
    // Open the real passage slightly visually so players can read the subtle clue!
    dg.add(frame, emblem);
    if (isTrap) dg.add(panel);
    ctx.group.add(dg);
    mansionDoors.push({ id, x, z: -56, width: 4.5, isTrap, doorGroup: dg, glowMat });
  };

  addChoiceDoor('door_left', -9.8, true);
  addChoiceDoor('door_center', 0, false);
  addChoiceDoor('door_right', 9.8, true);

  // Grand Locked Exit Gate at z = -88 (requires 3/3 Golden Keys!)
  const exitGroup = new THREE.Group();
  exitGroup.position.set(0, 0, -88);
  const exitFrameL = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.1, 6.8, 1.6)), ctx.mats.gold);
  exitFrameL.position.set(-4.2, 3.4, 0);
  const exitFrameR = exitFrameL.clone();
  exitFrameR.position.x = 4.2;
  const exitTop = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(9.6, 1.2, 1.6)), ctx.mats.gold);
  exitTop.position.set(0, 6.6, 0);
  const exitGlowMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd92652,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const exitBarrier = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(7.6, 6.2)), exitGlowMat);
  exitBarrier.position.set(0, 3.1, 0);

  // 3 floating lock gems above exit door that light emerald as keys are collected
  const lockOrbs: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const om = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const orb = new THREE.Mesh(ctx.trackGeo(new THREE.OctahedronGeometry(0.42, 0)), om);
    orb.position.set((i - 1) * 1.9, 7.6, 0.55);
    exitGroup.add(orb);
    lockOrbs.push(om);
  }
  exitGroup.add(exitFrameL, exitFrameR, exitTop, exitBarrier);
  ctx.group.add(exitGroup);
  mansionDoors.push({
    id: 'exit_gate',
    x: 0,
    z: -88,
    width: 8.4,
    isTrap: false,
    isExit: true,
    opened: false,
    doorGroup: exitGroup,
    glowMat: exitGlowMat,
    lockOrbs,
  });

  // Checkpoints inside mansion
  ctx.addCheckpoint(1, 0, 0, -20, 12, ctx.mats.purple);
  ctx.addCheckpoint(2, 0, 0, -60, 12, ctx.mats.emerald);

  // 3 Floating Golden Puzzle Keys
  const mansionKeys: MansionKeyItem[] = [];
  const keyCoords: { id: string; x: number; z: number }[] = [
    { id: 'key_west', x: -10.4, z: -30 },
    { id: 'key_east', x: 10.4, z: -39 },
    { id: 'key_north', x: -9.5, z: -70 },
  ];
  for (const k of keyCoords) {
    const km = makeGoldenKey(ctx.trackGeo, ctx.mats.gold, keyGlowMat);
    km.position.set(k.x, 1.5, k.z);
    ctx.group.add(km);
    mansionKeys.push({ id: k.id, mesh: km, x: k.x, y: 1.5, z: k.z, collected: false });
  }

  // Bonus stars for brave explorers
  ctx.addBonusCoin(0, 1.3, -12);
  ctx.addBonusCoin(0, 1.3, -36);
  ctx.addBonusCoin(0, 1.3, -78);

  // 3 Goofy Patrolling 3D Cartoon Monsters (deterministic waypoints via `time`!)
  const monsterDefs: { color: number; waypoints: [number, number][]; speed: number }[] = [
    {
      color: 0x7c3aed,
      waypoints: [
        [-9.5, -18],
        [9.5, -18],
        [9.5, -34],
        [-9.5, -34],
      ],
      speed: 3.1 * diff.speedMult,
    },
    {
      color: 0x0d9488,
      waypoints: [
        [10.0, -45],
        [-10.0, -45],
      ],
      speed: 3.6 * diff.speedMult,
    },
    {
      color: 0x4f46e5,
      waypoints: [
        [-10.5, -66],
        [10.5, -66],
        [10.5, -80],
        [-10.5, -80],
      ],
      speed: 3.4 * diff.speedMult,
    },
  ];
  const mansionMonsters: MansionMonster[] = monsterDefs.map((md) => {
    const built = makeMonsterMesh(md.color, ctx.trackGeo, ctx.trackMat);
    built.mesh.position.set(md.waypoints[0][0], 0, md.waypoints[0][1]);
    ctx.group.add(built.mesh);
    return {
      mesh: built.mesh,
      coneMesh: built.coneMesh,
      coneMat: built.coneMat,
      waypoints: md.waypoints,
      speed: md.speed,
      sightDist: 7.0,
      sightCos: Math.cos(Math.PI * 0.25),
      x: md.waypoints[0][0],
      z: md.waypoints[0][1],
      yaw: 0,
      alert: false,
    };
  });

  // Update loop for floating keys & deterministic patrolling monsters
  ctx.animCallbacks.push((time) => {
    for (let i = 0; i < mansionKeys.length; i++) {
      const k = mansionKeys[i];
      if (!k.collected) {
        k.mesh.rotation.y = time * 2.2 + i;
        k.mesh.position.y = k.y + Math.sin(time * 2.8 + i) * 0.22;
      }
    }

    for (let mi = 0; mi < mansionMonsters.length; mi++) {
      const m = mansionMonsters[mi];
      const wps = m.waypoints;
      // Compute total loop perimeter for smooth deterministic movement across Online/LAN
      const segLens: number[] = [];
      let total = 0;
      for (let i = 0; i < wps.length; i++) {
        const a = wps[i];
        const b = wps[(i + 1) % wps.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segLens.push(l);
        total += l;
      }
      const dist = ((time * m.speed + mi * 6.5) % total + total) % total;
      let acc = 0;
      let sx = wps[0][0];
      let sz = wps[0][1];
      let dirX = 0;
      let dirZ = -1;
      for (let i = 0; i < wps.length; i++) {
        const l = segLens[i] || 1;
        if (dist <= acc + l || i === wps.length - 1) {
          const t = (dist - acc) / l;
          const a = wps[i];
          const b = wps[(i + 1) % wps.length];
          sx = THREE.MathUtils.lerp(a[0], b[0], t);
          sz = THREE.MathUtils.lerp(a[1], b[1], t);
          dirX = (b[0] - a[0]) / l;
          dirZ = (b[1] - a[1]) / l;
          break;
        }
        acc += l;
      }
      m.x = sx;
      m.z = sz;
      m.yaw = Math.atan2(-dirX, -dirZ);
      m.mesh.position.set(sx, Math.abs(Math.sin(time * 5.2 + mi)) * 0.14, sz);
      m.mesh.rotation.y = m.yaw;
      m.coneMat.color.setHex(m.alert ? 0xef4444 : 0xfbbf24);
      m.coneMat.opacity = m.alert ? 0.42 : 0.24;
    }
  });

  const collectMansionKeyById = (keyId: string): boolean => {
    const key = mansionKeys.find((k) => k.id === keyId);
    if (!key || key.collected) return false;
    key.collected = true;
    key.mesh.visible = false;
    const collectedCount = mansionKeys.filter((k) => k.collected).length;
    const exitDoor = mansionDoors.find((d) => d.isExit);
    if (exitDoor?.lockOrbs) {
      exitDoor.lockOrbs.forEach((om, idx) => {
        om.color.setHex(idx < collectedCount ? 0x10b981 : 0xef4444);
      });
    }
    if (collectedCount >= mansionKeys.length) {
      unlockMansionExit();
    }
    return true;
  };

  const unlockMansionExit = (): void => {
    const exitDoor = mansionDoors.find((d) => d.isExit);
    if (!exitDoor || exitDoor.opened) return;
    exitDoor.opened = true;
    if (exitDoor.glowMat) {
      exitDoor.glowMat.color.setHex(0x10b981);
      exitDoor.glowMat.opacity = 0.22;
    }
  };

  const stageLevel = ctx.finalize();
  stageLevel.mansionKeys = mansionKeys;
  stageLevel.mansionHidingZones = mansionHidingZones;
  stageLevel.mansionMonsters = mansionMonsters;
  stageLevel.mansionDoors = mansionDoors;
  stageLevel.collectMansionKeyById = collectMansionKeyById;
  stageLevel.unlockMansionExit = unlockMansionExit;

  // Extend resetDynamicState so restarts reset keys & exit locks!
  const origReset = stageLevel.resetDynamicState;
  stageLevel.resetDynamicState = () => {
    origReset();
    for (const k of mansionKeys) {
      k.collected = false;
      k.mesh.visible = true;
    }
    for (const m of mansionMonsters) m.alert = false;
    const exitDoor = mansionDoors.find((d) => d.isExit);
    if (exitDoor) {
      exitDoor.opened = false;
      if (exitDoor.glowMat) {
        exitDoor.glowMat.color.setHex(0xd92652);
        exitDoor.glowMat.opacity = 0.65;
      }
      if (exitDoor.lockOrbs) {
        exitDoor.lockOrbs.forEach((om) => om.color.setHex(0xef4444));
      }
    }
  };

  return stageLevel;
}
