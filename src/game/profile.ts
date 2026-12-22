import {
  CHARACTER_ACCESSORIES,
  CHARACTER_COLORS,
  CHARACTER_EMOTES,
  CHARACTER_GLASSES,
  CHARACTER_HATS,
  CHARACTER_MASKS,
  CHARACTER_OUTFITS,
  CHARACTER_SHOES,
  CHARACTER_VICTORY_POSES,
  sanitizeAppearance,
  type CharacterAccessory,
  type CharacterAppearance,
  type CharacterEmote,
  type CharacterGlasses,
  type CharacterHat,
  type CharacterMask,
  type CharacterOutfit,
  type CharacterShoeStyle,
  type CharacterVictoryPose,
  type ItemRarity,
} from './types.ts';
import { sanitizeStageId, type DifficultyId, type StageId } from './stages.ts';

export type ShopCategory =
  | 'color'
  | 'outfit'
  | 'hat'
  | 'mask'
  | 'glasses'
  | 'accessory'
  | 'shoeStyle'
  | 'emote'
  | 'victoryPose';

export interface ShopItem {
  key: string; // e.g. "hat:wizard"
  category: ShopCategory;
  itemId: string;
  nameAr: string;
  descriptionAr: string;
  price: number; // 0 = free starter item
  rarity: ItemRarity;
}

export interface PlayerProfile {
  id: string;
  name: string;
  appearance: CharacterAppearance;
  coins: number;
  xp: number;
  wins: number;
  races: number;
  starsCollected: number;
  bestTimes: Record<string, number>;
  ownedItems: string[]; // array of ShopItem.key
  selectedStageId: StageId;
  lastDailyClaimDay?: string;
  dailyStreak?: number;
  claimedMilestones?: string[];
  createdAt: number;
}

export interface MilestoneRewardDef {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  coins: number;
  xp: number;
  target: number;
  getProgress: (profile: PlayerProfile) => number;
}

export const DAILY_STREAK_COINS = [50, 75, 100, 125, 150, 180, 250];

export const MILESTONE_REWARDS: MilestoneRewardDef[] = [
  {
    id: 'first_race',
    titleAr: 'الانطلاقة الأولى',
    titleEn: 'First Run',
    descAr: 'أكمل أو شارك في أول سباق لك',
    descEn: 'Play your very first race',
    coins: 80,
    xp: 60,
    target: 1,
    getProgress: (p) => p.races,
  },
  {
    id: 'three_races',
    titleAr: 'متسابق مثابر',
    titleEn: 'Track Regular',
    descAr: 'شارك في 3 سباقات',
    descEn: 'Complete 3 races',
    coins: 120,
    xp: 90,
    target: 3,
    getProgress: (p) => p.races,
  },
  {
    id: 'first_win',
    titleAr: 'تاج الفوز الأول',
    titleEn: 'First Victory',
    descAr: 'اربح أول سباق لك',
    descEn: 'Win your first race',
    coins: 150,
    xp: 120,
    target: 1,
    getProgress: (p) => p.wins,
  },
  {
    id: 'five_wins',
    titleAr: 'بطل الساحات',
    titleEn: 'Arena Champion',
    descAr: 'حقق 5 انتصارات',
    descEn: 'Win 5 races',
    coins: 300,
    xp: 220,
    target: 5,
    getProgress: (p) => p.wins,
  },
  {
    id: 'five_stars',
    titleAr: 'جامع النجوم',
    titleEn: 'Star Seeker',
    descAr: 'اجمع 5 نجوم داخل المراحل',
    descEn: 'Collect 5 bonus stars',
    coins: 110,
    xp: 85,
    target: 5,
    getProgress: (p) => p.starsCollected,
  },
  {
    id: 'collector_25',
    titleAr: 'مظهر متميز',
    titleEn: 'Style Collector',
    descAr: 'امتلك 25 عنصراً في الاستوديو',
    descEn: 'Own 25 customization items',
    coins: 140,
    xp: 100,
    target: 25,
    getProgress: (p) => p.ownedItems.length,
  },
  {
    id: 'level_3',
    titleAr: 'البطل الصاعد',
    titleEn: 'Rising Hero',
    descAr: 'صل إلى المستوى 3',
    descEn: 'Reach hero level 3',
    coins: 180,
    xp: 100,
    target: 3,
    getProgress: (p) => getLevelInfo(p.xp).level,
  },
];

export interface ProfileStore {
  activeProfileId: string;
  profiles: PlayerProfile[];
}

export interface RaceRewardSummary {
  coinsEarned: number;
  xpEarned: number;
  newLevel: number;
  leveledUp: boolean;
  isNewBest: boolean;
}

export const PROFILES_STORAGE_KEY = 'qafzat_alabtal_profiles_v1';

export function makeShopKey(category: ShopCategory, itemId: string): string {
  return `${category}:${itemId}`;
}

// Starter items are always free and owned by every profile so players look great immediately
const STARTER_FREE_KEYS = new Set<string>([
  'color:royal',
  'color:violet',
  'color:orange',
  'color:coral',
  'color:emerald',
  'color:sky',
  'outfit:classic',
  'outfit:vest',
  'outfit:jersey',
  'outfit:scarf',
  'accessory:none',
  'accessory:crest',
  'accessory:headset',
  'hat:none',
  'hat:cap',
  'mask:none',
  'mask:hero_mask',
  'glasses:none',
  'glasses:shades',
  'shoeStyle:classic',
  'shoeStyle:turbo',
  'emote:victory_hop',
  'emote:wave',
  'victoryPose:champion_cheer',
  'victoryPose:crowd_wave',
]);

function colorPrice(id: string): { price: number; rarity: ItemRarity } {
  if (STARTER_FREE_KEYS.has(makeShopKey('color', id))) return { price: 0, rarity: 'common' };
  if (id === 'obsidian') return { price: 110, rarity: 'rare' };
  if (id === 'sunny') return { price: 120, rarity: 'rare' };
  if (id === 'berry') return { price: 140, rarity: 'rare' };
  if (id === 'mint') return { price: 150, rarity: 'legendary' };
  return { price: 100, rarity: 'common' };
}

function outfitPrice(id: CharacterOutfit): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'classic':
    case 'vest':
    case 'jersey':
    case 'scarf':
      return { price: 0, rarity: 'common' };
    case 'armor':
      return { price: 140, rarity: 'rare' };
    case 'ninja':
      return { price: 180, rarity: 'rare' };
    case 'pirate':
      return { price: 200, rarity: 'rare' };
    case 'knight':
      return { price: 260, rarity: 'legendary' };
    case 'astronaut':
      return { price: 280, rarity: 'legendary' };
    case 'champion':
      return { price: 360, rarity: 'legendary' };
  }
}

function accessoryPrice(id: CharacterAccessory): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'none':
    case 'crest':
    case 'headset':
      return { price: 0, rarity: 'common' };
    case 'visor':
      return { price: 110, rarity: 'common' };
    case 'cape':
      return { price: 180, rarity: 'rare' };
    case 'crown':
      return { price: 240, rarity: 'legendary' };
    case 'wings':
      return { price: 290, rarity: 'legendary' };
    case 'halo':
      return { price: 320, rarity: 'legendary' };
  }
}

function hatPrice(id: CharacterHat): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'none':
    case 'cap':
      return { price: 0, rarity: 'common' };
    case 'party_hat':
      return { price: 90, rarity: 'common' };
    case 'bunny_ears':
      return { price: 130, rarity: 'rare' };
    case 'pirate_hat':
      return { price: 160, rarity: 'rare' };
    case 'wizard':
      return { price: 210, rarity: 'legendary' };
    case 'viking':
      return { price: 230, rarity: 'legendary' };
  }
}

function maskPrice(id: CharacterMask): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'none':
    case 'hero_mask':
      return { price: 0, rarity: 'common' };
    case 'party_mask':
      return { price: 120, rarity: 'common' };
    case 'ninja_mask':
      return { price: 160, rarity: 'rare' };
    case 'fox_mask':
      return { price: 190, rarity: 'rare' };
    case 'robot_mask':
      return { price: 240, rarity: 'legendary' };
    case 'dragon_gold':
      return { price: 340, rarity: 'legendary' };
  }
}

function glassesPrice(id: CharacterGlasses): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'none':
    case 'shades':
      return { price: 0, rarity: 'common' };
    case 'round_gold':
      return { price: 90, rarity: 'common' };
    case 'star_shades':
      return { price: 120, rarity: 'rare' };
    case 'cyber':
      return { price: 160, rarity: 'rare' };
    case 'mask_hero':
      return { price: 190, rarity: 'legendary' };
  }
}

function shoePrice(id: CharacterShoeStyle): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'classic':
    case 'turbo':
      return { price: 0, rarity: 'common' };
    case 'boots':
      return { price: 110, rarity: 'common' };
    case 'spring':
      return { price: 170, rarity: 'rare' };
    case 'golden':
      return { price: 240, rarity: 'legendary' };
  }
}

function emotePrice(id: CharacterEmote): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'victory_hop':
    case 'wave':
      return { price: 0, rarity: 'common' };
    case 'clap':
      return { price: 100, rarity: 'common' };
    case 'muscle_flex':
      return { price: 140, rarity: 'rare' };
    case 'robot':
      return { price: 180, rarity: 'rare' };
    case 'spin_dance':
      return { price: 220, rarity: 'legendary' };
  }
}

function victoryPosePrice(id: CharacterVictoryPose): { price: number; rarity: ItemRarity } {
  switch (id) {
    case 'champion_cheer':
    case 'crowd_wave':
      return { price: 0, rarity: 'common' };
    case 'super_stance':
      return { price: 150, rarity: 'rare' };
    case 'crown_salute':
      return { price: 190, rarity: 'rare' };
    case 'victory_spin':
      return { price: 260, rarity: 'legendary' };
    case 'golden_ascend':
      return { price: 330, rarity: 'legendary' };
  }
}

export const SHOP_ITEMS: ShopItem[] = [
  ...CHARACTER_COLORS.map((c) => {
    const p = colorPrice(c.id);
    return {
      key: makeShopKey('color', c.id),
      category: 'color' as const,
      itemId: c.id,
      nameAr: `لون ${c.nameAr}`,
      descriptionAr: 'طلاء ثلاثي الأبعاد نابض بالحيوية للبطل',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_OUTFITS.map((o) => {
    const p = outfitPrice(o.id);
    return {
      key: makeShopKey('outfit', o.id),
      category: 'outfit' as const,
      itemId: o.id,
      nameAr: o.nameAr,
      descriptionAr: 'زي مجسم كامل يظهر في السباقات واللوبي',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_HATS.map((h) => {
    const p = hatPrice(h.id);
    return {
      key: makeShopKey('hat', h.id),
      category: 'hat' as const,
      itemId: h.id,
      nameAr: h.nameAr,
      descriptionAr: h.id === 'none' ? 'إزالة القبعة' : 'قبعة كرتونية مجسمة للرأس',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_MASKS.map((m) => {
    const p = maskPrice(m.id);
    return {
      key: makeShopKey('mask', m.id),
      category: 'mask' as const,
      itemId: m.id,
      nameAr: m.nameAr,
      descriptionAr: m.id === 'none' ? 'إزالة القناع' : 'قناع ثلاثي الأبعاد مستقل للوجه متوافق مع القبعات',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_GLASSES.map((g) => {
    const p = glassesPrice(g.id);
    return {
      key: makeShopKey('glasses', g.id),
      category: 'glasses' as const,
      itemId: g.id,
      nameAr: g.nameAr,
      descriptionAr: g.id === 'none' ? 'إزالة النظارة' : 'نظارة أنيقة للوجه والعينين',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_ACCESSORIES.map((a) => {
    const p = accessoryPrice(a.id);
    return {
      key: makeShopKey('accessory', a.id),
      category: 'accessory' as const,
      itemId: a.id,
      nameAr: a.nameAr,
      descriptionAr: a.id === 'none' ? 'إزالة الإكسسوار' : 'زينة ظهر أو تاج يميز بطلك',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_SHOES.map((s) => {
    const p = shoePrice(s.id);
    return {
      key: makeShopKey('shoeStyle', s.id),
      category: 'shoeStyle' as const,
      itemId: s.id,
      nameAr: s.nameAr,
      descriptionAr: 'تصميم حذاء ثلاثي الأبعاد مميز',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_EMOTES.map((e) => {
    const p = emotePrice(e.id);
    return {
      key: makeShopKey('emote', e.id),
      category: 'emote' as const,
      itemId: e.id,
      nameAr: e.nameAr,
      descriptionAr: 'رقصة وحركة تفاعلية تظهر في الاستوديو واللوبي',
      price: p.price,
      rarity: p.rarity,
    };
  }),
  ...CHARACTER_VICTORY_POSES.map((v) => {
    const p = victoryPosePrice(v.id);
    return {
      key: makeShopKey('victoryPose', v.id),
      category: 'victoryPose' as const,
      itemId: v.id,
      nameAr: v.nameAr,
      descriptionAr: 'وقفة احتفال خاصة عند عبور خط النهاية ومنصة التتويج',
      price: p.price,
      rarity: p.rarity,
    };
  }),
];

export const DEFAULT_OWNED_KEYS: string[] = Array.from(STARTER_FREE_KEYS);

export function getShopItem(category: ShopCategory, itemId: string): ShopItem | undefined {
  return SHOP_ITEMS.find((i) => i.key === makeShopKey(category, itemId));
}

export function isItemOwned(profile: PlayerProfile, category: ShopCategory, itemId: string): boolean {
  const key = makeShopKey(category, itemId);
  if (STARTER_FREE_KEYS.has(key)) return true;
  return profile.ownedItems.includes(key);
}

export function getLevelInfo(xp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 220;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentXp = safeXp % xpPerLevel;
  return {
    level,
    currentXp,
    nextLevelXp: xpPerLevel,
    progressPct: Math.min(100, Math.round((currentXp / xpPerLevel) * 100)),
  };
}

export function createDefaultProfile(name = 'بطل السباق', id?: string): PlayerProfile {
  return {
    id: id ?? `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, 18) || 'بطل السباق',
    appearance: sanitizeAppearance({
      colorId: 'royal',
      outfit: 'vest',
      accessory: 'crest',
      hat: 'none',
      mask: 'none',
      glasses: 'none',
      shoeStyle: 'classic',
      emote: 'victory_hop',
      victoryPose: 'champion_cheer',
    }),
    coins: 300, // generous starter coins so players can buy cosmetics right away!
    xp: 0,
    wins: 0,
    races: 0,
    starsCollected: 0,
    bestTimes: {},
    ownedItems: [...DEFAULT_OWNED_KEYS],
    selectedStageId: 'hammers_hell',
    createdAt: Date.now(),
  };
}

function sanitizeProfile(raw: Partial<PlayerProfile>): PlayerProfile {
  const owned = new Set<string>(DEFAULT_OWNED_KEYS);
  if (Array.isArray(raw.ownedItems)) {
    for (const k of raw.ownedItems) {
      if (typeof k === 'string' && SHOP_ITEMS.some((it) => it.key === k)) {
        owned.add(k);
      }
    }
  }
  const bestTimes: Record<string, number> = {};
  if (raw.bestTimes && typeof raw.bestTimes === 'object') {
    for (const [k, v] of Object.entries(raw.bestTimes)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) bestTimes[k] = n;
    }
  }
  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 18)
        : 'بطل السباق',
    appearance: sanitizeAppearance(raw.appearance),
    coins: Number.isFinite(Number(raw.coins)) ? Math.max(0, Math.floor(Number(raw.coins))) : 300,
    xp: Number.isFinite(Number(raw.xp)) ? Math.max(0, Math.floor(Number(raw.xp))) : 0,
    wins: Number.isFinite(Number(raw.wins)) ? Math.max(0, Math.floor(Number(raw.wins))) : 0,
    races: Number.isFinite(Number(raw.races)) ? Math.max(0, Math.floor(Number(raw.races))) : 0,
    starsCollected: Number.isFinite(Number(raw.starsCollected))
      ? Math.max(0, Math.floor(Number(raw.starsCollected)))
      : 0,
    bestTimes,
    ownedItems: Array.from(owned),
    selectedStageId: sanitizeStageId(raw.selectedStageId),
    lastDailyClaimDay: typeof raw.lastDailyClaimDay === 'string' ? raw.lastDailyClaimDay : undefined,
    dailyStreak: Number.isFinite(Number(raw.dailyStreak))
      ? Math.max(0, Math.min(7, Math.floor(Number(raw.dailyStreak))))
      : 0,
    claimedMilestones: Array.isArray(raw.claimedMilestones)
      ? raw.claimedMilestones.filter((m): m is string => typeof m === 'string')
      : [],
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
  };
}

export function loadProfileStore(
  legacyName?: string,
  legacyAppearance?: Partial<CharacterAppearance>,
  legacyBestTimes?: Record<string, number>
): ProfileStore {
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProfileStore>;
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        const profiles = parsed.profiles.map((p) => sanitizeProfile(p));
        const activeId = profiles.some((p) => p.id === parsed.activeProfileId)
          ? (parsed.activeProfileId as string)
          : profiles[0].id;
        return { activeProfileId: activeId, profiles };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  const initial = createDefaultProfile(legacyName || 'بطل السباق', 'default_player');
  if (legacyAppearance) initial.appearance = sanitizeAppearance(legacyAppearance);
  if (legacyBestTimes) initial.bestTimes = { ...legacyBestTimes };
  return { activeProfileId: initial.id, profiles: [initial] };
}

export function saveProfileStore(store: ProfileStore): void {
  try {
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function getActiveProfile(store: ProfileStore): PlayerProfile {
  return store.profiles.find((p) => p.id === store.activeProfileId) ?? store.profiles[0];
}

export function applyAppearanceWithOwnership(
  profile: PlayerProfile,
  candidate: CharacterAppearance
): CharacterAppearance {
  const safe = sanitizeAppearance(candidate);
  return {
    colorId: isItemOwned(profile, 'color', safe.colorId) ? safe.colorId : profile.appearance.colorId,
    outfit: isItemOwned(profile, 'outfit', safe.outfit) ? safe.outfit : profile.appearance.outfit,
    accessory: isItemOwned(profile, 'accessory', safe.accessory)
      ? safe.accessory
      : profile.appearance.accessory,
    hat: isItemOwned(profile, 'hat', safe.hat ?? 'none') ? safe.hat : profile.appearance.hat,
    mask: isItemOwned(profile, 'mask', safe.mask ?? 'none') ? safe.mask : profile.appearance.mask,
    glasses: isItemOwned(profile, 'glasses', safe.glasses ?? 'none')
      ? safe.glasses
      : profile.appearance.glasses,
    shoeStyle: isItemOwned(profile, 'shoeStyle', safe.shoeStyle ?? 'classic')
      ? safe.shoeStyle
      : profile.appearance.shoeStyle,
    emote: isItemOwned(profile, 'emote', safe.emote ?? 'victory_hop')
      ? safe.emote
      : profile.appearance.emote,
    victoryPose: isItemOwned(profile, 'victoryPose', safe.victoryPose ?? 'champion_cheer')
      ? safe.victoryPose
      : profile.appearance.victoryPose,
  };
}

export function applyItemToAppearance(
  appearance: CharacterAppearance,
  category: ShopCategory,
  itemId: string
): CharacterAppearance {
  const next: CharacterAppearance = { ...sanitizeAppearance(appearance) };
  switch (category) {
    case 'color':
      next.colorId = itemId;
      break;
    case 'outfit':
      next.outfit = itemId as CharacterOutfit;
      break;
    case 'hat':
      next.hat = itemId as CharacterHat;
      break;
    case 'mask':
      next.mask = itemId as CharacterMask;
      break;
    case 'glasses':
      next.glasses = itemId as CharacterGlasses;
      break;
    case 'accessory':
      next.accessory = itemId as CharacterAccessory;
      break;
    case 'shoeStyle':
      next.shoeStyle = itemId as CharacterShoeStyle;
      break;
    case 'emote':
      next.emote = itemId as CharacterEmote;
      break;
    case 'victoryPose':
      next.victoryPose = itemId as CharacterVictoryPose;
      break;
  }
  return sanitizeAppearance(next);
}

export function buyShopItem(
  profile: PlayerProfile,
  category: ShopCategory,
  itemId: string
): { ok: boolean; profile: PlayerProfile; error?: string } {
  const item = getShopItem(category, itemId);
  if (!item) return { ok: false, profile, error: 'العنصر غير موجود' };
  if (isItemOwned(profile, category, itemId)) {
    return {
      ok: true,
      profile: {
        ...profile,
        appearance: applyItemToAppearance(profile.appearance, category, itemId),
      },
    };
  }
  if (profile.coins < item.price) {
    return { ok: false, profile, error: 'العملات الذهبية غير كافية' };
  }
  const nextProfile: PlayerProfile = {
    ...profile,
    coins: profile.coins - item.price,
    ownedItems: [...profile.ownedItems, item.key],
    appearance: applyItemToAppearance(profile.appearance, category, itemId),
  };
  return { ok: true, profile: nextProfile };
}

export function computeRaceRewards(params: {
  finished: boolean;
  won: boolean;
  starsCollected: number;
  difficulty: DifficultyId;
  stageId: StageId;
  finishMs?: number;
  previousBestMs?: number;
}): { coinsEarned: number; xpEarned: number; isNewBest: boolean } {
  const diffMult = params.difficulty === 'hard' ? 1.4 : params.difficulty === 'medium' ? 1.15 : 1.0;
  let coins = params.finished ? 65 : 15;
  let xp = params.finished ? 85 : 25;
  if (params.won) {
    coins += 55;
    xp += 50;
  }
  coins += Math.max(0, params.starsCollected) * 25;
  xp += Math.max(0, params.starsCollected) * 18;
  const isNewBest =
    Boolean(params.finished && params.finishMs && params.finishMs > 0) &&
    (params.previousBestMs === undefined || (params.finishMs ?? Infinity) < params.previousBestMs);
  if (isNewBest) {
    coins += 30;
    xp += 25;
  }
  return {
    coinsEarned: Math.round(coins * diffMult),
    xpEarned: Math.round(xp * diffMult),
    isNewBest,
  };
}

export function applyRaceResultToProfile(
  profile: PlayerProfile,
  params: {
    finished: boolean;
    won: boolean;
    starsCollected: number;
    difficulty: DifficultyId;
    stageId: StageId;
    finishMs?: number;
  }
): { profile: PlayerProfile; summary: RaceRewardSummary } {
  const key = `${params.stageId}_${params.difficulty}`;
  const prevBest = profile.bestTimes[key];
  const { coinsEarned, xpEarned, isNewBest } = computeRaceRewards({
    ...params,
    previousBestMs: prevBest,
  });
  const oldLevel = getLevelInfo(profile.xp).level;
  const nextXp = profile.xp + xpEarned;
  const newLevel = getLevelInfo(nextXp).level;
  const nextBestTimes = { ...profile.bestTimes };
  if (isNewBest && params.finishMs && params.finishMs > 0) {
    nextBestTimes[key] = params.finishMs;
  }
  return {
    profile: {
      ...profile,
      coins: profile.coins + coinsEarned,
      xp: nextXp,
      wins: profile.wins + (params.won ? 1 : 0),
      races: profile.races + 1,
      starsCollected: profile.starsCollected + Math.max(0, params.starsCollected),
      bestTimes: nextBestTimes,
      selectedStageId: params.stageId,
    },
    summary: {
      coinsEarned,
      xpEarned,
      newLevel,
      leveledUp: newLevel > oldLevel,
      isNewBest,
    },
  };
}

function getLocalDayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyRewardStatus(profile: PlayerProfile, now = new Date()): {
  canClaim: boolean;
  todayKey: string;
  nextStreakDay: number; // 1..7
  rewardCoins: number;
} {
  const todayKey = getLocalDayKey(now);
  const canClaim = profile.lastDailyClaimDay !== todayKey;
  const currentStreak = Math.max(0, Math.min(7, profile.dailyStreak ?? 0));
  let nextStreakDay = 1;
  if (canClaim) {
    if (profile.lastDailyClaimDay) {
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const yKey = getLocalDayKey(yesterday);
      nextStreakDay = profile.lastDailyClaimDay === yKey ? ((currentStreak % 7) + 1) : 1;
    } else {
      nextStreakDay = 1;
    }
  } else {
    nextStreakDay = Math.max(1, currentStreak);
  }
  const rewardCoins = DAILY_STREAK_COINS[nextStreakDay - 1] ?? DAILY_STREAK_COINS[0];
  return { canClaim, todayKey, nextStreakDay, rewardCoins };
}

export function claimDailyReward(
  profile: PlayerProfile,
  now = new Date()
): { ok: boolean; profile: PlayerProfile; coinsEarned: number; streakDay: number } {
  const status = getDailyRewardStatus(profile, now);
  if (!status.canClaim) {
    return { ok: false, profile, coinsEarned: 0, streakDay: status.nextStreakDay };
  }
  return {
    ok: true,
    coinsEarned: status.rewardCoins,
    streakDay: status.nextStreakDay,
    profile: {
      ...profile,
      coins: profile.coins + status.rewardCoins,
      xp: profile.xp + 30,
      lastDailyClaimDay: status.todayKey,
      dailyStreak: status.nextStreakDay,
    },
  };
}

export function getClaimableRewardCount(profile: PlayerProfile, now = new Date()): number {
  let count = getDailyRewardStatus(profile, now).canClaim ? 1 : 0;
  const claimed = new Set(profile.claimedMilestones ?? []);
  for (const m of MILESTONE_REWARDS) {
    if (!claimed.has(m.id) && m.getProgress(profile) >= m.target) count++;
  }
  return count;
}

export function claimMilestoneReward(
  profile: PlayerProfile,
  milestoneId: string
): { ok: boolean; profile: PlayerProfile; coinsEarned: number; xpEarned: number } {
  const def = MILESTONE_REWARDS.find((m) => m.id === milestoneId);
  if (!def) return { ok: false, profile, coinsEarned: 0, xpEarned: 0 };
  const claimed = profile.claimedMilestones ?? [];
  if (claimed.includes(milestoneId)) {
    return { ok: false, profile, coinsEarned: 0, xpEarned: 0 };
  }
  if (def.getProgress(profile) < def.target) {
    return { ok: false, profile, coinsEarned: 0, xpEarned: 0 };
  }
  return {
    ok: true,
    coinsEarned: def.coins,
    xpEarned: def.xp,
    profile: {
      ...profile,
      coins: profile.coins + def.coins,
      xp: profile.xp + def.xp,
      claimedMilestones: [...claimed, milestoneId],
    },
  };
}

