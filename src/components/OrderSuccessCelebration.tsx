import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Sparkles, Trophy } from 'lucide-react';

interface OrderSuccessCelebrationProps {
  isOpen: boolean;
  orderCode: string;
  customerName: string;
  serviceName: string;
  totalAmount: number;
  isPaidVerified?: boolean;
  animationsEnabled?: boolean;
  onDismiss: () => void;
}

const CONFETTI_PIECES = [
  { x: -150, y: -115, rotate: -48, color: '#25D366', size: 'h-2.5 w-2.5 rounded-sm', delay: 0.05 },
  { x: 155, y: -110, rotate: 52, color: '#D4AF37', size: 'h-3 w-1.5 rounded-full', delay: 0.08 },
  { x: -185, y: -25, rotate: -74, color: '#06B6D4', size: 'h-2 w-2 rounded-full', delay: 0.1 },
  { x: 180, y: -15, rotate: 64, color: '#EC4899', size: 'h-2.5 w-2.5 rounded-sm', delay: 0.07 },
  { x: -130, y: 110, rotate: 40, color: '#F3E5AB', size: 'h-2 w-3 rounded-full', delay: 0.12 },
  { x: 140, y: 115, rotate: -42, color: '#7C3AED', size: 'h-2.5 w-2.5 rounded-sm', delay: 0.11 },
  { x: -75, y: -165, rotate: 28, color: '#06B6D4', size: 'h-3 w-1.5 rounded-full', delay: 0.04 },
  { x: 85, y: -160, rotate: -35, color: '#25D366', size: 'h-2.5 w-2.5 rounded-full', delay: 0.06 },
  { x: -45, y: 150, rotate: 70, color: '#D4AF37', size: 'h-2 w-2.5 rounded-sm', delay: 0.13 },
  { x: 55, y: 155, rotate: -62, color: '#EC4899', size: 'h-2 w-2 rounded-full', delay: 0.09 },
  { x: 0, y: -185, rotate: 18, color: '#F3E5AB', size: 'h-2.5 w-2.5 rounded-sm', delay: 0.03 },
  { x: -205, y: 45, rotate: -25, color: '#25D366', size: 'h-2 w-2 rounded-full', delay: 0.14 },
  { x: 205, y: 50, rotate: 30, color: '#06B6D4', size: 'h-2.5 w-1.5 rounded-full', delay: 0.14 },
];

export const OrderSuccessCelebration: React.FC<OrderSuccessCelebrationProps> = ({
  isOpen,
  orderCode,
  customerName,
  serviceName,
  totalAmount,
  isPaidVerified = false,
  animationsEnabled = true,
  onDismiss,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const enableMotion = animationsEnabled && !prefersReducedMotion;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    const autoClose = window.setTimeout(onDismiss, 3200);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(autoClose);
    };
  }, [isOpen, onDismiss]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="mr7-order-success-overlay"
          initial={enableMotion ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={enableMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.24 }}
          onClick={onDismiss}
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label="Order Submitted Successfully"
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-black/82 p-4 backdrop-blur-lg"
        >
          {/* Ambient Glowing Aura */}
          <motion.div
            initial={enableMotion ? { scale: 0.5, opacity: 0 } : false}
            animate={
              enableMotion
                ? { scale: [0.85, 1.15, 1], opacity: [0, 0.55, 0.35] }
                : { opacity: 0.35 }
            }
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-80 w-80 rounded-full bg-gradient-to-tr from-[#25D366]/40 via-[#D4AF37]/35 to-[#06B6D4]/40 blur-3xl"
            aria-hidden="true"
          />

          <motion.div
            initial={enableMotion ? { opacity: 0, scale: 0.82, y: 26 } : false}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={enableMotion ? { opacity: 0, scale: 0.9, y: 14 } : { opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="mr7-glass relative w-full max-w-md overflow-hidden rounded-3xl border border-[#25D366]/55 bg-[#0A0B14]/95 p-6 text-center shadow-[0_28px_80px_-14px_rgba(37,211,102,0.55)] sm:p-8"
          >
            {/* Burst Confetti Particles */}
            {enableMotion && (
              <div
                className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2"
                aria-hidden="true"
              >
                {CONFETTI_PIECES.map((piece, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                    animate={{
                      x: piece.x,
                      y: piece.y,
                      scale: [0, 1.2, 0.9],
                      opacity: [1, 1, 0],
                      rotate: piece.rotate,
                    }}
                    transition={{
                      duration: 1.25,
                      delay: piece.delay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ backgroundColor: piece.color }}
                    className={`absolute block ${piece.size}`}
                  />
                ))}
              </div>
            )}

            {/* Animated Expanding Checkmark Medallion */}
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              {enableMotion && (
                <>
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0.85 }}
                    animate={{ scale: 1.85, opacity: 0 }}
                    transition={{ duration: 1.35, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full border-2 border-[#25D366]"
                    aria-hidden="true"
                  />
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0.75 }}
                    animate={{ scale: 1.55, opacity: 0 }}
                    transition={{
                      duration: 1.35,
                      delay: 0.35,
                      repeat: Infinity,
                      ease: 'easeOut',
                    }}
                    className="absolute inset-0 rounded-full border border-[#D4AF37]"
                    aria-hidden="true"
                  />
                </>
              )}

              <motion.div
                initial={enableMotion ? { scale: 0, rotate: -25 } : false}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.08 }}
                className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#25D366]/60 bg-gradient-to-br from-[#25D366] via-[#10B981] to-[#D4AF37] text-zinc-950 shadow-[0_0_40px_rgba(37,211,102,0.55)]"
              >
                {enableMotion ? (
                  <svg
                    viewBox="0 0 36 36"
                    className="h-10 w-10 text-zinc-950"
                    fill="none"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M9 18.5L15.2 24.7L27.5 11.5"
                      stroke="currentColor"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.48, delay: 0.2, ease: 'easeOut' }}
                    />
                  </svg>
                ) : (
                  <Check className="h-10 w-10 stroke-[3]" />
                )}
              </motion.div>
            </div>

            <motion.div
              initial={enableMotion ? { opacity: 0, y: 12 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.16 }}
              className="mt-5"
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#25D366]">
                <Trophy className="h-3.5 w-3.5 text-[#F3E5AB]" />
                <span>
                  {isPaidVerified ? 'Payment Verified & Order Placed' : 'Order Confirmed'}
                </span>
              </div>

              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                Congratulations, {customerName || 'Valued Client'}!
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                Your order for <strong className="text-white">{serviceName}</strong> has been saved to our live tracking database.
              </p>

              <div className="mt-5 rounded-2xl border border-[#D4AF37]/35 bg-[#121320] p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">Live Tracking ID</span>
                  <span className="font-mono-tabular text-sm font-bold text-[#F3E5AB]">
                    {orderCode}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5">
                  <span className="text-zinc-400">Order Total</span>
                  <span className="font-mono-tabular font-bold text-[#25D366]">
                    Rs. {totalAmount.toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                className="mr7-cta-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>View Receipt &amp; WhatsApp Ticket</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {enableMotion && (
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: 3.1, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="h-full w-full bg-gradient-to-r from-[#25D366] via-[#06B6D4] to-[#D4AF37]"
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
