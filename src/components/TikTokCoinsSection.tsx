import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Coins, Eye, Lock, Minus, Plus, ShieldCheck, ShoppingBag, Wallet } from 'lucide-react';
import type { CoinPackage, SiteSettings } from '../shared/types.ts';
import { calculateCoinPrice } from '../shared/pricing.ts';
import type { OrderDraftPayload } from './PlatformShowcase.tsx';
import { PlatformBrandIcon } from './BrandMark.tsx';

interface TikTokCoinsSectionProps {
  packages: CoinPackage[];
  settings: SiteSettings;
  isStandalonePage?: boolean;
  onViewCoinDetails?: (coins: number) => void;
  onBuyCoins: (draft: OrderDraftPayload) => void;
  onOpenFullPage?: () => void;
}

export const TikTokCoinsSection: React.FC<TikTokCoinsSectionProps> = ({
  packages,
  settings,
  isStandalonePage = false,
  onViewCoinDetails,
  onBuyCoins,
  onOpenFullPage,
}) => {
  const minQuantity = settings.coinMinQuantity;
  const [customQty, setCustomQty] = useState<number>(Math.max(minQuantity, 500));

  const calculation = useMemo(
    () => calculateCoinPrice(customQty, packages, minQuantity),
    [customQty, packages, minQuantity]
  );

  const handleQtyChange = (nextVal: number) => {
    if (!Number.isFinite(nextVal)) {
      setCustomQty(minQuantity);
      return;
    }
    setCustomQty(Math.max(minQuantity, Math.floor(nextVal)));
  };

  return (
    <section
      id="coins"
      className="relative overflow-hidden border-b border-white/10 py-12 sm:py-16"
    >
      <div
        className="pointer-events-none absolute -top-20 left-0 h-80 w-80 rounded-full opacity-20 blur-[120px]"
        style={{ background: settings.cyanColor }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 right-10 h-80 w-80 rounded-full opacity-20 blur-[120px]"
        style={{ background: settings.purpleColor }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#0F1222] via-[#0B0C16] to-[#171122] p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
              <PlatformBrandIcon platform="tiktok" className="h-4 w-4" />
              <span>Authorized Password-Free Coins Store</span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              TIKTOK COINS COLLECTION
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-zinc-300">
              Choose any official coin stack below or enter your own quantity in the Digital Wallet
              Calculator immediately underneath. Never asks for your TikTok password.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-black/40 px-3.5 py-2 text-xs text-[#F3E5AB]">
                <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Authorized Fulfillment · Password Never Required</span>
              </div>
              {!isStandalonePage && onOpenFullPage && (
                <button
                  type="button"
                  onClick={onOpenFullPage}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4]/45 bg-[#0A1822] px-4 py-2 text-xs font-semibold text-[#06B6D4] hover:text-white"
                >
                  <span>Full Coins Page</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 lg:col-span-4">
            <img
              src={settings.coinWalletImage}
              alt="3D Golden TikTok Coins Stack and Vault"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        {/* COMPACT SHOPPING GRID FOR ALL COIN PACKAGES (2 mobile, 5 desktop) */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {packages.map((pkg, idx) => {
            const perCoin = pkg.price / pkg.coins;
            const ringColors = [
              'border-[#06B6D4]/40 hover:border-[#06B6D4]',
              'border-[#2563EB]/40 hover:border-[#2563EB]',
              'border-[#7C3AED]/45 hover:border-[#7C3AED]',
              'border-[#D4AF37]/70 hover:border-[#D4AF37] shadow-[0_0_24px_-12px_rgba(212,175,55,0.5)]',
              'border-[#EC4899]/45 hover:border-[#EC4899]',
            ];
            return (
              <article
                key={pkg.id}
                className={`mr7-card flex flex-col justify-between overflow-hidden rounded-2xl border ${
                  ringColors[idx % ringColors.length]
                }`}
              >
                <div
                  role={onViewCoinDetails ? 'button' : undefined}
                  tabIndex={onViewCoinDetails ? 0 : undefined}
                  onClick={() => onViewCoinDetails && onViewCoinDetails(pkg.coins)}
                  onKeyDown={(e) => {
                    if (onViewCoinDetails && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onViewCoinDetails(pkg.coins);
                    }
                  }}
                  className={onViewCoinDetails ? 'cursor-pointer p-3.5 sm:p-4' : 'p-3.5 sm:p-4'}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate text-zinc-400">{pkg.label || 'Coin Tier'}</span>
                    {pkg.is_popular && (
                      <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#F3E5AB]">
                        Popular
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <motion.div
                      animate={settings.animationsEnabled ? { rotateY: [0, 180, 360] } : undefined}
                      transition={{ duration: 6, repeat: Infinity, ease: 'linear', delay: idx * 0.4 }}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#D4AF37] bg-gradient-to-br from-[#FFF4CC]/30 via-[#D4AF37]/25 to-[#B5892E]/20 text-[#F3E5AB]"
                    >
                      <Coins className="h-5 w-5 text-[#F3E5AB]" />
                    </motion.div>
                    <div>
                      <p className="font-mono-tabular text-lg font-bold text-white sm:text-xl">
                        {pkg.coins.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-zinc-400">TikTok Coins</p>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-white/10 pt-2.5">
                    <p className="font-mono-tabular text-base font-bold gold-gradient-text sm:text-lg">
                      Rs. {pkg.price.toLocaleString()}
                    </p>
                    <p className="font-mono-tabular text-[10px] text-zinc-400">
                      Rs. {perCoin.toFixed(2)} / coin
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 bg-[#090910] p-2.5">
                  {onViewCoinDetails && (
                    <button
                      type="button"
                      onClick={() => onViewCoinDetails(pkg.coins)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#141422] px-2 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#06B6D4] hover:text-white"
                    >
                      <Eye className="h-3 w-3 shrink-0" />
                      <span className="truncate">Details</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onBuyCoins({
                        serviceName: 'TikTok Coins (Authorized Recharge)',
                        packageName: `${pkg.coins.toLocaleString()} Coins Package`,
                        platform: 'tiktok',
                        quantity: pkg.coins,
                        totalAmount: pkg.price,
                        orderKind: 'coins',
                      })
                    }
                    className={`gold-gradient-btn inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                      onViewCoinDetails ? '' : 'col-span-2'
                    }`}
                  >
                    <ShoppingBag className="h-3 w-3 shrink-0" />
                    <span className="truncate">Buy Now</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* SECTION 5: TIKTOK COINS CALCULATOR IMMEDIATELY BELOW COIN PACKAGES */}
        <div
          id="coin-calculator"
          className="mt-8 rounded-3xl border border-[#7C3AED]/45 bg-gradient-to-br from-[#121024] via-[#0B0D18] to-[#0A1620] p-6 sm:p-10 shadow-[0_24px_70px_-24px_rgba(124,58,237,0.55)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C3AED] via-[#2563EB] to-[#06B6D4] text-white shadow-lg">
                <Wallet className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#06B6D4] uppercase">
                  Interactive Coin Calculator
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  Custom TikTok Coins Calculator
                </h3>
              </div>
            </div>
            <p className="font-mono-tabular text-xs text-zinc-300">
              Minimum Order: {minQuantity} Coins · Live Tier Calculation
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <label
                htmlFor="wallet-coin-input"
                className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
              >
                Enter Custom Coin Quantity (Min {minQuantity})
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleQtyChange(calculation.quantity - 10)}
                  disabled={calculation.quantity <= minQuantity}
                  aria-label="Decrease coins by 10"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#7C3AED]/45 bg-[#15132B] text-white hover:border-[#EC4899] disabled:opacity-40"
                >
                  <Minus className="h-5 w-5" />
                </button>

                <input
                  id="wallet-coin-input"
                  type="number"
                  min={minQuantity}
                  step={1}
                  value={customQty}
                  onChange={(e) => {
                    if (e.target.value === '') {
                      setCustomQty(minQuantity);
                    } else {
                      setCustomQty(Number(e.target.value));
                    }
                  }}
                  onBlur={() => handleQtyChange(customQty)}
                  className="font-mono-tabular h-14 flex-1 rounded-2xl border border-[#06B6D4]/50 bg-[#070812] px-5 text-center text-2xl font-bold text-white focus:border-[#D4AF37] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => handleQtyChange(calculation.quantity + 10)}
                  aria-label="Increase coins by 10"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#06B6D4]/45 bg-[#0F1B2B] text-white hover:border-[#D4AF37]"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[30, 70, 100, 235, 500, 1000, 2500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCustomQty(Math.max(minQuantity, preset))}
                    className={`rounded-xl border px-3.5 py-2 font-mono-tabular text-xs font-medium transition-colors ${
                      calculation.quantity === preset
                        ? 'border-[#D4AF37] bg-gradient-to-r from-[#7C3AED]/40 to-[#2563EB]/40 text-[#F3E5AB]'
                        : 'border-white/10 bg-[#10111D] text-zinc-300 hover:border-[#06B6D4]/50'
                    }`}
                  >
                    {preset.toLocaleString()} Coins
                  </button>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-zinc-400">
                <span className="font-semibold text-[#F3E5AB]">Automatic Rate:</span>{' '}
                {calculation.explanation}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#070810] p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <span className="text-xs text-zinc-400">Live Coin Quantity</span>
                <span className="font-mono-tabular text-2xl font-bold text-white">
                  {calculation.quantity.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-white/10 py-3.5">
                <span className="text-xs text-zinc-400">Tier Rate</span>
                <span className="font-mono-tabular text-sm font-medium text-[#06B6D4]">
                  Rs. {calculation.unitRate.toFixed(2)} / coin
                </span>
              </div>

              <div className="py-4">
                <p className="text-xs text-zinc-400">Live Total Price</p>
                <p className="mt-1 font-mono-tabular text-4xl font-bold mr7-vibrant-text">
                  Rs. {calculation.totalPrice.toLocaleString()}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onBuyCoins({
                    serviceName: 'TikTok Coins (Digital Wallet Calculator)',
                    packageName: `Custom ${calculation.quantity.toLocaleString()} Coins`,
                    platform: 'tiktok',
                    quantity: calculation.quantity,
                    totalAmount: calculation.totalPrice,
                    orderKind: 'coins',
                    metadata: {
                      tierApplied: `${calculation.tierCoins} Coins Tier`,
                    },
                  })
                }
                className="mr7-cta-primary w-full rounded-xl py-3.5 text-sm font-semibold tracking-wide"
              >
                Buy Now · Rs. {calculation.totalPrice.toLocaleString()}
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-[#25D366]" />
                <span>Authorized recharge · Password never required</span>
              </p>
            </div>
          </div>
        </div>

        {isStandalonePage && settings.coinScreenshots.length > 0 && (
          <div className="mt-12 border-t border-white/10 pt-8">
            <h3 className="font-display text-xl font-bold text-white">
              Coin Delivery Illustrations &amp; Approved Proofs
            </h3>
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {settings.coinScreenshots.map((shot) => (
                <article key={shot.id} className="mr7-card overflow-hidden rounded-2xl">
                  <img
                    src={shot.imageUrl}
                    alt={shot.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="p-4">
                    <p className="text-[11px] font-semibold text-[#06B6D4]">
                      {shot.isSample ? 'SAMPLE PLACEHOLDER' : 'Verified Delivery'}
                    </p>
                    <h4 className="mt-1 font-display text-base font-semibold text-white">
                      {shot.title}
                    </h4>
                    <p className="mt-1 text-xs text-zinc-400">{shot.caption}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
