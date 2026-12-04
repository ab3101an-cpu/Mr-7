import React, { useState } from 'react';
import { ArrowLeft, Mail, MessageCircle, Search } from 'lucide-react';
import type { SiteSettings } from '../shared/types.ts';
import { buildWhatsAppUrl } from '../shared/pricing.ts';

interface ContactPageProps {
  settings: SiteSettings;
  onBackHome: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  settings,
  onBackHome,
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
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#06B6D4]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>

        <div className="rounded-3xl border border-[#7C3AED]/35 bg-gradient-to-br from-[#141126] via-[#0B0D18] to-[#0E1B24] p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#06B6D4] uppercase">
            Direct Support &amp; Tracking
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            Contact {settings.brandName} Concierge
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-300">
            Reach our verified WhatsApp desk for package guidance, or enter your MR7 order
            reference below to check real-time fulfillment status.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                'Hello MR7 Concierge, I need support regarding an order.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mr7-card flex items-center gap-4 rounded-2xl border-[#25D366]/40 p-5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#25D366]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Official WhatsApp Desk</p>
                <p className="font-mono-tabular text-lg font-bold text-white">
                  {settings.whatsappDisplay}
                </p>
              </div>
            </a>

            <a
              href={`mailto:${settings.contactEmail}`}
              className="mr7-card flex items-center gap-4 rounded-2xl border-[#D4AF37]/40 p-5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#F3E5AB]">
                <Mail className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-zinc-400">Support Email</p>
                <p className="truncate text-base font-semibold text-white">
                  {settings.contactEmail}
                </p>
              </div>
            </a>
          </div>

          <div className="mt-10 border-t border-white/10 pt-8">
            <h2 className="font-display text-2xl font-bold text-white">
              Live Order Tracking
            </h2>
            <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Enter Order Reference (e.g. MR7-2026-123456)"
                  className="font-mono-tabular h-12 w-full rounded-xl border border-white/15 bg-[#070810] pl-10 pr-4 text-sm uppercase text-white placeholder:text-zinc-600 focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={trackLoading}
                className="mr7-cta-primary rounded-xl px-6 py-3 text-sm font-semibold whitespace-nowrap"
              >
                {trackLoading ? 'Checking...' : 'Check Status'}
              </button>
            </form>

            {trackError && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200">
                {trackError}
              </div>
            )}

            {trackedOrder && (
              <div className="mt-4 rounded-2xl border border-[#06B6D4]/40 bg-[#070810] p-5 text-xs space-y-2">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="font-mono-tabular font-bold text-white">
                    {trackedOrder.order_code}
                  </span>
                  <span className="font-mono-tabular font-semibold uppercase text-[#F3E5AB]">
                    {trackedOrder.status}
                  </span>
                </div>
                <p className="text-zinc-300">
                  Customer: {trackedOrder.customer_name} ({trackedOrder.customer_phone_masked})
                </p>
                <p className="text-zinc-300">
                  Service: {trackedOrder.service_name} · Qty {trackedOrder.quantity} · Rs.{' '}
                  {trackedOrder.total_amount.toLocaleString()}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
