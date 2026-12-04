import React from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { PageRoute, PlatformSlug, ServiceItem, SiteSettings } from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';
import { ShopProductCard } from './ShopProductCard.tsx';

export type OrderDraftPayload = {
  serviceId?: number;
  serviceName: string;
  packageName: string;
  platform: string;
  quantity: number;
  totalAmount: number;
  orderKind: 'service' | 'coins' | 'poll' | 'whatsapp_channel';
  metadata?: Record<string, string | number | boolean>;
};

export interface CollectionDirectoryItem {
  route: PageRoute;
  platform: PlatformSlug;
  name: string;
  tagline: string;
  gradient: string;
  borderAccent: string;
  bannerImage: string;
}

export const COLLECTION_DIRECTORY: CollectionDirectoryItem[] = [
  {
    route: 'tiktok-coins',
    platform: 'tiktok',
    name: 'TikTok Coins',
    tagline: 'Official coin tiers & Digital Wallet Calculator from 30 coins',
    gradient: 'from-[#0F1B2B] via-[#131026] to-[#0B0B14]',
    borderAccent: 'border-[#06B6D4]/45',
    bannerImage: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
  },
  {
    route: 'uk-accounts',
    platform: 'uk-accounts',
    name: 'UK TikTok Accounts',
    tagline: 'London creator setup packages, LIVE & monetization guidance',
    gradient: 'from-[#0E1833] via-[#1B1028] to-[#0B0B14]',
    borderAccent: 'border-[#2563EB]/50',
    bannerImage: '/src/assets/images/uk_london_bigben_1796314885363.jpg',
  },
  {
    route: 'tiktok-services',
    platform: 'tiktok',
    name: 'TikTok Services',
    tagline: 'Followers, views, likes, account consultation & content promotion',
    gradient: 'from-[#161028] via-[#0D1E26] to-[#0B0B14]',
    borderAccent: 'border-[#EC4899]/45',
    bannerImage: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
  },
  {
    route: 'youtube-services',
    platform: 'youtube',
    name: 'YouTube Services',
    tagline: 'Subscribers, views, channel optimization & video promotion',
    gradient: 'from-[#2A1014] via-[#19101E] to-[#0B0B14]',
    borderAccent: 'border-rose-500/45',
    bannerImage: '/src/assets/images/platform_media_prism_1796315552015.jpg',
  },
  {
    route: 'instagram-services',
    platform: 'instagram',
    name: 'Instagram Services',
    tagline: 'Followers, likes, Reels promotion & profile optimization',
    gradient: 'from-[#281023] via-[#1B102E] to-[#0B0B14]',
    borderAccent: 'border-[#EC4899]/50',
    bannerImage: '/src/assets/images/platform_media_prism_1796315552015.jpg',
  },
  {
    route: 'facebook-services',
    platform: 'facebook',
    name: 'Facebook Services',
    tagline: 'Page promotion, followers & content promotion campaigns',
    gradient: 'from-[#0E1A36] via-[#101426] to-[#0B0B14]',
    borderAccent: 'border-[#2563EB]/50',
    bannerImage: '/src/assets/images/platform_media_prism_1796315552015.jpg',
  },
  {
    route: 'whatsapp-services',
    platform: 'whatsapp',
    name: 'WhatsApp Services',
    tagline: 'Poll outreach campaigns & WhatsApp Channel followers promotion',
    gradient: 'from-[#0B221A] via-[#0E1824] to-[#0B0B14]',
    borderAccent: 'border-[#25D366]/45',
    bannerImage: '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
  },
];

interface PlatformHomepageBlockProps {
  title: string;
  platform: 'tiktok' | 'youtube' | 'instagram' | 'facebook';
  route: PageRoute;
  accentColor: string;
  services: ServiceItem[];
  onNavigateRoute: (route: PageRoute) => void;
  onViewDetails: (service: ServiceItem) => void;
  onBuyService: (draft: OrderDraftPayload) => void;
}

export const PlatformHomepageBlock: React.FC<PlatformHomepageBlockProps> = ({
  title,
  platform,
  route,
  accentColor,
  services,
  onNavigateRoute,
  onViewDetails,
  onBuyService,
}) => {
  const items = services.filter((s) => s.platform === platform);
  const meta = COLLECTION_DIRECTORY.find((c) => c.route === route);

  if (items.length === 0) return null;

  return (
    <section
      id={route}
      className="relative overflow-hidden border-b border-white/10 py-10 sm:py-14"
    >
      <div
        className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full opacity-15 blur-[110px]"
        style={{ background: accentColor }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <PlatformBrandIcon platform={platform} className="h-5 w-5" />
              <span
                className="text-xs font-semibold tracking-[0.2em] uppercase"
                style={{ color: accentColor }}
              >
                Platform-Compliant Collection
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
              {title}
            </h2>
            {meta && (
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-zinc-300">
                {meta.tagline}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateRoute(route)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-semibold text-[#F3E5AB] hover:border-[#D4AF37] whitespace-nowrap shrink-0"
          >
            <span>Open {title}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Compact E-Commerce Grid: 2 cols mobile, 4-5 cols desktop */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.slice(0, 5).map((service) => (
            <ShopProductCard
              key={service.id}
              service={service}
              onViewDetails={onViewDetails}
              onBuyNow={(s) =>
                onBuyService({
                  serviceId: s.id,
                  serviceName: s.name,
                  packageName: s.category,
                  platform: s.platform,
                  quantity: 1,
                  totalAmount: s.sale_price,
                  orderKind: 'service',
                })
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
};

interface DedicatedPlatformPageProps {
  platform: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp';
  services: ServiceItem[];
  settings: SiteSettings;
  onBackHome: () => void;
  onNavigateRoute: (route: PageRoute) => void;
  onViewDetails: (service: ServiceItem) => void;
  onBuyService: (draft: OrderDraftPayload) => void;
}

export const DedicatedPlatformPage: React.FC<DedicatedPlatformPageProps> = ({
  platform,
  services,
  settings,
  onBackHome,
  onNavigateRoute,
  onViewDetails,
  onBuyService,
}) => {
  const meta =
    COLLECTION_DIRECTORY.find(
      (c) => c.platform === platform && c.route !== 'tiktok-coins'
    ) || COLLECTION_DIRECTORY[2];
  const items = services.filter((s) => s.platform === platform);

  return (
    <section className="py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#06B6D4]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        {/* Platform Collection Hero Banner */}
        <div
          className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br ${meta.gradient} ${meta.borderAccent} p-6 sm:p-8`}
        >
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-2.5">
                <PlatformBrandIcon platform={platform} className="h-7 w-7" />
                <span className="text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
                  MR7 Official Collection
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-4xl">
                {meta.name}
              </h1>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-zinc-300 sm:text-sm">
                {meta.tagline}. All services comply strictly with platform terms and use
                password-free execution.
              </p>

              {platform === 'tiktok' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('tiktok-coins')}
                    className="mr7-cta-primary rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Open TikTok Coins Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('uk-accounts')}
                    className="rounded-xl border border-[#2563EB]/60 bg-[#0E1833] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Open UK TikTok Accounts
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 lg:col-span-4">
              <img
                src={
                  platform === 'whatsapp'
                    ? settings.whatsappShowcaseImage
                    : meta.bannerImage
                }
                alt={meta.name}
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Compact E-Commerce Services Grid */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((service) => (
            <ShopProductCard
              key={service.id}
              service={service}
              onViewDetails={onViewDetails}
              onBuyNow={(s) =>
                onBuyService({
                  serviceId: s.id,
                  serviceName: s.name,
                  packageName: s.category,
                  platform: s.platform,
                  quantity: 1,
                  totalAmount: s.sale_price,
                  orderKind: 'service',
                })
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
};
