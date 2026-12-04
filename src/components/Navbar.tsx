import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, ChevronDown, Menu, MoreVertical, Shield, ShoppingCart, User, X } from 'lucide-react';
import type { CustomerProfile, PageRoute } from '../shared/types.ts';
import { BrandMark, PlatformBrandIcon } from './BrandMark.tsx';

export type InfoModalTopic =
  | 'about'
  | 'contact'
  | 'faqs'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'tracking';

interface NavbarProps {
  brandName: string;
  logoUrl: string;
  activeRoute: PageRoute;
  cartCount?: number;
  orderUpdateCount?: number;
  customerProfile?: CustomerProfile | null;
  onOpenCart?: () => void;
  onOpenCustomerAuth?: () => void;
  onOpenCustomerProfile?: () => void;
  onNavigateRoute: (route: PageRoute) => void;
  onOpenInfoModal: (topic: InfoModalTopic) => void;
  onOpenOrderConcierge: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  brandName,
  logoUrl,
  activeRoute,
  cartCount = 0,
  orderUpdateCount = 0,
  customerProfile = null,
  onOpenCart,
  onOpenCustomerAuth,
  onOpenCustomerProfile,
  onNavigateRoute,
  onOpenInfoModal,
  onOpenOrderConcierge,
}) => {
  const [dotsOpen, setDotsOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dotsRef = useRef<HTMLDivElement>(null);
  const collRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dotsRef.current && !dotsRef.current.contains(e.target as Node)) {
        setDotsOpen(false);
      }
      if (collRef.current && !collRef.current.contains(e.target as Node)) {
        setCollectionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const serviceCollections: Array<{
    route: PageRoute;
    label: string;
    platform: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp';
  }> = [
    { route: 'tiktok-services', label: 'TikTok Services', platform: 'tiktok' },
    { route: 'youtube-services', label: 'YouTube Services', platform: 'youtube' },
    { route: 'instagram-services', label: 'Instagram Services', platform: 'instagram' },
    { route: 'facebook-services', label: 'Facebook Services', platform: 'facebook' },
    { route: 'whatsapp-services', label: 'WhatsApp Services', platform: 'whatsapp' },
  ];

  const isServiceRoute = serviceCollections.some((s) => s.route === activeRoute);

  return (
    <header className="sticky top-0 z-40 h-16 w-full max-w-full border-b border-white/10 bg-[#07070D]/95 backdrop-blur-xl">
      <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Brand Wordmark & Circular DP */}
        <button
          type="button"
          onClick={() => onNavigateRoute('home')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-full whitespace-nowrap shrink-0 min-w-0"
        >
          <BrandMark brandName={brandName} logoUrl={logoUrl} size="sm" />
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-300"
          aria-label="Primary"
        >
          <button
            type="button"
            onClick={() => onNavigateRoute('home')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeRoute === 'home' ? 'text-[#F3E5AB]' : 'hover:text-white'
            }`}
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => onNavigateRoute('uk-accounts')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeRoute === 'uk-accounts' ? 'text-[#F3E5AB]' : 'hover:text-white'
            }`}
          >
            UK Accounts
          </button>

          <button
            type="button"
            onClick={() => onNavigateRoute('tiktok-coins')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeRoute === 'tiktok-coins' ? 'text-[#F3E5AB]' : 'hover:text-white'
            }`}
          >
            TikTok Coins
          </button>

          <button
            type="button"
            onClick={() => onNavigateRoute('whatsapp-services')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors ${
              activeRoute === 'whatsapp-services' ? 'text-[#F3E5AB]' : 'hover:text-white'
            }`}
          >
            WhatsApp
          </button>

          {/* Collections Dropdown */}
          <div className="relative" ref={collRef}>
            <button
              type="button"
              onClick={() => setCollectionsOpen((p) => !p)}
              className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition-colors ${
                isServiceRoute ? 'text-[#F3E5AB]' : 'hover:text-white'
              }`}
            >
              <span>Services</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            <AnimatePresence>
              {collectionsOpen && (
                <motion.div
                  key="mr7-services-dropdown"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="mr7-glass absolute left-0 mt-3 w-64 rounded-2xl p-2 shadow-2xl"
                >
                  {serviceCollections.map((item) => (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => {
                        setCollectionsOpen(false);
                        onNavigateRoute(item.route);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        activeRoute === item.route
                          ? 'bg-[#7C3AED]/25 text-[#F3E5AB]'
                          : 'text-zinc-200 hover:bg-white/10'
                      }`}
                    >
                      <PlatformBrandIcon platform={item.platform} className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Zone 3: Cart, Primary Action, Three-Dot Menu & Mobile Three-Line Drawer */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0" ref={dotsRef}>
          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping cart (${cartCount} items)`}
              className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/15 bg-[#12121D] text-zinc-200 transition-colors hover:border-[#D4AF37]/60 hover:text-white shrink-0"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="font-mono-tabular absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#EC4899] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {customerProfile ? (
            <button
              type="button"
              onClick={onOpenCustomerProfile}
              title={
                orderUpdateCount > 0
                  ? `${customerProfile.display_name} — ${orderUpdateCount} order status update(s)`
                  : `${customerProfile.display_name} (${customerProfile.email})`
              }
              aria-label={
                orderUpdateCount > 0
                  ? `Profile (${customerProfile.display_name}), ${orderUpdateCount} order status updates`
                  : `Profile (${customerProfile.display_name})`
              }
              className={`relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-semibold transition-all max-w-[122px] sm:max-w-[185px] shrink-0 ${
                orderUpdateCount > 0
                  ? 'border-[#25D366] bg-gradient-to-r from-[#0B2418] to-[#0D1E26] text-white shadow-[0_0_18px_rgba(37,211,102,0.45)]'
                  : activeRoute === 'customer-profile'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                    : 'border-[#7C3AED]/50 bg-[#141126] text-white hover:border-[#06B6D4]'
              }`}
            >
              {customerProfile.avatar_url ? (
                <img
                  src={customerProfile.avatar_url}
                  alt={customerProfile.display_name}
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#D4AF37] to-[#EC4899] text-[10px] font-bold text-zinc-950">
                  {(customerProfile.display_name || customerProfile.email)
                    .charAt(0)
                    .toUpperCase()}
                </span>
              )}
              <span className="truncate">{customerProfile.display_name}</span>
              {orderUpdateCount > 0 && (
                <span className="relative flex items-center justify-center shrink-0">
                  <span className="absolute inline-flex h-5 w-5 animate-ping rounded-full bg-[#25D366] opacity-75" />
                  <span className="relative inline-flex h-5 min-w-[1.25rem] items-center justify-center gap-0.5 rounded-full bg-[#25D366] px-1 text-[10px] font-extrabold text-zinc-950">
                    <Bell className="h-2.5 w-2.5" />
                    <span>{orderUpdateCount}</span>
                  </span>
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCustomerProfile || onOpenCustomerAuth}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeRoute === 'customer-profile'
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F3E5AB]'
                  : 'border-[#06B6D4]/45 bg-[#0D1624] text-[#06B6D4] hover:border-[#F3E5AB] hover:text-[#F3E5AB]'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Profile</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenOrderConcierge}
            className="mr7-cta-primary hidden md:inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            Get Started
          </button>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setDotsOpen((prev) => !prev)}
              aria-label="More navigation options"
              aria-expanded={dotsOpen}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-white/15 bg-[#12121D] text-zinc-200 transition-colors hover:border-[#06B6D4]/60 hover:text-white"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            <AnimatePresence>
              {dotsOpen && (
                <motion.div
                  key="mr7-dots-menu"
                  role="menu"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="mr7-glass fixed right-3 top-[4.25rem] sm:absolute sm:right-0 sm:top-auto sm:mt-2.5 w-64 max-w-[calc(100vw-1.5rem)] max-h-[80vh] overflow-y-auto rounded-2xl p-1.5 shadow-2xl z-50"
                >
                {customerProfile ? (
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setDotsOpen(false);
                      onOpenCustomerProfile?.();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#06B6D4] hover:bg-[#06B6D4]/15"
                  >
                    <span className="truncate">Profile ({customerProfile.display_name})</span>
                    {orderUpdateCount > 0 ? (
                      <span className="rounded-full bg-[#25D366] px-2 py-0.5 text-[10px] font-bold text-zinc-950">
                        {orderUpdateCount} Updated
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#F3E5AB]">Live Orders</span>
                    )}
                  </button>
                ) : (
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setDotsOpen(false);
                      (onOpenCustomerProfile || onOpenCustomerAuth)?.();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#06B6D4] hover:bg-[#06B6D4]/15"
                  >
                    <span>Account Profile</span>
                    <span className="text-[10px] text-[#F3E5AB]">Sign In</span>
                  </button>
                )}
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onNavigateRoute('success-stories');
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#F3E5AB] hover:bg-[#7C3AED]/25"
                >
                  <span>Success Stories</span>
                  <span className="text-[11px] text-[#25D366]">Gallery</span>
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onOpenInfoModal('about');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  About MR7
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onNavigateRoute('contact-us');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  Contact Us
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onOpenInfoModal('faqs');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  FAQs
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onOpenInfoModal('privacy');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  Privacy Policy
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onOpenInfoModal('terms');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  Terms &amp; Conditions
                </button>
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onOpenInfoModal('tracking');
                  }}
                  className="flex w-full items-center rounded-xl px-3.5 py-2.5 text-left text-sm text-zinc-200 hover:bg-[#7C3AED]/20 hover:text-[#F3E5AB]"
                >
                  Order Tracking
                </button>
                <div className="my-1.5 border-t border-white/10" />
                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setDotsOpen(false);
                    onNavigateRoute('admin');
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-[#F3E5AB] hover:bg-[#D4AF37]/15"
                >
                  <Shield className="h-3.5 w-3.5 text-[#D4AF37]" />
                  <span>Admin Dashboard</span>
                </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation drawer"
            aria-expanded={mobileOpen}
            className="flex lg:hidden h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-gradient-to-br from-[#19152B] to-[#12121D] text-white shrink-0"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mr7-mobile-drawer"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden border-b border-white/10 bg-[#090912]/98 backdrop-blur-xl px-3 py-4 max-h-[82vh] overflow-y-auto shadow-2xl"
          >
          {customerProfile ? (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenCustomerProfile?.();
              }}
              className="mb-3 flex w-full items-center justify-between rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-r from-[#171226] to-[#0E1824] p-3 text-left"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {customerProfile.display_name}{' '}
                  <span className="font-mono-tabular text-[#F3E5AB]">
                    (@{customerProfile.customer_handle})
                  </span>
                </p>
                <p className="truncate text-[11px] text-zinc-400">
                  {customerProfile.email}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                  orderUpdateCount > 0
                    ? 'bg-[#25D366] text-zinc-950 font-bold'
                    : 'bg-[#06B6D4]/20 text-[#06B6D4]'
                }`}
              >
                {orderUpdateCount > 0 ? `${orderUpdateCount} New Update` : 'Profile & Orders'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                (onOpenCustomerProfile || onOpenCustomerAuth)?.();
              }}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl mr7-cta-primary py-2.5 text-xs font-semibold"
            >
              <User className="h-4 w-4" />
              <span>Account Profile &amp; Sign In</span>
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { route: 'home', label: 'Home' },
                { route: 'uk-accounts', label: 'UK Accounts' },
                { route: 'tiktok-coins', label: 'TikTok Coins' },
                { route: 'whatsapp-services', label: 'WhatsApp' },
                { route: 'tiktok-services', label: 'TikTok Services' },
                { route: 'youtube-services', label: 'YouTube' },
                { route: 'instagram-services', label: 'Instagram' },
                { route: 'facebook-services', label: 'Facebook' },
                { route: 'success-stories', label: 'Success Stories' },
                { route: 'contact-us', label: 'Contact Us' },
              ] as Array<{ route: PageRoute; label: string }>
            ).map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateRoute(item.route);
                }}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium ${
                  activeRoute === item.route
                    ? 'border-[#D4AF37] bg-[#7C3AED]/20 text-[#F3E5AB]'
                    : 'border-white/10 bg-[#12121D] text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenInfoModal('tracking');
              }}
              className="rounded-xl border border-[#06B6D4]/30 bg-[#0A1622] px-3 py-2.5 text-left text-xs font-semibold text-[#06B6D4]"
            >
              Order Tracking
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateRoute('admin');
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/30 bg-[#1A150E] px-3 py-2.5 text-left text-xs font-semibold text-[#F3E5AB]"
            >
              <Shield className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Admin Panel</span>
            </button>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
