import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  MessageCircle,
  Play,
  Receipt,
  Smartphone,
  TrendingUp,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { StoryCategoryType, SuccessStory } from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';

function getCategoryLabel(storyType: StoryCategoryType): string {
  switch (storyType) {
    case 'tiktok_earning':
      return 'TikTok Earning';
    case 'withdrawal_proof':
      return 'Withdrawal Proof';
    case 'growth_analytics':
      return 'Account Growth';
    case 'whatsapp_review':
    case 'whatsapp_card':
    case 'review':
      return 'WhatsApp Review';
    case 'video_testimonial':
      return 'Video Story';
    default:
      return 'Customer Story';
  }
}

interface SmartphoneStoryMockupProps {
  story: SuccessStory;
  compact?: boolean;
}

export const SmartphoneStoryMockup: React.FC<SmartphoneStoryMockupProps> = ({
  story,
  compact = false,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const hasCustomImage = Boolean(story.image_url) && !imgErr;
  const catLabel = getCategoryLabel(story.story_type);

  return (
    <div
      className={`relative mx-auto w-full rounded-[1.85rem] border-[3px] border-zinc-800 bg-[#07080F] p-2.5 shadow-[0_18px_40px_-18px_rgba(6,182,212,0.3)] ${
        compact ? 'max-w-[290px]' : 'max-w-[340px]'
      }`}
    >
      {/* Top Speaker Notch */}
      <div className="mx-auto mb-2 flex items-center justify-center gap-1.5">
        <span className="h-1 w-12 rounded-full bg-zinc-700" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
      </div>

      {/* Screen Content */}
      <div className="overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#0B0D17]">
        {/* Status Strip */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#101220] px-3 py-1.5 text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <PlatformBrandIcon platform={story.platform} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-semibold text-zinc-200">{catLabel}</span>
          </div>
          <span
            className={`font-mono-tabular font-semibold shrink-0 ${
              story.is_demo ? 'text-[#F3E5AB]' : 'text-[#25D366]'
            }`}
          >
            {story.is_demo ? 'SAMPLE' : 'VERIFIED'}
          </span>
        </div>

        {hasCustomImage ? (
          <div className="relative bg-black">
            <img
              src={story.image_url}
              alt={story.headline}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="aspect-[9/11] w-full object-cover object-top"
            />
          </div>
        ) : story.story_type === 'tiktok_earning' ? (
          /* Built-in UI Mockup: TikTok Creator Earning Dashboard */
          <div className="space-y-3 bg-gradient-to-b from-[#0E101D] to-[#080910] p-3.5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                Creator Rewards Studio
              </span>
              <DollarSign className="h-4 w-4 text-[#06B6D4]" />
            </div>

            <div className="rounded-xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#0F202C] to-[#131126] p-3">
              <p className="text-[10px] text-zinc-400">
                {story.is_demo ? 'Demo Estimated Balance' : 'Verified Rewards Balance'}
              </p>
              <p className="mt-0.5 font-mono-tabular text-xl font-bold text-[#F3E5AB]">
                {story.metric_label.includes('$')
                  ? story.metric_label.replace('SAMPLE · ', '')
                  : '$842.60 USD'}
              </p>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-[#06B6D4]">
                <TrendingUp className="h-3 w-3" />
                <span>UK Creator Region · Active</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg border border-white/10 bg-[#121422] p-2">
                <p className="text-zinc-500">RPM Rate</p>
                <p className="mt-0.5 font-mono-tabular font-semibold text-white">$0.94</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#121422] p-2">
                <p className="text-zinc-500">Qualified Views</p>
                <p className="mt-0.5 font-mono-tabular font-semibold text-white">896.4K</p>
              </div>
            </div>

            {/* Sparkline Bars */}
            <div className="flex h-12 items-end gap-1.5 rounded-lg border border-white/5 bg-[#0A0B12] px-2.5 py-2">
              {[32, 48, 42, 65, 58, 82, 95].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-gradient-to-t from-[#7C3AED] to-[#06B6D4]"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        ) : story.story_type === 'withdrawal_proof' ? (
          /* Built-in UI Mockup: Withdrawal Settlement Screen */
          <div className="space-y-3 bg-gradient-to-b from-[#0A1815] to-[#080910] p-3.5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                Payout Confirmation
              </span>
              <Receipt className="h-4 w-4 text-[#25D366]" />
            </div>

            <div className="rounded-xl border border-[#25D366]/35 bg-[#0D211A] p-3 text-center">
              <p className="text-[10px] uppercase tracking-wider text-emerald-200">
                {story.is_demo ? 'Sample Transfer Receipt' : 'Completed Transfer'}
              </p>
              <p className="mt-1 font-mono-tabular text-xl font-bold text-white">
                {story.metric_label.includes('$')
                  ? story.metric_label.replace('SAMPLE · ', '')
                  : '$520.00 Settled'}
              </p>
              <p className="mt-1 text-[10px] text-emerald-300">
                Status: Processed to Payout Account
              </p>
            </div>

            <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#10131C] p-2.5 text-[10px]">
              <div className="flex justify-between text-zinc-400">
                <span>Region Setup</span>
                <span className="font-medium text-white">United Kingdom</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Settlement Channel</span>
                <span className="font-medium text-[#F3E5AB]">Verified Wallet</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Client Slot</span>
                <span className="font-mono-tabular text-zinc-200">{story.client_name}</span>
              </div>
            </div>
          </div>
        ) : story.story_type === 'growth_analytics' ? (
          /* Built-in UI Mockup: Account Growth Analytics Screen */
          <div className="space-y-3 bg-gradient-to-b from-[#151026] to-[#080910] p-3.5 text-left">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-[#EC4899] uppercase">
                28-Day Reach Analytics
              </span>
              <BarChart3 className="h-4 w-4 text-[#EC4899]" />
            </div>

            <div className="rounded-xl border border-[#7C3AED]/40 bg-[#131024] p-3">
              <p className="text-[10px] text-zinc-400">
                {story.is_demo ? 'Sample Growth Chart' : 'Verified Account Analytics'}
              </p>
              <p className="mt-0.5 font-mono-tabular text-lg font-bold mr7-vibrant-text">
                {story.metric_label.replace('SAMPLE · ', '')}
              </p>

              {/* SVG Upward Analytics Trajectory */}
              <svg
                viewBox="0 0 220 64"
                className="mt-2 h-14 w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`grad-${story.id}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#7C3AED" />
                    <stop offset="50%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#D4AF37" />
                  </linearGradient>
                </defs>
                <polyline
                  fill="none"
                  stroke={`url(#grad-${story.id})`}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="4,56 36,49 68,51 102,35 138,29 172,16 214,6"
                />
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg border border-white/10 bg-[#121220] p-2">
                <p className="text-zinc-500">Completion Rate</p>
                <p className="mt-0.5 font-mono-tabular font-semibold text-[#06B6D4]">+68%</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#121220] p-2">
                <p className="text-zinc-500">For You Reach</p>
                <p className="mt-0.5 font-mono-tabular font-semibold text-[#F3E5AB]">+3.4x</p>
              </div>
            </div>
          </div>
        ) : (
          /* Built-in UI Mockup: WhatsApp Customer Review Chat Screen */
          <div className="bg-[#0B141A] text-left">
            <div className="flex items-center justify-between bg-[#075E54] px-3 py-2 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#128C7E] text-[10px] font-bold">
                  MR7
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold">{story.client_name}</p>
                  <p className="truncate text-[9px] text-emerald-100">
                    {story.is_demo ? 'Demo Review Card' : 'WhatsApp Verified'}
                  </p>
                </div>
              </div>
              <MessageCircle className="h-3.5 w-3.5 text-emerald-100 shrink-0" />
            </div>

            <div className="space-y-2.5 p-3">
              <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-none bg-[#005C4B] px-2.5 py-2 text-[10px] text-emerald-50">
                <p>MR7 Support: Checking in on your {story.service_used} order!</p>
              </div>
              <div className="mr-auto max-w-[92%] rounded-xl rounded-tl-none bg-[#1F2C34] px-2.5 py-2 text-[11px] leading-relaxed text-zinc-100">
                <p>&ldquo;{story.quote}&rdquo;</p>
                <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-emerald-300">
                  <span>{story.is_demo ? 'Sample' : 'Approved'}</span>
                  <CheckCheck className="h-3 w-3" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Gesture Bar */}
      <div className="mx-auto mt-2 h-1 w-16 rounded-full bg-zinc-700" />
    </div>
  );
};

interface SuccessStoriesPageProps {
  stories: SuccessStory[];
  animationsEnabled?: boolean;
  onBackHome: () => void;
  onSelectStoryIndex: (index: number) => void;
}

export const SuccessStoriesPage: React.FC<SuccessStoriesPageProps> = ({
  stories,
  onBackHome,
  onSelectStoryIndex,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const pageSize = 9;

  const filtered = useMemo(() => {
    return stories.filter((s) => {
      if (platformFilter !== 'all' && s.platform !== platformFilter) return false;
      if (categoryFilter === 'all') return true;
      if (categoryFilter === 'whatsapp_review') {
        return (
          s.story_type === 'whatsapp_review' ||
          s.story_type === 'whatsapp_card' ||
          s.story_type === 'review'
        );
      }
      return s.story_type === categoryFilter;
    });
  }, [stories, platformFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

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

        {/* Page Hero Header */}
        <div className="rounded-3xl border border-[#25D366]/35 bg-gradient-to-br from-[#0B1E17] via-[#0B0D18] to-[#161026] p-6 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#25D366] uppercase">
            <Smartphone className="h-4 w-4" />
            <span>Screenshot Proof &amp; WhatsApp Client Reviews</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">
            MR7 REAL CUSTOMER SUCCESS STORIES
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-300">
            Explore smartphone-framed TikTok Earning Dashboards, Withdrawal Confirmations,
            Account Growth Analytics, and WhatsApp Customer Reviews ({stories.length} total slots).
            Entries labeled SAMPLE show placeholder layouts until the administrator uploads authentic
            customer-approved screenshots.
          </p>
        </div>

        {/* Category & Platform Filters */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#10101A] p-1.5">
            {(
              [
                { id: 'all', label: 'All Proof & Reviews' },
                { id: 'tiktok_earning', label: 'TikTok Earnings' },
                { id: 'withdrawal_proof', label: 'Withdrawals' },
                { id: 'growth_analytics', label: 'Account Growth' },
                { id: 'whatsapp_review', label: 'WhatsApp Reviews' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === tab.id
                    ? 'bg-[#25D366] text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#10101A] p-1.5">
            {(
              [
                { id: 'all', label: 'All Platforms' },
                { id: 'tiktok', label: 'TikTok' },
                { id: 'youtube', label: 'YouTube' },
                { id: 'instagram', label: 'Instagram' },
                { id: 'facebook', label: 'Facebook' },
                { id: 'whatsapp', label: 'WhatsApp' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPlatformFilter(tab.id);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  platformFilter === tab.id
                    ? 'bg-[#7C3AED] text-white font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Screenshot-Only Smartphone Frame Grid */}
        {visible.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#10101A] p-12 text-center text-sm text-zinc-400">
            No stories match this filter combination yet.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((story) => {
              const globalIndex = stories.findIndex((s) => s.id === story.id);
              return (
                <article
                  key={story.id}
                  onClick={() =>
                    onSelectStoryIndex(globalIndex >= 0 ? globalIndex : 0)
                  }
                  className="mr7-card group flex cursor-pointer flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="relative transition-transform duration-300 group-hover:scale-[1.015]">
                      <SmartphoneStoryMockup story={story} compact />
                      <span className="absolute right-4 bottom-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/80 text-[#06B6D4] shadow-lg">
                        <ZoomIn className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="mt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#F3E5AB]">
                          {getCategoryLabel(story.story_type)}
                        </span>
                        <span
                          className={`font-mono-tabular text-[11px] font-semibold ${
                            story.is_demo ? 'text-amber-300' : 'text-[#25D366]'
                          }`}
                        >
                          {story.is_demo ? 'SAMPLE DEMO' : 'Customer-Approved'}
                        </span>
                      </div>

                      <h2 className="mt-1.5 font-display text-lg font-bold text-white">
                        {story.headline}
                      </h2>

                      <div className="mt-2.5 rounded-xl border border-[#25D366]/25 bg-[#0A1512] p-3 text-xs leading-relaxed text-zinc-200">
                        <p className="text-[10px] font-semibold text-[#25D366] uppercase">
                          Customer WhatsApp Review
                        </p>
                        <p className="mt-1">&ldquo;{story.quote}&rdquo;</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <span className="font-medium text-zinc-300">{story.client_name}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#06B6D4]">
                      <span>Inspect &amp; Zoom</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-between border-t border-white/10 pt-6">
            <span className="font-mono-tabular text-xs text-zinc-400">
              Page {currentPage} of {totalPages} ({filtered.length} entries)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous stories page"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#12121D] text-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next stories page"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#12121D] text-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface FullscreenStoryViewerProps {
  stories: SuccessStory[];
  activeIndex: number | null;
  onChangeIndex: (index: number | null) => void;
}

export const FullscreenStoryViewer: React.FC<FullscreenStoryViewerProps> = ({
  stories,
  activeIndex,
  onChangeIndex,
}) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeIndex(null);
      if (e.key === 'ArrowLeft' && stories.length > 0) {
        onChangeIndex((activeIndex - 1 + stories.length) % stories.length);
      }
      if (e.key === 'ArrowRight' && stories.length > 0) {
        onChangeIndex((activeIndex + 1) % stories.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, stories.length, onChangeIndex]);

  const story = activeIndex !== null ? stories[activeIndex] || null : null;

  const handlePrev = () => {
    if (activeIndex === null) return;
    onChangeIndex((activeIndex - 1 + stories.length) % stories.length);
  };
  const handleNext = () => {
    if (activeIndex === null) return;
    onChangeIndex((activeIndex + 1) % stories.length);
  };

  return (
    <AnimatePresence>
      {story && activeIndex !== null && (
        <motion.div
          key="mr7-story-viewer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/92 p-3 sm:p-6 backdrop-blur-xl"
          onClick={() => onChangeIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Success Story Viewer"
        >
          <motion.div
            key="mr7-story-viewer-card"
            initial={{ opacity: 0, scale: 0.93, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="mr7-glass relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#7C3AED]/45"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Top Story Bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <PlatformBrandIcon platform={story.platform} className="h-5 w-5 shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {story.client_name} · {getCategoryLabel(story.story_type)}
              </p>
              <p className="truncate text-[11px] text-[#06B6D4]">
                {story.is_demo ? 'SAMPLE DEMO PLACEHOLDER' : 'Customer-Approved Proof'} ·{' '}
                {activeIndex + 1} / {stories.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4]/45 bg-[#0D1E26] px-3 py-1.5 text-xs font-semibold text-[#06B6D4] hover:text-white"
            >
              {zoomed ? (
                <>
                  <ZoomOut className="h-3.5 w-3.5" />
                  <span>Reset Zoom</span>
                </>
              ) : (
                <>
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span>Zoom In</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeIndex(null)}
              aria-label="Close full-screen story viewer"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Zoomable Smartphone Mockup & Review */}
        <div className="flex-1 overflow-y-auto bg-[#07080F] p-5 sm:p-8">
          <div className="flex justify-center overflow-auto py-2">
            <div
              className={`origin-top transition-transform duration-300 ${
                zoomed ? 'scale-125 mb-16' : 'scale-100'
              }`}
            >
              <SmartphoneStoryMockup story={story} />
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-[#0D0E18] p-5">
            <p className="text-xs font-semibold text-[#F3E5AB]">
              {story.service_used} · {story.metric_label}
            </p>
            <h3 className="mt-1.5 font-display text-2xl font-bold text-white">
              {story.headline}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-zinc-200">
              &ldquo;{story.quote}&rdquo;
            </p>
            {story.video_url && (
              <a
                href={story.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mr7-cta-primary mt-4 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
              >
                <Play className="h-4 w-4" />
                <span>Open Customer Clip</span>
              </a>
            )}
          </div>
        </div>

        {/* Previous / Next Controls */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#0A0B14] px-5 py-3.5">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#141422] px-4 py-2 text-xs font-semibold text-white hover:border-[#06B6D4]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="mr7-cta-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold"
          >
            <span>Next Story</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
