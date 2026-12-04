import React, { useState } from 'react';
import {
  Building2,
  Coins,
  CreditCard,
  MessageCircle,
  Smartphone,
  Wallet,
} from 'lucide-react';

export const PAYMENT_LOGO_PRESETS: Array<{
  value: string;
  label: string;
  accent: string;
}> = [
  { value: 'preset:easypaisa', label: 'EasyPaisa Logo', accent: '#25D366' },
  { value: 'preset:jazzcash', label: 'JazzCash Logo', accent: '#EC4899' },
  { value: 'preset:whatsapp', label: 'WhatsApp Cash Logo', accent: '#25D366' },
  { value: 'preset:sadapay', label: 'SadaPay Logo', accent: '#06B6D4' },
  { value: 'preset:nayapay', label: 'NayaPay Logo', accent: '#F97316' },
  { value: 'preset:raast', label: 'Raast ID Logo', accent: '#10B981' },
  { value: 'preset:bank', label: 'Bank Account Logo', accent: '#2563EB' },
  { value: 'preset:card', label: 'Card / IBAN Logo', accent: '#D4AF37' },
  { value: 'preset:crypto', label: 'Crypto / USDT Logo', accent: '#EAB308' },
];

interface PaymentMethodLogoProps {
  logoUrl?: string;
  label?: string;
  accentColor?: string;
  sizeClass?: string;
}

export const PaymentMethodLogo: React.FC<PaymentMethodLogoProps> = ({
  logoUrl = '',
  label = 'Payment',
  accentColor = '#06B6D4',
  sizeClass = 'h-8 w-8',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const trimmed = (logoUrl || '').trim();

  if (trimmed && !trimmed.startsWith('preset:') && !imgFailed) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#090910] ${sizeClass}`}
      >
        <img
          src={trimmed}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  switch (trimmed.toLowerCase()) {
    case 'preset:whatsapp':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#25D366]/18 border border-[#25D366]/45 text-[#25D366] ${sizeClass}`}
        >
          <MessageCircle className="h-[55%] w-[55%]" />
        </span>
      );
    case 'preset:easypaisa':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0B2918] border border-[#25D366]/55 font-display text-[11px] font-extrabold tracking-tight text-[#25D366] ${sizeClass}`}
          title="EasyPaisa"
        >
          EP
        </span>
      );
    case 'preset:jazzcash':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#2B0C1E] border border-[#EC4899]/55 font-display text-[11px] font-extrabold tracking-tight text-[#EC4899] ${sizeClass}`}
          title="JazzCash"
        >
          JC
        </span>
      );
    case 'preset:sadapay':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0A252C] border border-[#06B6D4]/55 font-display text-[11px] font-extrabold tracking-tight text-[#06B6D4] ${sizeClass}`}
          title="SadaPay"
        >
          SP
        </span>
      );
    case 'preset:nayapay':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#2A1508] border border-orange-500/55 font-display text-[11px] font-extrabold tracking-tight text-orange-400 ${sizeClass}`}
          title="NayaPay"
        >
          NP
        </span>
      );
    case 'preset:raast':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0A251B] border border-emerald-400/55 ${sizeClass}`}
          title="Raast"
        >
          <Smartphone className="h-[55%] w-[55%] text-emerald-400" />
        </span>
      );
    case 'preset:bank':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0D1A36] border border-[#2563EB]/55 text-[#60A5FA] ${sizeClass}`}
          title="Bank Transfer"
        >
          <Building2 className="h-[55%] w-[55%]" />
        </span>
      );
    case 'preset:card':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#221A09] border border-[#D4AF37]/55 text-[#F3E5AB] ${sizeClass}`}
          title="Card / Account"
        >
          <CreditCard className="h-[55%] w-[55%]" />
        </span>
      );
    case 'preset:crypto':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#231C08] border border-yellow-500/55 text-yellow-400 ${sizeClass}`}
          title="Crypto"
        >
          <Coins className="h-[55%] w-[55%]" />
        </span>
      );
    default:
      return (
        <span
          style={{ borderColor: `${accentColor}66`, color: accentColor }}
          className={`inline-flex shrink-0 items-center justify-center rounded-lg border bg-[#10101A] ${sizeClass}`}
        >
          <Wallet className="h-[55%] w-[55%]" />
        </span>
      );
  }
};
