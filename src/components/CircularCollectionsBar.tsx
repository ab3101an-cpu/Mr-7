import React from 'react';
import { motion } from 'motion/react';
import { Coins, Sparkles } from 'lucide-react';
import type { HomepageCollectionItem, PageRoute } from '../shared/types.ts';
import { PlatformBrandIcon } from './BrandMark.tsx';

interface CircularCollectionsBarProps {
  collections: HomepageCollectionItem[];
  animationsEnabled: boolean;
  onSelectCollection: (item: HomepageCollectionItem) => void;
  onNavigateRoute: (route: PageRoute) => void;
}

export const CircularCollectionsBar: React.FC<CircularCollectionsBarProps> = ({
  collections,
  animationsEnabled,
  onSelectCollection,
}) => {
  if (collections.length === 0) return null;

  return (
    <section
      aria-label="Featured Service Collections"
      className="relative overflow-hidden border-b border-white/10 bg-gradient-to-r from-[#120D24] via-[#0B1224] to-[#1A0D1C] py-5 sm:py-6"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30 mr7-animated-aurora"
        aria-hidden="true"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-3.5 flex items-center justify-between gap-4">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#F3E5AB] uppercase">
            Quick Service Collections
          </p>
          <span className="text-[11px] text-zinc-300 hidden sm:inline">
            Tap any circular icon to open its dedicated marketplace collection
          </span>
        </div>

        <div className="flex items-start gap-4 overflow-x-auto pb-2 pt-1 sm:gap-5">
          {collections.map((col, idx) => {
            const isCoins = col.slug.includes('coin');
            const isUk = col.platform === 'uk-accounts' || col.slug.includes('uk');

            return (
              <motion.button
                key={col.id}
                type="button"
                onClick={() => onSelectCollection(col)}
                whileHover={animationsEnabled ? { y: -4, scale: 1.04 } : undefined}
                whileTap={animationsEnabled ? { scale: 0.96 } : undefined}
                animate={
                  animationsEnabled
                    ? { y: [0, idx % 2 === 0 ? -3 : 2, 0] }
                    : undefined
                }
                transition={{
                  duration: 3.4 + (idx % 4) * 0.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="group flex w-20 sm:w-24 shrink-0 flex-col items-center text-center focus-visible:outline-none"
              >
                <div className="relative">
                  <div
                    className="mr7-story-ring rounded-full p-[3px] transition-shadow duration-200 group-hover:shadow-[0_0_24px_rgba(236,72,153,0.65)]"
                    style={{
                      boxShadow: `0 0 18px -4px ${col.ring_color}88`,
                    }}
                  >
                    <div className="relative flex h-16 w-16 sm:h-[72px] sm:w-[72px] items-center justify-center overflow-hidden rounded-full border-2 border-[#07070D] bg-gradient-to-br from-[#141425] via-[#0B0C16] to-[#08080E]">
                      {col.icon_url ? (
                        <img
                          src={col.icon_url}
                          alt={col.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : isCoins ? (
                        <div className="flex flex-col items-center justify-center text-[#F3E5AB]">
                          <Coins className="h-7 w-7 text-[#D4AF37] drop-shadow-[0_0_8px_rgba(212,175,55,0.8)]" />
                          <span className="mt-0.5 text-[8px] font-bold tracking-wider uppercase text-[#F3E5AB]">
                            COINS
                          </span>
                        </div>
                      ) : isUk ? (
                        <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#012169] via-[#0B173B] to-[#C8102E]/40">
                          <PlatformBrandIcon
                            platform="uk-accounts"
                            className="h-9 w-9"
                          />
                        </div>
                      ) : (
                        <PlatformBrandIcon
                          platform={col.platform}
                          className="h-8 w-8 transition-transform duration-200 group-hover:scale-110"
                        />
                      )}
                    </div>
                  </div>

                  {/* Mini Corner Accent Badge */}
                  <span
                    className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#07070D] text-white shadow"
                    style={{ backgroundColor: col.ring_color || '#D4AF37' }}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                  </span>
                </div>

                <span className="mt-2 line-clamp-2 w-full text-[11px] font-semibold leading-tight text-zinc-100 group-hover:text-[#F3E5AB]">
                  {col.title}
                </span>
                {col.subtitle && (
                  <span className="mt-0.5 w-full truncate text-[10px] text-zinc-400">
                    {col.subtitle}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
