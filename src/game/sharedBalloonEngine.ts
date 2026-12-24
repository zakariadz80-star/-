import {
  PAIR_BALLOON_COLORS,
  SHARED_BALLOON_FALL_DAMAGE,
  SHARED_BALLOON_FLOAT_HEIGHT,
  SHARED_BALLOON_IMPACT_COOLDOWN_MS,
  SHARED_BALLOON_MAX_DIST,
  SHARED_BALLOON_SAFE_DIST,
  SHARED_BALLOON_STRETCH_GRACE_MS,
  SHARED_BALLOON_WARN_DIST,
  type SharedBalloonActionPayload,
  type SharedBalloonGateState,
  type SharedBalloonMatchState,
  type SharedBalloonPairState,
  type SharedBalloonParticipant,
  type SharedBalloonStageId,
} from './sharedBalloonTypes.ts';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getStageWind(stageId: SharedBalloonStageId, z: number, timeSec: number): { wx: number; wz: number } {
  if (stageId === 'dpb_wind') {
    const wave = Math.sin(timeSec * 0.95 + z * 0.04);
    const gust = Math.abs(Math.sin(timeSec * 0.42 + z * 0.02));
    return { wx: wave * (3.2 + gust * 4.5), wz: Math.cos(timeSec * 0.6) * 0.8 };
  }
  if (stageId === 'dpb_final' && z < -175 && z > -245) {
    return { wx: Math.sin(timeSec * 1.1 + z * 0.05) * 4.8, wz: 0 };
  }
  return { wx: Math.sin(timeSec * 0.5 + z * 0.02) * 0.45, wz: 0 };
}

function createInitialGates(stageId: SharedBalloonStageId): SharedBalloonGateState[] {
  if (stageId === 'dpb_barriers') {
    return [
      { id: 'gate_1', z: -42, width: 14.5, openRatio: 0, pusherIds: [] },
      { id: 'gate_2', z: -98, width: 13.5, openRatio: 0, pusherIds: [] },
      { id: 'gate_3', z: -162, width: 13.0, openRatio: 0, pusherIds: [] },
      { id: 'gate_4', z: -234, width: 14.0, openRatio: 0, pusherIds: [] },
    ];
  }
  if (stageId === 'dpb_final') {
    return [
      { id: 'final_gate_1', z: -78, width: 15.5, openRatio: 0, pusherIds: [] },
      { id: 'final_gate_2', z: -306, width: 16.0, openRatio: 0, pusherIds: [] },
    ];
  }
  return [];
}

/**
 * Authoritative shared-balloon simulation core used identically by:
 *  - Online WebSocket server (server.ts)
 *  - LAN / Hotspot host server (src/game/lanServerCore.ts)
 *  - Solo practice mode (src/game/engine.ts)
 *
 * Guarantees:
 *  - Real player pairing ONLY (zero fake bots ever created).
 *  - 1 real player in multiplayer -> waitingPlayerIds (never auto-pops or fakes a bot).
 *  - >=3 odd real players -> last player receives a clear fair bye (byePlayerIds).
 *  - Single shared balloon per pair, spring-damped between both players.
 *  - Distance warning + stretch grace + impact cooldown prevent random physics pops.
 *  - Popping eliminates BOTH linked players together.
 */
export class SharedBalloonEngine {
  public state: SharedBalloonMatchState;
  private finishZ: number;
  private lastStepAtMs: number;
  private finishedPairCount = 0;
  private gatePushTimers = new Map<string, Set<string>>();

  constructor(
    stageId: SharedBalloonStageId,
    participants: SharedBalloonParticipant[],
    finishZ: number,
    nowMs = Date.now(),
    options?: { soloPractice?: boolean }
  ) {
    this.finishZ = finishZ;
    this.lastStepAtMs = nowMs;
    const isSolo = Boolean(options?.soloPractice);

    const pairs: SharedBalloonPairState[] = [];
    const waitingPlayerIds: string[] = [];
    const byePlayerIds: string[] = [];

    const active = participants.filter((p) => p.connected);

    if (isSolo && active.length >= 1) {
      const a = active[0];
      pairs.push({
        pairId: `pair_solo_${a.id}`,
        playerAId: a.id,
        playerAName: a.name,
        playerBId: null,
        playerBName: null,
        isSoloPractice: true,
        colorHex: PAIR_BALLOON_COLORS[0],
        balloonX: a.x,
        balloonY: a.y + SHARED_BALLOON_FLOAT_HEIGHT,
        balloonZ: a.z - 0.8,
        balloonVx: 0,
        balloonVy: 0,
        balloonVz: 0,
        distance: 0,
        tensionRatio: 0,
        integrity: 100,
        status: 'active',
        overstretchMs: 0,
        lastDamageAtMs: 0,
        lastWarnAtMs: 0,
        popReasonAr: null,
        partnerFallWarning: false,
        fallingPlayerId: null,
        finishTimeMs: null,
        rank: null,
        windX: 0,
        windZ: 0,
      });
    } else if (active.length === 1) {
      // Strictly wait for another real player — NO fake bot!
      waitingPlayerIds.push(active[0].id);
    } else {
      const pairCount = Math.floor(active.length / 2);
      for (let i = 0; i < pairCount; i++) {
        const a = active[i * 2];
        const b = active[i * 2 + 1];
        pairs.push({
          pairId: `pair_${i}_${a.id}_${b.id}`,
          playerAId: a.id,
          playerAName: a.name,
          playerBId: b.id,
          playerBName: b.name,
          isSoloPractice: false,
          colorHex: PAIR_BALLOON_COLORS[i % PAIR_BALLOON_COLORS.length],
          balloonX: (a.x + b.x) * 0.5,
          balloonY: Math.max(a.y, b.y) + SHARED_BALLOON_FLOAT_HEIGHT,
          balloonZ: (a.z + b.z) * 0.5,
          balloonVx: 0,
          balloonVy: 0,
          balloonVz: 0,
          distance: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
          tensionRatio: 0,
          integrity: 100,
          status: 'active',
          overstretchMs: 0,
          lastDamageAtMs: 0,
          lastWarnAtMs: 0,
          popReasonAr: null,
          partnerFallWarning: false,
          fallingPlayerId: null,
          finishTimeMs: null,
          rank: null,
          windX: 0,
          windZ: 0,
        });
      }
      if (active.length % 2 === 1) {
        // Odd count >= 3: clear fair exemption (no fake bot!)
        byePlayerIds.push(active[active.length - 1].id);
      }
    }

    this.state = {
      active: true,
      stageId,
      startedAtMs: nowMs,
      elapsedMs: 0,
      pairs,
      waitingPlayerIds,
      byePlayerIds,
      gates: createInitialGates(stageId),
      lastEventSeq: 0,
      lastEventKind: 'none',
      lastEventPairId: null,
      lastEventX: 0,
      lastEventY: 0,
      lastEventZ: 0,
      lastEventTextAr: null,
      ended: false,
    };
  }

  public getSnapshot(): SharedBalloonMatchState {
    return {
      ...this.state,
      pairs: this.state.pairs.map((p) => ({ ...p })),
      waitingPlayerIds: [...this.state.waitingPlayerIds],
      byePlayerIds: [...this.state.byePlayerIds],
      gates: this.state.gates.map((g) => ({ ...g, pusherIds: [...g.pusherIds] })),
    };
  }

  public findPairForPlayer(playerId: string): SharedBalloonPairState | null {
    return (
      this.state.pairs.find(
        (p) => p.playerAId === playerId || p.playerBId === playerId
      ) ?? null
    );
  }

  private emitEvent(
    kind: SharedBalloonMatchState['lastEventKind'],
    pair: SharedBalloonPairState,
    textAr: string | null
  ): void {
    this.state.lastEventSeq += 1;
    this.state.lastEventKind = kind;
    this.state.lastEventPairId = pair.pairId;
    this.state.lastEventX = pair.balloonX;
    this.state.lastEventY = pair.balloonY;
    this.state.lastEventZ = pair.balloonZ;
    this.state.lastEventTextAr = textAr;
  }

  public damagePair(
    pair: SharedBalloonPairState,
    rawAmount: number,
    reasonAr: string,
    nowMs: number,
    ignoreCooldown = false
  ): boolean {
    if (pair.status !== 'active') return false;
    if (!ignoreCooldown && nowMs - pair.lastDamageAtMs < SHARED_BALLOON_IMPACT_COOLDOWN_MS) {
      return false;
    }
    const amt = clamp(Math.round(rawAmount), 1, 55);
    pair.lastDamageAtMs = nowMs;
    pair.integrity = Math.max(0, pair.integrity - amt);

    if (pair.integrity <= 0) {
      pair.status = 'popped';
      pair.popReasonAr = reasonAr;
      pair.tensionRatio = 0;
      const names = pair.playerBName
        ? `${pair.playerAName} و ${pair.playerBName}`
        : pair.playerAName;
      this.emitEvent('pop', pair, `انفجر البالون! أُقصي ${names} معاً (${reasonAr})`);
      return true;
    }

    this.emitEvent('impact', pair, `${reasonAr} (-${amt}%)`);
    return true;
  }

  public handleAction(
    playerId: string,
    payload: SharedBalloonActionPayload,
    participants: SharedBalloonParticipant[],
    nowMs = Date.now()
  ): boolean {
    if (!this.state.active || this.state.ended) return false;

    if (payload.action === 'gate_push') {
      const gate = this.state.gates.find((g) => g.id === payload.gateId);
      if (!gate) return false;
      let set = this.gatePushTimers.get(gate.id);
      if (!set) {
        set = new Set<string>();
        this.gatePushTimers.set(gate.id, set);
      }
      if (payload.pushing) set.add(playerId);
      else set.delete(playerId);
      gate.pusherIds = Array.from(set);
      return true;
    }

    const pair = this.findPairForPlayer(playerId);
    if (!pair || pair.status !== 'active') return false;

    if (payload.action === 'impact') {
      const p = participants.find((m) => m.id === playerId);
      if (p) {
        pair.balloonX = (pair.balloonX + p.x) * 0.5;
        pair.balloonZ = (pair.balloonZ + p.z) * 0.5;
      }
      return this.damagePair(
        pair,
        payload.amount,
        payload.reasonAr ?? 'اصطدام قوي بالبالون',
        nowMs
      );
    }

    if (payload.action === 'fall') {
      return this.damagePair(
        pair,
        SHARED_BALLOON_FALL_DAMAGE,
        'سقوط أحد اللاعبين وسحب البالون',
        nowMs
      );
    }

    return false;
  }

  public step(
    participants: SharedBalloonParticipant[],
    nowMs = Date.now()
  ): { endedNow: boolean; poppedPairs: SharedBalloonPairState[]; finishedPairs: SharedBalloonPairState[] } {
    const dtMs = clamp(nowMs - this.lastStepAtMs, 0, 200);
    const dt = dtMs / 1000;
    this.lastStepAtMs = nowMs;
    this.state.elapsedMs = Math.max(0, nowMs - this.state.startedAtMs);
    const timeSec = this.state.elapsedMs / 1000;

    const byId = new Map<string, SharedBalloonParticipant>();
    for (const p of participants) byId.set(p.id, p);

    const poppedPairs: SharedBalloonPairState[] = [];
    const finishedPairs: SharedBalloonPairState[] = [];

    // Update cooperative push gates based on live player positions too!
    for (const gate of this.state.gates) {
      let pushersNearby = 0;
      for (const p of participants) {
        if (!p.connected) continue;
        if (Math.abs(p.z - (gate.z + 3.6)) <= 4.6 && Math.abs(p.x) <= gate.width * 0.65) {
          pushersNearby += 1;
        }
      }
      // Also honor explicit button pushers
      const totalPushers = Math.max(pushersNearby, gate.pusherIds.length);
      // 2 players open fast; 1 player in solo practice pushes slowly
      const soloAllowed = this.state.pairs.some((p) => p.isSoloPractice);
      if (totalPushers >= 2 || (soloAllowed && totalPushers >= 1)) {
        const rate = totalPushers >= 2 ? 0.85 : 0.48;
        gate.openRatio = clamp(gate.openRatio + dt * rate, 0, 1);
      } else if (gate.openRatio < 0.98) {
        gate.openRatio = clamp(gate.openRatio - dt * 0.25, 0, 1);
      }
    }

    for (const pair of this.state.pairs) {
      if (pair.status !== 'active') continue;

      const pa = byId.get(pair.playerAId);
      const pb = pair.playerBId ? byId.get(pair.playerBId) : null;
      if (!pa) continue;

      const prevStatus = pair.status;

      // Compute anchor midpoint & live distance
      const anchorX = pb ? (pa.x + pb.x) * 0.5 : pa.x;
      const anchorZ = pb ? (pa.z + pb.z) * 0.5 : pa.z - 0.9;
      const dist = pb ? Math.hypot(pa.x - pb.x, pa.y - pb.y, pa.z - pb.z) : 0;
      pair.distance = dist;

      // Detect partner dangling/falling below safe height relative to teammate
      if (pb) {
        const dy = pa.y - pb.y;
        if (Math.abs(dy) > 2.35) {
          pair.partnerFallWarning = true;
          pair.fallingPlayerId = dy < 0 ? pa.id : pb.id;
        } else {
          pair.partnerFallWarning = false;
          pair.fallingPlayerId = null;
        }
      } else {
        pair.partnerFallWarning = false;
        pair.fallingPlayerId = null;
      }

      // Wind drift pulls the shared balloon realistically
      const wind = getStageWind(this.state.stageId, anchorZ, timeSec);
      pair.windX = wind.wx;
      pair.windZ = wind.wz;

      // Buoyant target height drops slightly if players pull far apart or one falls
      const stretchDrop =
        dist > SHARED_BALLOON_SAFE_DIST
          ? ((dist - SHARED_BALLOON_SAFE_DIST) / (SHARED_BALLOON_MAX_DIST - SHARED_BALLOON_SAFE_DIST)) * 0.85
          : 0;
      const baseAnchorY = pb ? (pa.y + pb.y) * 0.5 : pa.y;
      const bob = Math.sin(timeSec * 2.8 + pair.colorHex * 0.001) * 0.22;
      const targetX = anchorX + wind.wx * 0.14;
      const targetY = baseAnchorY + SHARED_BALLOON_FLOAT_HEIGHT - stretchDrop + bob;
      const targetZ = anchorZ + wind.wz * 0.14;

      // Smooth spring-damper integration (zero NaN/explosion risk!)
      const stiffness = 14.0;
      const damping = 6.2;
      pair.balloonVx += ((targetX - pair.balloonX) * stiffness - pair.balloonVx * damping) * dt;
      pair.balloonVy += ((targetY - pair.balloonY) * stiffness - pair.balloonVy * damping) * dt;
      pair.balloonVz += ((targetZ - pair.balloonZ) * stiffness - pair.balloonVz * damping) * dt;
      pair.balloonX += pair.balloonVx * dt;
      pair.balloonY += pair.balloonVy * dt;
      pair.balloonZ += pair.balloonVz * dt;

      // Distance tension ratio (0 = slack, 0.5 = warning, 1.0 = max taut)
      if (!pb) {
        pair.tensionRatio = clamp(Math.abs(wind.wx) / 14, 0, 0.45);
        pair.overstretchMs = 0;
      } else if (dist <= SHARED_BALLOON_SAFE_DIST) {
        pair.tensionRatio = clamp(dist / SHARED_BALLOON_SAFE_DIST * 0.35, 0, 0.35);
        pair.overstretchMs = Math.max(0, pair.overstretchMs - dtMs * 1.6);
      } else if (dist <= SHARED_BALLOON_WARN_DIST) {
        const wNorm = (dist - SHARED_BALLOON_SAFE_DIST) / (SHARED_BALLOON_WARN_DIST - SHARED_BALLOON_SAFE_DIST);
        pair.tensionRatio = 0.35 + wNorm * 0.45;
        pair.overstretchMs = Math.max(0, pair.overstretchMs - dtMs * 0.9);
        if (nowMs - pair.lastWarnAtMs > 1800) {
          pair.lastWarnAtMs = nowMs;
          this.emitEvent('warn', pair, 'اقترب من شريكك! الخيط يشتد!');
        }
      } else {
        const cNorm = (dist - SHARED_BALLOON_WARN_DIST) / (SHARED_BALLOON_MAX_DIST - SHARED_BALLOON_WARN_DIST);
        pair.tensionRatio = clamp(0.8 + cNorm * 0.2, 0.8, 1.0);
        pair.overstretchMs += dtMs;
        if (pair.overstretchMs >= SHARED_BALLOON_STRETCH_GRACE_MS) {
          pair.overstretchMs = SHARED_BALLOON_STRETCH_GRACE_MS * 0.25;
          this.damagePair(pair, 10, 'شد مفرط للخيط المشترك', nowMs, true);
        }
      }

      if (prevStatus === 'active' && (pair.status as SharedBalloonPairState['status']) === 'popped') {
        poppedPairs.push(pair);
        continue;
      }

      // Check finish condition: BOTH linked players reach finish zone with balloon intact!
      const aDone = pa.z <= this.finishZ + 6;
      const bDone = pb ? pb.z <= this.finishZ + 6 : true;
      if (aDone && bDone && pair.integrity > 0) {
        pair.status = 'finished';
        pair.finishTimeMs = Math.max(1000, Math.round(this.state.elapsedMs));
        this.finishedPairCount += 1;
        pair.rank = this.finishedPairCount;
        const names = pair.playerBName
          ? `${pair.playerAName} و ${pair.playerBName}`
          : pair.playerAName;
        this.emitEvent('finish', pair, `وصل ${names} بالبالون سليماً! (المركز #${pair.rank})`);
        finishedPairs.push(pair);
      }
    }

    // End match only when all real pairs have either finished or popped
    let endedNow = false;
    if (
      !this.state.ended &&
      this.state.pairs.length > 0 &&
      this.state.pairs.every((p) => p.status !== 'active')
    ) {
      this.state.ended = true;
      endedNow = true;
    }

    return { endedNow, poppedPairs, finishedPairs };
  }
}
