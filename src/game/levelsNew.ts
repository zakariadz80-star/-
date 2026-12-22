import * as THREE from 'three';
import type { GameTextureSet } from './textures.ts';
import { getDifficultyConfig, getStageDef, type DifficultyId } from './stages.ts';
import type {
  MansionDoor,
  MansionHidingZone,
  MansionKeyItem,
  MansionMonster,
  MansionSwitch,
  MansionWall,
  PlatformSurface,
  SlideSpikeBand,
  StageLevel,
} from './levelTypes.ts';
import { buildStageWorldScenery } from './worldScenery.ts';
import { createLevelBuildContext } from './levelBuilder.ts';

// =====================================================================
// STAGE 9: سباق البالون المجنون (Crazy Balloon Water Slide — 206m Extended!)
// =====================================================================
export function buildBalloonSlide(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('balloon_slide');
  const diff = getDifficultyConfig(difficulty);
  const group = new THREE.Group();
  const scenery = buildStageWorldScenery(def.id);
  group.add(scenery.group);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Vibrant Fall-Guys tropical slide path: 206m curving downhill adventure!
  const slideCenterAt = (z: number): { x: number; y: number; halfWidth: number } => {
    const clampedZ = Math.max(-216, Math.min(8, z));
    const t = (2 - clampedZ) / 210; // 0 at start, ~1 at finish lagoon
    const x =
      Math.sin(t * Math.PI * 3.1) * 5.8 +
      Math.sin(t * Math.PI * 6.2) * 1.45;
    const y = -t * 12.6;
    const halfWidth = 7.4 - Math.sin(t * Math.PI * 2.0) * 0.65;
    return { x, y, halfWidth };
  };

  // Bright turquoise flowing water slide surface with glossy white foam rails
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.24,
      map: textures.iceDeck,
      roughness: 0.14,
      metalness: 0.22,
    })
  );
  const rimColors = [0xff4d6d, 0xffd166, 0x34d399, 0xa855f7];
  const rimMats = rimColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.12 }))
  );
  const spikeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff3b6b,
      emissive: 0xe11d48,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const spikeTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.22,
    })
  );

  const slideSpikes: SlideSpikeBand[] = [];
  const platforms: PlatformSurface[] = [];
  const segCount = 62;
  const segLen = 3.7;
  const spikeConeGeo = trackGeo(new THREE.ConeGeometry(0.45, 1.55, 6));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 2.2, 6));

  for (let i = 0; i < segCount; i++) {
    const z = 5 - i * segLen;
    const c = slideCenterAt(z);
    const cNext = slideCenterAt(z - segLen);
    const w = c.halfWidth * 2;
    const dx = cNext.x - c.x;
    const dy = cNext.y - c.y;
    const yaw = Math.atan2(dx, -segLen);
    const pitch = Math.atan2(dy, segLen);

    const deckGeo = trackGeo(new THREE.BoxGeometry(w, 0.9, segLen + 0.85));
    const deck = new THREE.Mesh(deckGeo, waterMat);
    deck.position.set(c.x, c.y - 0.45, z);
    deck.rotation.set(pitch, yaw, 0);
    deck.receiveShadow = true;
    group.add(deck);

    // Colorful alternating bumper side rails!
    const railMat = rimMats[Math.floor(i / 2) % rimMats.length];
    const railGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.55, segLen + 0.7));
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(c.x + side * (c.halfWidth + 0.4), c.y + 0.45, z);
      rail.rotation.set(pitch, yaw, 0);
      group.add(rail);
    }

    // Scenic glowing festival arches every 7 segments
    if (i > 0 && i % 7 === 0 && i < segCount - 4) {
      const archMat = rimMats[(i / 7) % rimMats.length | 0];
      const archGeo = trackGeo(new THREE.TorusGeometry(c.halfWidth + 0.9, 0.58, 8, 22, Math.PI));
      const arch = new THREE.Mesh(archGeo, archMat);
      arch.position.set(c.x, c.y + 0.4, z);
      arch.rotation.y = yaw;
      group.add(arch);
    }

    // Supporting pillars underneath so slide looks engineered above the tropical lagoon
    if (i % 6 === 0) {
      for (const side of [-1, 1]) {
        const pillarH = Math.max(4, c.y + 18);
        const pMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.55, 0.75, pillarH, 8)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }))
        );
        pMesh.position.set(c.x + side * (c.halfWidth - 1.2), c.y - pillarH / 2 - 0.6, z);
        group.add(pMesh);
      }
    }

    // Dangerous cartoon spikes lining the outer slide rims after start zone!
    if (i >= 4 && i <= segCount - 4) {
      const addLeft = i % 2 === 0;
      const addRight = i % 2 === 1 || i % 5 === 0;
      const sides = [
        ...(addLeft ? [-1] : []),
        ...(addRight ? [1] : []),
      ];
      for (const side of sides) {
        const sp = new THREE.Group();
        const cone = new THREE.Mesh(spikeConeGeo, spikeMat);
        cone.position.y = 0.78;
        sp.add(cone);
        const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 6, 6)), spikeTipMat);
        tip.position.y = 1.5;
        sp.add(tip);
        sp.position.set(c.x + side * (c.halfWidth - 0.75), c.y, z);
        sp.rotation.z = side * -0.35;
        group.add(sp);
      }
      if (i % 2 === 0) {
        slideSpikes.push({ x: c.x, y: c.y, z, halfWidth: c.halfWidth - 1.1 });
      }
    }

    // Mid-slide water speed buoy gates
    if (i === 18 || i === 36 || i === 50) {
      const buoyGroup = new THREE.Group();
      const postL = new THREE.Mesh(postGeo, rimMats[1]);
      postL.position.set(-c.halfWidth * 0.42, 1.1, 0);
      const postR = new THREE.Mesh(postGeo, rimMats[1]);
      postR.position.set(c.halfWidth * 0.42, 1.1, 0);
      buoyGroup.add(postL, postR);
      buoyGroup.position.set(c.x, c.y, z);
      group.add(buoyGroup);
    }

    platforms.push({
      id: `slide_${i}`,
      mesh: deck,
      x: c.x,
      y: c.y,
      z,
      width: w,
      length: segLen + 1.0,
      thickness: 0.9,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: c.x,
      baseY: c.y,
      baseZ: z,
      isIce: true,
    });
  }

  // Grand Lagoon Splash Finish Pool & Crown Arch!
  const finC = slideCenterAt(-206);
  const finGeo = trackGeo(new THREE.BoxGeometry(24, 1.8, 22));
  const finDeck = new THREE.Mesh(
    finGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.finishChecker,
        roughness: 0.35,
        metalness: 0.12,
      })
    )
  );
  finDeck.position.set(finC.x, finC.y - 0.9, -208);
  group.add(finDeck);
  const finPlatform: PlatformSurface = {
    id: 'slide_finish',
    mesh: finDeck,
    x: finC.x,
    y: finC.y,
    z: -208,
    width: 24,
    length: 22,
    thickness: 1.8,
    vx: 0,
    vy: 0,
    vz: 0,
    baseX: finC.x,
    baseY: finC.y,
    baseZ: -208,
  };
  platforms.push(finPlatform);

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.22,
    })
  );
  const finArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(9.6, 0.85, 10, 28, Math.PI)), goldMat);
  finArch.position.set(finC.x, finC.y + 0.5, -206);
  group.add(finArch);

  // Giant Vibrant Hot-Air Balloon held by players!
  const balloonMesh = new THREE.Group();
  const balShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(2.5, 22, 18)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff4d6d,
        emissive: 0xe11d48,
        emissiveIntensity: 0.22,
        roughness: 0.26,
        metalness: 0.08,
      })
    )
  );
  balShell.position.y = 4.2;
  balShell.scale.set(1.06, 1.16, 1.06);
  balloonMesh.add(balShell);

  // Bright colorful stripes wrapping the balloon
  const balBandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.3 }));
  const balBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.24, 8, 28)), balBandMat);
  balBand.rotation.x = Math.PI / 2;
  balBand.position.y = 4.2;
  balloonMesh.add(balBand);

  const basketRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.45, 0.16, 8, 20)), goldMat);
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.y = 1.65;
  balloonMesh.add(basketRim);

  const ropeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  for (let r = 0; r < 4; r++) {
    const ang = (r * Math.PI) / 2 + Math.PI / 4;
    const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.5, 5)), ropeMat);
    rope.position.set(Math.cos(ang) * 1.15, 2.6, Math.sin(ang) * 1.15);
    rope.rotation.z = Math.cos(ang) * 0.24;
    rope.rotation.x = -Math.sin(ang) * 0.24;
    balloonMesh.add(rope);
  }
  balloonMesh.position.set(0, 0, def.startZ);
  group.add(balloonMesh);

  // Secret floating golden stars down the slide curve!
  const coinGeo = trackGeo(new THREE.OctahedronGeometry(0.75, 0));
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      metalness: 0.8,
      roughness: 0.16,
    })
  );
  const bonusCoins = [-28, -56, -86, -118, -148, -178].map((cz, i) => {
    const c = slideCenterAt(cz);
    const cg = new THREE.Group();
    const cm = new THREE.Mesh(coinGeo, coinMat);
    cg.add(cm);
    const offsetX = i % 2 === 0 ? -2.4 : 2.4;
    cg.position.set(c.x + offsetX, c.y + 1.9, cz);
    group.add(cg);
    return { mesh: cg, x: c.x + offsetX, y: c.y + 1.9, z: cz, collected: false };
  });

  // 3 Checkpoints along the giant slide
  const checkpoints = [-58, -116, -168].map((cz, idx) => {
    const c = slideCenterAt(cz);
    return {
      index: idx + 1,
      zTrigger: cz,
      yTrigger: c.y - 4,
      spawnX: c.x,
      spawnY: c.y + 1.0,
      spawnZ: cz,
      activated: false,
    };
  });

  // Interactive Glowing Water-Jet Boost Strips along the slide curve
  const boostMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x34d399,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.25,
    })
  );
  const boostZones = [-24, -64, -124, -162].map((bz, idx) => {
    const c = slideCenterAt(bz);
    const cNext = slideCenterAt(bz - 3.5);
    const yaw = Math.atan2(cNext.x - c.x, -3.5);
    const pitch = Math.atan2(cNext.y - c.y, 3.5);
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.18, 6.2)), boostMat);
    strip.position.set(c.x, c.y + 0.08, bz);
    strip.rotation.set(pitch, yaw, 0);
    group.add(strip);
    const bp: PlatformSurface = {
      id: `slide_boost_${idx}`,
      mesh: strip,
      x: c.x,
      y: c.y + 0.1,
      z: bz,
      width: 5.6,
      length: 6.2,
      thickness: 0.18,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: c.x,
      baseY: c.y + 0.1,
      baseZ: bz,
      isIce: true,
      isBoost: true,
      boostSpeed: 20,
    };
    platforms.push(bp);
    return bp;
  });

  // Bouncy Water Jump Ramps (launch players cleanly into the air over spikes & foam buoys!)
  const jumpPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const jumpPadRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff4d6d, roughness: 0.28 })
  );
  const jumpPads = [-90, -152].map((jz, idx) => {
    const c = slideCenterAt(jz);
    const jg = new THREE.Group();
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.36, 4.4)), jumpPadMat);
    pad.position.y = 0.16;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.3, 0.2, 8, 20)), jumpPadRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.32;
    jg.add(pad, rim);
    jg.position.set(c.x, c.y, jz);
    group.add(jg);
    const jp: PlatformSurface = {
      id: `slide_jump_${idx}`,
      mesh: pad,
      x: c.x,
      y: c.y + 0.16,
      z: jz,
      width: 5.8,
      length: 4.4,
      thickness: 0.36,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: c.x,
      baseY: c.y + 0.16,
      baseZ: jz,
      isBounce: true,
      bounceVelocity: 13.5,
    };
    platforms.push(jp);
    return jp;
  });

  // Moving Swinging Foam Buoy Bumpers sliding left-to-right across the water slide
  const buoyBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 0.22,
      roughness: 0.3,
    })
  );
  const buoyRingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.28 })
  );
  const movingBuoys = [-38, -74, -108, -142, -172].map((bz, idx) => {
    const c = slideCenterAt(bz);
    const bg = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.35, 2.2, 12)), buoyBodyMat);
    body.position.y = 1.1;
    const stripe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.22, 0.24, 8, 16)), buoyRingMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 1.1;
    bg.add(body, stripe);
    bg.position.set(c.x, c.y, bz);
    group.add(bg);
    return {
      mesh: bg,
      centerX: c.x,
      y: c.y,
      z: bz,
      amp: Math.max(2.6, c.halfWidth - 2.3),
      speed: (1.25 + (idx % 2) * 0.25) * diff.speedMult,
      phase: idx * 1.4,
      radius: 1.35,
      x: c.x,
    };
  });

  scene.add(group);

  return {
    def,
    group,
    platforms,
    pendulums: [],
    sweepers: [],
    barriers: [],
    fans: [],
    balls: [],
    meteors: [],
    fireColumns: [],
    bonusCoins,
    checkpoints,
    finishZ: def.finishZ,
    finishY: finC.y,
    startZ: def.startZ,
    startY: def.startY,
    balloonMesh,
    slideCenterAt,
    slideSpikes,
    update(time: number) {
      scenery.update(time);
      textures.iceDeck.offset.y = (time * 0.65) % 1;
      for (let i = 0; i < bonusCoins.length; i++) {
        const c = bonusCoins[i];
        if (!c.collected) {
          c.mesh.rotation.y = time * 2.6 + i;
          c.mesh.position.y = c.y + Math.sin(time * 3.1 + i) * 0.25;
        }
      }
      for (let i = 0; i < movingBuoys.length; i++) {
        const b = movingBuoys[i];
        b.x = b.centerX + Math.sin(time * b.speed + b.phase) * b.amp;
        b.mesh.position.set(b.x, b.y + Math.sin(time * 4.5 + i) * 0.14, b.z);
        b.mesh.rotation.y = time * 1.6 + i;
      }
      boostMat.emissiveIntensity = 0.55 + 0.28 * Math.sin(time * 6.5);
      jumpPadMat.emissiveIntensity = 0.52 + 0.32 * Math.sin(time * 7.2);
      if (balloonMesh) {
        balloonMesh.rotation.z = Math.sin(time * 2.4) * 0.05;
        balloonMesh.rotation.x = Math.cos(time * 1.9) * 0.04;
      }
      // Subtle difficulty-aware visual pulse on spikes
      spikeMat.emissiveIntensity = 0.25 + 0.18 * Math.sin(time * 5 * diff.speedMult);
    },
    queryGround(px: number, py: number, pz: number) {
      if (pz <= -198 && py >= finC.y - 1.2 && py <= finC.y + 0.85) {
        return { topY: finC.y, platform: finPlatform };
      }
      const c = slideCenterAt(pz);
      if (Math.abs(px - c.x) <= c.halfWidth + 1.8 && py >= c.y - 1.2 && py <= c.y + 0.85) {
        // Return bouncy water jump ramp first so players soar cleanly over obstacles!
        for (const jp of jumpPads) {
          if (Math.abs(px - jp.x) <= jp.width * 0.58 && Math.abs(pz - jp.z) <= jp.length * 0.58) {
            return { topY: c.y, platform: jp };
          }
        }
        // Return matching water-jet boost pad when sliding directly across it
        for (const bp of boostZones) {
          if (Math.abs(px - bp.x) <= bp.width * 0.55 && Math.abs(pz - bp.z) <= bp.length * 0.55) {
            return { topY: c.y, platform: bp };
          }
        }
        return { topY: c.y, platform: platforms[0] };
      }
      return null;
    },
    notifyPlatformStep() {
      // no vanish tiles
    },
    queryHazards(px: number, py: number, pz: number, radius: number) {
      for (const b of movingBuoys) {
        if (Math.abs(py - b.y) > 2.8) continue;
        const dx = px - b.x;
        const dz = pz - b.z;
        const dist = Math.hypot(dx, dz);
        if (dist < b.radius + radius + 0.45) {
          const nx = dist > 0.05 ? dx / dist : 1;
          const nz = dist > 0.05 ? dz / dist : 0.3;
          return { nx, nz, strength: 10.5, lift: 3.2 };
        }
      }
      return null;
    },
    queryWind() {
      return { fx: 0, fz: 0 };
    },
    queryBonusCoins(px: number, py: number, pz: number, radius: number) {
      let count = 0;
      for (const c of bonusCoins) {
        if (c.collected) continue;
        if (Math.hypot(px - c.x, py + 0.8 - c.y, pz - c.z) < radius + 1.7) {
          c.collected = true;
          c.mesh.visible = false;
          count++;
        }
      }
      return count;
    },
    activateCheckpoint(index: number) {
      const cp = checkpoints.find((c) => c.index === index);
      if (cp) cp.activated = true;
    },
    resetDynamicState() {
      textures.iceDeck.offset.set(0, 0);
      for (const c of bonusCoins) {
        c.collected = false;
        c.mesh.visible = true;
      }
      for (const cp of checkpoints) cp.activated = false;
      if (balloonMesh) balloonMesh.position.set(0, 0, def.startZ);
    },
    getWeatherVisibilityFactor() {
      return 1;
    },
    dispose() {
      textures.iceDeck.offset.set(0, 0);
      scene.remove(group);
      scenery.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

// =====================================================================
// STAGE 10: الهروب من قصر الوحوش (MASSIVE 2-FLOOR HAUNTED MANSION!)
// Grand Foyer + Haunted Library + Banquet Hall + Upper Mezzanine Gallery +
// Skybridge + 2 Floor Switches + 4 Golden Keys + 4 AI Chasing Cartoon Monsters!
// =====================================================================
export function buildMonsterMansion(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('monster_mansion');
  const diff = getDifficultyConfig(difficulty);
  const group = new THREE.Group();
  const scenery = buildStageWorldScenery(def.id);
  group.add(scenery.group);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Rich warm-spooky Pixar/Luigi's-Mansion cartoon palette (bright, readable, charming!)
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5b3b6e,
      roughness: 0.56,
      metalness: 0.08,
      map: textures.trackAlt,
    })
  );
  const upperFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6d3b47,
      roughness: 0.52,
      metalness: 0.06,
      bumpMap: textures.tileBump,
      bumpScale: 0.04,
    })
  );
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85, metalness: 0 })
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x43326b,
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  const trimWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.62, metalness: 0.1 })
  );
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55, metalness: 0.12 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      metalness: 0.78,
      roughness: 0.2,
    })
  );
  const windowGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc4b5fd })
  );
  const hideRingMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
  );
  const chandelierGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );

  const platforms: PlatformSurface[] = [];
  const mansionWalls: MansionWall[] = [];

  const addSurface = (
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    len: number,
    thickness: number,
    mat: THREE.Material,
    extra?: Partial<PlatformSurface>
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, thickness, len)), mat);
    mesh.position.set(x, y - thickness / 2, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    const plat: PlatformSurface = {
      id,
      mesh,
      x,
      y,
      z,
      width: w,
      length: len,
      thickness,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: x,
      baseY: y,
      baseZ: z,
      ...extra,
    };
    platforms.push(plat);
    return plat;
  };

  const addWall = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    mesh.position.set(x, y + h / 2, z);
    group.add(mesh);
    mansionWalls.push({ x, y, z, width: w, height: h, depth: d });
    return mesh;
  };

  const addRampSurface = (
    id: string,
    x: number,
    zCenter: number,
    w: number,
    len: number,
    startY: number,
    endY: number
  ) => {
    const dy = endY - startY;
    const hyp = Math.hypot(len, dy);
    const angle = Math.atan2(dy, len);
    const geo = trackGeo(new THREE.BoxGeometry(w, 0.55, hyp));
    const mesh = new THREE.Mesh(geo, trimWoodMat);
    mesh.position.set(x, (startY + endY) / 2 - 0.275, zCenter);
    mesh.rotation.x = angle;
    group.add(mesh);

    // Side banisters
    for (const side of [-1, 1]) {
      const ban = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 1.15, hyp)), railMat);
      ban.position.set(x + side * (w / 2 - 0.15), (startY + endY) / 2 + 0.55, zCenter);
      ban.rotation.x = angle;
      group.add(ban);
    }

    platforms.push({
      id,
      mesh,
      x,
      y: Math.max(startY, endY),
      z: zCenter,
      width: w,
      length: len,
      thickness: 0.55,
      vx: 0,
      vy: 0,
      vz: 0,
      baseX: x,
      baseY: (startY + endY) / 2,
      baseZ: zCenter,
      isRamp: true,
      slopeStartY: startY,
      slopeEndY: endY,
    });
  };

  const mansionW = 54;
  const mansionLen = 152;
  const upperY = 5.4;

  // ====== GROUND FLOOR (y = 0): Grand Foyer + Library + Dining + Choice Hall + Escape Vault ======
  addSurface('mansion_ground', 0, 0, -64, mansionW, mansionLen, 1.6, floorMat);

  // Plush Royal Red Runner Carpet straight down the Grand Foyer
  const carpet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.06, 134)), carpetMat);
  carpet.position.set(0, 0.03, -64);
  group.add(carpet);

  // ====== EXTERIOR SOLID WALLS (Tall 12.5m Gothic Cartoon Walls!) ======
  addWall(-mansionW / 2, 0, -64, 1.6, 12.8, mansionLen);
  addWall(mansionW / 2, 0, -64, 1.6, 12.8, mansionLen);
  addWall(0, 0, 12.5, mansionW + 1.6, 12.8, 1.6);
  // Rear wall with doorway cutout at Exit Gate (x = -5..5 at z = -132)
  addWall(-16.5, 0, -132, 23, 12.8, 1.6);
  addWall(16.5, 0, -132, 23, 12.8, 1.6);
  addWall(0, 6.4, -132, 11, 6.4, 1.6);

  // Illuminated Gothic arched windows lining both tall mansion walls
  const winGeo = trackGeo(new THREE.BoxGeometry(0.25, 4.8, 2.8));
  for (let wz = -6; wz >= -120; wz -= 18) {
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(winGeo, windowGlowMat);
      win.position.set(side * (mansionW / 2 - 0.86), 8.2, wz);
      group.add(win);
      // Warm stone column
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 12.2, 8)), trimWoodMat);
      col.position.set(side * (mansionW / 2 - 1.2), 6.1, wz + 9);
      group.add(col);
    }
  }

  // Interior wing divider walls with wide open arched doorways
  // Foyer / Mid Hall divider at z = -22 (leaves center x=-9..9 open + outer stair entries!)
  addWall(-12.5, 0, -22, 6, 5.2, 1.2);
  addWall(12.5, 0, -22, 6, 5.2, 1.2);

  // Library (West) & Dining (East) side divider walls
  addWall(-11.5, 0, -52, 1.2, 5.2, 24);
  addWall(11.5, 0, -52, 1.2, 5.2, 24);

  // Choice Door Hall wall at z = -82 (with 4 doors across width!)
  addWall(-23.5, 0, -82, 7.5, 5.2, 1.2);
  addWall(-12.0, 0, -82, 5.5, 5.2, 1.2);
  addWall(0, 0, -82, 6.2, 5.2, 1.2);
  addWall(12.0, 0, -82, 5.5, 5.2, 1.2);
  addWall(23.5, 0, -82, 7.5, 5.2, 1.2);

  // ====== UPPER FLOOR MEZZANINE GALLERY (y = 5.4) ======
  // Left & Right Grand Staircase Ramps climbing smoothly from ground (z = -24, y = 0) up to y = 5.4 (z = -46)
  addRampSurface('stair_west_up', -21.5, -35, 6.2, 22, 0, upperY);
  addRampSurface('stair_east_up', 21.5, -35, 6.2, 22, 0, upperY);

  // Left Upper Wing: Portrait Gallery (z = -46 to -92)
  addSurface('upper_west', -21.5, upperY, -69, 10.6, 46, 0.7, upperFloorMat);
  // Right Upper Wing: Clockwork Attic Wing (z = -46 to -92)
  addSurface('upper_east', 21.5, upperY, -69, 10.6, 46, 0.7, upperFloorMat);
  // Grand Upper Skybridge crossing directly over the center hall (flush & slightly raised to prevent Z-fighting!)
  addSurface('upper_bridge', 0, upperY + 0.015, -66, 32.4, 8.2, 0.75, upperFloorMat);
  // Rear Upper Balcony overlook near Vault
  addSurface('upper_rear_west', -16.5, upperY, -90, 12, 8.5, 0.7, upperFloorMat);
  addSurface('upper_rear_east', 16.5, upperY, -90, 12, 8.5, 0.7, upperFloorMat);

  // Descent Grand Staircase Ramps from upper mezzanine (z = -92, y = 5.4) back down to ground Vault (z = -114, y = 0)
  addRampSurface('stair_west_down', -21.5, -103, 6.2, 22, upperY, 0);
  addRampSurface('stair_east_down', 21.5, -103, 6.2, 22, upperY, 0);

  // Decorative wooden balcony guardrails overlooking the Grand Foyer
  for (const bz of [-61.9, -70.1]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(31, 0.25, 0.28)), railMat);
    rail.position.set(0, upperY + 1.0, bz);
    group.add(rail);
  }

  // Grand Hanging Cartoon Chandeliers (warm bright pools of atmosphere!)
  const chandeliers: THREE.Group[] = [];
  for (const [cx, cy, cz] of [
    [0, 10.6, -6],
    [0, 11.4, -44],
    [0, 11.4, -96],
    [-19, 10.4, -68],
    [19, 10.4, -68],
  ]) {
    const cg = new THREE.Group();
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.16, 8, 18)), goldMat);
    ring.rotation.x = Math.PI / 2;
    cg.add(ring);
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 5)), goldMat);
    chain.position.y = 1.8;
    cg.add(chain);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI * 2) / 6;
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 7, 7)), chandelierGlowMat);
      bulb.position.set(Math.cos(a) * 2.1, 0.28, Math.sin(a) * 2.1);
      cg.add(bulb);
    }
    cg.position.set(cx, cy, cz);
    group.add(cg);
    chandeliers.push(cg);
  }

  // Haunted Library Bookshelves (West Wing) & Banquet Table (East Wing)
  const shelfColors = [0x991b1b, 0x1d4ed8, 0x047857, 0xd97706, 0x6d28d9];
  for (let i = 0; i < 4; i++) {
    const shelf = new THREE.Group();
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 4.4, 4.8)), trimWoodMat);
    frame.position.y = 2.2;
    shelf.add(frame);
    for (let b = 0; b < 4; b++) {
      const bookRow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 0.55, 4.2)),
        trackMat(new THREE.MeshStandardMaterial({ color: shelfColors[(i + b) % shelfColors.length], roughness: 0.7 }))
      );
      bookRow.position.y = 0.8 + b * 0.95;
      shelf.add(bookRow);
    }
    shelf.position.set(-15.5, 0, -34 - i * 11);
    group.add(shelf);
  }

  // Secret Shortcut Passage behind the West Library glowing purple tapestry (no collider — walk right through!)
  const secretGlowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  const secretTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x6b21a8, emissiveIntensity: 0.5, roughness: 0.35 })
  );
  for (const tz of [-48, -94]) {
    const tapestryArch = new THREE.Group();
    const pillarL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 4.6, 0.55)), secretTrimMat);
    pillarL.position.set(-2.3, 2.3, 0);
    const pillarR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 4.6, 0.55)), secretTrimMat);
    pillarR.position.set(2.3, 2.3, 0);
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.65, 0.7)), goldMat);
    lintel.position.set(0, 4.6, 0);
    const curtain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.1, 4.2)), secretGlowMat);
    curtain.position.set(0, 2.1, 0);
    tapestryArch.add(pillarL, pillarR, lintel, curtain);
    tapestryArch.position.set(-19.5, 0, tz);
    group.add(tapestryArch);
  }
  // Glowing lavender rune strip guiding players through the secret shortcut corridor
  const secretStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.08, 46)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.45 }))
  );
  secretStrip.position.set(-19.5, 0.05, -71);
  group.add(secretStrip);
  // Hidden speed boost strip inside the secret shortcut (x = -19.5, z = -66)
  addSurface('mansion_secret_boost', -19.5, 0.06, -66, 3.6, 7.2, 0.14, secretTrimMat, {
    isBoost: true,
    boostSpeed: 20,
  });

  // Grand Banquet Table in East Dining Wing
  const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.3, 18)), trimWoodMat);
  tableTop.position.set(16.0, 1.35, -52);
  group.add(tableTop);
  const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.1, 16)), carpetMat);
  cloth.position.set(16.0, 1.54, -52);
  group.add(cloth);
  for (const lz of [-44, -60]) {
    for (const lx of [14.6, 17.4]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 1.3, 6)), trimWoodMat);
      leg.position.set(lx, 0.65, lz);
      group.add(leg);
    }
  }

  // 2 Floor Pressure-Plate Switches (Puzzle teamwork mechanism powering the Exit Vault cables!)
  const cableMat1 = trackMat(new THREE.MeshBasicMaterial({ color: 0x475569 }));
  const cableMat2 = trackMat(new THREE.MeshBasicMaterial({ color: 0x475569 }));
  const cableGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.08, 66));
  const c1 = new THREE.Mesh(cableGeo, cableMat1);
  c1.position.set(-4.2, 0.05, -96);
  group.add(c1);
  const c2 = new THREE.Mesh(cableGeo, cableMat2);
  c2.position.set(4.2, 0.05, -96);
  group.add(c2);

  const makeSwitch = (
    id: string,
    x: number,
    y: number,
    z: number,
    labelAr: string
  ): MansionSwitch => {
    const sg = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.1, 2.4, 0.28, 16)),
      trimWoodMat
    );
    base.position.y = 0.14;
    sg.add(base);
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.55, 0.36, 16)), padMat);
    pad.position.y = 0.26;
    sg.add(pad);
    sg.position.set(x, y, z);
    group.add(sg);
    return { id, mesh: sg, padMat, x, y, z, radius: 2.3, activated: false, labelAr };
  };

  const mansionSwitches: MansionSwitch[] = [
    makeSwitch('sw_dining', 16.0, 0, -68, 'زر قاعة الطعام'),
    makeSwitch('sw_gallery', -21.5, upperY, -78, 'زر الطابق العلوي'),
  ];

  // Hiding Spots (Wardrobes & Cozy Armchairs on BOTH floors!) with clear green floor rings
  const hidingCoords: [number, number, number, string][] = [
    [-7.5, 0, -12, 'خزانة المدخل'],
    [7.5, 0, -14, 'خزانة المدخل'],
    [-8.0, 0, -40, 'ركن المكتبة'],
    [8.0, 0, -44, 'خزانة الطعام'],
    [-8.0, 0, -68, 'ستارة القاعة'],
    [8.0, 0, -70, 'ستارة القاعة'],
    [-16.5, 0, -108, 'خزانة القبو'],
    [16.5, 0, -108, 'خزانة القبو'],
    [-21.5, upperY, -58, 'خزانة المعرض'],
    [21.5, upperY, -58, 'ستارة العلية'],
    [0, upperY, -66, 'مخبأ الجسر العلوي'],
  ];
  const mansionHidingZones: MansionHidingZone[] = hidingCoords.map(([hx, hy, hz, labelAr]) => {
    const hg = new THREE.Group();
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 3.6, 1.6)), trimWoodMat);
    box.position.y = 1.8;
    hg.add(box);
    const doorSeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 3.1, 0.14)), goldMat);
    doorSeam.position.set(0, 1.7, 0.82);
    hg.add(doorSeam);
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.0, 2.55, 24)), hideRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    hg.add(ring);
    hg.position.set(hx, hy, hz);
    group.add(hg);
    return { x: hx, y: hy, z: hz, radius: 2.55, labelAr };
  });

  // 4 Giant Golden Mansion Keys spread across Ground Floor, Library, Upper Attic & Skybridge!
  const makeKey = (id: string, x: number, y: number, z: number): MansionKeyItem => {
    const kg = new THREE.Group();
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.6, 0.16, 8, 16)), goldMat);
    ring.position.y = 0.55;
    kg.add(ring);
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 1.25, 8)), goldMat);
    shaft.position.y = -0.35;
    kg.add(shaft);
    const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.18, 0.16)), goldMat);
    tooth.position.set(0.22, -0.78, 0);
    kg.add(tooth);
    // Glowing beacon halo so keys are clearly discoverable in a big mansion!
    const beacon = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.85, 1.15, 20)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.6, side: THREE.DoubleSide }))
    );
    beacon.rotation.x = -Math.PI / 2;
    beacon.position.y = -1.76;
    kg.add(beacon);
    kg.position.set(x, y + 1.85, z);
    group.add(kg);
    return { id, mesh: kg, x, y: y + 1.65, z, collected: false };
  };

  const mansionKeys: MansionKeyItem[] = [
    makeKey('key_library', -16.8, 0, -68),
    makeKey('key_attic', 21.5, upperY, -80),
    makeKey('key_skybridge', 0, upperY, -66),
    makeKey('key_vault', 0, 0, -116),
  ];

  // Choice Doors (at z = -82) + Grand Escape Portal Gate (at z = -132)
  const makeDoor = (
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    isTrap: boolean,
    isExit = false
  ): MansionDoor => {
    const dg = new THREE.Group();
    const glowMat = trackMat(
      new THREE.MeshBasicMaterial({ color: isExit ? 0xf43f5e : isTrap ? 0xa855f7 : 0x10b981 })
    );
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.7, 5.4, 0.8)), trimWoodMat);
    frame.position.y = 2.7;
    dg.add(frame);

    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 4.9, 0.35)), isExit ? goldMat : wallMat);
    panel.position.y = 2.45;
    dg.add(panel);

    const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.6, 0.35, 0.45)), glowMat);
    sign.position.set(0, 4.35, 0.32);
    dg.add(sign);

    const lockOrbs: THREE.MeshBasicMaterial[] = [];
    if (isExit) {
      for (let k = 0; k < 4; k++) {
        const orbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 10, 10)), orbMat);
        orb.position.set(-2.4 + k * 1.6, 2.9, 0.45);
        dg.add(orb);
        lockOrbs.push(orbMat);
      }
    }

    dg.position.set(x, y, z);
    group.add(dg);
    return { id, x, y, z, width: w, isTrap, isExit, opened: !isExit && !isTrap, doorGroup: dg, glowMat, lockOrbs };
  };

  const mansionDoors: MansionDoor[] = [
    makeDoor('door_1', -17.5, 0, -82, 4.6, false),
    makeDoor('door_2', -6.0, 0, -82, 4.6, true),
    makeDoor('door_3', 6.0, 0, -82, 4.6, false),
    makeDoor('door_4', 17.5, 0, -82, 4.6, true),
    makeDoor('exit_gate', 0, 0, -132, 9.6, false, true),
  ];

  // 4 Goofy-Cute Yet Scary Cartoon Monsters with articulated arms/legs, horns, glowing lantern & REAL CHASE AI!
  const makeMonster = (
    waypoints: [number, number][],
    floorY: number,
    colorHex: number,
    speed: number,
    sightDist: number
  ): MansionMonster => {
    const mg = new THREE.Group();
    // Inner visual rig rotated 180 deg around Y so face AND flashlight cone point along -Z (matching chase yaw!)
    const bodyRig = new THREE.Group();
    bodyRig.rotation.y = Math.PI;
    mg.add(bodyRig);

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.2,
        roughness: 0.48,
      })
    );
    const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
    const hornMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 }));
    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    const grinMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1e1b4b }));

    // Chunky fuzzy bean monster body
    const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(1.15, 1.35, 8, 14)), bodyMat);
    body.position.y = 2.05;
    bodyRig.add(body);
    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.86, 10, 10)), bellyMat);
    belly.position.set(0, 1.75, 0.56);
    belly.scale.set(1, 0.9, 0.65);
    bodyRig.add(belly);

    // Goofy curved horns
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.05, 6)), hornMat);
      horn.position.set(s * 0.72, 3.35, 0);
      horn.rotation.z = s * -0.5;
      bodyRig.add(horn);
    }

    // Expressive big cartoon eyes + angry brows + goofy toothy grin
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 8, 8)), eyeMat);
      eye.position.set(s * 0.42, 2.55, 0.92);
      bodyRig.add(eye);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 6, 6)), pupilMat);
      pupil.position.set(s * 0.42, 2.55, 1.15);
      bodyRig.add(pupil);
      const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.12, 0.14)), grinMat);
      brow.position.set(s * 0.42, 2.88, 1.02);
      brow.rotation.z = s * -0.3;
      bodyRig.add(brow);
    }
    const grin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.24, 0.15)), grinMat);
    grin.position.set(0, 2.1, 1.08);
    bodyRig.add(grin);

    // Articulated waving arms & waddling legs
    const leftArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.85, 4, 8)), bodyMat);
    leftArm.position.set(-1.38, 2.0, 0.2);
    leftArm.rotation.z = 0.5;
    bodyRig.add(leftArm);

    const rightArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.28, 0.85, 4, 8)), bodyMat);
    rightArm.position.set(1.38, 2.0, 0.2);
    rightArm.rotation.z = -0.5;
    bodyRig.add(rightArm);

    const leftLeg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.55, 4, 8)), bodyMat);
    leftLeg.position.set(-0.55, 0.55, 0);
    bodyRig.add(leftLeg);

    const rightLeg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.55, 4, 8)), bodyMat);
    rightLeg.position.set(0.55, 0.55, 0);
    bodyRig.add(rightLeg);

    // Glowing "!" alert icon above head when chasing!
    const alertIcon = new THREE.Group();
    const alertBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 1.05, 0.32)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b6b }))
    );
    alertBar.position.y = 0.72;
    const alertDot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.22, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }))
    );
    alertIcon.add(alertBar, alertDot);
    alertIcon.position.y = 4.35;
    alertIcon.visible = false;
    mg.add(alertIcon);

    // Flashlight sight cone on floor (inside bodyRig so it points along -Z forward!)
    const coneMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const coneMesh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(sightDist, 18, -Math.PI / 6, Math.PI / 3)),
      coneMat
    );
    coneMesh.rotation.x = -Math.PI / 2;
    coneMesh.rotation.z = -Math.PI / 2;
    coneMesh.position.y = 0.14;
    bodyRig.add(coneMesh);

    const [sx, sz] = waypoints[0];
    mg.position.set(sx, floorY, sz);
    group.add(mg);

    return {
      mesh: mg,
      coneMesh,
      coneMat,
      alertIcon,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      waypoints,
      y: floorY,
      homeX: sx,
      homeZ: sz,
      speed: speed * diff.speedMult,
      chaseSpeed: speed * 1.62 * diff.speedMult,
      sightDist,
      sightCos: Math.cos(Math.PI / 4.2),
      x: sx,
      z: sz,
      yaw: 0,
      alert: false,
      aiState: 'patrol',
      searchTimer: 0,
      lastSeenX: sx,
      lastSeenZ: sz,
      wpIdx: 1 % waypoints.length,
    };
  };

  const mansionMonsters: MansionMonster[] = [
    // Ground Floor Patrols
    makeMonster(
      [
        [-5.5, -28],
        [5.5, -28],
        [5.5, -62],
        [-5.5, -62],
      ],
      0,
      0xa855f7,
      4.4,
      14.5
    ),
    makeMonster(
      [
        [-14, -98],
        [14, -98],
        [14, -120],
        [-14, -120],
      ],
      0,
      0xf43f5e,
      4.9,
      15.5
    ),
    // Upper Floor Mezzanine / Skybridge Patrols!
    makeMonster(
      [
        [-16, -66],
        [16, -66],
      ],
      upperY,
      0x10b981,
      4.2,
      13.0
    ),
    makeMonster(
      [
        [-21.5, -52],
        [-21.5, -86],
      ],
      upperY,
      0xf97316,
      4.0,
      12.5
    ),
  ];

  // Victory Courtyard outside Exit Gate
  addSurface('exit_courtyard', 0, 0, -142, 22, 18, 1.5, trackMat(new THREE.MeshStandardMaterial({ map: textures.finishChecker, roughness: 0.35 })));

  // Secret floating golden stars inside the mansion!
  const coinGeo = trackGeo(new THREE.OctahedronGeometry(0.68, 0));
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55, metalness: 0.78, roughness: 0.18 })
  );
  const bonusCoins = [
    [-16.5, 1.7, -36],
    [16.5, 1.7, -52],
    [0, upperY + 1.8, -66],
    [-21.5, upperY + 1.8, -64],
    [21.5, upperY + 1.8, -56],
    [0, 1.8, -102],
    [-19.5, 1.8, -74], // Secret shortcut passage star!
  ].map(([bx, by, bz]) => {
    const cg = new THREE.Group();
    cg.add(new THREE.Mesh(coinGeo, coinMat));
    cg.position.set(bx, by, bz);
    group.add(cg);
    return { mesh: cg, x: bx, y: by, z: bz, collected: false };
  });

  const checkpoints = [
    { index: 1, zTrigger: -42, spawnX: 0, spawnY: 0, spawnZ: -42, activated: false },
    { index: 2, zTrigger: -90, spawnX: 0, spawnY: 0, spawnZ: -92, activated: false },
  ];

  const collectMansionKeyById = (keyId: string): boolean => {
    const key = mansionKeys.find((k) => k.id === keyId);
    if (!key || key.collected) return false;
    key.collected = true;
    key.mesh.visible = false;
    const collectedCount = mansionKeys.filter((k) => k.collected).length;
    const exit = mansionDoors.find((d) => d.isExit);
    if (exit?.lockOrbs) {
      for (let i = 0; i < exit.lockOrbs.length; i++) {
        exit.lockOrbs[i].color.setHex(i < collectedCount ? 0x10b981 : 0xf43f5e);
      }
    }
    return true;
  };

  const activateMansionSwitchById = (switchId: string): boolean => {
    const sw = mansionSwitches.find((s) => s.id === switchId);
    if (!sw || sw.activated) return false;
    sw.activated = true;
    sw.padMat.color.setHex(0x10b981);
    sw.padMat.emissive.setHex(0x059669);
    if (switchId === 'sw_dining') cableMat2.color.setHex(0x10b981);
    if (switchId === 'sw_gallery') cableMat1.color.setHex(0x10b981);
    return true;
  };

  const unlockMansionExit = (): void => {
    const exit = mansionDoors.find((d) => d.isExit);
    if (!exit || exit.opened) return;
    exit.opened = true;
    if (exit.glowMat) exit.glowMat.color.setHex(0x10b981);
    if (exit.doorGroup) {
      exit.doorGroup.position.y = 5.8; // raises heavy grand vault gate smoothly!
    }
  };

  scene.add(group);

  return {
    def,
    group,
    platforms,
    pendulums: [],
    sweepers: [],
    barriers: [],
    fans: [],
    balls: [],
    meteors: [],
    fireColumns: [],
    bonusCoins,
    checkpoints,
    finishZ: def.finishZ,
    finishY: 0,
    startZ: def.startZ,
    startY: 0,
    mansionKeys,
    mansionSwitches,
    mansionWalls,
    mansionHidingZones,
    mansionMonsters,
    mansionDoors,
    collectMansionKeyById,
    activateMansionSwitchById,
    unlockMansionExit,
    update(time: number, dt: number) {
      scenery.update(time);
      // Animate chandeliers gently swaying
      for (let i = 0; i < chandeliers.length; i++) {
        chandeliers[i].rotation.z = Math.sin(time * 0.9 + i * 1.4) * 0.03;
      }
      // Spin keys & coins
      for (let i = 0; i < mansionKeys.length; i++) {
        const k = mansionKeys[i];
        if (!k.collected) {
          k.mesh.rotation.y = time * 2.2 + i;
          k.mesh.position.y = k.y + Math.sin(time * 2.8 + i) * 0.25;
        }
      }
      for (let i = 0; i < bonusCoins.length; i++) {
        const c = bonusCoins[i];
        if (!c.collected) {
          c.mesh.rotation.y = time * 2.6 + i;
          c.mesh.position.y = c.y + Math.sin(time * 3 + i) * 0.22;
        }
      }
      // Animate monster limbs (engine drives AI target & position; here we animate patrol fallback if untouched + body waddle!)
      for (let i = 0; i < mansionMonsters.length; i++) {
        const m = mansionMonsters[i];
        const waddleRate = m.aiState === 'chase' ? 14 : 6.5;
        const swing = Math.sin(time * waddleRate + i * 1.3);
        if (m.leftLeg) m.leftLeg.rotation.x = swing * 0.55;
        if (m.rightLeg) m.rightLeg.rotation.x = -swing * 0.55;
        if (m.leftArm) m.leftArm.rotation.x = -swing * 0.65 - (m.aiState === 'chase' ? 0.65 : 0);
        if (m.rightArm) m.rightArm.rotation.x = swing * 0.65 - (m.aiState === 'chase' ? 0.65 : 0);
        if (m.alertIcon) {
          m.alertIcon.visible = m.aiState === 'chase' || m.aiState === 'search';
          m.alertIcon.rotation.y = time * 4;
        }
        m.mesh.position.set(m.x, m.y + Math.abs(swing) * 0.12, m.z);
        m.mesh.rotation.y = m.yaw;
        m.coneMat.color.setHex(
          m.aiState === 'chase' ? 0xff3b6b : m.aiState === 'search' ? 0xf97316 : 0xfde047
        );
        m.coneMat.opacity = m.aiState === 'chase' ? 0.44 : 0.26;
        void dt;
      }
    },
    queryGround(px: number, py: number, pz: number, radius: number) {
      let bestTop = -Infinity;
      let bestPlat: PlatformSurface | null = null;
      for (const p of platforms) {
        const halfW = p.width / 2 + radius * 0.3;
        const halfL = p.length / 2 + radius * 0.3;
        if (Math.abs(px - p.x) > halfW || Math.abs(pz - p.z) > halfL) continue;
        let topY = p.y;
        if (p.isRamp && p.slopeStartY !== undefined && p.slopeEndY !== undefined) {
          const zStart = p.z + p.length / 2;
          const zEnd = p.z - p.length / 2;
          const t = Math.max(0, Math.min(1, (zStart - pz) / (zStart - zEnd)));
          topY = p.slopeStartY + (p.slopeEndY - p.slopeStartY) * t;
        }
        if (py >= topY - 0.85 && py <= topY + 0.58 && topY > bestTop) {
          bestTop = topY;
          bestPlat = p;
        }
      }
      if (!bestPlat) return null;
      return { topY: bestTop, platform: bestPlat };
    },
    notifyPlatformStep() {
      // solid floors
    },
    queryHazards() {
      return null;
    },
    queryWind() {
      return { fx: 0, fz: 0 };
    },
    queryBonusCoins(px: number, py: number, pz: number, radius: number) {
      let count = 0;
      for (const c of bonusCoins) {
        if (c.collected) continue;
        if (Math.hypot(px - c.x, py + 0.8 - c.y, pz - c.z) < radius + 1.35) {
          c.collected = true;
          c.mesh.visible = false;
          count++;
        }
      }
      return count;
    },
    activateCheckpoint(index: number) {
      const cp = checkpoints.find((c) => c.index === index);
      if (cp) cp.activated = true;
    },
    resetDynamicState() {
      for (const k of mansionKeys) {
        k.collected = false;
        k.mesh.visible = true;
      }
      for (const sw of mansionSwitches) {
        sw.activated = false;
        sw.padMat.color.setHex(0xf43f5e);
        sw.padMat.emissive.setHex(0xe11d48);
      }
      cableMat1.color.setHex(0x475569);
      cableMat2.color.setHex(0x475569);
      for (const c of bonusCoins) {
        c.collected = false;
        c.mesh.visible = true;
      }
      for (const cp of checkpoints) cp.activated = false;
      for (const d of mansionDoors) {
        if (d.isExit) {
          d.opened = false;
          if (d.doorGroup) d.doorGroup.position.y = 0;
          if (d.glowMat) d.glowMat.color.setHex(0xf43f5e);
          d.lockOrbs?.forEach((o) => o.color.setHex(0xf43f5e));
        }
      }
      for (const m of mansionMonsters) {
        m.x = m.homeX;
        m.z = m.homeZ;
        m.aiState = 'patrol';
        m.alert = false;
        m.wpIdx = 1 % m.waypoints.length;
        m.searchTimer = 0;
      }
    },
    getWeatherVisibilityFactor() {
      return 1;
    },
    dispose() {
      scene.remove(group);
      scenery.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

// =====================================================================
// STAGE 11: المطبخ العملاق (Giant Kitchen — 216m!)
// Buttery slippery lanes + Moving copper pans + Safe cartoon spinning knives/whisks +
// Giant rolling fruits + Chocolate waterfalls + Doughnut bounce pads + Secret cupcake ledge!
// =====================================================================
export function buildGiantKitchen(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('giant_kitchen');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const creamMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.48, metalness: 0.05 })
  );
  const marbleMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.36,
      metalness: 0.08,
      bumpMap: textures.tileBump,
      bumpScale: 0.04,
    })
  );
  const butterMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.22,
    })
  );
  const copperMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.26,
      metalness: 0.72,
    })
  );
  const woodHandleMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
  );
  const darkPanMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.55 })
  );
  const chocoMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c2c16,
      emissive: 0x3b1a0c,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.14,
    })
  );
  const pinkIcingMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.28, metalness: 0.08 })
  );
  const mintMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.32 })
  );
  const bladeSilverMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.78 })
  );

  // Helper: decorate moving deck as a giant copper frying pan with handle & rim!
  const makePanVisual = (plat: PlatformSurface, handleSide: -1 | 1 = 1) => {
    const rim = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(plat.width + 0.55, 0.42, plat.length + 0.55)),
      copperMat
    );
    rim.position.y = plat.thickness * 0.25;
    plat.mesh.add(rim);

    const handle = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 4.2, 8)),
      woodHandleMat
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(handleSide * (plat.width * 0.5 + 2.0), plat.thickness * 0.3, 0);
    plat.mesh.add(handle);
  };

  // Helper: decorate doughnut bounce pad with pink frosting ring!
  const makeDoughnutDecor = (x: number, y: number, z: number) => {
    const icing = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(2.1, 0.58, 10, 22)), pinkIcingMat);
    icing.rotation.x = Math.PI / 2;
    icing.position.set(x, y + 0.2, z);
    ctx.group.add(icing);
  };

  // Helper: decorate cartoon rolling ball as fruit (watermelon, orange, or strawberry!)
  const decorateFruit = (idx: number, kind: 'watermelon' | 'orange' | 'strawberry') => {
    const ball = ctx.balls[idx];
    if (!ball) return;
    if (kind === 'watermelon') {
      for (let s = 0; s < 3; s++) {
        const stripe = new THREE.Mesh(
          ctx.trackGeo(new THREE.TorusGeometry(ball.radius + 0.04, 0.16, 6, 18)),
          ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.45 }))
        );
        stripe.rotation.y = (s * Math.PI) / 3;
        ball.mesh.add(stripe);
      }
    } else if (kind === 'orange') {
      const leaf = new THREE.Mesh(
        ctx.trackGeo(new THREE.ConeGeometry(0.45, 0.9, 6)),
        ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }))
      );
      leaf.position.set(0, ball.radius + 0.2, 0);
      ball.mesh.add(leaf);
    } else {
      const cap = new THREE.Mesh(
        ctx.trackGeo(new THREE.CylinderGeometry(ball.radius * 0.55, ball.radius * 0.2, 0.45, 6)),
        ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 }))
      );
      cap.position.set(0, ball.radius + 0.1, 0);
      ball.mesh.add(cap);
    }
  };

  // Helper: decorate safe cartoon spinning sweeper as rounded pastel butter-knife / whisk!
  const decorateKnifeSweeper = (idx: number, radius: number, handleColor: number) => {
    const sw = ctx.sweepers[idx];
    if (!sw) return;
    const handleMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: handleColor, roughness: 0.35 }));
    for (const side of [-1, 1]) {
      const roundedBlade = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(radius * 0.72, 0.16, 0.95)),
        bladeSilverMat
      );
      roundedBlade.position.set(side * (radius * 0.55), 0.18, 0);
      sw.group.add(roundedBlade);
      const knob = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.58, 10, 8)), handleMat);
      knob.position.set(side * (radius + 0.15), 0.18, 0);
      sw.group.add(knob);
    }
  };

  // START COUNTER PLAZA
  ctx.addDeck('gk_start', 0, 0, 0, 18, 14, 1.4, marbleMat, ctx.mats.orange, { addRails: true });
  ctx.addArch(0, -5, 0, 16, 8.8, ctx.mats.orange, false);

  // ZONE 1: Buttery Slippery Counter + Giant Rolling Fruits (Watermelons & Oranges!)
  ctx.addDeck('gk_butter_1', 0, 0, -24, 15, 34, 1.2, butterMat, creamMat, {
    isIce: true,
    addRails: true,
  });
  // Cute melting butter cubes on edges
  for (const [bx, bz] of [[-5.6, -16], [5.8, -28], [-5.4, -36]]) {
    const butterBlock = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.2, 0.9, 1.6)), butterMat);
    butterBlock.position.set(bx, 0.45, bz);
    butterBlock.rotation.y = 0.28;
    ctx.group.add(butterBlock);
  }
  ctx.addRollingBall({ startX: -5.2, startY: 1.5, startZ: -39, endX: -5.2, endY: 1.5, endZ: -8, radius: 1.55, speed: 0.34, phase: 0.0, colorHex: 0x16a34a });
  decorateFruit(ctx.balls.length - 1, 'watermelon');
  ctx.addRollingBall({ startX: 0, startY: 1.45, startZ: -39, endX: 0, endY: 1.45, endZ: -8, radius: 1.45, speed: 0.38, phase: 0.4, colorHex: 0xf97316 });
  decorateFruit(ctx.balls.length - 1, 'orange');
  ctx.addRollingBall({ startX: 5.2, startY: 1.5, startZ: -39, endX: 5.2, endY: 1.5, endZ: -8, radius: 1.5, speed: 0.32, phase: 0.72, colorHex: 0xe11d48 });
  decorateFruit(ctx.balls.length - 1, 'strawberry');
  ctx.addBonusCoin(0, 2.0, -22);

  // Sizzle Speed Boost Ramp up to Chef Station 1
  ctx.addRamp('gk_ramp_1', 0, -47, 11, 12, 0, 1.6, false);
  ctx.addDeck('gk_boost_1', 0, 1.62, -47, 4.6, 8.5, 0.14, ctx.mats.boost, mintMat, {
    isBoost: true,
    boostSpeed: 21,
  });

  // CHECKPOINT 1 + Giant Spinning Cartoon Kitchen Knife #1
  ctx.addDeck('gk_mid_1', 0, 1.6, -61, 16, 16, 1.2, marbleMat, ctx.mats.coral);
  ctx.addCheckpoint(1, 0, 1.6, -54, 14, ctx.mats.emerald);
  ctx.addSweeper({ x: 0, y: 2.65, z: -61, radius: 6.4, speed: 1.55, startAngle: 0 });
  decorateKnifeSweeper(ctx.sweepers.length - 1, 6.4, 0xf472b6);

  // Secret Cupcake Side Ledge off Checkpoint 1!
  ctx.addDeck('gk_secret_cupcake', 13.5, 2.1, -61, 6.2, 6.8, 1.1, pinkIcingMat, creamMat);
  ctx.addBonusCoin(13.5, 3.8, -61);
  ctx.addDeck('gk_cupcake_step', 9.2, 1.85, -61, 2.6, 3.4, 0.5, creamMat, pinkIcingMat);

  // ZONE 2: Moving Copper Frying Pans over the Chocolate Lagoon!
  const pan1 = ctx.addDeck('gk_pan_1', -3, 1.6, -77, 8.4, 7.6, 0.9, darkPanMat, copperMat, {
    moveAxis: 'x',
    moveAmp: 4.8,
    moveSpeed: 1.05,
    movePhase: 0,
  });
  makePanVisual(pan1, -1);

  const pan2 = ctx.addDeck('gk_pan_2', 3, 2.0, -88, 8.2, 7.6, 0.9, darkPanMat, copperMat, {
    moveAxis: 'x',
    moveAmp: 5.0,
    moveSpeed: 1.12,
    movePhase: Math.PI * 0.85,
  });
  makePanVisual(pan2, 1);

  const pan3 = ctx.addDeck('gk_pan_3', 0, 2.2, -99, 8.8, 7.6, 0.9, darkPanMat, copperMat, {
    moveAxis: 'z',
    moveAmp: 2.6,
    moveSpeed: 1.15,
    movePhase: Math.PI * 0.4,
  });
  makePanVisual(pan3, -1);
  ctx.addBonusCoin(0, 4.1, -88);

  // ZONE 3: Animated Chocolate Waterfall Bridge + Rolling Pin Pendulums!
  ctx.addDeck('gk_choco_bridge', 0, 2.2, -120, 14.5, 30, 1.2, creamMat, copperMat, { addRails: true });
  ctx.addCheckpoint(2, 0, 2.2, -109, 13.5, ctx.mats.emerald);

  // Giant Pouring Chocolate Pitcher & Animated Cascading Waterfall Stream!
  const wfStreams: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const spout = new THREE.Group();
    spout.position.set(side * 12.2, 12.2, -121);
    const pitcher = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(2.6, 3.2, 6.2, 12)), creamMat);
    pitcher.rotation.z = side * 0.68;
    spout.add(pitcher);
    const rim = new THREE.Mesh(ctx.trackGeo(new THREE.TorusGeometry(2.6, 0.35, 8, 16)), pinkIcingMat);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.y = side * 0.68;
    rim.position.set(-side * 1.9, 2.4, 0);
    spout.add(rim);
    ctx.group.add(spout);

    const stream = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.6, 26, 3.6)), chocoMat);
    stream.position.set(side * 9.1, -2.5, -121);
    ctx.group.add(stream);
    wfStreams.push(stream);
  }
  ctx.animCallbacks.push((time: number) => {
    for (let i = 0; i < wfStreams.length; i++) {
      const s = 0.92 + 0.1 * Math.sin(time * 8 + i * 1.5);
      wfStreams[i].scale.set(s, 1, 0.94 + 0.08 * Math.cos(time * 6 + i));
    }
  });

  // Giant Rolling Pin Pendulums swinging over the bridge
  ctx.addPendulum({ z: -116, pivotY: 11.4, armLength: 7.9, headRadius: 1.05, headWidth: 3.4, speed: 2.05, phase: 0, frameWidth: 15.2, deckY: 2.2 });
  ctx.addPendulum({ z: -128, pivotY: 11.4, armLength: 7.9, headRadius: 1.05, headWidth: 3.4, speed: 2.25, phase: Math.PI * 0.9, frameWidth: 15.2, deckY: 2.2 });

  // Bouncy Doughnut Jump Pads leading across the Cocoa Gap!
  ctx.addDeck('gk_doughnut_1', 0, 2.2, -141, 6.2, 6.2, 0.85, pinkIcingMat, creamMat, {
    isBounce: true,
    bounceVelocity: 14.5,
  });
  makeDoughnutDecor(0, 2.2, -141);

  ctx.addDeck('gk_doughnut_2', 0, 2.8, -153, 6.2, 6.2, 0.85, pinkIcingMat, creamMat, {
    isBounce: true,
    bounceVelocity: 14.5,
  });
  makeDoughnutDecor(0, 2.8, -153);
  ctx.addBonusCoin(0, 7.2, -147);

  // ZONE 4: CHECKPOINT 3 + Final Slippery Buttered Gauntlet with Spinning Whisk & Rolling Fruits!
  ctx.addDeck('gk_butter_2', 0, 3.0, -176, 15.5, 36, 1.2, butterMat, creamMat, {
    isIce: true,
    addRails: true,
  });
  ctx.addCheckpoint(3, 0, 3.0, -162, 14, ctx.mats.emerald);

  ctx.addSweeper({ x: 0, y: 4.05, z: -176, radius: 6.2, speed: -1.85, startAngle: 0.7 });
  decorateKnifeSweeper(ctx.sweepers.length - 1, 6.2, 0x38bdf8);

  ctx.addRollingBall({ startX: -5.4, startY: 4.5, startZ: -193, endX: -5.4, endY: 4.5, endZ: -165, radius: 1.5, speed: 0.42, phase: 0.2, colorHex: 0x16a34a });
  decorateFruit(ctx.balls.length - 1, 'watermelon');
  ctx.addRollingBall({ startX: 5.4, startY: 4.5, startZ: -193, endX: 5.4, endY: 4.5, endZ: -165, radius: 1.45, speed: 0.45, phase: 0.65, colorHex: 0xf97316 });
  decorateFruit(ctx.balls.length - 1, 'orange');

  // Final Moving Copper Pan into the Golden Chef Finish Table!
  const panFinal = ctx.addDeck('gk_pan_final', 0, 3.2, -200, 9.2, 7.4, 0.9, darkPanMat, copperMat, {
    moveAxis: 'x',
    moveAmp: 3.4,
    moveSpeed: 1.2,
    movePhase: 0,
  });
  makePanVisual(panFinal, 1);

  ctx.addDeck('gk_finish', 0, def.finishY, def.finishZ, 18, 18, 1.6, ctx.mats.finishDeck, ctx.mats.gold, {
    addRails: true,
  });
  ctx.addArch(0, def.finishZ, def.finishY, 16, 9.6, ctx.mats.gold, true);
  ctx.addBonusCoin(-4.2, def.finishY + 2.0, def.finishZ + 4);
  ctx.addBonusCoin(4.2, def.finishY + 2.0, def.finishZ + 4);

  return ctx.finalize(10.0);
}

// =====================================================================
// STAGE 12: الهروب الفضائي (Space Escape — 224m Low-Gravity Adventure!)
// Low gravity (0.56×) + Floating platforms + Ringed planets + Asteroid meteors +
// Neon magenta laser barriers + Vanishing quantum hex/energy tiles + Boost strips!
// =====================================================================
export function buildSpaceEscape(
  scene: THREE.Scene,
  textures: GameTextureSet,
  difficulty: DifficultyId
): StageLevel {
  const def = getStageDef('space_escape');
  const diff = getDifficultyConfig(difficulty);
  const ctx = createLevelBuildContext(scene, textures, def, diff);

  const deckMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.4,
      roughness: 0.34,
      metalness: 0.62,
      bumpMap: textures.tileBump,
      bumpScale: 0.05,
    })
  );
  const deckGlowMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x312e81,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.3,
      roughness: 0.28,
      metalness: 0.55,
    })
  );
  const cyanTrimMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.45,
    })
  );
  const neonPinkMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xd946ef,
      emissiveIntensity: 0.9,
      roughness: 0.16,
    })
  );
  const laserBeamMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  const energyPadMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    })
  );

  // Convert standard barriers into crisp glowing neon magenta laser hurdles!
  const stylizeLaserBarrier = (idx: number, w: number, h: number) => {
    const b = ctx.barriers[idx];
    if (!b) return;
    b.mesh.clear();
    const beam = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, w, 10)).rotateZ(Math.PI / 2),
      laserBeamMat
    );
    beam.position.y = h * 0.65;
    const beamLow = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.18, 0.18, w, 8)).rotateZ(Math.PI / 2),
      neonPinkMat
    );
    beamLow.position.y = h * 0.3;
    b.mesh.add(beam, beamLow);
    for (const sx of [-w / 2, w / 2]) {
      const pylon = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.32, 0.4, h, 8)), deckGlowMat);
      pylon.position.set(sx, h * 0.5, 0);
      const tip = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.36, 8, 8)), neonPinkMat);
      tip.position.set(sx, h, 0);
      b.mesh.add(pylon, tip);
    }
  };

  // Stylize vanishing tiles in glowing quantum cyan/violet!
  const tintLastVanish = (hex: number, emi: number) => {
    const p = ctx.platforms[ctx.platforms.length - 1];
    if (!p || !Array.isArray(p.mesh.material)) return;
    const top = p.mesh.material[2];
    if (top instanceof THREE.MeshStandardMaterial) {
      top.color.setHex(hex);
      top.emissive.setHex(emi);
      top.emissiveIntensity = 0.45;
    }
  };

  // START LAUNCH BAY PLAZA
  ctx.addDeck('sp_start', 0, 0, 0, 18, 14, 1.4, deckMat, cyanTrimMat, { addRails: true });
  ctx.addArch(0, -5, 0, 16, 9.2, cyanTrimMat, false);

  // ZONE 1: Low-Gravity Floating Stepping Platforms + Hyperspace Boost!
  ctx.addDeck('sp_float_1', 0, 0.8, -17, 10.5, 9.5, 1.1, deckGlowMat, cyanTrimMat);
  ctx.addDeck('sp_float_2', -4.2, 2.2, -31, 8.2, 8.2, 1.0, deckMat, neonPinkMat);
  ctx.addDeck('sp_float_3', 4.2, 3.0, -44, 8.2, 8.2, 1.0, deckMat, cyanTrimMat);
  ctx.addBonusCoin(-4.2, 4.4, -31);
  ctx.addBonusCoin(4.2, 5.2, -44);

  // Energy Jump Pad launching high in low gravity!
  ctx.addDeck('sp_pad_1', 0, 2.8, -56, 6.2, 6.2, 0.9, energyPadMat, neonPinkMat, {
    isBounce: true,
    bounceVelocity: 13.5,
  });

  // CHECKPOINT 1 + Neon Magenta Laser Hurdle Gauntlet
  ctx.addDeck('sp_laser_deck', 0, 3.6, -79, 14.5, 30, 1.2, deckMat, cyanTrimMat, { addRails: true });
  ctx.addCheckpoint(1, 0, 3.6, -68, 13.5, cyanTrimMat);

  ctx.addBarrier({ x: 0, y: 3.6, z: -75, width: 6.2, height: 1.9, depth: 0.8, amp: 3.8, speed: 1.85, phase: 0 });
  stylizeLaserBarrier(ctx.barriers.length - 1, 6.2, 1.9);
  ctx.addBarrier({ x: 0, y: 3.6, z: -84, width: 6.2, height: 1.9, depth: 0.8, amp: 3.8, speed: 2.05, phase: Math.PI });
  stylizeLaserBarrier(ctx.barriers.length - 1, 6.2, 1.9);

  // Orbiting satellite laser barrier near end of laser deck
  ctx.addBarrier({
    x: 0,
    y: 3.6,
    z: -91,
    width: 4.8,
    height: 1.9,
    depth: 0.8,
    amp: 0,
    speed: 1.4,
    orbit: { centerX: 0, centerZ: -91, radius: 3.6, speed: 1.5, phase: 0.4 },
  });
  stylizeLaserBarrier(ctx.barriers.length - 1, 4.8, 1.9);

  // ZONE 2: Vanishing Quantum Energy Tiles!
  const vanishSpots: [number, number, number][] = [
    [-3.6, 3.6, -102],
    [3.6, 3.6, -102],
    [0, 3.8, -110],
    [-4.2, 4.0, -118],
    [4.2, 4.0, -118],
    [0, 4.2, -126],
  ];
  vanishSpots.forEach(([vx, vy, vz], i) => {
    ctx.addDeck(`sp_vanish_${i}`, vx, vy, vz, 5.4, 5.4, 0.75, deckGlowMat, cyanTrimMat, {
      isVanish: true,
      vanishDelay: 1.05,
      respawnDelay: 2.6,
    });
    tintLastVanish(i % 2 === 0 ? 0x38bdf8 : 0xe879f9, i % 2 === 0 ? 0x0284c7 : 0xa855f7);
  });
  ctx.addBonusCoin(0, 6.2, -118);

  // Secret floating star shard ledge beside vanishing field
  ctx.addDeck('sp_secret_shard', -12.5, 4.4, -110, 5.6, 5.8, 0.9, deckGlowMat, neonPinkMat);
  ctx.addBonusCoin(-12.5, 6.4, -110);

  // CHECKPOINT 2 + Spinning Space Station Turntable & Satellite Sweeper!
  ctx.addDeck('sp_mid_2', 0, 4.0, -138, 14, 10, 1.2, deckMat, cyanTrimMat);
  ctx.addCheckpoint(2, 0, 4.0, -138, 12.5, neonPinkMat);

  ctx.addTurntable('sp_ring_1', 0, 4.0, -153, 8.2, 0.65, deckGlowMat);
  ctx.addSweeper({ x: 0, y: 5.05, z: -153, radius: 7.4, speed: -1.45, startAngle: 0.2 });

  // ZONE 3: Asteroid Meteor Shower Runway + Hyperspace Boost!
  ctx.addDeck('sp_meteor_deck', 0, 3.8, -179, 15.5, 34, 1.2, deckMat, neonPinkMat, { addRails: true });
  ctx.addDeck('sp_hyper_boost', 0, 3.88, -168, 4.6, 9.0, 0.14, ctx.mats.boost, cyanTrimMat, {
    isBoost: true,
    boostSpeed: 23,
  });
  ctx.addCheckpoint(3, 0, 3.8, -166, 13.5, cyanTrimMat);

  ctx.addMeteor({ x: -3.8, groundY: 3.8, z: -175, radius: 2.3, period: 3.8, phase: 0.2 });
  ctx.addMeteor({ x: 3.8, groundY: 3.8, z: -181, radius: 2.3, period: 4.1, phase: 1.4 });
  ctx.addMeteor({ x: 0, groundY: 3.8, z: -189, radius: 2.6, period: 3.6, phase: 2.5 });
  ctx.addBonusCoin(0, 6.0, -182);

  // Final Moving Shuttle Platform + Laser Gate into Spaceship Escape Finish!
  ctx.addDeck('sp_shuttle', 0, 4.0, -203, 9.2, 8.0, 1.0, deckGlowMat, cyanTrimMat, {
    moveAxis: 'x',
    moveAmp: 4.2,
    moveSpeed: 1.15,
    movePhase: 0,
  });
  ctx.addDeck('sp_pad_final', 0, 4.0, -212, 5.2, 5.2, 0.85, energyPadMat, cyanTrimMat, {
    isBounce: true,
    bounceVelocity: 11.5,
  });

  ctx.addDeck('sp_finish', 0, def.finishY, def.finishZ, 18, 18, 1.6, ctx.mats.finishDeck, neonPinkMat, {
    addRails: true,
  });
  ctx.addArch(0, def.finishZ, def.finishY, 16, 10.2, cyanTrimMat, true);
  ctx.addBonusCoin(-4.4, def.finishY + 2.2, def.finishZ + 4);
  ctx.addBonusCoin(4.4, def.finishY + 2.2, def.finishZ + 4);

  return ctx.finalize(10.0);
}
