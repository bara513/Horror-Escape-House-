import { useState } from 'react';
import { SHOP_CATALOG, type ShopCatalogEntry } from '../game/houseLayout';
import type { ShopItemId } from '../game/types';
import type { PlayerCloudProfile } from '../services/gameCloud';

interface ShopModalProps {
  profile: PlayerCloudProfile;
  onClose: () => void;
  onBuyItem: (itemId: ShopItemId) => Promise<void>;
  onToggleItem: (itemId: ShopItemId) => Promise<void>;
}

function ShopItemArtwork({ entry }: { entry: ShopCatalogEntry }) {
  if (entry.id === 'hijab') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
        <path
          d="M32 8 C18 8 12 20 12 34 L10 54 H54 L52 34 C52 20 46 8 32 8 Z"
          fill="#421c22"
          stroke="#c9a567"
          strokeWidth="2.2"
        />
        <ellipse cx="32" cy="27" rx="10.5" ry="12.5" fill="#bfa892" />
        <path d="M21 20 C24 14 40 14 43 20" fill="none" stroke="#1c1114" strokeWidth="3.5" />
      </svg>
    );
  }
  if (entry.id === 'perk_speed') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
        <path d="M12 38H44L52 46H10L12 38Z" fill="#7c2d12" stroke="#f4c44e" strokeWidth="2.2" />
        <path d="M18 20L32 38M10 28H24M6 34H18" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (entry.id === 'perk_backpack') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
        <rect x="14" y="18" width="36" height="34" rx="7" fill="#5c3a21" stroke="#d4a24c" strokeWidth="2.2" />
        <path d="M24 18V12C24 9 40 9 40 12V18" fill="none" stroke="#d4a24c" strokeWidth="2.4" />
        <rect x="20" y="30" width="24" height="14" rx="3" fill="#3a2312" stroke="#c9a567" strokeWidth="1.6" />
      </svg>
    );
  }
  if (entry.id === 'perk_starter_vase') {
    return (
      <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
        <path
          d="M24 12H40L37 22C44 27 46 36 43 46C41 51 37 54 32 54C27 54 23 51 21 46C18 36 20 27 27 22L24 12Z"
          fill="#3b6e6c"
          stroke="#d9a441"
          strokeWidth="2.2"
        />
      </svg>
    );
  }
  // Skin previews
  const coatColor =
    entry.skinId === 'crimson'
      ? '#7f1d1d'
      : entry.skinId === 'hazmat'
        ? '#eab308'
        : '#1e293b';
  const accent =
    entry.skinId === 'crimson'
      ? '#f4c44e'
      : entry.skinId === 'hazmat'
        ? '#38bdf8'
        : '#94a3b8';

  return (
    <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
      <circle cx="32" cy="18" r="9" fill="#d9c6b0" stroke={accent} strokeWidth="2" />
      <path d="M18 54L22 30H42L46 54H18Z" fill={coatColor} stroke={accent} strokeWidth="2.2" />
      {entry.skinId === 'hazmat' && (
        <rect x="25" y="14" width="14" height="7" rx="3" fill="#38bdf8" />
      )}
      {entry.skinId === 'shadow' && (
        <path d="M24 18H40" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  );
}

function isEntryEquipped(profile: PlayerCloudProfile, entry: ShopCatalogEntry): boolean {
  if (entry.id === 'hijab') return profile.equippedHijab;
  if (entry.id === 'perk_speed') return profile.equippedSpeedPerk;
  if (entry.id === 'perk_backpack') return profile.equippedBackpack;
  if (entry.id === 'perk_starter_vase') return profile.equippedStarterVase;
  if (entry.skinId) return profile.equippedSkin === entry.skinId;
  return false;
}

export function ShopModal({
  profile,
  onClose,
  onBuyItem,
  onToggleItem,
}: ShopModalProps) {
  const [busyId, setBusyId] = useState<ShopItemId | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'perks' | 'skins' | 'granny'>('all');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visibleEntries = SHOP_CATALOG.filter(
    (item) => activeTab === 'all' || item.category === activeTab,
  );

  const handleBuy = async (itemId: ShopItemId) => {
    setErrorMsg(null);
    setBusyId(itemId);
    try {
      await onBuyItem(itemId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر إتمام الشراء، حاول مرة أخرى.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (itemId: ShopItemId) => {
    setErrorMsg(null);
    setBusyId(itemId);
    try {
      await onToggleItem(itemId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر تحديث التجهيز، حاول مرة أخرى.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      data-testid="shop-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 pointer-events-auto"
      style={{ backgroundColor: 'rgba(6, 7, 10, 0.88)' }}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-lg border p-4 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.95)]"
        style={{
          backgroundColor: '#16110e',
          borderColor: 'rgba(212, 162, 76, 0.55)',
          color: '#f3e9d6',
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display-horror text-2xl sm:text-3xl font-bold text-[#f3e9d6]">
              متجر الناجين والجدة
            </h2>
            <p className="text-xs font-semibold text-[#bba98e]">
              استبدل تختيمات الهروب بقدرات خاصة، أدوات بداية، وسكنات للعب أونلاين
            </p>
          </div>
          <button
            type="button"
            data-testid="shop-close-btn"
            onClick={onClose}
            className="px-3 py-1.5 rounded border text-xs font-bold cursor-pointer shrink-0"
            style={{
              backgroundColor: '#241c17',
              borderColor: 'rgba(130, 108, 86, 0.45)',
              color: '#e7decb',
            }}
          >
            إغلاق
          </button>
        </div>

        {/* Balance + Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div
            className="flex items-center gap-3 px-3.5 py-2 rounded border"
            style={{
              backgroundColor: '#1f1813',
              borderColor: 'rgba(212, 162, 76, 0.45)',
            }}
          >
            <span className="text-xs font-bold text-[#d9c9b2]">رصيد التختيمات</span>
            <span
              data-testid="shop-balance"
              className="text-base font-black tabular-nums text-[#f4c44e]"
            >
              {profile.winsBalance} تختيمة
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'perks', label: 'قدرات وأدوات' },
                { id: 'skins', label: 'سكنات أونلاين' },
                { id: 'granny', label: 'الجدة' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="px-3 py-1.5 rounded border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: activeTab === tab.id ? '#8a1c1c' : '#221a16',
                  borderColor:
                    activeTab === tab.id ? '#d4a24c' : 'rgba(130, 108, 86, 0.35)',
                  color: '#f3e9d6',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="mb-3 text-xs font-bold text-[#fca5a5] bg-[#3b1212] border border-[#b91c1c] rounded px-3 py-2">
            {errorMsg}
          </div>
        )}

        {/* Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibleEntries.map((entry) => {
            const owned = profile.ownedCosmetics.includes(entry.id);
            const equipped = isEntryEquipped(profile, entry);
            const canAfford = profile.winsBalance >= entry.price;
            const busy = busyId === entry.id;

            return (
              <div
                key={entry.id}
                data-testid={`shop-item-${entry.id}`}
                className="rounded-lg border p-3.5 flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: '#1d1414',
                  borderColor: equipped
                    ? '#4ade80'
                    : 'rgba(212, 162, 76, 0.38)',
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-14 h-14 rounded-lg border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: '#120c0c',
                      borderColor: 'rgba(201, 165, 103, 0.42)',
                    }}
                  >
                    <ShopItemArtwork entry={entry} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#f7eedc] leading-snug">
                        {entry.nameAr}
                      </h3>
                      <span
                        className="px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0"
                        style={{
                          backgroundColor: owned
                            ? 'rgba(22, 101, 52, 0.4)'
                            : 'rgba(138, 28, 28, 0.45)',
                          borderColor: owned ? '#4ade80' : '#d4a24c',
                          color: owned ? '#bbf7d0' : '#fde68a',
                        }}
                      >
                        {owned ? 'مملوك' : `${entry.price} تختيمة`}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[#c7baa3] mt-1 leading-relaxed">
                      {entry.descAr}
                    </p>
                  </div>
                </div>

                {owned ? (
                  <button
                    type="button"
                    data-testid={
                      entry.id === 'hijab'
                        ? 'shop-toggle-hijab-btn'
                        : `shop-toggle-${entry.id}`
                    }
                    disabled={busyId !== null}
                    onClick={() => handleToggle(entry.id)}
                    className="w-full py-2 rounded border text-xs font-extrabold cursor-pointer transition-colors disabled:opacity-60"
                    style={{
                      backgroundColor: equipped ? '#166534' : '#7c2d12',
                      borderColor: equipped ? '#4ade80' : '#d4a24c',
                      color: '#fdf6ea',
                    }}
                  >
                    {busy
                      ? 'جاري الحفظ...'
                      : equipped
                        ? 'مُفعّل الآن ✓ (اضغط للإلغاء)'
                        : 'تفعيل الآن'}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid={
                      entry.id === 'hijab'
                        ? 'shop-buy-hijab-btn'
                        : `shop-buy-${entry.id}`
                    }
                    disabled={busyId !== null || !canAfford}
                    onClick={() => handleBuy(entry.id)}
                    className="w-full py-2 rounded border text-xs font-extrabold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: canAfford ? '#8a1c1c' : '#261e1a',
                      borderColor: canAfford ? '#d4a24c' : 'rgba(130, 108, 86, 0.35)',
                      color: canAfford ? '#fdf6ea' : '#9c8b75',
                    }}
                  >
                    {busy
                      ? 'جاري الشراء...'
                      : canAfford
                        ? `شراء مقابل ${entry.price} تختيمة`
                        : `يتطلب ${entry.price} تختيمة`}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 text-[11px] font-semibold text-[#a99880] text-center">
          كل هروب ناجح عبر الباب الرئيسي أو سيارة الكراج يمنحك +١ تختيمة تلقائياً.
        </div>
      </div>
    </div>
  );
}
