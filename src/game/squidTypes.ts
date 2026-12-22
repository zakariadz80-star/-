import type { CharacterAppearance, TeamId } from './types.ts';

export type SquidRoundId =
  | 'red_green'
  | 'candy'
  | 'tug_war'
  | 'marbles'
  | 'glass_bridge'
  | 'final_arena'
  | 'cannon_arena'
  | 'memory_colors'
  | 'button_order'
  | 'target_aim'
  | 'coop_relay';

export type SquidStageId =
  | 'squid_dorm'
  | 'squid_red_green'
  | 'squid_candy'
  | 'squid_tug_war'
  | 'squid_marbles'
  | 'squid_glass_bridge'
  | 'squid_final'
  | 'cannon_arena'
  | 'squid_memory'
  | 'squid_buttons'
  | 'squid_aim'
  | 'squid_coop';

export type SquidPhase =
  | 'dormitory'
  | 'intro'
  | 'rules'
  | 'playing'
  | 'round_results'
  | 'champion';

export type CandyShape = 'circle' | 'triangle' | 'star' | 'umbrella';

export interface CannonShellState {
  id: number;
  fromX: number;
  fromY: number;
  fromZ: number;
  targetX: number;
  targetZ: number;
  radius: number;
  launchAt: number;
  impactAt: number;
  exploded: boolean;
}

export interface CannonTargetState {
  id: string;
  x: number;
  z: number;
  kind: 'collect' | 'cannon_destruct';
  alive: boolean;
  points: number;
}

export interface CannonSafeZoneState {
  x: number;
  z: number;
  radius: number;
  activeUntil: number;
}

export interface AimTargetState {
  id: string;
  x: number; // 10..90 %
  y: number; // 15..85 %
  size: 'sm' | 'md' | 'lg';
  points: number;
  hit: boolean;
}

export interface SquidContestant {
  id: string;
  name: string;
  number: number; // 1..999 formatted #001
  appearance: CharacterAppearance;
  alive: boolean;
  eliminatedRound: number | null;
  eliminatedReasonAr: string | null;
  connected: boolean;
  teamId: TeamId | null;
  qualifiedThisRound: boolean;
  // Round 2: Candy (strict 1-mistake fatal carving)
  candyShape: CandyShape | null;
  candyProgress: number; // 0..100
  candyMistakes: number;
  candyMaxMistakes: number;
  candyCompleted: boolean;
  // Round 4: Marbles (turn-based hide -> guess -> reveal)
  marblePairId: string | null;
  marbleCount: number;
  marbleChoice: 'odd' | 'even' | null;
  marbleWager: number;
  marbleAimScore: number;
  marbleLocked: boolean;
  marbleBye: boolean;
  // Round 5: Glass Bridge
  bridgeStep: number; // 0..bridgeSteps
  bridgeFinished: boolean;
  // Round 6: Final
  finalHp: number; // 0..100
  finalScore: number;
  // Cannon Arena
  cannonHp: number;
  cannonScore: number;
  cannonCollected: number;
  cannonDestroyed: number;
  // Memory Challenge
  memoryInputIndex: number;
  memoryScore: number;
  memoryLevel: number;
  memoryFailed: boolean;
  // Button Order Challenge
  buttonProgress: number;
  buttonLevel: number;
  buttonScore: number;
  // Target Aim Challenge
  aimScore: number;
  aimCombo: number;
  // Coop Relay Challenge
  coopContributions: number;
  // General tournament stats
  totalScore: number;
  finishOrder: number | null;
}

export interface SquidBridgeRow {
  rowIndex: number;
  safeSide: 'left' | 'right';
  brokenLeft: boolean;
  brokenRight: boolean;
}

export interface SquidMarblePair {
  pairId: string;
  playerAId: string;
  playerBId: string;
  roundNum: number;
  turnOwnerId: string; // legacy alias = hiderId
  hiderId: string;
  guesserId: string;
  hiddenCount: number; // 1..5 secretly chosen by hider
  guessedChoice: 'odd' | 'even' | null;
  wager: number;
  phase: 'hide' | 'guess' | 'reveal' | 'done';
  revealEndsAt: number | null;
  lastCorrect: boolean | null;
  lastResultAr: string;
  winnerId: string | null;
}

export interface SquidRoundResultSummary {
  roundIndex: number;
  roundId: SquidRoundId;
  roundNameAr: string;
  survivedIds: string[];
  eliminatedIds: string[];
  noteAr: string;
}

export interface SquidTournamentState {
  active: boolean;
  tournamentId: string;
  singleRound?: boolean;
  phase: SquidPhase;
  phaseEndsAt: number | null;
  roundIndex: number;
  totalRounds: number;
  roundId: SquidRoundId;
  stageId: SquidStageId;
  timeRemainingMs: number;
  durationMs: number;
  contestants: SquidContestant[];
  totalStartedCount: number;
  aliveCount: number;
  eliminatedCount: number;
  prizeCoins: number;
  // Round 1: Red Light / Green Light
  lightSignal: 'green' | 'yellow' | 'red';
  lightChangesAt: number;
  redLightGraceEndsAt?: number;
  dollLookAngle: number; // 0 = facing wall (green), 1 = facing players (red)
  // Round 3: Tug of War
  ropePosition: number; // -100 (teamA wins) .. 0 .. +100 (teamB wins)
  tugTeamAPower: number;
  tugTeamBPower: number;
  tugSweetSpotPhase: number;
  tugLastPullTeam: TeamId | null;
  // Round 4: Marbles
  marblePairs: SquidMarblePair[];
  marbleWaitingForPlayers?: boolean;
  // Round 5: Glass Bridge
  bridgeRows: SquidBridgeRow[];
  bridgeTotalRows: number;
  // Round 6: Final
  finalZoneRadius: number;
  finalZoneCenter: { x: number; z: number };
  // Cannon Arena
  cannonShells: CannonShellState[];
  cannonTargets: CannonTargetState[];
  cannonSafeZone: CannonSafeZoneState | null;
  cannonWave: number;
  // Memory Challenge
  memorySequence: number[]; // 0=red, 1=green, 2=blue, 3=yellow
  memoryFlashVersion: number;
  // Button Order Challenge
  buttonTargetOrder: number[];
  // Target Aim Challenge
  aimTargets: AimTargetState[];
  // Coop Relay Challenge
  coopTeamAProgress: number; // 0..100
  coopTeamBProgress: number; // 0..100
  coopActiveNodeA: number;
  coopActiveNodeB: number;
  // Results & End
  roundResults: SquidRoundResultSummary[];
  winnerPlayerId: string | null;
  winnerNumber: number | null;
  winnerName: string | null;
  awardedPrizeIds: string[];
  statusTextAr: string;
  eventBannerAr: string | null;
  eventBannerAt: number;
  lastEliminated?: {
    playerId: string;
    x: number;
    y: number;
    z: number;
    atMs: number;
    seq: number;
  } | null;
  soundEvent?: {
    id: number;
    kind:
      | 'green'
      | 'doll_turn'
      | 'red'
      | 'elim'
      | 'elim_shot'
      | 'elim_fall'
      | 'candy_ok'
      | 'candy_crack'
      | 'tug'
      | 'glass_ok'
      | 'glass_break'
      | 'marble_win'
      | 'marble_lose'
      | 'cannon_fire'
      | 'cannon_boom'
      | 'goal'
      | 'champion';
  } | null;
}

export type SquidActionPayload =
  | { action: 'red_green_cross' }
  | { action: 'candy_select'; shape: CandyShape }
  | { action: 'candy_progress'; progress: number; mistake?: boolean; fatal?: boolean }
  | { action: 'tug_pull'; timingQuality: number }
  | { action: 'marble_hide'; count: number }
  | { action: 'marble_guess'; choice: 'odd' | 'even'; wager: number }
  | { action: 'marble_bet'; choice: 'odd' | 'even'; wager: number; aimScore?: number }
  | { action: 'glass_step'; rowIndex: number; side: 'left' | 'right' }
  | { action: 'glass_finish' }
  | { action: 'final_strike'; targetPlayerId: string }
  | { action: 'final_out' }
  | { action: 'cannon_collect'; targetId: string }
  | { action: 'memory_input'; colorIdx: number }
  | { action: 'button_press'; value: number }
  | { action: 'aim_hit'; targetId: string }
  | { action: 'coop_charge'; nodeIndex: number }
  | { action: 'host_next_phase' }
  | { action: 'host_skip_intro' };

export interface SquidRoundMeta {
  index: number;
  id: SquidRoundId;
  stageId: SquidStageId;
  nameAr: string;
  nameEn: string;
  shortDescAr: string;
  shortDescEn: string;
  rulesAr: string[];
  rulesEn: string[];
  winConditionAr: string;
  winConditionEn: string;
  durationSec: number;
  accentColor: string;
  minPlayers: number;
  maxPlayers: number;
  lanMaxPlayers: number;
  isNew?: boolean;
}

export const SQUID_ROUNDS: SquidRoundMeta[] = [
  {
    index: 0,
    id: 'red_green',
    stageId: 'squid_red_green',
    nameAr: 'الضوء الأحمر والأخضر',
    nameEn: 'Red Light, Green Light',
    shortDescAr: 'ساحة مسطحة أمام الدمية العملاقة — اركض عند الأخضر وتجمّد فوراً عند الأحمر!',
    shortDescEn: 'Flat courtyard in front of the giant doll — run on green, freeze on red!',
    rulesAr: [
      'ساحة كبيرة ومسطحة تماماً بدون عقبات أو قفز — الجري فقط!',
      'عند الضوء الأخضر: اركض مباشرة نحو خط النهاية الأحمر.',
      'عند إشارة الالتفات السريعة: تجمّد مكانك فوراً قبل أن ترصدك الدمية.',
      'أي لاعب يتحرك أثناء الضوء الأحمر يتم إقصاؤه مباشرة أمام الجميع.',
    ],
    rulesEn: [
      'Wide flat courtyard with no barriers or jumping — pure running only!',
      'On Green Light: sprint straight toward the red finish line.',
      'When the doll turns rapidly: freeze completely before she scans.',
      'Any player caught moving during Red Light is eliminated immediately.',
    ],
    winConditionAr: 'عبور خط النهاية الأحمر قبل انتهاء الوقت دون أي حركة أثناء الضوء الأحمر',
    winConditionEn: 'Cross the red finish line before time expires without moving on Red Light',
    durationSec: 65,
    accentColor: '#10b981',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 1,
    id: 'candy',
    stageId: 'squid_candy',
    nameAr: 'تحدي الحلوى (صارم)',
    nameEn: 'Honeycomb (Strict)',
    shortDescAr: 'اقطع الشكل بدقة تامة — أي خطأ واحد خارج المسار يكسر الحلوى ويُقصيك فوراً!',
    shortDescEn: 'Trace with total precision — a single slip outside the line shatters the candy!',
    rulesAr: [
      'اختر أحد الأشكال الأربعة: دائرة، مثلث، نجمة، أو مظلة.',
      'اسحب إصبعك بدقة تامة فوق الخط المنقّط دون الخروج عنه.',
      'نظام صارم: خطأ واحد قاتل خارج حدود الشكل يكسر الحلوى ويُقصيك فوراً!',
      'أكمل التقطيع بنسبة 100% دون أي خطأ للتأهل.',
    ],
    rulesEn: [
      'Pick one of 4 shapes: Circle, Triangle, Star, or Umbrella.',
      'Trace precisely along the dashed groove without leaving the border.',
      'Strict mode: a SINGLE mistake outside the border cracks the candy & eliminates you!',
      'Complete 100% cleanly before time runs out to qualify.',
    ],
    winConditionAr: 'استخراج الشكل بنسبة 100% بدون أي خطأ قاتل قبل نفاد الوقت',
    winConditionEn: 'Extract 100% cleanly with zero fatal mistakes before timeout',
    durationSec: 55,
    accentColor: '#f59e0b',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 2,
    id: 'tug_war',
    stageId: 'squid_tug_war',
    nameAr: 'شد الحبل',
    nameEn: 'Tug of War',
    shortDescAr: 'تعاون مع فريقك واضغط في المنطقة الذهبية الضيقة لسحب الخصم نحو الهاوية!',
    shortDescEn: 'Coordinate with your team and hit the golden sweet spot to pull rivals off!',
    rulesAr: [
      'ينقسم المتسابقون تلقائياً إلى فريقين: الأخضر والوردي.',
      'اضغط زر «شد!» عند وصول المؤشر للمنطقة الذهبية للحصول على أقوى سحبة.',
      'التوقيت المتزامن بين أعضاء الفريق يدفع الحبل بقوة نحو جهتكم.',
      'الفريق الفائز يتأهل بالكامل والفريق الخاسر يُقصى.',
    ],
    rulesEn: [
      'Players are split automatically into Green and Pink teams.',
      'Tap Pull when the rhythm marker hits the narrow golden sweet spot.',
      'Synchronized team pulls surge the rope dramatically toward your side.',
      'The winning team qualifies and the losing team is eliminated.',
    ],
    winConditionAr: 'سحب الحبل إلى -100/+100 أو التقدم عند انتهاء الوقت',
    winConditionEn: 'Pull the rope to -100/+100 or hold the lead when time runs out',
    durationSec: 45,
    accentColor: '#ec4899',
    minPlayers: 2,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 3,
    id: 'marbles',
    stageId: 'squid_marbles',
    nameAr: 'الكرات الزجاجية',
    nameEn: 'Glass Marbles Duel',
    shortDescAr: 'كل لاعب يبدأ بـ 10 كرات! أخفِ الكرات بيدك وراهن وخمّن: فردي أم زوجي؟',
    shortDescEn: '10 marbles each! Hide marbles in your hand, wager, and guess Odd or Even!',
    rulesAr: [
      'يتنافس لاعبان وجهاً لوجه، ويبدأ كل لاعب بـ 10 كرات زجاجية.',
      'يتناوب اللاعبان: الأول يُخفي عدداً من الكرات في قبضة يده سراً.',
      'الثاني يحدد الرهان ويخمّن إن كان عدد الكرات المخفية «فردياً» أو «زوجياً».',
      'تُفتح اليد لكشف الحقيقة! التخمين الصحيح يكسب الرهان، ومن يخسر كل كراته يُقصى.',
    ],
    rulesEn: [
      'Two players face off with 10 glass marbles each.',
      'Take turns: the hider secretly conceals marbles inside their fist.',
      'The guesser sets a wager and guesses Odd or Even.',
      'The hand opens to reveal! Correct guess wins the wager; losing all marbles eliminates you.',
    ],
    winConditionAr: 'الوصول إلى 20 كرة (إفلاس الخصم) أو امتلاك كرات أكثر عند نهاية الوقت',
    winConditionEn: 'Reach 20 marbles or hold more than your opponent at timeout',
    durationSec: 75,
    accentColor: '#38bdf8',
    minPlayers: 2,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 4,
    id: 'glass_bridge',
    stageId: 'squid_glass_bridge',
    nameAr: 'الجسر الزجاجي',
    nameEn: 'Glass Bridge',
    shortDescAr: 'اقفز بحذر عبر صفوف الزجاج المعلّق — لوح مقوّى وآخر يتحطم فوراً!',
    shortDescEn: 'Leap across suspended glass rows — one pane is tempered, the other shatters!',
    rulesAr: [
      'أمامك جسر زجاجي طويل من صفوف متتالية؛ كل صف يضم لوحين: يمين ويسار.',
      'أحد اللوحين آمن ومقوّى، والآخر ضعيف يتحطم فور القفز عليه.',
      'الألواح المكسورة تبقى ظاهرة لبقية اللاعبين، لذا راقب اختيارات غيرك.',
      'اعبر الجسر إلى المنصة النهائية قبل نفاد الوقت!',
    ],
    rulesEn: [
      'A suspended bridge of consecutive rows, each with left and right panes.',
      'One pane is tempered and safe; the other shatters on impact.',
      'Broken panes stay visible for everyone watching behind you.',
      'Reach the far safety platform before time expires!',
    ],
    winConditionAr: 'الوصول إلى منصة النهاية الآمنة قبل انتهاء الوقت',
    winConditionEn: 'Reach the final safe platform before the timer reaches zero',
    durationSec: 65,
    accentColor: '#06b6d4',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 5,
    id: 'final_arena',
    stageId: 'squid_final',
    nameAr: 'التحدي النهائي',
    nameEn: 'Final Geometric Arena',
    shortDescAr: 'الساحة النهائية الكبرى! ابقَ داخل الدائرة واضرب خصومك لتنتزع اللقب!',
    shortDescEn: 'The grand geometric finale! Stay inside the shrinking ring and punch rivals out!',
    rulesAr: [
      'تتقلص منطقة الأمان الهندسية تدريجياً وسط الساحة المضيئة.',
      'استخدم زر «ضرب» لإبعاد منافسيك وإخراجهم من الدائرة (مسموح في هذه الجولة فقط).',
      'الخروج خارج المنطقة الآمنة ينقص طاقتك حتى الإقصاء.',
      'آخر بطل صامد أو الأعلى نقاطاً يفوز بالكأس والجائزة!',
    ],
    rulesEn: [
      'The safe geometric ring steadily shrinks around the center arena.',
      'Use the Punch button to knock rivals outside the zone (enabled in this round only).',
      'Standing outside the safe ring drains your HP until eliminated.',
      'Last hero standing or highest score takes the crown!',
    ],
    winConditionAr: 'آخر متسابق على قيد الحياة أو صاحب أعلى نقاط عند الصافرة الأخيرة',
    winConditionEn: 'Last contestant standing or highest score at the final whistle',
    durationSec: 75,
    accentColor: '#fbbf24',
    minPlayers: 2,
    maxPlayers: 12,
    lanMaxPlayers: 8,
  },
  {
    index: 6,
    id: 'cannon_arena',
    stageId: 'cannon_arena',
    nameAr: 'ساحة المدافع الضخمة',
    nameEn: 'Cannon Siege Arena',
    shortDescAr: 'أكبر عالم ثلاثي الأبعاد! مدافع عملاقة، مخابئ، أهداف ذهبية، مناطق آمنة وانفجارات!',
    shortDescEn: 'Largest 3D battlefield! Giant cannons, cover bunkers, golden crates, safe beacons & blasts!',
    rulesAr: [
      'تفادَ دوائر التحذير الحمراء قبل سقوط قذائف المدافع الضخمة واستخدم المخابئ.',
      'اركض إلى المنطقة الآمنة الخضراء عند ظهورها لتعزيز صحتك ونقاطك.',
      'اجمع الصناديق الذهبية الموزعة في الساحة لكسب نقاط إضافية.',
      'استدرج قذائف المدافع نحو الصناديق الحمراء لتدميرها وحصد مكافأة كبرى!',
    ],
    rulesEn: [
      'Dodge pulsing crimson warning rings before giant cannonballs hit — use bunkers for cover.',
      'Reach the glowing emerald Safe Beacon zone to earn bonus points and safety.',
      'Collect golden crates scattered across the massive courtyard.',
      'Lure enemy cannon shots onto red target crates to smash them for huge bonus points!',
    ],
    winConditionAr: 'البقاء على قيد الحياة حتى النهاية أو تحقيق أعلى نقاط في ساحة المدافع',
    winConditionEn: 'Survive until the end with the highest siege score',
    durationSec: 85,
    accentColor: '#f97316',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
    isNew: true,
  },
  {
    index: 7,
    id: 'memory_colors',
    stageId: 'squid_memory',
    nameAr: 'تحدي الذاكرة',
    nameEn: 'Color Memory Match',
    shortDescAr: 'احفظ تسلسل الألوان المضيئة وأعد الضغط عليها بالترتيب الصحيح قبل نفاد الوقت!',
    shortDescEn: 'Memorize the glowing color pattern and repeat it in exact order!',
    rulesAr: [
      'شاهد تسلسل الألوان الأربعة (أحمر، أخضر، أزرق، أصفر) بعناية.',
      'أعد الضغط على الألوان بنفس الترتيب بالضبط.',
      'كل مستوى تنجح فيه يزيد طول التسلسل ويمنحك نقاطاً أعلى.',
      'خطأ في الترتيب يعيدك للمستوى الحالي أو يُقصيك في الوضع التنافسي!',
    ],
    rulesEn: [
      'Watch the flashing sequence of four neon colors carefully.',
      'Tap the color pads in the exact same order.',
      'Each cleared wave grows longer and grants bigger points.',
      'Mistakes penalize your streak — highest memory level wins!',
    ],
    winConditionAr: 'إكمال أكبر عدد من موجات الذاكرة قبل انتهاء الوقت',
    winConditionEn: 'Clear the highest color memory level before time runs out',
    durationSec: 60,
    accentColor: '#a855f7',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
    isNew: true,
  },
  {
    index: 8,
    id: 'button_order',
    stageId: 'squid_buttons',
    nameAr: 'تحدي الأزرار',
    nameEn: 'Sequence Buttons',
    shortDescAr: 'اضغط الأزرار المرقّمة بالترتيب التصاعدي بسرعة خارقة قبل خصومك!',
    shortDescEn: 'Tap the shuffled numbered buttons in exact ascending order at blazing speed!',
    rulesAr: [
      'تظهر لوحة أزرار مبعثرة من 1 إلى 9.',
      'اضغط الأزرار بالترتيب الصحيح (1 ← 2 ← 3 ... ← 9) بأسرع وقت.',
      'عند إكمال اللوحة تُولَّد لوحة جديدة أكثر تشويقاً وتزداد نقاطك.',
      'صاحب أكبر عدد من الألواح المكتملة والنقاط يتأهل ويفوز!',
    ],
    rulesEn: [
      'A shuffled grid of numbered buttons 1 through 9 appears.',
      'Tap them strictly in ascending order (1 → 2 → 3 ... → 9).',
      'Clearing a board immediately generates a fresh board with bonus points.',
      'Player with the highest cleared levels & score wins!',
    ],
    winConditionAr: 'تحقيق أعلى عدد من اللوحات والأزرار الصحيحة قبل الصافرة',
    winConditionEn: 'Achieve the highest sequence score before time expires',
    durationSec: 50,
    accentColor: '#14b8a6',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
    isNew: true,
  },
  {
    index: 9,
    id: 'target_aim',
    stageId: 'squid_aim',
    nameAr: 'تحدي التصويب',
    nameEn: 'Precision Aim Gallery',
    shortDescAr: 'أصِب الأهداف المتوهجة الصغيرة والكبيرة وحقق سلسلة ضربات Combo عالية!',
    shortDescEn: 'Tap glowing bullseye targets to build massive combo multipliers!',
    rulesAr: [
      'تظهر أهداف حمراء وذهبية بأحجام مختلفة داخل الميدان.',
      'الأهداف الصغيرة أصعب لكنها تمنح نقاطاً مضاعفة.',
      'إصابة الأهداف بسرعة تبني سلسلة Combo ترفع نتيجتك.',
      'أعلى نتيجة عند انتهاء المؤقت تتأهل وتفوز بالجولة!',
    ],
    rulesEn: [
      'Glowing bullseye targets of varying sizes pop up across the gallery.',
      'Smaller targets are harder to hit but award higher points.',
      'Rapid hits build your Combo multiplier for massive score spikes.',
      'Highest accuracy score when the clock hits zero wins!',
    ],
    winConditionAr: 'جمع أكبر عدد من النقاط من إصابة الأهداف قبل انتهاء المؤقت',
    winConditionEn: 'Score the most target points before time runs out',
    durationSec: 45,
    accentColor: '#ef4444',
    minPlayers: 1,
    maxPlayers: 12,
    lanMaxPlayers: 8,
    isNew: true,
  },
  {
    index: 10,
    id: 'coop_relay',
    stageId: 'squid_coop',
    nameAr: 'تحدي التعاون',
    nameEn: 'Team Energy Relay',
    shortDescAr: 'فريقان يتنافسان على شحن محطات الطاقة بالترتيب وتوصيلها للبلورة الكبرى!',
    shortDescEn: 'Two teams race to charge glowing energy conduits in sync to reach 100%!',
    rulesAr: [
      'ينقسم اللاعبون إلى فريقين: الأخضر والوردي.',
      'كل فريق يحتاج لشحن المحطة المضيئة النشطة بالترتيب لرفع شريط الطاقة.',
      'التعاون السريع بين أعضاء الفريق يوصل البلورة الكبرى إلى 100% أولاً.',
      'الفريق الأول الذي يُكمل الشحن أو يتقدم عند نهاية الوقت يفوز!',
    ],
    rulesEn: [
      'Players split into Green and Pink teams.',
      'Charge the currently glowing relay station to power up your conduit.',
      'Fast teamwork races your team bar to 100% ahead of rivals.',
      'First team to 100% (or leading at timeout) wins!',
    ],
    winConditionAr: 'إيصال طاقة فريقك إلى 100% قبل الفريق المنافس',
    winConditionEn: 'Charge your team crystal to 100% before the opposing team',
    durationSec: 55,
    accentColor: '#22c55e',
    minPlayers: 2,
    maxPlayers: 12,
    lanMaxPlayers: 8,
    isNew: true,
  },
];

export const SQUID_STAGE_IDS: SquidStageId[] = [
  'squid_dorm',
  'squid_red_green',
  'squid_candy',
  'squid_tug_war',
  'squid_marbles',
  'squid_glass_bridge',
  'squid_final',
  'cannon_arena',
  'squid_memory',
  'squid_buttons',
  'squid_aim',
  'squid_coop',
];

export function isSquidStageId(val: unknown): val is SquidStageId {
  return SQUID_STAGE_IDS.includes(val as SquidStageId);
}

export function getSquidRoundMeta(index: number): SquidRoundMeta {
  return SQUID_ROUNDS[Math.max(0, Math.min(SQUID_ROUNDS.length - 1, index))];
}

export function formatContestantNumber(n: number): string {
  return `#${String(Math.max(1, Math.min(999, Math.round(n)))).padStart(3, '0')}`;
}

export const CANDY_SHAPE_META: Record<
  CandyShape,
  { nameAr: string; difficultyAr: string; maxMistakes: number; speedMult: number; bonus: number }
> = {
  circle: { nameAr: 'دائرة', difficultyAr: 'سهل', maxMistakes: 1, speedMult: 1.0, bonus: 15 },
  triangle: { nameAr: 'مثلث', difficultyAr: 'متوسط', maxMistakes: 1, speedMult: 0.9, bonus: 25 },
  star: { nameAr: 'نجمة', difficultyAr: 'صعب', maxMistakes: 1, speedMult: 0.8, bonus: 40 },
  umbrella: { nameAr: 'مظلة', difficultyAr: 'أسطوري', maxMistakes: 1, speedMult: 0.72, bonus: 60 },
};

export const SQUID_PRIZE_COINS_BASE = 500;
export const SQUID_PRIZE_XP_BASE = 320;
