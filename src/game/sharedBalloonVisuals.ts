import * as THREE from 'three';
import {
  SHARED_BALLOON_ROPE_HEIGHT_OFFSET,
  type SharedBalloonMatchState,
  type SharedBalloonPairState,
} from './sharedBalloonTypes.ts';

export interface PlayerWorldPosLookup {
  x: number;
  y: number;
  z: number;
}

interface PopBurst {
  group: THREE.Group;
  shards: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
  }>;
  ring: THREE.Mesh;
  age: number;
  maxAge: number;
}

interface PairVisual {
  pairId: string;
  root: THREE.Group;
  balloonGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  knotMesh: THREE.Mesh;
  knotMat: THREE.MeshStandardMaterial;
  shineMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelCtx: CanvasRenderingContext2D;
  labelTex: THREE.CanvasTexture;
  lastLabelKey: string;
  ropesA: THREE.Mesh[];
  ropesB: THREE.Mesh[];
  ropeMatA: THREE.MeshStandardMaterial;
  ropeMatB: THREE.MeshStandardMaterial;
  lastStatus: SharedBalloonPairState['status'];
  lastIntegrity: number;
  wobbleAmp: number;
  wobblePhase: number;
}

const ROPE_SEGMENTS = 10;
const UP_VEC = new THREE.Vector3(0, 1, 0);

/**
 * Renders ONE single shared 3D balloon per linked pair, connected by two thick
 * catenary 3D cylinder-segment ropes (visible on mobile & desktop WebGL!)
 * plus a crisp overhead sprite displaying both linked players' names and live integrity.
 */
export class SharedBalloonVisuals {
  private readonly parent: THREE.Group;
  private readonly visuals = new Map<string, PairVisual>();
  private readonly bursts: PopBurst[] = [];

  // Shared immutable geometries to keep GPU memory flat and GC minimal
  private readonly sphereGeo = new THREE.SphereGeometry(0.92, 22, 18);
  private readonly knotGeo = new THREE.ConeGeometry(0.18, 0.28, 10);
  private readonly shineGeo = new THREE.SphereGeometry(0.24, 12, 10);
  private readonly warnRingGeo = new THREE.RingGeometry(1.12, 1.38, 28);
  private readonly ropeSegGeo = new THREE.CylinderGeometry(0.048, 0.048, 1, 6, 1);
  private readonly shardGeo = new THREE.BoxGeometry(0.18, 0.14, 0.06);
  private readonly burstRingGeo = new THREE.RingGeometry(0.4, 0.85, 24);

  // Pre-allocated scratch vectors (zero per-frame allocations)
  private readonly tmpStart = new THREE.Vector3();
  private readonly tmpEnd = new THREE.Vector3();
  private readonly tmpPrev = new THREE.Vector3();
  private readonly tmpCurr = new THREE.Vector3();
  private readonly tmpMid = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpColorA = new THREE.Color();
  private readonly tmpColorB = new THREE.Color();

  constructor(sceneOrParent: THREE.Scene | THREE.Group) {
    this.parent = new THREE.Group();
    this.parent.name = 'SharedBalloonVisuals';
    sceneOrParent.add(this.parent);
  }

  private createLabelTexture(): {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
  } {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex };
  }

  private redrawLabel(v: PairVisual, pair: SharedBalloonPairState): void {
    const roundedInt = Math.max(0, Math.min(100, Math.round(pair.integrity)));
    const key = `${pair.playerAName}|${pair.playerBName ?? ''}|${roundedInt}|${pair.status}|${pair.partnerFallWarning ? 1 : 0}`;
    if (v.lastLabelKey === key) return;
    v.lastLabelKey = key;

    const { labelCtx: ctx, labelCanvas: canvas } = v;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Translucent dark rounded pill backing
    const x = 18;
    const y = 12;
    const w = canvas.width - 36;
    const h = canvas.height - 24;
    const r = 24;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();

    if (pair.status === 'popped') {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
    } else if (pair.status === 'finished') {
      ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.95)';
    } else if (pair.partnerFallWarning || pair.tensionRatio > 0.72 || roundedInt < 35) {
      ctx.fillStyle = 'rgba(120, 20, 20, 0.84)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.95)';
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    }
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();

    // Names line
    const title = pair.playerBName
      ? `${pair.playerAName}  ↔  ${pair.playerBName}`
      : `${pair.playerAName}  (تدريب)`;
    ctx.font = 'bold 31px "Cairo", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title.slice(0, 34), canvas.width / 2, 46);

    // Integrity bar
    const barX = 52;
    const barY = 78;
    const barW = canvas.width - 104;
    const barH = 22;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 11);
    ctx.fill();

    const pct = roundedInt / 100;
    let fillCol = '#10b981';
    if (pct < 0.35) fillCol = '#ef4444';
    else if (pct < 0.68) fillCol = '#f59e0b';
    if (pair.status === 'finished') fillCol = '#34d399';

    if (pct > 0) {
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(10, (barW - 4) * pct), barH - 4, 9);
      ctx.fill();
    }

    // Percentage text
    ctx.font = 'bold 18px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    const pctText = pair.status === 'popped' ? '💥' : `${roundedInt}%`;
    ctx.fillText(pctText, canvas.width / 2, barY + barH / 2 + 1);

    v.labelTex.needsUpdate = true;
  }

  private createPairVisual(pair: SharedBalloonPairState): PairVisual {
    const root = new THREE.Group();
    const balloonGroup = new THREE.Group();
    root.add(balloonGroup);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: pair.colorHex,
      roughness: 0.2,
      metalness: 0.08,
      emissive: new THREE.Color(pair.colorHex),
      emissiveIntensity: 0.14,
    });
    const bodyMesh = new THREE.Mesh(this.sphereGeo, bodyMat);
    bodyMesh.scale.set(1.0, 1.18, 1.0);
    bodyMesh.castShadow = true;
    balloonGroup.add(bodyMesh);

    const knotMat = new THREE.MeshStandardMaterial({
      color: pair.colorHex,
      roughness: 0.38,
      metalness: 0.05,
    });
    const knotMesh = new THREE.Mesh(this.knotGeo, knotMat);
    knotMesh.position.set(0, -1.12, 0);
    balloonGroup.add(knotMesh);

    const shineMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
    });
    const shineMesh = new THREE.Mesh(this.shineGeo, shineMat);
    shineMesh.scale.set(0.65, 1.25, 0.32);
    shineMesh.position.set(-0.36, 0.42, 0.72);
    shineMesh.rotation.z = 0.45;
    balloonGroup.add(shineMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(this.warnRingGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(0, -0.15, 0);
    balloonGroup.add(ringMesh);

    const { canvas, ctx, tex } = this.createLabelTexture();
    const spriteMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const labelSprite = new THREE.Sprite(spriteMat);
    labelSprite.scale.set(4.5, 1.12, 1);
    labelSprite.position.set(0, 1.9, 0);
    labelSprite.renderOrder = 25;
    balloonGroup.add(labelSprite);

    const ropeMatA = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.65,
      metalness: 0.05,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const ropeMatB = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.65,
      metalness: 0.05,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });

    const ropesA: THREE.Mesh[] = [];
    const ropesB: THREE.Mesh[] = [];
    for (let i = 0; i < ROPE_SEGMENTS; i++) {
      const segA = new THREE.Mesh(this.ropeSegGeo, ropeMatA);
      segA.castShadow = false;
      root.add(segA);
      ropesA.push(segA);

      const segB = new THREE.Mesh(this.ropeSegGeo, ropeMatB);
      segB.castShadow = false;
      segB.visible = false;
      root.add(segB);
      ropesB.push(segB);
    }

    this.parent.add(root);

    const vis: PairVisual = {
      pairId: pair.pairId,
      root,
      balloonGroup,
      bodyMesh,
      bodyMat,
      knotMesh,
      knotMat,
      shineMesh,
      ringMesh,
      ringMat,
      labelSprite,
      labelCanvas: canvas,
      labelCtx: ctx,
      labelTex: tex,
      lastLabelKey: '',
      ropesA,
      ropesB,
      ropeMatA,
      ropeMatB,
      lastStatus: pair.status,
      lastIntegrity: pair.integrity,
      wobbleAmp: 0,
      wobblePhase: Math.random() * Math.PI * 2,
    };
    this.redrawLabel(vis, pair);
    return vis;
  }

  private spawnPopBurst(x: number, y: number, z: number, colorHex: number): void {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    const shards: PopBurst['shards'] = [];
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 4 === 0 ? 0xffffff : colorHex,
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.shardGeo, mat);
      const ang = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.15) * Math.PI * 0.65;
      const spd = 4.5 + Math.random() * 8.5;
      group.add(mesh);
      shards.push({
        mesh,
        vx: Math.cos(ang) * Math.cos(elev) * spd,
        vy: Math.sin(elev) * spd + 3.2,
        vz: Math.sin(ang) * Math.cos(elev) * spd,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
      });
    }
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.burstRingGeo, ringMat);
    group.add(ring);
    this.parent.add(group);
    this.bursts.push({ group, shards, ring, age: 0, maxAge: 0.85 });
  }

  private updateCatenaryRope(
    segments: THREE.Mesh[],
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    sag: number
  ): void {
    this.tmpStart.set(ax, ay, az);
    this.tmpEnd.set(bx, by, bz);

    for (let i = 0; i < ROPE_SEGMENTS; i++) {
      const t0 = i / ROPE_SEGMENTS;
      const t1 = (i + 1) / ROPE_SEGMENTS;

      this.tmpPrev.lerpVectors(this.tmpStart, this.tmpEnd, t0);
      this.tmpPrev.y -= sag * 4 * t0 * (1 - t0);

      this.tmpCurr.lerpVectors(this.tmpStart, this.tmpEnd, t1);
      this.tmpCurr.y -= sag * 4 * t1 * (1 - t1);

      this.tmpMid.addVectors(this.tmpPrev, this.tmpCurr).multiplyScalar(0.5);
      this.tmpDir.subVectors(this.tmpCurr, this.tmpPrev);
      const len = Math.max(0.01, this.tmpDir.length());
      this.tmpDir.divideScalar(len);

      const seg = segments[i];
      seg.visible = true;
      seg.position.copy(this.tmpMid);
      seg.scale.set(1, len, 1);
      seg.quaternion.setFromUnitVectors(UP_VEC, this.tmpDir);
    }
  }

  public sync(
    state: SharedBalloonMatchState | null,
    getPlayerPos: (playerId: string) => PlayerWorldPosLookup | null,
    time: number,
    dt: number
  ): void {
    // Update active pop bursts first
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const p = b.age / b.maxAge;
      if (p >= 1) {
        for (const s of b.shards) (s.mesh.material as THREE.Material).dispose();
        (b.ring.material as THREE.Material).dispose();
        this.parent.remove(b.group);
        this.bursts.splice(i, 1);
        continue;
      }
      const sScale = 1 + p * 5.2;
      b.ring.scale.set(sScale, sScale, sScale);
      (b.ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      for (const sh of b.shards) {
        sh.vy -= 14 * dt;
        sh.mesh.position.x += sh.vx * dt;
        sh.mesh.position.y += sh.vy * dt;
        sh.mesh.position.z += sh.vz * dt;
        sh.mesh.rotation.x += sh.rx * dt;
        sh.mesh.rotation.y += sh.ry * dt;
        (sh.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - p;
      }
    }

    if (!state || !state.active) {
      this.clearPairs();
      return;
    }

    const activeIds = new Set<string>();
    for (const pair of state.pairs) {
      activeIds.add(pair.pairId);
      let vis = this.visuals.get(pair.pairId);
      if (!vis) {
        vis = this.createPairVisual(pair);
        this.visuals.set(pair.pairId, vis);
      }

      // Trigger pop explosion on transition into popped
      if (vis.lastStatus !== 'popped' && pair.status === 'popped') {
        this.spawnPopBurst(pair.balloonX, pair.balloonY, pair.balloonZ, pair.colorHex);
      }
      // Trigger wobble when taking damage
      if (pair.integrity < vis.lastIntegrity - 0.5) {
        vis.wobbleAmp = Math.min(0.28, vis.wobbleAmp + 0.16);
      }
      vis.lastStatus = pair.status;
      vis.lastIntegrity = pair.integrity;
      vis.wobbleAmp = Math.max(0, vis.wobbleAmp - dt * 0.55);

      if (pair.status === 'popped') {
        vis.balloonGroup.visible = false;
        for (const s of vis.ropesA) s.visible = false;
        for (const s of vis.ropesB) s.visible = false;
        continue;
      }

      vis.balloonGroup.visible = true;
      const pulse =
        pair.tensionRatio > 0.5
          ? Math.sin(time * (10 + pair.tensionRatio * 12)) * 0.08 * pair.tensionRatio
          : Math.sin(time * 2.4 + vis.wobblePhase) * 0.025;
      const wob = Math.sin(time * 26 + vis.wobblePhase) * vis.wobbleAmp;

      vis.balloonGroup.position.set(pair.balloonX, pair.balloonY, pair.balloonZ);
      vis.balloonGroup.rotation.z = THREE.MathUtils.clamp(-pair.balloonVx * 0.055 + wob, -0.38, 0.38);
      vis.balloonGroup.rotation.x = THREE.MathUtils.clamp(pair.balloonVz * 0.045, -0.3, 0.3);
      vis.balloonGroup.scale.set(1 + pulse + wob * 0.4, 1 - pulse * 0.5, 1 + pulse);

      // Balloon emissive alarm tint when stretched or low integrity
      const danger = Math.max(pair.tensionRatio, Math.max(0, (45 - pair.integrity) / 45));
      this.tmpColorA.setHex(pair.colorHex);
      this.tmpColorB.setHex(0xef4444);
      vis.bodyMat.emissive.copy(this.tmpColorA).lerp(this.tmpColorB, danger * 0.85);
      vis.bodyMat.emissiveIntensity = 0.14 + danger * (0.45 + 0.25 * Math.sin(time * 14));

      // Warning halo ring under balloon
      if (danger > 0.45 || pair.partnerFallWarning) {
        const ringPulse = 0.5 + 0.5 * Math.sin(time * 12);
        vis.ringMat.opacity = (0.35 + ringPulse * 0.45) * Math.min(1, danger + (pair.partnerFallWarning ? 0.6 : 0));
        vis.ringMat.color.setHex(pair.tensionRatio > 0.78 || pair.partnerFallWarning ? 0xef4444 : 0xfbbf24);
        const rs = 1 + ringPulse * 0.35;
        vis.ringMesh.scale.set(rs, rs, 1);
      } else {
        vis.ringMat.opacity = 0;
      }

      // Rope color shifts healthy -> warning amber -> crimson
      const ropeHex =
        pair.tensionRatio > 0.78
          ? 0xef4444
          : pair.tensionRatio > 0.42
            ? 0xf59e0b
            : 0xfef3c7;
      vis.ropeMatA.color.setHex(ropeHex);
      vis.ropeMatB.color.setHex(ropeHex);
      vis.ropeMatA.emissive.setHex(pair.tensionRatio > 0.42 ? ropeHex : 0x000000);
      vis.ropeMatB.emissive.setHex(pair.tensionRatio > 0.42 ? ropeHex : 0x000000);
      vis.ropeMatA.emissiveIntensity = pair.tensionRatio > 0.78 ? 0.65 : pair.tensionRatio > 0.42 ? 0.28 : 0;
      vis.ropeMatB.emissiveIntensity = vis.ropeMatA.emissiveIntensity;

      const knotX = pair.balloonX;
      const knotY = pair.balloonY - 1.18;
      const knotZ = pair.balloonZ;
      const sag = Math.max(0.06, (1 - Math.min(1, pair.tensionRatio * 1.15)) * 0.85);

      const posA = getPlayerPos(pair.playerAId);
      if (posA) {
        this.updateCatenaryRope(
          vis.ropesA,
          posA.x,
          posA.y + SHARED_BALLOON_ROPE_HEIGHT_OFFSET,
          posA.z,
          knotX,
          knotY,
          knotZ,
          sag
        );
      } else {
        for (const s of vis.ropesA) s.visible = false;
      }

      const posB = pair.playerBId ? getPlayerPos(pair.playerBId) : null;
      if (posB) {
        this.updateCatenaryRope(
          vis.ropesB,
          posB.x,
          posB.y + SHARED_BALLOON_ROPE_HEIGHT_OFFSET,
          posB.z,
          knotX,
          knotY,
          knotZ,
          sag
        );
      } else {
        for (const s of vis.ropesB) s.visible = false;
      }

      this.redrawLabel(vis, pair);
    }

    // Cleanup removed pairs
    for (const [id, vis] of this.visuals) {
      if (!activeIds.has(id)) {
        this.disposePairVisual(vis);
        this.visuals.delete(id);
      }
    }
  }

  private disposePairVisual(vis: PairVisual): void {
    vis.bodyMat.dispose();
    vis.knotMat.dispose();
    vis.ringMat.dispose();
    (vis.shineMesh.material as THREE.Material).dispose();
    (vis.labelSprite.material as THREE.SpriteMaterial).dispose();
    vis.labelTex.dispose();
    vis.ropeMatA.dispose();
    vis.ropeMatB.dispose();
    this.parent.remove(vis.root);
  }

  public clearPairs(): void {
    for (const vis of this.visuals.values()) {
      this.disposePairVisual(vis);
    }
    this.visuals.clear();
  }

  public dispose(): void {
    this.clearPairs();
    for (const b of this.bursts) {
      for (const s of b.shards) (s.mesh.material as THREE.Material).dispose();
      (b.ring.material as THREE.Material).dispose();
      this.parent.remove(b.group);
    }
    this.bursts.length = 0;
    this.sphereGeo.dispose();
    this.knotGeo.dispose();
    this.shineGeo.dispose();
    this.warnRingGeo.dispose();
    this.ropeSegGeo.dispose();
    this.shardGeo.dispose();
    this.burstRingGeo.dispose();
    this.parent.parent?.remove(this.parent);
  }
}
