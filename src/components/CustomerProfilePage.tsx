import React, { useCallback, useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FileText,
  LogOut,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import type { CustomerProfile, OrderRecord } from '../shared/types.ts';

interface CustomerProfilePageProps {
  profile: CustomerProfile;
  customerToken: string;
  initialOrders: OrderRecord[];
  updatedOrderIds?: number[];
  statusAlertMessage?: string;
  onDismissStatusAlert?: () => void;
  onBackHome: () => void;
  onProfileUpdated: (next: CustomerProfile) => void;
  onOrdersUpdated: (next: OrderRecord[]) => void;
  onSignOut: () => void;
}

const AVATAR_PRESETS = [
  '/src/assets/images/mr7_dp_emblem_1796314887546.jpg',
  '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
  '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
  '/src/assets/images/platform_media_prism_1796315552015.jpg',
];

export const CustomerProfilePage: React.FC<CustomerProfilePageProps> = ({
  profile,
  customerToken,
  initialOrders,
  updatedOrderIds = [],
  statusAlertMessage = '',
  onDismissStatusAlert,
  onBackHome,
  onProfileUpdated,
  onOrdersUpdated,
  onSignOut,
}) => {
  const [tab, setTab] = useState<'orders' | 'customize'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  // Profile customization state
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [customerHandle, setCustomerHandle] = useState(profile.customer_handle);
  const [whatsappPhone, setWhatsappPhone] = useState(profile.whatsapp_phone);
  const [socialHandle, setSocialHandle] = useState(profile.social_handle);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Quick manual Tracking ID search
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<{
    order_code: string;
    service_name: string;
    package_name: string;
    quantity: number;
    total_amount: number;
    status: string;
    tracking_note?: string;
    tracking_stage?: number;
    updated_at: string;
  } | null>(null);

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    setDisplayName(profile.display_name);
    setCustomerHandle(profile.customer_handle);
    setWhatsappPhone(profile.whatsapp_phone);
    setSocialHandle(profile.social_handle);
    setAvatarUrl(profile.avatar_url);
    setBio(profile.bio);
  }, [profile]);

  const fetchLiveOrders = useCallback(
    async (silent = false) => {
      if (!customerToken) return;
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch('/api/customer/orders', {
          headers: { Authorization: `Bearer ${customerToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { orders: OrderRecord[] };
          setOrders(data.orders || []);
          onOrdersUpdated(data.orders || []);
        }
      } catch {
        // Ignore transient network pause
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [customerToken, onOrdersUpdated]
  );

  // Live auto-refresh every 8 seconds so admin status/tracking updates reflect automatically
  useEffect(() => {
    void fetchLiveOrders(true);
    const id = window.setInterval(() => {
      void fetchLiveOrders(true);
    }, 8000);
    return () => window.clearInterval(id);
  }, [fetchLiveOrders]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      // Clipboard unsupported
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg(null);
    setSaving(true);
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          displayName,
          customerHandle,
          whatsappPhone,
          socialHandle,
          avatarUrl,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMsg({ type: 'err', text: data.error || 'Could not update profile.' });
      } else {
        onProfileUpdated(data.profile);
        setSaveMsg({
          type: 'ok',
          text: 'Profile & custom ID updated in database successfully.',
        });
      }
    } catch {
      setSaveMsg({ type: 'err', text: 'Network error while saving profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTrackByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    setLookupLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(lookupCode.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || 'Order code not found.');
      } else {
        setLookupResult(data.order);
      }
    } catch {
      setLookupError('Unable to reach live tracking server.');
    } finally {
      setLookupLoading(false);
    }
  };

  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, o) => acc + o.total_amount, 0);

  const safeCsvCell = (raw: unknown): string => {
    let text = String(raw ?? '').replace(/\r?\n/g, ' ').trim();
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    if (orders.length === 0) return;
    const headers = [
      'Tracking ID',
      'Date',
      'Service',
      'Package',
      'Platform',
      'Quantity',
      'Amount (PKR)',
      'Status',
      'Tracking Note',
    ];
    const rows = orders.map((o) => [
      safeCsvCell(o.order_code),
      safeCsvCell(new Date(o.created_at).toLocaleString()),
      safeCsvCell(o.service_name),
      safeCsvCell(o.package_name),
      safeCsvCell(o.platform),
      safeCsvCell(o.quantity),
      safeCsvCell(o.total_amount),
      safeCsvCell(o.status),
      safeCsvCell(o.tracking_note || ''),
    ]);
    rows.push([]);
    rows.push([
      safeCsvCell('SUMMARY'),
      safeCsvCell(`Customer: ${profile.display_name}`),
      safeCsvCell(`@${profile.customer_handle}`),
      safeCsvCell(`Total Orders: ${orders.length}`),
      safeCsvCell(''),
      safeCsvCell(''),
      safeCsvCell(totalSpent),
      safeCsvCell('EXCL. CANCELLED'),
      safeCsvCell(''),
    ]);

    const csvContent =
      '\uFEFF' + [headers.map(safeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `mr7-order-history-${profile.customer_handle || 'account'}-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (orders.length === 0) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const dateStamp = new Date().toISOString().slice(0, 10);

    // Header banner
    doc.setFillColor(12, 12, 24);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('MR7 — Order History & Spending Statement', 14, 15);
    doc.setTextColor(210, 214, 224);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 23);
    doc.text(`Account: ${profile.display_name} (@${profile.customer_handle}) · ${profile.email}`, 14, 29);

    // Summary KPI strip
    const completedCount = orders.filter((o) => o.status === 'completed').length;
    doc.setTextColor(25, 25, 35);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(`Lifetime Orders: ${orders.length}`, 14, 43);
    doc.text(`Completed Orders: ${completedCount}`, 75, 43);
    doc.text(`Total Spent: Rs. ${totalSpent.toLocaleString()}`, 140, 43);

    autoTable(doc, {
      startY: 49,
      head: [['Tracking ID', 'Date', 'Service & Package', 'Qty', 'Status', 'Amount']],
      body: orders.map((o) => [
        o.order_code,
        new Date(o.created_at).toLocaleDateString(),
        `${o.service_name}\n${o.package_name}`,
        o.quantity.toLocaleString(),
        o.status.toUpperCase(),
        `Rs. ${o.total_amount.toLocaleString()}`,
      ]),
      styles: {
        fontSize: 8.5,
        cellPadding: 3,
        textColor: [30, 30, 40],
        valign: 'middle',
      },
      headStyles: {
        fillColor: [124, 58, 237],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [246, 246, 252],
      },
      columnStyles: {
        0: { cellWidth: 34, fontStyle: 'bold' },
        1: { cellWidth: 22 },
        2: { cellWidth: 66 },
        3: { cellWidth: 16, halign: 'right' },
        4: { cellWidth: 22, halign: 'center' },
        5: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      },
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 135);
      doc.text(
        `MR7 Digital Growth Marketplace · Page ${i} of ${pageCount}`,
        14,
        288
      );
    }

    doc.save(`mr7-order-history-${profile.customer_handle || 'account'}-${dateStamp}.pdf`);
  };

  return (
    <section className="mx-auto max-w-6xl px-3 py-7 sm:px-6 sm:py-12 lg:px-8">
      <button
        type="button"
        onClick={onBackHome}
        className="mb-5 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#06B6D4]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Marketplace</span>
      </button>

      {/* Profile Header Card */}
      <div className="mr7-glass relative overflow-hidden rounded-3xl border border-[#7C3AED]/40 p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4 min-w-0">
            <div className="mr7-story-ring h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-full p-[2.5px]">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-full object-cover bg-[#07070D]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#0C0C18] text-2xl font-bold text-[#F3E5AB]">
                  {(profile.display_name || profile.email).charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-xl font-bold text-white sm:text-3xl">
                  {profile.display_name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#F3E5AB]">
                  @{profile.customer_handle}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-zinc-300">{profile.email}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-[#06B6D4]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    {profile.auth_provider === 'google'
                      ? 'Verified Google Account'
                      : 'Registered Email Account'}
                  </span>
                </span>
                {profile.whatsapp_phone && (
                  <span className="font-mono-tabular text-zinc-400">
                    · {profile.whatsapp_phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-[#0A0A12] px-4 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                Lifetime Orders
              </p>
              <p className="font-mono-tabular text-lg font-bold text-white">
                {orders.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0A0A12] px-4 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400">
                Total Spent
              </p>
              <p className="font-mono-tabular text-lg font-bold text-[#F3E5AB]">
                Rs. {totalSpent.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-950/30 px-3.5 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-900/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Profile Sub-Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'orders'
                ? 'mr7-cta-primary'
                : 'border border-white/10 bg-[#0D0D18] text-zinc-300 hover:text-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>My Orders &amp; Live Tracking ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('customize')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'customize'
                ? 'mr7-cta-primary'
                : 'border border-white/10 bg-[#0D0D18] text-zinc-300 hover:text-white'
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Customize Profile &amp; ID</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MY ORDERS & LIVE TRACKING */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-6">
          {/* Quick Tracking Code Lookup */}
          <div className="mr7-glass rounded-2xl border border-[#06B6D4]/30 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Track Order by Tracking ID
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Enter any MR7 order reference (e.g. MR7-2026-123456) for instant live tracking.
                </p>
              </div>
              <form onSubmit={handleTrackByCode} className="flex w-full max-w-md gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    placeholder="MR7-2026-XXXXXX"
                    className="font-mono-tabular h-10 w-full rounded-xl border border-white/15 bg-[#090910] pl-9 pr-3 text-xs uppercase text-white focus:border-[#06B6D4] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="mr7-cta-primary rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
                >
                  {lookupLoading ? 'Checking...' : 'Track'}
                </button>
              </form>
            </div>

            {lookupError && (
              <p className="mt-3 text-xs text-rose-300">{lookupError}</p>
            )}
            {lookupResult && (
              <div className="mt-4 rounded-xl border border-[#06B6D4]/30 bg-[#080912] p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tabular font-bold text-[#F3E5AB]">
                    {lookupResult.order_code}
                  </span>
                  <span className="rounded-full bg-[#06B6D4]/15 px-2.5 py-0.5 font-mono-tabular text-[11px] font-semibold uppercase text-[#06B6D4]">
                    {lookupResult.status}
                  </span>
                </div>
                <p className="text-zinc-200">
                  {lookupResult.service_name} · {lookupResult.package_name} (Rs.{' '}
                  {lookupResult.total_amount.toLocaleString()})
                </p>
                {lookupResult.tracking_note && (
                  <p className="text-[#25D366]">{lookupResult.tracking_note}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-white">
              Your Lifetime Orders
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={orders.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#06B6D4]/40 bg-[#0A1824] px-3 py-2 text-xs font-semibold text-[#06B6D4] transition-colors hover:border-[#06B6D4] hover:bg-[#06B6D4]/15 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={orders.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#1B150B] px-3 py-2 text-xs font-semibold text-[#F3E5AB] transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/15 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Export PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void fetchLiveOrders(false)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#12121D] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-[#D4AF37]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Refreshing...' : 'Refresh Live Tracking'}</span>
              </button>
            </div>
          </div>

          {statusAlertMessage && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#25D366]/50 bg-[#0A2216] px-4 py-3 text-xs text-emerald-100 shadow-[0_0_24px_rgba(37,211,102,0.2)]">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25D366]" />
                <span>{statusAlertMessage}</span>
              </div>
              {onDismissStatusAlert && (
                <button
                  type="button"
                  onClick={onDismissStatusAlert}
                  className="rounded-lg border border-[#25D366]/40 px-2.5 py-1 text-[11px] font-semibold text-[#25D366] hover:bg-[#25D366]/10"
                >
                  Mark Read
                </button>
              )}
            </div>
          )}

          {orders.length === 0 ? (
            <div className="mr7-glass rounded-3xl p-10 text-center">
              <Sparkles className="mx-auto h-10 w-10 text-[#D4AF37]" />
              <p className="mt-3 text-sm font-semibold text-white">
                No orders placed yet on this account
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                When you place an order, its Tracking ID and real-time progress bar appear right here automatically.
              </p>
              <button
                type="button"
                onClick={onBackHome}
                className="mr7-cta-primary mt-5 rounded-xl px-6 py-2.5 text-xs font-semibold"
              >
                Explore MR7 Services
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const isHighlighted = updatedOrderIds.includes(order.id);
                const stage =
                  order.status === 'cancelled'
                    ? 0
                    : order.status === 'completed'
                      ? 3
                      : order.status === 'approved'
                        ? 2
                        : order.tracking_stage || 1;
                const isCancelled = order.status === 'cancelled';

                return (
                  <div
                    key={order.id}
                    className={`mr7-card rounded-2xl border p-5 sm:p-6 transition-all ${
                      isHighlighted
                        ? 'border-[#25D366]/70 shadow-[0_0_28px_rgba(37,211,102,0.22)]'
                        : 'border-white/10'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular text-sm font-bold text-[#F3E5AB]">
                            {order.order_code}
                          </span>
                          {isHighlighted && (
                            <span className="rounded-full bg-[#25D366] px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-950">
                              Status Updated
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopyCode(order.order_code)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-zinc-300 hover:text-white"
                          >
                            {copiedCode === order.order_code ? (
                              <>
                                <Check className="h-3 w-3 text-[#25D366]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy ID</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-white">
                          {order.service_name}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {order.package_name} · Qty: {order.quantity.toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                        <span className="font-mono-tabular text-lg font-bold text-[#F3E5AB]">
                          Rs. {order.total_amount.toLocaleString()}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 font-mono-tabular text-[11px] font-bold uppercase ${
                            order.status === 'completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : order.status === 'approved'
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                : order.status === 'cancelled'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                    </div>

                    {/* Live 3-Step Visual Progress Tracker */}
                    {isCancelled ? (
                      <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200">
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        <span>{order.tracking_note || 'Order was cancelled.'}</span>
                      </div>
                    ) : (
                      <div className="mt-5">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { step: 1, label: 'Order Placed' },
                            { step: 2, label: 'Approved & Processing' },
                            { step: 3, label: 'Completed' },
                          ].map((s) => {
                            const reached = stage >= s.step;
                            return (
                              <div key={s.step} className="space-y-1.5">
                                <div
                                  className={`h-2 w-full rounded-full transition-colors ${
                                    reached
                                      ? s.step === 3
                                        ? 'bg-emerald-400'
                                        : 'bg-gradient-to-r from-[#D4AF37] to-[#06B6D4]'
                                      : 'bg-white/10'
                                  }`}
                                />
                                <div className="flex items-center gap-1 text-[11px]">
                                  {reached ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                                  )}
                                  <span
                                    className={
                                      reached
                                        ? 'font-semibold text-zinc-100'
                                        : 'text-zinc-500'
                                    }
                                  >
                                    {s.label}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="mt-3 rounded-xl border border-[#06B6D4]/25 bg-[#080B14] px-3.5 py-2.5 text-xs">
                          <span className="font-semibold text-[#06B6D4]">Live Status Update: </span>
                          <span className="text-zinc-200">{order.tracking_note}</span>
                          <span className="mt-1 block text-[10px] text-zinc-500">
                            Updated:{' '}
                            {new Date(order.updated_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CUSTOMIZE PROFILE & CUSTOMER ID */}
      {tab === 'customize' && (
        <form
          onSubmit={handleSaveProfile}
          className="mr7-glass mt-6 space-y-5 rounded-3xl p-5 sm:p-8"
        >
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <User className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Customize Profile &amp; Member ID
              </h2>
              <p className="text-xs text-zinc-400">
                Changes update your top header name, custom ID handle, and default checkout info across devices.
              </p>
            </div>
          </div>

          {saveMsg && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs ${
                saveMsg.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
              }`}
            >
              {saveMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Display Name (Shown in Header) *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your display name"
                className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Custom Member ID / Handle (without @)
              </label>
              <input
                type="text"
                value={customerHandle}
                onChange={(e) => setCustomerHandle(e.target.value)}
                placeholder="mr7_creator"
                className="font-mono-tabular mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white focus:border-[#06B6D4] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Default WhatsApp Number
              </label>
              <input
                type="tel"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="0307 1234567"
                className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Default TikTok / Social @Handle
              </label>
              <input
                type="text"
                value={socialHandle}
                onChange={(e) => setSocialHandle(e.target.value)}
                placeholder="@yourtiktok"
                className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white focus:border-[#EC4899] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Choose Profile Avatar
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAvatarUrl(preset)}
                  className={`h-12 w-12 overflow-hidden rounded-full border-2 transition-transform hover:scale-105 ${
                    avatarUrl === preset
                      ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40'
                      : 'border-white/15'
                  }`}
                >
                  <img
                    src={preset}
                    alt="Avatar preset"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="Or paste custom avatar image URL..."
                className="h-10 min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#090910] px-3 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Profile Bio / Account Notes
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Optional notes about your creator brand or channel..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090910] p-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mr7-cta-primary rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {saving ? 'Saving Profile...' : 'Save Profile Changes'}
          </button>
        </form>
      )}
    </section>
  );
};
