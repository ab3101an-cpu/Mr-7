import React from 'react';
import type { PageRoute, SiteSettings } from '../shared/types.ts';
import { BrandMark, PlatformBrandIcon } from './BrandMark.tsx';
import type { InfoModalTopic } from './Navbar.tsx';

interface FooterProps {
  settings: SiteSettings;
  onOpenInfoModal: (topic: InfoModalTopic) => void;
  onNavigateRoute: (route: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onOpenInfoModal,
  onNavigateRoute,
}) => {
  const collectionLinks: Array<{ route: PageRoute; label: string }> = [
    { route: 'tiktok-coins', label: 'TikTok Coins' },
    { route: 'uk-accounts', label: 'UK TikTok Accounts' },
    { route: 'tiktok-services', label: 'TikTok Services' },
    { route: 'instagram-services', label: 'Instagram Services' },
    { route: 'youtube-services', label: 'YouTube Services' },
    { route: 'facebook-services', label: 'Facebook Services' },
    { route: 'whatsapp-services', label: 'WhatsApp Campaigns' },
  ];

  return (
    <footer className="border-t border-white/10 bg-[#050509] py-14 text-sm text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandMark
              brandName={settings.brandName}
              logoUrl={settings.logoUrl}
              size="md"
            />
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-zinc-400">
              {settings.brandName} is an international digital social media marketplace
              delivering authorized TikTok coins, UK account consulting, and legitimate
              multi-platform growth campaigns.
            </p>
            <div className="mt-5 flex items-center gap-3">
              {(
                ['tiktok', 'instagram', 'youtube', 'facebook', 'whatsapp'] as const
              ).map((plat) => (
                <a
                  key={plat}
                  href={settings.socialLinks[plat] || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={plat}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#10101A] transition-colors hover:border-[#06B6D4]/60"
                >
                  <PlatformBrandIcon platform={plat} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <h4 className="text-xs font-semibold tracking-wider text-[#06B6D4] uppercase">
              Collections
            </h4>
            <ul className="mt-4 space-y-2 text-xs">
              {collectionLinks.map((col) => (
                <li key={col.route}>
                  <button
                    type="button"
                    onClick={() => onNavigateRoute(col.route)}
                    className="hover:text-[#F3E5AB] transition-colors"
                  >
                    {col.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold tracking-wider text-[#EC4899] uppercase">
              Company &amp; Legal
            </h4>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('about')}
                  className="hover:text-[#F3E5AB] transition-colors"
                >
                  About MR7
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateRoute('success-stories')}
                  className="hover:text-[#F3E5AB] transition-colors"
                >
                  Success Stories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('privacy')}
                  className="hover:text-[#F3E5AB] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('terms')}
                  className="hover:text-[#F3E5AB] transition-colors"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoModal('refund')}
                  className="hover:text-[#F3E5AB] transition-colors"
                >
                  Refund Policy
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="text-xs font-semibold tracking-wider text-[#F3E5AB] uppercase">
              Contact
            </h4>
            <ul className="mt-4 space-y-2 text-xs">
              <li className="font-mono-tabular text-zinc-200">
                {settings.whatsappDisplay}
              </li>
              <li className="truncate text-zinc-300">{settings.contactEmail}</li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateRoute('contact-us')}
                  className="text-[#06B6D4] hover:text-[#F3E5AB]"
                >
                  Contact &amp; Tracking
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© 2026 {settings.brandName}. All Rights Reserved.</p>
          <p>Authorized &amp; Platform-Compliant Digital Services</p>
        </div>
      </div>
    </footer>
  );
};
