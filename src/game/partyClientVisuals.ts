import * as THREE from 'three';
import type { StageLevel } from './levelTypes.ts';
import type { PartyMatchState } from './partyTypes.ts';

/**
 * Manages live 3D visual entities for all 6 party modes (bomb indicator,
 * monster aura, treasure chests, capture zone colors, rising lava height,
 * and giant soccer ball sync). Keeps engine.ts clean and avoids per-frame allocations.
 */
export class PartyClientVisuals {
  private bombGroup: THREE.Group;
  private bombFuseMat: THREE.MeshBasicMaterial;
  private monsterAura: THREE.Mesh;
  private chestMap = new Map<string, THREE.Group>();
  private scene: THREE.Scene;
  private attachedChestParent: THREE.Object3D | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Hot Bomb 3D indicator hovering over current holder
    this.bombGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 })
    );
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    band.rotation.x = Math.PI / 2;
    this.bombFuseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), this.bombFuseMat);
    spark.position.set(0.32, 0.85, 0);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    neck.position.set(0, 0.68, 0);
    this.bombGroup.add(body, band, neck, spark);
    this.bombGroup.visible = false;
    scene.add(this.bombGroup);

    // Monster Aura ring underneath the seeker in Hide & Seek
    this.monsterAura = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.65, 28),
      new THREE.MeshBasicMaterial({
        color: 0xd946ef,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.monsterAura.rotation.x = -Math.PI / 2;
    this.monsterAura.visible = false;
    scene.add(this.monsterAura);
  }

  public clearChests(): void {
    for (const grp of this.chestMap.values()) {
      grp.parent?.remove(grp);
    }
    this.chestMap.clear();
    this.attachedChestParent = null;
  }

  public hideAll(): void {
    this.bombGroup.visible = false;
    this.monsterAura.visible = false;
  }

  private createChestMesh(rarity: 'gold' | 'ruby' | 'crown'): THREE.Group {
    const g = new THREE.Group();
    const baseHex = rarity === 'crown' ? 0xfacc15 : rarity === 'ruby' ? 0xf43f5e : 0xf59e0b;
    const glowHex = rarity === 'crown' ? 0xfef08a : rarity === 'ruby' ? 0xfda4af : 0xfde68a;
    const mat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: baseHex,
      emissiveIntensity: rarity === 'crown' ? 0.55 : 0.32,
      metalness: 0.55,
      roughness: 0.28,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.22,
    });

    if (rarity === 'crown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 0.52, 8), mat);
      band.position.y = 0.55;
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), trimMat);
      top.position.y = 1.05;
      g.add(band, top);
    } else if (rarity === 'ruby') {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), mat);
      gem.position.y = 0.72;
      g.add(gem);
    } else {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.85), mat);
      box.position.y = 0.42;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.26, 0.92), trimMat);
      lid.position.y = 0.88;
      g.add(box, lid);
    }
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 20),
      new THREE.MeshBasicMaterial({ color: glowHex, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    g.add(halo);
    return g;
  }

  public update(
    level: StageLevel,
    partyState: PartyMatchState | null,
    getPlayerPos: (id: string) => { x: number; y: number; z: number } | null,
    timeSec: number,
    dt: number
  ): void {
    if (!partyState) {
      this.hideAll();
      return;
    }

    // 1. Team War capture zone coloring
    if (partyState.mode === 'team_war' && level.partyZoneRing && level.partyZonePillarMat) {
      const ringMat = level.partyZoneRing.material as THREE.MeshBasicMaterial;
      const colorHex =
        partyState.zoneOwner === 'teamA'
          ? 0x3b82f6
          : partyState.zoneOwner === 'teamB'
          ? 0xf97316
          : partyState.zoneOwner === 'contested'
          ? 0xa855f7
          : 0xfacc15;
      ringMat.color.setHex(colorHex);
      level.partyZonePillarMat.color.setHex(colorHex);
      level.partyZonePillarMat.emissive.setHex(colorHex);
      level.partyZonePillarMat.opacity = 0.28 + Math.sin(timeSec * 4) * 0.1;
    }

    // 2. Floor is Lava rising height
    if (partyState.mode === 'floor_is_lava' && level.partyLavaMesh) {
      const smooth = 1 - Math.exp(-8 * dt);
      level.partyLavaMesh.position.y += (partyState.lavaY - level.partyLavaMesh.position.y) * smooth;
    }

    // 3. Hide & Seek monster aura
    if (partyState.mode === 'monster_hide_seek' && partyState.monsterId) {
      const pos = getPlayerPos(partyState.monsterId);
      if (pos) {
        this.monsterAura.visible = true;
        this.monsterAura.position.set(pos.x, pos.y + 0.14, pos.z);
        const pulse = 1 + Math.sin(timeSec * 6) * 0.1;
        this.monsterAura.scale.set(pulse, pulse, 1);
      } else {
        this.monsterAura.visible = false;
      }
    } else {
      this.monsterAura.visible = false;
    }

    // 4. Hot Bomb hovering mesh above holder
    if (partyState.mode === 'hot_bomb' && partyState.bombHolderId) {
      const pos = getPlayerPos(partyState.bombHolderId);
      if (pos) {
        this.bombGroup.visible = true;
        this.bombGroup.position.set(pos.x, pos.y + 3.05 + Math.sin(timeSec * 8) * 0.12, pos.z);
        this.bombGroup.rotation.y = timeSec * 2.2;
        const leftMs = partyState.bombEndsAt ? Math.max(0, partyState.bombEndsAt - Date.now()) : 5000;
        const urgent = leftMs < 4000;
        const blink = Math.sin(timeSec * (urgent ? 22 : 9)) > 0;
        this.bombFuseMat.color.setHex(urgent && blink ? 0xef4444 : 0xfef08a);
        const sc = urgent ? 1.15 + Math.sin(timeSec * 18) * 0.15 : 1.0;
        this.bombGroup.scale.setScalar(sc);
      } else {
        this.bombGroup.visible = false;
      }
    } else {
      this.bombGroup.visible = false;
    }

    // 5. Treasure Hunt chest meshes
    if (partyState.mode === 'treasure_hunt') {
      const parent = level.partyChestGroup ?? this.scene;
      if (this.attachedChestParent !== parent) {
        this.clearChests();
        this.attachedChestParent = parent;
      }
      for (const chest of partyState.chests) {
        let mesh = this.chestMap.get(chest.id);
        if (!mesh) {
          mesh = this.createChestMesh(chest.rarity);
          parent.add(mesh);
          this.chestMap.set(chest.id, mesh);
        }
        mesh.visible = !chest.collected;
        if (!chest.collected) {
          mesh.position.set(chest.x, chest.y + Math.sin(timeSec * 3 + chest.x) * 0.14, chest.z);
          mesh.rotation.y = timeSec * 1.3 + chest.z;
        }
      }
    } else if (this.chestMap.size > 0) {
      this.clearChests();
    }

    // 6. Giant Soccer Ball sync
    if (partyState.mode === 'giant_soccer' && partyState.ball && level.partySoccerBall) {
      const b = partyState.ball;
      const smooth = 1 - Math.exp(-16 * dt);
      const grp = level.partySoccerBall;
      grp.position.x += (b.x - grp.position.x) * smooth;
      grp.position.y += (b.y - grp.position.y) * smooth;
      grp.position.z += (b.z - grp.position.z) * smooth;
      grp.rotation.x += b.vz * dt * 0.48;
      grp.rotation.z -= b.vx * dt * 0.48;
    }
  }

  public dispose(): void {
    this.clearChests();
    this.scene.remove(this.bombGroup);
    this.scene.remove(this.monsterAura);
  }
}
