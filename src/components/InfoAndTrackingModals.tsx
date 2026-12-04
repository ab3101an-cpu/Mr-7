import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Coins,
  Crown,
  Gift,
  Mail,
  Megaphone,
  MessageCircle,
  Search,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import type { PageRoute, PromoPopup, SiteSettings } from '../shared/types.ts';
import type { InfoModalTopic } from './Navbar.tsx';
import { buildWhatsAppUrl } from '../shared/pricing.ts';

interface InfoModalProps {
  topic: InfoModalTopic | null;
  settings: SiteSettings;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({
  topic,
  settings,
  onClose,
}) => {
  const [trackCode, setTrackCode] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<{
    order_code: string;
    customer_name: string;
    customer_phone_masked: string;
    service_name: string;
    package_name: string;
    quantity: number;
    total_amount: number;
    status: string;
    tracking_note?: string;
    tracking_stage?: number;
    updated_at?: string;
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    setTrackLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(trackCode.trim())}`
      );
      const data = await res.json();
      if (!res.ok) setTrackError(data.error || 'Order not found.');
      else setTrackedOrder(data.order);
    } catch {
      setTrackError('Unable to reach order tracking service.');
    } finally {
      setTrackLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {topic && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 340, damping: 26 }}
            className="mr7-glass relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-zinc-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {topic === 'tracking' && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.18em] text-[#06B6D4] uppercase">
                    Live Database Lookup
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white">
                    Order Tracking
                  </h3>
                  <p className="mt-1 text-sm text-zinc-400">
                    Enter your MR7 order reference code (e.g., MR7-2026-123456).
                  </p>
                </div>

                <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      required
                      value={trackCode}
                      onChange={(e) => setTrackCode(e.target.value)}
                      placeholder="MR7-2026-XXXXXX"
                      className="font-mono-tabular h-11 w-full rounded-xl border border-white/15 bg-[#09090D] pl-10 pr-4 text-sm uppercase text-white focus:border-[#06B6D4] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={trackLoading}
                    className="mr7-cta-primary rounded-xl px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
                  >
                    {trackLoading ? 'Checking...' : 'Track Order'}
                  </button>
                </form>

                {trackError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                    {trackError}
                  </div>
                )}

                {trackedOrder && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-[#06B6D4]/30 bg-[#0A0A0E] p-5 space-y-3 text-sm"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <span className="font-mono-tabular font-semibold text-white">
                        {trackedOrder.order_code}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold uppercase text-[#F3E5AB]">
                        Status: {trackedOrder.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-zinc-500">Customer: </span>
                        <span className="text-zinc-200">{trackedOrder.customer_name}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500">Phone: </span>
                        <span className="font-mono-tabular text-zinc-200">
                          {trackedOrder.customer_phone_masked}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500">Service: </span>
                        <span className="text-zinc-200">{trackedOrder.service_name}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500">Amount: </span>
                        <span className="font-mono-tabular text-[#F3E5AB]">
                          Rs. {trackedOrder.total_amount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    {trackedOrder.tracking_note && (
                      <div className="border-t border-white/10 pt-3 text-xs">
                        <p className="font-semibold text-[#06B6D4]">Live Status Update</p>
                        <p className="mt-1 text-zinc-200">{trackedOrder.tracking_note}</p>
                        {trackedOrder.updated_at && (
                          <p className="mt-1 text-[10px] text-zinc-500">
                            Last updated: {new Date(trackedOrder.updated_at).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            )}

            {topic === 'about' && (
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#EC4899] uppercase">
                  International Marketplace
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  About {settings.brandName}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-300">
                  {settings.brandName} is an international digital social media marketplace uniting
                  authorized TikTok coin fulfillment, UK account readiness consulting, and
                  policy-compliant growth campaigns across TikTok, Instagram, YouTube, Facebook, and
                  WhatsApp.
                </p>
              </div>
            )}

            {topic === 'contact' && (
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-bold text-white">Contact Us</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      'Hello MR7 Support, I need assistance.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mr7-card flex items-center gap-3 rounded-xl p-4"
                  >
                    <MessageCircle className="h-5 w-5 text-[#25D366]" />
                    <div>
                      <p className="text-xs text-zinc-400">WhatsApp</p>
                      <p className="font-mono-tabular text-sm font-semibold text-white">
                        {settings.whatsappDisplay}
                      </p>
                    </div>
                  </a>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="mr7-card flex items-center gap-3 rounded-xl p-4"
                  >
                    <Mail className="h-5 w-5 text-[#06B6D4]" />
                    <div>
                      <p className="text-xs text-zinc-400">Email</p>
                      <p className="truncate text-sm font-semibold text-white">
                        {settings.contactEmail}
                      </p>
                    </div>
                  </a>
                </div>
              </div>
            )}

            {topic === 'faqs' && (
              <div className="space-y-4 text-sm">
                <h3 className="font-display text-2xl font-bold text-white">FAQs</h3>
                <div className="space-y-3">
                  <p className="text-zinc-300">
                    <strong className="text-[#F3E5AB]">Password-Free Fulfillment:</strong> MR7 never
                    asks for your TikTok or social media passwords.
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-[#06B6D4]">Custom Coins Calculator:</strong> Starts from{' '}
                    {settings.coinMinQuantity} coins and scales instantaneously using active package
                    tiers.
                  </p>
                  <p className="text-zinc-300">
                    <strong className="text-[#EC4899]">UK Accounts Compliance:</strong> Setup
                    consulting and LIVE/monetization guidance are subject to official TikTok rules.
                  </p>
                </div>
              </div>
            )}

            {topic === 'privacy' && (
              <div className="space-y-3 text-sm text-zinc-300">
                <h3 className="font-display text-2xl font-bold text-white">Privacy Policy</h3>
                <p>
                  {settings.brandName} stores only order contact details required to fulfill and track
                  customer requests. Social login passwords are never collected.
                </p>
              </div>
            )}

            {topic === 'terms' && (
              <div className="space-y-3 text-sm text-zinc-300">
                <h3 className="font-display text-2xl font-bold text-white">
                  Terms &amp; Conditions
                </h3>
                <p>
                  All services operate in accordance with platform guidelines. Monetization and LIVE
                  eligibility remain subject to each platform&apos;s policies.
                </p>
              </div>
            )}

            {topic === 'refund' && (
              <div className="space-y-3 text-sm text-zinc-300">
                <h3 className="font-display text-2xl font-bold text-white">Refund Policy</h3>
                <p>
                  Pending orders may be cancelled prior to fulfillment via WhatsApp (
                  {settings.whatsappDisplay}).
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface PromoPopupManagerProps {
  popups: PromoPopup[];
  whatsappNumber: string;
  animationsEnabled?: boolean;
  onNavigateRoute: (route: PageRoute) => void;
}

function getPopupVisualTheme(type: PromoPopup['popup_type']) {
  switch (type) {
    case 'earning':
      return {
        gradient: 'from-[#D4AF37] via-[#F3E5AB] to-[#EC4899]',
        iconBg: 'bg-gradient-to-br from-[#D4AF37] to-[#B38728] text-zinc-950',
        subtitleColor: 'text-[#F3E5AB]',
        Icon: Crown,
      };
    case 'discount':
    case 'offer':
      return {
        gradient: 'from-[#EC4899] via-[#7C3AED] to-[#06B6D4]',
        iconBg: 'bg-gradient-to-br from-[#EC4899] to-[#7C3AED] text-white',
        subtitleColor: 'text-[#06B6D4]',
        Icon: Tag,
      };
    case 'support':
      return {
        gradient: 'from-[#25D366] via-[#06B6D4] to-[#2563EB]',
        iconBg: 'bg-gradient-to-br from-[#25D366] to-[#059669] text-white',
        subtitleColor: 'text-[#25D366]',
        Icon: MessageCircle,
      };
    case 'announcement':
      return {
        gradient: 'from-[#06B6D4] via-[#2563EB] to-[#7C3AED]',
        iconBg: 'bg-gradient-to-br from-[#06B6D4] to-[#2563EB] text-white',
        subtitleColor: 'text-[#06B6D4]',
        Icon: Megaphone,
      };
    case 'review':
      return {
        gradient: 'from-[#F3E5AB] via-[#EC4899] to-[#7C3AED]',
        iconBg: 'bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white',
        subtitleColor: 'text-[#F3E5AB]',
        Icon: Gift,
      };
    case 'welcome':
    default:
      return {
        gradient: 'from-[#D4AF37] via-[#06B6D4] to-[#EC4899]',
        iconBg: 'bg-gradient-to-br from-[#D4AF37] via-[#EC4899] to-[#7C3AED] text-white',
        subtitleColor: 'text-[#06B6D4]',
        Icon: Coins,
      };
  }
}

export const PromoPopupManager: React.FC<PromoPopupManagerProps> = ({
  popups,
  whatsappNumber,
  animationsEnabled = true,
  onNavigateRoute,
}) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [pausedHover, setPausedHover] = useState(false);

  const activePopups = popups.filter((p) => p.is_active);

  // Trigger after dwell timer (>= 10s) cleanly so popups always show reliably
  useEffect(() => {
    if (dismissed || activePopups.length === 0 || activeIndex !== null) return;
    const firstDelayMs = Math.max(10, activePopups[0]?.delay_seconds || 10) * 1000;
    const timer = window.setTimeout(() => {
      setActiveIndex(0);
    }, firstDelayMs);
    return () => window.clearTimeout(timer);
  }, [activePopups, activeIndex, dismissed]);

  // Smoothly cycle through multiple active popups when open (pauses while hovered)
  useEffect(() => {
    if (dismissed || activeIndex === null || activePopups.length <= 1 || pausedHover) {
      return;
    }
    const rotateTimer = window.setInterval(() => {
      setActiveIndex((idx) => (idx === null ? 0 : (idx + 1) % activePopups.length));
    }, 9000);
    return () => window.clearInterval(rotateTimer);
  }, [dismissed, activeIndex, activePopups.length, pausedHover]);

  if (activePopups.length === 0) return null;

  const activePopup =
    activeIndex !== null ? activePopups[activeIndex % activePopups.length] || null : null;

  const handleNavigateTarget = () => {
    if (!activePopup) return;
    const target = activePopup.cta_target;
    setDismissed(true);
    setActiveIndex(null);

    const routes: PageRoute[] = [
      'home',
      'tiktok-coins',
      'uk-accounts',
      'tiktok-services',
      'instagram-services',
      'youtube-services',
      'facebook-services',
      'whatsapp-services',
      'success-stories',
      'contact-us',
    ];
    if (routes.includes(target as PageRoute)) {
      onNavigateRoute(target as PageRoute);
    } else {
      onNavigateRoute('tiktok-coins');
    }
  };

  const theme = activePopup ? getPopupVisualTheme(activePopup.popup_type) : null;
  const MedallionIcon = theme?.Icon || Sparkles;

  return (
    <>
      <AnimatePresence>
        {activePopup && !dismissed && theme && (
          <motion.aside
            key="mr7-promo-popup-frame"
            initial={animationsEnabled ? { opacity: 0, y: 34, scale: 0.9 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animationsEnabled ? { opacity: 0, y: 20, scale: 0.92 } : { opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onMouseEnter={() => setPausedHover(true)}
            onMouseLeave={() => setPausedHover(false)}
            className={`fixed bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 z-40 sm:w-full max-w-sm rounded-2xl p-[1.5px] bg-gradient-to-r ${theme.gradient} shadow-[0_24px_60px_-14px_rgba(124,58,237,0.6)]`}
            aria-label="Promotional Notice"
          >
            <div className="mr7-shimmer-sheen relative rounded-[15px] bg-[#0B0B15]/95 p-4 sm:p-5 backdrop-blur-xl">
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                  setDismissed(true);
                }}
                aria-label="Close popup"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-400 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activePopup.id}
                  initial={animationsEnabled ? { opacity: 0, x: 18 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  exit={animationsEnabled ? { opacity: 0, x: -18 } : { opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex items-start gap-3 pr-7">
                    <motion.div
                      animate={
                        animationsEnabled
                          ? { y: [0, -4, 0], rotate: [0, 3, -3, 0] }
                          : undefined
                      }
                      transition={{
                        duration: 3.6,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-lg ${theme.iconBg}`}
                    >
                      <MedallionIcon className="h-5 w-5" />
                    </motion.div>

                    <div className="min-w-0 flex-1">
                      <p className={`text-[11px] font-semibold tracking-wide ${theme.subtitleColor}`}>
                        {activePopup.subtitle}
                      </p>
                      <h4 className="mt-0.5 font-display text-base font-bold leading-snug text-white sm:text-lg">
                        {activePopup.title}
                      </h4>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                    {activePopup.message}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                    {activePopup.cta_target === 'whatsapp' ? (
                      <a
                        href={buildWhatsAppUrl(
                          whatsappNumber,
                          `Hello MR7, regarding: ${activePopup.title}`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          setActiveIndex(null);
                          setDismissed(true);
                        }}
                        className="mr7-cta-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
                      >
                        <span>{activePopup.cta_label}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNavigateTarget}
                        className="mr7-cta-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
                      >
                        <span>{activePopup.cta_label}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {activePopups.length > 1 && (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1" aria-label="Offer slides">
                          {activePopups.map((p, idx) => (
                            <button
                              key={p.id}
                              type="button"
                              aria-label={`Show offer ${idx + 1}`}
                              onClick={() => setActiveIndex(idx)}
                              className={`h-1.5 rounded-full transition-all ${
                                idx === (activeIndex ?? 0) % activePopups.length
                                  ? 'w-5 bg-[#F3E5AB]'
                                  : 'w-1.5 bg-white/25 hover:bg-white/50'
                              }`}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((idx) =>
                              idx === null ? 0 : (idx + 1) % activePopups.length
                            )
                          }
                          className="text-xs font-medium text-zinc-300 hover:text-[#F3E5AB] whitespace-nowrap"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Compact Re-open Offers Pill Trigger when user closes or before first timer */}
      <AnimatePresence>
        {(dismissed || activeIndex === null) && (
          <motion.button
            key="mr7-offers-launcher"
            type="button"
            initial={animationsEnabled ? { opacity: 0, scale: 0.85, y: 16 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={animationsEnabled ? { opacity: 0, scale: 0.85, y: 12 } : { opacity: 0 }}
            whileHover={animationsEnabled ? { y: -2, scale: 1.03 } : undefined}
            whileTap={animationsEnabled ? { scale: 0.96 } : undefined}
            onClick={() => {
              setDismissed(false);
              setActiveIndex(0);
            }}
            className="fixed bottom-4 left-4 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#0E0E1A]/95 px-4 text-xs font-semibold text-[#F3E5AB] shadow-[0_10px_30px_-8px_rgba(212,175,55,0.45)] backdrop-blur-md hover:border-[#EC4899] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
            <span>Special Offers ({activePopups.length})</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};
