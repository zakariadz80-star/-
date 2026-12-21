import * as THREE from 'three';
import type { StageDefinition } from './stages.ts';

interface SceneryTheme {
  mountainColor: number;
  mountainEmissive: number;
  pylonColor: number;
  pylonTrimColor: number;
  lanternColor: number;
  bannerA: number;
  bannerB: number;
  hasGears: boolean;
  gearColor: number;
  ringColor: number;
  grandstandColor: number;
  spireCount: number;
}

const STAGE_THEMES: Record<string, SceneryTheme> = {
  hammers_hell: {
    // Flagship Royal Twilight Colosseum
    mountainColor: 0x162244,
    mountainEmissive: 0x090f24,
    pylonColor: 0x1e2d5c,
    pylonTrimColor: 0xe6a817,
    lanternColor: 0xf97316,
    bannerA: 0xd92652,
    bannerB: 0xe6a817,
    hasGears: true,
    gearColor: 0x475569,
    ringColor: 0xf59e0b,
    grandstandColor: 0x142042,
    spireCount: 22,
  },
  falling_path: {
    // Suspended Ancient Sky Ruins
    mountainColor: 0x261a47,
    mountainEmissive: 0x120b28,
    pylonColor: 0x3b2a68,
    pylonTrimColor: 0xf59e0b,
    lanternColor: 0xfbbf24,
    bannerA: 0x7c3aed,
    bannerB: 0xf59e0b,
    hasGears: false,
    gearColor: 0x4c1d95,
    ringColor: 0xa78bfa,
    grandstandColor: 0x221740,
    spireCount: 20,
  },
  crazy_vortex: {
    // Aero Wind-Turbine Canyon
    mountainColor: 0x132b46,
    mountainEmissive: 0x071525,
    pylonColor: 0x1e3a5f,
    pylonTrimColor: 0x10b981,
    lanternColor: 0x34d399,
    bannerA: 0x059669,
    bannerB: 0x38bdf8,
    hasGears: true,
    gearColor: 0x0284c7,
    ringColor: 0x2dd4bf,
    grandstandColor: 0x102840,
    spireCount: 20,
  },
  ice_race: {
    // Glacial Summit Stadium
    mountainColor: 0x1e3a6e,
    mountainEmissive: 0x0c2246,
    pylonColor: 0x25508a,
    pylonTrimColor: 0xe0f2fe,
    lanternColor: 0x7dd3fc,
    bannerA: 0x0ea5e9,
    bannerB: 0xe0f2fe,
    hasGears: false,
    gearColor: 0x38bdf8,
    ringColor: 0x7dd3fc,
    grandstandColor: 0x1b3662,
    spireCount: 24,
  },
  volcano_fire: {
    // Active Caldera Foundry
    mountainColor: 0x261212,
    mountainEmissive: 0x380c08,
    pylonColor: 0x2e1f1d,
    pylonTrimColor: 0xea580c,
    lanternColor: 0xff6b2b,
    bannerA: 0xdc2626,
    bannerB: 0xf97316,
    hasGears: true,
    gearColor: 0x3f2d2a,
    ringColor: 0xf97316,
    grandstandColor: 0x241313,
    spireCount: 24,
  },
  heroes_tower: {
    // Vertical Royal Sky Citadel
    mountainColor: 0x1b244e,
    mountainEmissive: 0x0b122c,
    pylonColor: 0x25356e,
    pylonTrimColor: 0xfbbf24,
    lanternColor: 0xfde68a,
    bannerA: 0x10b981,
    bannerB: 0xfbbf24,
    hasGears: true,
    gearColor: 0xe6a817,
    ringColor: 0x38bdf8,
    grandstandColor: 0x152048,
    spireCount: 22,
  },
  mirror_team: {
    // Dual Crystal Mirror Palace
    mountainColor: 0x162b5c,
    mountainEmissive: 0x091636,
    pylonColor: 0x1e3c78,
    pylonTrimColor: 0xbae6fd,
    lanternColor: 0x38bdf8,
    bannerA: 0x0284c7,
    bannerB: 0xd92652,
    hasGears: false,
    gearColor: 0x38bdf8,
    ringColor: 0xfde68a,
    grandstandColor: 0x132652,
    spireCount: 22,
  },
  chain_team: {
    // Molten Iron Foundry
    mountainColor: 0x241312,
    mountainEmissive: 0x301008,
    pylonColor: 0x332422,
    pylonTrimColor: 0xd97706,
    lanternColor: 0xf59e0b,
    bannerA: 0xb45309,
    bannerB: 0xdc2626,
    hasGears: true,
    gearColor: 0x475569,
    ringColor: 0xf59e0b,
    grandstandColor: 0x201211,
    spireCount: 24,
  },
  balloon_slide: {
    // Sunny Tropical Waterpark Resort
    mountainColor: 0x0ea5e9,
    mountainEmissive: 0x0369a1,
    pylonColor: 0x0284c7,
    pylonTrimColor: 0xfde047,
    lanternColor: 0xfb7185,
    bannerA: 0xfb7185,
    bannerB: 0xfde047,
    hasGears: false,
    gearColor: 0x38bdf8,
    ringColor: 0x7dd3fc,
    grandstandColor: 0x0369a1,
    spireCount: 16,
  },
};

function makeGearGroup(
  radius: number,
  thickness: number,
  teeth: number,
  mat: THREE.Material,
  centerMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius, thickness * 0.48, 8, 22)),
    mat
  );
  g.add(rim);

  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.3, 12)),
    centerMat
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const spokeGeo = trackGeo(new THREE.BoxGeometry(radius * 1.85, thickness * 0.35, thickness * 0.45));
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeo, mat);
    spoke.rotation.z = (i * Math.PI) / 3;
    g.add(spoke);
  }

  const toothGeo = trackGeo(new THREE.BoxGeometry(radius * 0.24, radius * 0.28, thickness * 0.85));
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * (radius + thickness * 0.55), Math.sin(a) * (radius + thickness * 0.55), 0);
    t.rotation.z = a;
    g.add(t);
  }
  return g;
}

export function buildThemedWorldScenery(
  def: StageDefinition,
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  animCallbacks: ((time: number, dt: number) => void)[]
): void {
  // Monster Mansion is a self-contained indoor architectural space
  if (def.id === 'monster_mansion') return;
  const theme = STAGE_THEMES[def.id] ?? STAGE_THEMES.hammers_hell;
  const dummy = new THREE.Object3D();

  // 1. Distant Mountain / Crater / Glacier Ring (InstancedMesh = 1 draw call!)
  const peakGeo = trackGeo(new THREE.ConeGeometry(16, 48, 6));
  const peakMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.mountainColor,
      emissive: theme.mountainEmissive,
      emissiveIntensity: 0.45,
      roughness: 0.9,
      metalness: 0.08,
      flatShading: true,
    })
  );
  const peakCount = theme.spireCount;
  const peaks = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
  const centerZ = def.finishType === 'height' ? 0 : (def.startZ + def.finishZ) * 0.5;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2;
    const rx = def.finishType === 'height' ? 78 + (i % 3) * 18 : 72 + (i % 4) * 16;
    const rz = def.finishType === 'height' ? 78 + (i % 3) * 18 : 138 + (i % 3) * 20;
    const sY = 0.72 + ((i * 37) % 10) * 0.085;
    const sXZ = 0.9 + ((i * 19) % 7) * 0.16;
    dummy.position.set(
      Math.cos(angle) * rx,
      -26 + sY * 14,
      centerZ + Math.sin(angle) * rz
    );
    dummy.rotation.set(0, angle * 1.7, 0);
    dummy.scale.set(sXZ, sY, sXZ);
    dummy.updateMatrix();
    peaks.setMatrixAt(i, dummy.matrix);
  }
  peaks.instanceMatrix.needsUpdate = true;
  group.add(peaks);

  // 2. Monumental Stadium Pylons + Glowing Lantern Caps (2 InstancedMeshes total!)
  const isVertical = def.finishType === 'height';
  const pylonPositions: { x: number; y: number; z: number; h: number }[] = [];

  if (isVertical) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      pylonPositions.push({
        x: Math.cos(a) * 28,
        y: 12,
        z: Math.sin(a) * 28,
        h: 48,
      });
    }
  } else {
    for (let z = 6; z >= def.finishZ - 14; z -= 24) {
      pylonPositions.push({ x: -18.5, y: -2, z, h: 24 });
      pylonPositions.push({ x: 18.5, y: -2, z, h: 24 });
    }
  }

  const pylonGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.85, 1, 8));
  const pylonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.pylonColor,
      roughness: 0.56,
      metalness: 0.34,
    })
  );
  const pylonInst = new THREE.InstancedMesh(pylonGeo, pylonMat, pylonPositions.length);

  const lanternGeo = trackGeo(new THREE.OctahedronGeometry(1.45, 0));
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.lanternColor,
      emissive: theme.lanternColor,
      emissiveIntensity: 1.35, // pops gently under selective bloom!
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, pylonPositions.length);

  const capGeo = trackGeo(new THREE.TorusGeometry(1.65, 0.22, 6, 14));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.pylonTrimColor,
      roughness: 0.26,
      metalness: 0.78,
    })
  );
  const capInst = new THREE.InstancedMesh(capGeo, capMat, pylonPositions.length);

  pylonPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, p.h, 1);
    dummy.updateMatrix();
    pylonInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + p.h * 0.5 + 1.5, p.z);
    dummy.rotation.set(0, idx * 0.4, 0);
    dummy.scale.set(1, 1.15, 1);
    dummy.updateMatrix();
    lanternInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, p.y + p.h * 0.5 - 0.1, p.z);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);
  });
  pylonInst.instanceMatrix.needsUpdate = true;
  lanternInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  group.add(pylonInst, lanternInst, capInst);

  // 3. Waving Festival Banners & Flags (animated gently in wind)
  const bannerGeo = trackGeo(new THREE.PlaneGeometry(1.8, 5.2, 1, 3));
  const bannerMatA = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.bannerA,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const bannerMatB = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.bannerB,
      roughness: 0.65,
      metalness: 0.18,
      side: THREE.DoubleSide,
    })
  );
  const bannerMeshes: THREE.Mesh[] = [];
  pylonPositions.forEach((p, idx) => {
    const b = new THREE.Mesh(bannerGeo, idx % 2 === 0 ? bannerMatA : bannerMatB);
    const inward = p.x < 0 ? 1 : -1;
    b.position.set(p.x + inward * 1.9, p.y + p.h * 0.35, p.z);
    b.rotation.y = inward > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    group.add(b);
    bannerMeshes.push(b);
  });

  // 4. Stepped Colosseum Grandstands flanking straight arenas (gives real stadium scale!)
  if (!isVertical) {
    const standGeo = trackGeo(new THREE.BoxGeometry(5.5, 4.2, 26));
    const standMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.grandstandColor,
        roughness: 0.72,
        metalness: 0.16,
      })
    );
    const standSpots: number[] = [-18, -68, -118];
    const stands = new THREE.InstancedMesh(standGeo, standMat, standSpots.length * 4);
    let sIdx = 0;
    for (const sz of standSpots) {
      for (const side of [-1, 1]) {
        // Lower & upper tier
        dummy.position.set(side * 25.5, -2.5, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        stands.setMatrixAt(sIdx++, dummy.matrix);

        dummy.position.set(side * 30.2, 2.2, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1.35, 1.05);
        dummy.updateMatrix();
        stands.setMatrixAt(sIdx++, dummy.matrix);
      }
    }
    stands.instanceMatrix.needsUpdate = true;
    group.add(stands);
  }

  // 5. Giant Turning Mechanical Gears (signature monumental motion!)
  const spinningGears: { obj: THREE.Object3D; speed: number }[] = [];
  if (theme.hasGears) {
    const gearMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.gearColor,
        roughness: 0.42,
        metalness: 0.68,
      })
    );
    const hubMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: theme.pylonTrimColor,
        emissive: theme.pylonTrimColor,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.75,
      })
    );
    const gearSpots: [number, number, number, number, number][] = isVertical
      ? [
          [-26, 8, -14, 7.2, 0.25],
          [26, 20, 10, 6.4, -0.3],
          [-20, 30, 22, 5.8, 0.35],
        ]
      : [
          [-28, 6, -32, 7.5, 0.26],
          [29, 10, -56, 8.8, -0.22],
          [-27, 8, -94, 7.0, 0.32],
          [28, 7, -132, 8.2, -0.28],
        ];
    gearSpots.forEach(([gx, gy, gz, gr, speed]) => {
      const gear = makeGearGroup(gr, 1.1, 12, gearMat, hubMat, trackGeo);
      gear.position.set(gx, gy, gz);
      gear.rotation.y = Math.PI * 0.5;
      group.add(gear);
      spinningGears.push({ obj: gear, speed });
    });
  }

  // 6. Floating Overhead Halo Rings framing course sightlines
  const haloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: theme.ringColor,
      emissive: theme.ringColor,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      metalness: 0.55,
    })
  );
  const haloRings: THREE.Mesh[] = [];
  if (isVertical) {
    const hGeo = trackGeo(new THREE.TorusGeometry(20, 0.45, 8, 42));
    [8, 22, 36].forEach((hy, idx) => {
      const r = new THREE.Mesh(hGeo, haloMat);
      r.position.set(0, hy, 0);
      r.rotation.x = Math.PI / 2;
      r.scale.setScalar(1 + idx * 0.08);
      group.add(r);
      haloRings.push(r);
    });
  } else {
    const hGeo = trackGeo(new THREE.TorusGeometry(19, 0.38, 8, 40));
    [-34, -84, -134].forEach((hz) => {
      const r = new THREE.Mesh(hGeo, haloMat);
      r.position.set(0, 8.5, hz);
      group.add(r);
      haloRings.push(r);
    });
  }

  // Single lightweight animation callback for all world props
  animCallbacks.push((time) => {
    for (let i = 0; i < bannerMeshes.length; i++) {
      const b = bannerMeshes[i];
      b.rotation.z = Math.sin(time * 2.4 + i * 0.8) * 0.14;
    }
    for (let i = 0; i < spinningGears.length; i++) {
      const sg = spinningGears[i];
      sg.obj.rotation.x = time * sg.speed;
    }
    for (let i = 0; i < haloRings.length; i++) {
      const hr = haloRings[i];
      if (isVertical) {
        hr.rotation.z = time * (0.18 + i * 0.06);
      } else {
        hr.rotation.z = Math.sin(time * 0.35 + i) * 0.08;
      }
    }
  });
}
