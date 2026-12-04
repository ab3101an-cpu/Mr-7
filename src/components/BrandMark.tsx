import React, { useState } from 'react';

interface BrandMarkProps {
  brandName?: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  brandName = 'MR7',
  logoUrl = '/src/assets/images/mr7_dp_emblem_1796314887546.jpg',
  size = 'md',
}) => {
  const [imgErr, setImgErr] = useState(false);
  const iconDim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-16 w-16' : 'h-10 w-10';
  const textClass =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full p-[2px] mr7-story-ring shadow-[0_0_16px_rgba(124,58,237,0.45)] ${iconDim}`}
      >
        {!imgErr && logoUrl ? (
          <img
            src={logoUrl}
            alt={brandName}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="h-full w-full rounded-full object-cover bg-[#07070B]"
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            className="h-full w-full rounded-full bg-[#07070B]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="mr7NeonGold" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F3E5AB" />
                <stop offset="45%" stopColor="#D4AF37" />
                <stop offset="80%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="30" fill="#07070B" />
            <path
              d="M14 42V22L22 33L30 22V42"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M36 22H50L40 44"
              stroke="url(#mr7NeonGold)"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <span
        className={`font-display font-bold tracking-[0.08em] text-white ${textClass}`}
      >
        {brandName.replace(/7$/, '')}
        {brandName.endsWith('7') ? (
          <span className="mr7-vibrant-text">7</span>
        ) : null}
      </span>
    </span>
  );
};

interface PlatformBrandIconProps {
  platform: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp' | 'uk-accounts';
  className?: string;
}

export const PlatformBrandIcon: React.FC<PlatformBrandIconProps> = ({
  platform,
  className = 'h-6 w-6',
}) => {
  switch (platform) {
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"
            fill="#00F2EA"
            transform="translate(-0.6 -0.4)"
          />
          <path
            d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"
            fill="#FF0050"
            transform="translate(0.6 0.4)"
          />
          <path
            d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="igGrad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F58529" />
              <stop offset="35%" stopColor="#DD2A7B" />
              <stop offset="70%" stopColor="#8134AF" />
              <stop offset="100%" stopColor="#515BD4" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#igGrad)" />
          <circle cx="12" cy="12" r="4.2" stroke="#FFFFFF" strokeWidth="1.9" />
          <circle cx="17.3" cy="6.7" r="1.2" fill="#FFFFFF" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.43Z"
            fill="#FF0000"
          />
          <path d="m9.75 15.02 5.75-3.27-5.75-3.27v6.54Z" fill="#FFFFFF" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path
            d="M15.4 12.8l.45-2.9h-2.78V8.02c0-.8.39-1.57 1.64-1.57H16V3.98s-1.15-.2-2.25-.2c-2.3 0-3.8 1.39-3.8 3.91V9.9H7.4v2.9h2.55v7.02a10.1 10.1 0 0 0 3.12 0V12.8h2.33Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#25D366" />
          <path
            d="M16.45 14.37c-.24-.12-1.43-.71-1.65-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.01-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.43-.58 1.63-1.15.2-.57.2-1.06.14-1.15-.06-.1-.22-.16-.46-.28Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'uk-accounts':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <clipPath id="ukRound">
            <circle cx="12" cy="12" r="10" />
          </clipPath>
          <g clipPath="url(#ukRound)">
            <rect x="2" y="2" width="20" height="20" fill="#012169" />
            <path d="M2 2L22 22M22 2L2 22" stroke="#FFFFFF" strokeWidth="3.2" />
            <path d="M2 2L22 22M22 2L2 22" stroke="#C8102E" strokeWidth="1.6" />
            <path d="M12 2V22M2 12H22" stroke="#FFFFFF" strokeWidth="4.6" />
            <path d="M12 2V22M2 12H22" stroke="#C8102E" strokeWidth="2.6" />
          </g>
          <circle cx="12" cy="12" r="10" stroke="#D4AF37" strokeWidth="1.2" />
        </svg>
      );
  }
};
