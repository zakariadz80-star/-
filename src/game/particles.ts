import * as THREE from 'three';

interface ParticleItem {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
  rotSpeedX: number;
  rotSpeedY: number;
  grow: boolean;
}

interface RingItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

export class ParticlePool {
  private particles: ParticleItem[] = [];
  private rings: RingItem[] = [];
  private geometry: THREE.BufferGeometry;
  private ringGeometry: THREE.BufferGeometry;
  private cursor = 0;
  private ringCursor = 0;
  private group = new THREE.Group();

  constructor(scene: THREE.Scene, count = 130) {
    this.geometry = new THREE.DodecahedronGeometry(0.16, 0);
    this.ringGeometry = new THREE.RingGeometry(0.38, 0.54, 18);
    this.ringGeometry.rotateX(-Math.PI / 2);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(this.geometry, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        gravity: 12,
        baseScale: 1,
        rotSpeedX: 0,
        rotSpeedY: 0,
        grow: false,
      });
    }

    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.ringGeometry, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.rings.push({
        mesh,
        mat,
        active: false,
        life: 0,
        maxLife: 0.45,
        startScale: 0.5,
        endScale: 3.2,
      });
    }

    scene.add(this.group);
  }

  private spawnOne(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    gravity: number,
    baseScale: number,
    grow = false
  ): void {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.particles.length;
    p.active = true;
    p.life = 0;
    p.maxLife = maxLife;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.gravity = gravity;
    p.baseScale = baseScale;
    p.grow = grow;
    p.rotSpeedX = (Math.random() - 0.5) * 9;
    p.rotSpeedY = (Math.random() - 0.5) * 9;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(baseScale);
    p.mesh.visible = true;
    const mat = p.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.95;
  }

  public spawnRing(x: number, y: number, z: number, colorHex: number, endScale = 3.2, duration = 0.4): void {
    const r = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % this.rings.length;
    r.active = true;
    r.life = 0;
    r.maxLife = duration;
    r.startScale = 0.45;
    r.endScale = endScale;
    r.mesh.position.set(x, y + 0.08, z);
    r.mesh.scale.setScalar(r.startScale);
    r.mesh.visible = true;
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0.85;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    amount = 10,
    colorHex = 0xffffff,
    speed = 5,
    _spread = 0.25,
    gravity = 12,
    size = 0.45
  ): void {
    const scaleFactor = Math.max(0.5, size * 2.1);
    for (let i = 0; i < amount; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, amount) + Math.random() * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.spawnOne(
        x + (Math.random() - 0.5) * _spread,
        y + (Math.random() - 0.5) * _spread,
        z + (Math.random() - 0.5) * _spread,
        colorHex,
        Math.cos(ang) * spd,
        2.0 + Math.random() * speed * 0.85,
        Math.sin(ang) * spd,
        0.35 + Math.random() * 0.3,
        gravity,
        scaleFactor * (0.65 + Math.random() * 0.75),
        false
      );
    }
  }

  public spawnDust(x: number, y: number, z: number, amount = 4, colorHex = 0xe2e8f0): void {
    for (let i = 0; i < amount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.9;
      this.spawnOne(
        x + (Math.random() - 0.5) * 0.35,
        y + 0.08,
        z + (Math.random() - 0.5) * 0.35,
        colorHex,
        Math.cos(ang) * spd,
        0.6 + Math.random() * 1.4,
        Math.sin(ang) * spd,
        0.32 + Math.random() * 0.22,
        -0.8,
        0.75 + Math.random() * 0.5,
        true
      );
    }
  }

  public spawnWaterSplash(x: number, y: number, z: number, amount = 12): void {
    const palette = [0xe0f2fe, 0x7dd3fc, 0x38bdf8, 0xffffff];
    for (let i = 0; i < amount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.spawnOne(
        x + (Math.random() - 0.5) * 0.6,
        y + 0.2,
        z + (Math.random() - 0.5) * 0.6,
        palette[i % palette.length],
        Math.cos(ang) * spd,
        3.5 + Math.random() * 5.0,
        Math.sin(ang) * spd,
        0.42 + Math.random() * 0.28,
        15,
        0.85 + Math.random() * 0.7,
        false
      );
    }
    this.spawnRing(x, y, z, 0x7dd3fc, 3.4, 0.38);
  }

  public spawnSparks(x: number, y: number, z: number, colorHex = 0xfde047, amount = 10): void {
    for (let i = 0; i < amount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3.5 + Math.random() * 5.5;
      this.spawnOne(
        x,
        y,
        z,
        i % 2 === 0 ? colorHex : 0xffffff,
        Math.cos(ang) * spd,
        2.5 + Math.random() * 4.8,
        Math.sin(ang) * spd,
        0.24 + Math.random() * 0.22,
        14,
        0.48 + Math.random() * 0.35,
        false
      );
    }
  }

  public spawnCartoonExplosion(x: number, y: number, z: number, colorHex = 0xff7a18): void {
    this.spawnBurst(x, y, z, 14, colorHex, 7.2, 0.35, 8, 0.55);
    this.spawnBurst(x, y + 0.3, z, 8, 0xfde047, 5.4, 0.25, 6, 0.42);
    this.spawnRing(x, y, z, colorHex, 4.4, 0.45);
  }

  public spawnSpeedTrail(x: number, y: number, z: number, colorHex = 0x38bdf8): void {
    this.spawnOne(
      x + (Math.random() - 0.5) * 0.35,
      y + 0.4 + Math.random() * 0.5,
      z + (Math.random() - 0.5) * 0.35,
      colorHex,
      (Math.random() - 0.5) * 0.6,
      0.5 + Math.random() * 0.7,
      (Math.random() - 0.5) * 0.6,
      0.22,
      -0.4,
      0.65,
      false
    );
  }

  public spawnConfetti(x: number, y: number, z: number, amount = 42): void {
    const palette = [0xff7a18, 0xffd166, 0x34d399, 0x38bdf8, 0xff4d6d, 0xa855f7];
    for (let i = 0; i < amount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 6.5;
      this.spawnOne(
        x + (Math.random() - 0.5) * 1.4,
        y + 0.5,
        z + (Math.random() - 0.5) * 1.4,
        palette[i % palette.length],
        Math.cos(ang) * spd,
        6.5 + Math.random() * 7.5,
        Math.sin(ang) * spd,
        1.15 + Math.random() * 0.65,
        8.2,
        1.1 + Math.random() * 0.5,
        false
      );
    }
    this.spawnRing(x, y, z, 0xffd166, 5.2, 0.55);
  }

  public update(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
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

      const t = p.life / p.maxLife;
      const scale = p.grow
        ? p.baseScale * (0.7 + t * 1.15)
        : p.baseScale * Math.max(0.05, 1 - t * 0.85);
      p.mesh.scale.setScalar(scale);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
    }

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.life / r.maxLife;
      const s = r.startScale + (r.endScale - r.startScale) * (1 - (1 - t) * (1 - t));
      r.mesh.scale.setScalar(s);
      r.mat.opacity = Math.max(0, 0.85 * (1 - t));
    }
  }

  public dispose(): void {
    this.geometry.dispose();
    this.ringGeometry.dispose();
    for (const p of this.particles) {
      (p.mesh.material as THREE.Material).dispose();
    }
    for (const r of this.rings) {
      r.mat.dispose();
    }
  }
}
