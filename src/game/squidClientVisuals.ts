import * as THREE from 'three';
import type { StageLevel } from './levelTypes.ts';
import type { SquidTournamentState } from './squidTypes.ts';

const _colorGreen = new THREE.Color(0x10b981);
const _colorYellow = new THREE.Color(0xfacc15);
const _colorRed = new THREE.Color(0xef4444);

const _dollEyeOrigin = new THREE.Vector3(0, 12.25, -106.5);
const _laserTarget = new THREE.Vector3();
const _laserMid = new THREE.Vector3();

/**
 * Updates live 3D arena hooks for Squid Challenge & Cannon Siege rounds:
 * - Round 1: Fast snappy giant doll rotating head + green/yellow/red signal eyes + laser beam
 * - Round 3: Animated Tug-of-War braided rope position & tension bounce
 * - Round 5: Shattered/broken glass bridge panels dropping & fading
 * - Round 6: Shrinking geometric safe zone ring
 * - Cannon Arena: Parabolic flying cannonballs, shrinking crimson warning rings, explosion shockwaves,
 *   golden collectible crates, red cannon-destructible target crates & moving emerald Safe Beacon!
 */
export class SquidClientVisuals {
  private lastDollYaw = Math.PI;
  private lastRopeX = 0;
  private lastSeenElimSeq = 0;
  private laserActiveUntil = 0;

  // Cannon Arena pooled 3D meshes (zero per-frame geometry/material churn!)
  private cannonGroup: THREE.Group | null = null;
  private cannonParent: THREE.Object3D | null = null;
  private shellMeshes: THREE.Mesh[] = [];
  private warnRingMeshes: THREE.Mesh[] = [];
  private blastMeshes: THREE.Mesh[] = [];
  private targetMeshes = new Map<string, THREE.Mesh>();
  private sharedShellGeo = new THREE.SphereGeometry(0.95, 12, 10);
  private sharedShellMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xf97316,
    emissiveIntensity: 1.4,
    roughness: 0.3,
    metalness: 0.8,
  });
  private sharedWarnGeo = new THREE.RingGeometry(0.84, 1.0, 28);
  private sharedWarnMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  private sharedBlastGeo = new THREE.SphereGeometry(1, 14, 10);
  private sharedBlastMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.55,
  });
  private sharedCrateGeo = new THREE.BoxGeometry(2.1, 2.1, 2.1);
  private sharedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.6,
  });
  private sharedRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.3,
  });

  public reset(): void {
    this.lastDollYaw = Math.PI;
    this.lastRopeX = 0;
    this.lastSeenElimSeq = 0;
    this.laserActiveUntil = 0;
    this.clearCannonPool();
  }

  private clearCannonPool(): void {
    if (this.cannonGroup && this.cannonParent) {
      this.cannonParent.remove(this.cannonGroup);
    }
    this.cannonGroup = null;
    this.cannonParent = null;
    this.shellMeshes = [];
    this.warnRingMeshes = [];
    this.blastMeshes = [];
    this.targetMeshes.clear();
  }

  private ensureCannonGroup(level: StageLevel): THREE.Group {
    if (this.cannonGroup && this.cannonParent === level.group) {
      return this.cannonGroup;
    }
    this.clearCannonPool();
    const g = new THREE.Group();
    level.group.add(g);
    this.cannonGroup = g;
    this.cannonParent = level.group;
    return g;
  }

  public update(level: StageLevel, state: SquidTournamentState | null, time: number, dt: number): void {
    if (!state || !state.active) {
      if (this.cannonGroup) this.clearCannonPool();
      return;
    }

    const elim = state.lastEliminated;
    if (elim && elim.seq > this.lastSeenElimSeq && state.roundId === 'red_green') {
      this.lastSeenElimSeq = elim.seq;
      this.laserActiveUntil = time + 0.52;
    }

    const laserOn = Boolean(elim && state.roundId === 'red_green' && time < this.laserActiveUntil);

    // 1. Round 1: Fast snappy doll head & torso coordinated rotation
    if (level.squidDollHead || level.squidDollBody) {
      let targetYaw = Math.PI * (1 - THREE.MathUtils.clamp(state.dollLookAngle, 0, 1));
      if (state.lightSignal === 'red' && state.dollLookAngle > 0.72) {
        if (laserOn && elim) {
          const dx = elim.x - 0;
          const dz = elim.z - -108.5;
          targetYaw = Math.atan2(dx, Math.max(1, dz));
        } else {
          targetYaw += Math.sin(time * 2.1) * 0.24;
        }
      }
      const headLambda = state.lightSignal === 'red' ? 26 : state.lightSignal === 'yellow' ? 16 : 18;
      const bodyLambda = state.lightSignal === 'red' ? 19 : 13;
      this.lastDollYaw = THREE.MathUtils.damp(this.lastDollYaw, targetYaw, headLambda, dt);
      if (level.squidDollHead) {
        level.squidDollHead.rotation.y = this.lastDollYaw;
        const targetPitch = state.lightSignal === 'red' ? 0.08 : 0;
        level.squidDollHead.rotation.x = THREE.MathUtils.damp(level.squidDollHead.rotation.x, targetPitch, 14, dt);
      }
      if (level.squidDollBody) {
        level.squidDollBody.rotation.y = THREE.MathUtils.damp(
          level.squidDollBody.rotation.y,
          this.lastDollYaw * 0.45 + Math.PI * 0.55,
          bodyLambda,
          dt
        );
      }
    }

    if (level.squidDollScanCone) {
      const showCone = state.roundId === 'red_green' && state.lightSignal === 'red' && state.dollLookAngle > 0.6;
      level.squidDollScanCone.visible = showCone;
      if (showCone) {
        const mat = level.squidDollScanCone.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.09 + Math.sin(time * 12) * 0.025;
      }
    }

    if (level.squidDollLaser) {
      level.squidDollLaser.visible = laserOn;
      if (laserOn && elim) {
        _laserTarget.set(elim.x, elim.y + 1.15, elim.z);
        _laserMid.lerpVectors(_dollEyeOrigin, _laserTarget, 0.5);
        const len = _dollEyeOrigin.distanceTo(_laserTarget);
        level.squidDollLaser.position.copy(_laserMid);
        level.squidDollLaser.lookAt(_laserTarget);
        const pulse = 0.75 + Math.sin(time * 60) * 0.25;
        level.squidDollLaser.scale.set(pulse, pulse, len);
      }
    }

    if (level.squidSignalLightMat) {
      const targetColor =
        state.lightSignal === 'red'
          ? _colorRed
          : state.lightSignal === 'yellow'
          ? _colorYellow
          : _colorGreen;
      level.squidSignalLightMat.color.lerp(targetColor, Math.min(1, dt * 14));
      level.squidSignalLightMat.emissive.lerp(targetColor, Math.min(1, dt * 14));
      level.squidSignalLightMat.emissiveIntensity =
        state.lightSignal === 'red' ? 2.4 + Math.sin(time * 18) * 0.45 : 1.7;
    }

    // 2. Round 3: Tug-of-War rope slide + energetic pull vibration
    if (level.squidRopeGroup) {
      const targetX = (THREE.MathUtils.clamp(state.ropePosition, -100, 100) / 100) * 7.2;
      this.lastRopeX = THREE.MathUtils.damp(this.lastRopeX, targetX, 11, dt);
      const powerBurst = Math.max(state.tugTeamAPower, state.tugTeamBPower) / 100;
      const shakeAmt = 0.04 + powerBurst * 0.16;
      level.squidRopeGroup.position.x = this.lastRopeX + Math.sin(time * 38) * shakeAmt * powerBurst;
      level.squidRopeGroup.position.y = 1.55 + Math.sin(time * 12) * shakeAmt;
      level.squidRopeGroup.rotation.z = Math.sin(time * 28) * 0.03 * powerBurst;
    }

    // 3. Round 5: Broken glass bridge panels fall & turn dim
    if (level.squidGlassPanels && state.bridgeRows.length > 0) {
      for (const panel of level.squidGlassPanels) {
        const row = state.bridgeRows[panel.rowIndex];
        if (!row) continue;
        if (row.brokenLeft && panel.leftMesh.visible) {
          panel.leftMesh.position.y -= dt * 14;
          panel.leftMesh.rotation.x += dt * 2.2;
          const m = panel.leftMesh.material as THREE.MeshPhysicalMaterial;
          m.opacity = Math.max(0, m.opacity - dt * 1.1);
          if (panel.leftMesh.position.y < -8) panel.leftMesh.visible = false;
        }
        if (row.brokenRight && panel.rightMesh.visible) {
          panel.rightMesh.position.y -= dt * 14;
          panel.rightMesh.rotation.x -= dt * 2.2;
          const m = panel.rightMesh.material as THREE.MeshPhysicalMaterial;
          m.opacity = Math.max(0, m.opacity - dt * 1.1);
          if (panel.rightMesh.position.y < -8) panel.rightMesh.visible = false;
        }
      }
    }

    // 4. Round 6: Shrinking geometric safe zone ring
    if (state.roundId === 'final_arena' && level.squidFinalZoneRing) {
      const r = Math.max(2.5, state.finalZoneRadius);
      level.squidFinalZoneRing.scale.set(
        THREE.MathUtils.damp(level.squidFinalZoneRing.scale.x, r, 6, dt),
        THREE.MathUtils.damp(level.squidFinalZoneRing.scale.y, r, 6, dt),
        1
      );
      const rm = level.squidFinalZoneRing.material as THREE.MeshBasicMaterial;
      if (r < 9) rm.color.lerp(_colorRed, Math.min(1, dt * 6));
      else if (r < 14) rm.color.lerp(_colorYellow, Math.min(1, dt * 4));
      else rm.color.lerp(_colorGreen, Math.min(1, dt * 4));
    }

    // 5. Cannon Siege Arena: Live Shells, Ground Warnings, Explosions, Targets & Safe Beacon
    if (state.roundId === 'cannon_arena') {
      const g = this.ensureCannonGroup(level);
      const nowMs = Date.now();

      // Safe Zone Beacon Ring
      if (level.squidFinalZoneRing && state.cannonSafeZone) {
        const sz = state.cannonSafeZone;
        level.squidFinalZoneRing.position.x = THREE.MathUtils.damp(level.squidFinalZoneRing.position.x, sz.x, 5, dt);
        level.squidFinalZoneRing.position.z = THREE.MathUtils.damp(level.squidFinalZoneRing.position.z, sz.z, 5, dt);
        const pulse = sz.radius + Math.sin(time * 5) * 0.35;
        level.squidFinalZoneRing.scale.set(pulse, pulse, 1);
      }

      // Sync target crates (golden collectibles & red cannon-destructible crates)
      const activeIds = new Set<string>();
      for (const t of state.cannonTargets) {
        if (!t.alive) continue;
        activeIds.add(t.id);
        let mesh = this.targetMeshes.get(t.id);
        if (!mesh) {
          mesh = new THREE.Mesh(
            this.sharedCrateGeo,
            t.kind === 'collect' ? this.sharedGoldMat : this.sharedRedMat
          );
          mesh.castShadow = true;
          g.add(mesh);
          this.targetMeshes.set(t.id, mesh);
        }
        mesh.visible = true;
        mesh.position.set(t.x, 1.35 + Math.sin(time * 3.2 + t.x) * 0.32, t.z);
        mesh.rotation.y = time * (t.kind === 'collect' ? 1.5 : 0.6);
      }
      for (const [id, mesh] of this.targetMeshes.entries()) {
        if (!activeIds.has(id)) mesh.visible = false;
      }

      // Ensure pooled meshes match shells length
      const shells = state.cannonShells;
      while (this.shellMeshes.length < shells.length) {
        const m = new THREE.Mesh(this.sharedShellGeo, this.sharedShellMat);
        g.add(m);
        this.shellMeshes.push(m);
        const wr = new THREE.Mesh(this.sharedWarnGeo, this.sharedWarnMat);
        wr.rotation.x = -Math.PI / 2;
        wr.position.y = 0.22;
        g.add(wr);
        this.warnRingMeshes.push(wr);
        const bl = new THREE.Mesh(this.sharedBlastGeo, this.sharedBlastMat);
        g.add(bl);
        this.blastMeshes.push(bl);
      }

      for (let i = 0; i < this.shellMeshes.length; i++) {
        const shell = shells[i];
        const sm = this.shellMeshes[i];
        const wm = this.warnRingMeshes[i];
        const bm = this.blastMeshes[i];
        if (!shell) {
          sm.visible = false;
          wm.visible = false;
          bm.visible = false;
          continue;
        }
        const flightDur = Math.max(100, shell.impactAt - shell.launchAt);
        const progress = THREE.MathUtils.clamp((nowMs - shell.launchAt) / flightDur, 0, 1);

        if (!shell.exploded && progress < 1) {
          sm.visible = true;
          wm.visible = true;
          bm.visible = false;
          // Parabolic arc trajectory
          const x = THREE.MathUtils.lerp(shell.fromX, shell.targetX, progress);
          const z = THREE.MathUtils.lerp(shell.fromZ, shell.targetZ, progress);
          const arcY = THREE.MathUtils.lerp(shell.fromY, 0.8, progress) + Math.sin(progress * Math.PI) * 26;
          sm.position.set(x, arcY, z);

          // Pulsing ground warning ring
          const warnScale = shell.radius * (0.45 + progress * 0.55);
          wm.position.set(shell.targetX, 0.26, shell.targetZ);
          wm.scale.set(warnScale, warnScale, 1);
        } else {
          sm.visible = false;
          wm.visible = false;
          const boomAge = Math.max(0, (nowMs - shell.impactAt) / 700);
          if (boomAge < 1) {
            bm.visible = true;
            const br = shell.radius * (0.25 + boomAge * 0.9);
            bm.position.set(shell.targetX, 0.9 + boomAge * 2.5, shell.targetZ);
            bm.scale.set(br, br * 0.55, br);
          } else {
            bm.visible = false;
          }
        }
      }
    } else if (this.cannonGroup) {
      this.clearCannonPool();
    }
  }
}
