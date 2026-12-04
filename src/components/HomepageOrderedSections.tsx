import React, { useState } from 'react';
import { ArrowRight, Mail, MessageCircle, Search, ShieldCheck } from 'lucide-react';
import type { PageRoute, PromoPopup, SiteSettings } from '../shared/types.ts';
import { buildWhatsAppUrl } from '../shared/pricing.ts';

interface PromotionalBannersSectionProps {
  settings: SiteSettings;
  popups: PromoPopup[];
  onNavigateRoute: (route: PageRoute) => void;
}

export const PromotionalBannersSection: React.FC<PromotionalBannersSectionProps> = ({
  settings,
  popups,
  onNavigateRoute,
}) => {
  const customActive = settings.customSections.filter((s) => s.isActive);

  return (
    <section
      id="promotions"
      className="relative overflow-hidden border-b border-white/10 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#EC4899] uppercase">
              Featured Highlights &amp; Launch Offers
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              MR7 Promotional Banners
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateRoute('success-stories')}
            className="rounded-xl border border-[#25D366]/45 bg-[#0B1E17] px-4 py-2 text-xs font-semibold text-[#25D366] hover:text-white"
          >
            View Real Customer Success Stories
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {popups.slice(0, 3).map((banner, idx) => {
            const gradients = [
              'from-[#1E1036] via-[#101228] to-[#0B0C14] border-[#7C3AED]/45',
              'from-[#0D1F2D] via-[#0F1224] to-[#0B0C14] border-[#06B6D4]/45',
              'from-[#26160C] via-[#1B1022] to-[#0B0C14] border-[#D4AF37]/45',
            ];
            return (
              <div
                key={banner.id}
                className={`mr7-card flex flex-col justify-between rounded-3xl border bg-gradient-to-br p-6 ${
                  gradients[idx % gradients.length]
                }`}
              >
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#F3E5AB] uppercase">
                    {banner.subtitle}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-bold text-white">
                    {banner.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {banner.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const valid: PageRoute[] = [
                      'uk-accounts',
                      'tiktok-coins',
                      'whatsapp-services',
                      'tiktok-services',
                      'youtube-services',
                      'instagram-services',
                      'facebook-services',
                      'success-stories',
                      'contact-us',
                    ];
                    onNavigateRoute(
                      valid.includes(banner.cta_target as PageRoute)
                        ? (banner.cta_target as PageRoute)
                        : 'tiktok-coins'
                    );
                  }}
                  className="mr7-cta-primary mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <span>{banner.cta_label || 'Explore Now'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}

          {customActive.map((sec) => (
            <div
              key={sec.id}
              className="mr7-glass flex flex-col justify-between rounded-3xl p-6"
            >
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-[#EC4899] uppercase">
                  {sec.subtitle}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-white">
                  {sec.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                  {sec.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateRoute('tiktok-coins')}
                className="mr7-cta-primary mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                <span>{sec.ctaLabel || 'Explore'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

interface CustomerSupportSectionProps {
  settings: SiteSettings;
  onOpenConcierge: () => void;
  onNavigateRoute: (route: PageRoute) => void;
}

export const CustomerSupportSection: React.FC<CustomerSupportSectionProps> = ({
  settings,
  onOpenConcierge,
  onNavigateRoute,
}) => {
  const [trackCode, setTrackCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState<{
    order_code: string;
    service_name: string;
    quantity: number;
    total_amount: number;
    status: string;
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(trackCode.trim())}`
      );
      const data = await res.json();
      if (!res.ok) setErr(data.error || 'Order not found.');
      else setResult(data.order);
    } catch {
      setErr('Unable to reach tracking service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="customer-support" className="border-b border-white/10 py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-[#06B6D4]/30 bg-gradient-to-br from-[#0F1224] via-[#0A0B14] to-[#0B1E17] p-6 sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
              <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
              <span>Dedicated Customer Support</span>
            </div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              MR7 24/7 Support &amp; Order Desk
            </h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              Need custom coin quantities, UK account onboarding help, or campaign planning? Reach
              our WhatsApp desk directly or track any existing order code below.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  'Hello MR7 Support, I have a question about your digital services.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-[#25D366]/45 bg-[#0B1E17] p-4 hover:border-[#25D366]"
              >
                <MessageCircle className="h-6 w-6 text-[#25D366] shrink-0" />
                <div>
                  <p className="text-[11px] text-zinc-400">WhatsApp Concierge</p>
                  <p className="font-mono-tabular text-sm font-bold text-white">
                    {settings.whatsappDisplay}
                  </p>
                </div>
              </a>

              <a
                href={`mailto:${settings.contactEmail}`}
                className="flex items-center gap-3 rounded-2xl border border-[#D4AF37]/40 bg-[#15120C] p-4 hover:border-[#D4AF37]"
              >
                <Mail className="h-6 w-6 text-[#F3E5AB] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-400">Support Email</p>
                  <p className="truncate text-sm font-semibold text-white">
                    {settings.contactEmail}
                  </p>
                </div>
              </a>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenConcierge}
                className="mr7-cta-primary rounded-xl px-5 py-2.5 text-xs font-semibold"
              >
                Start Custom Order
              </button>
              <button
                type="button"
                onClick={() => onNavigateRoute('contact-us')}
                className="rounded-xl border border-white/15 bg-[#12121D] px-5 py-2.5 text-xs font-semibold text-zinc-200 hover:border-[#06B6D4]"
              >
                Open Contact Page
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#070810] p-6 lg:col-span-6">
            <h3 className="font-display text-xl font-bold text-white">
              Live Order Status Lookup
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Enter your order reference (e.g. MR7-2026-123456) to verify real-time progress.
            </p>
            <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="MR7-2026-XXXXXX"
                  className="font-mono-tabular h-11 w-full rounded-xl border border-white/15 bg-[#0D0E18] pl-10 pr-4 text-sm uppercase text-white placeholder:text-zinc-600 focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="gold-gradient-btn rounded-xl px-5 py-2.5 text-xs font-semibold whitespace-nowrap"
              >
                {loading ? 'Checking...' : 'Check Status'}
              </button>
            </form>

            {err && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                {err}
              </div>
            )}

            {result && (
              <div className="mt-4 rounded-xl border border-[#06B6D4]/40 bg-[#0C0F1A] p-4 text-xs space-y-1.5">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="font-mono-tabular font-bold text-white">
                    {result.order_code}
                  </span>
                  <span className="font-mono-tabular font-semibold uppercase text-[#F3E5AB]">
                    {result.status}
                  </span>
                </div>
                <p className="text-zinc-300">
                  {result.service_name} · Qty {result.quantity.toLocaleString()} · Rs.{' '}
                  {result.total_amount.toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
