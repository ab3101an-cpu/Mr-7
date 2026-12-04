import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, MessageCircle, Sparkles, X } from 'lucide-react';
import type { PageRoute, PromoPopup, SiteSettings } from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';
import { buildWhatsAppUrl } from '../shared/pricing.ts';

interface HeroSectionProps {
  settings: SiteSettings;
  announcements: PromoPopup[];
  onNavigateRoute: (route: PageRoute) => void;
  onGetStarted: () => void;
}

const SHOWCASE_CARDS: Array<{
  title: string;
  subtitle: string;
  route: PageRoute;
  image: string;
  border: string;
  accent: string;
}> = [
  {
    title: 'UK TikTok Accounts',
    subtitle: 'LIVE & Creator Setup',
    route: 'uk-accounts',
    image: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
    border: 'border-[#D4AF37]/50 hover:border-[#F3E5AB]',
    accent: 'text-[#F3E5AB]',
  },
  {
    title: 'TikTok Coins',
    subtitle: 'Instant Calculator & Tiers',
    route: 'tiktok-coins',
    image: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
    border: 'border-[#06B6D4]/50 hover:border-[#06B6D4]',
    accent: 'text-[#06B6D4]',
  },
  {
    title: 'WhatsApp Campaigns',
    subtitle: 'Poll Votes & Channel Growth',
    route: 'whatsapp-services',
    image: '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
    border: 'border-[#25D366]/50 hover:border-[#25D366]',
    accent: 'text-[#25D366]',
  },
  {
    title: 'Social Media Suites',
    subtitle: 'TikTok · YT · IG · FB',
    route: 'tiktok-services',
    image: '/src/assets/images/platform_media_prism_1796315552015.jpg',
    border: 'border-[#EC4899]/50 hover:border-[#EC4899]',
    accent: 'text-[#EC4899]',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  announcements,
  onNavigateRoute,
  onGetStarted,
}) => {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const activeAnnouncement = announcements[0] || null;
  const whatsappHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Hello MR7 Concierge, I would like information about your digital services.'
  );

  const quickSuites: Array<{
    route: PageRoute;
    icon: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp' | 'uk-accounts';
    label: string;
    ring: string;
  }> = [
    { route: 'tiktok-coins', icon: 'tiktok', label: 'TikTok Coins', ring: 'border-[#00F2EA]/35 hover:border-[#00F2EA]' },
    { route: 'uk-accounts', icon: 'uk-accounts', label: 'UK Accounts', ring: 'border-[#D4AF37]/35 hover:border-[#D4AF37]' },
    { route: 'instagram-services', icon: 'instagram', label: 'Instagram', ring: 'border-[#EC4899]/35 hover:border-[#EC4899]' },
    { route: 'youtube-services', icon: 'youtube', label: 'YouTube', ring: 'border-[#EF4444]/35 hover:border-[#EF4444]' },
    { route: 'facebook-services', icon: 'facebook', label: 'Facebook', ring: 'border-[#3B82F6]/35 hover:border-[#3B82F6]' },
    { route: 'whatsapp-services', icon: 'whatsapp', label: 'WhatsApp', ring: 'border-[#25D366]/35 hover:border-[#25D366]' },
  ];

  return (
    <section className="relative w-full overflow-x-clip overflow-y-hidden border-b border-white/10 bg-gradient-to-b from-[#0D0A1B] via-[#080912] to-[#06060B]">
      {/* Multi-color Animated Aurora Glows */}
      <motion.div
        animate={
          settings.animationsEnabled
            ? { scale: [1, 1.08, 1], opacity: [0.26, 0.34, 0.26] }
            : undefined
        }
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-24 h-[360px] w-[360px] sm:h-[480px] sm:w-[540px] rounded-full opacity-30 blur-[130px]"
        style={{ background: settings.purpleColor }}
        aria-hidden="true"
      />
      <motion.div
        animate={
          settings.animationsEnabled
            ? { scale: [1, 1.1, 1], opacity: [0.22, 0.3, 0.22] }
            : undefined
        }
        transition={{ duration: 9.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="pointer-events-none absolute -top-24 -right-16 h-[320px] w-[320px] sm:h-[440px] sm:w-[500px] rounded-full opacity-25 blur-[130px]"
        style={{ background: settings.cyanColor }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 left-1/4 h-[260px] w-[300px] rounded-full opacity-20 blur-[120px]"
        style={{ background: settings.pinkColor }}
        aria-hidden="true"
      />

      {/* Genuine Promotional Announcement Strip */}
      <AnimatePresence>
        {activeAnnouncement && !bannerDismissed && (
          <motion.div
            initial={settings.animationsEnabled ? { opacity: 0, y: -12 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={settings.animationsEnabled ? { opacity: 0, y: -12 } : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 border-b border-[#7C3AED]/35 bg-gradient-to-r from-[#170F2B] via-[#0F1B33] to-[#231024] px-3 py-2 sm:px-4"
          >
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 text-xs">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F3E5AB]" />
                <span className="font-semibold text-[#F3E5AB] shrink-0 truncate max-w-[140px] sm:max-w-none">
                  {activeAnnouncement.title}
                </span>
                <span className="text-zinc-500 hidden md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-200 truncate hidden sm:inline">
                  {activeAnnouncement.message}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = activeAnnouncement.cta_target as PageRoute;
                    if (
                      [
                        'tiktok-coins',
                        'uk-accounts',
                        'tiktok-services',
                        'instagram-services',
                        'youtube-services',
                        'facebook-services',
                        'whatsapp-services',
                        'success-stories',
                        'contact-us',
                      ].includes(target)
                    ) {
                      onNavigateRoute(target);
                    } else {
                      onNavigateRoute('tiktok-coins');
                    }
                  }}
                  className="rounded-lg bg-[#06B6D4]/15 px-2.5 py-1 font-semibold text-[#06B6D4] hover:text-[#F3E5AB] whitespace-nowrap"
                >
                  {activeAnnouncement.cta_label}
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  aria-label="Dismiss announcement"
                  className="text-zinc-400 hover:text-white p-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 mx-auto max-w-7xl px-3 py-7 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Vibrant Copy + CTAs + Quick Suite Badges */}
          <motion.div
            initial={settings.animationsEnabled ? { opacity: 0, y: 14 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:col-span-6"
          >
            <p className="mb-2.5 text-[11px] sm:text-xs font-semibold tracking-[0.18em] text-[#06B6D4] uppercase">
              {settings.tagline}
            </p>
            <h1
              className="font-display font-bold leading-[1.08] tracking-tight text-white"
              style={{ fontSize: 'clamp(1.75rem, 3.8vw, 3.4rem)' }}
            >
              {settings.heroHeading}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              {settings.heroSubheading}
            </p>

            {/* Responsive Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onNavigateRoute('tiktok-coins')}
                className="mr7-cta-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <span>Explore Services</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 rounded-xl border border-[#7C3AED]/60 bg-[#14112B] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-zinc-100 transition-colors hover:border-[#EC4899] hover:text-white whitespace-nowrap"
              >
                <span>Get Started</span>
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#0C1F18] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-medium text-zinc-100 transition-colors hover:border-[#25D366] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>Contact on WhatsApp</span>
              </a>
            </div>

            {/* Compact Animated Social Launchers */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {quickSuites.map((item, idx) => (
                <motion.button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigateRoute(item.route)}
                  whileHover={settings.animationsEnabled ? { y: -3, scale: 1.04 } : undefined}
                  whileTap={settings.animationsEnabled ? { scale: 0.96 } : undefined}
                  animate={settings.animationsEnabled ? { y: [0, -2, 0] } : undefined}
                  transition={{
                    duration: 3.2,
                    repeat: Infinity,
                    delay: idx * 0.25,
                    ease: 'easeInOut',
                  }}
                  className={`mr7-glass flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-medium text-zinc-100 transition-colors ${item.ring}`}
                >
                  <PlatformBrandIcon platform={item.icon} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Top Hero Showcase Banner + Multi-Image Colorful Showcase Strip */}
          <motion.div
            initial={settings.animationsEnabled ? { opacity: 0, scale: 0.98 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3 lg:col-span-6"
          >
            {/* Primary Showcase Banner */}
            <div className="mr7-shimmer-sheen relative h-52 sm:h-64 lg:h-72 overflow-hidden rounded-2xl border border-[#7C3AED]/50 bg-[#10101A] shadow-[0_0_45px_-14px_rgba(124,58,237,0.55)]">
              {!heroImgFailed && settings.heroBannerImage ? (
                <img
                  src={settings.heroBannerImage}
                  alt="MR7 International Digital Marketplace"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center mr7-animated-aurora p-6">
                  <span className="font-display text-3xl font-bold mr7-vibrant-text">
                    {settings.brandName}
                  </span>
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06060B]/95 via-[#06060B]/20 to-transparent"
                aria-hidden="true"
              />

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#06B6D4] uppercase tracking-wider">
                      MR7 Premier Visual Showcase
                    </p>
                    <p className="mt-0.5 font-mono-tabular text-xs sm:text-sm text-zinc-100 truncate">
                      WhatsApp {settings.whatsappDisplay} · 10 Digital Suites
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('uk-accounts')}
                    className="gold-gradient-btn rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    View UK Suite
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Colorful Showcase Thumbnails Directly Above Circular Collections */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {SHOWCASE_CARDS.map((card, i) => (
                <motion.button
                  key={card.route}
                  type="button"
                  onClick={() => onNavigateRoute(card.route)}
                  whileHover={settings.animationsEnabled ? { y: -3 } : undefined}
                  whileTap={settings.animationsEnabled ? { scale: 0.97 } : undefined}
                  initial={settings.animationsEnabled ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.08 + i * 0.05 }}
                  className={`group relative overflow-hidden rounded-xl border bg-[#0E0E18] text-left transition-all ${card.border}`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A0A12]">
                    <img
                      src={card.image}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-2 sm:p-2.5">
                    <p className={`truncate text-[11px] font-bold ${card.accent}`}>
                      {card.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-zinc-400">
                      {card.subtitle}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
