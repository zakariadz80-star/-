export type StageId =
  | 'hammers_hell'
  | 'falling_path'
  | 'crazy_vortex'
  | 'ice_race'
  | 'volcano_fire'
  | 'heroes_tower'
  | 'mirror_team'
  | 'chain_team'
  | 'balloon_slide'
  | 'monster_mansion';

export type StageCategory = 'race' | 'survival' | 'puzzle' | 'team';

export interface StageCategoryConfig {
  id: 'all' | StageCategory;
  nameAr: string;
}

export const STAGE_CATEGORIES: StageCategoryConfig[] = [
  { id: 'all', nameAr: 'الكل' },
  { id: 'race', nameAr: 'سباق' },
  { id: 'survival', nameAr: 'بقاء' },
  { id: 'puzzle', nameAr: 'ألغاز' },
  { id: 'team', nameAr: 'جماعية' },
];

export type DifficultyId = 'easy' | 'medium' | 'hard';

export type ChallengeMode = 'race' | 'time_trial' | 'survival';

export interface DifficultyConfig {
  id: DifficultyId;
  nameAr: string;
  speedMult: number;
  vanishDelayMult: number;
  windMult: number;
  knockMult: number;
  timeMult: number;
  lives: number;
  color: string;
}

export interface ChallengeModeConfig {
  id: ChallengeMode;
  nameAr: string;
  descAr: string;
}

export interface StageDefinition {
  id: StageId;
  order: number;
  category: StageCategory;
  nameAr: string;
  shortDescAr: string;
  howToPlayAr: string;
  accentColor: string;
  secondaryColor: string;
  skyTop: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  finishType: 'z' | 'height';
  startZ: number;
  finishZ: number;
  startY: number;
  finishY: number;
  parTimeSec: number;
  alwaysTimed?: boolean;
  boundsX: number;
  boundsZMin: number;
  boundsZMax: number;
  boundsYMin: number;
  boundsYMax: number;
  fallRespawnY: number;
  weather: 'none' | 'snow' | 'embers' | 'spray';
  teamMode?: 'mirror' | 'chain' | 'balloon';
  minPlayers?: number;
  maxPlayers?: number;
  allowedPlayerCounts?: number[];
  teamCount?: number;
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    nameAr: 'سهل',
    speedMult: 0.78,
    vanishDelayMult: 1.38,
    windMult: 0.72,
    knockMult: 0.82,
    timeMult: 1.35,
    lives: 5,
    color: '#059669',
  },
  {
    id: 'medium',
    nameAr: 'متوسط',
    speedMult: 1.0,
    vanishDelayMult: 1.0,
    windMult: 1.0,
    knockMult: 1.0,
    timeMult: 1.0,
    lives: 3,
    color: '#ea580c',
  },
  {
    id: 'hard',
    nameAr: 'صعب',
    speedMult: 1.32,
    vanishDelayMult: 0.7,
    windMult: 1.32,
    knockMult: 1.24,
    timeMult: 0.8,
    lives: 2,
    color: '#d92652',
  },
];

export const CHALLENGE_MODES: ChallengeModeConfig[] = [
  {
    id: 'race',
    nameAr: 'سباق',
    descAr: 'اوصل إلى خط النهاية أولاً',
  },
  {
    id: 'time_trial',
    nameAr: 'سباق زمني',
    descAr: 'انهِ المرحلة قبل انتهاء الوقت',
  },
  {
    id: 'survival',
    nameAr: 'البقاء',
    descAr: 'لا تستنفد محاولاتك حتى النهاية',
  },
];

export const STAGES: StageDefinition[] = [
  {
    id: 'hammers_hell',
    order: 1,
    category: 'race',
    nameAr: 'جحيم المطارق',
    shortDescAr: 'مطارق ضخمة، منصات متحركة، حواجز دوارة ومناطق تسريع',
    howToPlayAr: 'توقّت قفزاتك بين المطارق المتأرجحة واستخدم مناطق التسريع للوصول قبل منافسيك.',
    accentColor: '#ea580c',
    secondaryColor: '#1e40af',
    skyTop: '#0a1430',
    fogColor: '#2f2a57',
    fogNear: 78,
    fogFar: 235,
    hemiSky: 0x8899ff,
    hemiGround: 0x3b234d,
    keyColor: 0xffddb0,
    keyIntensity: 1.85,
    rimColor: 0x6ee7b7,
    finishType: 'z',
    startZ: 2,
    finishZ: -146,
    startY: 0,
    finishY: 3.6,
    parTimeSec: 65,
    boundsX: 15,
    boundsZMin: -162,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: 'none',
  },
  {
    id: 'falling_path',
    order: 2,
    category: 'survival',
    nameAr: 'طريق السقوط',
    shortDescAr: 'بلاطات تختفي بعد لمسها، جسور تنهار وقفزات طويلة',
    howToPlayAr: 'ابقَ متحركاً ولا تقف على بلاطة واحدة أكثر من لحظة، واستخدم القفز المزدوج لعبور الفجوات.',
    accentColor: '#f59e0b',
    secondaryColor: '#5b21b6',
    skyTop: '#161036',
    fogColor: '#402652',
    fogNear: 70,
    fogFar: 225,
    hemiSky: 0xa78bfa,
    hemiGround: 0x451a03,
    keyColor: 0xfcd34d,
    keyIntensity: 1.85,
    rimColor: 0xfb7185,
    finishType: 'z',
    startZ: 2,
    finishZ: -148,
    startY: 0,
    finishY: 2.0,
    parTimeSec: 70,
    boundsX: 16,
    boundsZMin: -166,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -9.0,
    weather: 'none',
  },
  {
    id: 'crazy_vortex',
    order: 3,
    category: 'survival',
    nameAr: 'الدوامة المجنونة',
    shortDescAr: 'أرضيات دوارة، مراوح دفع، أعمدة بسرعة متغيرة ومسارات بديلة',
    howToPlayAr: 'قاوم تيارات الرياح الجانبية فوق الأقراص الدوارة واختر المسار الأسرع والأكثر أماناً.',
    accentColor: '#059669',
    secondaryColor: '#4c1d95',
    skyTop: '#081b33',
    fogColor: '#1e2c59',
    fogNear: 72,
    fogFar: 230,
    hemiSky: 0x67e8f9,
    hemiGround: 0x312e81,
    keyColor: 0xfde68a,
    keyIntensity: 1.75,
    rimColor: 0x34d399,
    finishType: 'z',
    startZ: 2,
    finishZ: -152,
    startY: 0,
    finishY: 1.8,
    parTimeSec: 75,
    boundsX: 18,
    boundsZMin: -168,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: 'none',
  },
  {
    id: 'ice_race',
    order: 4,
    category: 'race',
    nameAr: 'سباق الثلج',
    shortDescAr: 'أرضيات جليدية زلقة، كرات ثلج متدحرجة وعواصف ثلجية',
    howToPlayAr: 'سيطر على انزلاقك عند المنعطفات وتفادَ كرات الثلج المتدحرجة أثناء العاصفة.',
    accentColor: '#0ea5e9',
    secondaryColor: '#1e3a8a',
    skyTop: '#0c2345',
    fogColor: '#254773',
    fogNear: 48,
    fogFar: 175,
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e3a8a,
    keyColor: 0xe0f2fe,
    keyIntensity: 1.8,
    rimColor: 0x38bdf8,
    finishType: 'z',
    startZ: 2,
    finishZ: -150,
    startY: 0,
    finishY: 1.5,
    parTimeSec: 75,
    boundsX: 16,
    boundsZMin: -166,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: 'snow',
  },
  {
    id: 'volcano_fire',
    order: 5,
    category: 'survival',
    nameAr: 'البركان الناري',
    shortDescAr: 'منصات فوق الحمم، صخور نارية متساقطة وأعمدة نار',
    howToPlayAr: 'راقب حلقات التحذير قبل سقوط النيازك واعبر الجسور بين فورات الحمم.',
    accentColor: '#dc2626',
    secondaryColor: '#ea580c',
    skyTop: '#1f0b10',
    fogColor: '#4c1717',
    fogNear: 58,
    fogFar: 205,
    hemiSky: 0xfdba74,
    hemiGround: 0x7f1d1d,
    keyColor: 0xfed7aa,
    keyIntensity: 1.85,
    rimColor: 0xf97316,
    finishType: 'z',
    startZ: 2,
    finishZ: -148,
    startY: 0,
    finishY: 2.2,
    parTimeSec: 80,
    boundsX: 16,
    boundsZMin: -165,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 26,
    fallRespawnY: -5.5,
    weather: 'embers',
  },
  {
    id: 'heroes_tower',
    order: 6,
    category: 'race',
    nameAr: 'برج الأبطال',
    shortDescAr: 'تسلق عمودي، مصاعد متحركة ومطارق جانبية حتى القمة',
    howToPlayAr: 'اصعد المصاعد والمنصات اللولبية حول البرج حتى تصل إلى منصة التاج الذهبية.',
    accentColor: '#e6a817',
    secondaryColor: '#1e40af',
    skyTop: '#0d1533',
    fogColor: '#2a2254',
    fogNear: 82,
    fogFar: 250,
    hemiSky: 0xc4b5fd,
    hemiGround: 0x1e293b,
    keyColor: 0xfef08a,
    keyIntensity: 1.9,
    rimColor: 0x38bdf8,
    finishType: 'height',
    startZ: 12,
    finishZ: 0,
    startY: 0,
    finishY: 36,
    parTimeSec: 95,
    boundsX: 26,
    boundsZMin: -28,
    boundsZMax: 28,
    boundsYMin: -12,
    boundsYMax: 60,
    fallRespawnY: -8.0,
    weather: 'none',
  },
  {
    id: 'mirror_team',
    order: 7,
    category: 'team',
    nameAr: 'تحدي المرآة',
    shortDescAr: 'فريقان × لاعبين يحملان مرآة عملاقة متوازنة نحو النهاية',
    howToPlayAr: 'تزامن مع شريكك للحفاظ على ميلان المرآة مستقراً حتى خط النهاية قبل الفريق المنافس.',
    accentColor: '#0284c7',
    secondaryColor: '#d92652',
    skyTop: '#071739',
    fogColor: '#1f3668',
    fogNear: 74,
    fogFar: 245,
    hemiSky: 0xbae6fd,
    hemiGround: 0x1e3a8a,
    keyColor: 0xfef3c7,
    keyIntensity: 1.9,
    rimColor: 0x38bdf8,
    finishType: 'z',
    startZ: 2,
    finishZ: -158,
    startY: 0,
    finishY: 2.0,
    parTimeSec: 95,
    boundsX: 16,
    boundsZMin: -176,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 24,
    fallRespawnY: -8.5,
    weather: 'none',
    teamMode: 'mirror',
    minPlayers: 4,
    maxPlayers: 4,
    allowedPlayerCounts: [4],
    teamCount: 2,
  },
  {
    id: 'chain_team',
    order: 8,
    category: 'team',
    nameAr: 'تحدي السلسلة الحديدية',
    shortDescAr: '4 إلى 6 لاعبين مقيدين بسلسلة واحدة فوق الحمم والجسور المنهارة',
    howToPlayAr: 'نسّق القفزات مع فريقك! عند سقوط زميلك يمكنك سحبه وإنقاذه بالسلسلة.',
    accentColor: '#b45309',
    secondaryColor: '#dc2626',
    skyTop: '#1a0c10',
    fogColor: '#431a14',
    fogNear: 64,
    fogFar: 225,
    hemiSky: 0xfdba74,
    hemiGround: 0x7c2d12,
    keyColor: 0xfde68a,
    keyIntensity: 1.85,
    rimColor: 0xf97316,
    finishType: 'z',
    startZ: 2,
    finishZ: -168,
    startY: 0,
    finishY: 2.4,
    parTimeSec: 110,
    boundsX: 16,
    boundsZMin: -186,
    boundsZMax: 12,
    boundsYMin: -12,
    boundsYMax: 26,
    fallRespawnY: -8.5,
    weather: 'embers',
    teamMode: 'chain',
    minPlayers: 4,
    maxPlayers: 6,
    allowedPlayerCounts: [4, 5, 6],
    teamCount: 1,
  },
  {
    id: 'balloon_slide',
    order: 9,
    category: 'team',
    nameAr: 'سباق البالون المجنون',
    shortDescAr: '4 أبطال يتمسكون ببالون عملاق فوق زحلقة ماء محاطة بالأشواك',
    howToPlayAr: 'اضغط قفز أو اندفاع لإطلاق دفعات هواء كرتونية مضحكة تدفع البالون وتوجّهه بعيداً عن الأشواك!',
    accentColor: '#06b6d4',
    secondaryColor: '#fb7185',
    skyTop: '#0369a1',
    fogColor: '#38bdf8',
    fogNear: 62,
    fogFar: 210,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x0284c7,
    keyColor: 0xfff7ed,
    keyIntensity: 2.0,
    rimColor: 0xfb7185,
    finishType: 'z',
    startZ: 2,
    finishZ: -116,
    startY: 0,
    finishY: -8.0,
    parTimeSec: 45,
    boundsX: 15,
    boundsZMin: -128,
    boundsZMax: 12,
    boundsYMin: -20,
    boundsYMax: 20,
    fallRespawnY: -18,
    weather: 'spray',
    teamMode: 'balloon',
    minPlayers: 4,
    maxPlayers: 4,
    allowedPlayerCounts: [4],
    teamCount: 1,
  },
  {
    id: 'monster_mansion',
    order: 10,
    category: 'puzzle',
    nameAr: 'الهروب من قصر الوحوش',
    shortDescAr: 'قصر غامض مليء بالوحوش المتجولة والأبواب الخادعة والمفاتيح الذهبية',
    howToPlayAr: 'اختبئ خلف الخزائن والكراسي لتتفادى ضوء الوحوش، واجمع 3 مفاتيح لفتح بوابة الهروب قبل انتهاء الوقت!',
    accentColor: '#7c3aed',
    secondaryColor: '#10b981',
    skyTop: '#09091f',
    fogColor: '#1e1640',
    fogNear: 28,
    fogFar: 92,
    hemiSky: 0x818cf8,
    hemiGround: 0x1e1b4b,
    keyColor: 0xfcd34d,
    keyIntensity: 1.15,
    rimColor: 0x34d399,
    finishType: 'z',
    startZ: 4,
    finishZ: -92,
    startY: 0,
    finishY: 0,
    parTimeSec: 120,
    alwaysTimed: true,
    boundsX: 20,
    boundsZMin: -102,
    boundsZMax: 12,
    boundsYMin: -10,
    boundsYMax: 16,
    fallRespawnY: -6.0,
    weather: 'none',
  },
];

export function getStageDef(id?: string): StageDefinition {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

export function getNextStageId(id: StageId): StageId | null {
  const idx = STAGES.findIndex((s) => s.id === id);
  if (idx < 0 || idx + 1 >= STAGES.length) return null;
  return STAGES[idx + 1].id;
}

export function getDifficultyConfig(id?: string): DifficultyConfig {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}

export function getChallengeModeConfig(id?: string): ChallengeModeConfig {
  return CHALLENGE_MODES.find((m) => m.id === id) ?? CHALLENGE_MODES[0];
}

export function sanitizeStageId(raw?: unknown): StageId {
  return STAGES.some((s) => s.id === raw) ? (raw as StageId) : 'hammers_hell';
}

export function sanitizeDifficulty(raw?: unknown): DifficultyId {
  return DIFFICULTIES.some((d) => d.id === raw) ? (raw as DifficultyId) : 'medium';
}

export function sanitizeMode(raw?: unknown): ChallengeMode {
  return CHALLENGE_MODES.some((m) => m.id === raw) ? (raw as ChallengeMode) : 'race';
}

export function getTimeLimitSec(stageId: StageId, difficulty: DifficultyId): number {
  const stage = getStageDef(stageId);
  const diff = getDifficultyConfig(difficulty);
  return Math.round(stage.parTimeSec * diff.timeMult);
}

export function isTeamStage(stageId?: string): boolean {
  const def = getStageDef(stageId);
  return Boolean(def.teamMode);
}

export function sanitizeTargetPlayerCount(stageId: StageId, raw?: unknown): number {
  const def = getStageDef(stageId);
  const num = typeof raw === 'number' && Number.isFinite(raw) ? Math.round(raw) : undefined;
  if (def.allowedPlayerCounts && def.allowedPlayerCounts.length > 0) {
    if (num !== undefined && def.allowedPlayerCounts.includes(num)) return num;
    return def.allowedPlayerCounts[0];
  }
  return 12;
}

