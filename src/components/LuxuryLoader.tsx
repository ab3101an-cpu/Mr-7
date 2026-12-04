import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Coins } from 'lucide-react';
import { BrandMark } from './BrandMark.tsx';

interface LuxuryLoaderProps {
  brandName?: string;
  logoUrl?: string;
  animationsEnabled?: boolean;
}

const LOADING_TIPS = [
  'Authorized TikTok Coins from 30 coins upward — zero password required.',
  'UK TikTok Accounts include LIVE eligibility & monetization guidance.',
  'WhatsApp Campaigns feature transparent Rs. 1.50/unit outreach pricing.',
];

export const LuxuryLoader: React.FC<LuxuryLoaderProps> = ({
  brandName = 'MR7',
  logoUrl = '/src/assets/images/mr7_dp_emblem_1796314887546.jpg',
  animationsEnabled = true,
}) => {
  const [visible, setVisible] = useState(true);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const tipTimer = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % LOADING_TIPS.length);
    }, 650);
    const timer = window.setTimeout(
      () => setVisible(false),
      animationsEnabled ? 1250 : 400
    );
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(tipTimer);
    };
  }, [animationsEnabled]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#06060B] px-6"
          aria-hidden="true"
        >
          {/* Glowing Multi-Color Aurora */}
          <div
            className="pointer-events-none absolute inset-0 opacity-60 mr7-animated-aurora"
            aria-hidden="true"
          />

          {/* Floating Golden Coins */}
          {animationsEnabled && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {[
                { left: '16%', top: '24%', delay: 0 },
                { left: '80%', top: '28%', delay: 0.25 },
                { left: '24%', top: '72%', delay: 0.5 },
                { left: '74%', top: '70%', delay: 0.15 },
              ].map((coin, idx) => (
                <motion.div
                  key={idx}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: [-6, 8, -6], opacity: [0.45, 0.9, 0.45] }}
                  transition={{
                    duration: 2.2,
                    repeat: Infinity,
                    delay: coin.delay,
                  }}
                  style={{ left: coin.left, top: coin.top }}
                  className="absolute flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#14121D]/80 text-[#F3E5AB] shadow-[0_0_24px_rgba(212,175,55,0.35)]"
                >
                  <Coins className="h-5 w-5" />
                </motion.div>
              ))}
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-w-md flex-col items-center text-center"
          >
            <BrandMark brandName={brandName} logoUrl={logoUrl} size="lg" />

            <p className="mt-5 font-display text-lg font-semibold text-white">
              Welcome to <span className="mr7-vibrant-text">{brandName}</span> Digital Marketplace
            </p>

            {/* Animated Colorful Progress Bar */}
            <div className="mt-4 h-1.5 w-60 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full bg-gradient-to-r from-[#7C3AED] via-[#EC4899] via-[#06B6D4] to-[#D4AF37]"
              />
            </div>

            <p className="mt-4 min-h-[2.5rem] text-xs leading-relaxed text-zinc-300">
              {LOADING_TIPS[tipIndex]}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
