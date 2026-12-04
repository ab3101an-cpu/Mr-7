import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ExternalLink,
  Megaphone,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AdPlacement,
  AdvertisementItem,
  PageRoute,
  SiteSettings,
} from '../shared/types.ts';

export function isSafeAdHref(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function trackAdEvent(adId: number, type: 'impression' | 'click') {
  try {
    await fetch(`/api/ads/${adId}/${type}`, { method: 'POST' });
  } catch {
    // Non-blocking analytics call
  }
}

interface AdPlacementSlotProps {
  placement: AdPlacement;
  advertisements: AdvertisementItem[];
  className?: string;
}

export const AdPlacementSlot: React.FC<AdPlacementSlotProps> = ({
  placement,
  advertisements,
  className = '',
}) => {
  const trackedRef = useRef<Set<number>>(new Set());
  const [muted, setMuted] = useState(true);

  const matchingAds = useMemo(
    () =>
      advertisements.filter(
        (ad) => ad.is_active && ad.placements.includes(placement)
      ),
    [advertisements, placement]
  );

  const activeAd = matchingAds[0];

  useEffect(() => {
    if (activeAd && !trackedRef.current.has(activeAd.id)) {
      trackedRef.current.add(activeAd.id);
      void trackAdEvent(activeAd.id, 'impression');
    }
  }, [activeAd]);

  if (!activeAd) return null;

  const safeHref = formatAdUrl(activeAd.destination_url);

  const handleAdClick = () => {
    void trackAdEvent(activeAd.id, 'click');
  };

  return (
    <section
      aria-label="Sponsored Advertisement"
      className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-r from-[#11101E] via-[#0B0C16] to-[#0E1722] p-4 sm:p-5 shadow-lg">
        <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-widest text-zinc-400">
          <span className="inline-flex items-center gap-1.5 text-[#F3E5AB]">
            <Megaphone className="h-3 w-3" />
            <span>Sponsored Partner Highlight</span>
          </span>
          <span className="text-zinc-500">Ad</span>
        </div>

        {activeAd.ad_type === 'link' || !activeAd.media_url ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-white sm:text-lg">
                {activeAd.title}
              </h3>
              {activeAd.description && (
                <p className="mt-1 text-xs leading-relaxed text-zinc-300">
                  {activeAd.description}
                </p>
              )}
            </div>
            {safeHref && (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleAdClick}
                className="mr7-cta-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold whitespace-nowrap"
              >
                <span>{activeAd.cta_label || 'Visit Website'}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ) : activeAd.ad_type === 'video' ? (
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black md:col-span-5">
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleAdClick}
                  className="block cursor-pointer"
                >
                  <video
                    src={activeAd.media_url}
                    autoPlay
                    loop
                    playsInline
                    muted={muted}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </a>
              ) : (
                <video
                  src={activeAd.media_url}
                  autoPlay
                  loop
                  playsInline
                  muted={muted}
                  className="aspect-[16/9] w-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMuted((m) => !m);
                }}
                aria-label={muted ? 'Unmute video ad' : 'Mute video ad'}
                className="absolute bottom-2.5 right-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-black"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
            <div className="space-y-3 md:col-span-7">
              <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                {activeAd.title}
              </h3>
              {activeAd.description && (
                <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {activeAd.description}
                </p>
              )}
              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleAdClick}
                  className="mr7-cta-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
                >
                  <span>{activeAd.cta_label || 'Visit Website'}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-white/10 bg-black md:col-span-5">
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleAdClick}
                  className="block"
                >
                  <img
                    src={activeAd.media_url}
                    alt={activeAd.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/9] max-h-44 w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                  />
                </a>
              ) : (
                <img
                  src={activeAd.media_url}
                  alt={activeAd.title}
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] max-h-44 w-full object-cover"
                />
              )}
            </div>
            <div className="space-y-3 md:col-span-7">
              <h3 className="font-display text-lg font-bold text-white sm:text-xl">
                {activeAd.title}
              </h3>
              {activeAd.description && (
                <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
                  {activeAd.description}
                </p>
              )}
              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleAdClick}
                  className="mr7-cta-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
                >
                  <span>{activeAd.cta_label || 'Visit Website'}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface TimedAdSchedulerProps {
  advertisements: AdvertisementItem[];
  settings: SiteSettings;
  activeRoute: PageRoute;
  isSuppressed: boolean;
}

function formatAdUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://') return '';
  if (isSafeAdHref(trimmed)) return trimmed;
  if (
    !trimmed.includes(':') &&
    !trimmed.startsWith('/') &&
    !trimmed.startsWith('#') &&
    /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)
  ) {
    const withHttps = `https://${trimmed}`;
    if (isSafeAdHref(withHttps)) return withHttps;
  }
  return '';
}

interface FullScreenAdModalProps {
  ad: AdvertisementItem;
  closeDelaySeconds: number;
  isPreview?: boolean;
  onClose: () => void;
}

export const FullScreenAdModal: React.FC<FullScreenAdModalProps> = ({
  ad,
  closeDelaySeconds,
  isPreview = false,
  onClose,
}) => {
  const [closeUnlockLeft, setCloseUnlockLeft] = useState(
    Math.max(0, Math.min(60, closeDelaySeconds))
  );
  const [muted, setMuted] = useState(!ad.sound_enabled);

  useEffect(() => {
    setCloseUnlockLeft(Math.max(0, Math.min(60, closeDelaySeconds)));
    setMuted(!ad.sound_enabled);
  }, [ad.id, ad.sound_enabled, closeDelaySeconds]);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    if (closeUnlockLeft <= 0) return;
    const tick = window.setTimeout(() => {
      setCloseUnlockLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(tick);
  }, [closeUnlockLeft]);

  const safeHref = formatAdUrl(ad.destination_url);

  const renderMediaContent = () => {
    if (ad.ad_type === 'video' && ad.media_url) {
      return (
        <video
          src={ad.media_url}
          autoPlay
          loop
          playsInline
          muted={muted}
          className="h-full w-full object-cover"
        />
      );
    }

    if (ad.media_url) {
      return (
        <img
          src={ad.media_url}
          alt={ad.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      );
    }

    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F0B24] via-[#07070D] to-[#081A24] px-6 text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-[#F3E5AB]">
          <Megaphone className="h-4 w-4" />
          <span>Sponsored Spotlight</span>
        </div>
        <h2 className="max-w-4xl font-display text-3xl font-bold text-white sm:text-6xl">
          {ad.title}
        </h2>
        {ad.description && (
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-xl">
            {ad.description}
          </p>
        )}
        {safeHref && (
          <span className="mr7-cta-primary mt-8 inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-sm font-bold shadow-2xl">
            <span>{ad.cta_label || 'Visit Website'}</span>
            <ExternalLink className="h-4 w-4" />
          </span>
        )}
      </div>
    );
  };

  const modalNode = (
    <motion.div
      key={`mr7-fullscreen-ad-${ad.id}`}
      initial={{ opacity: 0, scale: 1.03 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[99999] h-[100dvh] w-full overflow-hidden bg-black select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Promotional Advertisement"
    >
      {/* Top-Left Minimal Ad Tag */}
      <div className="pointer-events-none fixed left-4 top-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F3E5AB] backdrop-blur-md">
        <Megaphone className="h-3.5 w-3.5" />
        <span>{isPreview ? 'Full-Screen Preview' : 'Sponsored Ad'}</span>
      </div>

      {/* Top-Right 30s Skip / Close (X) Control */}
      <div className="fixed right-4 top-4 z-30 flex items-center gap-2">
        {closeUnlockLeft > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-black/85 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md">
            <SkipForward className="h-3.5 w-3.5 text-[#F3E5AB]" />
            <span className="font-mono-tabular">
              Skip Ad in {closeUnlockLeft}s
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            aria-label="Skip and close advertisement"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-black/90 px-4 py-2 text-xs font-bold text-white shadow-2xl backdrop-blur-md transition-transform hover:scale-105 hover:border-[#D4AF37] hover:text-[#F3E5AB]"
          >
            <span>Skip Ad</span>
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Sound Toggle for Video Ads (isolated from background link click) */}
      {ad.ad_type === 'video' && ad.media_url && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMuted((m) => !m);
          }}
          aria-label={muted ? 'Unmute video ad' : 'Mute video ad'}
          className="fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/80 text-white shadow-xl backdrop-blur-md hover:border-[#06B6D4]"
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      )}

      {/* Entire Full-Screen Background / Media Clickable -> Redirects to Destination URL */}
      {safeHref ? (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (!isPreview) {
              void trackAdEvent(ad.id, 'click');
            }
            onClose();
          }}
          className="fixed inset-0 block h-[100dvh] w-full cursor-pointer"
        >
          {renderMediaContent()}
        </a>
      ) : (
        <div className="fixed inset-0 h-[100dvh] w-full">
          {renderMediaContent()}
        </div>
      )}
    </motion.div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};

export const TimedAdScheduler: React.FC<TimedAdSchedulerProps> = ({
  advertisements,
  settings,
  activeRoute,
  isSuppressed,
}) => {
  const [activeAd, setActiveAd] = useState<AdvertisementItem | null>(null);
  const lastShownIdRef = useRef<number | null>(null);
  const sessionCountsRef = useRef<Map<number, number>>(new Map());

  const activeRouteRef = useRef(activeRoute);
  const isSuppressedRef = useRef(isSuppressed);
  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);
  useEffect(() => {
    isSuppressedRef.current = isSuppressed;
  }, [isSuppressed]);

  const eligibleAds = useMemo(
    () =>
      advertisements.filter(
        (ad) =>
          ad.is_active &&
          (ad.placements.includes('timed_popup') || ad.placements.length > 0)
      ),
    [advertisements]
  );

  // Schedule next full-screen popup automatically at the configured interval after close.
  useEffect(() => {
    if (!settings.adSchedulerEnabled || eligibleAds.length === 0 || activeAd !== null) {
      return;
    }

    const intervalSeconds = Math.max(
      5,
      settings.adIntervalSeconds || (settings.adIntervalMinutes || 5) * 60
    );
    const intervalMs = intervalSeconds * 1000;

    const triggerNextPopup = () => {
      if (
        activeRouteRef.current === 'checkout' ||
        activeRouteRef.current === 'admin' ||
        isSuppressedRef.current
      ) {
        return false;
      }
      const activeEl = document.activeElement;
      if (
        activeEl &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName)
      ) {
        return false;
      }

      const withinLimit = eligibleAds.filter((ad) => {
        const limit = ad.frequency_limit || 20;
        const count = sessionCountsRef.current.get(ad.id) || 0;
        return count < limit;
      });
      const sourcePool = withinLimit.length > 0 ? withinLimit : eligibleAds;
      const nonRepeat = sourcePool.filter((a) => a.id !== lastShownIdRef.current);
      const pool = nonRepeat.length > 0 ? nonRepeat : sourcePool;
      const chosen = pool[0];
      if (!chosen) return false;

      lastShownIdRef.current = chosen.id;
      sessionCountsRef.current.set(
        chosen.id,
        (sessionCountsRef.current.get(chosen.id) || 0) + 1
      );

      setActiveAd(chosen);
      void trackAdEvent(chosen.id, 'impression');
      return true;
    };

    const timer = window.setTimeout(() => {
      const shown = triggerNextPopup();
      if (!shown) {
        window.setTimeout(() => {
          triggerNextPopup();
        }, 5000);
      }
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [
    activeAd,
    settings.adSchedulerEnabled,
    settings.adIntervalSeconds,
    settings.adIntervalMinutes,
    eligibleAds,
  ]);

  return (
    <AnimatePresence>
      {activeAd && (
        <FullScreenAdModal
          key={`ad-modal-${activeAd.id}`}
          ad={activeAd}
          closeDelaySeconds={Number(settings.adCloseDelaySeconds ?? 30)}
          onClose={() => setActiveAd(null)}
        />
      )}
    </AnimatePresence>
  );
};
