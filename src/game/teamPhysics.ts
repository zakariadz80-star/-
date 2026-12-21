import * as THREE from 'three';
import type { MirrorTeamState, TeamId } from './types.ts';

export interface LinkedPlayerPos {
  id: string;
  x: number;
  y: number;
  z: number;
  teamId?: TeamId | null;
  chainOrder?: number;
  isLocal: boolean;
}

export interface MirrorForceResult {
  pullX: number;
  pullY: number;
  pullZ: number;
  tiltDeg: number;
  warning: boolean;
  resetPair: boolean;
  bannerText: string | null;
}

export interface ChainForceResult {
  pullX: number;
  pullY: number;
  pullZ: number;
  maxTensionRatio: number;
  rescuedNow: boolean;
  draggedDown: boolean;
}

interface MirrorVisual {
  group: THREE.Group;
  frameMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  gripL: THREE.Mesh;
  gripR: THREE.Mesh;
  baseFrameColor: number;
}

interface ChainSegmentVisual {
  links: THREE.Mesh[];
  mat: THREE.MeshStandardMaterial;
}

// Mirror & Chain shared physics constants
export const MIRROR_IDEAL_DIST = 3.2;
export const MIRROR_SOFT_DIST = 3.8;
export const MIRROR_MAX_DIST = 5.4;
export const MIRROR_TILT_WARN_DEG = 22;

export const CHAIN_REST_LEN = 3.9;
export const CHAIN_MAX_STRETCH = 5.6;
const CHAIN_LINKS_PER_SEG = 7;

export class TeamVisualsManager {
  private scene: THREE.Scene;
  private mirrors: Record<TeamId, MirrorVisual> | null = null;
  private chainSegs: ChainSegmentVisual[] = [];
  private sharedLinkGeo: THREE.TorusGeometry;
  private sharedGripGeo: THREE.CylinderGeometry;
  private sharedGlassGeo: THREE.BoxGeometry;
  private sharedFrameHorizGeo: THREE.BoxGeometry;
  private sharedFrameVertGeo: THREE.BoxGeometry;
  private crackBannerCooldown = 0;
  private rescueBannerCooldown = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    // Lightweight shared geometries — Android friendly!
    this.sharedLinkGeo = new THREE.TorusGeometry(0.18, 0.06, 6, 10);
    this.sharedGripGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.75, 8);
    this.sharedGlassGeo = new THREE.BoxGeometry(3.1, 2.0, 0.1);
    this.sharedFrameHorizGeo = new THREE.BoxGeometry(3.38, 0.18, 0.22);
    this.sharedFrameVertGeo = new THREE.BoxGeometry(0.18, 2.32, 0.22);
  }

  public clear(): void {
    if (this.mirrors) {
      (['teamA', 'teamB'] as TeamId[]).forEach((tid) => {
        const m = this.mirrors![tid];
        this.scene.remove(m.group);
        m.frameMat.dispose();
        m.glassMat.dispose();
      });
      this.mirrors = null;
    }
    for (const seg of this.chainSegs) {
      for (const link of seg.links) {
        this.scene.remove(link);
      }
      seg.mat.dispose();
    }
    this.chainSegs = [];
  }

  private ensureMirrors(): Record<TeamId, MirrorVisual> {
    if (this.mirrors) return this.mirrors;
    const makeMirror = (frameHex: number, glassHex: number): MirrorVisual => {
      const group = new THREE.Group();
      const frameMat = new THREE.MeshStandardMaterial({
        color: frameHex,
        emissive: frameHex,
        emissiveIntensity: 0.22,
        metalness: 0.72,
        roughness: 0.28,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: glassHex,
        emissive: glassHex,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.12,
        transparent: true,
        opacity: 0.56,
      });
      const glass = new THREE.Mesh(this.sharedGlassGeo, glassMat);
      group.add(glass);

      const topBar = new THREE.Mesh(this.sharedFrameHorizGeo, frameMat);
      topBar.position.y = 1.08;
      group.add(topBar);
      const botBar = new THREE.Mesh(this.sharedFrameHorizGeo, frameMat);
      botBar.position.y = -1.08;
      group.add(botBar);
      const leftBar = new THREE.Mesh(this.sharedFrameVertGeo, frameMat);
      leftBar.position.x = -1.62;
      group.add(leftBar);
      const rightBar = new THREE.Mesh(this.sharedFrameVertGeo, frameMat);
      rightBar.position.x = 1.62;
      group.add(rightBar);

      const gripL = new THREE.Mesh(this.sharedGripGeo, frameMat);
      gripL.position.set(-1.82, -0.15, 0);
      group.add(gripL);
      const gripR = new THREE.Mesh(this.sharedGripGeo, frameMat);
      gripR.position.set(1.82, -0.15, 0);
      group.add(gripR);

      this.scene.add(group);
      return { group, frameMat, glassMat, gripL, gripR, baseFrameColor: frameHex };
    };

    this.mirrors = {
      teamA: makeMirror(0x0284c7, 0xbae6fd),
      teamB: makeMirror(0xd92652, 0xfecdd3),
    };
    return this.mirrors;
  }

  private ensureChainSegments(count: number): void {
    while (this.chainSegs.length < count) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x000000,
        emissiveIntensity: 0,
        metalness: 0.85,
        roughness: 0.3,
      });
      const links: THREE.Mesh[] = [];
      for (let i = 0; i < CHAIN_LINKS_PER_SEG; i++) {
        const mesh = new THREE.Mesh(this.sharedLinkGeo, mat);
        this.scene.add(mesh);
        links.push(mesh);
      }
      this.chainSegs.push({ links, mat });
    }
    while (this.chainSegs.length > count) {
      const removed = this.chainSegs.pop()!;
      for (const link of removed.links) this.scene.remove(link);
      removed.mat.dispose();
    }
  }

  public updateMirrors(
    players: LinkedPlayerPos[],
    serverMirrorStates: Record<TeamId, MirrorTeamState> | undefined,
    localTeamId: TeamId | null | undefined,
    fallRespawnY: number,
    dt: number
  ): MirrorForceResult {
    const mirrors = this.ensureMirrors();
    this.crackBannerCooldown = Math.max(0, this.crackBannerCooldown - dt);

    const out: MirrorForceResult = {
      pullX: 0,
      pullY: 0,
      pullZ: 0,
      tiltDeg: 0,
      warning: false,
      resetPair: false,
      bannerText: null,
    };

    (['teamA', 'teamB'] as TeamId[]).forEach((tid) => {
      const m = mirrors[tid];
      const members = players.filter((p) => p.teamId === tid);
      if (members.length < 2) {
        const sState = serverMirrorStates?.[tid];
        if (sState) {
          m.group.visible = true;
          m.group.position.set(sState.centerX, sState.centerY + 1.25, sState.centerZ);
          m.group.rotation.set(0, sState.yaw, THREE.MathUtils.degToRad(sState.tiltDeg));
        } else {
          m.group.visible = false;
        }
        return;
      }

      const [p1, p2] = members;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dz = p2.z - p1.z;
      const horiz = Math.max(0.05, Math.hypot(dx, dz));
      const dist = Math.hypot(dx, dy, dz);
      const tiltRad = Math.atan2(dy, horiz);
      const tiltDeg = Math.abs(THREE.MathUtils.radToDeg(tiltRad));
      const yaw = Math.atan2(-dz, dx);

      m.group.visible = true;
      m.group.position.set(
        (p1.x + p2.x) * 0.5,
        (p1.y + p2.y) * 0.5 + 1.22,
        (p1.z + p2.z) * 0.5
      );
      m.group.rotation.set(0, yaw, tiltRad);
      // Scale glass width smoothly when stretching so handles always meet players
      const stretch = THREE.MathUtils.clamp(horiz / MIRROR_IDEAL_DIST, 0.72, 1.48);
      m.group.scale.set(stretch, 1, 1);

      const warning = tiltDeg >= MIRROR_TILT_WARN_DEG || dist >= MIRROR_SOFT_DIST + 0.35;
      if (warning) {
        m.frameMat.color.setHex(0xf59e0b);
        m.frameMat.emissive.setHex(0xdc2626);
        m.frameMat.emissiveIntensity = 0.65;
      } else {
        m.frameMat.color.setHex(m.baseFrameColor);
        m.frameMat.emissive.setHex(m.baseFrameColor);
        m.frameMat.emissiveIntensity = 0.22;
      }

      if (localTeamId === tid) {
        const local = members.find((p) => p.isLocal);
        const partner = members.find((p) => !p.isLocal);
        out.tiltDeg = Math.round(tiltDeg);
        out.warning = warning;

        if (local && partner) {
          const toPx = partner.x - local.x;
          const toPy = partner.y - local.y;
          const toPz = partner.z - local.z;
          const d3 = Math.max(0.01, Math.hypot(toPx, toPy, toPz));
          const nx = toPx / d3;
          const ny = toPy / d3;
          const nz = toPz / d3;

          if (d3 > MIRROR_SOFT_DIST) {
            const over = d3 - MIRROR_SOFT_DIST;
            const k = d3 > MIRROR_MAX_DIST ? 28 : 12;
            out.pullX += nx * over * k;
            out.pullZ += nz * over * k;
            out.pullY += ny * over * 7.5;
          }

          // Tilt imbalance drag: higher player slightly pulled down/sideways by falling partner
          if (partner.y < local.y - 1.2) {
            const drop = Math.min(6, local.y - partner.y - 1.2);
            out.pullY -= drop * 2.2;
            out.pullX += nx * drop * 1.9;
            out.pullZ += nz * drop * 1.9;
          }

          // Both snap back together if partner drops too deep or mirror snaps completely
          if (
            partner.y < fallRespawnY + 1.1 ||
            d3 > MIRROR_MAX_DIST + 2.8
          ) {
            if (this.crackBannerCooldown <= 0) {
              this.crackBannerCooldown = 1.6;
              out.resetPair = true;
              out.bannerText = 'انكسر توازن المرآة! العودة معاً';
            }
          }
        }
      }
    });

    return out;
  }

  public updateChain(
    players: LinkedPlayerPos[],
    localId: string | null,
    localGrounded: boolean,
    localY: number,
    fallRespawnY: number,
    dt: number
  ): ChainForceResult {
    this.rescueBannerCooldown = Math.max(0, this.rescueBannerCooldown - dt);

    const ordered = [...players].sort(
      (a, b) => (a.chainOrder ?? 0) - (b.chainOrder ?? 0) || a.id.localeCompare(b.id)
    );
    const segCount = Math.max(0, ordered.length - 1);
    this.ensureChainSegments(segCount);

    const out: ChainForceResult = {
      pullX: 0,
      pullY: 0,
      pullZ: 0,
      maxTensionRatio: 0,
      rescuedNow: false,
      draggedDown: false,
    };

    const localIdx = ordered.findIndex((p) => p.isLocal || (localId !== null && p.id === localId));

    for (let i = 0; i < segCount; i++) {
      const a = ordered[i];
      const b = ordered[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz);
      const tension = THREE.MathUtils.clamp(
        (dist - CHAIN_REST_LEN) / (CHAIN_MAX_STRETCH - CHAIN_REST_LEN),
        0,
        1.4
      );
      const seg = this.chainSegs[i];

      // Visual glow: cool forged iron when slack -> glowing molten amber-red under tension!
      if (tension > 0.2) {
        const t = Math.min(1, tension);
        seg.mat.color.setRGB(0.58 + 0.42 * t, 0.64 - 0.35 * t, 0.72 - 0.62 * t);
        seg.mat.emissive.setHex(0xea580c);
        seg.mat.emissiveIntensity = t * 0.85;
      } else {
        seg.mat.color.setHex(0x94a3b8);
        seg.mat.emissive.setHex(0x000000);
        seg.mat.emissiveIntensity = 0;
      }

      // Position links along a catenary sag curve
      const sag = Math.max(0, (CHAIN_REST_LEN - dist) * 0.38);
      for (let k = 0; k < CHAIN_LINKS_PER_SEG; k++) {
        const u = (k + 0.5) / CHAIN_LINKS_PER_SEG;
        const link = seg.links[k];
        const curveDip = 4 * u * (1 - u) * sag;
        link.position.set(
          a.x + dx * u,
          a.y + 0.92 + dy * u - curveDip,
          a.z + dz * u
        );
        const yaw = Math.atan2(dx, dz);
        link.rotation.set(k % 2 === 0 ? Math.PI / 2 : 0, yaw, 0);
      }

      // Apply forces to local player if part of this segment
      if (localIdx === i || localIdx === i + 1) {
        out.maxTensionRatio = Math.max(out.maxTensionRatio, Math.min(1, tension));
        const neighbor = localIdx === i ? b : a;
        const localP = localIdx === i ? a : b;
        const nx = (neighbor.x - localP.x) / Math.max(0.01, dist);
        const ny = (neighbor.y - localP.y) / Math.max(0.01, dist);
        const nz = (neighbor.z - localP.z) / Math.max(0.01, dist);

        if (dist > CHAIN_REST_LEN) {
          const stretch = dist - CHAIN_REST_LEN;
          const k = dist > CHAIN_MAX_STRETCH ? 24 : 9.5;
          out.pullX += nx * stretch * k;
          out.pullZ += nz * stretch * k;
          // Hoist rescue physics: if neighbor is safely higher up, lift the dangling player!
          if (neighbor.y > localY + 1.4 && !localGrounded) {
            out.pullY += Math.min(26, (neighbor.y - localY) * 9.5);
            if (localY < -2.0 && this.rescueBannerCooldown <= 0 && ny > 0.3) {
              this.rescueBannerCooldown = 2.0;
              out.rescuedNow = true;
            }
          } else if (neighbor.y < localY - 1.4) {
            // Dangling teammate drags anchor slightly downward/toward the ledge!
            out.pullY -= Math.min(8, (localY - neighbor.y) * 2.1);
            if (neighbor.y < fallRespawnY + 1.4) {
              out.draggedDown = true;
            }
          }
        }
      }
    }

    return out;
  }

  public dispose(): void {
    this.clear();
    this.sharedLinkGeo.dispose();
    this.sharedGripGeo.dispose();
    this.sharedGlassGeo.dispose();
    this.sharedFrameHorizGeo.dispose();
    this.sharedFrameVertGeo.dispose();
  }
}
