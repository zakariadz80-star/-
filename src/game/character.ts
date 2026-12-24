import * as THREE from 'three';
import {
  getColorPreset,
  sanitizeAppearance,
  type CharacterAppearance,
  type PlayerAnimState,
} from './types.ts';
import type { EmoteId } from './emotes.ts';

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
    heightAboveGround: number,
    activeEmote?: EmoteId | null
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
  let hatGroup = new THREE.Group();
  let maskGroup = new THREE.Group();
  let glassesGroup = new THREE.Group();
  let shoesGroup = new THREE.Group();
  let scarfTail: THREE.Group | null = null;
  let partGeos: THREE.BufferGeometry[] = [];
  let partMats: THREE.Material[] = [];
  const pGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    partGeos.push(g);
    return g;
  };
  const pMat = <T extends THREE.Material>(m: T): T => {
    partMats.push(m);
    return m;
  };
  torsoGroup.add(outfitGroup, accessoryGroup, hatGroup, maskGroup, glassesGroup);
  bodyPivot.add(shoesGroup);

  const rebuildModularParts = () => {
    torsoGroup.remove(outfitGroup, accessoryGroup, hatGroup, maskGroup, glassesGroup);
    bodyPivot.remove(shoesGroup);
    // Dispose transient geometries/materials from previous rebuild (prevents VRAM growth on rapid try-on)
    partGeos.forEach((g) => g.dispose());
    partMats.forEach((m) => m.dispose());
    partGeos = [];
    partMats = [];
    outfitGroup = new THREE.Group();
    accessoryGroup = new THREE.Group();
    hatGroup = new THREE.Group();
    maskGroup = new THREE.Group();
    glassesGroup = new THREE.Group();
    shoesGroup = new THREE.Group();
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
    } else if (appearance.outfit === 'knight') {
      const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.25 });
      disposables.materials.push(steel);
      const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.47, 0.44, 16)), steel);
      plate.position.set(0, 0.87, 0);
      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.34, 0.06)), trimMetalMat);
      crossV.position.set(0, 0.87, -0.48);
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.06)), trimMetalMat);
      crossH.position.set(0, 0.91, -0.48);
      for (const side of [-1, 1]) {
        const sh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), steel);
        sh.position.set(side * 0.46, 1.04, 0);
        outfitGroup.add(sh);
      }
      outfitGroup.add(plate, crossV, crossH);
    } else if (appearance.outfit === 'ninja') {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52 });
      disposables.materials.push(darkMat);
      const tunic = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.475, 0.46, 0.44, 18, 1, true)), darkMat);
      tunic.position.set(0, 0.85, 0);
      const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.055, 8, 22)), secondaryMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.set(0, 0.74, 0);
      const tail = new THREE.Group();
      tail.position.set(0, 1.0, 0.45);
      const ribbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.48, 0.04)), secondaryMat);
      ribbon.position.set(0, -0.22, 0.1);
      ribbon.rotation.x = 0.48;
      tail.add(ribbon);
      outfitGroup.add(tunic, belt, tail);
      scarfTail = tail;
    } else if (appearance.outfit === 'astronaut') {
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.1 });
      disposables.materials.push(whiteMat);
      const suit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.48, 0.45, 20)), whiteMat);
      suit.position.set(0, 0.86, 0);
      const pack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.48, 0.24)), whiteMat);
      pack.position.set(0, 0.9, 0.42);
      const btn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.06)), secondaryMat);
      btn.position.set(0, 0.92, -0.48);
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.43, 0.065, 8, 22)), trimMetalMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 1.08, 0);
      outfitGroup.add(suit, pack, btn, collar);
    } else if (appearance.outfit === 'pirate') {
      const coatMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 });
      disposables.materials.push(coatMat);
      const coat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.5, 0.46, 18, 1, true)), coatMat);
      coat.position.set(0, 0.84, 0);
      const sash = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.06, 8, 22)), trimMetalMat);
      sash.rotation.x = Math.PI / 2;
      sash.position.set(0, 0.72, 0);
      const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.14, 0.07)), trimMetalMat);
      buckle.position.set(0, 0.72, -0.49);
      outfitGroup.add(coat, sash, buckle);
    } else if (appearance.outfit === 'champion') {
      const champMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
        metalness: 0.72,
        roughness: 0.22,
      });
      disposables.materials.push(champMat);
      const shell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.47, 0.45, 22)), champMat);
      shell.position.set(0, 0.86, 0);
      const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), secondaryMat);
      star.position.set(0, 0.9, -0.49);
      const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.47, 0.06, 8, 24)), charcoalMat);
      belt.rotation.x = Math.PI / 2;
      belt.position.set(0, 0.72, 0);
      outfitGroup.add(shell, star, belt);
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
    } else if (appearance.accessory === 'halo') {
      const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      disposables.materials.push(haloMat);
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.045, 8, 24)), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 1.92, 0);
      accessoryGroup.add(halo);
    } else if (appearance.accessory === 'cape') {
      const capeTail = new THREE.Group();
      capeTail.position.set(0, 1.05, 0.4);
      const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.85, 0.055)), secondaryMat);
      cloth.position.set(0, -0.42, 0.12);
      cloth.rotation.x = 0.25;
      const trimBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.09, 0.065)), trimMetalMat);
      trimBar.position.set(0, -0.82, 0.22);
      trimBar.rotation.x = 0.25;
      capeTail.add(cloth, trimBar);
      accessoryGroup.add(capeTail);
      scarfTail = capeTail;
    }

    // --- HAT LAYER ---
    const hat = appearance.hat ?? 'none';
    if (hat === 'cap') {
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.39, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        secondaryMat
      );
      dome.position.set(0, 1.48, 0);
      const brim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.34)), trimMetalMat);
      brim.position.set(0, 1.5, -0.36);
      hatGroup.add(dome, brim);
    } else if (hat === 'party_hat') {
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.58, 12)), secondaryMat);
      cone.position.set(0, 1.86, 0);
      const pom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 8)), trimMetalMat);
      pom.position.set(0, 2.15, 0);
      hatGroup.add(cone, pom);
    } else if (hat === 'pirate_hat') {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.6 });
      disposables.materials.push(darkMat);
      const brim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.26, 0.32)), darkMat);
      brim.position.set(0, 1.72, 0);
      const emblem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), trimMetalMat);
      emblem.position.set(0, 1.72, -0.18);
      hatGroup.add(brim, emblem);
    } else if (hat === 'wizard') {
      const wizMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 });
      disposables.materials.push(wizMat);
      const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.06, 16)), wizMat);
      brim.position.set(0, 1.66, 0);
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.78, 14)), wizMat);
      cone.position.set(0, 2.04, 0.04);
      cone.rotation.x = 0.16;
      const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.09, 0)), trimMetalMat);
      star.position.set(0, 1.9, -0.22);
      hatGroup.add(brim, cone, star);
    } else if (hat === 'viking') {
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
      disposables.materials.push(ironMat, hornMat);
      const helm = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        ironMat
      );
      helm.position.set(0, 1.48, 0);
      hatGroup.add(helm);
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.42, 8)), hornMat);
        horn.position.set(s * 0.42, 1.72, 0);
        horn.rotation.z = s * -0.95;
        hatGroup.add(horn);
      }
    } else if (hat === 'bunny_ears') {
      const earMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
      const innerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
      disposables.materials.push(earMat, innerMat);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.09, 0.42, 6, 8)), earMat);
        ear.position.set(s * 0.18, 1.92, 0);
        ear.rotation.z = s * -0.14;
        const inner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.34, 0.04)), innerMat);
        inner.position.set(s * 0.18, 1.92, -0.08);
        inner.rotation.z = s * -0.14;
        hatGroup.add(ear, inner);
      }
    }

    // --- DEDICATED MASK LAYER (compatible with hats & glasses) ---
    const mask = appearance.mask ?? 'none';
    if (mask === 'hero_mask') {
      const maskMat = pMat(
        new THREE.MeshStandardMaterial({
          color: colors.secondaryColor,
          roughness: 0.34,
          metalness: 0.28,
        })
      );
      const wingGeo = pGeo(new THREE.BoxGeometry(0.62, 0.16, 0.08));
      const plate = new THREE.Mesh(wingGeo, maskMat);
      plate.position.set(0, 1.29, -0.455);
      maskGroup.add(plate);
      for (const s of [-1, 1]) {
        const browWing = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.085, 0.22, 4)), maskMat);
        browWing.position.set(s * 0.31, 1.38, -0.45);
        browWing.rotation.z = s * -0.95;
        browWing.rotation.y = s * 0.25;
        const eyeCut = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.15, 0.075, 0.095)), eyeGlowMat);
        eyeCut.position.set(s * 0.135, 1.285, -0.462);
        eyeCut.rotation.z = s * -0.14;
        maskGroup.add(browWing, eyeCut);
      }
      const noseCrest = new THREE.Mesh(pGeo(new THREE.OctahedronGeometry(0.055, 0)), trimMetalMat);
      noseCrest.position.set(0, 1.34, -0.49);
      maskGroup.add(noseCrest);
    } else if (mask === 'ninja_mask') {
      const clothMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.72,
          metalness: 0.08,
        })
      );
      const lowerWrap = new THREE.Mesh(
        pGeo(new THREE.CylinderGeometry(0.425, 0.41, 0.22, 22, 1, false, Math.PI * 0.58, Math.PI * 0.84)),
        clothMat
      );
      lowerWrap.position.set(0, 1.13, -0.06);
      const frontPatch = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.44, 0.16, 0.12)), clothMat);
      frontPatch.position.set(0, 1.14, -0.455);
      const headband = new THREE.Mesh(pGeo(new THREE.TorusGeometry(0.418, 0.032, 8, 26)), secondaryMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.set(0, 1.37, 0);
      const emblemPlate = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.24, 0.09, 0.04)), trimMetalMat);
      emblemPlate.position.set(0, 1.37, -0.425);
      maskGroup.add(lowerWrap, frontPatch, headband, emblemPlate);
    } else if (mask === 'fox_mask') {
      const porcelainMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.24,
          metalness: 0.12,
        })
      );
      const crimsonMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xe11d48,
          roughness: 0.35,
          metalness: 0.15,
        })
      );
      const faceBase = new THREE.Mesh(pGeo(new THREE.SphereGeometry(0.29, 18, 14)), porcelainMat);
      faceBase.scale.set(1.06, 0.86, 0.38);
      faceBase.position.set(0, 1.24, -0.45);
      const snout = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.11, 0.2, 4)), porcelainMat);
      snout.rotation.x = -Math.PI / 2;
      snout.rotation.z = Math.PI / 4;
      snout.position.set(0, 1.16, -0.56);
      const noseTip = new THREE.Mesh(pGeo(new THREE.SphereGeometry(0.035, 8, 8)), charcoalMat);
      noseTip.position.set(0, 1.16, -0.65);
      maskGroup.add(faceBase, snout, noseTip);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.095, 0.22, 4)), porcelainMat);
        ear.position.set(s * 0.21, 1.49, -0.42);
        ear.rotation.z = s * -0.28;
        const earMark = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.055, 0.14, 4)), crimsonMat);
        earMark.position.set(s * 0.21, 1.47, -0.455);
        earMark.rotation.z = s * -0.28;
        const cheekStripe = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.13, 0.035, 0.04)), crimsonMat);
        cheekStripe.position.set(s * 0.16, 1.17, -0.54);
        cheekStripe.rotation.z = s * 0.25;
        const eyeSlit = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.12, 0.038, 0.05)), charcoalMat);
        eyeSlit.position.set(s * 0.12, 1.28, -0.55);
        eyeSlit.rotation.z = s * -0.22;
        maskGroup.add(ear, earMark, cheekStripe, eyeSlit);
      }
    } else if (mask === 'robot_mask') {
      const chromeMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.2,
          metalness: 0.86,
        })
      );
      const ledMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 1.35,
          roughness: 0.15,
          metalness: 0.1,
        })
      );
      const shield = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.6, 0.38, 0.16)), chromeMat);
      shield.position.set(0, 1.25, -0.45);
      const jaw = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.46, 0.11, 0.19)), charcoalMat);
      jaw.position.set(0, 1.1, -0.465);
      const ledStrip = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.48, 0.085, 0.05)), ledMat);
      ledStrip.position.set(0, 1.28, -0.525);
      maskGroup.add(shield, jaw, ledStrip);
      for (const s of [-1, 1]) {
        const bolt = new THREE.Mesh(pGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 10)), trimMetalMat);
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(s * 0.33, 1.25, -0.44);
        maskGroup.add(bolt);
      }
      for (let i = -2; i <= 2; i++) {
        const grille = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.032, 0.06, 0.03)), ledMat);
        grille.position.set(i * 0.075, 1.1, -0.555);
        maskGroup.add(grille);
      }
    } else if (mask === 'party_mask') {
      const plumMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0x9333ea,
          roughness: 0.3,
          metalness: 0.45,
        })
      );
      const jewelMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xbe123c,
          emissiveIntensity: 0.45,
          roughness: 0.15,
          metalness: 0.6,
        })
      );
      const frame = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.62, 0.19, 0.09)), plumMat);
      frame.position.set(0, 1.27, -0.46);
      const goldTrim = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.64, 0.04, 0.1)), trimMetalMat);
      goldTrim.position.set(0, 1.36, -0.46);
      const gem = new THREE.Mesh(pGeo(new THREE.OctahedronGeometry(0.07, 0)), jewelMat);
      gem.position.set(0, 1.36, -0.51);
      maskGroup.add(frame, goldTrim, gem);
      for (let i = 0; i < 3; i++) {
        const feather = new THREE.Mesh(
          pGeo(new THREE.BoxGeometry(0.06, 0.28 + i * 0.04, 0.03)),
          i === 1 ? jewelMat : trimMetalMat
        );
        feather.position.set(0.32 + i * 0.04, 1.46 + i * 0.03, -0.44);
        feather.rotation.z = -0.35 - i * 0.22;
        maskGroup.add(feather);
      }
      for (const s of [-1, 1]) {
        const eyeRing = new THREE.Mesh(pGeo(new THREE.TorusGeometry(0.08, 0.02, 8, 16)), trimMetalMat);
        eyeRing.position.set(s * 0.145, 1.26, -0.505);
        maskGroup.add(eyeRing);
      }
    } else if (mask === 'dragon_gold') {
      const goldMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.35,
          roughness: 0.18,
          metalness: 0.9,
        })
      );
      const rubyEyeMat = pMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf97316,
          emissiveIntensity: 1.5,
          roughness: 0.12,
        })
      );
      const plate = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.58, 0.34, 0.18)), goldMat);
      plate.position.set(0, 1.26, -0.46);
      const snout = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.3, 0.16, 0.2)), goldMat);
      snout.position.set(0, 1.15, -0.54);
      const crest = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.09, 0.34, 5)), rubyEyeMat);
      crest.position.set(0, 1.52, -0.44);
      crest.rotation.x = -0.35;
      maskGroup.add(plate, snout, crest);
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(pGeo(new THREE.ConeGeometry(0.075, 0.42, 6)), goldMat);
        horn.position.set(s * 0.3, 1.5, -0.36);
        horn.rotation.z = s * -0.52;
        horn.rotation.x = -0.45;
        const eye = new THREE.Mesh(pGeo(new THREE.OctahedronGeometry(0.06, 0)), rubyEyeMat);
        eye.position.set(s * 0.145, 1.29, -0.555);
        eye.scale.set(1.25, 0.65, 0.5);
        const cheekFin = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.18, 0.065, 0.05)), goldMat);
        cheekFin.position.set(s * 0.33, 1.22, -0.44);
        cheekFin.rotation.z = s * -0.25;
        maskGroup.add(horn, eye, cheekFin);
      }
    }

    // --- GLASSES LAYER (offset slightly forward when mask is worn) ---
    const glasses = appearance.glasses ?? 'none';
    const glassesZOffset = mask === 'none' ? 0 : mask === 'hero_mask' || mask === 'party_mask' ? -0.095 : -0.115;
    if (glasses === 'shades' || glasses === 'cyber' || glasses === 'star_shades') {
      const glassColor =
        glasses === 'cyber' ? 0x06b6d4 : glasses === 'star_shades' ? 0xfacc15 : 0x0f172a;
      const gMat = pMat(
        new THREE.MeshStandardMaterial({
          color: glassColor,
          emissive: glasses === 'cyber' ? 0x06b6d4 : 0x000000,
          emissiveIntensity: glasses === 'cyber' ? 0.55 : 0,
          metalness: 0.72,
          roughness: 0.18,
        })
      );
      if (glasses === 'cyber') {
        const bar = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.56, 0.14, 0.12)), gMat);
        bar.position.set(0, 1.44, -0.39 + glassesZOffset);
        glassesGroup.add(bar);
      } else {
        for (const s of [-1, 1]) {
          const lens =
            glasses === 'star_shades'
              ? new THREE.Mesh(pGeo(new THREE.OctahedronGeometry(0.115, 0)), gMat)
              : new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.22, 0.14, 0.09)), gMat);
          lens.position.set(s * 0.14, 1.44, -0.39 + glassesZOffset);
          glassesGroup.add(lens);
        }
        const bridge = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.14, 0.035, 0.06)), trimMetalMat);
        bridge.position.set(0, 1.45, -0.4 + glassesZOffset);
        glassesGroup.add(bridge);
      }
    } else if (glasses === 'round_gold') {
      for (const s of [-1, 1]) {
        const rim = new THREE.Mesh(pGeo(new THREE.TorusGeometry(0.105, 0.022, 8, 16)), trimMetalMat);
        rim.position.set(s * 0.14, 1.44, -0.41 + glassesZOffset);
        glassesGroup.add(rim);
      }
    } else if (glasses === 'mask_hero') {
      const legacyMask = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.58, 0.2, 0.12)), secondaryMat);
      legacyMask.position.set(0, 1.44, -0.38 + glassesZOffset);
      glassesGroup.add(legacyMask);
    }

    // --- SHOE STYLE ACCENTS ---
    const shoeStyle = appearance.shoeStyle ?? 'classic';
    if (shoeStyle !== 'classic') {
      const accentColor =
        shoeStyle === 'golden'
          ? 0xfbbf24
          : shoeStyle === 'turbo'
          ? 0x06b6d4
          : shoeStyle === 'spring'
          ? 0x10b981
          : 0x92400e;
      const accentMat = pMat(
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: shoeStyle === 'turbo' ? 0x06b6d4 : 0x000000,
          emissiveIntensity: shoeStyle === 'turbo' ? 0.5 : 0,
          metalness: shoeStyle === 'golden' ? 0.85 : 0.25,
          roughness: shoeStyle === 'golden' ? 0.18 : 0.4,
        })
      );
      for (const s of [-1, 1]) {
        if (shoeStyle === 'spring') {
          const coil = new THREE.Mesh(pGeo(new THREE.TorusGeometry(0.13, 0.028, 6, 14)), accentMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(s * 0.2, 0.08, 0);
          shoesGroup.add(coil);
        } else {
          const cap = new THREE.Mesh(pGeo(new THREE.BoxGeometry(0.27, 0.14, 0.42)), accentMat);
          cap.position.set(s * 0.2, 0.1, -0.05);
          shoesGroup.add(cap);
        }
      }
    }

    torsoGroup.add(outfitGroup, accessoryGroup, hatGroup, maskGroup, glassesGroup);
    bodyPivot.add(shoesGroup);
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
        safe.accessory === appearance.accessory &&
        safe.hat === appearance.hat &&
        safe.mask === appearance.mask &&
        safe.glasses === appearance.glasses &&
        safe.shoeStyle === appearance.shoeStyle &&
        safe.emote === appearance.emote &&
        safe.victoryPose === appearance.victoryPose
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

    updateAnimation(dt, anim, horizSpeed, squashY, heightAboveGround, activeEmote) {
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
      } else if (anim === 'punch') {
        // Dynamic right-hook punch with planted stance, torso torque & high left guard
        tTorsoY = 0.04;
        tTorsoRx = -0.34;
        tTorsoRz = -0.12;
        tLArmRx = -1.45;
        tLArmRz = 0.42;
        tRArmRx = -1.78;
        tRArmRz = 0.18;
        tLLegRx = -0.45;
        tRLegRx = 0.52;
        blendLambda = 28;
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
      } else if (anim === 'emote') {
        const emote = appearance.emote ?? 'victory_hop';
        if (emote === 'wave') {
          tTorsoY = Math.sin(animTime * 3.5) * 0.05;
          tTorsoRz = Math.sin(animTime * 2.5) * 0.06;
          tLArmRx = -2.65;
          tLArmRz = 0.55 + Math.sin(animTime * 11) * 0.45;
          tRArmRx = 0.12;
          tRArmRz = -0.18;
        } else if (emote === 'spin_dance') {
          const hop = Math.abs(Math.sin(animTime * 8.5)) * 0.28;
          tTorsoY = hop;
          bodyPivot.rotation.y += dt * 7.2;
          tLArmRx = -1.65;
          tRArmRx = -1.65;
          tLArmRz = 0.95;
          tRArmRz = -0.95;
          tLLegRx = Math.sin(animTime * 10) * 0.45;
          tRLegRx = -Math.sin(animTime * 10) * 0.45;
        } else if (emote === 'muscle_flex') {
          tTorsoY = Math.abs(Math.sin(animTime * 4)) * 0.1;
          tTorsoRx = -0.12;
          tLArmRx = -1.5;
          tRArmRx = -1.5;
          tLArmRz = 1.25 + Math.sin(animTime * 7) * 0.18;
          tRArmRz = -1.25 - Math.sin(animTime * 7) * 0.18;
        } else if (emote === 'robot') {
          const step = Math.floor(animTime * 5) % 2 === 0 ? 1 : -1;
          tTorsoRz = step * 0.12;
          tLArmRx = step > 0 ? -1.4 : -0.3;
          tRArmRx = step > 0 ? -0.3 : -1.4;
          tLLegRx = step * 0.3;
          tRLegRx = -step * 0.3;
          blendLambda = 28;
        } else if (emote === 'clap') {
          tTorsoY = Math.abs(Math.sin(animTime * 7)) * 0.14;
          tLArmRx = -1.45;
          tRArmRx = -1.45;
          tLArmRz = -0.25 + Math.abs(Math.sin(animTime * 12)) * 0.52;
          tRArmRz = 0.25 - Math.abs(Math.sin(animTime * 12)) * 0.52;
        } else {
          // victory_hop emote
          const hop = Math.abs(Math.sin(animTime * 6.8)) * 0.32;
          tTorsoY = hop;
          tTorsoRz = Math.sin(animTime * 4.5) * 0.11;
          tLArmRx = -2.68 + Math.sin(animTime * 10) * 0.24;
          tRArmRx = -2.68 - Math.sin(animTime * 10) * 0.24;
          tLArmRz = 0.5;
          tRArmRz = -0.5;
          tLLegRx = -hop * 0.85;
          tRLegRx = hop * 0.45;
        }
      } else if (anim === 'victory') {
        const pose = appearance.victoryPose ?? 'champion_cheer';
        if (pose === 'crowd_wave') {
          tTorsoY = Math.abs(Math.sin(animTime * 4.2)) * 0.12;
          tTorsoRz = Math.sin(animTime * 2.8) * 0.08;
          tLArmRx = -2.7;
          tRArmRx = -2.7;
          tLArmRz = 0.45 + Math.sin(animTime * 9.5) * 0.38;
          tRArmRz = -0.45 - Math.sin(animTime * 9.5) * 0.38;
        } else if (pose === 'super_stance') {
          tTorsoY = 0.05 + Math.sin(animTime * 3.0) * 0.03;
          tTorsoRx = -0.14;
          tTorsoRz = 0;
          tLArmRx = -0.35;
          tRArmRx = -0.35;
          tLArmRz = 0.72;
          tRArmRz = -0.72;
          tLLegRx = -0.22;
          tRLegRx = 0.22;
        } else if (pose === 'crown_salute') {
          tTorsoY = Math.abs(Math.sin(animTime * 3.6)) * 0.08;
          tTorsoRx = -0.06;
          tLArmRx = -2.15;
          tLArmRz = 0.25 + Math.sin(animTime * 5) * 0.08;
          tRArmRx = -0.15;
          tRArmRz = -0.55;
        } else if (pose === 'victory_spin') {
          tTorsoY = Math.abs(Math.sin(animTime * 7.5)) * 0.34;
          bodyPivot.rotation.y += dt * 6.4;
          tLArmRx = -2.45;
          tRArmRx = -2.45;
          tLArmRz = 0.7;
          tRArmRz = -0.7;
          tLLegRx = -0.35;
          tRLegRx = 0.35;
        } else if (pose === 'golden_ascend') {
          tTorsoY = 0.28 + Math.sin(animTime * 3.8) * 0.14;
          tTorsoRx = -0.16;
          bodyPivot.rotation.y += dt * 1.4;
          tLArmRx = -2.75;
          tRArmRx = -2.75;
          tLArmRz = 0.55 + Math.sin(animTime * 6) * 0.15;
          tRArmRz = -0.55 - Math.sin(animTime * 6) * 0.15;
          tLLegRx = 0.25;
          tRLegRx = 0.35;
          ventGlowMat.emissive.setHex(0xfacc15);
          ventGlowMat.emissiveIntensity = 1.65;
        } else {
          // champion_cheer
          const hop = Math.abs(Math.sin(animTime * 6.2)) * 0.36;
          tTorsoY = hop;
          tTorsoRz = Math.sin(animTime * 4.2) * 0.12;
          tLArmRx = -2.65 + Math.sin(animTime * 9) * 0.26;
          tRArmRx = -2.65 - Math.sin(animTime * 9) * 0.26;
          tLArmRz = 0.52;
          tRArmRz = -0.52;
          tLLegRx = -hop * 0.85;
          tRLegRx = hop * 0.45;
        }
      } else {
        // idle
        tTorsoY = Math.sin(animTime * 2.5) * 0.03;
        tTorsoRz = Math.sin(animTime * 1.2) * 0.025;
        tLArmRx = 0.08 + Math.sin(animTime * 2.5) * 0.05;
        tRArmRx = 0.08 - Math.sin(animTime * 2.5) * 0.05;
      }

      // Expressive visual emote pose override (ZERO audio)
      if (activeEmote && anim !== 'knockback' && anim !== 'double_jump' && anim !== 'roll' && anim !== 'punch') {
        const isMoving = horizSpeed > 1.2;
        blendLambda = 18;
        if (activeEmote === 'laugh') {
          tTorsoY = Math.abs(Math.sin(animTime * 13)) * 0.16;
          tTorsoRx = 0.24 + Math.sin(animTime * 16) * 0.14;
          tTorsoRz = Math.sin(animTime * 9) * 0.12;
          tLArmRx = -0.85 + Math.sin(animTime * 14) * 0.15;
          tRArmRx = -0.85 - Math.sin(animTime * 14) * 0.15;
          tLArmRz = 0.12;
          tRArmRz = -0.12;
        } else if (activeEmote === 'angry') {
          tTorsoY = Math.abs(Math.sin(animTime * 10)) * 0.08;
          tTorsoRx = -0.28 + Math.sin(animTime * 20) * 0.06;
          tTorsoRz = Math.sin(animTime * 18) * 0.14;
          tLArmRx = -0.55;
          tRArmRx = -0.55;
          tLArmRz = 0.65 + Math.sin(animTime * 18) * 0.22;
          tRArmRz = -0.65 - Math.sin(animTime * 18) * 0.22;
          if (!isMoving) {
            tLLegRx = Math.sin(animTime * 14) * 0.48;
            tRLegRx = -Math.sin(animTime * 14) * 0.48;
          }
        } else if (activeEmote === 'cry') {
          tTorsoY = -0.1 + Math.sin(animTime * 12) * 0.04;
          tTorsoRx = -0.34;
          tTorsoRz = Math.sin(animTime * 7) * 0.1;
          tLArmRx = -2.25 + Math.sin(animTime * 12) * 0.12;
          tRArmRx = -2.25 - Math.sin(animTime * 12) * 0.12;
          tLArmRz = -0.18;
          tRArmRz = 0.18;
        } else if (activeEmote === 'surprise') {
          tTorsoY = 0.26 + Math.abs(Math.sin(animTime * 10)) * 0.08;
          tTorsoRx = 0.28;
          tLArmRx = -2.35;
          tRArmRx = -2.35;
          tLArmRz = 0.95;
          tRArmRz = -0.95;
          if (!isMoving) {
            tLLegRx = 0.35;
            tRLegRx = -0.25;
          }
        } else if (activeEmote === 'clap') {
          tTorsoY = Math.abs(Math.sin(animTime * 8)) * 0.12;
          tLArmRx = -1.48;
          tRArmRx = -1.48;
          const clapAmt = Math.abs(Math.sin(animTime * 13)) * 0.56;
          tLArmRz = -0.28 + clapAmt;
          tRArmRz = 0.28 - clapAmt;
        } else if (activeEmote === 'cheer') {
          const hop = Math.abs(Math.sin(animTime * 8.2)) * 0.28;
          tTorsoY = hop;
          tTorsoRz = Math.sin(animTime * 5) * 0.12;
          tLArmRx = -2.68 + Math.sin(animTime * 11) * 0.26;
          tRArmRx = -2.68 - Math.sin(animTime * 11) * 0.26;
          tLArmRz = 0.54;
          tRArmRz = -0.54;
          if (!isMoving) {
            tLLegRx = -hop * 0.7;
            tRLegRx = hop * 0.5;
          }
        } else if (activeEmote === 'dance') {
          tTorsoY = Math.abs(Math.sin(animTime * 9)) * 0.24;
          tTorsoRz = Math.sin(animTime * 5.2) * 0.18;
          if (!isMoving) {
            bodyPivot.rotation.y += dt * 6.5;
            tLLegRx = Math.sin(animTime * 10) * 0.48;
            tRLegRx = -Math.sin(animTime * 10) * 0.48;
          }
          tLArmRx = -1.65 + Math.sin(animTime * 10) * 0.7;
          tRArmRx = -1.65 - Math.sin(animTime * 10) * 0.7;
          tLArmRz = 0.85;
          tRArmRz = -0.85;
        } else if (activeEmote === 'win') {
          const hop = Math.abs(Math.sin(animTime * 6.5)) * 0.34;
          tTorsoY = hop;
          tTorsoRx = -0.08;
          tLArmRx = -2.75;
          tRArmRx = -2.75;
          tLArmRz = 0.58 + Math.sin(animTime * 8) * 0.2;
          tRArmRz = -0.58 - Math.sin(animTime * 8) * 0.2;
          ventGlowMat.emissive.setHex(0xfacc15);
          ventGlowMat.emissiveIntensity = 1.6;
        } else if (activeEmote === 'success') {
          const hop = Math.abs(Math.sin(animTime * 5.8)) * 0.2;
          tTorsoY = hop;
          tTorsoRx = -0.14;
          tTorsoRz = Math.sin(animTime * 4) * 0.08;
          tRArmRx = -2.45 + Math.sin(animTime * 9.5) * 0.25;
          tRArmRz = -0.32;
          tLArmRx = -0.65;
          tLArmRz = 0.55;
          ventGlowMat.emissive.setHex(0x22c55e);
          ventGlowMat.emissiveIntensity = 1.4;
        }
      }

      // Smoothly damp every joint to prevent harsh animation pops
      if (anim === 'double_jump' || anim === 'roll' || anim === 'knockback') {
        bodyPivot.rotation.x = tPivotRx;
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, tPivotY, 16, dt);
      } else {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0, 14, dt);
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0, 14, dt);
      }
      const isSpinningCelebration =
        (anim === 'emote' && (appearance.emote ?? 'victory_hop') === 'spin_dance') ||
        (anim === 'victory' &&
          ((appearance.victoryPose ?? 'champion_cheer') === 'victory_spin' ||
            (appearance.victoryPose ?? 'champion_cheer') === 'golden_ascend'));
      if (!isSpinningCelebration) {
        bodyPivot.rotation.y = THREE.MathUtils.damp(bodyPivot.rotation.y, 0, 10, dt);
      }

      torsoGroup.position.y = THREE.MathUtils.damp(torsoGroup.position.y, tTorsoY, blendLambda, dt);
      torsoGroup.rotation.x = THREE.MathUtils.damp(torsoGroup.rotation.x, tTorsoRx, blendLambda, dt);
      torsoGroup.rotation.z = THREE.MathUtils.damp(torsoGroup.rotation.z, tTorsoRz, blendLambda, dt);
      const tTorsoRy =
        anim === 'punch'
          ? 0.58
          : anim === 'walk'
          ? Math.sin(animTime * 7.2) * 0.08
          : anim === 'run'
          ? Math.sin(animTime * 12) * 0.14
          : anim === 'sprint'
          ? Math.sin(animTime * 15.2) * 0.18
          : anim === 'idle'
          ? Math.sin(animTime * 1.1) * 0.045
          : 0;
      torsoGroup.rotation.y = THREE.MathUtils.damp(torsoGroup.rotation.y, tTorsoRy, blendLambda, dt);
      leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, tLArmRx, blendLambda, dt);
      rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, tRArmRx, blendLambda, dt);
      leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, tLArmRz, blendLambda, dt);
      rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, tRArmRz, blendLambda, dt);
      leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, tLLegRx, blendLambda, dt);
      rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, tRLegRx, blendLambda, dt);

      if (scarfTail) {
        const speedBoost = Math.min(0.65, horizSpeed * 0.045);
        const flutter =
          anim === 'sprint' || anim === 'dash' || anim === 'double_jump'
            ? 0.72 + speedBoost * 0.45 + Math.sin(animTime * 24) * 0.36
            : anim === 'run' || anim === 'walk' || anim === 'slide'
            ? 0.36 + speedBoost + Math.sin(animTime * (12 + horizSpeed * 0.45)) * 0.28
            : 0.12 + Math.sin(animTime * 3.8) * 0.1;
        scarfTail.rotation.x = THREE.MathUtils.damp(scarfTail.rotation.x, flutter, 14, dt);
      }
    },

    dispose() {
      partGeos.forEach((g) => g.dispose());
      partMats.forEach((m) => m.dispose());
      partGeos = [];
      partMats = [];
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
