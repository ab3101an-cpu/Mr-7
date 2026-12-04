import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BellRing,
  Calculator,
  Check,
  Coins,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageCircle,
  MessageSquareQuote,
  Package,
  Palette,
  Plus,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdAnalyticsSummary,
  AdminOverviewStats,
  AdvertisementItem,
  CoinPackage,
  HomepageCollectionItem,
  OrderRecord,
  OrderStatus,
  PageRoute,
  PlatformSlug,
  ProductFaqItem,
  ProductPackageOption,
  ProductReview,
  PromoPopup,
  ServiceItem,
  SiteSettings,
  StoryCategoryType,
  SuccessStory,
} from '../../shared/types.ts';
import { BrandMark } from '../BrandMark.tsx';
import {
  AdvertisementAnalyticsTab,
  AdvertisementManagerTab,
  CustomerReviewsTab,
  ProductImagesTab,
} from './AdminExtraPanels.tsx';
import { PaymentMethodsPanel } from './PaymentMethodsPanel.tsx';

type AdminTab =
  | 'overview'
  | 'products'
  | 'product-images'
  | 'uk-collection'
  | 'tiktok-coins'
  | 'coin-calculator'
  | 'whatsapp-services'
  | 'other-services'
  | 'orders'
  | 'payment-methods'
  | 'stories'
  | 'ads-manager'
  | 'ads-analytics'
  | 'customization'
  | 'popups'
  | 'reviews'
  | 'admin-settings';

interface AdminDashboardProps {
  token: string;
  adminEmail: string;
  adminUsername: string;
  mustChangePassword: boolean;
  onUpdateAuth: (
    nextToken: string,
    nextEmail: string,
    nextUsername: string,
    mustChange: boolean
  ) => void;
  onLogout: () => void;
  onExitToStorefront: () => void;
  onRefreshStorefront: () => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  token,
  adminEmail,
  adminUsername,
  mustChangePassword,
  onUpdateAuth,
  onLogout,
  onExitToStorefront,
  onRefreshStorefront,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>(
    mustChangePassword ? 'admin-settings' : 'overview'
  );
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [coinPackages, setCoinPackages] = useState<CoinPackage[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [popups, setPopups] = useState<PromoPopup[]>([]);
  const [collections, setCollections] = useState<HomepageCollectionItem[]>([]);
  const [advertisements, setAdvertisements] = useState<AdvertisementItem[]>([]);
  const [adAnalytics, setAdAnalytics] = useState<AdAnalyticsSummary | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const notify = useCallback((type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const res = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      if (res.status === 401) {
        onLogout();
        throw new Error('Session expired');
      }
      return res;
    },
    [token, onLogout]
  );

  const loadAllAdminData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      }
      try {
        const [
          ovRes,
          ordRes,
          srvRes,
          coinRes,
          stRes,
          popRes,
          setRes,
          colRes,
          adsRes,
          adAnRes,
          revRes,
        ] = await Promise.all([
          authFetch('/api/admin/overview'),
          authFetch('/api/admin/orders'),
          authFetch('/api/admin/services'),
          authFetch('/api/admin/coin-packages'),
          authFetch('/api/admin/stories'),
          authFetch('/api/admin/popups'),
          authFetch('/api/admin/settings'),
          authFetch('/api/admin/collections'),
          authFetch('/api/admin/ads'),
          authFetch('/api/admin/ads/analytics'),
          authFetch('/api/admin/reviews'),
        ]);

        const [ov, ord, srv, coin, st, pop, set, col, ads, adAn, rev] =
          await Promise.all([
            ovRes.json(),
            ordRes.json(),
            srvRes.json(),
            coinRes.json(),
            stRes.json(),
            popRes.json(),
            setRes.json(),
            colRes.json(),
            adsRes.json(),
            adAnRes.json(),
            revRes.json(),
          ]);

        setOverview(ov);
        setOrders(ord.orders || []);
        setServices(srv.services || []);
        setCoinPackages(coin.coinPackages || []);
        setStories(st.stories || []);
        setPopups(pop.popups || []);
        setSettings(set.settings || null);
        setCollections(col.collections || []);
        setAdvertisements(ads.advertisements || []);
        setAdAnalytics(adAn || null);
        setReviews(rev.reviews || []);
      } catch (err) {
        if (!silent && (err as Error).message !== 'Session expired') {
          notify('err', 'Failed to load admin console data.');
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [authFetch, notify]
  );

  useEffect(() => {
    void loadAllAdminData(false);
  }, [loadAllAdminData]);

  // Automatic live background refresh so new orders, visitors & notifications appear without manual reload
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void loadAllAdminData(true);
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, [loadAllAdminData]);

  const uploadMediaFile = async (file: File): Promise<string | null> => {
    try {
      const nameLower = file.name.toLowerCase();
      let mimeType = (file.type || '').toLowerCase();
      if (!mimeType) {
        if (nameLower.endsWith('.mp4')) mimeType = 'video/mp4';
        else if (nameLower.endsWith('.png')) mimeType = 'image/png';
        else if (nameLower.endsWith('.jpg') || nameLower.endsWith('.jpeg')) mimeType = 'image/jpeg';
        else if (nameLower.endsWith('.webp')) mimeType = 'image/webp';
      }
      if (mimeType === 'image/jpg') mimeType = 'image/jpeg';

      const isVideo = mimeType === 'video/mp4';
      const isImage = ['image/png', 'image/jpeg', 'image/webp'].includes(mimeType);
      if (!isVideo && !isImage) {
        notify('err', 'Only PNG, JPEG, WebP images or MP4 videos are supported.');
        return null;
      }

      const maxBytes = isVideo ? 20 * 1024 * 1024 : 3 * 1024 * 1024;
      if (file.size <= 0) {
        notify('err', 'Selected file is empty.');
        return null;
      }
      if (file.size > maxBytes) {
        notify(
          'err',
          isVideo
            ? 'Video file is too large. Maximum allowed size is 20 MB.'
            : 'Image file is too large. Maximum allowed size is 3 MB.'
        );
        return null;
      }

      const chunkSize = 384 * 1024; // 384 KB binary -> ~512 KB JSON chunk
      const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
      const uploadId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

      if (totalChunks > 1) {
        notify('ok', `Uploading media (${Math.round(file.size / 1024)} KB)...`);
      }

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * chunkSize;
        const end = Math.min(file.size, start + chunkSize);
        const arrayBuf = await file.slice(start, end).arrayBuffer();
        const bytes = new Uint8Array(arrayBuf);

        let binary = '';
        const step = 0x8000;
        for (let i = 0; i < bytes.length; i += step) {
          binary += String.fromCharCode(...bytes.subarray(i, i + step));
        }
        const chunkBase64 = btoa(binary);

        const res = await authFetch('/api/admin/upload-chunk', {
          method: 'POST',
          body: JSON.stringify({
            uploadId,
            chunkIndex,
            totalChunks,
            mimeType,
            chunkBase64,
          }),
        });

        let data: { error?: string; url?: string; complete?: boolean } = {};
        try {
          data = await res.json();
        } catch {
          notify('err', `Upload failed with status ${res.status}.`);
          return null;
        }

        if (!res.ok) {
          notify('err', data.error || 'Media upload failed.');
          return null;
        }

        if (chunkIndex === totalChunks - 1 && data.url) {
          return data.url;
        }
      }

      notify('err', 'Media upload did not complete.');
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message !== 'Session expired') {
        notify('err', 'Network error while uploading media. Please try a smaller file or retry.');
      }
      return null;
    }
  };

  const refreshAll = async () => {
    await loadAllAdminData();
    await onRefreshStorefront();
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: '1. Dashboard Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'products', label: '2. Product Management', icon: <Package className="h-4 w-4" /> },
    { id: 'product-images', label: '3. Product Images', icon: <ImageIcon className="h-4 w-4" /> },
    { id: 'uk-collection', label: '4. UK Account Collection', icon: <Globe className="h-4 w-4" /> },
    { id: 'tiktok-coins', label: '5. TikTok Coins', icon: <Coins className="h-4 w-4" /> },
    { id: 'coin-calculator', label: '6. Coin Calculator', icon: <Calculator className="h-4 w-4" /> },
    { id: 'whatsapp-services', label: '7. WhatsApp Services', icon: <MessageCircle className="h-4 w-4" /> },
    { id: 'other-services', label: '8. Other Social Media', icon: <Layers className="h-4 w-4" /> },
    { id: 'orders', label: '9. Order Management', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'payment-methods', label: '10. Payment Methods', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'stories', label: '11. Success Stories', icon: <MessageSquareQuote className="h-4 w-4" /> },
    { id: 'ads-manager', label: '12. Advertisement Manager', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'ads-analytics', label: '13. Advertisement Analytics', icon: <TrendingUp className="h-4 w-4" /> },
    { id: 'customization', label: '14. Website Customization', icon: <Palette className="h-4 w-4" /> },
    { id: 'popups', label: '15. Popup Management', icon: <BellRing className="h-4 w-4" /> },
    { id: 'reviews', label: '16. Customer Reviews', icon: <Star className="h-4 w-4" /> },
    { id: 'admin-settings', label: '17. Admin Settings', icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen bg-[#070709] text-zinc-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#0B0B0F] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <BrandMark
            brandName={settings?.brandName || 'MR7'}
            logoUrl={settings?.logoUrl || ''}
            size="sm"
          />
          <span className="text-[11px] font-medium text-[#D4AF37]">Admin</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                activeTab === item.id
                  ? 'border border-[#D4AF37]/30 bg-[#D4AF37]/15 text-[#F3E5AB]'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <p className="truncate text-[11px] text-zinc-400">
            {adminUsername ? `@${adminUsername} · ` : ''}
            {adminEmail}
          </p>
          <button
            type="button"
            onClick={onExitToStorefront}
            className="flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:border-[#D4AF37]/40 hover:text-[#F3E5AB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-950/30"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#0B0B0F]/80 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-xs text-zinc-500">MR7 Console</span>
            <span className="text-zinc-600">/</span>
            <span className="truncate text-sm font-semibold text-white">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as AdminTab)}
              className="h-9 rounded-lg border border-white/15 bg-[#121218] px-2.5 text-xs text-white lg:hidden"
            >
              {navItems.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onExitToStorefront}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-200 lg:hidden"
            >
              Storefront
            </button>
          </div>
        </header>

        {mustChangePassword && (
          <div className="border-b border-amber-500/30 bg-amber-950/30 px-6 py-3 text-xs text-amber-200">
            Security Notice: You signed in using the temporary initial passcode. Please set a
            new permanent password in Admin Settings.
          </div>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              key="mr7-admin-toast"
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-xs font-medium shadow-xl ${
                toast.type === 'ok'
                  ? 'border-[#D4AF37]/40 bg-[#121118] text-[#F3E5AB]'
                  : 'border-rose-500/40 bg-rose-950/90 text-rose-200'
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {loading && !overview ? (
            <div className="py-20 text-center text-sm text-zinc-400">
              Loading MR7 Admin Workspace...
            </div>
          ) : (
            <>
              {activeTab === 'overview' && overview && (
                <OverviewTab
                  overview={overview}
                  adAnalytics={adAnalytics}
                  pendingReviewsCount={reviews.filter((r) => !r.is_approved).length}
                  authFetch={authFetch}
                  onReloadSilent={() => loadAllAdminData(true)}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'products' && (
                <ProductsTab
                  services={services}
                  title="Product & Service Catalog"
                  subtitle="Manage all MR7 products, pricing, package options, delivery details, and FAQs."
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'product-images' && (
                <ProductImagesTab
                  services={services}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'uk-collection' && settings && (
                <UkCollectionTab
                  services={services.filter((s) => s.platform === 'uk-accounts')}
                  settings={settings}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'tiktok-coins' && settings && (
                <TikTokCoinsTab
                  packages={coinPackages}
                  settings={settings}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'coin-calculator' && settings && (
                <CoinCalculatorTab
                  packages={coinPackages}
                  settings={settings}
                  authFetch={authFetch}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'whatsapp-services' && settings && (
                <WhatsAppServicesTab
                  services={services.filter((s) => s.platform === 'whatsapp')}
                  settings={settings}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'other-services' && (
                <ProductsTab
                  services={services.filter((s) =>
                    ['tiktok', 'youtube', 'instagram', 'facebook'].includes(s.platform)
                  )}
                  defaultPlatform="tiktok"
                  title="Other Social Media Services"
                  subtitle="Manage TikTok, YouTube, Instagram, and Facebook digital growth products."
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersTab
                  orders={orders}
                  token={token}
                  authFetch={authFetch}
                  onReload={loadAllAdminData}
                  notify={notify}
                />
              )}

              {activeTab === 'stories' && (
                <StoriesTab
                  stories={stories}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'ads-manager' && settings && (
                <AdvertisementManagerTab
                  advertisements={advertisements}
                  settings={settings}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'ads-analytics' && (
                <AdvertisementAnalyticsTab
                  analytics={adAnalytics}
                  token={token}
                  notify={notify}
                />
              )}

              {activeTab === 'payment-methods' && settings && (
                <PaymentMethodsPanel
                  settings={settings}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'customization' && settings && (
                <CustomizationTab
                  settings={settings}
                  collections={collections}
                  authFetch={authFetch}
                  uploadMediaFile={uploadMediaFile}
                  onReload={refreshAll}
                  onOpenPaymentMethods={() => setActiveTab('payment-methods')}
                  notify={notify}
                />
              )}

              {activeTab === 'popups' && (
                <PopupsTab
                  popups={popups}
                  authFetch={authFetch}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'reviews' && (
                <CustomerReviewsTab
                  reviews={reviews}
                  services={services}
                  authFetch={authFetch}
                  onReload={refreshAll}
                  notify={notify}
                />
              )}

              {activeTab === 'admin-settings' && overview && (
                <AdminSettingsTab
                  adminEmail={adminEmail}
                  adminUsername={adminUsername}
                  overview={overview}
                  token={token}
                  authFetch={authFetch}
                  onUpdateAuth={onUpdateAuth}
                  onLogout={onLogout}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

// ---------------- 1. OVERVIEW TAB ----------------

const OverviewTab: React.FC<{
  overview: AdminOverviewStats;
  adAnalytics: AdAnalyticsSummary | null;
  pendingReviewsCount: number;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onReloadSilent: () => Promise<void>;
  onNavigateTab: (t: AdminTab) => void;
}> = ({
  overview,
  adAnalytics,
  pendingReviewsCount,
  authFetch,
  onReloadSilent,
  onNavigateTab,
}) => {
  const kpis = [
    {
      label: 'Total Orders',
      value: overview.totalOrders.toLocaleString(),
      sub: `Today: ${overview.todayOrders.toLocaleString()} orders`,
      tone: 'text-white',
    },
    {
      label: 'Pending Orders',
      value: overview.pendingOrders.toLocaleString(),
      sub: `Approved: ${overview.approvedOrders.toLocaleString()}`,
      tone: 'text-amber-300',
    },
    {
      label: 'Completed Orders',
      value: overview.completedOrders.toLocaleString(),
      sub: `Cancelled: ${overview.cancelledOrders.toLocaleString()}`,
      tone: 'text-emerald-400',
    },
    {
      label: 'Total Revenue',
      value: `Rs. ${overview.totalSales.toLocaleString()}`,
      sub: `Today: Rs. ${overview.todayRevenue.toLocaleString()}`,
      tone: 'text-[#F3E5AB]',
    },
    {
      label: 'Monthly Revenue',
      value: `Rs. ${overview.monthlyRevenue.toLocaleString()}`,
      sub: 'Current calendar month',
      tone: 'text-[#D4AF37]',
    },
    {
      label: 'Total Customers',
      value: overview.totalCustomers.toLocaleString(),
      sub: `${overview.totalProducts.toLocaleString()} catalog products`,
      tone: 'text-[#EC4899]',
    },
    {
      label: 'Active Ads & Clicks',
      value: `${overview.activeAds} Ads · ${overview.adClicks.toLocaleString()} Clicks`,
      sub: adAnalytics
        ? `${adAnalytics.totalImpressions.toLocaleString()} impressions · ${adAnalytics.ctrPercent.toFixed(1)}% CTR`
        : `${overview.adImpressions.toLocaleString()} impressions`,
      tone: 'text-[#06B6D4]',
    },
    {
      label: 'Website Visitors',
      value: overview.websiteVisitors.toLocaleString(),
      sub: `Today: ${overview.todayVisitors.toLocaleString()} unique visitors`,
      tone: 'text-violet-300',
    },
  ];

  const handleMarkNotificationsRead = async () => {
    try {
      await authFetch('/api/admin/notifications/read', { method: 'POST' });
      await onReloadSilent();
    } catch {
      // Handled gracefully
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-white/10 bg-[#101015] p-5"
          >
            <p className="text-xs text-zinc-400">{k.label}</p>
            <p className={`mt-2 font-mono-tabular text-2xl font-bold ${k.tone}`}>
              {k.value}
            </p>
            <p className="mt-1.5 text-[11px] text-zinc-500">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('orders')}
          className="rounded-xl border border-white/10 bg-[#101015] p-4 text-left hover:border-[#D4AF37]/40"
        >
          <p className="text-xs font-semibold text-white">Manage Orders</p>
          <p className="mt-1 text-[11px] text-zinc-400">
            {overview.pendingOrders} pending approval
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('ads-manager')}
          className="rounded-xl border border-white/10 bg-[#101015] p-4 text-left hover:border-[#06B6D4]/40"
        >
          <p className="text-xs font-semibold text-white">Advertisement Manager</p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Configure image, video &amp; timed popup ads
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('reviews')}
          className="rounded-xl border border-white/10 bg-[#101015] p-4 text-left hover:border-[#EC4899]/40"
        >
          <p className="text-xs font-semibold text-white">Customer Reviews</p>
          <p className="mt-1 text-[11px] text-zinc-400">
            {pendingReviewsCount} pending review(s)
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('product-images')}
          className="rounded-xl border border-white/10 bg-[#101015] p-4 text-left hover:border-[#7C3AED]/40"
        >
          <p className="text-xs font-semibold text-white">Product Photo Galleries</p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Update primary &amp; gallery images
          </p>
        </button>
      </div>

      {/* Live Order Notifications & Recent Customers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#101015] p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                Notifications
              </h2>
              {overview.unreadNotifications > 0 && (
                <span className="font-mono-tabular rounded-full bg-[#EC4899] px-2 py-0.5 text-[10px] font-bold text-white">
                  {overview.unreadNotifications} new
                </span>
              )}
            </div>
            {overview.unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkNotificationsRead()}
                className="text-xs font-medium text-[#06B6D4] hover:text-[#F3E5AB]"
              >
                Mark All Read
              </button>
            )}
          </div>

          {overview.notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No notifications yet. New customer orders appear here automatically.
            </p>
          ) : (
            <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {overview.notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    n.is_read
                      ? 'border-white/10 bg-[#0A0A10] text-zinc-400'
                      : 'border-[#D4AF37]/40 bg-[#15121E] text-zinc-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F3E5AB]">{n.title}</span>
                    {n.related_order_code && (
                      <span className="font-mono-tabular text-[10px] text-[#06B6D4]">
                        {n.related_order_code}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">
                    {n.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#101015] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Recent Customers
            </h2>
            <span className="font-mono-tabular text-xs text-zinc-400">
              {overview.totalCustomers} total
            </span>
          </div>

          {overview.recentCustomers.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              Customer profiles are created automatically when checkout orders are submitted.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400">
                    <th className="py-2 pr-3 font-medium">Customer</th>
                    <th className="py-2 pr-3 font-medium">WhatsApp</th>
                    <th className="py-2 pr-3 text-right font-medium">Orders</th>
                    <th className="py-2 pl-3 text-right font-medium">Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {overview.recentCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-3 text-zinc-200">{c.full_name}</td>
                      <td className="py-2.5 pr-3 font-mono-tabular text-zinc-300">
                        {c.whatsapp_phone}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono-tabular text-zinc-300">
                        {c.total_orders}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono-tabular text-[#F3E5AB]">
                        Rs. {c.total_spent.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#101015] p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Recent Orders
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#F3E5AB]"
          >
            Manage All Orders
          </button>
        </div>

        {overview.recentOrders.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            No customer orders recorded yet. Orders placed via Checkout appear here immediately.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="py-2.5 pr-4 font-medium">Reference</th>
                  <th className="py-2.5 pr-4 font-medium">Customer</th>
                  <th className="py-2.5 pr-4 font-medium">Service</th>
                  <th className="py-2.5 pr-4 font-medium">Payment &amp; Proof</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Amount</th>
                  <th className="py-2.5 pl-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {overview.recentOrders.map((o) => {
                  const proof = extractOrderPaymentProof(o);
                  return (
                    <tr
                      key={o.id}
                      onClick={() => onNavigateTab('orders')}
                      className="cursor-pointer hover:bg-white/[0.03]"
                    >
                      <td className="py-3 pr-4 font-mono-tabular text-zinc-200">
                        {o.order_code}
                      </td>
                      <td className="py-3 pr-4 text-zinc-300">{o.customer_name}</td>
                      <td className="py-3 pr-4 text-zinc-300">{o.service_name}</td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-zinc-200">
                          {proof.method}
                          <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={
                              proof.isVerified ? 'text-emerald-400' : 'text-amber-300'
                            }
                          >
                            {proof.isVerified ? 'Verified' : 'Pending'}
                          </span>
                        </p>
                        {(proof.transactionId || proof.screenshotUrl) && (
                          <p className="mt-0.5 font-mono-tabular text-[11px] text-[#06B6D4]">
                            {proof.transactionId ? `TID: ${proof.transactionId}` : ''}
                            {proof.transactionId && proof.screenshotUrl ? ' · ' : ''}
                            {proof.screenshotUrl ? 'Screenshot Attached' : ''}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono-tabular text-[#F3E5AB]">
                        Rs. {o.total_amount.toLocaleString()}
                      </td>
                      <td className="py-3 pl-4 font-mono-tabular uppercase text-zinc-300">
                        {o.status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------- 2 & 8. PRODUCT MANAGEMENT TAB ----------------

const ProductsTab: React.FC<{
  services: ServiceItem[];
  title: string;
  subtitle: string;
  defaultPlatform?: PlatformSlug;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({
  services,
  title,
  subtitle,
  defaultPlatform = 'tiktok',
  authFetch,
  uploadMediaFile,
  onReload,
  notify,
}) => {
  const [editing, setEditing] = useState<Partial<ServiceItem> | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [packageOptions, setPackageOptions] = useState<ProductPackageOption[]>([]);
  const [faqs, setFaqs] = useState<ProductFaqItem[]>([]);

  const openNew = () => {
    setEditing({
      platform: defaultPlatform,
      category: 'Digital Growth',
      name: '',
      description: '',
      disclosure: '',
      delivery_info: 'Fast guided delivery within 15–60 minutes after WhatsApp confirmation.',
      original_price: 2500,
      sale_price: 1500,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      gallery_images: ['/src/assets/images/platform_media_prism_1796315552015.jpg'],
      is_active: true,
      is_featured: false,
    });
    setFeaturesText('Strategy audit\nDirect concierge guidance');
    setPackageOptions([]);
    setFaqs([]);
  };

  const openEdit = (srv: ServiceItem) => {
    setEditing({ ...srv });
    setFeaturesText(srv.features.join('\n'));
    setPackageOptions(srv.package_options || []);
    setFaqs(srv.faqs || []);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const payload = {
      ...editing,
      features: featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      package_options: packageOptions.filter((p) => p.name.trim()),
      faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
      gallery_images:
        editing.gallery_images && editing.gallery_images.length > 0
          ? editing.gallery_images
          : editing.image_url
            ? [editing.image_url]
            : [],
    };
    const isUpdate = Boolean(editing.id);
    const url = isUpdate ? `/api/admin/services/${editing.id}` : '/api/admin/services';
    const res = await authFetch(url, {
      method: isUpdate ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      notify('err', 'Failed to save product.');
      return;
    }
    notify('ok', isUpdate ? 'Product updated.' : 'New product added.');
    setEditing(null);
    await onReload();
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Product deleted.');
      await onReload();
    } else {
      notify('err', 'Could not delete product.');
    }
  };

  const toggleActive = async (srv: ServiceItem) => {
    const res = await authFetch(`/api/admin/services/${srv.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !srv.is_active }),
    });
    if (res.ok) {
      notify('ok', `${srv.name} ${!srv.is_active ? 'enabled' : 'disabled'}.`);
      await onReload();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
          <p className="text-xs text-zinc-400">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="gold-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="mr7-glass space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-white">
              {editing.id ? 'Edit Product' : 'Create New Product'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-300">Platform</label>
              <select
                value={editing.platform || defaultPlatform}
                onChange={(e) =>
                  setEditing({ ...editing, platform: e.target.value as PlatformSlug })
                }
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              >
                <option value="tiktok">TikTok</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="uk-accounts">UK Accounts</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Product Name</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Category</label>
              <input
                type="text"
                required
                value={editing.category || ''}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-300">Original Price (Rs.)</label>
              <input
                type="number"
                min={0}
                value={editing.original_price ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, original_price: Number(e.target.value) })
                }
                className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Sale Price (Rs.)</label>
              <input
                type="number"
                min={0}
                required
                value={editing.sale_price ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, sale_price: Number(e.target.value) })
                }
                className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Primary Image URL / Upload</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={editing.image_url || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, image_url: e.target.value })
                  }
                  className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                />
                <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadMediaFile(f);
                      if (url) {
                        setEditing({
                          ...editing,
                          image_url: url,
                          gallery_images: [
                            url,
                            ...(editing.gallery_images || []).filter((g) => g !== url),
                          ],
                        });
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-300">Description</label>
              <textarea
                rows={2}
                required
                value={editing.description || ''}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">Delivery &amp; Fulfillment Info</label>
              <textarea
                rows={2}
                value={editing.delivery_info || ''}
                onChange={(e) =>
                  setEditing({ ...editing, delivery_info: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-zinc-300">
                Included Features (one per line)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-300">
                Compliance / Eligibility Disclosure
              </label>
              <textarea
                rows={3}
                value={editing.disclosure || ''}
                onChange={(e) =>
                  setEditing({ ...editing, disclosure: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
              />
            </div>
          </div>

          {/* Package Options Editor */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#09090D] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#06B6D4]">
                Package Tier Options ({packageOptions.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  setPackageOptions((prev) => [
                    ...prev,
                    { name: 'Standard Tier', price: editing.sale_price || 1500, originalPrice: editing.original_price || 2500 },
                  ])
                }
                className="rounded border border-[#06B6D4]/40 px-2.5 py-1 text-[11px] text-[#06B6D4]"
              >
                + Add Option
              </button>
            </div>
            {packageOptions.map((opt, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                <input
                  type="text"
                  placeholder="Option Name"
                  value={opt.name}
                  onChange={(e) =>
                    setPackageOptions((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                    )
                  }
                  className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white sm:col-span-2"
                />
                <input
                  type="number"
                  placeholder="Sale Price"
                  value={opt.price}
                  onChange={(e) =>
                    setPackageOptions((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) || 0 } : x))
                    )
                  }
                  className="font-mono-tabular h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-[#F3E5AB]"
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    placeholder="Original Price"
                    value={opt.originalPrice || 0}
                    onChange={(e) =>
                      setPackageOptions((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, originalPrice: Number(e.target.value) || 0 } : x
                        )
                      )
                    }
                    className="font-mono-tabular h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-zinc-300"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPackageOptions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg border border-rose-500/30 px-2 text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Product FAQs Editor */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-[#09090D] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#F3E5AB]">
                Product FAQs ({faqs.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  setFaqs((prev) => [...prev, { question: '', answer: '' }])
                }
                className="rounded border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] text-[#F3E5AB]"
              >
                + Add FAQ
              </button>
            </div>
            {faqs.map((fq, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Question"
                  value={fq.question}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x))
                    )
                  }
                  className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white sm:col-span-5"
                />
                <input
                  type="text"
                  placeholder="Answer"
                  value={fq.answer}
                  onChange={(e) =>
                    setFaqs((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x))
                    )
                  }
                  className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-zinc-200 sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex h-9 items-center justify-center rounded-lg border border-rose-500/30 text-rose-400 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={editing.is_active !== false}
                onChange={(e) =>
                  setEditing({ ...editing, is_active: e.target.checked })
                }
              />
              <span>Product Active on Storefront</span>
            </label>
            <button
              type="submit"
              className="gold-gradient-btn rounded-xl px-6 py-2.5 text-xs font-semibold"
            >
              Save Product
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#101015] p-4"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="capitalize">
                  {srv.platform} · {srv.category}
                </span>
                <button
                  type="button"
                  onClick={() => void toggleActive(srv)}
                  className={`font-medium ${
                    srv.is_active ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  {srv.is_active ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-3">
                <img
                  src={srv.image_url}
                  alt={srv.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-16 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-semibold text-white">
                    {srv.name}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-400">
                    {srv.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
              <span className="font-mono-tabular font-semibold text-[#F3E5AB]">
                Rs. {srv.sale_price.toLocaleString()}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(srv)}
                  className="rounded border border-white/15 px-2.5 py-1 text-zinc-200 hover:border-[#D4AF37]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(srv.id)}
                  aria-label="Delete product"
                  className="rounded border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------- 4. UK ACCOUNT COLLECTION TAB ----------------

const UkCollectionTab: React.FC<{
  services: ServiceItem[];
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ services, settings, authFetch, uploadMediaFile, onReload, notify }) => {
  const [ukBannerImage, setUkBannerImage] = useState(settings.ukBannerImage);
  const [ukShowcaseImage, setUkShowcaseImage] = useState(settings.ukShowcaseImage);
  const [shots, setShots] = useState(settings.ukEarningScreenshots);
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newImage, setNewImage] = useState('');

  const saveUkAssets = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        ukBannerImage,
        ukShowcaseImage,
        ukEarningScreenshots: shots,
      }),
    });
    if (res.ok) {
      notify('ok', 'UK Account banners & showcase images updated.');
      await onReload();
    } else {
      notify('err', 'Could not update UK assets.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#101018] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              UK Account Banners &amp; Showcase Gallery
            </h2>
            <p className="text-xs text-zinc-400">
              Customize UK London visuals and UK monetization proof screenshots.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void saveUkAssets()}
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Save UK Visuals
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-zinc-400">UK London Big Ben Banner</label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={ukBannerImage}
                onChange={(e) => setUkBannerImage(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
              <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB]">
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setUkBannerImage(url);
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400">UK Account Showcase Picture</label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={ukShowcaseImage}
                onChange={(e) => setUkShowcaseImage(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
              <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB]">
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setUkShowcaseImage(url);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#09090D] p-4">
          <p className="text-xs font-semibold text-[#06B6D4]">
            UK Account Earning Screenshots ({shots.length})
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {shots.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#12121A] p-2.5 text-xs"
              >
                <span className="truncate text-zinc-200">
                  {s.isSample ? '[SAMPLE] ' : ''}
                  {s.title}
                </span>
                <button
                  type="button"
                  onClick={() => setShots((prev) => prev.filter((x) => x.id !== s.id))}
                  className="text-rose-400 hover:text-rose-300"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Caption"
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Image URL"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                className="h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
              />
              <label className="flex h-9 cursor-pointer items-center rounded-lg border border-[#D4AF37]/40 px-2.5 text-xs text-[#F3E5AB]">
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setNewImage(url);
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newTitle.trim() || !newImage.trim()) return;
                setShots((prev) => [
                  ...prev,
                  {
                    id: `uk-${Date.now()}`,
                    title: newTitle.trim(),
                    caption: newCaption.trim() || 'UK milestone proof',
                    imageUrl: newImage.trim(),
                    isSample: false,
                  },
                ]);
                setNewTitle('');
                setNewCaption('');
                setNewImage('');
              }}
              className="rounded-lg border border-[#06B6D4]/50 bg-[#0D1E2B] px-3 text-xs font-semibold text-[#06B6D4]"
            >
              Add Screenshot
            </button>
          </div>
        </div>
      </div>

      <ProductsTab
        services={services}
        defaultPlatform="uk-accounts"
        title="UK TikTok Account Products"
        subtitle="Edit UK Account (Rs. 1,500) & UK Premium Account (Rs. 2,000) pricing, benefits, and FAQs."
        authFetch={authFetch}
        uploadMediaFile={uploadMediaFile}
        onReload={onReload}
        notify={notify}
      />
    </div>
  );
};

// ---------------- 5. TIKTOK COINS TAB ----------------

const TikTokCoinsTab: React.FC<{
  packages: CoinPackage[];
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ packages, settings, authFetch, uploadMediaFile, onReload, notify }) => {
  const [coinWalletImage, setCoinWalletImage] = useState(settings.coinWalletImage);
  const [coinShots, setCoinShots] = useState(settings.coinScreenshots);
  const [newCoinTitle, setNewCoinTitle] = useState('');
  const [newCoinCaption, setNewCoinCaption] = useState('');
  const [newCoinImage, setNewCoinImage] = useState('');

  const [newCoins, setNewCoins] = useState(500);
  const [newPrice, setNewPrice] = useState(2300);
  const [newLabel, setNewLabel] = useState('Custom Tier');

  const saveCoinVisuals = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        coinWalletImage,
        coinScreenshots: coinShots,
      }),
    });
    if (res.ok) {
      notify('ok', 'TikTok Coin visuals & wallet illustration saved.');
      await onReload();
    } else {
      notify('err', 'Failed to save coin visuals.');
    }
  };

  const addPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/coin-packages', {
      method: 'POST',
      body: JSON.stringify({
        coins: newCoins,
        price: newPrice,
        label: newLabel,
        is_popular: false,
        is_active: true,
      }),
    });
    if (res.ok) {
      notify('ok', 'Coin tier package added.');
      await onReload();
    }
  };

  const updatePkg = async (pkg: CoinPackage, patch: Partial<CoinPackage>) => {
    const res = await authFetch(`/api/admin/coin-packages/${pkg.id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      notify('ok', 'Coin package updated.');
      await onReload();
    }
  };

  const deletePkg = async (id: number) => {
    const res = await authFetch(`/api/admin/coin-packages/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify('ok', 'Coin package removed.');
      await onReload();
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-white/10 bg-[#101015] p-6">
        <h2 className="font-display text-lg font-semibold text-white">
          TikTok Coin Tier Packages
        </h2>
        <p className="mt-1 text-xs text-zinc-400">
          Updates both Coin Storefront Cards, PDP Tiers, and Custom Coin Calculator tier scaling.
        </p>

        <div className="mt-4 space-y-3">
          {packages.map((pkg) => (
            <CoinPackageRow
              key={pkg.id}
              pkg={pkg}
              onSave={(patch) => void updatePkg(pkg, patch)}
              onDelete={() => void deletePkg(pkg.id)}
            />
          ))}
        </div>

        <form
          onSubmit={addPackage}
          className="mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-4"
        >
          <input
            type="number"
            min={1}
            required
            value={newCoins}
            onChange={(e) => setNewCoins(Number(e.target.value))}
            placeholder="Coins"
            className="font-mono-tabular h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <input
            type="number"
            min={1}
            required
            value={newPrice}
            onChange={(e) => setNewPrice(Number(e.target.value))}
            placeholder="Price (Rs.)"
            className="font-mono-tabular h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Tier Label"
            className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <button
            type="submit"
            className="gold-gradient-btn rounded-lg px-4 text-xs font-semibold"
          >
            Add Coin Tier
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#101015] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <h3 className="font-display text-lg font-semibold text-white">
            Coin Wallet Image &amp; Delivery Screenshots
          </h3>
          <button
            type="button"
            onClick={() => void saveCoinVisuals()}
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Save Coin Visuals
          </button>
        </div>

        <div>
          <label className="block text-xs text-zinc-400">TikTok Coins Wallet Illustration</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={coinWalletImage}
              onChange={(e) => setCoinWalletImage(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB]">
              <Upload className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadMediaFile(f);
                  if (url) setCoinWalletImage(url);
                }}
              />
            </label>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#09090D] p-4">
          <p className="text-xs font-semibold text-[#F3E5AB]">
            Coin Delivery Illustrations ({coinShots.length})
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {coinShots.map((shot) => (
              <div
                key={shot.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#12121A] p-2.5 text-xs"
              >
                <span className="truncate text-zinc-200">
                  {shot.isSample ? '[SAMPLE] ' : ''}
                  {shot.title}
                </span>
                <button
                  type="button"
                  onClick={() => setCoinShots((prev) => prev.filter((s) => s.id !== shot.id))}
                  className="text-rose-400 hover:text-rose-300"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Title"
              value={newCoinTitle}
              onChange={(e) => setNewCoinTitle(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Caption"
              value={newCoinCaption}
              onChange={(e) => setNewCoinCaption(e.target.value)}
              className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Image URL"
                value={newCoinImage}
                onChange={(e) => setNewCoinImage(e.target.value)}
                className="h-9 flex-1 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
              />
              <label className="flex h-9 cursor-pointer items-center rounded-lg border border-[#D4AF37]/40 px-2.5 text-xs text-[#F3E5AB]">
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setNewCoinImage(url);
                  }}
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newCoinTitle.trim() || !newCoinImage.trim()) return;
                setCoinShots((prev) => [
                  ...prev,
                  {
                    id: `coin-${Date.now()}`,
                    title: newCoinTitle.trim(),
                    caption: newCoinCaption.trim() || 'Coin delivery snapshot',
                    imageUrl: newCoinImage.trim(),
                    isSample: false,
                  },
                ]);
                setNewCoinTitle('');
                setNewCoinCaption('');
                setNewCoinImage('');
              }}
              className="rounded-lg border border-[#D4AF37]/50 bg-[#1B160B] px-3 text-xs font-semibold text-[#F3E5AB]"
            >
              Add Screenshot
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------- 6. COIN CALCULATOR TAB ----------------

const CoinCalculatorTab: React.FC<{
  packages: CoinPackage[];
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ packages, settings, authFetch, onReload, notify }) => {
  const [minQty, setMinQty] = useState(settings.coinMinQuantity);
  const [testQty, setTestQty] = useState(250);

  const sorted = [...packages]
    .filter((p) => p.is_active)
    .sort((a, b) => a.coins - b.coins);

  const activePkg = [...sorted].reverse().find((p) => testQty >= p.coins) || sorted[0];
  const samplePrice = activePkg
    ? Math.round((testQty * activePkg.price) / Math.max(1, activePkg.coins))
    : 0;

  const saveMinQty = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ coinMinQuantity: minQty }),
    });
    if (res.ok) {
      notify('ok', 'Custom Coin Calculator settings updated.');
      await onReload();
    } else {
      notify('err', 'Failed to update calculator settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#101015] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Custom Coin Calculator Controls
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Configure minimum coin purchase threshold and preview tier-scaled pricing accuracy.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-zinc-400">
              Minimum Custom Coin Quantity (Default: 30)
            </label>
            <input
              type="number"
              min={1}
              value={minQty}
              onChange={(e) => setMinQty(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono-tabular mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">
              Live Calculator Preview (Test Coin Quantity)
            </label>
            <div className="mt-1.5 flex items-center gap-3">
              <input
                type="number"
                min={minQty}
                value={testQty}
                onChange={(e) => setTestQty(Math.max(1, Number(e.target.value) || minQty))}
                className="font-mono-tabular h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-white"
              />
              <span className="font-mono-tabular text-sm font-bold text-[#F3E5AB]">
                = Rs. {samplePrice.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void saveMinQty()}
          className="gold-gradient-btn rounded-xl px-5 py-2.5 text-xs font-semibold"
        >
          Save Coin Calculator Settings
        </button>
      </div>
    </div>
  );
};

// ---------------- 7. WHATSAPP SERVICES TAB ----------------

const WhatsAppServicesTab: React.FC<{
  services: ServiceItem[];
  settings: SiteSettings;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ services, settings, authFetch, uploadMediaFile, onReload, notify }) => {
  const [pollMin, setPollMin] = useState(settings.pollMinQuantity);
  const [pollRate, setPollRate] = useState(settings.pollUnitRate);
  const [channelMin, setChannelMin] = useState(settings.channelMinQuantity);
  const [channelRate, setChannelRate] = useState(settings.channelUnitRate);
  const [whatsappShowcaseImage, setWhatsappShowcaseImage] = useState(
    settings.whatsappShowcaseImage
  );

  const saveWhatsappSettings = async () => {
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        pollMinQuantity: pollMin,
        pollUnitRate: pollRate,
        channelMinQuantity: channelMin,
        channelUnitRate: channelRate,
        whatsappShowcaseImage,
      }),
    });
    if (res.ok) {
      notify('ok', 'WhatsApp Poll & Channel pricing updated.');
      await onReload();
    } else {
      notify('err', 'Failed to update WhatsApp service rates.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-[#25D366]/30 bg-[#101015] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              WhatsApp Poll &amp; Channel Followers Pricing
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Adjust live calculator unit rates, minimums, and WhatsApp showcase graphics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void saveWhatsappSettings()}
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Save WhatsApp Settings
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs text-zinc-400">Poll Min Votes</label>
            <input
              type="number"
              min={1}
              value={pollMin}
              onChange={(e) => setPollMin(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono-tabular mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Poll Rate (Rs. / Vote)</label>
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={pollRate}
              onChange={(e) => setPollRate(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="font-mono-tabular mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-[#25D366]"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Channel Min Followers</label>
            <input
              type="number"
              min={1}
              value={channelMin}
              onChange={(e) => setChannelMin(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono-tabular mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Channel Rate (Rs. / Follower)</label>
            <input
              type="number"
              min={0.1}
              step={0.1}
              value={channelRate}
              onChange={(e) => setChannelRate(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="font-mono-tabular mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-sm text-[#06B6D4]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400">WhatsApp Showcase Mockup Image</label>
          <div className="mt-1 flex gap-2">
            <input
              type="text"
              value={whatsappShowcaseImage}
              onChange={(e) => setWhatsappShowcaseImage(e.target.value)}
              className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB]">
              <Upload className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadMediaFile(f);
                  if (url) setWhatsappShowcaseImage(url);
                }}
              />
            </label>
          </div>
        </div>
      </div>

      <ProductsTab
        services={services}
        defaultPlatform="whatsapp"
        title="WhatsApp Service Catalog"
        subtitle="Manage WhatsApp Poll Votes and WhatsApp Channel Followers packages."
        authFetch={authFetch}
        uploadMediaFile={uploadMediaFile}
        onReload={onReload}
        notify={notify}
      />
    </div>
  );
};

// ---------------- 9. ORDERS MANAGEMENT TAB ----------------

function extractOrderPaymentProof(order: OrderRecord): {
  method: string;
  statusLabel: string;
  isVerified: boolean;
  transactionId: string;
  screenshotUrl: string;
  accountNumber: string;
  accountTitle: string;
} {
  const meta = order.metadata || {};
  const method = String(meta.paymentMethod || 'Cash on WhatsApp').trim();
  const statusLabel = String(meta.paymentStatus || '').trim();
  const transactionId = String(meta.transactionId || '').trim();
  const rawScreenshot = String(meta.paymentScreenshot || '').trim();
  const screenshotUrl = /^\/uploads\/mr7-[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(
    rawScreenshot
  )
    ? rawScreenshot
    : '';
  const accountNumber = String(meta.paymentAccountNumber || '').trim();
  const accountTitle = String(meta.paymentAccountTitle || '').trim();
  const isVerified =
    statusLabel.toLowerCase().includes('verified') ||
    statusLabel.toLowerCase().includes('done') ||
    Boolean(transactionId) ||
    Boolean(screenshotUrl);

  return {
    method,
    statusLabel:
      statusLabel ||
      (isVerified ? 'Payment Done (Verified)' : 'Cash on WhatsApp (Pending Payment)'),
    isVerified,
    transactionId,
    screenshotUrl,
    accountNumber,
    accountTitle,
  };
}

const OrdersTab: React.FC<{
  orders: OrderRecord[];
  token: string;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ orders, token, authFetch, onReload, notify }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(
    () => orders[0] || null
  );
  const [trackingNoteDraft, setTrackingNoteDraft] = useState('');
  const [copiedTid, setCopiedTid] = useState(false);
  const [lightboxScreenshot, setLightboxScreenshot] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedOrder && orders.length > 0) {
      setSelectedOrder(orders[0]);
      return;
    }
    if (selectedOrder) {
      const latest = orders.find((o) => o.id === selectedOrder.id);
      if (latest && latest !== selectedOrder) {
        setSelectedOrder(latest);
      }
    }
  }, [orders, selectedOrder]);

  useEffect(() => {
    setTrackingNoteDraft(selectedOrder?.tracking_note || '');
    setCopiedTid(false);
  }, [selectedOrder?.id, selectedOrder?.tracking_note]);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const proof = extractOrderPaymentProof(o);
    return (
      o.order_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q) ||
      o.service_name.toLowerCase().includes(q) ||
      proof.transactionId.toLowerCase().includes(q) ||
      proof.method.toLowerCase().includes(q)
    );
  });

  const updateStatus = async (
    id: number,
    status: OrderStatus,
    customNote?: string
  ) => {
    try {
      const res = await authFetch(`/api/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(customNote !== undefined ? { trackingNote: customNote } : {}),
        }),
      });
      if (!res.ok) {
        notify('err', 'Failed to update order status.');
        return;
      }
      const data = await res.json();
      notify('ok', `Order updated to ${status}. Customer tracking synced.`);
      await onReload();
      if (selectedOrder?.id === id && data?.order) {
        setSelectedOrder(data.order);
      }
    } catch {
      notify('err', 'Error updating order.');
    }
  };

  const handleExportOrdersCsv = async () => {
    try {
      const res = await fetch('/api/admin/orders/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('err', 'Could not export CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'mr7-orders-report.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify('ok', 'Orders CSV downloaded.');
    } catch {
      notify('err', 'CSV export failed.');
    }
  };

  const selectedProof = selectedOrder ? extractOrderPaymentProof(selectedOrder) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order code, customer name, phone, or TID..."
            className="h-10 w-full rounded-xl border border-white/15 bg-[#101015] pl-9 pr-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#101015] p-1">
            {(['all', 'pending', 'approved', 'completed', 'cancelled'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-[#D4AF37] font-semibold text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleExportOrdersCsv()}
            className="gold-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#101015] p-4 xl:col-span-8">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-500">
              No matching orders found.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="py-2.5 pr-3 font-medium">Order</th>
                  <th className="py-2.5 pr-3 font-medium">Customer</th>
                  <th className="py-2.5 pr-3 font-medium">Service</th>
                  <th className="py-2.5 pr-3 font-medium">Payment &amp; Proof</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Total</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((o) => {
                  const proof = extractOrderPaymentProof(o);
                  return (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrder(o)}
                      className={`cursor-pointer hover:bg-white/[0.03] ${
                        selectedOrder?.id === o.id ? 'bg-[#D4AF37]/8' : ''
                      }`}
                    >
                      <td className="py-3 pr-3 font-mono-tabular text-zinc-200 whitespace-nowrap">
                        {o.order_code}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="text-zinc-200">{o.customer_name}</p>
                        <p className="font-mono-tabular text-[11px] text-zinc-500">
                          {o.customer_phone}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-zinc-300">
                        <p>{o.service_name}</p>
                        <p className="text-[11px] text-zinc-500">
                          Qty: {o.quantity.toLocaleString()}
                        </p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-zinc-200 whitespace-nowrap">
                          {proof.method}
                          <span className="mx-1 text-zinc-600" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={
                              proof.isVerified ? 'text-emerald-400' : 'text-amber-300'
                            }
                          >
                            {proof.isVerified ? 'Paid' : 'Pending'}
                          </span>
                        </p>
                        {proof.transactionId && (
                          <p className="font-mono-tabular text-[11px] text-[#06B6D4]">
                            TID: {proof.transactionId}
                          </p>
                        )}
                        {proof.screenshotUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(o);
                              setLightboxScreenshot(proof.screenshotUrl);
                            }}
                            className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 underline-offset-2 hover:underline"
                          >
                            <ImageIcon className="h-3 w-3" />
                            <span>View Screenshot</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono-tabular text-[#F3E5AB] whitespace-nowrap">
                        Rs. {o.total_amount.toLocaleString()}
                      </td>
                      <td className="py-3 pr-3 font-mono-tabular uppercase text-zinc-300">
                        {o.status}
                      </td>
                      <td
                        className="space-x-1 whitespace-nowrap py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => void updateStatus(o.id, 'approved')}
                          className="rounded border border-sky-500/40 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/10"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateStatus(o.id, 'completed')}
                          className="rounded border border-emerald-500/40 px-2 py-1 text-[11px] text-emerald-300 hover:bg-emerald-500/10"
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateStatus(o.id, 'cancelled')}
                          className="rounded border border-rose-500/40 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/10"
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#101015] p-5 xl:col-span-4">
          <h3 className="font-display text-base font-semibold text-white">
            Order &amp; Payment Verification
          </h3>
          {!selectedOrder || !selectedProof ? (
            <p className="mt-4 text-xs text-zinc-500">
              Select any order row to inspect full customer details, Transaction ID (TID), uploaded payment screenshot, and status controls.
            </p>
          ) : (
            <div className="mt-4 space-y-4 text-xs">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <p className="text-zinc-500">Reference</p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#F3E5AB]">
                    {selectedOrder.order_code}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-zinc-500">Amount</p>
                  <p className="font-mono-tabular text-sm font-semibold text-white">
                    Rs. {selectedOrder.total_amount.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-zinc-500">Customer</p>
                  <p className="font-medium text-zinc-200">{selectedOrder.customer_name}</p>
                  <p className="font-mono-tabular text-zinc-400">
                    {selectedOrder.customer_phone}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">Service ({selectedOrder.quantity.toLocaleString()})</p>
                  <p className="font-medium text-zinc-200">{selectedOrder.service_name}</p>
                  <p className="text-zinc-400">{selectedOrder.package_name}</p>
                </div>
              </div>

              {/* Dedicated Customer Payment Verification Block */}
              <div className="space-y-2.5 border-y border-white/10 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-white">Payment Verification</p>
                  <span
                    className={`font-medium ${
                      selectedProof.isVerified ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {selectedProof.statusLabel}
                  </span>
                </div>

                <div className="space-y-1.5 text-zinc-300">
                  <p>
                    <span className="text-zinc-500">Method: </span>
                    <span className="font-semibold text-white">{selectedProof.method}</span>
                  </p>
                  {selectedProof.accountNumber && (
                    <p>
                      <span className="text-zinc-500">Paid To: </span>
                      <span className="font-mono-tabular text-[#F3E5AB]">
                        {selectedProof.accountNumber}
                      </span>
                      {selectedProof.accountTitle && (
                        <span className="text-zinc-400"> · {selectedProof.accountTitle}</span>
                      )}
                    </p>
                  )}
                </div>

                {/* Transaction ID Readout */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#09090D] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-zinc-500">Transaction ID (TID)</p>
                    <p className="mt-0.5 truncate font-mono-tabular text-sm font-bold text-[#06B6D4]">
                      {selectedProof.transactionId || 'Not entered'}
                    </p>
                  </div>
                  {selectedProof.transactionId && (
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(selectedProof.transactionId);
                        setCopiedTid(true);
                        window.setTimeout(() => setCopiedTid(false), 2000);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded border border-white/15 px-2.5 py-1 text-[11px] text-zinc-200 hover:border-[#06B6D4]"
                    >
                      {copiedTid ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy TID</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Payment Screenshot Preview & Lightbox */}
                {selectedProof.screenshotUrl ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-zinc-400">Payment Screenshot Receipt</p>
                    <button
                      type="button"
                      onClick={() => setLightboxScreenshot(selectedProof.screenshotUrl)}
                      className="block w-full overflow-hidden rounded-xl border border-emerald-500/35 bg-black p-1.5 text-left transition-colors hover:border-emerald-400"
                    >
                      <img
                        src={selectedProof.screenshotUrl}
                        alt="Customer payment screenshot"
                        referrerPolicy="no-referrer"
                        className="max-h-52 w-full rounded-lg object-contain bg-black"
                      />
                    </button>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setLightboxScreenshot(selectedProof.screenshotUrl)}
                        className="font-semibold text-emerald-400 hover:underline"
                      >
                        Enlarge Screenshot
                      </button>
                      <a
                        href={selectedProof.screenshotUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-400 hover:text-white"
                      >
                        Open in New Tab
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-500">
                    {selectedProof.transactionId
                      ? 'Verified via Transaction ID (no screenshot uploaded).'
                      : 'No screenshot uploaded yet — customer can send screenshot on WhatsApp.'}
                  </p>
                )}
              </div>

              {selectedOrder.instructions && (
                <div>
                  <p className="text-zinc-500">Customer Instructions</p>
                  <p className="mt-1 rounded-lg bg-[#09090D] p-2.5 text-zinc-300">
                    {selectedOrder.instructions}
                  </p>
                </div>
              )}

              {Object.keys(selectedOrder.metadata || {}).length > 0 && (
                <div>
                  <p className="text-zinc-500">Full Metadata Log</p>
                  <div className="mt-1 space-y-1 rounded-lg bg-[#09090D] p-2.5 text-zinc-400">
                    {Object.entries(selectedOrder.metadata).map(([k, v]) => (
                      <p key={k} className="break-all">
                        <span className="text-zinc-500">{k}: </span>
                        {String(v)}
                      </p>
                    ))}
                  </div>
                </div>
              )}
              <div className="pt-2 space-y-2.5">
                <div>
                  <label className="block text-zinc-400">Update Status</label>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      void updateStatus(
                        selectedOrder.id,
                        e.target.value as OrderStatus,
                        trackingNoteDraft
                      )
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400">
                    Live Tracking Message (Visible in Customer Profile)
                  </label>
                  <textarea
                    rows={2}
                    value={trackingNoteDraft}
                    onChange={(e) => setTrackingNoteDraft(e.target.value)}
                    placeholder="e.g. Verified & queued for delivery..."
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090D] p-2.5 text-xs text-white focus:border-[#06B6D4] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateStatus(
                        selectedOrder.id,
                        selectedOrder.status,
                        trackingNoteDraft
                      )
                    }
                    className="mt-2 w-full rounded-lg border border-[#06B6D4]/50 bg-[#0B1A26] py-2 text-xs font-semibold text-[#06B6D4] hover:border-[#06B6D4] hover:text-white"
                  >
                    Save Live Tracking Update
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {lightboxScreenshot && (
          <motion.div
            key="mr7-admin-screenshot-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setLightboxScreenshot(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Customer Payment Screenshot Proof"
          >
            <motion.div
              key="mr7-admin-screenshot-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 330, damping: 25 }}
              className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0D0D15] p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="font-display text-sm font-semibold text-white">
                  Customer Payment Screenshot Proof
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxScreenshot(null)}
                  aria-label="Close screenshot preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <img
                src={lightboxScreenshot}
                alt="Customer payment proof full view"
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-full rounded-xl object-contain bg-black"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ---------------- 10. SUCCESS STORIES TAB ----------------

const StoriesTab: React.FC<{
  stories: SuccessStory[];
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ stories, authFetch, uploadMediaFile, onReload, notify }) => {
  const [editing, setEditing] = useState<Partial<SuccessStory> | null>(null);
  const [catFilter, setCatFilter] = useState<string>('all');

  const openNew = () => {
    setEditing({
      client_name: '',
      role_or_handle: 'Verified Client',
      platform: 'tiktok',
      service_used: 'UK TikTok Account & Monetization Guidance',
      headline: '',
      quote: '',
      metric_label: 'Customer-Approved Screenshot',
      image_url: '',
      video_url: '',
      story_type: 'tiktok_earning',
      is_demo: false,
      is_published: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const isUpdate = Boolean(editing.id);
    const res = await authFetch(
      isUpdate ? `/api/admin/stories/${editing.id}` : '/api/admin/stories',
      {
        method: isUpdate ? 'PUT' : 'POST',
        body: JSON.stringify(editing),
      }
    );
    if (!res.ok) {
      notify('err', 'Failed to save success story.');
      return;
    }
    notify('ok', isUpdate ? 'Story updated.' : 'Customer screenshot story added.');
    setEditing(null);
    await onReload();
  };

  const togglePublish = async (st: SuccessStory) => {
    const res = await authFetch(`/api/admin/stories/${st.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_published: !st.is_published }),
    });
    if (res.ok) {
      notify('ok', st.is_published ? 'Story hidden from gallery.' : 'Story published.');
      await onReload();
    }
  };

  const handleDelete = async (id: number) => {
    const res = await authFetch(`/api/admin/stories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Story deleted.');
      await onReload();
    }
  };

  const filteredStories = stories.filter((s) =>
    catFilter === 'all' ? true : s.story_type === catFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Success Stories &amp; Proof Screenshots ({stories.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Upload TikTok Earning Dashboards, Withdrawal Proofs, Growth Analytics, and WhatsApp Customer Reviews.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="gold-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>Upload Genuine Screenshot Story</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#101015] p-1.5">
        {(
          [
            { id: 'all', label: 'All Categories' },
            { id: 'tiktok_earning', label: 'TikTok Earnings' },
            { id: 'withdrawal_proof', label: 'Withdrawals' },
            { id: 'growth_analytics', label: 'Account Growth' },
            { id: 'whatsapp_review', label: 'WhatsApp Reviews' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCatFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              catFilter === tab.id
                ? 'bg-[#25D366] font-semibold text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {editing && (
        <form onSubmit={handleSave} className="mr7-glass space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-white">
              {editing.id ? 'Edit Success Story Screenshot' : 'Add Approved Screenshot Story'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Customer Name / Reference"
              value={editing.client_name || ''}
              onChange={(e) =>
                setEditing({ ...editing, client_name: e.target.value })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Service Used"
              value={editing.service_used || ''}
              onChange={(e) =>
                setEditing({ ...editing, service_used: e.target.value })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <select
              value={editing.platform || 'tiktok'}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  platform: e.target.value as SuccessStory['platform'],
                })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            >
              <option value="tiktok">TikTok</option>
              <option value="instagram">Instagram</option>
              <option value="youtube">YouTube</option>
              <option value="facebook">Facebook</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              type="text"
              placeholder="Headline"
              value={editing.headline || ''}
              onChange={(e) => setEditing({ ...editing, headline: e.target.value })}
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Metric Label (e.g. Verified Client)"
              value={editing.metric_label || ''}
              onChange={(e) => setEditing({ ...editing, metric_label: e.target.value })}
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
            <select
              value={editing.story_type || 'tiktok_earning'}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  story_type: e.target.value as StoryCategoryType,
                })
              }
              className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            >
              <option value="tiktok_earning">TikTok Earning Screenshot</option>
              <option value="withdrawal_proof">Withdrawal Proof Screenshot</option>
              <option value="growth_analytics">Account Growth Screenshot</option>
              <option value="whatsapp_review">WhatsApp Customer Review</option>
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Screenshot Image URL or Upload"
                value={editing.image_url || ''}
                onChange={(e) =>
                  setEditing({ ...editing, image_url: e.target.value })
                }
                className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
              <label
                title="Upload Screenshot Image"
                className="flex h-10 cursor-pointer items-center rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB] hover:bg-[#D4AF37]/10"
              >
                <Upload className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadMediaFile(f);
                    if (url) setEditing({ ...editing, image_url: url });
                  }}
                />
              </label>
            </div>
          </div>

          <textarea
            rows={3}
            required
            placeholder="Customer-approved WhatsApp review message..."
            value={editing.quote || ''}
            onChange={(e) => setEditing({ ...editing, quote: e.target.value })}
            className="w-full rounded-lg border border-white/15 bg-[#09090D] p-3 text-xs text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_demo)}
                  onChange={(e) =>
                    setEditing({ ...editing, is_demo: e.target.checked })
                  }
                />
                <span>Mark as SAMPLE / DEMO placeholder</span>
              </label>
              <label className="flex items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={editing.is_published !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, is_published: e.target.checked })
                  }
                />
                <span>Published</span>
              </label>
            </div>
            <button
              type="submit"
              className="gold-gradient-btn rounded-xl px-6 py-2.5 text-xs font-semibold"
            >
              Save Story
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredStories.map((st) => (
          <div
            key={st.id}
            className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#101015] p-4 text-xs"
          >
            <div className="min-w-0">
              <p className="text-zinc-400">
                <span className={st.is_demo ? 'text-[#D4AF37]' : 'text-emerald-400'}>
                  {st.is_demo ? 'SAMPLE' : 'Verified'}
                </span>{' '}
                · <span className="capitalize">{st.platform}</span> · {st.story_type}
              </p>
              <p className="mt-1 truncate font-semibold text-white">{st.headline}</p>
              <p className="mt-1 line-clamp-2 text-zinc-400">{st.quote}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void togglePublish(st)}
                className={`rounded border px-2 py-1 text-[11px] ${
                  st.is_published
                    ? 'border-emerald-500/40 text-emerald-300'
                    : 'border-white/15 text-zinc-400'
                }`}
              >
                {st.is_published ? 'Live' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(st)}
                className="rounded border border-white/15 px-2.5 py-1 text-zinc-200 hover:border-[#D4AF37]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(st.id)}
                aria-label="Delete story"
                className="rounded border border-rose-500/30 p-1.5 text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------- 13. WEBSITE CUSTOMIZATION TAB ----------------

const CustomizationTab: React.FC<{
  settings: SiteSettings;
  collections: HomepageCollectionItem[];
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  uploadMediaFile: (file: File) => Promise<string | null>;
  onReload: () => Promise<void>;
  onOpenPaymentMethods: () => void;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({
  settings,
  collections,
  authFetch,
  uploadMediaFile,
  onReload,
  onOpenPaymentMethods,
  notify,
}) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColSubtitle, setNewColSubtitle] = useState('');
  const [newColPlatform, setNewColPlatform] = useState<PlatformSlug>('tiktok');
  const [newColRoute, setNewColRoute] = useState<PageRoute>('tiktok-services');
  const [newColColor, setNewColColor] = useState('#06B6D4');
  const [newColIcon, setNewColIcon] = useState('');
  const [newSecTitle, setNewSecTitle] = useState('');
  const [newSecDesc, setNewSecDesc] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify('ok', 'Website customization, palette, and layout saved.');
      await onReload();
    } else {
      notify('err', 'Failed to save customization settings.');
    }
  };

  const addCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    const res = await authFetch('/api/admin/collections', {
      method: 'POST',
      body: JSON.stringify({
        title: newColTitle.trim(),
        subtitle: newColSubtitle.trim() || 'Featured Collection',
        platform: newColPlatform,
        target_route: newColRoute,
        icon_url: newColIcon.trim(),
        ring_color: newColColor,
        is_active: true,
      }),
    });
    if (res.ok) {
      setNewColTitle('');
      setNewColSubtitle('');
      setNewColIcon('');
      notify('ok', 'Circular collection added to homepage.');
      await onReload();
    } else {
      notify('err', 'Failed to add circular collection.');
    }
  };

  const updateCollectionField = async (
    col: HomepageCollectionItem,
    patch: Partial<HomepageCollectionItem>
  ) => {
    const res = await authFetch(`/api/admin/collections/${col.id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      notify('ok', `${col.title} updated.`);
      await onReload();
    }
  };

  const moveCollection = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= collections.length) return;
    const reordered = [...collections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const res = await authFetch('/api/admin/collections/reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
    });
    if (res.ok) {
      notify('ok', 'Homepage collection order updated.');
      await onReload();
    }
  };

  const deleteCollection = async (id: number) => {
    const res = await authFetch(`/api/admin/collections/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      notify('ok', 'Circular collection removed.');
      await onReload();
    }
  };

  const addCustomSection = () => {
    if (!newSecTitle.trim() || !newSecDesc.trim()) return;
    setForm((prev) => ({
      ...prev,
      customSections: [
        ...prev.customSections,
        {
          id: `sec-${Date.now()}`,
          title: newSecTitle.trim(),
          subtitle: 'Featured Spotlight',
          description: newSecDesc.trim(),
          ctaLabel: 'Explore Services',
          ctaTarget: 'tiktok-coins',
          accentTone: 'purple',
          isActive: true,
        },
      ],
    }));
    setNewSecTitle('');
    setNewSecDesc('');
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={saveSettings}
        className="space-y-6 rounded-xl border border-white/10 bg-[#101015] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="font-display text-lg font-semibold text-white">
              Brand Identity, Theme Palette, Sections &amp; Contact
            </h2>
          </div>
          <button
            type="submit"
            className="gold-gradient-btn rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Save Customization
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-400">Website Name</label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Heading</label>
            <input
              type="text"
              value={form.heroHeading}
              onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Hero Subheading</label>
            <input
              type="text"
              value={form.heroSubheading}
              onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(
            [
              { key: 'primaryColor', label: 'Luxury Gold' },
              { key: 'purpleColor', label: 'Royal Purple' },
              { key: 'blueColor', label: 'Electric Blue' },
              { key: 'pinkColor', label: 'Neon Pink' },
              { key: 'cyanColor', label: 'Cyan Glow' },
            ] as const
          ).map((c) => (
            <div key={c.key}>
              <label className="block text-[11px] text-zinc-400">{c.label}</label>
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-white/15 bg-[#09090D] px-2 py-1.5">
                <input
                  type="color"
                  value={form[c.key]}
                  onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                  className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono-tabular text-[11px] text-zinc-200">
                  {form[c.key]}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            [
              { key: 'logoUrl', label: 'MR7 Circular Display Picture (DP)' },
              { key: 'heroBannerImage', label: 'Homepage Hero Backdrop' },
            ] as const
          ).map((field) => (
            <div key={field.key}>
              <label className="block text-xs text-zinc-400">{field.label}</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={form[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                />
                <label className="flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 text-xs text-[#F3E5AB] hover:bg-[#D4AF37]/10">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadMediaFile(f);
                      if (url) setForm({ ...form, [field.key]: url });
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-[#09090D] p-4">
          <p className="text-xs font-semibold text-white">
            Animation Engine &amp; Homepage Sections Control
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.animationsEnabled}
                onChange={(e) =>
                  setForm({ ...form, animationsEnabled: e.target.checked })
                }
              />
              <span>Enable Motion &amp; Floating Animations</span>
            </label>
            {(
              [
                { key: 'circularStories', label: 'Circular Collection Popups' },
                { key: 'ukPreview', label: 'UK Accounts Collection' },
                { key: 'coinsPreview', label: 'TikTok Coins + Calculator' },
                { key: 'whatsappMockups', label: 'WhatsApp Poll & Channel Followers' },
                { key: 'collectionsGrid', label: 'Platform Collections (TikTok/YT/IG/FB)' },
              ] as const
            ).map((sec) => (
              <label key={sec.key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.enabledSections[sec.key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      enabledSections: {
                        ...form.enabledSections,
                        [sec.key]: e.target.checked,
                      },
                    })
                  }
                />
                <span>{sec.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <p className="text-[11px] font-semibold text-[#EC4899]">
              Custom Promotional Website Sections ({form.customSections.length})
            </p>
            {form.customSections.map((cs) => (
              <div
                key={cs.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#12121A] px-3 py-2 text-xs"
              >
                <span className="text-zinc-200">{cs.title}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      customSections: form.customSections.filter((x) => x.id !== cs.id),
                    })
                  }
                  className="text-rose-400"
                >
                  Remove Section
                </button>
              </div>
            ))}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="New Section Heading"
                value={newSecTitle}
                onChange={(e) => setNewSecTitle(e.target.value)}
                className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Section Description"
                value={newSecDesc}
                onChange={(e) => setNewSecDesc(e.target.value)}
                className="h-9 rounded-lg border border-white/15 bg-[#12121A] px-2.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={addCustomSection}
                className="rounded-lg border border-[#EC4899]/50 bg-[#230E1D] px-3 text-xs font-semibold text-[#EC4899]"
              >
                Add Custom Section
              </button>
            </div>
          </div>
        </div>

        {/* Checkout Payment Methods Customization */}
        <div className="space-y-4 rounded-xl border border-[#25D366]/30 bg-[#09090F] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="text-sm font-semibold text-white">
                Checkout Payment Methods &amp; Logos (Cash on WhatsApp, EasyPaisa, JazzCash + Custom)
              </p>
              <p className="text-[11px] text-zinc-400">
                Customize account numbers, names, or open the Payment Methods tab to add new payment methods &amp; upload custom logos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenPaymentMethods}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#06B6D4]/50 bg-[#091824] px-3 py-1.5 text-[11px] font-semibold text-[#06B6D4] hover:bg-[#06B6D4]/15"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>Add Methods &amp; Logos</span>
              </button>
              <button
                type="submit"
                className="gold-gradient-btn rounded-lg px-4 py-1.5 text-[11px] font-semibold"
              >
                Save Payment Settings
              </button>
            </div>
          </div>

          {/* Cash on WhatsApp */}
          <div className="rounded-xl border border-white/10 bg-[#101018] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#25D366]">
                1. Cash on WhatsApp
              </span>
              <label className="flex items-center gap-2 text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={form.paymentConfig.cashOnWhatsapp.enabled}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paymentConfig: {
                        ...form.paymentConfig,
                        cashOnWhatsapp: {
                          ...form.paymentConfig.cashOnWhatsapp,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                />
                <span>Enabled at Checkout</span>
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] text-zinc-400">Method Label</label>
                <input
                  type="text"
                  value={form.paymentConfig.cashOnWhatsapp.label}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paymentConfig: {
                        ...form.paymentConfig,
                        cashOnWhatsapp: {
                          ...form.paymentConfig.cashOnWhatsapp,
                          label: e.target.value,
                        },
                      },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-zinc-400">
                  Checkout Instructions
                </label>
                <input
                  type="text"
                  value={form.paymentConfig.cashOnWhatsapp.instructions}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paymentConfig: {
                        ...form.paymentConfig,
                        cashOnWhatsapp: {
                          ...form.paymentConfig.cashOnWhatsapp,
                          instructions: e.target.value,
                        },
                      },
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* EasyPaisa & JazzCash */}
          {(
            [
              { key: 'easypaisa', title: '2. EasyPaisa Account', accent: 'text-[#25D366]' },
              { key: 'jazzcash', title: '3. JazzCash Account', accent: 'text-[#EC4899]' },
            ] as const
          ).map((wallet) => {
            const cfg = form.paymentConfig[wallet.key];
            return (
              <div
                key={wallet.key}
                className="rounded-xl border border-white/10 bg-[#101018] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${wallet.accent}`}>
                    {wallet.title}
                  </span>
                  <label className="flex items-center gap-2 text-xs text-zinc-200">
                    <input
                      type="checkbox"
                      checked={cfg.enabled}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paymentConfig: {
                            ...form.paymentConfig,
                            [wallet.key]: { ...cfg, enabled: e.target.checked },
                          },
                        })
                      }
                    />
                    <span>Enabled at Checkout</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] text-zinc-400">Display Name</label>
                    <input
                      type="text"
                      value={cfg.label}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paymentConfig: {
                            ...form.paymentConfig,
                            [wallet.key]: { ...cfg, label: e.target.value },
                          },
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400">Account Number</label>
                    <input
                      type="text"
                      value={cfg.accountNumber}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paymentConfig: {
                            ...form.paymentConfig,
                            [wallet.key]: { ...cfg, accountNumber: e.target.value },
                          },
                        })
                      }
                      className="font-mono-tabular mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-[#F3E5AB]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400">Account Holder Name</label>
                    <input
                      type="text"
                      value={cfg.accountTitle}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paymentConfig: {
                            ...form.paymentConfig,
                            [wallet.key]: { ...cfg, accountTitle: e.target.value },
                          },
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400">
                    Checkout Instructions
                  </label>
                  <input
                    type="text"
                    value={cfg.instructions}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentConfig: {
                          ...form.paymentConfig,
                          [wallet.key]: { ...cfg, instructions: e.target.value },
                        },
                      })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-zinc-400">WhatsApp Number</label>
            <input
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Display Phone</label>
            <input
              type="text"
              value={form.whatsappDisplay}
              onChange={(e) => setForm({ ...form, whatsappDisplay: e.target.value })}
              className="font-mono-tabular mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400">Support Email</label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
        </div>
      </form>

      {/* Circular Homepage Collections Manager */}
      <div className="space-y-4 rounded-xl border border-white/10 bg-[#101015] p-6">
        <div>
          <h3 className="font-display text-lg font-semibold text-white">
            Homepage Circular Collection Popups ({collections.length})
          </h3>
          <p className="text-xs text-zinc-400">
            Reorder, upload custom circular logos, or toggle visibility immediately beneath the header.
          </p>
        </div>

        <div className="space-y-2.5">
          {collections.map((col, idx) => (
            <div
              key={col.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090D] p-3 text-xs"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-[#12121D] text-[11px] font-bold text-white"
                  style={{ borderColor: col.ring_color }}
                >
                  {col.icon_url ? (
                    <img
                      src={col.icon_url}
                      alt={col.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">
                    {col.title}{' '}
                    <span className="font-normal text-zinc-400">({col.subtitle})</span>
                  </p>
                  <p className="truncate text-[11px] text-[#06B6D4]">
                    Route: /{col.target_route} · Platform: {col.platform}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <label
                  title="Upload Custom Circle Logo"
                  className="flex h-8 cursor-pointer items-center gap-1 rounded border border-[#D4AF37]/40 px-2 text-[11px] text-[#F3E5AB] hover:bg-[#D4AF37]/10"
                >
                  <Upload className="h-3 w-3" />
                  <span>Logo</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadMediaFile(f);
                      if (url) await updateCollectionField(col, { icon_url: url });
                    }}
                  />
                </label>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveCollection(idx, -1)}
                  aria-label="Move collection up"
                  className="flex h-8 w-8 items-center justify-center rounded border border-white/15 text-zinc-300 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === collections.length - 1}
                  onClick={() => void moveCollection(idx, 1)}
                  aria-label="Move collection down"
                  className="flex h-8 w-8 items-center justify-center rounded border border-white/15 text-zinc-300 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updateCollectionField(col, { is_active: !col.is_active })
                  }
                  className={`rounded border px-2.5 py-1.5 text-[11px] font-medium ${
                    col.is_active
                      ? 'border-emerald-500/40 text-emerald-300'
                      : 'border-white/15 text-zinc-400'
                  }`}
                >
                  {col.is_active ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteCollection(col.id)}
                  aria-label="Delete collection"
                  className="rounded border border-rose-500/30 p-1.5 text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={addCollection}
          className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-6"
        >
          <input
            type="text"
            required
            placeholder="Circle Title"
            value={newColTitle}
            onChange={(e) => setNewColTitle(e.target.value)}
            className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <input
            type="text"
            placeholder="Short Subtitle"
            value={newColSubtitle}
            onChange={(e) => setNewColSubtitle(e.target.value)}
            className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
          />
          <select
            value={newColPlatform}
            onChange={(e) => setNewColPlatform(e.target.value as PlatformSlug)}
            className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-2 text-xs text-white"
          >
            <option value="uk-accounts">UK Accounts</option>
            <option value="tiktok">TikTok</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
          <select
            value={newColRoute}
            onChange={(e) => setNewColRoute(e.target.value as PageRoute)}
            className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-2 text-xs text-white"
          >
            <option value="uk-accounts">UK Accounts Page</option>
            <option value="tiktok-coins">TikTok Coins Page</option>
            <option value="whatsapp-services">WhatsApp Services Page</option>
            <option value="tiktok-services">TikTok Services Page</option>
            <option value="youtube-services">YouTube Services Page</option>
            <option value="instagram-services">Instagram Services Page</option>
            <option value="facebook-services">Facebook Services Page</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newColColor}
              onChange={(e) => setNewColColor(e.target.value)}
              className="h-10 w-10 cursor-pointer rounded border border-white/15 bg-[#09090D]"
              title="Glow ring color"
            />
            <label className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#D4AF37]/40 px-2 text-xs text-[#F3E5AB]">
              <Upload className="h-3.5 w-3.5" />
              <span>{newColIcon ? 'Uploaded' : 'Icon'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadMediaFile(f);
                  if (url) setNewColIcon(url);
                }}
              />
            </label>
          </div>
          <button
            type="submit"
            className="gold-gradient-btn h-10 rounded-lg px-4 text-xs font-semibold"
          >
            Add Circle
          </button>
        </form>
      </div>
    </div>
  );
};

// ---------------- 14. POPUP MANAGEMENT TAB ----------------

const PopupsTab: React.FC<{
  popups: PromoPopup[];
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onReload: () => Promise<void>;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ popups, authFetch, onReload, notify }) => {
  const [newPopupTitle, setNewPopupTitle] = useState('');
  const [newPopupMsg, setNewPopupMsg] = useState('');
  const [newPopupType, setNewPopupType] = useState<PromoPopup['popup_type']>('offer');
  const [newPopupDelay, setNewPopupDelay] = useState(14);
  const [newPopupTarget, setNewPopupTarget] = useState('tiktok-coins');

  const togglePopup = async (pop: PromoPopup) => {
    const res = await authFetch(`/api/admin/popups/${pop.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !pop.is_active }),
    });
    if (res.ok) {
      notify('ok', 'Popup visibility updated.');
      await onReload();
    }
  };

  const updatePopupDelay = async (pop: PromoPopup, delaySeconds: number) => {
    const res = await authFetch(`/api/admin/popups/${pop.id}`, {
      method: 'PUT',
      body: JSON.stringify({ delay_seconds: delaySeconds }),
    });
    if (res.ok) {
      notify('ok', 'Popup timing updated.');
      await onReload();
    }
  };

  const addPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/popups', {
      method: 'POST',
      body: JSON.stringify({
        title: newPopupTitle,
        subtitle: 'MR7 Showcase Notice',
        message: newPopupMsg,
        cta_label: 'Explore Now',
        cta_target: newPopupTarget,
        popup_type: newPopupType,
        delay_seconds: newPopupDelay,
        is_active: true,
      }),
    });
    if (res.ok) {
      setNewPopupTitle('');
      setNewPopupMsg('');
      notify('ok', 'Popup added.');
      await onReload();
    }
  };

  const deletePopup = async (id: number) => {
    const res = await authFetch(`/api/admin/popups/${id}`, { method: 'DELETE' });
    if (res.ok) {
      notify('ok', 'Popup deleted.');
      await onReload();
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-[#101015] p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-white">
          Interactive Welcome, Earning &amp; Discount Popups ({popups.length})
        </h2>
        <p className="text-xs text-zinc-400">
          Manage non-intrusive bottom-left informational cards and delay intervals.
        </p>
      </div>

      <div className="space-y-3">
        {popups.map((pop) => (
          <div
            key={pop.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#09090D] p-4 text-xs"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white">
                {pop.title}{' '}
                <span className="uppercase text-[#06B6D4]">({pop.popup_type})</span>
              </p>
              <p className="mt-0.5 text-zinc-400">{pop.message}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <label className="text-[11px] text-zinc-400">Delay(s)</label>
              <input
                type="number"
                min={10}
                max={180}
                defaultValue={pop.delay_seconds}
                onBlur={(e) =>
                  void updatePopupDelay(pop, Number(e.target.value) || 14)
                }
                className="font-mono-tabular h-8 w-16 rounded border border-white/15 bg-[#12121A] px-2 text-center text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void togglePopup(pop)}
                className={`rounded border px-3 py-1.5 font-medium ${
                  pop.is_active
                    ? 'border-emerald-500/40 text-emerald-300'
                    : 'border-white/15 text-zinc-400'
                }`}
              >
                {pop.is_active ? 'Active' : 'Paused'}
              </button>
              <button
                type="button"
                onClick={() => void deletePopup(pop.id)}
                className="rounded border border-rose-500/30 p-1.5 text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={addPopup}
        className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-5"
      >
        <input
          type="text"
          required
          placeholder="Popup Title"
          value={newPopupTitle}
          onChange={(e) => setNewPopupTitle(e.target.value)}
          className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
        />
        <input
          type="text"
          required
          placeholder="Popup Message"
          value={newPopupMsg}
          onChange={(e) => setNewPopupMsg(e.target.value)}
          className="h-10 rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white sm:col-span-2"
        />
        <div className="flex gap-2">
          <select
            value={newPopupType}
            onChange={(e) =>
              setNewPopupType(e.target.value as PromoPopup['popup_type'])
            }
            className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-2 text-xs text-white"
          >
            <option value="welcome">Welcome</option>
            <option value="earning">Earning</option>
            <option value="discount">Discount</option>
            <option value="offer">Offer</option>
            <option value="announcement">Announcement</option>
          </select>
          <input
            type="number"
            min={10}
            max={180}
            value={newPopupDelay}
            onChange={(e) => setNewPopupDelay(Number(e.target.value))}
            className="font-mono-tabular h-10 w-16 rounded-lg border border-white/15 bg-[#09090D] px-2 text-xs text-white"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={newPopupTarget}
            onChange={(e) => setNewPopupTarget(e.target.value)}
            className="h-10 flex-1 rounded-lg border border-white/15 bg-[#09090D] px-2 text-xs text-white"
          >
            <option value="tiktok-coins">TikTok Coins</option>
            <option value="uk-accounts">UK Accounts</option>
            <option value="success-stories">Stories</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
          <button
            type="submit"
            className="gold-gradient-btn rounded-lg px-4 text-xs font-semibold"
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
};

// ---------------- 16. ADMIN SETTINGS, SECURITY & REVENUE REPORTS TAB ----------------

const AdminSettingsTab: React.FC<{
  adminEmail: string;
  adminUsername: string;
  overview: AdminOverviewStats;
  token: string;
  authFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  onUpdateAuth: (
    token: string,
    email: string,
    username: string,
    mustChange: boolean
  ) => void;
  onLogout: () => void;
  notify: (t: 'ok' | 'err', m: string) => void;
}> = ({ adminEmail, adminUsername, overview, token, authFetch, onUpdateAuth, onLogout, notify }) => {
  const [newEmail, setNewEmail] = useState(adminEmail);
  const [newUsername, setNewUsername] = useState(adminUsername);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNew, setConfirmNew] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const activeSeries =
    granularity === 'daily'
      ? overview.dailySeries
      : granularity === 'weekly'
        ? overview.weeklySeries
        : overview.monthlySeries;

  const maxRevenue = Math.max(1, ...activeSeries.map((s) => s.revenue));

  const handleExportCsv = async () => {
    try {
      const res = await fetch('/api/admin/orders/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('err', 'Could not export CSV.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'mr7-orders-report.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify('ok', 'Orders CSV report downloaded.');
    } catch {
      notify('err', 'CSV export failed.');
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmNew) {
      notify('err', 'New passwords do not match.');
      return;
    }
    const res = await authFetch('/api/admin/account', {
      method: 'PUT',
      body: JSON.stringify({
        currentPassword,
        newEmail,
        newUsername,
        newPassword: newPassword || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify('err', data.error || 'Could not update credentials.');
      return;
    }
    onUpdateAuth(data.token, data.email, data.username || newUsername, Boolean(data.mustChangePassword));
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNew('');
    notify('ok', 'Admin email, username, and password updated securely.');
  };

  return (
    <div className="space-y-8">
      <div className="max-w-xl rounded-xl border border-white/10 bg-[#101015] p-6">
        <h2 className="font-display text-xl font-semibold text-white">
          Administrator Account &amp; Password Security
        </h2>
        <p className="mt-1 text-xs text-zinc-400">
          Passwords are salted and hashed server-side using scrypt. Update your administrator email, username, or password below.
        </p>

        <form onSubmit={handleSaveAccount} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs text-zinc-300">Admin Email Address</label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-300">Admin Username</label>
            <input
              type="text"
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. mr7_admin"
              className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-300">
              Current Password (Required to Confirm Changes)
            </label>
            <div className="relative mt-1.5">
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 pr-10 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-300">
              New Password (Leave blank to keep current)
            </label>
            <div className="relative mt-1.5">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, letters + numbers"
                className="h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 pr-10 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {newPassword && (
            <div>
              <label className="block text-xs text-zinc-300">Confirm New Password</label>
              <input
                type={showNew ? 'text' : 'password'}
                required
                value={confirmNew}
                onChange={(e) => setConfirmNew(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-white/15 bg-[#09090D] px-3 text-xs text-white"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="gold-gradient-btn rounded-xl px-6 py-2.5 text-xs font-semibold"
            >
              Update Account Security
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-xl border border-rose-500/30 px-4 py-2.5 text-xs text-rose-300 hover:bg-rose-950/30"
            >
              Log Out
            </button>
          </div>
        </form>
      </div>

      {/* Revenue & Order Reports */}
      <div className="space-y-4 rounded-xl border border-white/10 bg-[#101015] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-[#D4AF37]" />
            <span>Sales &amp; Revenue Timeline</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 rounded-lg border border-white/10 bg-[#09090D] p-1">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`rounded px-3 py-1 text-xs capitalize ${
                    granularity === g
                      ? 'bg-[#D4AF37] font-semibold text-zinc-950'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              className="gold-gradient-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Orders CSV</span>
            </button>
          </div>
        </div>

        {activeSeries.length === 0 ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            No order revenue data recorded for this period yet.
          </p>
        ) : (
          <div className="space-y-3">
            {activeSeries.map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between font-mono-tabular text-xs">
                  <span className="text-zinc-300">
                    {row.label} ({row.orders} orders)
                  </span>
                  <span className="text-[#F3E5AB]">
                    Rs. {row.revenue.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B38728] to-[#F3E5AB]"
                    style={{
                      width: `${Math.max(4, Math.round((row.revenue / maxRevenue) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {overview.platformBreakdown.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-[#101015] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FileText className="h-4 w-4 text-[#06B6D4]" />
            <span>Revenue by Platform</span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {overview.platformBreakdown.map((p) => (
              <div
                key={p.platform}
                className="rounded-xl border border-white/10 bg-[#09090D] p-4"
              >
                <p className="text-xs capitalize text-zinc-400">{p.platform}</p>
                <p className="mt-1 font-mono-tabular text-lg font-bold text-[#F3E5AB]">
                  Rs. {p.revenue.toLocaleString()}
                </p>
                <p className="font-mono-tabular text-[11px] text-zinc-500">
                  {p.orders} orders
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- COIN PACKAGE ROW ----------------

const CoinPackageRow: React.FC<{
  pkg: CoinPackage;
  onSave: (patch: Partial<CoinPackage>) => void;
  onDelete: () => void;
}> = ({ pkg, onSave, onDelete }) => {
  const [coins, setCoins] = useState(pkg.coins);
  const [price, setPrice] = useState(pkg.price);
  const [label, setLabel] = useState(pkg.label);
  const [isActive, setIsActive] = useState(pkg.is_active);
  const [isPopular, setIsPopular] = useState(pkg.is_popular);

  return (
    <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-white/10 bg-[#09090D] p-3 sm:grid-cols-12">
      <div className="sm:col-span-2">
        <label className="text-[10px] text-zinc-500">Coins</label>
        <input
          type="number"
          value={coins}
          onChange={(e) => setCoins(Number(e.target.value))}
          className="font-mono-tabular h-9 w-full rounded border border-white/15 bg-[#121218] px-2.5 text-xs text-white"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="text-[10px] text-zinc-500">Price (Rs.)</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="font-mono-tabular h-9 w-full rounded border border-white/15 bg-[#121218] px-2.5 text-xs text-[#F3E5AB]"
        />
      </div>
      <div className="sm:col-span-3">
        <label className="text-[10px] text-zinc-500">Label</label>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="h-9 w-full rounded border border-white/15 bg-[#121218] px-2.5 text-xs text-white"
        />
      </div>
      <div className="flex items-center gap-3 text-xs sm:col-span-3">
        <label className="flex items-center gap-1.5 text-zinc-300">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Active</span>
        </label>
        <label className="flex items-center gap-1.5 text-zinc-300">
          <input
            type="checkbox"
            checked={isPopular}
            onChange={(e) => setIsPopular(e.target.checked)}
          />
          <span>Popular</span>
        </label>
      </div>
      <div className="flex items-center justify-end gap-2 sm:col-span-2">
        <button
          type="button"
          onClick={() =>
            onSave({
              coins,
              price,
              label,
              is_active: isActive,
              is_popular: isPopular,
            })
          }
          className="rounded border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#F3E5AB] hover:bg-[#D4AF37]/15"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete coin tier"
          className="rounded border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
