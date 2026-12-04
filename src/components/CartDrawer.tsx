import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import type { CartItem } from '../shared/types.ts';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (id: string, nextQty: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const subtotal = items.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mr7-cart-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
        >
          <motion.aside
            key="mr7-cart-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0A0A12] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            aria-label="Shopping Cart"
          >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-5 w-5 text-[#F3E5AB]" />
            <h2 className="font-display text-lg font-bold text-white">
              Your Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <ShoppingCart className="h-12 w-12 text-zinc-600" />
              <p className="mt-3 font-display text-base font-semibold text-white">
                Your shopping cart is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-zinc-400">
                Browse UK Accounts, TikTok Coins, WhatsApp Campaigns, or Platform Growth services to add items.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const isCoinOrOutreach = item.orderKind !== 'service';
              const minStep = item.orderKind === 'coins' ? 10 : item.orderKind === 'service' ? 1 : 50;
              const minVal = item.orderKind === 'coins' ? 30 : item.orderKind === 'poll' ? 50 : item.orderKind === 'whatsapp_channel' ? 100 : 1;

              return (
                <div
                  key={item.id}
                  className="flex gap-3 rounded-2xl border border-white/10 bg-[#11111B] p-3"
                >
                  <img
                    src={item.imageUrl || '/src/assets/images/platform_media_prism_1796315552015.jpg'}
                    alt={item.serviceName}
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 shrink-0 rounded-xl object-cover bg-[#07070D]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-white">
                          {item.serviceName}
                        </p>
                        <p className="truncate text-[11px] text-[#06B6D4]">
                          {item.packageName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.serviceName}`}
                        className="rounded-lg p-1 text-zinc-500 hover:bg-rose-950/40 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#08080F] px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.id,
                              Math.max(minVal, item.quantity - minStep)
                            )
                          }
                          disabled={item.quantity <= minVal}
                          className="rounded p-0.5 text-zinc-300 hover:text-white disabled:opacity-35"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-mono-tabular min-w-[2.2rem] text-center text-xs font-semibold text-white">
                          {item.quantity.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + minStep)}
                          className="rounded p-0.5 text-zinc-300 hover:text-white"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-mono-tabular text-sm font-bold text-[#F3E5AB]">
                          Rs. {item.totalAmount.toLocaleString()}
                        </p>
                        {isCoinOrOutreach && (
                          <p className="text-[10px] text-zinc-500">Live tier pricing</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#07070D] p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">Subtotal ({items.length} item{items.length > 1 ? 's' : ''})</span>
              <span className="font-mono-tabular text-xl font-bold mr7-vibrant-text">
                Rs. {subtotal.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="mr7-cta-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
