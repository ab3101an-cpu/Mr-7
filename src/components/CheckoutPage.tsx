import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  CartItem,
  CustomerProfile,
  OrderRecord,
  PaymentMethodId,
  SiteSettings,
} from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';
import { OrderSuccessCelebration } from './OrderSuccessCelebration.tsx';
import { PaymentMethodLogo } from './PaymentMethodLogo.tsx';

interface CheckoutPageProps {
  items: CartItem[];
  settings: SiteSettings;
  customerProfile: CustomerProfile | null;
  customerToken: string;
  onOpenCustomerAuth: () => void;
  onViewOrderTracking: () => void;
  onBack: () => void;
  onClearCheckoutCart?: () => void;
  onOrderConfirmed: (order: OrderRecord) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  settings,
  customerProfile,
  customerToken,
  onOpenCustomerAuth,
  onViewOrderTracking,
  onBack,
  onClearCheckoutCart,
  onOrderConfirmed,
}) => {
  const payCfg = settings.paymentConfig;
  const availableMethods = useMemo(() => {
    const list: Array<{
      id: PaymentMethodId;
      label: string;
      logoUrl: string;
      accentColor: string;
      accountNumber: string;
      accountTitle: string;
      instructions: string;
      requiresProof: boolean;
      isCashOnWhatsapp: boolean;
    }> = [];

    if (payCfg.cashOnWhatsapp.enabled) {
      list.push({
        id: 'cash_on_whatsapp',
        label: payCfg.cashOnWhatsapp.label || 'Cash on WhatsApp',
        logoUrl: payCfg.cashOnWhatsapp.logoUrl || 'preset:whatsapp',
        accentColor: '#D4AF37',
        accountNumber: '',
        accountTitle: '',
        instructions: payCfg.cashOnWhatsapp.instructions,
        requiresProof: false,
        isCashOnWhatsapp: true,
      });
    }
    if (payCfg.easypaisa.enabled) {
      list.push({
        id: 'easypaisa',
        label: payCfg.easypaisa.label || 'EasyPaisa',
        logoUrl: payCfg.easypaisa.logoUrl || 'preset:easypaisa',
        accentColor: '#25D366',
        accountNumber: payCfg.easypaisa.accountNumber,
        accountTitle: payCfg.easypaisa.accountTitle,
        instructions: payCfg.easypaisa.instructions,
        requiresProof: true,
        isCashOnWhatsapp: false,
      });
    }
    if (payCfg.jazzcash.enabled) {
      list.push({
        id: 'jazzcash',
        label: payCfg.jazzcash.label || 'JazzCash',
        logoUrl: payCfg.jazzcash.logoUrl || 'preset:jazzcash',
        accentColor: '#EC4899',
        accountNumber: payCfg.jazzcash.accountNumber,
        accountTitle: payCfg.jazzcash.accountTitle,
        instructions: payCfg.jazzcash.instructions,
        requiresProof: true,
        isCashOnWhatsapp: false,
      });
    }
    for (const custom of payCfg.customMethods || []) {
      if (!custom.enabled) continue;
      list.push({
        id: custom.id,
        label: custom.label,
        logoUrl: custom.logoUrl || 'preset:bank',
        accentColor: custom.accentColor || '#06B6D4',
        accountNumber: custom.accountNumber,
        accountTitle: custom.accountTitle,
        instructions: custom.instructions,
        requiresProof: custom.requiresProof !== false,
        isCashOnWhatsapp: false,
      });
    }
    if (list.length === 0) {
      list.push({
        id: 'cash_on_whatsapp',
        label: 'Cash on WhatsApp',
        logoUrl: 'preset:whatsapp',
        accentColor: '#D4AF37',
        accountNumber: '',
        accountTitle: '',
        instructions: payCfg.cashOnWhatsapp.instructions,
        requiresProof: false,
        isCashOnWhatsapp: true,
      });
    }
    return list;
  }, [payCfg]);

  const [customerName, setCustomerName] = useState(
    customerProfile?.display_name || ''
  );
  const [customerPhone, setCustomerPhone] = useState(
    customerProfile?.whatsapp_phone || ''
  );
  const [tiktokUsername, setTiktokUsername] = useState(
    customerProfile?.social_handle || ''
  );
  const [instructions, setInstructions] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>(
    availableMethods[0]?.id || 'cash_on_whatsapp'
  );
  const [transactionId, setTransactionId] = useState('');
  const [paymentScreenshotUrl, setPaymentScreenshotUrl] = useState('');
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [error, setError] = useState('');
  const [confirmedResult, setConfirmedResult] = useState<{
    order: OrderRecord;
    paymentStatus: 'pending' | 'verified';
    paymentMethod: PaymentMethodId;
    transactionId?: string;
    paymentScreenshotUrl?: string;
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!customerProfile) return;
    setCustomerName((prev) => prev || customerProfile.display_name || '');
    setCustomerPhone((prev) => prev || customerProfile.whatsapp_phone || '');
    setTiktokUsername((prev) => prev || customerProfile.social_handle || '');
  }, [customerProfile]);

  useEffect(() => {
    if (!availableMethods.some((m) => m.id === selectedMethod)) {
      setSelectedMethod(availableMethods[0]?.id || 'cash_on_whatsapp');
    }
  }, [availableMethods, selectedMethod]);

  const hasCoinItem = useMemo(
    () => items.some((i) => i.orderKind === 'coins'),
    [items]
  );
  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.totalAmount, 0),
    [items]
  );

  const activeMethodObj = useMemo(
    () => availableMethods.find((m) => m.id === selectedMethod) || availableMethods[0],
    [availableMethods, selectedMethod]
  );
  const activeAccount =
    activeMethodObj && !activeMethodObj.isCashOnWhatsapp ? activeMethodObj : null;

  const handleUploadScreenshot = async (file: File) => {
    setError('');
    if (file.size > 3 * 1024 * 1024) {
      setError('Payment screenshot must be under 3 MB.');
      return;
    }
    setUploadingScreenshot(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/payments/upload-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not upload payment screenshot.');
        return;
      }
      setPaymentScreenshotUrl(String(data.url || ''));
    } catch {
      setError('Unable to upload payment screenshot. Please try a PNG/JPEG image.');
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError('No product selected for checkout.');
      return;
    }

    if (
      activeAccount &&
      activeAccount.requiresProof &&
      !transactionId.trim() &&
      !paymentScreenshotUrl
    ) {
      setError(
        `Please enter your ${activeAccount.label} Transaction ID (TID) or upload your payment screenshot to verify payment.`
      );
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const combinedInstructions = [
        hasCoinItem && tiktokUsername.trim()
          ? `TikTok Username: ${tiktokUsername.trim()}`
          : '',
        instructions.trim(),
      ]
        .filter(Boolean)
        .join(' | ');

      const paymentFields = {
        paymentMethod: selectedMethod,
        transactionId: activeAccount ? transactionId.trim() : '',
        paymentScreenshotUrl: activeAccount ? paymentScreenshotUrl : '',
      };

      const payload =
        items.length === 1
          ? {
              customerName,
              customerPhone,
              serviceId: items[0].serviceId,
              serviceName: items[0].serviceName,
              packageName: items[0].packageName,
              platform: items[0].platform,
              quantity: items[0].quantity,
              orderKind: items[0].orderKind,
              instructions: combinedInstructions,
              ...paymentFields,
              metadata: {
                ...(items[0].metadata || {}),
                ...(tiktokUsername.trim()
                  ? { tiktokUsername: tiktokUsername.trim() }
                  : {}),
              },
            }
          : {
              customerName,
              customerPhone,
              instructions: combinedInstructions,
              ...paymentFields,
              items: items.map((item) => ({
                serviceId: item.serviceId,
                serviceName: item.serviceName,
                packageName: item.packageName,
                platform: item.platform,
                quantity: item.quantity,
                orderKind: item.orderKind,
                metadata: item.metadata || {},
              })),
              metadata: tiktokUsername.trim()
                ? { tiktokUsername: tiktokUsername.trim() }
                : {},
            };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customerToken ? { Authorization: `Bearer ${customerToken}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to place order. Please review your details.');
        setSubmitting(false);
        return;
      }

      setConfirmedResult({
        order: data.order,
        paymentStatus: data.paymentStatus === 'verified' ? 'verified' : 'pending',
        paymentMethod: selectedMethod,
        transactionId: paymentFields.transactionId || undefined,
        paymentScreenshotUrl: paymentFields.paymentScreenshotUrl || undefined,
        whatsappUrl: data.whatsappUrl,
        whatsappMessage: data.whatsappMessage,
      });
      setShowCelebration(true);
      onOrderConfirmed(data.order);
      if (onClearCheckoutCart) onClearCheckoutCart();
    } catch {
      setError('Network error submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedResult) {
    const isPaidVerified = confirmedResult.paymentStatus === 'verified';
    return (
      <>
        <OrderSuccessCelebration
          isOpen={showCelebration}
          orderCode={confirmedResult.order.order_code}
          customerName={confirmedResult.order.customer_name}
          serviceName={confirmedResult.order.service_name}
          totalAmount={confirmedResult.order.total_amount}
          isPaidVerified={isPaidVerified}
          animationsEnabled={settings.animationsEnabled}
          onDismiss={() => setShowCelebration(false)}
        />
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <motion.div
            initial={settings.animationsEnabled ? { opacity: 0, y: 18, scale: 0.97 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="mr7-glass rounded-3xl border border-[#25D366]/45 p-6 sm:p-10"
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366]">
                <CheckCircle2 className="h-9 w-9" />
              </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#25D366]">
              {isPaidVerified
                ? 'Payment Done & Verified in Database'
                : 'Order Saved · Cash on WhatsApp'}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              Thank you, {confirmedResult.order.customer_name}!
            </h1>
            <p className="mt-2 max-w-lg text-xs sm:text-sm text-zinc-300">
              {isPaidVerified
                ? `Your payment has been verified and your order is saved in MR7's system. Click below to send your confirmed receipt & details directly to our WhatsApp (${settings.whatsappDisplay}).`
                : `Your order is saved in MR7's database. Click below to open WhatsApp with your details plus EasyPaisa & JazzCash account numbers so you can pay and send your screenshot.`}
            </p>
          </div>

          <div className="mt-7 rounded-2xl border border-white/10 bg-[#08080F] p-5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <span className="text-zinc-400">Your Live Tracking ID</span>
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-sm font-bold text-[#F3E5AB]">
                  {confirmedResult.order.order_code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(confirmedResult.order.order_code);
                    setCopiedId(true);
                    window.setTimeout(() => setCopiedId(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-zinc-200 hover:text-white"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3 w-3 text-[#25D366]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-400">Product / Service</span>
              <span className="text-right font-medium text-white">
                {confirmedResult.order.service_name}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-400">Package</span>
              <span className="text-right text-zinc-200">
                {confirmedResult.order.package_name}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-400">Payment Method</span>
              <span className="text-right font-semibold text-white">
                {String(
                  confirmedResult.order.metadata?.paymentMethod ||
                    availableMethods.find((m) => m.id === confirmedResult.paymentMethod)
                      ?.label ||
                    payCfg.cashOnWhatsapp.label
                )}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-zinc-400">Payment Status</span>
              <span
                className={`font-semibold ${
                  isPaidVerified ? 'text-[#25D366]' : 'text-[#F3E5AB]'
                }`}
              >
                {isPaidVerified
                  ? 'Payment Done (Verified)'
                  : 'Pending Payment on WhatsApp'}
              </span>
            </div>
            {confirmedResult.transactionId && (
              <div className="flex justify-between gap-3">
                <span className="text-zinc-400">Transaction ID</span>
                <span className="font-mono-tabular font-semibold text-[#06B6D4]">
                  {confirmedResult.transactionId}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-400">Quantity</span>
              <span className="font-mono-tabular text-zinc-200">
                {confirmedResult.order.quantity.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Live Status</span>
              <span className="font-mono-tabular font-semibold uppercase text-[#06B6D4]">
                {confirmedResult.order.status}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm">
              <span className="font-semibold text-zinc-300">Total Amount</span>
              <span className="font-mono-tabular font-bold text-[#F3E5AB]">
                Rs. {confirmedResult.order.total_amount.toLocaleString()}
              </span>
            </div>
          </div>

          {confirmedResult.paymentScreenshotUrl &&
            confirmedResult.paymentScreenshotUrl.startsWith('/uploads/') && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#25D366]/30 bg-[#0A1812] p-3 text-xs">
                <img
                  src={confirmedResult.paymentScreenshotUrl}
                  alt="Verified payment screenshot"
                  className="h-14 w-14 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#25D366]">
                    Payment Screenshot Verified &amp; Attached
                  </p>
                  <p className="truncate text-[11px] text-zinc-400">
                    The direct screenshot link is included automatically in your WhatsApp order message below.
                  </p>
                </div>
              </div>
            )}

          <div className="mt-4 rounded-2xl border border-white/10 bg-[#0A0A12] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              WhatsApp Ticket Preview
            </p>
            <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-zinc-200">
              {confirmedResult.whatsappMessage}
            </pre>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={confirmedResult.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mr7-cta-primary flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                {isPaidVerified
                  ? 'Send Payment Proof & Order on WhatsApp'
                  : 'Open WhatsApp & Send Order Details'}
              </span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onViewOrderTracking}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#06B6D4]/50 bg-[#0A1826] px-5 py-3.5 text-xs font-semibold text-[#06B6D4] hover:border-[#06B6D4] hover:text-white"
            >
              <Package className="h-4 w-4" />
              <span>Track Live in Profile</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-white/15 bg-[#12121D] px-5 py-3.5 text-xs font-semibold text-zinc-200 hover:border-[#D4AF37]"
            >
              Continue Shopping
            </button>
            </div>
          </motion.div>
        </section>
      </>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#12121D] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-[#06B6D4]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Store</span>
      </button>

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">
          MR7 Secure Checkout
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-4xl">
          Complete Your Order
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="mr7-glass rounded-3xl p-10 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-zinc-500" />
          <p className="mt-3 text-sm text-zinc-300">No items in checkout right now.</p>
          <button
            type="button"
            onClick={onBack}
            className="mr7-cta-primary mt-5 rounded-xl px-6 py-2.5 text-xs font-semibold"
          >
            Browse Services
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Customer Details & Payment Method Form */}
          <form
            onSubmit={handleConfirmOrder}
            className="mr7-glass space-y-5 rounded-3xl p-6 sm:p-8 lg:col-span-7"
          >
            <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
              Customer &amp; Delivery Information
            </h2>

            {customerProfile ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#06B6D4]/30 bg-[#0A1624] px-4 py-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserCheck className="h-4 w-4 shrink-0 text-[#06B6D4]" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">
                      Ordering as {customerProfile.display_name} (@{customerProfile.customer_handle})
                    </p>
                    <p className="truncate text-[11px] text-zinc-400">
                      Order &amp; Live Tracking ID will be saved in your account automatically.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#17121F] px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-[#F3E5AB]">
                    Sign in to track your order live in your Lifetime Profile
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Log in with Google or Gmail so this order stays attached to your account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCustomerAuth}
                  className="mr7-cta-primary rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  Sign In / Create Account
                </button>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 0307 1234567"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {hasCoinItem && (
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  TikTok Username / @Handle (Password Never Required)
                </label>
                <input
                  type="text"
                  value={tiktokUsername}
                  onChange={(e) => setTiktokUsername(e.target.value)}
                  placeholder="@yourhandle"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#090910] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#06B6D4] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Additional Instructions (Profile URL, Channel Link, or Notes)
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Share your public profile link, channel URL, or any special instructions..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090910] p-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0A0A13] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#D4AF37]" />
                  <h3 className="font-display text-sm font-bold text-white">
                    Select Payment Method
                  </h3>
                </div>
                <span className="text-[11px] text-zinc-400">Instant Verification</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {availableMethods.map((method) => {
                  const active = selectedMethod === method.id;
                  const subLabel = method.isCashOnWhatsapp
                    ? 'Pay & send proof on WhatsApp'
                    : method.accountNumber || method.accountTitle || 'Instant transfer';
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => {
                        setSelectedMethod(method.id);
                        setError('');
                      }}
                      style={
                        active
                          ? {
                              borderColor: method.accentColor,
                              boxShadow: `0 0 20px ${method.accentColor}2e`,
                            }
                          : undefined
                      }
                      className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all ${
                        active
                          ? 'bg-[#141422] text-white'
                          : 'border-white/10 bg-[#11111B] text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 text-xs font-bold">
                          <PaymentMethodLogo
                            logoUrl={method.logoUrl}
                            label={method.label}
                            accentColor={method.accentColor}
                            sizeClass="h-6 w-6"
                          />
                          <span className="truncate">{method.label}</span>
                        </span>
                        <span
                          className={`h-3.5 w-3.5 shrink-0 rounded-full border flex items-center justify-center ${
                            active ? 'border-white bg-white/20' : 'border-zinc-600'
                          }`}
                        >
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <span className="font-mono-tabular w-full truncate text-[11px] text-zinc-400">
                        {subLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Wallet Instructions + Proof Upload */}
              {activeAccount ? (
                <div className="space-y-4 rounded-xl border border-white/10 bg-[#06060C] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex items-start gap-3">
                      <PaymentMethodLogo
                        logoUrl={activeAccount.logoUrl}
                        label={activeAccount.label}
                        accentColor={activeAccount.accentColor}
                        sizeClass="h-11 w-11"
                      />
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                          Send Rs. {subtotal.toLocaleString()} to {activeAccount.label}
                        </p>
                        {activeAccount.accountNumber && (
                          <p className="mt-0.5 font-mono-tabular text-lg font-bold text-[#F3E5AB]">
                            {activeAccount.accountNumber}
                          </p>
                        )}
                        {activeAccount.accountTitle && (
                          <p className="text-xs font-semibold text-white">
                            Account Name:{' '}
                            <span className="text-[#06B6D4]">{activeAccount.accountTitle}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    {activeAccount.accountNumber && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(activeAccount.accountNumber);
                          setCopiedAccount(true);
                          window.setTimeout(() => setCopiedAccount(false), 2000);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#17130A] px-3 py-2 text-xs font-semibold text-[#F3E5AB] hover:bg-[#D4AF37]/20"
                      >
                        {copiedAccount ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#25D366]" />
                            <span>Number Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Number</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {activeAccount.instructions && (
                    <p className="text-[11px] leading-relaxed text-zinc-400">
                      {activeAccount.instructions}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-zinc-200">
                        Transaction ID (TID)
                      </label>
                      <input
                        type="text"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="e.g. 8492019472"
                        className="font-mono-tabular mt-1.5 h-10 w-full rounded-xl border border-white/15 bg-[#0D0D17] px-3 text-xs text-white placeholder:text-zinc-600 focus:border-[#25D366] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-200">
                        Or Upload Payment Screenshot
                      </label>
                      <label className="mt-1.5 flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#06B6D4]/50 bg-[#0A1723] px-3 text-xs font-semibold text-[#06B6D4] hover:border-[#06B6D4] hover:text-white">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {uploadingScreenshot
                            ? 'Uploading...'
                            : paymentScreenshotUrl
                              ? 'Change Screenshot'
                              : 'Upload Screenshot (PNG/JPG)'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={uploadingScreenshot}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleUploadScreenshot(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {paymentScreenshotUrl && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#25D366]/35 bg-[#091A11] p-2.5 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={paymentScreenshotUrl}
                          alt="Uploaded payment proof"
                          className="h-11 w-11 shrink-0 rounded-lg border border-white/10 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#25D366] flex items-center gap-1">
                            <ImageIcon className="h-3.5 w-3.5" />
                            <span>Screenshot Attached</span>
                          </p>
                          <p className="truncate text-[11px] text-zinc-400">
                            Will be verified in database &amp; sent to WhatsApp.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPaymentScreenshotUrl('')}
                        aria-label="Remove uploaded screenshot"
                        className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-zinc-400">
                    {activeAccount.requiresProof
                      ? 'Provide either a valid Transaction ID or payment screenshot. Database verifies automatically on Buy Now.'
                      : 'Optional: attach Transaction ID / screenshot if already paid, or confirm directly on Buy Now.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#25D366]/30 bg-[#081710] p-4 text-xs text-zinc-300">
                  <div className="flex items-center gap-2">
                    <PaymentMethodLogo
                      logoUrl={payCfg.cashOnWhatsapp.logoUrl || 'preset:whatsapp'}
                      label={payCfg.cashOnWhatsapp.label || 'Cash on WhatsApp'}
                      sizeClass="h-6 w-6"
                    />
                    <p className="font-semibold text-[#25D366]">
                      {payCfg.cashOnWhatsapp.label || 'Cash on WhatsApp'}
                    </p>
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-300">
                    {payCfg.cashOnWhatsapp.instructions ||
                      'Your order saves immediately in our database. When you tap WhatsApp, your details plus our payment account numbers will open automatically so you can pay and send the screenshot.'}
                  </p>
                  <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2 text-[11px]">
                    {availableMethods
                      .filter((m) => !m.isCashOnWhatsapp && m.accountNumber)
                      .map((acct) => (
                        <div
                          key={acct.id}
                          className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B0B14] px-3 py-2"
                        >
                          <PaymentMethodLogo
                            logoUrl={acct.logoUrl}
                            label={acct.label}
                            accentColor={acct.accentColor}
                            sizeClass="h-7 w-7"
                          />
                          <div className="min-w-0">
                            <span className="text-zinc-400">{acct.label}: </span>
                            <span className="font-mono-tabular font-semibold text-[#F3E5AB]">
                              {acct.accountNumber}
                            </span>
                            {acct.accountTitle && (
                              <span className="block truncate text-zinc-400">
                                Name: {acct.accountTitle}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#25D366]/25 bg-[#0B1E16] p-3.5 text-xs text-zinc-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#25D366]" />
              <span>
                100% password-free digital fulfillment. Confirming saves your order in MR7&apos;s database and prepares your formatted WhatsApp ticket ({settings.whatsappDisplay}).
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingScreenshot}
              className="mr7-cta-primary w-full rounded-xl py-3.5 text-sm font-semibold disabled:opacity-60"
            >
              {submitting
                ? 'Verifying & Confirming Order...'
                : selectedMethod === 'cash_on_whatsapp'
                  ? `Confirm Order & Open WhatsApp · Rs. ${subtotal.toLocaleString()}`
                  : `Verify Payment & Buy Now · Rs. ${subtotal.toLocaleString()}`}
            </button>
          </form>

          {/* Order Summary Sidebar */}
          <aside className="mr7-glass h-fit space-y-4 rounded-3xl p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-bold text-white border-b border-white/10 pb-3">
              Order Summary ({items.length})
            </h2>

            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0B0B14] p-3"
                >
                  <img
                    src={item.imageUrl || '/src/assets/images/platform_media_prism_1796315552015.jpg'}
                    alt={item.serviceName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 shrink-0 rounded-xl object-cover bg-[#06060B]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <PlatformBrandIcon
                        platform={
                          (['tiktok', 'instagram', 'youtube', 'facebook', 'whatsapp', 'uk-accounts'].includes(
                            item.platform
                          )
                            ? item.platform
                            : 'tiktok') as 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp' | 'uk-accounts'
                        }
                        className="h-3.5 w-3.5 shrink-0"
                      />
                      <p className="truncate text-xs font-semibold text-white">
                        {item.serviceName}
                      </p>
                    </div>
                    <p className="truncate text-[11px] text-[#06B6D4]">{item.packageName}</p>
                    <p className="text-[11px] text-zinc-400">
                      Qty: {item.quantity.toLocaleString()}
                    </p>
                  </div>
                  <p className="font-mono-tabular text-xs font-bold text-[#F3E5AB] shrink-0">
                    Rs. {item.totalAmount.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Fulfillment Fee</span>
                <span className="text-[#25D366] font-semibold">Included</span>
              </div>
              <div className="flex items-center justify-between pt-1 text-base">
                <span className="font-semibold text-white">Total Payable</span>
                <span className="font-mono-tabular text-2xl font-bold mr7-vibrant-text">
                  Rs. {subtotal.toLocaleString()}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};
