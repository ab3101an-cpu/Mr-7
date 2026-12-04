import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import type {
  AdvertisementItem,
  CartItem,
  CoinPackage,
  ProductReview,
  ServiceItem,
  SiteSettings,
} from '../shared/types.ts';
import { buildWhatsAppUrl, calculateCoinPrice } from '../shared/pricing.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';
import { ShopProductCard } from './ShopProductCard.tsx';
import { AdPlacementSlot } from './AdvertisementSystem.tsx';

export type ProductSelectionMode =
  | { type: 'service'; service: ServiceItem }
  | { type: 'coins'; initialCoins?: number };

interface ProductDetailsPageProps {
  selection: ProductSelectionMode;
  services: ServiceItem[];
  coinPackages: CoinPackage[];
  reviews: ProductReview[];
  advertisements: AdvertisementItem[];
  settings: SiteSettings;
  onBack: () => void;
  onSelectService: (service: ServiceItem) => void;
  onBuyNow: (item: CartItem) => void;
  onAddToCart: (item: CartItem) => void;
  onOpenCart: () => void;
}

export const ProductDetailsPage: React.FC<ProductDetailsPageProps> = ({
  selection,
  services,
  coinPackages,
  reviews,
  advertisements,
  settings,
  onBack,
  onSelectService,
  onBuyNow,
  onAddToCart,
  onOpenCart,
}) => {
  const isCoinsMode = selection.type === 'coins';
  const service = selection.type === 'service' ? selection.service : null;

  const coinGallery = useMemo(
    () => [
      settings.coinWalletImage,
      '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
      '/src/assets/images/service_tiktok_coins_1796313639529.jpg',
      '/src/assets/images/tiktok_coins_wallet_1796314885018.jpg',
    ].filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx),
    [settings.coinWalletImage]
  );

  const gallery = useMemo(() => {
    if (isCoinsMode) return coinGallery;
    if (!service) return [];
    const base =
      service.gallery_images && service.gallery_images.length > 0
        ? service.gallery_images
        : [service.image_url];
    return base.filter((u, idx, arr) => Boolean(u) && arr.indexOf(u) === idx);
  }, [isCoinsMode, coinGallery, service]);

  const [activeImage, setActiveImage] = useState(gallery[0] || '');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedPkgIndex, setSelectedPkgIndex] = useState(0);
  const [quantity, setQuantity] = useState<number>(
    isCoinsMode
      ? Math.max(settings.coinMinQuantity, selection.type === 'coins' ? selection.initialCoins || 100 : 100)
      : 1
  );
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Customer Review submission state
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revStatus, setRevStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setActiveImage(gallery[0] || '');
    setSelectedPkgIndex(0);
    setQuantity(
      isCoinsMode
        ? Math.max(
            settings.coinMinQuantity,
            selection.type === 'coins' ? selection.initialCoins || 100 : 100
          )
        : 1
    );
    setAddedFeedback(false);
    setRevStatus(null);
  }, [selection, gallery, isCoinsMode, settings.coinMinQuantity]);

  const coinCalc = useMemo(
    () => calculateCoinPrice(quantity, coinPackages, settings.coinMinQuantity),
    [quantity, coinPackages, settings.coinMinQuantity]
  );

  const packageOptions = useMemo(() => {
    if (isCoinsMode || !service) return [];
    if (service.package_options && service.package_options.length > 0) {
      return service.package_options;
    }
    return [
      {
        name: service.category || 'Standard Package',
        price: service.sale_price,
        originalPrice: service.original_price,
      },
    ];
  }, [isCoinsMode, service]);

  const activePackage = packageOptions[selectedPkgIndex] || packageOptions[0];
  const unitSalePrice = isCoinsMode
    ? coinCalc.unitRate
    : activePackage?.price ?? service?.sale_price ?? 0;
  const unitOriginalPrice = isCoinsMode
    ? 0
    : activePackage?.originalPrice ?? service?.original_price ?? 0;
  const totalAmount = isCoinsMode
    ? coinCalc.totalPrice
    : Math.round(unitSalePrice * quantity);
  const hasDiscount = !isCoinsMode && unitOriginalPrice > unitSalePrice && unitOriginalPrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((unitOriginalPrice - unitSalePrice) / unitOriginalPrice) * 100)
    : 0;

  const productReviews = useMemo(() => {
    if (!service) return [];
    return reviews.filter((r) => r.service_id === service.id && r.is_approved);
  }, [reviews, service]);

  const relatedProducts = useMemo(() => {
    if (isCoinsMode) {
      return services
        .filter((s) => s.platform === 'tiktok' || s.platform === 'uk-accounts')
        .slice(0, 5);
    }
    if (!service) return [];
    const samePlatform = services.filter(
      (s) => s.id !== service.id && s.platform === service.platform
    );
    const others = services.filter(
      (s) => s.id !== service.id && s.platform !== service.platform
    );
    return [...samePlatform, ...others].slice(0, 5);
  }, [isCoinsMode, service, services]);

  const buildCartPayload = (): CartItem => {
    if (isCoinsMode) {
      return {
        id: `coins-${coinCalc.quantity}`,
        serviceName: 'TikTok Coins (Authorized Recharge)',
        packageName: `${coinCalc.quantity.toLocaleString()} Coins Package`,
        platform: 'tiktok',
        imageUrl: gallery[0] || settings.coinWalletImage,
        unitPrice: Math.round(coinCalc.unitRate),
        quantity: coinCalc.quantity,
        totalAmount: coinCalc.totalPrice,
        orderKind: 'coins',
        metadata: { tierApplied: `${coinCalc.tierCoins} Coins Tier` },
      };
    }

    const svc = service!;
    return {
      id: `svc-${svc.id}-${activePackage?.name || 'default'}`,
      serviceId: svc.id,
      serviceName: svc.name,
      packageName: activePackage?.name || svc.category,
      platform: svc.platform,
      imageUrl: svc.image_url,
      unitPrice: unitSalePrice,
      quantity,
      totalAmount,
      orderKind: 'service',
    };
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) return;
    setRevSubmitting(true);
    setRevStatus(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: service.id,
          customerName: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevStatus({ ok: false, msg: data.error || 'Could not submit review.' });
      } else {
        setRevStatus({
          ok: true,
          msg: data.message || 'Submitted! Your review awaits admin approval.',
        });
        setRevName('');
        setRevComment('');
      }
    } catch {
      setRevStatus({ ok: false, msg: 'Network error submitting review.' });
    } finally {
      setRevSubmitting(false);
    }
  };

  const title = isCoinsMode
    ? 'TikTok Coins · Official Authorized Recharge'
    : service?.name || '';
  const categoryLabel = isCoinsMode ? 'TikTok Coins Wallet' : service?.category || '';
  const platformKey = isCoinsMode ? 'tiktok' : service?.platform || 'tiktok';
  const description = isCoinsMode
    ? 'Purchase official TikTok Coins securely without ever sharing your TikTok password. Pick any tier package below or enter any custom quantity starting from 30 coins.'
    : service?.description || '';
  const features = isCoinsMode
    ? [
        '100% password-free authorized fulfillment via @username only',
        'Instant calculator pricing from 30 coins upward',
        'Transparent official tier rates (30, 70, 100, 235, 1000+)',
        '24/7 WhatsApp concierge support & live order reference tracking',
      ]
    : service?.features || [];
  const deliveryInfo = isCoinsMode
    ? 'Instant digital coin delivery within 10–30 minutes after WhatsApp confirmation. Password never required.'
    : service?.delivery_info ||
      'Fulfilled via public handle/link without password access. Tracking code provided immediately.';
  const faqs = isCoinsMode
    ? [
        {
          question: 'Do I need to provide my TikTok password?',
          answer: 'Never. MR7 only needs your public TikTok @username for authorized recharge fulfillment.',
        },
        {
          question: 'Can I buy a custom coin amount like 350 or 500 coins?',
          answer: 'Yes. Use the quantity input on this page (minimum 30 coins) to calculate your exact price automatically.',
        },
      ]
    : service?.faqs || [];

  const whatsappSupportUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello MR7 Support, I have a question regarding ${title} (${activePackage?.name || coinCalc.quantity + ' Coins'}).`
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 sm:py-12">
      {/* Breadcrumb / Back */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#06B6D4]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Collection</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <PlatformBrandIcon platform={platformKey} className="h-4 w-4" />
          <span className="capitalize">{platformKey.replace('-', ' ')}</span>
          <span>/</span>
          <span className="text-[#F3E5AB]">{categoryLabel}</span>
        </div>
      </div>

      {/* Main 3-Zone Product Grid (Daraz / Amazon inspired) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* A. Product Image & Gallery (4 cols) */}
        <div className="space-y-3 lg:col-span-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0D0D16]">
            <img
              src={activeImage || '/src/assets/images/platform_media_prism_1796315552015.jpg'}
              alt={title}
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
            {discountPct > 0 && (
              <span className="font-mono-tabular absolute left-3 top-3 rounded-lg bg-[#EC4899] px-2.5 py-1 text-xs font-bold text-white shadow">
                -{discountPct}% OFF
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl bg-black/75 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md hover:bg-black"
            >
              <ZoomIn className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span>Zoom</span>
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border transition-all ${
                    activeImage === imgUrl
                      ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                      : 'border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${title} view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* B. Product Information & Package Options (5 cols) */}
        <div className="space-y-5 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#06B6D4]/35 bg-[#0A1822] px-2.5 py-1 text-[11px] font-semibold text-[#06B6D4]">
                <PlatformBrandIcon platform={platformKey} className="h-3.5 w-3.5" />
                <span>{categoryLabel}</span>
              </span>
              {service && service.rating_count > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-950/30 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span>{service.rating_average.toFixed(1)}</span>
                  <span className="text-zinc-400">({service.rating_count} reviews)</span>
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
              {title}
            </h1>

            <div className="mt-3 flex flex-wrap items-baseline gap-3 border-y border-white/10 py-3">
              <span className="font-mono-tabular text-3xl font-bold mr7-vibrant-text">
                Rs. {isCoinsMode ? coinCalc.totalPrice.toLocaleString() : unitSalePrice.toLocaleString()}
              </span>
              {hasDiscount && (
                <>
                  <span className="font-mono-tabular text-sm text-zinc-500 line-through">
                    Rs. {unitOriginalPrice.toLocaleString()}
                  </span>
                  <span className="rounded-md bg-[#EC4899]/20 px-2 py-0.5 text-xs font-semibold text-[#EC4899]">
                    Save {discountPct}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">{description}</p>

          {/* Selectable Packages / Coin Tiers */}
          {isCoinsMode ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Quick Coin Tiers
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {coinPackages.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setQuantity(pkg.coins)}
                    className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                      quantity === pkg.coins
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-white'
                        : 'border-white/10 bg-[#11111B] text-zinc-300 hover:border-[#06B6D4]/50'
                    }`}
                  >
                    <p className="font-mono-tabular text-xs font-bold text-[#F3E5AB]">
                      {pkg.coins.toLocaleString()} Coins
                    </p>
                    <p className="font-mono-tabular text-[11px] text-zinc-400">
                      Rs. {pkg.price.toLocaleString()}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            packageOptions.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Available Package Options
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {packageOptions.map((opt, idx) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setSelectedPkgIndex(idx)}
                      className={`rounded-xl border px-3.5 py-2 text-left text-xs transition-all ${
                        selectedPkgIndex === idx
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-white shadow-[0_0_20px_-8px_rgba(212,175,55,0.6)]'
                          : 'border-white/15 bg-[#12121D] text-zinc-300 hover:border-[#06B6D4]/50'
                      }`}
                    >
                      <p className="font-semibold">{opt.name}</p>
                      <p className="font-mono-tabular text-[11px] text-[#F3E5AB]">
                        Rs. {opt.price.toLocaleString()}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )
          )}

          {/* Included Features */}
          {features.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0D0D16] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#06B6D4]">
                What&apos;s Included
              </p>
              <ul className="mt-3 space-y-2 text-xs text-zinc-200">
                {features.map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Fulfillment & Compliance */}
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B0B14] p-4 text-xs text-zinc-300">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#06B6D4]" />
              <div>
                <p className="font-semibold text-white">Delivery &amp; Fulfillment</p>
                <p className="mt-0.5 text-zinc-400">{deliveryInfo}</p>
              </div>
            </div>
            {service?.disclosure && (
              <div className="flex items-start gap-2.5 border-t border-white/10 pt-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                <p className="text-[11px] text-zinc-400">{service.disclosure}</p>
              </div>
            )}
          </div>
        </div>

        {/* C. Sticky Purchase Box (3 cols) */}
        <aside className="lg:col-span-3">
          <div className="mr7-glass sticky top-20 space-y-4 rounded-3xl border border-[#D4AF37]/35 p-5">
            <div className="border-b border-white/10 pb-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Purchase Summary
              </p>
              <p className="mt-1 font-mono-tabular text-2xl font-bold mr7-vibrant-text">
                Rs. {totalAmount.toLocaleString()}
              </p>
              {isCoinsMode && (
                <p className="mt-0.5 font-mono-tabular text-[11px] text-[#06B6D4]">
                  Rate: Rs. {coinCalc.unitRate.toFixed(2)} / coin
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                {isCoinsMode ? `Coin Quantity (Min ${settings.coinMinQuantity})` : 'Quantity'}
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      isCoinsMode
                        ? Math.max(settings.coinMinQuantity, q - 10)
                        : Math.max(1, q - 1)
                    )
                  }
                  disabled={
                    isCoinsMode ? quantity <= settings.coinMinQuantity : quantity <= 1
                  }
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#12121D] text-white hover:border-[#06B6D4] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={isCoinsMode ? settings.coinMinQuantity : 1}
                  value={quantity}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    setQuantity(
                      isCoinsMode
                        ? Math.max(settings.coinMinQuantity, Math.floor(val))
                        : Math.max(1, Math.min(99, Math.floor(val)))
                    );
                  }}
                  className="font-mono-tabular h-10 flex-1 rounded-xl border border-white/15 bg-[#08080F] text-center text-sm font-bold text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => (isCoinsMode ? q + 10 : Math.min(99, q + 1)))
                  }
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#12121D] text-white hover:border-[#06B6D4]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => onBuyNow(buildCartPayload())}
                className="mr7-cta-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Buy Now</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(buildCartPayload());
                  setAddedFeedback(true);
                  window.setTimeout(() => setAddedFeedback(false), 3000);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#06B6D4]/50 bg-[#0C1824] py-3 text-xs font-semibold text-[#06B6D4] hover:bg-[#0E2030] hover:text-white"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{addedFeedback ? 'Added to Cart!' : 'Add to Cart'}</span>
              </button>

              {addedFeedback && (
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="w-full rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 py-2 text-[11px] font-semibold text-[#F3E5AB]"
                >
                  Open Shopping Cart →
                </button>
              )}

              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#0D1E16] py-3 text-xs font-semibold text-white hover:border-[#25D366]"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>WhatsApp Support</span>
              </a>
            </div>

            <div className="flex items-start gap-2 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#25D366]" />
              <span>Password-free order protection · Instant Reference ID</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Product Details Advertisement Placement */}
      <AdPlacementSlot
        placement="product_details"
        advertisements={advertisements}
        className="mt-10 !px-0"
      />

      {/* D. Additional Info: Customer Reviews & Product FAQs */}
      <div className="mt-12 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 lg:grid-cols-12">
        {/* Customer Reviews */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#06B6D4]">
              Verified Customer Feedback
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Customer Reviews {productReviews.length > 0 ? `(${productReviews.length})` : ''}
            </h2>
          </div>

          {productReviews.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0C0C15] p-5 text-xs text-zinc-400">
              No verified customer reviews published for this product yet. Only genuine client feedback approved by MR7 appears here.
            </div>
          ) : (
            <div className="space-y-3">
              {productReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/10 bg-[#0D0D16] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">
                        {rev.customer_name}
                      </span>
                      {rev.is_verified_purchase && (
                        <span className="rounded bg-[#25D366]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#25D366]">
                          Verified Client
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}

          {service && (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-white/10 bg-[#0B0B14] p-5 space-y-3"
            >
              <h3 className="font-display text-sm font-bold text-white">
                Write a Genuine Review
              </h3>
              {revStatus && (
                <p
                  className={`text-xs ${
                    revStatus.ok ? 'text-[#25D366]' : 'text-rose-400'
                  }`}
                >
                  {revStatus.msg}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your Name"
                  className="h-10 rounded-xl border border-white/15 bg-[#07070D] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="h-10 rounded-xl border border-white/15 bg-[#07070D] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Needs Improvement</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share your honest experience with MR7 delivery & support..."
                className="w-full rounded-xl border border-white/15 bg-[#07070D] p-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={revSubmitting}
                className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2 text-xs font-semibold text-[#F3E5AB] hover:bg-[#D4AF37]/25"
              >
                {revSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>

        {/* Product FAQs */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#EC4899]">
              Common Questions
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Product FAQs
            </h2>
          </div>

          <div className="space-y-2.5">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D0D16]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-white"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#06B6D4]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-zinc-400">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Related / Similar Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-12 border-t border-white/10 pt-10">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Related &amp; Similar Services
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {relatedProducts.map((rel) => (
              <ShopProductCard
                key={rel.id}
                service={rel}
                onViewDetails={onSelectService}
                onBuyNow={(s) =>
                  onBuyNow({
                    id: `svc-${s.id}-default`,
                    serviceId: s.id,
                    serviceName: s.name,
                    packageName: s.category,
                    platform: s.platform,
                    imageUrl: s.image_url,
                    unitPrice: s.sale_price,
                    quantity: 1,
                    totalAmount: s.sale_price,
                    orderKind: 'service',
                  })
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Image Zoom Lightbox */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            key="mr7-pdp-zoom-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            onClick={() => setZoomOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Product Image Zoom Preview"
          >
            <motion.div
              key="mr7-pdp-zoom-content"
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 25 }}
              className="relative max-w-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close zoom preview"
                className="absolute -top-10 right-0 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={activeImage}
                alt={title}
                referrerPolicy="no-referrer"
                className="max-h-[82vh] w-full rounded-2xl object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
