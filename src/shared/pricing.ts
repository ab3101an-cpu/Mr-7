import type { CoinCalculationResult, CoinPackage } from './types.ts';

export function calculateCoinPrice(
  rawQuantity: number,
  packages: CoinPackage[],
  minQuantity = 30
): CoinCalculationResult {
  const safeMin = Math.max(1, Math.floor(minQuantity));
  const quantity = Number.isFinite(rawQuantity)
    ? Math.max(safeMin, Math.floor(rawQuantity))
    : safeMin;

  const activeSorted = [...packages]
    .filter((p) => p.is_active && p.coins > 0 && p.price > 0)
    .sort((a, b) => a.coins - b.coins);

  if (activeSorted.length === 0) {
    const fallbackRate = 6;
    return {
      quantity,
      totalPrice: Math.round(quantity * fallbackRate),
      unitRate: fallbackRate,
      tierCoins: 30,
      tierPrice: 180,
      isExactPackage: false,
      matchedPackage: null,
      explanation: `Calculated at standard rate of Rs. ${fallbackRate.toFixed(2)} per coin.`,
    };
  }

  const exact = activeSorted.find((p) => p.coins === quantity);
  if (exact) {
    const unitRate = exact.price / exact.coins;
    return {
      quantity,
      totalPrice: exact.price,
      unitRate,
      tierCoins: exact.coins,
      tierPrice: exact.price,
      isExactPackage: true,
      matchedPackage: exact,
      explanation: `Exact official package match: ${exact.coins.toLocaleString()} Coins = Rs. ${exact.price.toLocaleString()} (Rs. ${unitRate.toFixed(2)} / coin).`,
    };
  }

  // Select highest tier threshold <= quantity, otherwise lowest tier
  let selectedTier = activeSorted[0];
  for (const pkg of activeSorted) {
    if (pkg.coins <= quantity) {
      selectedTier = pkg;
    } else {
      break;
    }
  }

  const unitRate = selectedTier.price / selectedTier.coins;
  const totalPrice = Math.round(quantity * unitRate);

  return {
    quantity,
    totalPrice,
    unitRate,
    tierCoins: selectedTier.coins,
    tierPrice: selectedTier.price,
    isExactPackage: false,
    matchedPackage: null,
    explanation: `Uses the ${selectedTier.coins.toLocaleString()} Coins tier rate (Rs. ${selectedTier.price.toLocaleString()} ÷ ${selectedTier.coins.toLocaleString()} = Rs. ${unitRate.toFixed(2)}/coin) × ${quantity.toLocaleString()} coins.`,
  };
}

export function calculatePollCampaignPrice(
  rawQuantity: number,
  minQuantity = 50,
  unitRate = 1.5
): { quantity: number; totalPrice: number; unitRate: number } {
  const safeMin = Math.max(1, Math.floor(minQuantity));
  const quantity = Number.isFinite(rawQuantity)
    ? Math.max(safeMin, Math.floor(rawQuantity))
    : safeMin;
  const safeRate = unitRate > 0 ? unitRate : 1.5;
  return {
    quantity,
    totalPrice: Math.round(quantity * safeRate),
    unitRate: safeRate,
  };
}

export function calculateChannelFollowersPrice(
  rawQuantity: number,
  minQuantity = 100,
  unitRate = 2.0
): { quantity: number; totalPrice: number; unitRate: number } {
  const safeMin = Math.max(1, Math.floor(minQuantity));
  const quantity = Number.isFinite(rawQuantity)
    ? Math.max(safeMin, Math.floor(rawQuantity))
    : safeMin;
  const safeRate = unitRate > 0 ? unitRate : 2.0;
  return {
    quantity,
    totalPrice: Math.round(quantity * safeRate),
    unitRate: safeRate,
  };
}

export function buildWhatsAppOrderMessage(params: {
  customerName: string;
  customerPhone: string;
  service: string;
  packageName: string;
  quantity: number;
  totalAmount: number;
  orderDate: string;
  orderCode: string;
  instructions?: string;
  paymentMethod?: string;
  paymentMethodLabel?: string;
  paymentAccountNumber?: string;
  paymentAccountTitle?: string;
  paymentStatusLabel?: string;
  transactionId?: string;
  screenshotUrl?: string;
  easypaisaAccountNumber?: string;
  easypaisaAccountTitle?: string;
  jazzcashAccountNumber?: string;
  jazzcashAccountTitle?: string;
  extraAccounts?: Array<{ label: string; accountNumber: string; accountTitle: string }>;
}): string {
  const isCashOnWhatsapp = !params.paymentMethod || params.paymentMethod === 'cash_on_whatsapp';
  const lines = [
    isCashOnWhatsapp ? 'MR7 New Order' : 'MR7 New Order (Payment Done)',
    '',
    `Order Reference: ${params.orderCode}`,
    `Customer Name: ${params.customerName}`,
    `Customer Number: ${params.customerPhone}`,
    `Service: ${params.service}`,
    `Package: ${params.packageName}`,
    `Quantity: ${params.quantity.toLocaleString()}`,
    `Total Price: Rs. ${params.totalAmount.toLocaleString()}`,
    `Date: ${params.orderDate}`,
  ];
  if (params.instructions && params.instructions.trim()) {
    lines.push(`Notes: ${params.instructions.trim()}`);
  }

  lines.push('');
  lines.push(`Payment Method: ${params.paymentMethodLabel || (isCashOnWhatsapp ? 'Cash on WhatsApp' : params.paymentMethod)}`);

  if (isCashOnWhatsapp) {
    const epNum = params.easypaisaAccountNumber || '03049090816';
    const epName = params.easypaisaAccountTitle || 'Muhammad Ahmad';
    const jcNum = params.jazzcashAccountNumber || '03049090816';
    const jcName = params.jazzcashAccountTitle || 'Muhammad Ahmad';
    lines.push('--- Payment Accounts (Pay & Send Screenshot Here) ---');
    lines.push(`EasyPaisa Number: ${epNum} (Name: ${epName})`);
    lines.push(`JazzCash Number: ${jcNum} (Name: ${jcName})`);
    if (Array.isArray(params.extraAccounts)) {
      for (const extra of params.extraAccounts) {
        if (extra.accountNumber) {
          lines.push(
            `${extra.label}: ${extra.accountNumber}${extra.accountTitle ? ` (Name: ${extra.accountTitle})` : ''}`
          );
        }
      }
    }
    lines.push('Payment Method: EasyPaisa / JazzCash');
    lines.push('Please complete payment on any account above and send your payment screenshot here.');
  } else {
    if (params.paymentAccountNumber) {
      lines.push(
        `Paid To: ${params.paymentAccountNumber}${params.paymentAccountTitle ? ` (Name: ${params.paymentAccountTitle})` : ''}`
      );
    }
    if (params.paymentStatusLabel) {
      lines.push(`Payment Status: ${params.paymentStatusLabel}`);
    }
    if (params.transactionId) {
      lines.push(`Transaction ID: ${params.transactionId}`);
    }
    if (params.screenshotUrl) {
      lines.push(`Payment Screenshot: ${params.screenshotUrl}`);
    }
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const cleanNumber = whatsappNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}
