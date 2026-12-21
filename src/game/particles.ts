import * as THREE from 'three';

interface ParticleItem {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
  rotSpeedX: number;
  rotSpeedY: number;
  gravity: number;
  baseScale: number;
  shrink: boolean;
}

const CONFETTI_COLORS = [0xff4d6d, 0xffbe0b, 0x06d6a0, 0x00b4d8, 0x3a86ff, 0xffffff];

export class ParticlePool {
  private pool: ParticleItem[] = [];
  private group = new THREE.Group();
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private materials: THREE.MeshBasicMaterial[] = [];

  constructor(scene: THREE.Scene, capacity = 160) {
    scene.add(this.group);

    for (const c of CONFETTI_COLORS) {
      this.materials.push(new THREE.MeshBasicMaterial({ color: c }));
    }

    for (let i = 0; i < capacity; i++) {
      const mat = this.materials[i % this.materials.length];
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({
        mesh,
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        rotSpeedX: 0,
        rotSpeedY: 0,
        gravity: 9.8,
        baseScale: 0.2,
        shrink: true,
      });
    }
  }

  private acquire(): ParticleItem | null {
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    return null;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 5,
    scale = 0.2,
    gravity = 12,
    life = 0.55
  ): void {
    const colorMat =
      this.materials.find((m) => m.color.getHex() === colorHex) ?? this.materials[this.materials.length - 1];
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.7);
      p.active = true;
      p.life = 0;
      p.maxLife = life * (0.75 + Math.random() * 0.5);
      p.vx = Math.cos(angle) * spd;
      p.vy = 2.0 + Math.random() * speed * 0.85;
      p.vz = Math.sin(angle) * spd;
      p.rotSpeedX = (Math.random() - 0.5) * 12;
      p.rotSpeedY = (Math.random() - 0.5) * 12;
      p.gravity = gravity;
      p.baseScale = scale * (0.7 + Math.random() * 0.6);
      p.shrink = true;
      p.mesh.material = colorMat;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(p.baseScale);
      p.mesh.visible = true;
    }
  }

  public spawnConfetti(x: number, y: number, z: number, count = 48): void {
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      if (!p) break;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 7.5;
      p.active = true;
      p.life = 0;
      p.maxLife = 1.6 + Math.random() * 1.4;
      p.vx = Math.cos(angle) * spd;
      p.vy = 5.5 + Math.random() * 7.0;
      p.vz = Math.sin(angle) * spd;
      p.rotSpeedX = (Math.random() - 0.5) * 16;
      p.rotSpeedY = (Math.random() - 0.5) * 16;
      p.gravity = 6.5;
      p.baseScale = 0.22 + Math.random() * 0.14;
      p.shrink = false;
      p.mesh.material = this.materials[i % this.materials.length];
      p.mesh.position.set(x + (Math.random() - 0.5) * 2.5, y, z + (Math.random() - 0.5) * 2.5);
      p.mesh.scale.set(p.baseScale, p.baseScale * 0.35, p.baseScale * 1.3);
      p.mesh.visible = true;
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rotSpeedX * dt;
      p.mesh.rotation.y += p.rotSpeedY * dt;

      if (p.shrink) {
        const s = p.baseScale * (1 - p.life / p.maxLife);
        p.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }
  }

  public dispose(): void {
    this.boxGeo.dispose();
    this.materials.forEach((m) => m.dispose());
    this.group.parent?.remove(this.group);
  }
}
