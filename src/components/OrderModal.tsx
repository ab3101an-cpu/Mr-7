import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Copy, ExternalLink, Lock, X } from 'lucide-react';
import type { OrderRecord, ServiceItem } from '../shared/types.ts';
import type { OrderDraftPayload } from './PlatformShowcase.tsx';
import { OrderSuccessCelebration } from './OrderSuccessCelebration.tsx';

interface OrderModalProps {
  draft: OrderDraftPayload | null;
  services: ServiceItem[];
  whatsappDisplay: string;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  draft,
  services,
  whatsappDisplay,
  onClose,
  onOrderCreated,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedServiceName, setSelectedServiceName] = useState(
    draft?.serviceName || services[0]?.name || 'TikTok Content Promotion'
  );
  const [packageName, setPackageName] = useState(
    draft?.packageName || services[0]?.category || 'Standard Package'
  );
  const [quantity, setQuantity] = useState(draft?.quantity || 1);
  const [instructions, setInstructions] = useState('');
  const [tiktokHandle, setTiktokHandle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{
    order: OrderRecord;
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!draft) {
      setConfirmed(null);
      setShowCelebration(false);
      setError('');
      return;
    }
    setSelectedServiceName(draft.serviceName || services[0]?.name || 'TikTok Content Promotion');
    setPackageName(draft.packageName || services[0]?.category || 'Standard Package');
    setQuantity(draft.quantity || 1);
    setConfirmed(null);
    setShowCelebration(false);
    setError('');
  }, [draft, services]);

  useEffect(() => {
    if (!draft) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showCelebration) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [draft, showCelebration, onClose]);

  const isCustomServicePicker = draft?.serviceName === 'Concierge Service Inquiry';
  const matchedService = isCustomServicePicker
    ? services.find((s) => s.name === selectedServiceName)
    : undefined;

  const computedTotal = !draft
    ? 0
    : draft.orderKind === 'coins' ||
        draft.orderKind === 'poll' ||
        draft.orderKind === 'whatsapp_channel'
      ? draft.totalAmount
      : isCustomServicePicker && matchedService
        ? matchedService.sale_price * Math.max(1, quantity)
        : draft.totalAmount * Math.max(1, quantity);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError('');
    setSubmitting(true);

    try {
      const metadata: Record<string, string | number | boolean> = {
        ...(draft.metadata || {}),
      };
      if (draft.orderKind === 'coins' && tiktokHandle.trim()) {
        metadata.tiktokHandle = tiktokHandle.trim();
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          serviceId: matchedService?.id || draft.serviceId,
          serviceName: isCustomServicePicker ? selectedServiceName : draft.serviceName,
          packageName: isCustomServicePicker
            ? matchedService?.category || packageName
            : packageName,
          platform: isCustomServicePicker
            ? matchedService?.platform || draft.platform
            : draft.platform,
          quantity,
          orderKind: draft.orderKind,
          instructions,
          metadata,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your order.');
        setSubmitting(false);
        return;
      }

      if (!draft) return;
      onOrderCreated(data.order);
      setConfirmed({
        order: data.order,
        whatsappUrl: data.whatsappUrl,
        whatsappMessage: data.whatsappMessage,
      });
      setShowCelebration(true);
    } catch {
      setError('Network error while saving your order. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(confirmed.whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {confirmed && (
        <OrderSuccessCelebration
          isOpen={showCelebration}
          orderCode={confirmed.order.order_code}
          customerName={confirmed.order.customer_name}
          serviceName={confirmed.order.service_name}
          totalAmount={confirmed.order.total_amount}
          onDismiss={() => setShowCelebration(false)}
        />
      )}
      <AnimatePresence>
        {draft && (
          <motion.div
            key="mr7-order-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Order Checkout Dialog"
          >
            <motion.div
              key="mr7-order-modal-card"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 330, damping: 25 }}
              className="mr7-glass relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close order form"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#14141B] text-zinc-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {!confirmed ? (
          <form onSubmit={handleConfirm} className="space-y-5">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-[#D4AF37] uppercase">
                MR7 Order Checkout
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                Complete Your Order Details
              </h3>
              <p className="mt-1 text-xs text-zinc-400">
                Your order is securely logged in our database before opening WhatsApp ({whatsappDisplay}).
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Customer Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#09090D] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="03XX XXXXXXX"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#09090D] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {isCustomServicePicker ? (
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Selected Service
                </label>
                <select
                  value={selectedServiceName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedServiceName(next);
                    const found = services.find((s) => s.name === next);
                    if (found) setPackageName(found.category);
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#09090D] px-3.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} — Rs. {s.sale_price.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#0A0A0E] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-zinc-500">Selected Service</p>
                  <p className="mt-0.5 text-sm font-medium text-white">
                    {draft.serviceName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500">Selected Package</p>
                  <p className="mt-0.5 text-sm font-medium text-[#F3E5AB]">
                    {packageName}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  readOnly={
                    draft.orderKind === 'coins' ||
                    draft.orderKind === 'poll' ||
                    draft.orderKind === 'whatsapp_channel'
                  }
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="font-mono-tabular mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#09090D] px-3.5 text-sm text-white read-only:opacity-80 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-[#D4AF37]/30 bg-[#121116] px-4 py-2.5">
                <p className="text-[11px] text-zinc-400">Total Payable Amount</p>
                <p className="font-mono-tabular text-xl font-bold gold-gradient-text">
                  Rs. {computedTotal.toLocaleString()}
                </p>
              </div>
            </div>

            {draft.orderKind === 'coins' && (
              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  TikTok Username / @Handle (Password Never Required)
                </label>
                <input
                  type="text"
                  required
                  value={tiktokHandle}
                  onChange={(e) => setTiktokHandle(e.target.value)}
                  placeholder="@yourusername"
                  className="mt-1.5 h-11 w-full rounded-xl border border-white/15 bg-[#09090D] px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
                />
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <Lock className="h-3 w-3 text-[#D4AF37]" />
                  <span>MR7 only requests your public handle for authorized coin fulfillment.</span>
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Additional Instructions (Optional)
              </label>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Channel link, timing preferences, or campaign notes..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090D] p-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="gold-gradient-btn w-full rounded-xl py-3.5 text-sm font-semibold tracking-wide disabled:opacity-60"
            >
              {submitting ? 'SAVING ORDER...' : 'CONFIRM ORDER'}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-400">
                  Order Submitted Successfully
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  Reference: {confirmed.order.order_code}
                </h3>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0A0A0E] p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-zinc-400">Status</span>
                <span className="font-semibold uppercase text-[#F3E5AB]">
                  {confirmed.order.status} (Saved in Database)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Service</span>
                <span className="text-zinc-200">{confirmed.order.service_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Total Amount</span>
                <span className="font-mono-tabular font-semibold text-[#F3E5AB]">
                  Rs. {confirmed.order.total_amount.toLocaleString()}
                </span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-zinc-400">
                Formatted WhatsApp Order Message
              </p>
              <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#09090D] p-3.5 font-mono-tabular text-xs leading-relaxed text-zinc-300">
                {confirmed.whatsappMessage}
              </pre>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={confirmed.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-gradient-btn flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold"
              >
                <span>Open WhatsApp ({whatsappDisplay})</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#14141B] px-4 py-3.5 text-xs font-medium text-zinc-200 hover:border-[#D4AF37]/50"
              >
                <Copy className="h-4 w-4" />
                <span>{copied ? 'Copied' : 'Copy Message'}</span>
              </button>
            </div>
          </div>
        )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
