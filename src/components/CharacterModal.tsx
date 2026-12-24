import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Crown,
  Footprints,
  Glasses,
  Lock,
  Palette,
  RotateCcw,
  RotateCw,
  Shirt,
  Shuffle,
  Sparkles,
  Trophy,
  Undo2,
  User,
  VenetianMask,
  ZoomIn,
  ZoomOut,
  ShoppingBag,
  ChevronDown,
  Save,
  HardHat,
} from 'lucide-react';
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
  type CharacterAppearance,
  type ItemRarity,
  type PlayerAnimState,
} from '../game/types.ts';
import {
  SHOP_ITEMS,
  applyItemToAppearance,
  getShopItem,
  isItemOwned,
  type PlayerProfile,
  type ShopCategory,
  type ShopItem,
} from '../game/profile.ts';
import { CharacterPreview3D, type CameraPresetId } from './CharacterPreview3D.tsx';

interface CharacterModalProps {
  profile: PlayerProfile;
  profiles: PlayerProfile[];
  initialTab?: ShopCategory;
  initialUnownedOnly?: boolean;
  onSave: (appearance: CharacterAppearance, playerName: string) => void;
  onBuyItem: (category: ShopCategory, itemId: string) => { ok: boolean; error?: string };
  onSwitchProfile: (profileId: string) => void;
  onClose: () => void;
}

const TABS: {
  id: ShopCategory;
  label: string;
  icon: typeof Palette;
  camera: CameraPresetId;
  anim?: PlayerAnimState;
}[] = [
  { id: 'color', label: 'الألوان', icon: Palette, camera: 'full', anim: 'idle' },
  { id: 'outfit', label: 'الأزياء', icon: Shirt, camera: 'full', anim: 'idle' },
  { id: 'hat', label: 'القبعات', icon: HardHat, camera: 'head', anim: 'idle' },
  { id: 'mask', label: 'الأقنعة', icon: VenetianMask, camera: 'head', anim: 'idle' },
  { id: 'glasses', label: 'النظارات', icon: Glasses, camera: 'head', anim: 'idle' },
  { id: 'accessory', label: 'الإكسسوار', icon: Crown, camera: 'back', anim: 'idle' },
  { id: 'shoeStyle', label: 'الأحذية', icon: Footprints, camera: 'shoes', anim: 'idle' },
  { id: 'emote', label: 'الرقصات', icon: Sparkles, camera: 'celebrate', anim: 'emote' },
  { id: 'victoryPose', label: 'الانتصار', icon: Trophy, camera: 'celebrate', anim: 'victory' },
];

const CAMERA_BUTTONS: { id: CameraPresetId; label: string }[] = [
  { id: 'full', label: 'كامل' },
  { id: 'head', label: 'وجه' },
  { id: 'back', label: 'ظهر' },
  { id: 'shoes', label: 'حذاء' },
  { id: 'celebrate', label: 'احتفال' },
];

const ANIM_BUTTONS: { id: PlayerAnimState; label: string }[] = [
  { id: 'idle', label: 'وقوف' },
  { id: 'run', label: 'جري' },
  { id: 'jump', label: 'قفز' },
  { id: 'emote', label: 'رقصة' },
  { id: 'victory', label: 'انتصار' },
];

const RARITY_FILTERS: { id: 'all' | ItemRarity; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'common', label: 'عادي' },
  { id: 'rare', label: 'نادر' },
  { id: 'legendary', label: 'أسطوري' },
];

const RARITY_META: Record<
  ItemRarity,
  { label: string; badge: string; cardBorder: string; activeBorder: string }
> = {
  common: {
    label: 'عادي',
    badge: 'bg-slate-700/95 text-slate-100 border-slate-400/50',
    cardBorder: 'border-slate-700/90 hover:border-slate-500',
    activeBorder: 'border-sky-300 bg-[#172f66]',
  },
  rare: {
    label: 'نادر',
    badge: 'bg-sky-900/95 text-sky-200 border-sky-400/70',
    cardBorder: 'border-sky-500/45 hover:border-sky-400/80',
    activeBorder: 'border-sky-300 bg-[#0c3a6e]',
  },
  legendary: {
    label: 'أسطوري',
    badge: 'bg-amber-900/95 text-amber-200 border-amber-400/80',
    cardBorder: 'border-amber-500/55 hover:border-amber-300',
    activeBorder: 'border-amber-300 bg-[#3b1d5e]',
  },
};

function getFieldValue(ap: CharacterAppearance, cat: ShopCategory): string {
  switch (cat) {
    case 'color':
      return ap.colorId;
    case 'outfit':
      return ap.outfit;
    case 'hat':
      return ap.hat ?? 'none';
    case 'mask':
      return ap.mask ?? 'none';
    case 'glasses':
      return ap.glasses ?? 'none';
    case 'accessory':
      return ap.accessory;
    case 'shoeStyle':
      return ap.shoeStyle ?? 'classic';
    case 'emote':
      return ap.emote ?? 'victory_hop';
    case 'victoryPose':
      return ap.victoryPose ?? 'champion_cheer';
  }
}

function appearancesEqual(a: CharacterAppearance, b: CharacterAppearance): boolean {
  const sa = sanitizeAppearance(a);
  const sb = sanitizeAppearance(b);
  return (
    sa.colorId === sb.colorId &&
    sa.outfit === sb.outfit &&
    sa.accessory === sb.accessory &&
    sa.hat === sb.hat &&
    sa.mask === sb.mask &&
    sa.glasses === sb.glasses &&
    sa.shoeStyle === sb.shoeStyle &&
    sa.emote === sb.emote &&
    sa.victoryPose === sb.victoryPose
  );
}

interface CatalogEntry {
  id: string;
  nameAr: string;
  swatch?: string;
  swatch2?: string;
  shopMeta?: ShopItem;
}

function buildCategoryEntries(cat: ShopCategory): CatalogEntry[] {
  const attach = (id: string, nameAr: string, swatch?: string, swatch2?: string): CatalogEntry => ({
    id,
    nameAr,
    swatch,
    swatch2,
    shopMeta: getShopItem(cat, id),
  });
  switch (cat) {
    case 'color':
      return CHARACTER_COLORS.map((c) => attach(c.id, c.nameAr, c.primaryColor, c.secondaryColor));
    case 'outfit':
      return CHARACTER_OUTFITS.map((x) => attach(x.id, x.nameAr));
    case 'hat':
      return CHARACTER_HATS.map((x) => attach(x.id, x.nameAr));
    case 'mask':
      return CHARACTER_MASKS.map((x) => attach(x.id, x.nameAr));
    case 'glasses':
      return CHARACTER_GLASSES.map((x) => attach(x.id, x.nameAr));
    case 'accessory':
      return CHARACTER_ACCESSORIES.map((x) => attach(x.id, x.nameAr));
    case 'shoeStyle':
      return CHARACTER_SHOES.map((x) => attach(x.id, x.nameAr));
    case 'emote':
      return CHARACTER_EMOTES.map((x) => attach(x.id, x.nameAr));
    case 'victoryPose':
      return CHARACTER_VICTORY_POSES.map((x) => attach(x.id, x.nameAr));
  }
}

export function CharacterModal({
  profile,
  profiles,
  initialTab = 'color',
  initialUnownedOnly = false,
  onSave,
  onBuyItem,
  onSwitchProfile,
  onClose,
}: CharacterModalProps) {
  const [draft, setDraft] = useState<CharacterAppearance>(() =>
    sanitizeAppearance(profile.appearance)
  );
  const [history, setHistory] = useState<CharacterAppearance[]>([]);
  const [name, setName] = useState(profile.name);
  const [tab, setTab] = useState<ShopCategory>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'all' | ItemRarity>('all');
  const [onlyUnowned, setOnlyUnowned] = useState(initialUnownedOnly);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>(() => {
    return TABS.find((t) => t.id === initialTab)?.camera ?? 'full';
  });
  const [presetSeq, setPresetSeq] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [zoomSignal, setZoomSignal] = useState<{ delta: number; seq: number }>({ delta: 0, seq: 0 });
  const [previewAnim, setPreviewAnim] = useState<PlayerAnimState>(() => {
    return TABS.find((t) => t.id === initialTab)?.anim ?? 'idle';
  });
  const [flashPulseSeq, setFlashPulseSeq] = useState(0);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'info' | 'err'; text: string } | null>(
    null
  );
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const lastProfileIdRef = useRef<string>(profile.id);
  const itemsScrollRef = useRef<HTMLDivElement | null>(null);

  // Sync draft when player switches to another saved profile
  useEffect(() => {
    if (profile.id !== lastProfileIdRef.current) {
      lastProfileIdRef.current = profile.id;
      setDraft(sanitizeAppearance(profile.appearance));
      setName(profile.name);
      setHistory([]);
      setFeedback({ kind: 'info', text: `تم التبديل إلى ملف "${profile.name}"` });
      setConfirmExit(false);
      setFlashPulseSeq((s) => s + 1);
    }
  }, [profile]);

  const rawEntries = useMemo(() => buildCategoryEntries(tab), [tab]);
  const visibleEntries = useMemo(() => {
    return rawEntries.filter((entry) => {
      const rarity = entry.shopMeta?.rarity ?? 'common';
      if (rarityFilter !== 'all' && rarity !== rarityFilter) return false;
      if (onlyUnowned && isItemOwned(profile, tab, entry.id)) return false;
      return true;
    });
  }, [rawEntries, rarityFilter, onlyUnowned, profile, tab]);

  const currentVal = getFieldValue(draft, tab);
  const currentOwned = isItemOwned(profile, tab, currentVal);
  const currentShopItem = getShopItem(tab, currentVal);
  const currentRarity: ItemRarity = currentShopItem?.rarity ?? 'common';
  const canAffordCurrent = currentShopItem ? profile.coins >= currentShopItem.price : false;

  const totalOwnedCount = useMemo(() => {
    return SHOP_ITEMS.filter((i) => i.price > 0 && isItemOwned(profile, i.category, i.itemId)).length;
  }, [profile]);
  const totalPaidCount = useMemo(() => SHOP_ITEMS.filter((i) => i.price > 0).length, []);

  const hasUnsavedChanges =
    !appearancesEqual(draft, profile.appearance) ||
    (name.trim() || 'بطل السباق') !== (profile.name.trim() || 'بطل السباق');

  const canSaveAllDraft =
    isItemOwned(profile, 'color', draft.colorId) &&
    isItemOwned(profile, 'outfit', draft.outfit) &&
    isItemOwned(profile, 'hat', draft.hat ?? 'none') &&
    isItemOwned(profile, 'mask', draft.mask ?? 'none') &&
    isItemOwned(profile, 'glasses', draft.glasses ?? 'none') &&
    isItemOwned(profile, 'accessory', draft.accessory) &&
    isItemOwned(profile, 'shoeStyle', draft.shoeStyle ?? 'classic') &&
    isItemOwned(profile, 'emote', draft.emote ?? 'victory_hop') &&
    isItemOwned(profile, 'victoryPose', draft.victoryPose ?? 'champion_cheer');

  const handleSelectTab = (nextTab: ShopCategory) => {
    setTab(nextTab);
    setFeedback(null);
    const meta = TABS.find((t) => t.id === nextTab);
    if (meta) {
      setCameraPreset(meta.camera);
      setPresetSeq((s) => s + 1);
      if (meta.anim) setPreviewAnim(meta.anim);
    }
    itemsScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pushDraft = (next: CharacterAppearance) => {
    if (appearancesEqual(next, draft)) return;
    setHistory((prev) => [...prev.slice(-19), draft]);
    setDraft(next);
  };

  const handlePickItem = (itemId: string) => {
    setFeedback(null);
    const nextDraft = applyItemToAppearance(draft, tab, itemId);
    pushDraft(nextDraft);
    if (tab === 'emote') setPreviewAnim('emote');
    else if (tab === 'victoryPose') setPreviewAnim('victory');

    const owned = isItemOwned(profile, tab, itemId);
    const item = getShopItem(tab, itemId);
    if (!owned && item) {
      setFeedback({
        kind: 'info',
        text: `معاينة "${item.nameAr}" — متاح للشراء بـ ${item.price} عملة`,
      });
    } else if (item && item.rarity === 'legendary') {
      setFlashPulseSeq((s) => s + 1);
    }
  };

  const handleBuyCurrent = () => {
    if (!currentShopItem) return;
    const res = onBuyItem(tab, currentVal);
    if (res.ok) {
      setFeedback({ kind: 'ok', text: `تم شراء وتجهيز "${currentShopItem.nameAr}" بنجاح!` });
      setFlashPulseSeq((s) => s + 1);
      setPreviewAnim(tab === 'emote' ? 'emote' : 'victory');
      setDraft((prev) => applyItemToAppearance(prev, tab, currentVal));
    } else {
      setFeedback({
        kind: 'err',
        text: res.error ?? 'العملات الذهبية غير كافية. العب السباقات لكسب المزيد!',
      });
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setDraft(previous);
    setFeedback({ kind: 'info', text: 'تم التراجع عن آخر تعديل' });
  };

  const handleRevert = () => {
    setHistory([]);
    setDraft(sanitizeAppearance(profile.appearance));
    setName(profile.name);
    setFeedback({ kind: 'info', text: 'تمت إعادة المظهر المحفوظ' });
  };

  const handleRandomize = () => {
    const pickOwned = (cat: ShopCategory, fallback: string) => {
      const ownedList = buildCategoryEntries(cat).filter((e) => isItemOwned(profile, cat, e.id));
      if (ownedList.length === 0) return fallback;
      const nonEmpty = ownedList.filter((e) => e.id !== 'none');
      const pool = nonEmpty.length > 0 && Math.random() > 0.25 ? nonEmpty : ownedList;
      return pool[Math.floor(Math.random() * pool.length)].id;
    };
    const next: CharacterAppearance = sanitizeAppearance({
      colorId: pickOwned('color', draft.colorId),
      outfit: pickOwned('outfit', draft.outfit) as CharacterAppearance['outfit'],
      hat: pickOwned('hat', 'none') as CharacterAppearance['hat'],
      mask: pickOwned('mask', 'none') as CharacterAppearance['mask'],
      glasses: pickOwned('glasses', 'none') as CharacterAppearance['glasses'],
      accessory: pickOwned('accessory', 'none') as CharacterAppearance['accessory'],
      shoeStyle: pickOwned('shoeStyle', 'classic') as CharacterAppearance['shoeStyle'],
      emote: pickOwned('emote', 'victory_hop') as CharacterAppearance['emote'],
      victoryPose: pickOwned('victoryPose', 'champion_cheer') as CharacterAppearance['victoryPose'],
    });
    pushDraft(next);
    setFlashPulseSeq((s) => s + 1);
    setPreviewAnim('victory');
    setFeedback({ kind: 'ok', text: 'تم اختيار إطلالة عشوائية من عناصرك المملوكة!' });
  };

  const commitSave = (closeAfter: boolean) => {
    const cleanName = name.trim().slice(0, 18) || 'بطل السباق';
    const safeAppearance: CharacterAppearance = sanitizeAppearance({
      colorId: isItemOwned(profile, 'color', draft.colorId)
        ? draft.colorId
        : profile.appearance.colorId,
      outfit: isItemOwned(profile, 'outfit', draft.outfit)
        ? draft.outfit
        : profile.appearance.outfit,
      hat: isItemOwned(profile, 'hat', draft.hat ?? 'none') ? draft.hat : profile.appearance.hat,
      mask: isItemOwned(profile, 'mask', draft.mask ?? 'none')
        ? draft.mask
        : profile.appearance.mask,
      glasses: isItemOwned(profile, 'glasses', draft.glasses ?? 'none')
        ? draft.glasses
        : profile.appearance.glasses,
      accessory: isItemOwned(profile, 'accessory', draft.accessory)
        ? draft.accessory
        : profile.appearance.accessory,
      shoeStyle: isItemOwned(profile, 'shoeStyle', draft.shoeStyle ?? 'classic')
        ? draft.shoeStyle
        : profile.appearance.shoeStyle,
      emote: isItemOwned(profile, 'emote', draft.emote ?? 'victory_hop')
        ? draft.emote
        : profile.appearance.emote,
      victoryPose: isItemOwned(profile, 'victoryPose', draft.victoryPose ?? 'champion_cheer')
        ? draft.victoryPose
        : profile.appearance.victoryPose,
    });
    onSave(safeAppearance, cleanName);
    setDraft(safeAppearance);
    setName(cleanName);
    setHistory([]);
    setFlashPulseSeq((s) => s + 1);
    setPreviewAnim('victory');
    setFeedback({
      kind: 'ok',
      text: canSaveAllDraft
        ? 'تم حفظ المظهر ومزامنته مع اللاعبين!'
        : 'تم حفظ العناصر المملوكة ومزامنتها!',
    });
    setConfirmExit(false);
    if (closeAfter) {
      onClose();
    }
  };

  const handleRequestClose = () => {
    if (hasUnsavedChanges) {
      setConfirmExit(true);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="modal-backdrop absolute inset-0 z-40 flex flex-col overflow-hidden bg-[#060b1d] text-white"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* Top Studio Bar */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0b1633] border-b border-amber-400/25 shrink-0">
        {/* Right (RTL start): Back + Name + Profile switch */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleRequestClose}
            className="btn-arena flex items-center gap-1 px-2.5 h-9 rounded-xl bg-slate-800 border border-slate-600 text-slate-100 text-xs font-extrabold whitespace-nowrap shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>

          <input
            type="text"
            aria-label="اسم اللاعب"
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم البطل..."
            className="h-9 w-28 sm:w-36 rounded-xl bg-[#071026] border border-slate-600 px-2.5 text-xs font-bold text-white focus:outline-none focus:border-amber-400"
          />

          {profiles.length > 1 && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowProfileMenu((v) => !v)}
                className="btn-arena flex items-center gap-1 h-9 px-2 rounded-xl bg-[#14224a] border border-sky-400/40 text-sky-200 text-xs font-bold whitespace-nowrap"
                title="تبديل ملف اللاعب"
              >
                <User className="w-3.5 h-3.5" />
                <ChevronDown className="w-3 h-3" />
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 top-10 z-50 w-44 rounded-2xl bg-[#0b1633] border border-amber-400/45 shadow-2xl p-1.5 space-y-1">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (p.id !== profile.id) onSwitchProfile(p.id);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold ${
                        p.id === profile.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#14224a] text-slate-200 hover:bg-[#1e3369]'
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="text-[10px] text-amber-300 tabular-nums shrink-0">
                        {p.coins}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center: Title */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <h2 className="font-display text-base font-extrabold text-white whitespace-nowrap">
            استوديو البطل
          </h2>
          <span className="text-[11px] font-bold text-slate-300 tabular-nums">
            ({totalOwnedCount}/{totalPaidCount})
          </span>
        </div>

        {/* Left (RTL end): Randomize + Coins */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRandomize}
            className="btn-arena flex items-center gap-1 h-9 px-2.5 rounded-xl bg-violet-700 border border-violet-400/60 text-white text-xs font-extrabold whitespace-nowrap"
            title="اختيار مظهر عشوائي من عناصرك المملوكة"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">عشوائي</span>
          </button>

          <div className="flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-[#071026] border border-amber-400/70 text-amber-300 text-xs font-extrabold tabular-nums">
            <Coins className="w-4 h-4" />
            <span>{profile.coins}</span>
          </div>
        </div>
      </header>

      {/* Main Landscape 3-Column Studio Body */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Right Column (RTL start): 9 Category Tabs */}
        <nav
          aria-label="فئات تخصيص الشخصية"
          className="relative z-10 menu-scroll w-[96px] sm:w-[126px] shrink-0 bg-[#0b1633]/95 border-l border-slate-700/80 p-1.5 flex flex-col gap-1"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTab(t.id)}
                className={`btn-arena flex items-center gap-1.5 px-2 min-h-[36px] rounded-xl text-right text-[11px] sm:text-xs font-extrabold border whitespace-nowrap ${
                  active
                    ? 'bg-[#2563eb] text-white border-sky-300 shadow-[0_2px_0_#1e3a8a]'
                    : 'bg-[#101c3d] text-slate-300 border-slate-700/80 hover:border-slate-500'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Center Unobstructed 3D Hero Pedestal Stage */}
        <main className="relative flex-1 min-w-0 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 relative">
            <CharacterPreview3D
              appearance={draft}
              animState={previewAnim}
              studioMode
              cameraPreset={cameraPreset}
              presetSeq={presetSeq}
              rarityGlow={currentRarity}
              autoSpin={autoSpin}
              onAutoSpinChange={setAutoSpin}
              zoomSignal={zoomSignal}
              flashPulseSeq={flashPulseSeq}
              playerName={name}
            />

            {/* Floating Rarity Label (top center of pedestal) */}
            <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              <span
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold border ${
                  RARITY_META[currentRarity].badge
                }`}
              >
                {RARITY_META[currentRarity].label}
              </span>
              {currentShopItem && !currentOwned && (
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-[#0b1633]/92 border border-amber-400/70 text-amber-300 tabular-nums">
                  معاينة · {currentShopItem.price} عملة
                </span>
              )}
            </div>

            {/* Camera Controls Strip (bottom of 3D stage, solid translucent bg, zero backdrop-blur) */}
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-1 flex-wrap pointer-events-none">
              <div className="pointer-events-auto flex items-center gap-1 bg-[#0b1633]/92 border border-slate-700 rounded-xl p-1">
                {CAMERA_BUTTONS.map((cam) => {
                  const active = cameraPreset === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => {
                        setCameraPreset(cam.id);
                        setPresetSeq((s) => s + 1);
                      }}
                      className={`px-2 h-7 rounded-lg text-[10px] sm:text-[11px] font-extrabold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-sky-500 text-[#060b1d]'
                          : 'text-slate-300 hover:bg-slate-700/70'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>

              <div className="pointer-events-auto flex items-center gap-1 bg-[#0b1633]/92 border border-slate-700 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setZoomSignal((prev) => ({ delta: -0.45, seq: prev.seq + 1 }))}
                  aria-label="تكبير"
                  className="w-7 h-7 rounded-lg text-white hover:bg-slate-700/70 flex items-center justify-center"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomSignal((prev) => ({ delta: 0.45, seq: prev.seq + 1 }))}
                  aria-label="تصغير"
                  className="w-7 h-7 rounded-lg text-white hover:bg-slate-700/70 flex items-center justify-center"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoSpin((v) => !v)}
                  aria-label={autoSpin ? 'إيقاف الدوران التلقائي' : 'تشغيل الدوران التلقائي'}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    autoSpin ? 'bg-amber-400 text-[#0b1633]' : 'text-amber-300 hover:bg-slate-700/70'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* Left Column (RTL end): Rarity Filter + Items Grid + Selected Item Card */}
        <aside className="relative z-10 w-[210px] sm:w-[258px] lg:w-[290px] shrink-0 bg-[#0b1633]/95 border-r border-slate-700/80 flex flex-col min-h-0">
          {/* Rarity Filter + Store Toggle */}
          <div className="p-2 border-b border-slate-800 space-y-1.5 shrink-0">
            <div className="grid grid-cols-4 gap-1">
              {RARITY_FILTERS.map((rf) => {
                const active = rarityFilter === rf.id;
                const activeStyle =
                  rf.id === 'legendary'
                    ? 'bg-amber-500 text-[#0b1633] border-amber-200'
                    : rf.id === 'rare'
                    ? 'bg-sky-500 text-[#060b1d] border-sky-200'
                    : rf.id === 'common'
                    ? 'bg-slate-500 text-white border-slate-300'
                    : 'bg-blue-600 text-white border-sky-300';
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setRarityFilter(rf.id)}
                    className={`h-7 rounded-lg text-[10px] font-extrabold border whitespace-nowrap ${
                      active
                        ? activeStyle
                        : 'bg-[#071026] text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOnlyUnowned((v) => !v)}
              className={`w-full h-7 rounded-lg flex items-center justify-center gap-1 text-[10px] font-extrabold border ${
                onlyUnowned
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
                  : 'bg-[#071026] text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>{onlyUnowned ? 'عرض غير المملوك فقط (نشط)' : 'تصفية: المتاح للشراء فقط'}</span>
            </button>
          </div>

          {/* Items Grid */}
          <div ref={itemsScrollRef} className="menu-scroll flex-1 min-h-0 p-2">
            {visibleEntries.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2 p-3">
                <p className="text-xs text-slate-300 font-bold">
                  لا توجد عناصر تطابق التصفية الحالية.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRarityFilter('all');
                    setOnlyUnowned(false);
                  }}
                  className="btn-arena px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold border border-sky-300/60"
                >
                  عرض الكل
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {visibleEntries.map((entry) => {
                  const owned = isItemOwned(profile, tab, entry.id);
                  const active = currentVal === entry.id;
                  const rarity: ItemRarity = entry.shopMeta?.rarity ?? 'common';
                  const meta = RARITY_META[rarity];
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handlePickItem(entry.id)}
                      className={`btn-arena relative flex flex-col justify-between gap-1.5 p-2 rounded-xl border-2 text-right min-h-[58px] ${
                        active ? meta.activeBorder : `bg-[#071026] ${meta.cardBorder}`
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 w-full">
                        {entry.swatch ? (
                          <span
                            className="w-5 h-5 rounded-full shrink-0 border-2 border-white/80"
                            style={{
                              background: `linear-gradient(135deg, ${entry.swatch} 55%, ${entry.swatch2} 55%)`,
                            }}
                          />
                        ) : (
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${meta.badge}`}>
                            {meta.label}
                          </span>
                        )}
                        {!owned ? (
                          <span className="flex items-center gap-0.5 text-[10px] font-extrabold text-amber-300 tabular-nums shrink-0">
                            <Lock className="w-2.5 h-2.5" />
                            {entry.shopMeta?.price ?? 0}
                          </span>
                        ) : active ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : null}
                      </div>
                      <span className="text-[11px] font-bold text-white leading-tight truncate w-full">
                        {entry.nameAr}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Item Detail + Buy CTA */}
          <div className="p-2 border-t border-slate-800 bg-[#071026] space-y-1.5 shrink-0">
            {currentShopItem && (
              <div className="flex items-start justify-between gap-1.5">
                <div className="min-w-0">
                  <div className="font-display text-xs font-extrabold text-white truncate">
                    {currentShopItem.nameAr}
                  </div>
                  <p className="text-[10px] text-slate-300 leading-snug line-clamp-2">
                    {currentShopItem.descriptionAr}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${
                    RARITY_META[currentRarity].badge
                  }`}
                >
                  {RARITY_META[currentRarity].label}
                </span>
              </div>
            )}

            {feedback && (
              <div
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : feedback.kind === 'err'
                    ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                    : 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {!currentOwned && currentShopItem && (
              <button
                type="button"
                disabled={!canAffordCurrent}
                onClick={handleBuyCurrent}
                className={`btn-arena w-full h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs font-display font-extrabold border-2 ${
                  canAffordCurrent
                    ? 'bg-[#d97706] border-[#78350f] text-white shadow-[0_3px_0_#78350f]'
                    : 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                }`}
              >
                {canAffordCurrent ? <Coins className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span className="tabular-nums">
                  {canAffordCurrent
                    ? `شراء (${currentShopItem.price}) وتجهيز`
                    : `تحتاج ${currentShopItem.price - profile.coins} عملة`}
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom Bar: 5 Live Animation Tests + Undo / Revert / Save */}
      <footer className="relative z-20 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#0b1633] border-t border-amber-400/25 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden lg:inline text-[11px] font-bold text-slate-400 ml-1">
            تجربة:
          </span>
          {ANIM_BUTTONS.map((ab) => {
            const active = previewAnim === ab.id;
            return (
              <button
                key={ab.id}
                type="button"
                onClick={() => setPreviewAnim(ab.id)}
                className={`btn-arena px-2.5 h-9 rounded-xl text-[11px] font-extrabold border whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-[#0b1633] border-amber-200'
                    : 'bg-[#101c3d] text-slate-200 border-slate-700 hover:border-slate-500'
                }`}
              >
                {ab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            className="btn-arena flex items-center gap-1 px-2.5 h-9 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 text-[11px] font-extrabold disabled:opacity-40 whitespace-nowrap"
            title="تراجع عن آخر تعديل"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تراجع</span>
          </button>

          <button
            type="button"
            disabled={!hasUnsavedChanges}
            onClick={handleRevert}
            className="btn-arena flex items-center gap-1 px-2.5 h-9 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 text-[11px] font-extrabold disabled:opacity-40 whitespace-nowrap"
            title="إلغاء التغييرات والعودة للمظهر المحفوظ"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">إلغاء</span>
          </button>

          <button
            type="button"
            onClick={() => commitSave(false)}
            className="btn-arena flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#059669] border-2 border-[#022c22] text-white font-display text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#022c22] whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{canSaveAllDraft ? 'حفظ وتطبيق' : 'حفظ المملوك فقط'}</span>
          </button>
        </div>
      </footer>

      {/* Unsaved Changes Confirmation Strip */}
      {confirmExit && (
        <div className="absolute inset-x-0 bottom-14 z-50 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 flex-wrap px-3.5 py-2.5 rounded-2xl bg-[#101c3d] border-2 border-amber-400/80 shadow-2xl">
            <span className="text-xs font-extrabold text-white">
              لديك تغييرات غير محفوظة على البطل!
            </span>
            <button
              type="button"
              onClick={() => commitSave(true)}
              className="btn-arena px-3 h-8 rounded-lg bg-[#059669] text-white text-xs font-extrabold border border-emerald-300/60"
            >
              حفظ والخروج
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-arena px-3 h-8 rounded-lg bg-rose-700 text-white text-xs font-extrabold border border-rose-400/60"
            >
              تجاهل والخروج
            </button>
            <button
              type="button"
              onClick={() => setConfirmExit(false)}
              className="btn-arena px-3 h-8 rounded-lg bg-slate-700 text-slate-100 text-xs font-extrabold border border-slate-500"
            >
              البقاء
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
