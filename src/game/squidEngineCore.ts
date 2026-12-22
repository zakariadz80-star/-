import type { CharacterAppearance, TeamId } from './types.ts';
import {
  CANDY_SHAPE_META,
  SQUID_PRIZE_COINS_BASE,
  SQUID_ROUNDS,
  formatContestantNumber,
  getSquidRoundMeta,
  type AimTargetState,
  type CandyShape,
  type CannonShellState,
  type CannonTargetState,
  type SquidActionPayload,
  type SquidBridgeRow,
  type SquidContestant,
  type SquidMarblePair,
  type SquidTournamentState,
} from './squidTypes.ts';
import { CANNON_TURRET_POSITIONS } from './levelsCannon.ts';

export interface SquidParticipant {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  connected: boolean;
}

const INTRO_DURATION_MS = 3800;
const RULES_DURATION_MS = 4800;
const ROUND_RESULTS_DURATION_MS = 5200;
const RED_LIGHT_YELLOW_MS = 380;
const RED_LIGHT_NET_GRACE_MS = 380;
const RED_LIGHT_GREEN_MIN_MS = 2400;
const RED_LIGHT_GREEN_SPAN_MS = 2400;
const RED_LIGHT_RED_MIN_MS = 2000;
const RED_LIGHT_RED_SPAN_MS = 1800;
const RED_LIGHT_MOVE_SPEED_THRESHOLD = 1.25;
const RED_LIGHT_POS_DELTA_THRESHOLD = 0.16;
const RED_GREEN_FINISH_Z = -102;
const BRIDGE_ROWS = 10;
const FINAL_ZONE_START_R = 21;
const FINAL_ZONE_MIN_R = 5.5;
const MARBLE_REVEAL_MS = 2300;
const CANNON_ARENA_HALF = 56;
const CANNON_SHELL_FLIGHT_MS = 1850;
const CANNON_SHELL_INTERVAL_MS = 1350;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function shuffleNumbers(arr: number[]): number[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeMemorySequence(length: number): number[] {
  const seq: number[] = [];
  for (let i = 0; i < length; i++) seq.push(Math.floor(Math.random() * 4));
  return seq;
}

function spawnAimTargets(count = 6): AimTargetState[] {
  const out: AimTargetState[] = [];
  const sizes: Array<'sm' | 'md' | 'lg'> = ['sm', 'md', 'lg'];
  for (let i = 0; i < count; i++) {
    const size = sizes[i % 3];
    out.push({
      id: `tgt_${i}_${Math.random().toString(36).slice(2, 6)}`,
      x: 12 + Math.random() * 76,
      y: 18 + Math.random() * 64,
      size,
      points: size === 'sm' ? 30 : size === 'md' ? 18 : 10,
      hit: false,
    });
  }
  return out;
}

function spawnCannonTargets(): CannonTargetState[] {
  const list: CannonTargetState[] = [];
  for (let i = 0; i < 6; i++) {
    list.push({
      id: `gold_${i}`,
      x: (Math.random() - 0.5) * 86,
      z: (Math.random() - 0.5) * 86,
      kind: 'collect',
      alive: true,
      points: 25,
    });
  }
  for (let i = 0; i < 4; i++) {
    list.push({
      id: `red_${i}`,
      x: (Math.random() - 0.5) * 76,
      z: (Math.random() - 0.5) * 76,
      kind: 'cannon_destruct',
      alive: true,
      points: 60,
    });
  }
  return list;
}

/**
 * Shared server-authoritative Squid Challenge & Cannon Arena Tournament Engine.
 * Identical logic runs on Online (server.ts), LAN/Hotspot (lanServerCore.ts),
 * and Solo practice (engine.ts). NEVER injects fake bots!
 */
export class SquidTournamentEngine {
  public state: SquidTournamentState;
  private phaseStartedAt = 0;
  private lastTickAt = 0;
  private soundSeq = 0;
  private elimSeq = 0;
  private shellSeq = 0;
  private lastShellLaunchAt = 0;
  private lastSafeZoneMoveAt = 0;
  private lastPosByPlayer = new Map<string, { x: number; z: number; t: number }>();
  private lastTugPullAt = new Map<string, number>();
  private lastStrikeAt = new Map<string, number>();
  private lastOutTickAt = new Map<string, number>();
  private lastSafeTickAt = new Map<string, number>();
  private roundInitialized = -1;
  private nextRoundIndexAfterResults = 0;
  private practiceMode = false;
  private singleRound = false;
  private redLightGraceEndsAt = 0;
  private redLightPosSeeded = false;

  constructor(
    participants: SquidParticipant[],
    nowMs = Date.now(),
    options?: { practiceMode?: boolean; startAtRound?: number; singleRound?: boolean }
  ) {
    this.practiceMode = Boolean(options?.practiceMode);
    this.singleRound = Boolean(options?.singleRound);
    this.phaseStartedAt = nowMs;
    this.lastTickAt = nowMs;

    const contestants: SquidContestant[] = participants.map((p, idx) => ({
      id: p.id,
      name: p.name,
      number: idx + 1,
      appearance: p.appearance,
      alive: true,
      eliminatedRound: null,
      eliminatedReasonAr: null,
      connected: p.connected,
      teamId: null,
      qualifiedThisRound: false,
      candyShape: null,
      candyProgress: 0,
      candyMistakes: 0,
      candyMaxMistakes: 1,
      candyCompleted: false,
      marblePairId: null,
      marbleCount: 10,
      marbleChoice: null,
      marbleWager: 2,
      marbleAimScore: 0.7,
      marbleLocked: false,
      marbleBye: false,
      bridgeStep: 0,
      bridgeFinished: false,
      finalHp: 100,
      finalScore: 0,
      cannonHp: 100,
      cannonScore: 0,
      cannonCollected: 0,
      cannonDestroyed: 0,
      memoryInputIndex: 0,
      memoryScore: 0,
      memoryLevel: 1,
      memoryFailed: false,
      buttonProgress: 0,
      buttonLevel: 1,
      buttonScore: 0,
      aimScore: 0,
      aimCombo: 0,
      coopContributions: 0,
      totalScore: 0,
      finishOrder: null,
    }));

    const startRound = clamp(options?.startAtRound ?? 0, 0, SQUID_ROUNDS.length - 1);
    const meta = getSquidRoundMeta(startRound);
    const prizeCoins = SQUID_PRIZE_COINS_BASE + Math.max(0, contestants.length - 1) * 120;

    this.state = {
      active: true,
      tournamentId: `sq_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      singleRound: this.singleRound,
      phase: 'intro',
      phaseEndsAt: nowMs + INTRO_DURATION_MS,
      roundIndex: startRound,
      totalRounds: this.singleRound ? 1 : SQUID_ROUNDS.length,
      roundId: meta.id,
      stageId: meta.stageId,
      timeRemainingMs: meta.durationSec * 1000,
      durationMs: meta.durationSec * 1000,
      contestants,
      totalStartedCount: contestants.length,
      aliveCount: contestants.length,
      eliminatedCount: 0,
      prizeCoins,
      lightSignal: 'green',
      lightChangesAt: nowMs + RED_LIGHT_GREEN_MIN_MS + Math.random() * RED_LIGHT_GREEN_SPAN_MS,
      redLightGraceEndsAt: 0,
      dollLookAngle: 0,
      ropePosition: 0,
      tugTeamAPower: 0,
      tugTeamBPower: 0,
      tugSweetSpotPhase: 0,
      tugLastPullTeam: null,
      marblePairs: [],
      marbleWaitingForPlayers: false,
      bridgeRows: [],
      bridgeTotalRows: BRIDGE_ROWS,
      finalZoneRadius: FINAL_ZONE_START_R,
      finalZoneCenter: { x: 0, z: 0 },
      cannonShells: [],
      cannonTargets: [],
      cannonSafeZone: null,
      cannonWave: 1,
      memorySequence: makeMemorySequence(3),
      memoryFlashVersion: 1,
      buttonTargetOrder: shuffleNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9]),
      aimTargets: spawnAimTargets(6),
      coopTeamAProgress: 0,
      coopTeamBProgress: 0,
      coopActiveNodeA: 0,
      coopActiveNodeB: 0,
      roundResults: [],
      winnerPlayerId: null,
      winnerNumber: null,
      winnerName: null,
      awardedPrizeIds: [],
      statusTextAr: 'مرحباً بكم في بطولة تحدي البقاء — استعدوا للتحدي!',
      eventBannerAr: this.singleRound ? `تحدي مستقل: ${meta.nameAr}` : 'تبدأ بطولة تحدي البقاء!',
      eventBannerAt: nowMs,
      lastEliminated: null,
      soundEvent: null,
    };

    this.prepareRound(startRound, nowMs);
  }

  public getSnapshot(): SquidTournamentState {
    return {
      ...this.state,
      contestants: this.state.contestants.map((c) => ({ ...c })),
      marblePairs: this.state.marblePairs.map((m) => ({ ...m })),
      bridgeRows: this.state.bridgeRows.map((b) => ({ ...b })),
      cannonShells: this.state.cannonShells.map((s) => ({ ...s })),
      cannonTargets: this.state.cannonTargets.map((t) => ({ ...t })),
      cannonSafeZone: this.state.cannonSafeZone ? { ...this.state.cannonSafeZone } : null,
      memorySequence: [...this.state.memorySequence],
      buttonTargetOrder: [...this.state.buttonTargetOrder],
      aimTargets: this.state.aimTargets.map((t) => ({ ...t })),
      roundResults: this.state.roundResults.map((r) => ({
        ...r,
        survivedIds: [...r.survivedIds],
        eliminatedIds: [...r.eliminatedIds],
      })),
      awardedPrizeIds: [...this.state.awardedPrizeIds],
      finalZoneCenter: { ...this.state.finalZoneCenter },
      lastEliminated: this.state.lastEliminated ? { ...this.state.lastEliminated } : null,
      soundEvent: this.state.soundEvent ? { ...this.state.soundEvent } : null,
    };
  }

  private emitSound(
    kind: NonNullable<SquidTournamentState['soundEvent']>['kind']
  ): void {
    this.soundSeq++;
    this.state.soundEvent = { id: this.soundSeq, kind };
  }

  private setBanner(textAr: string, nowMs: number): void {
    this.state.eventBannerAr = textAr;
    this.state.eventBannerAt = nowMs;
  }

  private recount(): void {
    const alive = this.state.contestants.filter((c) => c.alive).length;
    this.state.aliveCount = alive;
    this.state.eliminatedCount = this.state.contestants.length - alive;
  }

  private eliminate(
    c: SquidContestant,
    reasonAr: string,
    nowMs: number,
    pos?: { x: number; y: number; z: number }
  ): void {
    if (!c.alive) return;
    c.alive = false;
    c.qualifiedThisRound = false;
    c.eliminatedRound = this.state.roundIndex + 1;
    c.eliminatedReasonAr = reasonAr;
    this.elimSeq++;
    this.state.lastEliminated = {
      playerId: c.id,
      x: pos ? Number(pos.x.toFixed(2)) : 0,
      y: pos ? Number(pos.y.toFixed(2)) : 0,
      z: pos ? Number(pos.z.toFixed(2)) : 0,
      atMs: nowMs,
      seq: this.elimSeq,
    };
    this.recount();
    this.emitSound('elim_shot');
    this.setBanner(`تم إقصاء ${formatContestantNumber(c.number)}: ${reasonAr}`, nowMs);
  }

  private syncParticipants(participants: SquidParticipant[]): void {
    const byId = new Map(participants.map((p) => [p.id, p]));
    for (const c of this.state.contestants) {
      const p = byId.get(c.id);
      c.connected = Boolean(p && p.connected);
    }
  }

  private prepareRound(roundIndex: number, nowMs: number): void {
    const meta = getSquidRoundMeta(roundIndex);
    this.roundInitialized = roundIndex;
    this.state.roundIndex = roundIndex;
    this.state.roundId = meta.id;
    this.state.stageId = meta.stageId;
    this.state.durationMs = meta.durationSec * 1000;
    this.state.timeRemainingMs = meta.durationSec * 1000;
    this.lastPosByPlayer.clear();
    this.state.marbleWaitingForPlayers = false;

    const alive = this.state.contestants.filter((c) => c.alive);
    for (const c of this.state.contestants) {
      c.qualifiedThisRound = false;
      c.finishOrder = null;
      c.teamId = null;
    }

    if (meta.id === 'red_green') {
      this.state.lightSignal = 'green';
      this.state.dollLookAngle = 0;
      this.redLightGraceEndsAt = 0;
      this.redLightPosSeeded = false;
      this.state.redLightGraceEndsAt = 0;
      this.state.lightChangesAt =
        nowMs + RED_LIGHT_GREEN_MIN_MS + Math.random() * RED_LIGHT_GREEN_SPAN_MS;
      this.state.statusTextAr = 'الضوء الأخضر — اركض نحو خط النهاية!';
    } else if (meta.id === 'candy') {
      for (const c of alive) {
        c.candyShape = null;
        c.candyProgress = 0;
        c.candyMistakes = 0;
        c.candyMaxMistakes = 1; // STRICT: single mistake is fatal!
        c.candyCompleted = false;
      }
      this.state.statusTextAr = 'تحدي الحلوى الصارم: أي خطأ واحد خارج الحدود يكسر الحلوى ويُقصيك!';
    } else if (meta.id === 'tug_war') {
      alive.forEach((c, idx) => {
        c.teamId = idx % 2 === 0 ? 'teamA' : 'teamB';
      });
      this.state.ropePosition = 0;
      this.state.tugTeamAPower = 0;
      this.state.tugTeamBPower = 0;
      this.state.tugLastPullTeam = null;
      this.state.statusTextAr = 'شد الحبل — اضغط «شد!» في المنطقة الذهبية مع فريقك!';
    } else if (meta.id === 'marbles') {
      const pairs: SquidMarblePair[] = [];
      for (const c of alive) {
        c.marblePairId = null;
        c.marbleCount = 10;
        c.marbleChoice = null;
        c.marbleWager = 2;
        c.marbleAimScore = 0.7;
        c.marbleLocked = false;
        c.marbleBye = false;
      }

      if (alive.length < 2 && !this.practiceMode) {
        // Explicit waiting notice — NEVER inject fake bots or auto-advance silently!
        this.state.marbleWaitingForPlayers = true;
        this.state.marblePairs = [];
        this.state.statusTextAr =
          'يلزم لاعبان حقيقيان على الأقل لمواجهة الكرات الزجاجية — بانتظار انضمام لاعب حقيقي!';
        return;
      }

      const shuffled = [...alive];
      for (let i = 0; i + 1 < shuffled.length; i += 2) {
        const a = shuffled[i];
        const b = shuffled[i + 1];
        const pairId = `pair_${roundIndex}_${i / 2}`;
        a.marblePairId = pairId;
        b.marblePairId = pairId;
        pairs.push({
          pairId,
          playerAId: a.id,
          playerBId: b.id,
          roundNum: 1,
          turnOwnerId: a.id,
          hiderId: a.id,
          guesserId: b.id,
          hiddenCount: 0,
          guessedChoice: null,
          wager: 2,
          phase: 'hide',
          revealEndsAt: null,
          lastCorrect: null,
          lastResultAr: `دور ${formatContestantNumber(a.number)} لإخفاء الكرات في يده!`,
          winnerId: null,
        });
      }

      // Odd player count with >= 3 players -> ONE fair bye, ZERO fake bots!
      if (shuffled.length >= 3 && shuffled.length % 2 === 1) {
        const byePlayer = shuffled[shuffled.length - 1];
        byePlayer.marbleBye = true;
        byePlayer.qualifiedThisRound = true;
        byePlayer.totalScore += 30;
        this.setBanner(
          `عدد المتأهلين فردي (${shuffled.length}) — إعفاء عادل للمتسابق ${formatContestantNumber(byePlayer.number)}`,
          nowMs
        );
      }

      this.state.marblePairs = pairs;
      this.state.statusTextAr =
        this.practiceMode && alive.length < 2
          ? 'تدريب فردي على الكرات الزجاجية — جرّب التخمين وكشف اليد!'
          : 'مواجهة الكرات الزجاجية: 10 كرات لكل لاعب — أخفِ، راهن، وخمّن!';
    } else if (meta.id === 'glass_bridge') {
      const rows: SquidBridgeRow[] = [];
      for (let r = 0; r < BRIDGE_ROWS; r++) {
        rows.push({
          rowIndex: r,
          safeSide: Math.random() < 0.5 ? 'left' : 'right',
          brokenLeft: false,
          brokenRight: false,
        });
      }
      for (const c of alive) {
        c.bridgeStep = 0;
        c.bridgeFinished = false;
      }
      this.state.bridgeRows = rows;
      this.state.bridgeTotalRows = BRIDGE_ROWS;
      this.state.statusTextAr = 'اختر اللوح الآمن (يمين أو يسار) واعبر الجسر الزجاجي!';
    } else if (meta.id === 'final_arena') {
      for (const c of alive) {
        c.finalHp = 100;
        c.finalScore = 0;
      }
      this.state.finalZoneRadius = FINAL_ZONE_START_R;
      this.state.finalZoneCenter = { x: 0, z: 0 };
      this.state.statusTextAr = 'الساحة النهائية الكبرى — ابقَ داخل الدائرة الهندسية واضرب خصومك!';
    } else if (meta.id === 'cannon_arena') {
      for (const c of alive) {
        c.cannonHp = 100;
        c.cannonScore = 0;
        c.cannonCollected = 0;
        c.cannonDestroyed = 0;
      }
      this.state.cannonShells = [];
      this.state.cannonTargets = spawnCannonTargets();
      this.state.cannonSafeZone = { x: 0, z: 0, radius: 11, activeUntil: nowMs + 14000 };
      this.state.cannonWave = 1;
      this.lastShellLaunchAt = nowMs - 800;
      this.lastSafeZoneMoveAt = nowMs;
      this.state.statusTextAr = 'ساحة المدافع: تفادَ القذائف، اجمع الذهبي، ودمّر الأهداف الحمراء!';
    } else if (meta.id === 'memory_colors') {
      this.state.memorySequence = makeMemorySequence(3);
      this.state.memoryFlashVersion++;
      for (const c of alive) {
        c.memoryInputIndex = 0;
        c.memoryScore = 0;
        c.memoryLevel = 1;
        c.memoryFailed = false;
      }
      this.state.statusTextAr = 'احفظ تسلسل الألوان المضيئة وأعد الضغط عليها بنفس الترتيب!';
    } else if (meta.id === 'button_order') {
      this.state.buttonTargetOrder = shuffleNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const c of alive) {
        c.buttonProgress = 0;
        c.buttonLevel = 1;
        c.buttonScore = 0;
      }
      this.state.statusTextAr = 'اضغط الأزرار المرقّمة من 1 إلى 9 بأسرع ترتيب ممكن!';
    } else if (meta.id === 'target_aim') {
      this.state.aimTargets = spawnAimTargets(6);
      for (const c of alive) {
        c.aimScore = 0;
        c.aimCombo = 0;
      }
      this.state.statusTextAr = 'أصِب الأهداف المتوهجة بسرعة لرفع سلسلة Combo!';
    } else if (meta.id === 'coop_relay') {
      alive.forEach((c, idx) => {
        c.teamId = idx % 2 === 0 ? 'teamA' : 'teamB';
        c.coopContributions = 0;
      });
      this.state.coopTeamAProgress = 0;
      this.state.coopTeamBProgress = 0;
      this.state.coopActiveNodeA = 0;
      this.state.coopActiveNodeB = 0;
      this.state.statusTextAr = 'تحدي التعاون: اشحنوا المحطات المضيئة بالترتيب لإيصال الطاقة إلى 100%!';
    }
  }

  public startRoundRules(roundIndex: number, nowMs: number): void {
    this.prepareRound(roundIndex, nowMs);
    this.state.phase = 'rules';
    this.phaseStartedAt = nowMs;
    this.state.phaseEndsAt = nowMs + RULES_DURATION_MS;
    const meta = getSquidRoundMeta(roundIndex);
    this.state.statusTextAr = this.singleRound
      ? `تحدي مستقل: ${meta.nameAr}`
      : `الجولة ${roundIndex + 1}/${SQUID_ROUNDS.length}: ${meta.nameAr}`;
    this.setBanner(meta.nameAr, nowMs);
  }

  private startRoundPlaying(nowMs: number): void {
    const meta = getSquidRoundMeta(this.state.roundIndex);
    this.state.phase = 'playing';
    this.phaseStartedAt = nowMs;
    this.state.durationMs = meta.durationSec * 1000;
    this.state.timeRemainingMs = meta.durationSec * 1000;
    this.state.phaseEndsAt = nowMs + meta.durationSec * 1000;
    if (meta.id === 'red_green') {
      this.state.lightSignal = 'green';
      this.state.dollLookAngle = 0;
      this.redLightGraceEndsAt = 0;
      this.redLightPosSeeded = false;
      this.state.redLightGraceEndsAt = 0;
      this.lastPosByPlayer.clear();
      this.state.lightChangesAt =
        nowMs + RED_LIGHT_GREEN_MIN_MS + Math.random() * RED_LIGHT_GREEN_SPAN_MS;
      this.emitSound('green');
    } else if (meta.id === 'cannon_arena') {
      this.lastShellLaunchAt = nowMs - 400;
      this.lastSafeZoneMoveAt = nowMs;
      this.emitSound('cannon_fire');
    }
    this.setBanner(`انطلق! ${meta.nameAr}`, nowMs);
  }

  public step(
    participants: SquidParticipant[],
    nowMs = Date.now()
  ): { stageChanged: boolean; tournamentEnded: boolean; roundEnded: boolean } {
    if (!this.state.active || this.state.phase === 'champion') {
      return { stageChanged: false, tournamentEnded: false, roundEnded: false };
    }

    const dtMs = clamp(nowMs - this.lastTickAt, 0, 250);
    const dt = dtMs / 1000;
    this.lastTickAt = nowMs;
    this.syncParticipants(participants);

    let stageChanged = false;
    let roundEnded = false;
    let tournamentEnded = false;

    if (this.state.phase === 'intro') {
      if (this.state.phaseEndsAt && nowMs >= this.state.phaseEndsAt) {
        this.startRoundRules(this.state.roundIndex, nowMs);
        stageChanged = true;
      }
      return { stageChanged, tournamentEnded, roundEnded };
    }

    if (this.state.phase === 'rules') {
      if (this.state.phaseEndsAt && nowMs >= this.state.phaseEndsAt) {
        this.startRoundPlaying(nowMs);
        stageChanged = true;
      }
      return { stageChanged, tournamentEnded, roundEnded };
    }

    if (this.state.phase === 'round_results') {
      if (this.state.phaseEndsAt && nowMs >= this.state.phaseEndsAt) {
        const aliveCount = this.state.contestants.filter((c) => c.alive).length;
        if (
          this.singleRound ||
          this.nextRoundIndexAfterResults >= SQUID_ROUNDS.length ||
          aliveCount === 0 ||
          (!this.practiceMode && aliveCount === 1)
        ) {
          this.declareChampion(nowMs);
          tournamentEnded = true;
          stageChanged = true;
        } else {
          this.startRoundRules(this.nextRoundIndexAfterResults, nowMs);
          stageChanged = true;
        }
      }
      return { stageChanged, tournamentEnded, roundEnded };
    }

    if (this.state.phase === 'playing') {
      if (this.roundInitialized !== this.state.roundIndex) {
        this.prepareRound(this.state.roundIndex, nowMs);
      }
      this.state.timeRemainingMs = Math.max(0, this.state.durationMs - (nowMs - this.phaseStartedAt));

      switch (this.state.roundId) {
        case 'red_green':
          this.stepRedGreen(participants, dt, nowMs);
          break;
        case 'candy':
          this.stepCandy();
          break;
        case 'tug_war':
          this.stepTugWar(dt, nowMs);
          break;
        case 'marbles':
          this.stepMarbles(nowMs);
          break;
        case 'glass_bridge':
          this.stepGlassBridge();
          break;
        case 'final_arena':
          this.stepFinalArena(participants, dt, nowMs);
          break;
        case 'cannon_arena':
          this.stepCannonArena(participants, nowMs);
          break;
        case 'memory_colors':
        case 'button_order':
        case 'target_aim':
        case 'coop_relay':
          break;
      }

      if (this.shouldEndRoundNow(nowMs)) {
        const becameChampion = this.finishCurrentRound(nowMs);
        roundEnded = true;
        if (becameChampion) tournamentEnded = true;
        stageChanged = true;
      }
    }

    return { stageChanged, tournamentEnded, roundEnded };
  }

  private stepRedGreen(participants: SquidParticipant[], dt: number, nowMs: number): void {
    if (nowMs >= this.state.lightChangesAt) {
      if (this.state.lightSignal === 'green') {
        this.state.lightSignal = 'yellow';
        this.state.lightChangesAt = nowMs + RED_LIGHT_YELLOW_MS;
        this.state.statusTextAr = 'انتبه! الدمية تلتفت!';
        this.emitSound('doll_turn');
      } else if (this.state.lightSignal === 'yellow') {
        this.state.lightSignal = 'red';
        this.state.lightChangesAt =
          nowMs + RED_LIGHT_RED_MIN_MS + Math.random() * RED_LIGHT_RED_SPAN_MS;
        this.redLightGraceEndsAt = nowMs + RED_LIGHT_NET_GRACE_MS;
        this.state.redLightGraceEndsAt = this.redLightGraceEndsAt;
        this.redLightPosSeeded = false;
        this.lastPosByPlayer.clear();
        this.state.statusTextAr = 'الضوء الأحمر! تجمّد مكانك فوراً!';
        this.emitSound('red');
      } else {
        this.state.lightSignal = 'green';
        this.state.lightChangesAt =
          nowMs + RED_LIGHT_GREEN_MIN_MS + Math.random() * RED_LIGHT_GREEN_SPAN_MS;
        this.redLightGraceEndsAt = 0;
        this.state.redLightGraceEndsAt = 0;
        this.redLightPosSeeded = false;
        this.lastPosByPlayer.clear();
        this.state.statusTextAr = 'الضوء الأخضر — اركض نحو خط النهاية!';
        this.emitSound('green');
      }
    }

    const targetLook =
      this.state.lightSignal === 'red' ? 1 : this.state.lightSignal === 'yellow' ? 0.25 : 0;
    const turnRate =
      this.state.lightSignal === 'red' ? 20 : this.state.lightSignal === 'yellow' ? 14 : 16;
    const blend = Math.min(1, 1 - Math.exp(-turnRate * Math.max(0, dt)));
    this.state.dollLookAngle += (targetLook - this.state.dollLookAngle) * blend;
    if (Math.abs(targetLook - this.state.dollLookAngle) < 0.005) {
      this.state.dollLookAngle = targetLook;
    }

    const byId = new Map(participants.map((p) => [p.id, p]));
    const inRedWatch =
      this.state.lightSignal === 'red' &&
      this.state.dollLookAngle > 0.72 &&
      nowMs >= this.redLightGraceEndsAt;

    const seedingThisTick = inRedWatch && !this.redLightPosSeeded;
    if (seedingThisTick) {
      this.redLightPosSeeded = true;
    }

    for (const c of this.state.contestants) {
      if (!c.alive || c.qualifiedThisRound) continue;
      const p = byId.get(c.id);
      if (!p || !p.connected) continue;

      if (p.z <= RED_GREEN_FINISH_Z) {
        c.qualifiedThisRound = true;
        c.totalScore += 50;
        c.finishOrder = this.state.contestants.filter((m) => m.qualifiedThisRound).length;
        this.emitSound('goal');
        this.setBanner(`${formatContestantNumber(c.number)} عبر خط النهاية وتأهل!`, nowMs);
        continue;
      }

      if (inRedWatch) {
        if (seedingThisTick) {
          this.lastPosByPlayer.set(c.id, { x: p.x, z: p.z, t: nowMs });
          continue;
        }
        const speed = Math.hypot(p.vx, p.vz);
        const prev = this.lastPosByPlayer.get(c.id);
        const deltaPos = prev ? Math.hypot(p.x - prev.x, p.z - prev.z) : 0;
        if (speed > RED_LIGHT_MOVE_SPEED_THRESHOLD || deltaPos > RED_LIGHT_POS_DELTA_THRESHOLD) {
          this.eliminate(c, 'تحرّك أثناء الضوء الأحمر', nowMs, { x: p.x, y: p.y, z: p.z });
          continue;
        }
        this.lastPosByPlayer.set(c.id, { x: p.x, z: p.z, t: nowMs });
      }
    }
  }

  private stepCandy(): void {
    const alive = this.state.contestants.filter((c) => c.alive);
    const done = alive.filter((c) => c.candyCompleted).length;
    this.state.statusTextAr = `تحدي الحلوى الصارم: ${done}/${alive.length} أتمّوا الشكل بدون أخطاء`;
  }

  private stepTugWar(dt: number, nowMs: number): void {
    this.state.tugSweetSpotPhase = (Math.sin(nowMs * 0.0056) + 1) * 0.5;
    this.state.tugTeamAPower = Math.max(0, this.state.tugTeamAPower - dt * 28);
    this.state.tugTeamBPower = Math.max(0, this.state.tugTeamBPower - dt * 28);
    if (this.practiceMode) {
      this.state.ropePosition = clamp(this.state.ropePosition + dt * 5.2, -100, 100);
    }
    this.state.statusTextAr =
      this.state.ropePosition < -10
        ? 'الفريق الأخضر متقدم في شد الحبل!'
        : this.state.ropePosition > 10
        ? 'الفريق الوردي متقدم في شد الحبل!'
        : 'مواجهة متعادلة! اضغط «شد!» في المنطقة الذهبية!';
  }

  private stepMarbles(nowMs: number): void {
    for (const pair of this.state.marblePairs) {
      if (pair.phase !== 'reveal') continue;
      if (pair.revealEndsAt && nowMs >= pair.revealEndsAt) {
        const a = this.state.contestants.find((c) => c.id === pair.playerAId);
        const b = this.state.contestants.find((c) => c.id === pair.playerBId);
        if (!a || !b) continue;

        if (a.marbleCount <= 0 || b.marbleCount <= 0 || a.marbleCount >= 20 || b.marbleCount >= 20) {
          pair.winnerId = a.marbleCount > b.marbleCount ? a.id : b.id;
          pair.phase = 'done';
          const loser = pair.winnerId === a.id ? b : a;
          const winner = pair.winnerId === a.id ? a : b;
          winner.qualifiedThisRound = true;
          winner.totalScore += 60;
          this.eliminate(loser, 'خسر جميع كراته الزجاجية', nowMs);
          pair.lastResultAr = `انتهت المواجهة! فاز ${formatContestantNumber(winner.number)} بكل الكرات!`;
        } else {
          // Swap hider & guesser roles cleanly for next turn!
          const nextHider = pair.guesserId;
          const nextGuesser = pair.hiderId;
          pair.hiderId = nextHider;
          pair.guesserId = nextGuesser;
          pair.turnOwnerId = nextHider;
          pair.hiddenCount = 0;
          pair.guessedChoice = null;
          pair.revealEndsAt = null;
          pair.lastCorrect = null;
          pair.roundNum += 1;
          pair.phase = 'hide';
          const hiderObj = this.state.contestants.find((c) => c.id === nextHider);
          pair.lastResultAr = `دور ${hiderObj ? formatContestantNumber(hiderObj.number) : ''} لإخفاء الكرات!`;
        }
      }
    }
  }

  private stepGlassBridge(): void {
    const alive = this.state.contestants.filter((c) => c.alive);
    const crossed = alive.filter((c) => c.bridgeFinished).length;
    this.state.statusTextAr = `الجسر الزجاجي: ${crossed}/${alive.length} وصلوا للمنصة الآمنة`;
  }

  private stepFinalArena(participants: SquidParticipant[], dt: number, nowMs: number): void {
    const elapsedRatio = clamp((nowMs - this.phaseStartedAt) / Math.max(1, this.state.durationMs), 0, 1);
    this.state.finalZoneRadius =
      FINAL_ZONE_START_R - (FINAL_ZONE_START_R - FINAL_ZONE_MIN_R) * elapsedRatio;

    const byId = new Map(participants.map((p) => [p.id, p]));
    for (const c of this.state.contestants) {
      if (!c.alive) continue;
      const p = byId.get(c.id);
      if (!p || !p.connected) continue;
      const dist = Math.hypot(p.x - this.state.finalZoneCenter.x, p.z - this.state.finalZoneCenter.z);
      if (dist > this.state.finalZoneRadius + 0.6) {
        const last = this.lastOutTickAt.get(c.id) ?? 0;
        if (nowMs - last >= 550) {
          this.lastOutTickAt.set(c.id, nowMs);
          c.finalHp = Math.max(0, c.finalHp - 12);
          if (c.finalHp <= 0) {
            this.eliminate(c, 'خرج طويلاً خارج الدائرة الهندسية', nowMs);
          }
        }
      } else {
        c.finalScore = Math.round(c.finalScore + dt * 4);
      }
    }
    this.state.statusTextAr = `الدائرة الهندسية تتقلص (${Math.round(this.state.finalZoneRadius)}م)!`;
  }

  private stepCannonArena(participants: SquidParticipant[], nowMs: number): void {
    const elapsedSec = (nowMs - this.phaseStartedAt) / 1000;
    this.state.cannonWave = Math.min(5, 1 + Math.floor(elapsedSec / 18));

    // Move emerald Safe Zone every 14 seconds
    if (!this.state.cannonSafeZone || nowMs - this.lastSafeZoneMoveAt >= 14000) {
      this.lastSafeZoneMoveAt = nowMs;
      this.state.cannonSafeZone = {
        x: (Math.random() - 0.5) * 62,
        z: (Math.random() - 0.5) * 62,
        radius: 10.5,
        activeUntil: nowMs + 14000,
      };
    }

    // Launch parabolic cannon shells from the 8 3D fortress cannons
    const interval = Math.max(700, CANNON_SHELL_INTERVAL_MS - (this.state.cannonWave - 1) * 140);
    if (nowMs - this.lastShellLaunchAt >= interval) {
      this.lastShellLaunchAt = nowMs;
      const salvoCount = this.state.cannonWave >= 3 ? 2 : 1;
      const aliveParts = participants.filter((p) => {
        const c = this.state.contestants.find((m) => m.id === p.id);
        return c && c.alive && p.connected;
      });
      for (let s = 0; s < salvoCount; s++) {
        this.shellSeq++;
        const turret = CANNON_TURRET_POSITIONS[(this.shellSeq + s * 3) % CANNON_TURRET_POSITIONS.length];
        let tx = (Math.random() - 0.5) * CANNON_ARENA_HALF * 1.65;
        let tz = (Math.random() - 0.5) * CANNON_ARENA_HALF * 1.65;
        // Aim near real players or red destructible crates 55% of the time for intense excitement
        if (Math.random() < 0.55 && aliveParts.length > 0) {
          const targetP = aliveParts[Math.floor(Math.random() * aliveParts.length)];
          tx = clamp(targetP.x + (Math.random() - 0.5) * 8, -CANNON_ARENA_HALF, CANNON_ARENA_HALF);
          tz = clamp(targetP.z + (Math.random() - 0.5) * 8, -CANNON_ARENA_HALF, CANNON_ARENA_HALF);
        }
        const shell: CannonShellState = {
          id: this.shellSeq,
          fromX: turret.x,
          fromY: turret.y + 3.2,
          fromZ: turret.z,
          targetX: Number(tx.toFixed(1)),
          targetZ: Number(tz.toFixed(1)),
          radius: 7.2,
          launchAt: nowMs,
          impactAt: nowMs + CANNON_SHELL_FLIGHT_MS,
          exploded: false,
        };
        this.state.cannonShells.push(shell);
      }
      this.emitSound('cannon_fire');
    }

    // Resolve impacts & clean up expired explosions
    const byId = new Map(participants.map((p) => [p.id, p]));
    const sz = this.state.cannonSafeZone;
    for (const shell of this.state.cannonShells) {
      if (!shell.exploded && nowMs >= shell.impactAt) {
        shell.exploded = true;
        this.emitSound('cannon_boom');

        // Check red destructible target crates hit by cannon explosion!
        for (const t of this.state.cannonTargets) {
          if (t.alive && t.kind === 'cannon_destruct') {
            if (Math.hypot(t.x - shell.targetX, t.z - shell.targetZ) <= shell.radius + 2.5) {
              t.alive = false;
              // Award bonus to nearest alive player who lured the shot!
              let best: SquidContestant | null = null;
              let bestD = Infinity;
              for (const c of this.state.contestants) {
                if (!c.alive) continue;
                const p = byId.get(c.id);
                if (!p) continue;
                const d = Math.hypot(p.x - t.x, p.z - t.z);
                if (d < bestD && d <= 24) {
                  bestD = d;
                  best = c;
                }
              }
              if (best) {
                best.cannonDestroyed++;
                best.cannonScore += t.points;
                best.totalScore += t.points;
                this.setBanner(
                  `${formatContestantNumber(best.number)} دمّر هدفاً بالمدفع (+${t.points})!`,
                  nowMs
                );
              }
              // Respawn a fresh red target
              t.x = (Math.random() - 0.5) * 76;
              t.z = (Math.random() - 0.5) * 76;
              t.alive = true;
            }
          }
        }

        // Damage players caught in blast zone (unless standing inside Safe Beacon!)
        for (const c of this.state.contestants) {
          if (!c.alive) continue;
          const p = byId.get(c.id);
          if (!p || !p.connected) continue;
          const inSafe = sz && Math.hypot(p.x - sz.x, p.z - sz.z) <= sz.radius;
          if (inSafe) continue;
          const dist = Math.hypot(p.x - shell.targetX, p.z - shell.targetZ);
          if (dist <= shell.radius) {
            c.cannonHp = Math.max(0, c.cannonHp - 28);
            if (c.cannonHp <= 0) {
              this.eliminate(c, 'أصابته قذيفة مدفع مباشرة!', nowMs, { x: p.x, y: p.y, z: p.z });
            }
          }
        }
      }
    }
    this.state.cannonShells = this.state.cannonShells.filter((s) => nowMs - s.impactAt < 900);

    // Reward standing inside Safe Beacon + auto-collect nearby golden crates
    for (const c of this.state.contestants) {
      if (!c.alive) continue;
      const p = byId.get(c.id);
      if (!p || !p.connected) continue;

      if (sz && Math.hypot(p.x - sz.x, p.z - sz.z) <= sz.radius) {
        const last = this.lastSafeTickAt.get(c.id) ?? 0;
        if (nowMs - last >= 1000) {
          this.lastSafeTickAt.set(c.id, nowMs);
          c.cannonScore += 6;
          c.cannonHp = Math.min(100, c.cannonHp + 2);
        }
      }

      for (const t of this.state.cannonTargets) {
        if (t.alive && t.kind === 'collect' && Math.hypot(p.x - t.x, p.z - t.z) <= 4.2) {
          c.cannonCollected++;
          c.cannonScore += t.points;
          c.totalScore += t.points;
          this.emitSound('goal');
          t.x = (Math.random() - 0.5) * 86;
          t.z = (Math.random() - 0.5) * 86;
        }
      }
    }

    this.state.statusTextAr = `الموجة ${this.state.cannonWave} — تفادَ القذائف، اجمع الصناديق الذهبية، ودمّر الحمراء بالمدافع!`;
  }

  private shouldEndRoundNow(nowMs: number): boolean {
    if (this.state.roundId === 'marbles' && this.state.marbleWaitingForPlayers) {
      return false; // Wait for real players; NEVER auto-advance silently!
    }
    if (this.state.timeRemainingMs <= 0) return true;
    const alive = this.state.contestants.filter((c) => c.alive);
    if (alive.length === 0) return true;

    if (this.state.roundId === 'red_green') return alive.every((c) => c.qualifiedThisRound);
    if (this.state.roundId === 'candy') return alive.every((c) => c.candyCompleted);
    if (this.state.roundId === 'tug_war') return Math.abs(this.state.ropePosition) >= 100;
    if (this.state.roundId === 'marbles') {
      if (this.state.marblePairs.length === 0) return false;
      return this.state.marblePairs.every((p) => p.phase === 'done');
    }
    if (this.state.roundId === 'glass_bridge') return alive.every((c) => c.bridgeFinished);
    if (this.state.roundId === 'final_arena' || this.state.roundId === 'cannon_arena') {
      return !this.practiceMode && alive.length <= 1;
    }
    if (this.state.roundId === 'coop_relay') {
      return this.state.coopTeamAProgress >= 100 || this.state.coopTeamBProgress >= 100;
    }
    return false;
  }

  private finishCurrentRound(nowMs: number): boolean {
    const meta = getSquidRoundMeta(this.state.roundIndex);
    const survivedBefore = this.state.contestants.filter((c) => c.alive).map((c) => c.id);

    if (meta.id === 'red_green') {
      for (const c of this.state.contestants) {
        if (c.alive && !c.qualifiedThisRound) this.eliminate(c, 'لم يعبر خط النهاية في الوقت المحدد', nowMs);
      }
    } else if (meta.id === 'candy') {
      for (const c of this.state.contestants) {
        if (c.alive && (!c.candyCompleted || c.candyMistakes > 0)) {
          this.eliminate(c, 'لم يُكمل الحلوى بدقة قبل انتهاء الوقت', nowMs);
        }
      }
    } else if (meta.id === 'tug_war') {
      const hasTwoTeams =
        this.state.contestants.some((c) => c.alive && c.teamId === 'teamA') &&
        this.state.contestants.some((c) => c.alive && c.teamId === 'teamB');
      if (hasTwoTeams) {
        const losingTeam: TeamId = this.state.ropePosition <= 0 ? 'teamB' : 'teamA';
        for (const c of this.state.contestants) {
          if (c.alive && c.teamId === losingTeam) this.eliminate(c, 'خسارة الجولة في شد الحبل', nowMs);
          else if (c.alive) {
            c.qualifiedThisRound = true;
            c.totalScore += 45;
          }
        }
      } else {
        for (const c of this.state.contestants) {
          if (c.alive && this.state.ropePosition < 100) {
            c.qualifiedThisRound = true;
            c.totalScore += 45;
          } else if (c.alive) this.eliminate(c, 'فشل في سحب الحبل', nowMs);
        }
      }
    } else if (meta.id === 'marbles') {
      for (const pair of this.state.marblePairs) {
        if (pair.phase === 'done') continue;
        const a = this.state.contestants.find((c) => c.id === pair.playerAId);
        const b = this.state.contestants.find((c) => c.id === pair.playerBId);
        if (!a || !b) continue;
        if (a.marbleCount >= b.marbleCount) {
          a.qualifiedThisRound = true;
          a.totalScore += 40 + a.marbleCount;
          this.eliminate(b, 'أقل عدداً في الكرات الزجاجية', nowMs);
        } else {
          b.qualifiedThisRound = true;
          b.totalScore += 40 + b.marbleCount;
          this.eliminate(a, 'أقل عدداً في الكرات الزجاجية', nowMs);
        }
      }
    } else if (meta.id === 'glass_bridge') {
      for (const c of this.state.contestants) {
        if (c.alive && !c.bridgeFinished) this.eliminate(c, 'لم يعبر الجسر الزجاجي في الوقت المحدد', nowMs);
      }
    } else if (meta.id === 'coop_relay') {
      const winnerTeam: TeamId = this.state.coopTeamAProgress >= this.state.coopTeamBProgress ? 'teamA' : 'teamB';
      const hasTwo =
        this.state.contestants.some((c) => c.alive && c.teamId === 'teamA') &&
        this.state.contestants.some((c) => c.alive && c.teamId === 'teamB');
      for (const c of this.state.contestants) {
        if (!c.alive) continue;
        if (!hasTwo || c.teamId === winnerTeam) {
          c.qualifiedThisRound = true;
          c.totalScore += 55;
        } else {
          this.eliminate(c, 'تأخر فريقه في شحن البلورة', nowMs);
        }
      }
    }

    const survivedAfter = this.state.contestants.filter((c) => c.alive).map((c) => c.id);
    const eliminatedThisRound = survivedBefore.filter((id) => !survivedAfter.includes(id));

    this.state.roundResults.push({
      roundIndex: this.state.roundIndex,
      roundId: meta.id,
      roundNameAr: meta.nameAr,
      survivedIds: survivedAfter,
      eliminatedIds: eliminatedThisRound,
      noteAr:
        survivedAfter.length > 0
          ? `تأهل ${survivedAfter.length}، وأُقصي ${eliminatedThisRound.length}`
          : 'لم ينجُ أي متسابق في هذه الجولة',
    });

    this.recount();
    this.nextRoundIndexAfterResults = this.state.roundIndex + 1;

    if (
      this.singleRound ||
      this.nextRoundIndexAfterResults >= SQUID_ROUNDS.length ||
      survivedAfter.length === 0 ||
      (!this.practiceMode && survivedAfter.length === 1)
    ) {
      this.declareChampion(nowMs);
      return true;
    } else {
      this.state.phase = 'round_results';
      this.phaseStartedAt = nowMs;
      this.state.phaseEndsAt = nowMs + ROUND_RESULTS_DURATION_MS;
      this.state.statusTextAr = `انتهت ${meta.nameAr} — المتبقون: ${survivedAfter.length}`;
      this.setBanner(`انتهت الجولة ${this.state.roundIndex + 1}!`, nowMs);
      return false;
    }
  }

  private declareChampion(nowMs: number): void {
    this.state.phase = 'champion';
    this.state.phaseEndsAt = null;
    const alive = this.state.contestants.filter((c) => c.alive);
    const pool = alive.length > 0 ? alive : this.state.contestants;
    const sorted = [...pool].sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      const sa = a.totalScore + a.finalScore + a.cannonScore + a.memoryScore + a.buttonScore + a.aimScore;
      const sb = b.totalScore + b.finalScore + b.cannonScore + b.memoryScore + b.buttonScore + b.aimScore;
      return sb - sa;
    });
    const winner = sorted[0] ?? null;
    const meta = getSquidRoundMeta(this.state.roundIndex);
    if (winner) {
      this.state.winnerPlayerId = winner.id;
      this.state.winnerNumber = winner.number;
      this.state.winnerName = winner.name;
      this.state.statusTextAr = this.singleRound
        ? `فائز ${meta.nameAr}: ${formatContestantNumber(winner.number)} ${winner.name}!`
        : `بطل تحدي البقاء: ${formatContestantNumber(winner.number)} ${winner.name}!`;
      this.setBanner(
        this.singleRound
          ? `الفائز: ${formatContestantNumber(winner.number)} ${winner.name}`
          : `البطل: ${formatContestantNumber(winner.number)} ${winner.name}`,
        nowMs
      );
    } else {
      this.state.statusTextAr = this.singleRound
        ? `انتهت جولة ${meta.nameAr} دون فائز!`
        : 'انتهت البطولة دون فائز!';
    }
    this.emitSound('champion');
  }

  public handleAction(
    actorId: string,
    payload: SquidActionPayload,
    participants: SquidParticipant[],
    isHost: boolean,
    nowMs = Date.now()
  ): boolean {
    if (!this.state.active) return false;

    if (payload.action === 'host_skip_intro' && isHost) {
      if (this.state.phase === 'intro') {
        this.startRoundRules(this.state.roundIndex, nowMs);
        return true;
      }
      if (this.state.phase === 'rules') {
        this.startRoundPlaying(nowMs);
        return true;
      }
      return false;
    }

    if (payload.action === 'host_next_phase' && isHost) {
      if (this.state.phase === 'round_results') {
        this.state.phaseEndsAt = nowMs;
        return true;
      }
      return false;
    }

    if (this.state.phase !== 'playing') return false;
    const c = this.state.contestants.find((m) => m.id === actorId);
    if (!c || !c.alive) return false;

    switch (payload.action) {
      case 'red_green_cross': {
        if (this.state.roundId !== 'red_green' || c.qualifiedThisRound) return false;
        const p = participants.find((m) => m.id === actorId);
        if (!p || p.z > RED_GREEN_FINISH_Z + 2.5) return false;
        c.qualifiedThisRound = true;
        c.totalScore += 50;
        c.finishOrder = this.state.contestants.filter((m) => m.qualifiedThisRound).length;
        this.emitSound('goal');
        this.setBanner(`${formatContestantNumber(c.number)} عبر خط النهاية!`, nowMs);
        return true;
      }

      case 'candy_select': {
        if (this.state.roundId !== 'candy' || c.candyCompleted || c.candyMistakes > 0) return false;
        const valid: CandyShape[] = ['circle', 'triangle', 'star', 'umbrella'];
        if (!valid.includes(payload.shape)) return false;
        c.candyShape = payload.shape;
        c.candyMaxMistakes = 1; // STRICT single-strike rule
        return true;
      }

      case 'candy_progress': {
        if (this.state.roundId !== 'candy' || c.candyCompleted) return false;
        if (!c.candyShape) return false;
        // STRICT: ANY mistake or fatal crack eliminates IMMEDIATELY & syncs to all players!
        if (payload.mistake || payload.fatal) {
          c.candyMistakes = c.candyMaxMistakes;
          this.emitSound('candy_crack');
          this.eliminate(c, 'خطأ خارج حدود الشكل — انكسرت الحلوى!', nowMs);
          return true;
        }
        // Prevent winning if any mistake was already recorded
        if (c.candyMistakes > 0) return false;
        const safeProg = clamp(Number(payload.progress) || 0, 0, 100);
        c.candyProgress = Math.max(c.candyProgress, safeProg);
        if (c.candyProgress >= 100) {
          c.candyCompleted = true;
          c.qualifiedThisRound = true;
          c.totalScore += 30 + CANDY_SHAPE_META[c.candyShape].bonus;
          this.emitSound('candy_ok');
          this.setBanner(`${formatContestantNumber(c.number)} استخرج الحلوى بدقة 100%!`, nowMs);
        }
        return true;
      }

      case 'tug_pull': {
        if (this.state.roundId !== 'tug_war') return false;
        const last = this.lastTugPullAt.get(actorId) ?? 0;
        if (nowMs - last < 220) return false;
        this.lastTugPullAt.set(actorId, nowMs);
        const q = clamp(Number(payload.timingQuality) || 0.1, 0, 1.0);
        const force = q >= 0.8 ? 10.5 + q * 6.5 : q >= 0.5 ? 4.2 + q * 3.8 : 1.4 + q * 2.2;
        if (c.teamId === 'teamA' || !c.teamId) {
          this.state.ropePosition = clamp(this.state.ropePosition - force, -100, 100);
          this.state.tugTeamAPower = Math.min(100, this.state.tugTeamAPower + force * 4.5);
          this.state.tugLastPullTeam = 'teamA';
        } else {
          this.state.ropePosition = clamp(this.state.ropePosition + force, -100, 100);
          this.state.tugTeamBPower = Math.min(100, this.state.tugTeamBPower + force * 4.5);
          this.state.tugLastPullTeam = 'teamB';
        }
        this.emitSound('tug');
        return true;
      }

      case 'marble_hide': {
        if (this.state.roundId !== 'marbles') return false;
        const pair = this.state.marblePairs.find(
          (m) => m.pairId === c.marblePairId && m.phase === 'hide' && m.hiderId === actorId
        );
        if (!pair) return false;
        const maxHide = Math.max(1, Math.min(5, c.marbleCount));
        pair.hiddenCount = clamp(Math.round(Number(payload.count) || 1), 1, maxHide);
        pair.phase = 'guess';
        const guesser = this.state.contestants.find((m) => m.id === pair.guesserId);
        pair.lastResultAr = `أخفى ${formatContestantNumber(c.number)} كرات في قبضته — دور ${guesser ? formatContestantNumber(guesser.number) : ''} للتخمين!`;
        this.emitSound('tug');
        return true;
      }

      case 'marble_guess':
      case 'marble_bet': {
        if (this.state.roundId !== 'marbles') return false;
        const pair = this.state.marblePairs.find(
          (m) => m.pairId === c.marblePairId && m.phase === 'guess' && m.guesserId === actorId
        );
        if (!pair) return false;
        const hider = this.state.contestants.find((m) => m.id === pair.hiderId);
        if (!hider) return false;
        const maxWager = Math.max(1, Math.min(5, c.marbleCount, hider.marbleCount));
        const wager = clamp(Math.round(Number(payload.wager) || 1), 1, maxWager);
        const choice: 'odd' | 'even' = payload.choice === 'odd' ? 'odd' : 'even';
        const actualParity: 'odd' | 'even' = pair.hiddenCount % 2 === 1 ? 'odd' : 'even';
        const correct = choice === actualParity;

        pair.wager = wager;
        pair.guessedChoice = choice;
        pair.lastCorrect = correct;
        pair.phase = 'reveal';
        pair.revealEndsAt = nowMs + MARBLE_REVEAL_MS;

        if (correct) {
          c.marbleCount += wager;
          hider.marbleCount = Math.max(0, hider.marbleCount - wager);
          c.totalScore += 15;
          pair.lastResultAr = `كشف اليد: ${pair.hiddenCount} كرات (${actualParity === 'odd' ? 'فردي' : 'زوجي'})! تخمين صحيح: +${wager} للمتسابق ${formatContestantNumber(c.number)}`;
          this.emitSound('marble_win');
        } else {
          hider.marbleCount += wager;
          c.marbleCount = Math.max(0, c.marbleCount - wager);
          hider.totalScore += 15;
          pair.lastResultAr = `كشف اليد: ${pair.hiddenCount} كرات (${actualParity === 'odd' ? 'فردي' : 'زوجي'})! تخمين خاطئ: +${wager} للمتسابق ${formatContestantNumber(hider.number)}`;
          this.emitSound('marble_lose');
        }
        return true;
      }

      case 'glass_step': {
        if (this.state.roundId !== 'glass_bridge' || c.bridgeFinished) return false;
        const row = this.state.bridgeRows[payload.rowIndex];
        if (!row) return false;
        const isSafe = payload.side === row.safeSide;
        if (isSafe) {
          c.bridgeStep = Math.max(c.bridgeStep, payload.rowIndex + 1);
          c.totalScore += 8;
          this.emitSound('glass_ok');
          if (c.bridgeStep >= this.state.bridgeTotalRows) {
            c.bridgeFinished = true;
            c.qualifiedThisRound = true;
            c.totalScore += 40;
            this.setBanner(`${formatContestantNumber(c.number)} عبر الجسر الزجاجي!`, nowMs);
          }
        } else {
          if (payload.side === 'left') row.brokenLeft = true;
          else row.brokenRight = true;
          this.emitSound('glass_break');
          this.eliminate(c, 'تحطم اللوح الزجاجي تحت قدميه', nowMs);
        }
        return true;
      }

      case 'glass_finish': {
        if (this.state.roundId !== 'glass_bridge' || c.bridgeFinished) return false;
        c.bridgeFinished = true;
        c.qualifiedThisRound = true;
        c.totalScore += 40;
        this.emitSound('goal');
        return true;
      }

      case 'final_strike': {
        if (this.state.roundId !== 'final_arena') return false;
        const last = this.lastStrikeAt.get(actorId) ?? 0;
        if (nowMs - last < 480) return false;
        const target = this.state.contestants.find(
          (m) => m.id === payload.targetPlayerId && m.alive && m.id !== actorId
        );
        if (!target) return false;
        const pa = participants.find((m) => m.id === actorId);
        const pb = participants.find((m) => m.id === target.id);
        if (pa && pb && Math.hypot(pa.x - pb.x, pa.z - pb.z) > 4.6) return false;
        this.lastStrikeAt.set(actorId, nowMs);
        target.finalHp = Math.max(0, target.finalHp - 22);
        c.finalScore += 18;
        this.emitSound('tug');
        if (target.finalHp <= 0) {
          this.eliminate(target, 'أُقصي في الساحة النهائية', nowMs);
        }
        return true;
      }

      case 'final_out': {
        if (this.state.roundId !== 'final_arena') return false;
        this.eliminate(c, 'سقط خارج الحلبة النهائية', nowMs);
        return true;
      }

      case 'cannon_collect': {
        if (this.state.roundId !== 'cannon_arena') return false;
        const tgt = this.state.cannonTargets.find((t) => t.id === payload.targetId && t.alive && t.kind === 'collect');
        if (!tgt) return false;
        c.cannonCollected++;
        c.cannonScore += tgt.points;
        c.totalScore += tgt.points;
        tgt.x = (Math.random() - 0.5) * 86;
        tgt.z = (Math.random() - 0.5) * 86;
        this.emitSound('goal');
        return true;
      }

      case 'memory_input': {
        if (this.state.roundId !== 'memory_colors') return false;
        const expected = this.state.memorySequence[c.memoryInputIndex];
        if (payload.colorIdx === expected) {
          c.memoryInputIndex++;
          c.memoryScore += 12;
          this.emitSound('glass_ok');
          if (c.memoryInputIndex >= this.state.memorySequence.length) {
            c.memoryLevel++;
            c.memoryInputIndex = 0;
            c.memoryScore += 35;
            c.totalScore += 35;
            if (this.state.memorySequence.length < 10) {
              this.state.memorySequence.push(Math.floor(Math.random() * 4));
              this.state.memoryFlashVersion++;
            }
            this.setBanner(`${formatContestantNumber(c.number)} تجاوز مستوى الذاكرة ${c.memoryLevel - 1}!`, nowMs);
          }
        } else {
          c.memoryInputIndex = 0;
          c.memoryScore = Math.max(0, c.memoryScore - 10);
          this.emitSound('candy_crack');
        }
        return true;
      }

      case 'button_press': {
        if (this.state.roundId !== 'button_order') return false;
        const expected = c.buttonProgress + 1;
        if (payload.value === expected) {
          c.buttonProgress++;
          c.buttonScore += 10;
          this.emitSound('glass_ok');
          if (c.buttonProgress >= 9) {
            c.buttonLevel++;
            c.buttonProgress = 0;
            c.buttonScore += 45;
            c.totalScore += 45;
            this.state.buttonTargetOrder = shuffleNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9]);
            this.setBanner(`${formatContestantNumber(c.number)} أنهى اللوحة ${c.buttonLevel - 1}!`, nowMs);
          }
        } else {
          c.buttonScore = Math.max(0, c.buttonScore - 5);
          this.emitSound('candy_crack');
        }
        return true;
      }

      case 'aim_hit': {
        if (this.state.roundId !== 'target_aim') return false;
        const tgt = this.state.aimTargets.find((t) => t.id === payload.targetId);
        if (!tgt) return false;
        c.aimCombo = Math.min(10, c.aimCombo + 1);
        const pts = Math.round(tgt.points * (1 + c.aimCombo * 0.1));
        c.aimScore += pts;
        c.totalScore += pts;
        // Respawn instantly at a new spot
        tgt.x = 12 + Math.random() * 76;
        tgt.y = 18 + Math.random() * 64;
        this.emitSound('glass_ok');
        return true;
      }

      case 'coop_charge': {
        if (this.state.roundId !== 'coop_relay') return false;
        const isTeamB = c.teamId === 'teamB';
        const expectedNode = isTeamB ? this.state.coopActiveNodeB : this.state.coopActiveNodeA;
        if (payload.nodeIndex !== expectedNode) return false;
        c.coopContributions++;
        c.totalScore += 12;
        if (isTeamB) {
          this.state.coopTeamBProgress = Math.min(100, this.state.coopTeamBProgress + 8);
          this.state.coopActiveNodeB = (expectedNode + 1) % 4;
        } else {
          this.state.coopTeamAProgress = Math.min(100, this.state.coopTeamAProgress + 8);
          this.state.coopActiveNodeA = (expectedNode + 1) % 4;
        }
        this.emitSound('tug');
        return true;
      }
    }
    return false;
  }
}
