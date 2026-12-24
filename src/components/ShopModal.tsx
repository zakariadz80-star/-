import { useMemo, useState } from 'react';
import { X, Coins, Check, Lock, Sparkles, ShoppingBag, Palette } from 'lucide-react';
import { CHARACTER_COLORS, sanitizeAppearance } from '../game/types.ts';
import {
  SHOP_ITEMS,
  applyItemToAppearance,
  isItemOwned,
  type PlayerProfile,
  type ShopCategory,
  type ShopItem,
} from '../game/profile.ts';
import { CharacterPreview3D } from './CharacterPreview3D.tsx';

interface ShopModalProps {
  profile: PlayerProfile;
  onBuyOrEquip: (category: ShopCategory, itemId: string) => { ok: boolean; error?: string };
  onOpenCharacter: () => void;
  onClose: () => void;
}

const CATEGORY_TABS: { id: 'all' | ShopCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'outfit', label: 'الملابس' },
  { id: 'hat', label: 'القبعات' },
  { id: 'mask', label: 'الأقنعة' },
  { id: 'glasses', label: 'النظارات' },
  { id: 'accessory', label: 'الزينة' },
  { id: 'shoeStyle', label: 'الأحذية' },
  { id: 'color', label: 'الألوان' },
  { id: 'emote', label: 'الرقصات' },
  { id: 'victoryPose', label: 'الانتصار' },
];

const RARITY_META: Record<
  ShopItem['rarity'],
  { label: string; badgeClass: string; borderClass: string }
> = {
  common: {
    label: 'عادي',
    badgeClass: 'bg-slate-700 text-slate-200 border-slate-500/50',
    borderClass: 'border-slate-700',
  },
  rare: {
    label: 'نادر',
    badgeClass: 'bg-sky-900/90 text-sky-200 border-sky-400/60',
    borderClass: 'border-sky-500/50',
  },
  legendary: {
    label: 'أسطوري',
    badgeClass: 'bg-purple-900/90 text-amber-200 border-amber-400/70',
    borderClass: 'border-amber-400/60',
  },
};

function isEquipped(profile: PlayerProfile, item: ShopItem): boolean {
  const ap = sanitizeAppearance(profile.appearance);
  switch (item.category) {
    case 'color':
      return ap.colorId === item.itemId;
    case 'outfit':
      return ap.outfit === item.itemId;
    case 'hat':
      return (ap.hat ?? 'none') === item.itemId;
    case 'mask':
      return (ap.mask ?? 'none') === item.itemId;
    case 'glasses':
      return (ap.glasses ?? 'none') === item.itemId;
    case 'accessory':
      return ap.accessory === item.itemId;
    case 'shoeStyle':
      return (ap.shoeStyle ?? 'classic') === item.itemId;
    case 'emote':
      return (ap.emote ?? 'victory_hop') === item.itemId;
    case 'victoryPose':
      return (ap.victoryPose ?? 'champion_cheer') === item.itemId;
  }
}

export function ShopModal({ profile, onBuyOrEquip, onOpenCharacter, onClose }: ShopModalProps) {
  const [category, setCategory] = useState<'all' | ShopCategory>('all');
  const [onlyPurchasable, setOnlyPurchasable] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ShopItem>(() => {
    return (
      SHOP_ITEMS.find((i) => i.price > 0 && !isItemOwned(profile, i.category, i.itemId)) ??
      SHOP_ITEMS.find((i) => i.price > 0) ??
      SHOP_ITEMS[0]
    );
  });
  const [previewEmote, setPreviewEmote] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const visibleItems = useMemo(() => {
    return SHOP_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (onlyPurchasable && item.price <= 0) return false;
      return true;
    }).sort((a, b) => {
      const ownedA = isItemOwned(profile, a.category, a.itemId) ? 1 : 0;
      const ownedB = isItemOwned(profile, b.category, b.itemId) ? 1 : 0;
      if (ownedA !== ownedB) return ownedA - ownedB;
      return a.price - b.price;
    });
  }, [category, onlyPurchasable, profile]);

  const previewAppearance = useMemo(() => {
    return applyItemToAppearance(profile.appearance, selectedItem.category, selectedItem.itemId);
  }, [profile.appearance, selectedItem]);

  const selectedOwned = isItemOwned(profile, selectedItem.category, selectedItem.itemId);
  const selectedEquipped = isEquipped(profile, selectedItem);
  const canAfford = profile.coins >= selectedItem.price;
  const paidOwnedCount = SHOP_ITEMS.filter(
    (i) => i.price > 0 && isItemOwned(profile, i.category, i.itemId)
  ).length;
  const paidTotalCount = SHOP_ITEMS.filter((i) => i.price > 0).length;

  const handleSelectItem = (item: ShopItem) => {
    setSelectedItem(item);
    setFeedback(null);
    if (item.category === 'emote' || item.category === 'victoryPose') {
      setPreviewEmote(true);
    } else {
      setPreviewEmote(false);
    }
  };

  const handleAction = () => {
    const res = onBuyOrEquip(selectedItem.category, selectedItem.itemId);
    if (res.ok) {
      setFeedback({
        kind: 'ok',
        text: selectedOwned
          ? `تم تجهيز "${selectedItem.nameAr}" على بطلك!`
          : `مبروك! اشتريت "${selectedItem.nameAr}" وتم تجهيزه فوراً.`,
      });
    } else {
      setFeedback({
        kind: 'err',
        text: res.error ?? 'العملات الذهبية غير كافية. العب السباقات واجمع النجوم لكسب المزيد!',
      });
    }
  };

  return (
    <div className="modal-backdrop absolute inset-0 z-40 flex items-center justify-center bg-[#060d20]/84 p-2 sm:p-3">
      <div className="panel-arena modal-card w-full max-w-5xl rounded-3xl p-3 sm:p-5 text-right flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#d97706] border-2 border-[#78350f] flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white leading-tight">
                  متجر الأبطال
                </h2>
                <p className="text-[11px] text-slate-300 font-bold tabular-nums">
                  العناصر المفتوحة: {paidOwnedCount}/{paidTotalCount}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0b1633] border-2 border-amber-400/70 text-amber-300 text-sm font-extrabold tabular-nums">
              <Coins className="w-4 h-4" />
              <span>{profile.coins}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCharacter}
              className="btn-arena flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563eb] text-white font-bold text-xs border border-sky-300/50 whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>تعديل الشخصية</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="btn-arena flex items-center justify-center w-9 h-9 rounded-full bg-slate-800 text-slate-200 border border-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-column content */}
        <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-4 flex-1 min-h-0 overflow-hidden">
          {/* Left: Live 3D Item Preview & Purchase Card */}
          <div className="flex flex-col gap-2.5 min-h-[250px]">
            <div className="flex-1 min-h-[195px]">
              <CharacterPreview3D
                appearance={previewAppearance}
                animState={previewEmote ? 'victory' : 'idle'}
                onTriggerEmote={() => setPreviewEmote((p) => !p)}
              />
            </div>

            <div className="rounded-2xl bg-[#0b1633] border border-slate-700 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-white text-sm truncate">
                    {selectedItem.nameAr}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    {selectedItem.descriptionAr}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-extrabold border ${
                    RARITY_META[selectedItem.rarity].badgeClass
                  }`}
                >
                  {RARITY_META[selectedItem.rarity].label}
                </span>
              </div>

              {feedback && (
                <div
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                    feedback.kind === 'ok'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="button"
                disabled={selectedEquipped || (!selectedOwned && !canAfford)}
                onClick={handleAction}
                className={`btn-arena w-full flex items-center justify-center gap-1.5 py-2.5 rounded-2xl font-display font-extrabold text-sm border-2 ${
                  selectedEquipped
                    ? 'bg-emerald-900/60 border-emerald-500/50 text-emerald-200 cursor-default'
                    : selectedOwned
                    ? 'bg-[#059669] border-[#022c22] text-white shadow-[0_4px_0_#022c22]'
                    : canAfford
                    ? 'bg-[#d97706] border-[#78350f] text-white shadow-[0_4px_0_#78350f]'
                    : 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                }`}
              >
                {selectedEquipped ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>مُجهّز حالياً</span>
                  </>
                ) : selectedOwned ? (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>تجهيز الآن</span>
                  </>
                ) : (
                  <>
                    {canAfford ? <Coins className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    <span className="tabular-nums">
                      {canAfford
                        ? `شراء بـ ${selectedItem.price} عملة`
                        : `تحتاج ${selectedItem.price - profile.coins} عملة إضافية`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Filters & Item Grid */}
          <div className="flex flex-col min-h-0 gap-2.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_TABS.map((t) => {
                  const active = category === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setCategory(t.id);
                        setFeedback(null);
                      }}
                      className={`btn-arena px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border whitespace-nowrap ${
                        active
                          ? 'bg-[#d97706] text-white border-amber-300'
                          : 'bg-[#0b1633] text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setOnlyPurchasable((p) => !p)}
                className={`btn-arena px-2.5 py-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap ${
                  onlyPurchasable
                    ? 'bg-[#1e3a8a] text-sky-200 border-sky-400/50'
                    : 'bg-[#0b1633] text-slate-300 border-slate-700'
                }`}
              >
                {onlyPurchasable ? 'عناصر المتجر فقط' : 'عرض المجانية أيضاً'}
              </button>
            </div>

            <div className="menu-scroll flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 pl-1 pb-1 content-start">
              {visibleItems.map((item) => {
                const owned = isItemOwned(profile, item.category, item.itemId);
                const equipped = isEquipped(profile, item);
                const active = selectedItem.key === item.key;
                const rarity = RARITY_META[item.rarity];
                const colorPreset =
                  item.category === 'color'
                    ? CHARACTER_COLORS.find((c) => c.id === item.itemId)
                    : undefined;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className={`btn-arena relative flex flex-col justify-between gap-2 p-2.5 rounded-2xl border-2 text-right min-h-[86px] ${
                      active
                        ? 'bg-[#1e3a8a] border-[#ffd166]'
                        : `bg-[#0b1633] ${rarity.borderClass} hover:border-slate-400`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold border ${rarity.badgeClass}`}
                      >
                        {rarity.label}
                      </span>
                      {equipped ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : owned ? (
                        <span className="text-[10px] font-bold text-emerald-300">مملوك</span>
                      ) : (
                        <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                      {colorPreset && (
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border border-white/80"
                          style={{
                            background: `linear-gradient(135deg, ${colorPreset.primaryColor} 55%, ${colorPreset.secondaryColor} 55%)`,
                          }}
                        />
                      )}
                      <span className="font-bold text-xs text-white truncate">{item.nameAr}</span>
                    </div>

                    <div className="flex items-center justify-between w-full pt-0.5 border-t border-white/10">
                      {owned ? (
                        <span className="text-[10px] font-extrabold text-emerald-300">
                          {equipped ? 'مُجهّز' : 'جاهز للتجهيز'}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-extrabold text-amber-300 tabular-nums">
                          <Coins className="w-3 h-3" />
                          {item.price}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {visibleItems.length === 0 && (
                <div className="col-span-full py-10 text-center text-slate-300 text-sm font-bold">
                  لا توجد عناصر مدفوعة في هذا القسم حالياً — فعّل «عرض المجانية أيضاً» لرؤية الكل.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
