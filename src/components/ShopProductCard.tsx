import React, { useState } from 'react';
import { Eye, ShoppingBag, Star } from 'lucide-react';
import type { ServiceItem } from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';

interface ShopProductCardProps {
  service: ServiceItem;
  badgeText?: string;
  accentBorderClass?: string;
  onViewDetails: (service: ServiceItem) => void;
  onBuyNow: (service: ServiceItem) => void;
}

export const ShopProductCard: React.FC<ShopProductCardProps> = ({
  service,
  badgeText,
  accentBorderClass = 'border-white/10 hover:border-[#D4AF37]/60',
  onViewDetails,
  onBuyNow,
}) => {
  const [imgErr, setImgErr] = useState(false);

  const hasDiscount = service.original_price > service.sale_price && service.original_price > 0;
  const discountPct = hasDiscount
    ? Math.round(((service.original_price - service.sale_price) / service.original_price) * 100)
    : 0;

  return (
    <article
      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#0E0E18] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-16px_rgba(212,175,55,0.45)] ${accentBorderClass}`}
    >
      {/* Clickable Thumbnail + Info opens Product Details Page */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onViewDetails(service)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewDetails(service);
          }
        }}
        className="cursor-pointer focus:outline-none"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#131320]">
          {!imgErr && service.image_url ? (
            <img
              src={service.image_url}
              alt={service.name}
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[#131320]">
              <PlatformBrandIcon platform={service.platform} className="h-8 w-8" />
            </div>
          )}

          {/* Top Left Discount % Tag when applicable */}
          {discountPct > 0 && (
            <span className="font-mono-tabular absolute left-2 top-2 rounded-md bg-[#EC4899] px-1.5 py-0.5 text-[10px] font-bold text-white shadow">
              -{discountPct}%
            </span>
          )}

          {/* Top Right Platform Icon */}
          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-lg bg-black/70 backdrop-blur-sm">
            <PlatformBrandIcon platform={service.platform} className="h-3.5 w-3.5" />
          </span>

          {badgeText && (
            <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-[#F3E5AB] backdrop-blur-sm">
              {badgeText}
            </span>
          )}
        </div>

        <div className="p-3 sm:p-3.5">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#06B6D4]">
            {service.category}
          </p>

          <h3 className="mt-0.5 line-clamp-2 min-h-[2.35rem] font-display text-xs font-semibold leading-snug text-white group-hover:text-[#F3E5AB] sm:text-sm">
            {service.name}
          </h3>

          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
            {service.description}
          </p>

          {/* Price Block */}
          <div className="mt-2.5 flex flex-wrap items-baseline gap-1.5">
            <span className="font-mono-tabular text-sm font-bold text-[#F3E5AB] sm:text-base">
              Rs. {service.sale_price.toLocaleString()}
            </span>
            {hasDiscount && (
              <span className="font-mono-tabular text-[11px] text-zinc-500 line-through">
                Rs. {service.original_price.toLocaleString()}
              </span>
            )}
          </div>

          {/* Genuine Rating ONLY when real approved ratings exist */}
          {service.rating_count > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-400">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="font-mono-tabular font-semibold">
                {service.rating_average.toFixed(1)}
              </span>
              <span className="text-zinc-500">({service.rating_count})</span>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 bg-[#0A0A12] p-2.5">
        <button
          type="button"
          onClick={() => onViewDetails(service)}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#141422] px-2 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-[#06B6D4] hover:text-white"
        >
          <Eye className="h-3 w-3 shrink-0" />
          <span className="truncate">View Details</span>
        </button>
        <button
          type="button"
          onClick={() => onBuyNow(service)}
          className="mr7-cta-primary inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold"
        >
          <ShoppingBag className="h-3 w-3 shrink-0" />
          <span className="truncate">Buy Now</span>
        </button>
      </div>
    </article>
  );
};
