import * as THREE from 'three';
import {
  getColorPreset,
  sanitizeAppearance,
  type CharacterAppearance,
  type PlayerAnimState,
} from './types.ts';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarfTail: THREE.Group | null;
  stumbleHalo: THREE.Group;
  shadowMesh: THREE.Mesh;
  appearance: CharacterAppearance;
  dispose: () => void;
  updateAnimation: (
    dt: number,
    anim: PlayerAnimState,
    horizSpeed: number,
    squashY: number,
    heightAboveGround: number
  ) => void;
  setAppearance: (next: CharacterAppearance) => void;
}

// Sleek, balanced athlete-bean silhouette with clear shoulders & tapered waist
function createAthleteTorsoGeometry(): THREE.LatheGeometry {
  const profile: [number, number][] = [
    [0.01, 0.44],
    [0.24, 0.46],
    [0.37, 0.56],
    [0.44, 0.72],
    [0.46, 0.90],
    [0.47, 1.06], // athletic chest
    [0.45, 1.24], // shoulder line
    [0.42, 1.38], // head side
    [0.37, 1.50],
    [0.28, 1.59],
    [0.16, 1.64],
    [0.01, 1.66],
  ];
  const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(points, 32);
  geo.computeVertexNormals();
  return geo;
}

let cachedTorsoGeo: THREE.LatheGeometry | null = null;

function createNameTagSprite(name: string, accentHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(11, 22, 51, 0.9)';
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(18 + r, 10);
  ctx.lineTo(238 - r, 10);
  ctx.quadraticCurveTo(238, 10, 238, 10 + r);
  ctx.lineTo(238, 56 - r);
  ctx.quadraticCurveTo(238, 56, 238 - r, 56);
  ctx.lineTo(18 + r, 56);
  ctx.quadraticCurveTo(18, 56, 18, 56 - r);
  ctx.lineTo(18, 10 + r);
  ctx.quadraticCurveTo(18, 10, 18 + r, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 28px Cairo, Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(name.slice(0, 14), 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.58, 1);
  sprite.position.set(0, 2.38, 0);
  sprite.renderOrder = 10;
  return sprite;
}

export function createCharacterRig(
  initialAppearance: CharacterAppearance,
  contactShadowTex: THREE.CanvasTexture | null,
  labelName?: string
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const torsoGroup = new THREE.Group();
  root.add(bodyPivot);
  bodyPivot.add(torsoGroup);

  const disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] } = {
    geometries: [],
    materials: [],
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  if (!cachedTorsoGeo) {
    cachedTorsoGeo = createAthleteTorsoGeometry();
  }

  let appearance = sanitizeAppearance(initialAppearance);
  let colors = getColorPreset(appearance.colorId);

  // High-craft PBR materials with distinct roughness contrast
  const suitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.primaryColor,
      roughness: 0.56, // refined matte neoprene finish (not cheap glossy plastic!)
      metalness: 0.06,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.secondaryColor,
      roughness: 0.48,
      metalness: 0.14,
    })
  );
  const trimMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.trimColor,
      roughness: 0.26,
      metalness: 0.72,
    })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.shoeColor,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const charcoalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.62,
      metalness: 0.22,
    })
  );
  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1224,
      roughness: 0.12,
      metalness: 0.35,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    })
  );
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colors.eyeGlowColor,
      emissive: colors.eyeGlowColor,
      emissiveIntensity: 0.75,
      roughness: 0.15,
      metalness: 0.0,
    })
  );

  // 1. Primary sculpted body (faces -Z)
  const torsoMesh = new THREE.Mesh(cachedTorsoGeo, suitMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // 2. Glossy smoked-ceramic visor bezel & face plate
  const visorBezelGeo = trackGeo(new THREE.TorusGeometry(0.285, 0.036, 12, 28));
  visorBezelGeo.scale(1.12, 0.74, 0.65);
  const visorBezel = new THREE.Mesh(visorBezelGeo, charcoalMat);
  visorBezel.position.set(0, 1.24, -0.375);
  torsoGroup.add(visorBezel);

  const visorGeo = trackGeo(new THREE.SphereGeometry(0.295, 24, 16));
  visorGeo.scale(1.1, 0.72, 0.42);
  const visorMesh = new THREE.Mesh(visorGeo, visorMat);
  visorMesh.position.set(0, 1.24, -0.36);
  torsoGroup.add(visorMesh);

  // Minimalist stylish glowing capsule eyes (grouped for natural periodic blink)
  const eyeMeshes: THREE.Mesh[] = [];
  const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.095, 8, 12));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeGlowMat);
    eye.position.set(side * 0.115, 1.25, -0.478);
    eyeMeshes.push(eye);
    torsoGroup.add(eye);
  }

  // Subtle athletic booster vents on the upper back (brighten on sprint / dash / double_jump)
  const ventHousingMat = charcoalMat;
  const ventGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  const ventShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.09)), ventHousingMat);
  ventShell.position.set(0, 1.04, 0.45);
  torsoGroup.add(ventShell);
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.056, 0.07, 10)), ventGlowMat);
    nozzle.position.set(side * 0.09, 0.98, 0.475);
    nozzle.rotation.x = 0.28;
    torsoGroup.add(nozzle);
  }

  // Athletic collar ring separating head zone and chest zone
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.415, 0.032, 10, 28));
  const collar = new THREE.Mesh(collarGeo, charcoalMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.03, 0);
  torsoGroup.add(collar);

  // Utility belt with metallic buckle
  const beltGeo = trackGeo(new THREE.TorusGeometry(0.445, 0.042, 10, 28));
  const belt = new THREE.Mesh(beltGeo, charcoalMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.66, 0);
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.06)), trimMetalMat);
  buckle.position.set(0, 0.66, -0.46);
  torsoGroup.add(belt, buckle);

  // 3. Articulated Left & Right Arms (shoulder caps + tapered forearm + wristbands + gloves)
  const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.125, 14, 12));
  const armTubeGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.105, 0.36, 12));
  const bandGeo = trackGeo(new THREE.TorusGeometry(0.092, 0.025, 8, 16));
  const gloveGeo = trackGeo(new THREE.SphereGeometry(0.105, 12, 10));
  gloveGeo.scale(1.0, 0.92, 1.12);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  leftArm.position.set(-0.50, 1.02, 0);
  rightArm.position.set(0.50, 1.02, 0);

  for (const [arm, side] of [
    [leftArm, -1],
    [rightArm, 1],
  ] as const) {
    const cap = new THREE.Mesh(shoulderGeo, secondaryMat);
    cap.castShadow = true;
    const limb = new THREE.Mesh(armTubeGeo, suitMat);
    limb.position.set(side * 0.055, -0.18, 0);
    limb.rotation.z = side * 0.24;
    limb.castShadow = true;
    const band = new THREE.Mesh(bandGeo, trimMetalMat);
    band.position.set(side * 0.095, -0.32, 0);
    band.rotation.x = Math.PI / 2;
    const glove = new THREE.Mesh(gloveGeo, charcoalMat);
    glove.position.set(side * 0.11, -0.40, -0.02);
    glove.castShadow = true;
    arm.add(cap, limb, band, glove);
  }
  torsoGroup.add(leftArm, rightArm);

  // 4. Articulated Left & Right Legs + Athletic Sneakers
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.095, 0.32, 12));
  const ankleGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.108, 0.08, 12));
  const shoeUpperGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.38));
  const shoeToeGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  shoeToeGeo.scale(1.0, 0.65, 1.1);
  const shoeSoleGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.42));

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-0.20, 0.48, 0);
  rightLeg.position.set(0.20, 0.48, 0);

  for (const leg of [leftLeg, rightLeg]) {
    const legMesh = new THREE.Mesh(thighGeo, suitMat);
    legMesh.position.set(0, -0.16, 0);
    legMesh.castShadow = true;

    const cuff = new THREE.Mesh(ankleGeo, secondaryMat);
    cuff.position.set(0, -0.30, 0);

    const upper = new THREE.Mesh(shoeUpperGeo, shoeMat);
    upper.position.set(0, -0.38, -0.05);
    upper.castShadow = true;

    const toe = new THREE.Mesh(shoeToeGeo, shoeMat);
    toe.position.set(0, -0.39, -0.22);

    const sole = new THREE.Mesh(shoeSoleGeo, soleMat);
    sole.position.set(0, -0.45, -0.06);

    const sideAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.235, 0.035, 0.2)),
      trimMetalMat
    );
    sideAccent.position.set(0, -0.39, -0.08);

    const kneeBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.108, 0.022, 8, 16)),
      trimMetalMat
    );
    kneeBand.rotation.x = Math.PI / 2;
    kneeBand.position.set(0, -0.14, 0);

    leg.add(legMesh, cuff, kneeBand, upper, toe, sole, sideAccent);
  }
  bodyPivot.add(leftLeg, rightLeg);

  // 5. Dynamic Outfit & Accessory containers (rebuilt cleanly when customized)
  let outfitGroup = new THREE.Group();
  let accessoryGroup = new THREE.Group();
  let scarfTail: THREE.Group | null = null;
  torsoGroup.add(outfitGroup, accessoryGroup);

  const rebuildModularParts = () => {
    torsoGroup.remove(outfitGroup);
    torsoGroup.remove(accessoryGroup);
    outfitGroup = new THREE.Group();
    accessoryGroup = new THREE.Group();
    scarfTail = null;

    // --- OUTFIT LAYER ---
    if (appearance.outfit === 'vest') {
      const vestShell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.47, 0.46, 0.42, 24, 1, true)),
        secondaryMat
      );
      vestShell.position.set(0, 0.85, 0);
      vestShell.castShadow = true;
      const zipper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.42, 0.05)), trimMetalMat);
      zipper.position.set(0, 0.85, -0.46);
      const backPack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.34, 0.14)), charcoalMat);
      backPack.position.set(0, 0.88, 0.44);
      const packStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.04)), trimMetalMat);
      packStripe.position.set(0, 0.90, 0.515);
      outfitGroup.add(vestShell, zipper, backPack, packStripe);
    } else if (appearance.outfit === 'jersey') {
      const stripeGeo = trackGeo(new THREE.CylinderGeometry(0.478, 0.474, 0.11, 28, 1, true));
      const s1 = new THREE.Mesh(stripeGeo, secondaryMat);
      s1.position.set(0, 0.92, 0);
      const s2 = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.468, 0.46, 0.06, 28, 1, true)),
        trimMetalMat
      );
      s2.position.set(0, 0.78, 0);
      // Athletic chest emblem chevron
      const emblem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), trimMetalMat);
      emblem.scale.set(1, 1.15, 0.35);
      emblem.position.set(0, 0.92, -0.47);
      // Back number plate
      const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.24, 0.05)), secondaryMat);
      plate.position.set(0, 0.88, 0.47);
      outfitGroup.add(s1, s2, emblem, plate);
    } else if (appearance.outfit === 'armor') {
      const chestPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.56, 0.34, 0.22)),
        charcoalMat
      );
      chestPlate.position.set(0, 0.88, -0.36);
      const coreTrim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6)),
        trimMetalMat
      );
      coreTrim.rotation.x = Math.PI / 2;
      coreTrim.position.set(0, 0.89, -0.47);
      // Twin armored pauldrons
      for (const side of [-1, 1]) {
        const pad = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
          secondaryMat
        );
        pad.position.set(side * 0.44, 1.03, 0);
        pad.rotation.z = side * -0.45;
        pad.castShadow = true;
        outfitGroup.add(pad);
      }
      const backCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.36, 0.16)), charcoalMat);
      backCore.position.set(0, 0.88, 0.42);
      outfitGroup.add(chestPlate, coreTrim, backCore);
    } else if (appearance.outfit === 'scarf') {
      const wrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.435, 0.075, 10, 26)), secondaryMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.set(0, 1.04, 0);
      wrap.castShadow = true;
      outfitGroup.add(wrap);

      const tail = new THREE.Group();
      tail.position.set(0, 1.02, 0.44);
      const seg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.055)), secondaryMat);
      seg1.position.set(0.05, -0.18, 0.08);
      seg1.rotation.x = 0.45;
      seg1.rotation.z = 0.12;
      const tip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.06)), trimMetalMat);
      tip.position.set(0.08, -0.36, 0.18);
      tip.rotation.x = 0.45;
      tail.add(seg1, tip);
      outfitGroup.add(tail);
      scarfTail = tail;
    }

    // --- ACCESSORY LAYER ---
    if (appearance.accessory === 'crest') {
      const bladeGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.34, 0.24));
      const blade = new THREE.Mesh(bladeGeo, secondaryMat);
      blade.position.set(0, 1.72, -0.02);
      blade.rotation.x = -0.38;
      blade.castShadow = true;
      const finTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.26, 0.18)), trimMetalMat);
      finTip.position.set(0, 1.66, 0.15);
      finTip.rotation.x = -0.68;
      accessoryGroup.add(blade, finTip);
    } else if (appearance.accessory === 'crown') {
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.19, 0.13, 10)),
        trimMetalMat
      );
      band.position.set(0, 1.68, 0);
      band.castShadow = true;
      accessoryGroup.add(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.17, 6)), trimMetalMat);
        spike.position.set(Math.sin(a) * 0.165, 1.80, Math.cos(a) * 0.165);
        accessoryGroup.add(spike);
      }
      const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), secondaryMat);
      gem.position.set(0, 1.69, -0.21);
      accessoryGroup.add(gem);
    } else if (appearance.accessory === 'headset') {
      const arch = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.41, 0.04, 10, 24, Math.PI)),
        charcoalMat
      );
      arch.position.set(0, 1.32, 0);
      accessoryGroup.add(arch);
      for (const side of [-1, 1]) {
        const cup = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.09, 14)),
          secondaryMat
        );
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.43, 1.28, 0);
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.018, 8, 16)), trimMetalMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(side * 0.48, 1.28, 0);
        accessoryGroup.add(cup, ring);
      }
    } else if (appearance.accessory === 'visor') {
      const lens = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.56, 0.13, 0.16)),
        trimMetalMat
      );
      lens.position.set(0, 1.44, -0.37);
      lens.rotation.x = 0.25;
      const strap = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.39, 0.028, 8, 24)),
        charcoalMat
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 1.42, 0);
      accessoryGroup.add(lens, strap);
    } else if (appearance.accessory === 'wings') {
      for (const side of [-1, 1]) {
        const wGroup = new THREE.Group();
        wGroup.position.set(side * 0.22, 1.02, 0.42);
        const primaryFeather = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.46, 0.13, 0.055)),
          trimMetalMat
        );
        primaryFeather.position.set(side * 0.22, 0.08, 0);
        primaryFeather.rotation.z = side * 0.45;
        primaryFeather.castShadow = true;
        const secFeather = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.34, 0.11, 0.05)),
          secondaryMat
        );
        secFeather.position.set(side * 0.17, -0.06, -0.01);
        secFeather.rotation.z = side * 0.24;
        wGroup.add(primaryFeather, secFeather);
        wGroup.rotation.y = side * -0.45;
        accessoryGroup.add(wGroup);
      }
    }

    torsoGroup.add(outfitGroup, accessoryGroup);
  };

  rebuildModularParts();

  // Spinning golden stumble halo overhead
  const stumbleHalo = new THREE.Group();
  stumbleHalo.position.set(0, 1.98, 0);
  stumbleHalo.visible = false;
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.095, 0));
  const starMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
    stumbleHalo.add(star);
  }
  root.add(stumbleHalo);

  // Soft contact shadow disc
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.5, 1.5));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex ?? undefined,
      color: contactShadowTex ? 0xffffff : 0x050b1d,
      transparent: true,
      depthWrite: false,
      opacity: contactShadowTex ? 0.65 : 0.4,
    })
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.03, 0);
  root.add(shadowMesh);

  let nameSprite: THREE.Sprite | null = null;
  if (labelName) {
    nameSprite = createNameTagSprite(labelName, colors.secondaryColor);
    root.add(nameSprite);
  }

  let animTime = Math.random() * 8;
  let flipAngle = 0;
  let blinkTimer = 1.6 + Math.random() * 2.5;
  let blinkAmt = 1;
  let prevAnim: PlayerAnimState = 'idle';

  const rig: CharacterRig = {
    root,
    bodyPivot,
    torsoGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarfTail,
    stumbleHalo,
    shadowMesh,
    appearance,

    setAppearance(next: CharacterAppearance) {
      const safe = sanitizeAppearance(next);
      if (
        safe.colorId === appearance.colorId &&
        safe.outfit === appearance.outfit &&
        safe.accessory === appearance.accessory
      ) {
        return;
      }
      appearance = safe;
      rig.appearance = safe;
      colors = getColorPreset(safe.colorId);
      suitMat.color.set(colors.primaryColor);
      secondaryMat.color.set(colors.secondaryColor);
      trimMetalMat.color.set(colors.trimColor);
      shoeMat.color.set(colors.shoeColor);
      eyeGlowMat.color.set(colors.eyeGlowColor);
      eyeGlowMat.emissive.set(colors.eyeGlowColor);
      rebuildModularParts();
    },

    updateAnimation(dt, anim, horizSpeed, squashY, heightAboveGround) {
      animTime += dt;

      // Reset flip spin cleanly when entering spin states
      if (anim !== prevAnim && (anim === 'double_jump' || anim === 'roll' || anim === 'knockback')) {
        flipAngle = 0;
      }
      prevAnim = anim;

      const clampedH = Math.max(0, Math.min(8, heightAboveGround));
      const shadowScale = 1 - clampedH * 0.075;
      shadowMesh.position.y = -clampedH + 0.03;
      shadowMesh.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = Math.max(0, 0.65 - clampedH * 0.075);

      const sy = THREE.MathUtils.clamp(squashY, 0.72, 1.3);
      const sxz = 1 / Math.sqrt(sy);
      bodyPivot.scale.set(sxz, sy, sxz);

      stumbleHalo.visible = anim === 'stumble' || anim === 'knockback';
      if (stumbleHalo.visible) stumbleHalo.rotation.y += dt * (anim === 'knockback' ? 12 : 7);

      // Subtle periodic eye blink
      blinkTimer -= dt;
      if (blinkTimer <= 0) {
        if (blinkTimer < -0.14) {
          blinkTimer = 2.4 + Math.random() * 2.8;
          blinkAmt = 1;
        } else {
          blinkAmt = 0.14;
        }
      } else {
        blinkAmt = THREE.MathUtils.damp(blinkAmt, 1, 20, dt);
      }
      for (const eye of eyeMeshes) {
        eye.scale.y = blinkAmt;
      }

      // Booster nozzle emissive response (triggers gentle bloom glow on high preset)
      const boostGlow =
        anim === 'sprint' || anim === 'dash' || anim === 'double_jump' ? 1.55 : anim === 'run' ? 0.55 : 0.22;
      ventGlowMat.emissiveIntensity = THREE.MathUtils.damp(
        ventGlowMat.emissiveIntensity,
        boostGlow,
        10,
        dt
      );
      if (anim === 'dash' || anim === 'sprint') {
        ventGlowMat.emissive.setHex(0xf97316);
      } else if (anim === 'double_jump') {
        ventGlowMat.emissive.setHex(0xfbbf24);
      } else {
        ventGlowMat.emissive.setHex(0x38bdf8);
      }

      // Compute target pose for all 14 smooth blended states
      let tTorsoY = 0;
      let tTorsoRx = 0;
      let tTorsoRz = 0;
      let tPivotRx = 0;
      let tPivotY = 0;
      let tLArmRx = 0.08;
      let tRArmRx = 0.08;
      let tLArmRz = 0.18;
      let tRArmRz = -0.18;
      let tLLegRx = 0;
      let tRLegRx = 0;
      let blendLambda = 13;

      if (anim === 'walk') {
        const phase = animTime * 7.2;
        const s = Math.sin(phase);
        tTorsoY = Math.abs(Math.cos(phase)) * 0.055;
        tTorsoRx = -0.07;
        tTorsoRz = s * 0.04;
        tLArmRx = s * 0.45;
        tRArmRx = -s * 0.45;
        tLArmRz = 0.2;
        tRArmRz = -0.2;
        tLLegRx = -s * 0.48;
        tRLegRx = s * 0.48;
      } else if (anim === 'run') {
        const speedRatio = THREE.MathUtils.clamp(horizSpeed / 10.6, 0.55, 1.3);
        const phase = animTime * (9.8 + speedRatio * 2.4);
        const s = Math.sin(phase);
        tTorsoY = Math.abs(Math.cos(phase)) * 0.11;
        tTorsoRx = -0.22 * speedRatio;
        tTorsoRz = s * 0.08;
        tLArmRx = s * 0.98;
        tRArmRx = -s * 0.98;
        tLArmRz = 0.24;
        tRArmRz = -0.24;
        tLLegRx = -s * 0.88;
        tRLegRx = s * 0.88;
      } else if (anim === 'sprint') {
        const phase = animTime * 15.2;
        const s = Math.sin(phase);
        tTorsoY = Math.abs(Math.cos(phase)) * 0.16;
        tTorsoRx = -0.44;
        tTorsoRz = s * 0.11;
        tLArmRx = s * 1.32;
        tRArmRx = -s * 1.32;
        tLArmRz = 0.28;
        tRArmRz = -0.28;
        tLLegRx = -s * 1.18;
        tRLegRx = s * 1.18;
        blendLambda = 16;
      } else if (anim === 'jump') {
        tTorsoY = 0.07;
        tTorsoRx = -0.14;
        tLArmRx = -2.28;
        tRArmRx = -2.28;
        tLArmRz = 0.36;
        tRArmRz = -0.36;
        tLLegRx = -0.48;
        tRLegRx = 0.38;
      } else if (anim === 'double_jump') {
        flipAngle = Math.min(Math.PI * 2, flipAngle + dt * 13.5);
        tPivotRx = -flipAngle;
        tPivotY = 0.55 * Math.sin(Math.min(Math.PI, flipAngle * 0.5));
        tTorsoRx = -0.4;
        tLArmRx = -0.9;
        tRArmRx = -0.9;
        tLArmRz = 0.16;
        tRArmRz = -0.16;
        tLLegRx = -0.82;
        tRLegRx = -0.78;
        blendLambda = 20;
      } else if (anim === 'fall') {
        const flail = Math.sin(animTime * 14);
        tTorsoY = 0.04;
        tTorsoRx = 0.18;
        tTorsoRz = flail * 0.1;
        tLArmRx = -2.55 + flail * 0.32;
        tRArmRx = -2.55 - flail * 0.32;
        tLArmRz = 0.58;
        tRArmRz = -0.58;
        tLLegRx = 0.35 + flail * 0.24;
        tRLegRx = -0.28 - flail * 0.24;
      } else if (anim === 'land') {
        tTorsoY = -0.16;
        tTorsoRx = -0.32;
        tLArmRx = -0.65;
        tRArmRx = -0.65;
        tLArmRz = 0.52;
        tRArmRz = -0.52;
        tLLegRx = 0.55;
        tRLegRx = -0.35;
        blendLambda = 18;
      } else if (anim === 'slide') {
        tTorsoY = -0.14;
        tTorsoRx = 0.34;
        tTorsoRz = Math.sin(animTime * 5.2) * 0.14;
        tLArmRx = -0.85;
        tRArmRx = -0.85;
        tLArmRz = 0.78;
        tRArmRz = -0.78;
        tLLegRx = -0.72;
        tRLegRx = 0.38;
      } else if (anim === 'roll') {
        flipAngle = (flipAngle + dt * 16.5) % (Math.PI * 2);
        tPivotRx = -flipAngle;
        tPivotY = 0.42;
        tTorsoRx = -0.55;
        tLArmRx = -0.35;
        tRArmRx = -0.35;
        tLLegRx = -0.95;
        tRLegRx = -0.95;
        blendLambda = 22;
      } else if (anim === 'dash') {
        tTorsoY = 0.22;
        tTorsoRx = -1.04;
        tLArmRx = -2.8;
        tRArmRx = -2.8;
        tLArmRz = 0.16;
        tRArmRz = -0.16;
        tLLegRx = 0.74;
        tRLegRx = 0.56;
        blendLambda = 18;
      } else if (anim === 'stumble') {
        tTorsoY = 0.02;
        tTorsoRx = Math.sin(animTime * 15) * 0.42;
        tTorsoRz = Math.cos(animTime * 13) * 0.46;
        tLArmRx = -1.7 + Math.sin(animTime * 17) * 0.55;
        tRArmRx = -1.7 - Math.sin(animTime * 17) * 0.55;
        tLArmRz = 0.62;
        tRArmRz = -0.62;
        tLLegRx = Math.sin(animTime * 18) * 0.55;
        tRLegRx = -Math.sin(animTime * 18) * 0.55;
        blendLambda = 18;
      } else if (anim === 'knockback') {
        flipAngle += dt * 9.5;
        tPivotRx = Math.min(Math.PI * 1.4, flipAngle * 0.85);
        tPivotY = 0.46;
        tTorsoRz = Math.sin(animTime * 19) * 0.48;
        tLArmRx = -2.2 + Math.sin(animTime * 22) * 0.5;
        tRArmRx = -2.2 - Math.sin(animTime * 22) * 0.5;
        tLArmRz = 0.76;
        tRArmRz = -0.76;
        tLLegRx = 0.65;
        tRLegRx = -0.58;
        blendLambda = 18;
      } else if (anim === 'victory') {
        const hop = Math.abs(Math.sin(animTime * 6.8)) * 0.34;
        tTorsoY = hop;
        tTorsoRz = Math.sin(animTime * 4.5) * 0.11;
        tLArmRx = -2.68 + Math.sin(animTime * 10) * 0.24;
        tRArmRx = -2.68 - Math.sin(animTime * 10) * 0.24;
        tLArmRz = 0.5;
        tRArmRz = -0.5;
        tLLegRx = -hop * 0.85;
        tRLegRx = hop * 0.45;
      } else {
        // idle
        tTorsoY = Math.sin(animTime * 2.5) * 0.03;
        tTorsoRz = Math.sin(animTime * 1.2) * 0.025;
        tLArmRx = 0.08 + Math.sin(animTime * 2.5) * 0.05;
        tRArmRx = 0.08 - Math.sin(animTime * 2.5) * 0.05;
      }

      // Smoothly damp every joint to prevent harsh animation pops
      if (anim === 'double_jump' || anim === 'roll' || anim === 'knockback') {
        bodyPivot.rotation.x = tPivotRx;
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, tPivotY, 16, dt);
      } else {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0, 14, dt);
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0, 14, dt);
      }

      torsoGroup.position.y = THREE.MathUtils.damp(torsoGroup.position.y, tTorsoY, blendLambda, dt);
      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, tTorsoRx, blendLambda, dt);
      torsoGroup.rotation.z = THREE.MathUtils.damp(torsoGroup.rotation.z, tTorsoRz, blendLambda, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, tLArmRx, blendLambda, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, tRArmRx, blendLambda, dt);
      leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, tLArmRz, blendLambda, dt);
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, tRArmRz, blendLambda, dt);
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, tLLegRx, blendLambda, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, tRLegRx, blendLambda, dt);

      if (scarfTail) {
        const flutter =
          anim === 'sprint' || anim === 'dash' || anim === 'double_jump'
            ? 0.72 + Math.sin(animTime * 24) * 0.36
            : anim === 'run' || anim === 'walk' || anim === 'slide'
            ? 0.42 + Math.sin(animTime * 16) * 0.28
            : 0.12 + Math.sin(animTime * 4) * 0.1;
        scarfTail.rotation.x = THREE.MathUtils.damp(scarfTail.rotation.x, flutter, 14, dt);
      }
    },

    dispose() {
      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      if (nameSprite) {
        (nameSprite.material as THREE.SpriteMaterial).map?.dispose();
        nameSprite.material.dispose();
      }
    },
  };

  return rig;
}
