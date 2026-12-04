import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import type { ServiceItem, SiteSettings, VisualProofItem } from '../shared/types.ts';
import type { OrderDraftPayload } from './PlatformShowcase.tsx';
import { PlatformBrandIcon } from './BrandMark.tsx';
import { ShopProductCard } from './ShopProductCard.tsx';

interface UkAccountsSectionProps {
  services: ServiceItem[];
  settings: SiteSettings;
  isStandalonePage?: boolean;
  onViewDetails: (service: ServiceItem) => void;
  onBuyPackage: (draft: OrderDraftPayload) => void;
  onOpenFullPage?: () => void;
}

export const UkAccountsSection: React.FC<UkAccountsSectionProps> = ({
  services,
  settings,
  isStandalonePage = false,
  onViewDetails,
  onBuyPackage,
  onOpenFullPage,
}) => {
  const ukPackages = services.filter((s) => s.platform === 'uk-accounts');
  const [zoomProof, setZoomProof] = useState<VisualProofItem | null>(null);

  useEffect(() => {
    if (!zoomProof) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomProof(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomProof]);

  if (ukPackages.length === 0) return null;

  return (
    <section
      id="uk-accounts"
      className="relative overflow-hidden border-b border-white/10 py-10 sm:py-14"
    >
      <div
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full opacity-15 blur-[120px]"
        style={{ background: settings.blueColor }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <PlatformBrandIcon platform="uk-accounts" className="h-5 w-5" />
              <span className="text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
                United Kingdom Creator Division
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              UK TIKTOK ACCOUNT COLLECTION
            </h2>
            <p className="mt-1 max-w-2xl text-xs sm:text-sm text-zinc-300">
              London-verified UK TikTok account setup consulting, LIVE eligibility guidance, and creator monetization support.
            </p>
          </div>
          {!isStandalonePage && onOpenFullPage && (
            <button
              type="button"
              onClick={onOpenFullPage}
              className="mr7-cta-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <span>Open Full UK Collection</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Dedicated London Banner shown on Standalone Page */}
        {isStandalonePage && (
          <div className="mt-6 relative overflow-hidden rounded-2xl border border-[#2563EB]/40 bg-[#0B0D18]">
            <div className="relative aspect-[21/7] min-h-[180px] w-full overflow-hidden">
              <img
                src={settings.ukBannerImage}
                alt="London Big Ben and United Kingdom Flag Skyline"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060712]/95 via-[#090B1A]/75 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
                <div className="flex items-center gap-2.5">
                  <PlatformBrandIcon platform="uk-accounts" className="h-6 w-6" />
                  <span className="text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
                    Official UK TikTok Division
                  </span>
                </div>
                <h1 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-4xl">
                  UK TIKTOK ACCOUNTS
                </h1>
                <p className="mt-1 font-display text-sm font-semibold mr7-vibrant-text sm:text-lg">
                  START YOUR DIGITAL JOURNEY
                </p>
              </div>
            </div>
          </div>
        )}

        {/* COMPACT SHOPPING APP CARDS ROW (2 cols mobile, 4-5 cols desktop where space permits) */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {ukPackages.map((pkg, idx) => (
            <ShopProductCard
              key={pkg.id}
              service={pkg}
              badgeText={idx === 1 || pkg.slug.includes('premium') ? 'UK Flag + 120 Coins' : 'London UK Setup'}
              accentBorderClass={
                idx === 1 || pkg.slug.includes('premium')
                  ? 'border-[#EC4899]/40 hover:border-[#EC4899]'
                  : 'border-[#2563EB]/40 hover:border-[#2563EB]'
              }
              onViewDetails={onViewDetails}
              onBuyNow={(s) =>
                onBuyPackage({
                  serviceId: s.id,
                  serviceName: s.name,
                  packageName: s.category,
                  platform: 'uk-accounts',
                  quantity: 1,
                  totalAmount: s.sale_price,
                  orderKind: 'service',
                })
              }
            />
          ))}
        </div>

        {/* Customer-Provided UK Screenshots when on Standalone UK Page */}
        {isStandalonePage && settings.ukEarningScreenshots.length > 0 && (
          <div className="mt-12 border-t border-white/10 pt-8">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#EC4899] uppercase">
              Earning Guidance &amp; Approved Screenshots
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              UK Creator Milestones
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Slots marked SAMPLE are placeholders until the administrator uploads authentic customer-approved proof screenshots.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {settings.ukEarningScreenshots.map((shot) => (
                <article
                  key={shot.id}
                  onClick={() => setZoomProof(shot)}
                  className="mr7-card cursor-pointer overflow-hidden rounded-2xl"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#12121D]">
                    <img
                      src={shot.imageUrl}
                      alt={shot.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] font-semibold text-[#F3E5AB]">
                      {shot.isSample ? 'SAMPLE PLACEHOLDER' : 'Customer-Approved Proof'}
                    </p>
                    <h4 className="mt-1 font-display text-sm font-semibold text-white">
                      {shot.title}
                    </h4>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Screenshot Zoom Lightbox */}
      <AnimatePresence>
        {zoomProof && (
          <motion.div
            key="mr7-uk-proof-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            onClick={() => setZoomProof(null)}
            role="dialog"
            aria-modal="true"
            aria-label="UK Proof Lightbox"
          >
            <motion.div
              key="mr7-uk-proof-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 25 }}
              className="mr7-glass relative max-w-2xl overflow-hidden rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setZoomProof(null)}
                aria-label="Close image preview"
                className="absolute right-3 top-3 rounded-lg bg-black/60 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={zoomProof.imageUrl}
                alt={zoomProof.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain bg-black"
              />
              <div className="p-4">
                <p className="text-xs font-semibold text-[#F3E5AB]">
                  {zoomProof.isSample ? 'SAMPLE' : 'Customer-Approved'} · {zoomProof.title}
                </p>
                <p className="mt-1 text-xs text-zinc-300">{zoomProof.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
