import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, Link2, ShieldCheck, Users } from 'lucide-react';
import {
  calculateChannelFollowersPrice,
  calculatePollCampaignPrice,
} from '../shared/pricing.ts';
import type { OrderDraftPayload } from './PlatformShowcase.tsx';
import { PlatformBrandIcon } from './BrandMark.tsx';

interface WhatsAppPollSectionProps {
  minQuantity: number;
  unitRate: number;
  channelMinQuantity?: number;
  channelUnitRate?: number;
  whatsappImageUrl?: string;
  onViewServiceDetails?: (slug: string) => void;
  onBuyCampaign: (draft: OrderDraftPayload) => void;
  onOpenFullPage?: () => void;
}

const POLL_OPTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export const WhatsAppPollSection: React.FC<WhatsAppPollSectionProps> = ({
  minQuantity,
  unitRate,
  channelMinQuantity = 100,
  channelUnitRate = 2.0,
  onViewServiceDetails,
  onBuyCampaign,
  onOpenFullPage,
}) => {
  // Card A: Poll Campaign State
  const [pollLink, setPollLink] = useState('');
  const [selectedOption, setSelectedOption] = useState<(typeof POLL_OPTIONS)[number]>('A');
  const [pollQuantity, setPollQuantity] = useState<number>(Math.max(minQuantity, 100));
  const [pollError, setPollError] = useState('');

  // Card B: Channel Followers State
  const [channelLink, setChannelLink] = useState('');
  const [channelQuantity, setChannelQuantity] = useState<number>(
    Math.max(channelMinQuantity, 200)
  );
  const [channelError, setChannelError] = useState('');

  const pollCalc = useMemo(
    () => calculatePollCampaignPrice(pollQuantity, minQuantity, unitRate),
    [pollQuantity, minQuantity, unitRate]
  );

  const channelCalc = useMemo(
    () => calculateChannelFollowersPrice(channelQuantity, channelMinQuantity, channelUnitRate),
    [channelQuantity, channelMinQuantity, channelUnitRate]
  );

  const validateHttpsUrl = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return 'Please enter a valid WhatsApp link.';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'URL must start with https:// or http://';
      }
      return null;
    } catch {
      return 'Please enter a valid URL (e.g. https://whatsapp.com/channel/...).';
    }
  };

  const handlePollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateHttpsUrl(pollLink);
    if (err) {
      setPollError(err);
      return;
    }
    setPollError('');
    onBuyCampaign({
      serviceName: 'WhatsApp Poll Campaign Outreach',
      packageName: `Option ${selectedOption} Campaign Outreach`,
      platform: 'whatsapp',
      quantity: pollCalc.quantity,
      totalAmount: pollCalc.totalPrice,
      orderKind: 'poll',
      metadata: {
        pollLink: pollLink.trim(),
        pollOption: selectedOption,
      },
    });
  };

  const handleChannelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateHttpsUrl(channelLink);
    if (err) {
      setChannelError(err);
      return;
    }
    setChannelError('');
    onBuyCampaign({
      serviceName: 'WhatsApp Channel Followers Outreach',
      packageName: `${channelCalc.quantity.toLocaleString()} Audience Outreach Units`,
      platform: 'whatsapp',
      quantity: channelCalc.quantity,
      totalAmount: channelCalc.totalPrice,
      orderKind: 'whatsapp_channel',
      metadata: {
        channelLink: channelLink.trim(),
      },
    });
  };

  return (
    <section
      id="whatsapp-services"
      className="relative overflow-hidden border-b border-white/10 py-12 sm:py-16"
    >
      <div
        className="pointer-events-none absolute -right-24 top-10 h-96 w-96 rounded-full opacity-20 blur-[120px]"
        style={{ background: '#25D366' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#25D366] uppercase">
              <PlatformBrandIcon platform="whatsapp" className="h-4 w-4" />
              <span>Legitimate Campaign Promotion &amp; Outreach</span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              WHATSAPP SERVICES COLLECTION
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-300">
              Launch transparent WhatsApp Poll Campaign promotions and WhatsApp Channel audience
              outreach with instant calculator pricing.
            </p>
          </div>
          {onOpenFullPage && (
            <button
              type="button"
              onClick={onOpenFullPage}
              className="inline-flex items-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#0D1E16] px-5 py-2.5 text-xs font-semibold text-[#25D366] hover:border-[#25D366] hover:text-white whitespace-nowrap shrink-0"
            >
              <span>Open WhatsApp Collection</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* 6. WHATSAPP POLL VOTES / CAMPAIGN CARD */}
          <form
            id="whatsapp-poll"
            onSubmit={handlePollSubmit}
            className="mr7-glass flex flex-col justify-between rounded-3xl border border-[#25D366]/40 bg-gradient-to-br from-[#0B1E17] via-[#0B0D18] to-[#121024] p-6 sm:p-8"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PlatformBrandIcon platform="whatsapp" className="h-9 w-9 shrink-0" />
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#25D366] uppercase">
                      Service A · Poll Outreach
                    </p>
                    <h3 className="font-display text-2xl font-bold text-white">
                      WhatsApp Poll Campaign
                    </h3>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-[#F3E5AB]">
                  Rs. {unitRate.toFixed(2)} / unit
                </span>
              </div>

              <div>
                <label
                  htmlFor="wa-poll-link"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Poll Link Input
                </label>
                <div className="relative mt-1.5">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="wa-poll-link"
                    type="url"
                    placeholder="https://whatsapp.com/channel/..."
                    value={pollLink}
                    onChange={(e) => {
                      setPollLink(e.target.value);
                      if (pollError) setPollError('');
                    }}
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#070810] pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#25D366] focus:outline-none"
                  />
                </div>
                {pollError && <p className="mt-1 text-xs text-rose-400">{pollError}</p>}
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300">
                  Poll Option Selection (A – H)
                </span>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {POLL_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={`h-10 rounded-xl border font-mono-tabular text-sm font-semibold transition-colors ${
                        selectedOption === opt
                          ? 'border-[#25D366] bg-[#25D366] text-zinc-950'
                          : 'border-white/15 bg-[#12121A] text-zinc-300 hover:border-[#25D366]/60'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wa-poll-qty"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Quantity (Min {minQuantity})
                  </label>
                  <input
                    id="wa-poll-qty"
                    type="number"
                    min={minQuantity}
                    step={10}
                    value={pollQuantity}
                    onChange={(e) => setPollQuantity(Number(e.target.value) || minQuantity)}
                    onBlur={() =>
                      setPollQuantity(
                        Math.max(minQuantity, Math.floor(pollQuantity || minQuantity))
                      )
                    }
                    className="font-mono-tabular mt-1.5 h-11 w-full rounded-xl border border-[#25D366]/40 bg-[#070810] px-4 text-base font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-[#070810] px-4 py-2.5">
                  <p className="text-[11px] text-zinc-400">
                    Live Total ({pollCalc.quantity.toLocaleString()} × Rs. {unitRate})
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold gold-gradient-text">
                    Rs. {pollCalc.totalPrice.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
              <div className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25D366]" />
                <span>
                  MR7 delivers legitimate campaign promotion and authentic audience outreach
                  only. We never manipulate real poll outcomes or fabricate votes.
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {onViewServiceDetails && (
                  <button
                    type="button"
                    onClick={() => onViewServiceDetails('whatsapp-poll-campaign-outreach')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#12121D] px-4 py-3 text-xs font-semibold text-zinc-200 hover:border-[#25D366]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Details</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="mr7-cta-primary flex-1 rounded-xl py-3 text-sm font-semibold"
                >
                  Buy Now · Rs. {pollCalc.totalPrice.toLocaleString()}
                </button>
              </div>
            </div>
          </form>

          {/* 7. WHATSAPP CHANNEL FOLLOWERS CARD */}
          <form
            id="whatsapp-followers"
            onSubmit={handleChannelSubmit}
            className="mr7-glass flex flex-col justify-between rounded-3xl border border-[#06B6D4]/40 bg-gradient-to-br from-[#0B1924] via-[#0B0D18] to-[#131026] p-6 sm:p-8"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] to-[#06B6D4] text-zinc-950">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-[#06B6D4] uppercase">
                      Service B · Channel Growth
                    </p>
                    <h3 className="font-display text-2xl font-bold text-white">
                      WhatsApp Channel Followers
                    </h3>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-[#F3E5AB]">
                  Rs. {channelUnitRate.toFixed(2)} / unit
                </span>
              </div>

              <div>
                <label
                  htmlFor="wa-channel-link"
                  className="block text-xs font-medium text-zinc-300"
                >
                  Channel Link Input
                </label>
                <div className="relative mt-1.5">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="wa-channel-link"
                    type="url"
                    placeholder="https://whatsapp.com/channel/..."
                    value={channelLink}
                    onChange={(e) => {
                      setChannelLink(e.target.value);
                      if (channelError) setChannelError('');
                    }}
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#070810] pl-10 pr-4 text-sm text-white placeholder:text-zinc-600 focus:border-[#06B6D4] focus:outline-none"
                  />
                </div>
                {channelError && (
                  <p className="mt-1 text-xs text-rose-400">{channelError}</p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300">
                  Quick Quantity Presets
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[100, 250, 500, 1000, 2500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setChannelQuantity(Math.max(channelMinQuantity, preset))
                      }
                      className={`rounded-xl border px-3 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                        channelCalc.quantity === preset
                          ? 'border-[#06B6D4] bg-[#06B6D4] text-zinc-950'
                          : 'border-white/15 bg-[#12121A] text-zinc-300 hover:border-[#06B6D4]/60'
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wa-channel-qty"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Quantity (Min {channelMinQuantity})
                  </label>
                  <input
                    id="wa-channel-qty"
                    type="number"
                    min={channelMinQuantity}
                    step={50}
                    value={channelQuantity}
                    onChange={(e) =>
                      setChannelQuantity(Number(e.target.value) || channelMinQuantity)
                    }
                    onBlur={() =>
                      setChannelQuantity(
                        Math.max(
                          channelMinQuantity,
                          Math.floor(channelQuantity || channelMinQuantity)
                        )
                      )
                    }
                    className="font-mono-tabular mt-1.5 h-11 w-full rounded-xl border border-[#06B6D4]/40 bg-[#070810] px-4 text-base font-semibold text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-[#070810] px-4 py-2.5">
                  <p className="text-[11px] text-zinc-400">
                    Live Total ({channelCalc.quantity.toLocaleString()} × Rs.{' '}
                    {channelUnitRate})
                  </p>
                  <p className="font-mono-tabular text-2xl font-bold mr7-vibrant-text">
                    Rs. {channelCalc.totalPrice.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
              <div className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#06B6D4]" />
                <span>
                  Transparent channel promotion &amp; genuine audience outreach campaigns.
                  Pricing is calculated dynamically and editable in Admin Dashboard.
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {onViewServiceDetails && (
                  <button
                    type="button"
                    onClick={() => onViewServiceDetails('whatsapp-channel-followers-outreach')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#12121D] px-4 py-3 text-xs font-semibold text-zinc-200 hover:border-[#06B6D4]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Details</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="mr7-cta-primary flex-1 rounded-xl py-3 text-sm font-semibold"
                >
                  Buy Now · Rs. {channelCalc.totalPrice.toLocaleString()}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
