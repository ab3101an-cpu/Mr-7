/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { auth } from './lib/firebase.ts';
import { LuxuryLoader } from './components/LuxuryLoader.tsx';
import { Navbar, type InfoModalTopic } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { CircularCollectionsBar } from './components/CircularCollectionsBar.tsx';
import { UkAccountsSection } from './components/UkAccountsSection.tsx';
import { TikTokCoinsSection } from './components/TikTokCoinsSection.tsx';
import { WhatsAppPollSection } from './components/WhatsAppPollSection.tsx';
import {
  DedicatedPlatformPage,
  PlatformHomepageBlock,
  type OrderDraftPayload,
} from './components/PlatformShowcase.tsx';
import {
  CustomerSupportSection,
  PromotionalBannersSection,
} from './components/HomepageOrderedSections.tsx';
import {
  FullscreenStoryViewer,
  SuccessStoriesPage,
} from './components/SuccessStoriesSection.tsx';
import { ContactPage } from './components/ContactPage.tsx';
import {
  InfoModal,
  PromoPopupManager,
} from './components/InfoAndTrackingModals.tsx';
import { Footer } from './components/Footer.tsx';
import { AdminAuthGate } from './components/admin/AdminAuthGate.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import {
  ProductDetailsPage,
  type ProductSelectionMode,
} from './components/ProductDetailsPage.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutPage } from './components/CheckoutPage.tsx';
import { CustomerAuthCard, CustomerAuthModal } from './components/CustomerAuthModal.tsx';
import { CustomerProfilePage } from './components/CustomerProfilePage.tsx';
import {
  AdPlacementSlot,
  TimedAdScheduler,
} from './components/AdvertisementSystem.tsx';
import {
  calculateChannelFollowersPrice,
  calculateCoinPrice,
  calculatePollCampaignPrice,
} from './shared/pricing.ts';
import type {
  AdminAuthStatus,
  CartItem,
  CustomerProfile,
  HomepageCollectionItem,
  OrderRecord,
  PageRoute,
  ServiceItem,
  StorefrontBootstrap,
} from './shared/types.ts';

const ROUTE_MAP: Record<string, PageRoute> = {
  '/': 'home',
  '/tiktok-coins': 'tiktok-coins',
  '/uk-accounts': 'uk-accounts',
  '/tiktok-services': 'tiktok-services',
  '/instagram-services': 'instagram-services',
  '/youtube-services': 'youtube-services',
  '/facebook-services': 'facebook-services',
  '/whatsapp-services': 'whatsapp-services',
  '/product-details': 'product-details',
  '/checkout': 'checkout',
  '/success-stories': 'success-stories',
  '/contact-us': 'contact-us',
  '/profile': 'customer-profile',
  '/customer-profile': 'customer-profile',
  '/admin': 'admin',
};

export default function App() {
  const [storefront, setStorefront] = useState<StorefrontBootstrap | null>(null);
  const [loadError, setLoadError] = useState('');
  const [retryingStorefront, setRetryingStorefront] = useState(false);
  const [activeRoute, setActiveRoute] = useState<PageRoute>(() => {
    if (window.location.hash === '#admin') return 'admin';
    const mapped = ROUTE_MAP[window.location.pathname] || 'home';
    if (mapped === 'product-details' || mapped === 'checkout') return 'home';
    return mapped;
  });
  const [previousRoute, setPreviousRoute] = useState<PageRoute>('home');

  const [productSelection, setProductSelection] =
    useState<ProductSelectionMode | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([]);
  const [checkoutFromCart, setCheckoutFromCart] = useState(false);

  const [infoTopic, setInfoTopic] = useState<InfoModalTopic | null>(null);
  const [storyViewerIndex, setStoryViewerIndex] = useState<number | null>(null);

  // Admin auth stored strictly in React memory
  const [adminToken, setAdminToken] = useState<string>('');
  const [adminAuthStatus, setAdminAuthStatus] =
    useState<AdminAuthStatus | null>(null);

  // Customer account state (token held strictly in React memory; Google users auto-sync via Firebase Auth)
  const [customerToken, setCustomerToken] = useState<string>('');
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(
    null
  );
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [updatedOrderIds, setUpdatedOrderIds] = useState<number[]>([]);
  const [orderStatusAlertMsg, setOrderStatusAlertMsg] = useState('');
  const prevOrderStatusMapRef = useRef<Map<number, string>>(new Map());
  const [customerAuthModalOpen, setCustomerAuthModalOpen] = useState(false);
  const [entryPromptChecked, setEntryPromptChecked] = useState(false);

  const loadStorefront = useCallback(async (isManualRetry = false) => {
    if (isManualRetry) {
      setRetryingStorefront(true);
    }
    const apiBase = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
    const endpoint = `${apiBase}/api/storefront`;
    const maxAttempts = isManualRetry ? 2 : 3;
    let lastErrorMessage = 'Unable to reach MR7 marketplace services. Please retry.';

    try {
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 18000);
        try {
          const res = await fetch(endpoint, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
          });
          window.clearTimeout(timeoutId);

          const contentType = res.headers.get('content-type') || '';
          const isJson = contentType.toLowerCase().includes('application/json');

          if (!res.ok) {
            let serverMsg = '';
            if (isJson) {
              const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
              serverMsg = errBody?.error || '';
            }
            const retryableStatus = [502, 503, 504, 429].includes(res.status);
            lastErrorMessage =
              serverMsg ||
              (res.status === 503
                ? 'MR7 marketplace database is waking up. Please retry in a moment.'
                : `Marketplace API error (HTTP ${res.status}). Please retry.`);
            if (retryableStatus && attempt < maxAttempts) {
              await new Promise((r) => window.setTimeout(r, attempt * 1300));
              continue;
            }
            throw new Error(lastErrorMessage);
          }

          if (!isJson) {
            throw new Error(
              'Marketplace API returned an unexpected non-JSON response. Please check server deployment and retry.'
            );
          }

          const data = (await res.json()) as StorefrontBootstrap;
          if (!data || !data.settings || !Array.isArray(data.services)) {
            throw new Error('Incomplete marketplace payload received. Please retry.');
          }
          setStorefront(data);
          setLoadError('');
          return;
        } catch (err) {
          window.clearTimeout(timeoutId);
          const isAbort = err instanceof DOMException && err.name === 'AbortError';
          lastErrorMessage = isAbort
            ? 'Connection to MR7 marketplace services timed out while waking up. Please retry.'
            : (err as Error)?.message || 'Unable to reach MR7 marketplace services. Please retry.';

          if (attempt < maxAttempts) {
            await new Promise((r) => window.setTimeout(r, attempt * 1200));
            continue;
          }
          throw err;
        }
      }
    } catch {
      setLoadError(lastErrorMessage);
    } finally {
      if (isManualRetry) {
        setRetryingStorefront(false);
      }
    }
  }, []);

  const syncCustomerOrders = useCallback((nextOrders: OrderRecord[]) => {
    const prevMap = prevOrderStatusMapRef.current;
    const newlyUpdated: OrderRecord[] = [];

    for (const order of nextOrders) {
      const prevStatus = prevMap.get(order.id)?.toLowerCase();
      const currStatus = (order.status || '').toLowerCase();
      if (
        prevStatus === 'pending' &&
        (currStatus === 'approved' ||
          currStatus === 'completed' ||
          currStatus === 'processed' ||
          currStatus === 'shipped')
      ) {
        newlyUpdated.push(order);
      }
      prevMap.set(order.id, order.status);
    }

    if (newlyUpdated.length > 0) {
      setUpdatedOrderIds((prev) =>
        Array.from(new Set([...prev, ...newlyUpdated.map((o) => o.id)]))
      );
      const latest = newlyUpdated[0];
      const friendlyStatus =
        latest.status === 'approved'
          ? 'Processed'
          : latest.status === 'completed'
            ? 'Completed / Shipped'
            : latest.status;
      setOrderStatusAlertMsg(
        newlyUpdated.length === 1
          ? `Order ${latest.order_code} status changed from Pending to ${friendlyStatus}!`
          : `${newlyUpdated.length} orders updated from Pending to Processed / Shipped!`
      );
    }

    setCustomerOrders(nextOrders);
  }, []);

  const loadCustomerOrders = useCallback(
    async (token: string) => {
      if (!token) return;
      try {
        const res = await fetch('/api/customer/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            profile: CustomerProfile;
            orders: OrderRecord[];
          };
          setCustomerProfile(data.profile);
          syncCustomerOrders(data.orders || []);
        }
      } catch {
        // Ignore transient error
      }
    },
    [syncCustomerOrders]
  );

  // Automatically restore Google customer session when signed into Firebase
  useEffect(() => {
    let resolvedInitial = false;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          const res = await fetch('/api/customer/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              token: string;
              profile: CustomerProfile;
            };
            setCustomerToken(data.token);
            setCustomerProfile(data.profile);
            setCustomerAuthModalOpen(false);
            await loadCustomerOrders(data.token);
            resolvedInitial = true;
            setEntryPromptChecked(true);
            return;
          }
        } catch {
          // Ignore silent sync error
        }
      }
      if (!resolvedInitial) {
        resolvedInitial = true;
        setEntryPromptChecked(true);
      }
    });
    return () => unsub();
  }, [loadCustomerOrders]);

  // Prompt customer sign-in on initial entry if not logged in (skip on admin or profile page where login is already inline)
  useEffect(() => {
    if (
      storefront &&
      entryPromptChecked &&
      !customerToken &&
      activeRoute !== 'admin' &&
      activeRoute !== 'customer-profile'
    ) {
      const timer = window.setTimeout(() => {
        setCustomerAuthModalOpen(true);
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [storefront, entryPromptChecked, customerToken, activeRoute]);

  // Global client-side order status polling while signed in so the Navbar badge highlights pending -> processed/shipped live on every page
  useEffect(() => {
    if (!customerToken || activeRoute === 'admin') return;
    const poll = async () => {
      try {
        const res = await fetch('/api/customer/orders', {
          headers: { Authorization: `Bearer ${customerToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { orders: OrderRecord[] };
          syncCustomerOrders(data.orders || []);
        }
      } catch {
        // Ignore transient poll error
      }
    };
    const intervalId = window.setInterval(() => {
      void poll();
    }, 8000);
    return () => window.clearInterval(intervalId);
  }, [customerToken, activeRoute, syncCustomerOrders]);

  const loadAdminAuthStatus = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const status = (await res.json()) as AdminAuthStatus;
        setAdminAuthStatus(status);
      }
    } catch {
      // Ignore transient check failure
    }
  }, []);

  // Anonymous ephemeral visitor session identifier
  const visitorKeyRef = useRef<string>(
    `v_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
  );

  useEffect(() => {
    void loadStorefront();
  }, [loadStorefront]);

  useEffect(() => {
    if (activeRoute === 'admin') {
      void loadAdminAuthStatus(adminToken);
      return;
    }
    const controller = new AbortController();
    fetch('/api/visitors/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorKey: visitorKeyRef.current,
        pageRoute: activeRoute,
      }),
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { visitorKey?: string } | null) => {
        if (data?.visitorKey) {
          visitorKeyRef.current = data.visitorKey;
        }
      })
      .catch(() => {
        // Non-blocking visitor analytics
      });
    return () => controller.abort();
  }, [activeRoute, adminToken, loadAdminAuthStatus]);

  useEffect(() => {
    if (!storefront?.settings) return;
    const s = storefront.settings;
    document.documentElement.style.setProperty('--mr7-gold', s.primaryColor);
    document.documentElement.style.setProperty('--mr7-champagne', s.accentColor);
    document.documentElement.style.setProperty('--mr7-purple', s.purpleColor);
    document.documentElement.style.setProperty('--mr7-blue', s.blueColor);
    document.documentElement.style.setProperty('--mr7-pink', s.pinkColor);
    document.documentElement.style.setProperty('--mr7-cyan', s.cyanColor);

    if (s.logoUrl) {
      const link = document.getElementById('mr7-favicon') as HTMLLinkElement | null;
      if (link) link.href = s.logoUrl;
    }
  }, [storefront]);

  const navigateRoute = useCallback(
    (route: PageRoute) => {
      if (route !== activeRoute && activeRoute !== 'checkout' && activeRoute !== 'product-details') {
        setPreviousRoute(activeRoute);
      }
      setActiveRoute(route);
      const targetPath = route === 'home' ? '/' : `/${route}`;
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeRoute]
  );

  const openProductDetails = useCallback(
    (service: ServiceItem) => {
      if (activeRoute !== 'product-details' && activeRoute !== 'checkout') {
        setPreviousRoute(activeRoute);
      }
      setProductSelection({ type: 'service', service });
      setActiveRoute('product-details');
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', '/product-details');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeRoute]
  );

  const openCoinDetails = useCallback(
    (initialCoins = 100) => {
      if (activeRoute !== 'product-details' && activeRoute !== 'checkout') {
        setPreviousRoute(activeRoute);
      }
      setProductSelection({ type: 'coins', initialCoins });
      setActiveRoute('product-details');
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', '/product-details');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeRoute]
  );

  const openServiceBySlug = useCallback(
    (slug: string) => {
      const match = storefront?.services.find((s) => s.slug === slug);
      if (match) {
        openProductDetails(match);
      } else if (storefront?.services[0]) {
        openProductDetails(storefront.services[0]);
      }
    },
    [storefront, openProductDetails]
  );

  const handleAddToCart = useCallback((item: CartItem) => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex((x) => x.id === item.id);
      if (existingIdx >= 0) {
        const next = [...prev];
        const existing = next[existingIdx];
        const newQty = existing.quantity + item.quantity;
        next[existingIdx] = {
          ...existing,
          quantity: newQty,
          totalAmount:
            item.orderKind === 'service'
              ? Math.round(existing.unitPrice * newQty)
              : existing.totalAmount + item.totalAmount,
        };
        return next;
      }
      return [...prev, item];
    });
  }, []);

  const handleUpdateCartQuantity = useCallback(
    (id: string, nextQty: number) => {
      if (!storefront) return;
      const { coinPackages, settings } = storefront;
      setCartItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.orderKind === 'coins') {
            const calc = calculateCoinPrice(nextQty, coinPackages, settings.coinMinQuantity);
            return { ...item, quantity: calc.quantity, totalAmount: calc.totalPrice };
          }
          if (item.orderKind === 'poll') {
            const calc = calculatePollCampaignPrice(
              nextQty,
              settings.pollMinQuantity,
              settings.pollUnitRate
            );
            return { ...item, quantity: calc.quantity, totalAmount: calc.totalPrice };
          }
          if (item.orderKind === 'whatsapp_channel') {
            const calc = calculateChannelFollowersPrice(
              nextQty,
              settings.channelMinQuantity,
              settings.channelUnitRate
            );
            return { ...item, quantity: calc.quantity, totalAmount: calc.totalPrice };
          }
          return {
            ...item,
            quantity: nextQty,
            totalAmount: Math.round(item.unitPrice * nextQty),
          };
        })
      );
    },
    [storefront]
  );

  const handleRemoveCartItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const startCheckoutWithItem = useCallback(
    (item: CartItem) => {
      if (activeRoute !== 'checkout') {
        setPreviousRoute(activeRoute);
      }
      setCheckoutItems([item]);
      setCheckoutFromCart(false);
      setActiveRoute('checkout');
      if (window.history?.replaceState) {
        window.history.replaceState(null, '', '/checkout');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeRoute]
  );

  const startCheckoutFromDraft = useCallback(
    (draft: OrderDraftPayload) => {
      const matched = storefront?.services.find((s) => s.id === draft.serviceId);
      const img =
        matched?.image_url ||
        (draft.orderKind === 'coins'
          ? storefront?.settings.coinWalletImage
          : draft.platform === 'whatsapp'
            ? storefront?.settings.whatsappShowcaseImage
            : '/src/assets/images/platform_media_prism_1796315552015.jpg') ||
        '';
      startCheckoutWithItem({
        id: `direct-${draft.serviceId || draft.orderKind}-${Date.now()}`,
        serviceId: draft.serviceId,
        serviceName: draft.serviceName,
        packageName: draft.packageName,
        platform: draft.platform,
        imageUrl: img,
        unitPrice: draft.quantity > 0 ? Math.round(draft.totalAmount / draft.quantity) : draft.totalAmount,
        quantity: draft.quantity,
        totalAmount: draft.totalAmount,
        orderKind: draft.orderKind,
        metadata: draft.metadata,
      });
    },
    [storefront, startCheckoutWithItem]
  );

  const handleSelectCollection = useCallback(
    (item: HomepageCollectionItem) => {
      const target = item.target_route || 'tiktok-services';
      navigateRoute(target);
      if (item.slug === 'whatsapp-followers') {
        window.setTimeout(() => {
          document
            .getElementById('whatsapp-followers')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 260);
      } else if (item.slug === 'whatsapp-poll') {
        window.setTimeout(() => {
          document
            .getElementById('whatsapp-poll')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 260);
      }
    },
    [navigateRoute]
  );

  const openOrderConcierge = useCallback(() => {
    const first = storefront?.services[0];
    if (first) {
      openProductDetails(first);
    } else {
      navigateRoute('contact-us');
    }
  }, [storefront, openProductDetails, navigateRoute]);

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06060B] p-6 text-center">
        <div className="mr7-glass max-w-md rounded-2xl border border-white/10 p-8">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-400">
            <WifiOff className="h-5 w-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">MR7</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">{loadError}</p>
          <button
            type="button"
            disabled={retryingStorefront}
            onClick={() => void loadStorefront(true)}
            className="mr7-cta-primary mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-semibold disabled:opacity-65"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retryingStorefront ? 'animate-spin' : ''}`} />
            <span>{retryingStorefront ? 'Connecting to MR7 Services...' : 'Retry Connection'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!storefront) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#06060B] text-center">
        <LuxuryLoader />
        <div className="flex flex-col items-center gap-3 px-6">
          <RefreshCw className="h-6 w-6 animate-spin text-[#D4AF37]" />
          <p className="text-xs font-medium tracking-wide text-zinc-400">
            Connecting to MR7 marketplace services...
          </p>
        </div>
      </div>
    );
  }

  if (activeRoute === 'admin') {
    if (!adminToken || !adminAuthStatus?.authenticated) {
      return (
        <AdminAuthGate
          authStatus={
            adminAuthStatus || {
              authenticated: false,
              email: '',
              username: '',
              needsInitialClaim: false,
              mustChangePassword: false,
              hasEnvPasswordConfigured: false,
            }
          }
          brandName={storefront.settings.brandName}
          logoUrl={storefront.settings.logoUrl}
          onAuthenticated={(token, email, username, mustChange) => {
            setAdminToken(token);
            setAdminAuthStatus({
              authenticated: true,
              email,
              username,
              needsInitialClaim: false,
              mustChangePassword: mustChange,
              hasEnvPasswordConfigured:
                adminAuthStatus?.hasEnvPasswordConfigured ?? false,
            });
          }}
          onBackToStorefront={() => navigateRoute('home')}
        />
      );
    }

    return (
      <AdminDashboard
        token={adminToken}
        adminEmail={adminAuthStatus.email}
        adminUsername={adminAuthStatus.username}
        mustChangePassword={adminAuthStatus.mustChangePassword}
        onUpdateAuth={(nextToken, nextEmail, nextUsername, mustChange) => {
          setAdminToken(nextToken);
          setAdminAuthStatus((prev) =>
            prev
              ? {
                  ...prev,
                  authenticated: true,
                  email: nextEmail,
                  username: nextUsername,
                  mustChangePassword: mustChange,
                }
              : null
          );
        }}
        onLogout={() => {
          setAdminToken('');
          setAdminAuthStatus((prev) =>
            prev ? { ...prev, authenticated: false, email: '', username: '' } : null
          );
        }}
        onExitToStorefront={() => navigateRoute('home')}
        onRefreshStorefront={loadStorefront}
      />
    );
  }

  const {
    settings,
    collections,
    coinPackages,
    services,
    stories,
    popups,
    advertisements,
    reviews,
  } = storefront;

  return (
    <div
      className={`min-h-screen w-full max-w-full overflow-x-clip bg-[#06060B] text-zinc-100 ${
        settings.animationsEnabled ? '' : 'mr7-animations-off'
      }`}
    >
      <LuxuryLoader
        brandName={settings.brandName}
        logoUrl={settings.logoUrl}
        animationsEnabled={settings.animationsEnabled}
      />

      {/* 1. HEADER & MR7 LOGO + CUSTOMER PROFILE & ORDER STATUS BADGE */}
      <Navbar
        brandName={settings.brandName}
        logoUrl={settings.logoUrl}
        activeRoute={activeRoute}
        cartCount={cartItems.length}
        orderUpdateCount={updatedOrderIds.length}
        customerProfile={customerProfile}
        onOpenCart={() => setCartOpen(true)}
        onOpenCustomerAuth={() => setCustomerAuthModalOpen(true)}
        onOpenCustomerProfile={() => {
          setCustomerAuthModalOpen(false);
          navigateRoute('customer-profile');
        }}
        onNavigateRoute={navigateRoute}
        onOpenInfoModal={(topic) => setInfoTopic(topic)}
        onOpenOrderConcierge={openOrderConcierge}
      />

      <AnimatePresence mode="wait">
        <motion.main
          key={`${activeRoute}-${productSelection?.type === 'service' ? productSelection.service.id : productSelection?.type === 'coins' ? productSelection.initialCoins : ''}`}
          initial={settings.animationsEnabled ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          exit={settings.animationsEnabled ? { opacity: 0 } : undefined}
          transition={{ duration: 0.25 }}
        >
          {/* EXACT HOMEPAGE SEQUENCE: TOP SHOWCASE IMAGES -> CIRCULAR COLLECTIONS -> FULL SERVICES & DETAILS */}
          {activeRoute === 'home' && (
            <>
              {/* TOP SHOWCASE IMAGES & VIBRANT HERO */}
              <HeroSection
                settings={settings}
                announcements={popups.filter((p) => p.is_active)}
                onNavigateRoute={navigateRoute}
                onGetStarted={openOrderConcierge}
              />

              {/* 2. CIRCULAR COLLECTION POPUPS IMMEDIATELY BELOW SHOWCASE IMAGES */}
              {settings.enabledSections.circularStories && (
                <CircularCollectionsBar
                  collections={collections}
                  animationsEnabled={settings.animationsEnabled}
                  onSelectCollection={handleSelectCollection}
                  onNavigateRoute={navigateRoute}
                />
              )}

              {/* AD PLACEMENT 1: HOMEPAGE TOP BANNER */}
              <AdPlacementSlot
                placement="homepage_banner"
                advertisements={advertisements}
                className="pt-6"
              />

              {/* 3. UK ACCOUNTS COLLECTION */}
              {settings.enabledSections.ukPreview && (
                <UkAccountsSection
                  services={services}
                  settings={settings}
                  onViewDetails={openProductDetails}
                  onBuyPackage={startCheckoutFromDraft}
                  onOpenFullPage={() => navigateRoute('uk-accounts')}
                />
              )}

              {/* AD PLACEMENT 3: BELOW UK COLLECTION */}
              <AdPlacementSlot
                placement="uk_collection"
                advertisements={advertisements}
                className="py-5"
              />

              {/* 4. TIKTOK COINS COLLECTION + 5. COIN CALCULATOR IMMEDIATELY BELOW */}
              {settings.enabledSections.coinsPreview && (
                <TikTokCoinsSection
                  packages={coinPackages}
                  settings={settings}
                  onViewCoinDetails={openCoinDetails}
                  onBuyCoins={startCheckoutFromDraft}
                  onOpenFullPage={() => navigateRoute('tiktok-coins')}
                />
              )}

              {/* AD PLACEMENT 4: BELOW COINS COLLECTION */}
              <AdPlacementSlot
                placement="coins_collection"
                advertisements={advertisements}
                className="py-5"
              />

              {/* 6. WHATSAPP POLL VOTES + 7. WHATSAPP CHANNEL FOLLOWERS */}
              {settings.enabledSections.whatsappMockups && (
                <WhatsAppPollSection
                  minQuantity={settings.pollMinQuantity}
                  unitRate={settings.pollUnitRate}
                  channelMinQuantity={settings.channelMinQuantity}
                  channelUnitRate={settings.channelUnitRate}
                  whatsappImageUrl={settings.whatsappShowcaseImage}
                  onViewServiceDetails={openServiceBySlug}
                  onBuyCampaign={startCheckoutFromDraft}
                  onOpenFullPage={() => navigateRoute('whatsapp-services')}
                />
              )}

              {/* AD PLACEMENT 5: BELOW WHATSAPP SERVICES */}
              <AdPlacementSlot
                placement="whatsapp_services"
                advertisements={advertisements}
                className="py-5"
              />

              {/* 8. TIKTOK SERVICES */}
              {settings.enabledSections.collectionsGrid && (
                <>
                  <PlatformHomepageBlock
                    title="TIKTOK SERVICES"
                    platform="tiktok"
                    route="tiktok-services"
                    accentColor={settings.cyanColor}
                    services={services}
                    onNavigateRoute={navigateRoute}
                    onViewDetails={openProductDetails}
                    onBuyService={startCheckoutFromDraft}
                  />

                  {/* AD PLACEMENT 2: BETWEEN COLLECTIONS */}
                  <AdPlacementSlot
                    placement="between_collections"
                    advertisements={advertisements}
                    className="py-5"
                  />

                  {/* 9. YOUTUBE SERVICES */}
                  <PlatformHomepageBlock
                    title="YOUTUBE SERVICES"
                    platform="youtube"
                    route="youtube-services"
                    accentColor="#EF4444"
                    services={services}
                    onNavigateRoute={navigateRoute}
                    onViewDetails={openProductDetails}
                    onBuyService={startCheckoutFromDraft}
                  />

                  {/* 10. INSTAGRAM SERVICES */}
                  <PlatformHomepageBlock
                    title="INSTAGRAM SERVICES"
                    platform="instagram"
                    route="instagram-services"
                    accentColor={settings.pinkColor}
                    services={services}
                    onNavigateRoute={navigateRoute}
                    onViewDetails={openProductDetails}
                    onBuyService={startCheckoutFromDraft}
                  />

                  {/* 11. FACEBOOK SERVICES */}
                  <PlatformHomepageBlock
                    title="FACEBOOK SERVICES"
                    platform="facebook"
                    route="facebook-services"
                    accentColor={settings.blueColor}
                    services={services}
                    onNavigateRoute={navigateRoute}
                    onViewDetails={openProductDetails}
                    onBuyService={startCheckoutFromDraft}
                  />
                </>
              )}

              {/* 12. PROMOTIONAL BANNERS */}
              <PromotionalBannersSection
                settings={settings}
                popups={popups}
                onNavigateRoute={navigateRoute}
              />

              {/* 13. CUSTOMER SUPPORT */}
              <CustomerSupportSection
                settings={settings}
                onOpenConcierge={openOrderConcierge}
                onNavigateRoute={navigateRoute}
              />
            </>
          )}

          {/* DEDICATED PRODUCT DETAILS PAGE (PDP) */}
          {activeRoute === 'product-details' && productSelection && (
            <ProductDetailsPage
              selection={productSelection}
              services={services}
              coinPackages={coinPackages}
              reviews={reviews}
              advertisements={advertisements}
              settings={settings}
              onBack={() => navigateRoute(previousRoute || 'home')}
              onSelectService={openProductDetails}
              onBuyNow={startCheckoutWithItem}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setCartOpen(true)}
            />
          )}

          {/* DEDICATED CHECKOUT PAGE */}
          {activeRoute === 'checkout' && (
            <CheckoutPage
              items={checkoutItems}
              settings={settings}
              customerProfile={customerProfile}
              customerToken={customerToken}
              onOpenCustomerAuth={() => setCustomerAuthModalOpen(true)}
              onViewOrderTracking={() => {
                if (customerToken) {
                  void loadCustomerOrders(customerToken);
                  navigateRoute('customer-profile');
                } else {
                  setInfoTopic('tracking');
                }
              }}
              onBack={() => navigateRoute(previousRoute || 'home')}
              onClearCheckoutCart={
                checkoutFromCart ? () => setCartItems([]) : undefined
              }
              onOrderConfirmed={(confirmedOrder) => {
                setCustomerOrders((prev) => [
                  confirmedOrder,
                  ...prev.filter((o) => o.id !== confirmedOrder.id),
                ]);
              }}
            />
          )}

          {/* DEDICATED CUSTOMER PROFILE & LIVE ORDER TRACKING PAGE */}
          {activeRoute === 'customer-profile' && (
            customerProfile && customerToken ? (
              <CustomerProfilePage
                profile={customerProfile}
                customerToken={customerToken}
                initialOrders={customerOrders}
                updatedOrderIds={updatedOrderIds}
                statusAlertMessage={orderStatusAlertMsg}
                onDismissStatusAlert={() => {
                  setUpdatedOrderIds([]);
                  setOrderStatusAlertMsg('');
                }}
                onBackHome={() => navigateRoute('home')}
                onProfileUpdated={(nextProfile) => setCustomerProfile(nextProfile)}
                onOrdersUpdated={syncCustomerOrders}
                onSignOut={() => {
                  setCustomerToken('');
                  setCustomerProfile(null);
                  setCustomerOrders([]);
                  setUpdatedOrderIds([]);
                  setOrderStatusAlertMsg('');
                  prevOrderStatusMapRef.current.clear();
                  void signOut(auth).catch(() => {});
                  navigateRoute('home');
                }}
              />
            ) : (
              <section className="mx-auto max-w-lg px-4 py-10 sm:py-14">
                <CustomerAuthCard
                  isInline
                  brandName={settings.brandName}
                  logoUrl={settings.logoUrl}
                  onAuthenticated={(token, profile) => {
                    setCustomerToken(token);
                    setCustomerProfile(profile);
                    setCustomerAuthModalOpen(false);
                    void loadCustomerOrders(token);
                  }}
                />
              </section>
            )
          )}

          {/* DEDICATED TIKTOK COINS PAGE */}
          {activeRoute === 'tiktok-coins' && (
            <TikTokCoinsSection
              packages={coinPackages}
              settings={settings}
              isStandalonePage
              onViewCoinDetails={openCoinDetails}
              onBuyCoins={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED UK TIKTOK ACCOUNTS PAGE */}
          {activeRoute === 'uk-accounts' && (
            <UkAccountsSection
              services={services}
              settings={settings}
              isStandalonePage
              onViewDetails={openProductDetails}
              onBuyPackage={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED TIKTOK SERVICES PAGE */}
          {activeRoute === 'tiktok-services' && (
            <DedicatedPlatformPage
              platform="tiktok"
              services={services}
              settings={settings}
              onBackHome={() => navigateRoute('home')}
              onNavigateRoute={navigateRoute}
              onViewDetails={openProductDetails}
              onBuyService={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED INSTAGRAM SERVICES PAGE */}
          {activeRoute === 'instagram-services' && (
            <DedicatedPlatformPage
              platform="instagram"
              services={services}
              settings={settings}
              onBackHome={() => navigateRoute('home')}
              onNavigateRoute={navigateRoute}
              onViewDetails={openProductDetails}
              onBuyService={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED YOUTUBE SERVICES PAGE */}
          {activeRoute === 'youtube-services' && (
            <DedicatedPlatformPage
              platform="youtube"
              services={services}
              settings={settings}
              onBackHome={() => navigateRoute('home')}
              onNavigateRoute={navigateRoute}
              onViewDetails={openProductDetails}
              onBuyService={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED FACEBOOK SERVICES PAGE */}
          {activeRoute === 'facebook-services' && (
            <DedicatedPlatformPage
              platform="facebook"
              services={services}
              settings={settings}
              onBackHome={() => navigateRoute('home')}
              onNavigateRoute={navigateRoute}
              onViewDetails={openProductDetails}
              onBuyService={startCheckoutFromDraft}
            />
          )}

          {/* DEDICATED WHATSAPP CAMPAIGN SERVICES PAGE */}
          {activeRoute === 'whatsapp-services' && (
            <>
              <DedicatedPlatformPage
                platform="whatsapp"
                services={services}
                settings={settings}
                onBackHome={() => navigateRoute('home')}
                onNavigateRoute={navigateRoute}
                onViewDetails={openProductDetails}
                onBuyService={startCheckoutFromDraft}
              />
              <WhatsAppPollSection
                minQuantity={settings.pollMinQuantity}
                unitRate={settings.pollUnitRate}
                channelMinQuantity={settings.channelMinQuantity}
                channelUnitRate={settings.channelUnitRate}
                whatsappImageUrl={settings.whatsappShowcaseImage}
                onViewServiceDetails={openServiceBySlug}
                onBuyCampaign={startCheckoutFromDraft}
              />
            </>
          )}

          {/* DEDICATED SUCCESS STORIES PAGE */}
          {activeRoute === 'success-stories' && (
            <SuccessStoriesPage
              stories={stories}
              animationsEnabled={settings.animationsEnabled}
              onBackHome={() => navigateRoute('home')}
              onSelectStoryIndex={(idx) => setStoryViewerIndex(idx)}
            />
          )}

          {/* DEDICATED CONTACT US PAGE */}
          {activeRoute === 'contact-us' && (
            <ContactPage
              settings={settings}
              onBackHome={() => navigateRoute('home')}
            />
          )}
        </motion.main>
      </AnimatePresence>

      {/* AD PLACEMENT 7: FOOTER PROMO AD */}
      {activeRoute !== 'checkout' && (
        <AdPlacementSlot
          placement="footer_promo"
          advertisements={advertisements}
          className="py-6"
        />
      )}

      {/* 14. FOOTER */}
      <Footer
        settings={settings}
        onOpenInfoModal={(topic) => setInfoTopic(topic)}
        onNavigateRoute={navigateRoute}
      />

      {/* SLIDE-OUT SHOPPING CART DRAWER */}
      <CartDrawer
        isOpen={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          if (activeRoute !== 'checkout') setPreviousRoute(activeRoute);
          setCheckoutItems([...cartItems]);
          setCheckoutFromCart(true);
          setActiveRoute('checkout');
          if (window.history?.replaceState) {
            window.history.replaceState(null, '', '/checkout');
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <InfoModal
        topic={infoTopic}
        settings={settings}
        onClose={() => setInfoTopic(null)}
      />

      <FullscreenStoryViewer
        stories={stories}
        activeIndex={storyViewerIndex}
        onChangeIndex={setStoryViewerIndex}
      />

      {activeRoute !== 'checkout' && (
        <PromoPopupManager
          popups={popups}
          whatsappNumber={settings.whatsappNumber}
          animationsEnabled={settings.animationsEnabled}
          onNavigateRoute={navigateRoute}
        />
      )}

      {/* CUSTOMER SIGN-IN / ACCOUNT CREATION MODAL */}
      <CustomerAuthModal
        isOpen={customerAuthModalOpen}
        brandName={settings.brandName}
        logoUrl={settings.logoUrl}
        onAuthenticated={(token, profile) => {
          setCustomerToken(token);
          setCustomerProfile(profile);
          setCustomerAuthModalOpen(false);
          void loadCustomerOrders(token);
        }}
        onDismiss={() => setCustomerAuthModalOpen(false)}
      />

      {/* AD PLACEMENT 8: TIMED PROMOTIONAL POPUP SCHEDULER (2-5 MIN INTERVAL, NEVER ON ARRIVAL) */}
      <TimedAdScheduler
        advertisements={advertisements}
        settings={settings}
        activeRoute={activeRoute}
        isSuppressed={Boolean(
          cartOpen || infoTopic || storyViewerIndex !== null || customerAuthModalOpen
        )}
      />
    </div>
  );
}
