import crypto from 'crypto';
import dotenv from 'dotenv';
import { and, eq, isNull, sql } from 'drizzle-orm';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {
  checkLoginLockout,
  getAdminAuthMeta,
  getEnvAdminPassword,
  getPrimaryAdmin,
  hashPassword,
  isStrongPassword,
  recordFailedLogin,
  requireAdminAuth,
  requireCustomerAuth,
  resetLoginFailures,
  resolveOptionalCustomerFromRequest,
  signCustomerSessionToken,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedCustomerRequest,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  checkDatabaseHealth,
  db,
  isTransientDbError,
  withDbRetry,
} from './src/db/index.ts';
import {
  createOrderWithRelations,
  ensureDatabaseSeeded,
  findCustomerUserByEmail,
  findCustomerUserById,
  getAdminNotifications,
  getAdvertisements,
  getCategoryIdForPlatform,
  getCoinPackages,
  getCustomersSummary,
  getHomepageCollections,
  getOrCreateFirebaseUser,
  getOrdersForCustomer,
  getOrdersList,
  getPopups,
  getProductReviews,
  getServices,
  getSiteSettings,
  getSuccessStories,
  getUploadsDir,
  getVisitorCounts,
  mapOrderRecord,
  mapUserToCustomerProfile,
  markAllNotificationsRead,
  recordAdEvent,
  recordVisitorHit,
  registerEmailCustomerUser,
  updateCustomerUserProfile,
  updateSiteSettings,
  upsertGoogleCustomerUser,
} from './src/db/repository.ts';
import {
  adminUsers,
  advertisements,
  coinPackages,
  homepageCollections,
  orders,
  payments,
  popups,
  productReviews,
  services,
  successStories,
} from './src/db/schema.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  calculateChannelFollowersPrice,
  calculateCoinPrice,
  calculatePollCampaignPrice,
} from './src/shared/pricing.ts';
import type {
  AdAnalyticsSummary,
  AdPlacement,
  AdType,
  AdminOverviewStats,
  CustomPaymentMethodConfig,
  OrderStatus,
  ProductFaqItem,
  ProductPackageOption,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function isSafeHref(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeUrl(url: unknown, fallback = ''): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://') return fallback;
  if (isSafeHref(trimmed)) return trimmed;
  if (
    !trimmed.includes(':') &&
    !trimmed.startsWith('/') &&
    !trimmed.startsWith('#') &&
    /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)
  ) {
    const withHttps = `https://${trimmed}`;
    if (isSafeHref(withHttps)) return withHttps;
  }
  return fallback;
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizePaymentLogo(logo: unknown, fallback: string): string {
  if (typeof logo !== 'string') return fallback;
  const trimmed = logo.trim().slice(0, 400);
  if (!trimmed) return fallback;
  if (/^preset:[a-z0-9_-]{2,32}$/i.test(trimmed)) return trimmed.toLowerCase();
  return sanitizeUrl(trimmed, fallback);
}

function sanitizeHexColor(color: unknown, fallback = '#06B6D4'): string {
  if (typeof color !== 'string') return fallback;
  const trimmed = color.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '28mb' }));

  const allowedOrigins = new Set(
    [process.env.APP_URL, process.env.CORS_ORIGIN]
      .filter((v): v is string => Boolean(v && v.trim()))
      .map((v) => {
        try {
          return new URL(v.trim()).origin;
        } catch {
          return v.trim();
        }
      })
  );

  app.use(['/api', '/uploads'], (req, res, next) => {
    const reqOrigin = String(req.headers.origin || '').trim();
    if (reqOrigin) {
      if (allowedOrigins.size === 0 || allowedOrigins.has(reqOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', reqOrigin);
        res.setHeader('Vary', 'Origin');
      }
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Serve uploaded assets with strict path confinement
  app.get('/uploads/:filename', (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|mp4)$/.test(filename)) {
      res.status(400).send('Invalid filename');
      return;
    }
    const uploadsDir = getUploadsDir();
    const resolved = path.resolve(uploadsDir, filename);
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.sendFile(resolved);
  });

  app.get('/api/health', async (_req, res) => {
    const dbOk = await checkDatabaseHealth();
    res.json({
      status: dbOk ? 'ok' : 'warming',
      service: 'mr7-api',
      database: 'cloudsql-postgresql',
      databaseReady: dbOk,
    });
  });

  // Public Storefront Bootstrap (cold-start resilient, never cached on error)
  app.get('/api/storefront', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
      const payload = await withDbRetry(async () => {
        await ensureDatabaseSeeded();
        const [
          settings,
          collections,
          coins,
          serviceList,
          storyList,
          popupList,
          adList,
          reviewList,
        ] = await Promise.all([
          getSiteSettings(),
          getHomepageCollections(false),
          getCoinPackages(false),
          getServices(false),
          getSuccessStories(false),
          getPopups(false),
          getAdvertisements(false, true),
          getProductReviews(false),
        ]);
        return {
          settings,
          collections,
          coinPackages: coins,
          services: serviceList,
          stories: storyList,
          popups: popupList,
          advertisements: adList,
          reviews: reviewList,
        };
      }, 'api-storefront', 4);

      res.json(payload);
    } catch (err) {
      const transient = isTransientDbError(err);
      console.error('Storefront load error:', err);
      res.status(transient ? 503 : 500).json({
        error: transient
          ? 'MR7 database service is starting up. Retrying connection shortly.'
          : 'Unable to load MR7 marketplace services from the server.',
        retryable: true,
      });
    }
  });

  // Public Website Visitor Tracking
  app.post('/api/visitors/track', async (req, res) => {
    try {
      const b = req.body as { visitorKey?: string; pageRoute?: string };
      const rawKey = String(b.visitorKey || '').trim();
      const visitorKey =
        rawKey && /^[a-zA-Z0-9_-]{8,80}$/.test(rawKey)
          ? rawKey
          : `v_${crypto.randomBytes(8).toString('hex')}`;
      const pageRoute = String(b.pageRoute || 'home').trim().slice(0, 60);
      const userAgent = String(req.headers['user-agent'] || '').slice(0, 200);
      await recordVisitorHit(visitorKey, pageRoute, userAgent);
      res.json({ tracked: true, visitorKey });
    } catch (err) {
      console.error('Visitor track route error:', err);
      res.json({ tracked: false });
    }
  });

  const saveValidatedMediaBuffer = (
    ext: 'png' | 'jpg' | 'webp' | 'mp4',
    buffer: Buffer
  ): { ok: true; url: string; mediaType: 'image' | 'video' } | { ok: false; error: string } => {
    if (ext === 'mp4') {
      if (buffer.length > 20 * 1024 * 1024) {
        return { ok: false, error: 'Video size must not exceed 20 MB.' };
      }
      const isMp4 = buffer.length > 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp';
      if (!isMp4) {
        return { ok: false, error: 'Uploaded file signature does not match MP4 format.' };
      }
    } else {
      if (buffer.length > 3 * 1024 * 1024) {
        return { ok: false, error: 'Image size must not exceed 3 MB.' };
      }
      const isPng =
        buffer.length > 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
      const isJpg =
        buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isWebp =
        buffer.length > 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      if ((ext === 'png' && !isPng) || (ext === 'jpg' && !isJpg) || (ext === 'webp' && !isWebp)) {
        return { ok: false, error: 'Uploaded file signature does not match declared image type.' };
      }
    }

    const safeFilename = `mr7-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const uploadsDir = getUploadsDir();
    const targetPath = path.resolve(uploadsDir, safeFilename);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      return { ok: false, error: 'Invalid upload path.' };
    }

    fs.writeFileSync(targetPath, buffer);
    return {
      ok: true,
      url: `/uploads/${safeFilename}`,
      mediaType: ext === 'mp4' ? 'video' : 'image',
    };
  };

  // Public Customer Payment Screenshot Upload (PNG/JPEG/WebP only, magic-byte verified, max 3 MB)
  app.post('/api/payments/upload-screenshot', (req, res) => {
    try {
      const b = req.body as { dataUrl?: string };
      const dataUrl = String(b.dataUrl || '');
      const imgMatch = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!imgMatch) {
        res.status(400).json({ error: 'Only PNG, JPEG, or WebP screenshot images are supported.' });
        return;
      }
      const extMap: Record<string, 'png' | 'jpg' | 'webp'> = {
        png: 'png',
        jpeg: 'jpg',
        jpg: 'jpg',
        webp: 'webp',
      };
      const ext = extMap[imgMatch[1]];
      const buffer = Buffer.from(imgMatch[2], 'base64');
      const result = saveValidatedMediaBuffer(ext, buffer);
      if (result.ok === false) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.status(201).json({ url: result.url });
    } catch (err) {
      console.error('Payment screenshot upload error:', err);
      res.status(500).json({ error: 'Unable to upload payment screenshot.' });
    }
  });

  // Public Order Creation (transactional: customers + orders + order_items + payments + notifications)
  app.post('/api/orders', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const customerName = String(body.customerName || '').trim().slice(0, 120);
      const customerPhone = String(body.customerPhone || '').trim().slice(0, 40);
      const instructions = String(body.instructions || '').trim().slice(0, 800);
      const rawMetadata =
        body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
          ? (body.metadata as Record<string, unknown>)
          : {};

      if (customerName.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!/^[+\d\s()-]{7,25}$/.test(customerPhone)) {
        res.status(400).json({ error: 'Please enter a valid WhatsApp phone number.' });
        return;
      }

      const [settings, packages, serviceRows] = await Promise.all([
        getSiteSettings(),
        getCoinPackages(false),
        getServices(false),
      ]);

      const resolveVerifiedLineItem = (item: Record<string, unknown>) => {
        const orderKind = String(item.orderKind || 'service').trim();
        const rawQuantity = Number(item.quantity || 1);
        const itemName = String(item.serviceName || '').trim().slice(0, 140);
        const pkgName = String(item.packageName || '').trim().slice(0, 140);
        const plat = String(item.platform || 'general').trim().slice(0, 40);
        const itemMeta =
          item.metadata && typeof item.metadata === 'object' && !Array.isArray(item.metadata)
            ? (item.metadata as Record<string, unknown>)
            : rawMetadata;

        let quantity = Number.isFinite(rawQuantity) ? Math.max(1, Math.floor(rawQuantity)) : 1;

        if (orderKind === 'coins') {
          const calc = calculateCoinPrice(quantity, packages, settings.coinMinQuantity);
          quantity = calc.quantity;
          return {
            serviceId: undefined,
            serviceName: itemName || 'TikTok Coins (Authorized Recharge)',
            packageName: pkgName || `${quantity.toLocaleString()} Coins`,
            platform: 'tiktok',
            quantity,
            unitPrice: Math.round(calc.unitRate * 100) / 100,
            totalAmount: calc.totalPrice,
          };
        }

        if (orderKind === 'poll') {
          const pollLink = String(itemMeta.pollLink || rawMetadata.pollLink || '').trim();
          const pollOption = String(itemMeta.pollOption || rawMetadata.pollOption || 'A')
            .trim()
            .toUpperCase();
          if (pollLink && !isSafeHref(pollLink)) {
            throw new Error('Please provide a valid WhatsApp channel or poll URL.');
          }
          if (!['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].includes(pollOption)) {
            throw new Error('Please select a valid poll option (A–H).');
          }
          const calc = calculatePollCampaignPrice(
            quantity,
            settings.pollMinQuantity,
            settings.pollUnitRate
          );
          return {
            serviceId: undefined,
            serviceName: itemName || 'WhatsApp Poll Campaign',
            packageName: pkgName || `Option ${pollOption} Campaign`,
            platform: 'whatsapp',
            quantity: calc.quantity,
            unitPrice: Math.round(settings.pollUnitRate),
            totalAmount: calc.totalPrice,
          };
        }

        if (orderKind === 'whatsapp_channel') {
          const channelLink = String(itemMeta.channelLink || rawMetadata.channelLink || '').trim();
          if (channelLink && !isSafeHref(channelLink)) {
            throw new Error('Please provide a valid WhatsApp channel URL.');
          }
          const calc = calculateChannelFollowersPrice(
            quantity,
            settings.channelMinQuantity,
            settings.channelUnitRate
          );
          return {
            serviceId: undefined,
            serviceName: itemName || 'WhatsApp Channel Followers',
            packageName: pkgName || `${calc.quantity.toLocaleString()} Followers Outreach`,
            platform: 'whatsapp',
            quantity: calc.quantity,
            unitPrice: Math.round(settings.channelUnitRate),
            totalAmount: calc.totalPrice,
          };
        }

        const serviceId = Number(item.serviceId);
        const matched = Number.isFinite(serviceId)
          ? serviceRows.find((s) => s.id === serviceId)
          : serviceRows.find((s) => s.name === itemName);
        if (!matched) {
          throw new Error('Selected service is unavailable.');
        }

        const matchedOption = matched.package_options.find((opt) => opt.name === pkgName);
        const unitPrice = matchedOption ? matchedOption.price : matched.sale_price;
        return {
          serviceId: matched.id,
          serviceName: matched.name,
          packageName: matchedOption ? matchedOption.name : pkgName || matched.category,
          platform: plat || matched.platform,
          quantity,
          unitPrice,
          totalAmount: Math.round(unitPrice * quantity),
        };
      };

      const rawItems = Array.isArray(body.items) ? body.items : null;
      let serviceName = String(body.serviceName || '').trim().slice(0, 140);
      let packageName = String(body.packageName || '').trim().slice(0, 140);
      let platform = String(body.platform || 'general').trim().slice(0, 40);
      let quantity = 1;
      let totalAmount = 0;

      const safeMetadata: Record<string, string | number | boolean> = {};
      for (const [k, v] of Object.entries(rawMetadata)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          safeMetadata[k.slice(0, 40)] =
            typeof v === 'string' ? v.trim().slice(0, 300) : v;
        }
      }

      let resolvedLineItems: Array<{
        serviceId?: number;
        serviceName: string;
        packageName: string;
        platform: string;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
      }> = [];

      if (rawItems && rawItems.length > 0) {
        const verifiedItems = rawItems
          .slice(0, 25)
          .map((it) => resolveVerifiedLineItem(it as Record<string, unknown>));
        totalAmount = verifiedItems.reduce((acc, it) => acc + it.totalAmount, 0);
        quantity = verifiedItems.reduce((acc, it) => acc + it.quantity, 0);
        resolvedLineItems = verifiedItems.map((it) => ({
          serviceId: it.serviceId,
          serviceName: it.serviceName,
          packageName: it.packageName,
          platform: it.platform,
          quantity: it.quantity,
          unitPrice: Math.round(it.unitPrice),
          lineTotal: it.totalAmount,
        }));
        if (verifiedItems.length === 1) {
          serviceName = verifiedItems[0].serviceName;
          packageName = verifiedItems[0].packageName;
          platform = verifiedItems[0].platform;
        } else {
          serviceName = verifiedItems
            .map((i) => `${i.serviceName} (×${i.quantity})`)
            .join(' + ')
            .slice(0, 140);
          packageName = `${verifiedItems.length} Cart Items`;
          platform = verifiedItems[0].platform;
        }
        safeMetadata.cartSummary = verifiedItems
          .map((i) => `${i.serviceName} [${i.packageName}] × ${i.quantity} = Rs. ${i.totalAmount}`)
          .join(' | ')
          .slice(0, 500);
      } else {
        if (!serviceName) {
          res.status(400).json({ error: 'Selected service is required.' });
          return;
        }
        const single = resolveVerifiedLineItem(body);
        serviceName = single.serviceName;
        packageName = single.packageName;
        platform = single.platform;
        quantity = single.quantity;
        totalAmount = single.totalAmount;
        resolvedLineItems = [
          {
            serviceId: single.serviceId,
            serviceName: single.serviceName,
            packageName: single.packageName,
            platform: single.platform,
            quantity: single.quantity,
            unitPrice: Math.round(single.unitPrice),
            lineTotal: single.totalAmount,
          },
        ];
      }

      const rawPaymentMethod = String(body.paymentMethod || 'cash_on_whatsapp')
        .trim()
        .slice(0, 64);
      const payCfg = settings.paymentConfig;
      const customMethodList = Array.isArray(payCfg.customMethods) ? payCfg.customMethods : [];
      const matchedCustomMethod = customMethodList.find((m) => m.id === rawPaymentMethod);

      let paymentMethod = 'cash_on_whatsapp';
      if (['cash_on_whatsapp', 'easypaisa', 'jazzcash'].includes(rawPaymentMethod)) {
        paymentMethod = rawPaymentMethod;
      } else if (matchedCustomMethod) {
        paymentMethod = matchedCustomMethod.id;
      } else {
        res.status(400).json({ error: 'Selected payment method is unavailable.' });
        return;
      }

      if (paymentMethod === 'cash_on_whatsapp' && !payCfg.cashOnWhatsapp.enabled) {
        res.status(400).json({ error: 'Cash on WhatsApp is currently disabled.' });
        return;
      }
      if (paymentMethod === 'easypaisa' && !payCfg.easypaisa.enabled) {
        res.status(400).json({ error: 'EasyPaisa payment method is currently disabled.' });
        return;
      }
      if (paymentMethod === 'jazzcash' && !payCfg.jazzcash.enabled) {
        res.status(400).json({ error: 'JazzCash payment method is currently disabled.' });
        return;
      }
      if (matchedCustomMethod && !matchedCustomMethod.enabled) {
        res
          .status(400)
          .json({ error: `${matchedCustomMethod.label} payment method is currently disabled.` });
        return;
      }

      const rawTransactionId = String(body.transactionId || '').trim().slice(0, 60);
      const rawScreenshotUrl = String(body.paymentScreenshotUrl || '').trim();
      const validScreenshotUrl = /^\/uploads\/mr7-[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(
        rawScreenshotUrl
      )
        ? rawScreenshotUrl
        : '';

      if (rawScreenshotUrl && !validScreenshotUrl) {
        res.status(400).json({ error: 'Invalid payment screenshot file reference.' });
        return;
      }
      if (validScreenshotUrl) {
        const uploadsDir = getUploadsDir();
        const resolvedShot = path.resolve(uploadsDir, path.basename(validScreenshotUrl));
        if (!resolvedShot.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolvedShot)) {
          res.status(400).json({ error: 'Uploaded payment screenshot file was not found. Please re-upload.' });
          return;
        }
      }

      let paymentStatus: 'pending' | 'verified' = 'pending';
      let paymentReference = '';
      let paymentMethodLabel = payCfg.cashOnWhatsapp.label || 'Cash on WhatsApp';
      let paymentAccountNumber = '';
      let paymentAccountTitle = '';

      if (paymentMethod !== 'cash_on_whatsapp') {
        const acct =
          paymentMethod === 'easypaisa'
            ? payCfg.easypaisa
            : paymentMethod === 'jazzcash'
              ? payCfg.jazzcash
              : matchedCustomMethod!;
        const requiresProof =
          paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash'
            ? true
            : matchedCustomMethod?.requiresProof !== false;

        paymentMethodLabel = acct.label || paymentMethod;
        paymentAccountNumber = acct.accountNumber;
        paymentAccountTitle = acct.accountTitle;

        if (requiresProof && !rawTransactionId && !validScreenshotUrl) {
          res.status(400).json({
            error: `Please enter your ${paymentMethodLabel} Transaction ID or upload your payment screenshot.`,
          });
          return;
        }
        if (rawTransactionId) {
          if (!/^[a-zA-Z0-9_.-]{4,40}$/.test(rawTransactionId)) {
            res.status(400).json({
              error: 'Transaction ID must be 4–40 characters (letters, numbers, -, _, .).',
            });
            return;
          }
          const existingTid = await db
            .select({ id: payments.id, status: payments.status })
            .from(payments)
            .where(eq(payments.reference, rawTransactionId))
            .limit(1);
          if (existingTid.length > 0 && existingTid[0].status !== 'cancelled') {
            res.status(400).json({
              error:
                'This Transaction ID has already been verified on an earlier order. Please enter a new TID or upload your payment screenshot.',
            });
            return;
          }
        }

        const hasProofSubmitted = Boolean(rawTransactionId || validScreenshotUrl);
        paymentStatus = hasProofSubmitted ? 'verified' : 'pending';
        paymentReference = rawTransactionId || validScreenshotUrl;
        safeMetadata.paymentMethod = paymentMethodLabel;
        if (paymentAccountNumber) safeMetadata.paymentAccountNumber = paymentAccountNumber;
        if (paymentAccountTitle) safeMetadata.paymentAccountTitle = paymentAccountTitle;
        safeMetadata.paymentStatus = hasProofSubmitted
          ? 'Payment Done (Verified)'
          : `${paymentMethodLabel} (Pending Verification)`;
        if (rawTransactionId) safeMetadata.transactionId = rawTransactionId;
        if (validScreenshotUrl) safeMetadata.paymentScreenshot = validScreenshotUrl;
      } else {
        safeMetadata.paymentMethod = paymentMethodLabel;
        safeMetadata.paymentStatus = 'Cash on WhatsApp (Pending Payment)';
      }

      const now = new Date();
      const randomSuffix = crypto.randomInt(1000, 9999);
      const orderCode = `MR7-${now.getUTCFullYear()}-${randomSuffix}${Date.now()
        .toString()
        .slice(-2)}`;

      if (!paymentReference) {
        paymentReference = orderCode;
      }

      const linkedCustomer = await resolveOptionalCustomerFromRequest(req);
      const order = await createOrderWithRelations({
        orderCode,
        userId: linkedCustomer?.id ?? null,
        customerEmail: linkedCustomer?.email || '',
        customerName,
        customerPhone,
        serviceName,
        packageName: packageName || serviceName,
        platform,
        quantity,
        totalAmount,
        instructions,
        metadata: safeMetadata,
        paymentMethod,
        paymentStatus,
        paymentReference,
        trackingNote:
          paymentStatus === 'verified'
            ? `Payment Done & Verified via ${paymentMethodLabel}${rawTransactionId ? ` (TID: ${rawTransactionId})` : ' (Screenshot Verified)'}. Queued for fast delivery.`
            : paymentMethod === 'cash_on_whatsapp'
              ? 'Order placed (Cash on WhatsApp). Send payment & screenshot on WhatsApp to start delivery.'
              : `Order placed via ${paymentMethodLabel}. Complete payment and confirm on WhatsApp.`,
        lineItems: resolvedLineItems,
      });

      const formattedDate = now.toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      });

      const hostHeader = String(req.get('x-forwarded-host') || req.get('host') || '').trim();
      const protoHeader = String(req.get('x-forwarded-proto') || req.protocol || 'https')
        .split(',')[0]
        .trim();
      const fullScreenshotLink =
        validScreenshotUrl && hostHeader
          ? `${protoHeader}://${hostHeader}${validScreenshotUrl}`
          : validScreenshotUrl;

      const waMessage = buildWhatsAppOrderMessage({
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        service: order.service_name,
        packageName: order.package_name,
        quantity: order.quantity,
        totalAmount: order.total_amount,
        orderDate: formattedDate,
        orderCode: order.order_code,
        instructions: [
          order.instructions,
          typeof safeMetadata.cartSummary === 'string'
            ? `Items: ${safeMetadata.cartSummary}`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
        paymentMethod,
        paymentMethodLabel,
        paymentAccountNumber,
        paymentAccountTitle,
        paymentStatusLabel:
          paymentStatus === 'verified' ? 'Payment Done (Verified)' : 'Pending on WhatsApp',
        transactionId: rawTransactionId || undefined,
        screenshotUrl: fullScreenshotLink || undefined,
        easypaisaAccountNumber: payCfg.easypaisa.accountNumber,
        easypaisaAccountTitle: payCfg.easypaisa.accountTitle,
        jazzcashAccountNumber: payCfg.jazzcash.accountNumber,
        jazzcashAccountTitle: payCfg.jazzcash.accountTitle,
        extraAccounts: customMethodList
          .filter((m) => m.enabled && m.accountNumber)
          .map((m) => ({
            label: m.label,
            accountNumber: m.accountNumber,
            accountTitle: m.accountTitle,
          })),
      });

      const whatsappUrl = buildWhatsAppUrl(settings.whatsappNumber, waMessage);

      res.status(201).json({
        order,
        paymentStatus,
        whatsappMessage: waMessage,
        whatsappUrl,
      });
    } catch (err) {
      const msg = (err as Error).message || 'Failed to create order. Please try again.';
      console.error('Create order error:', err);
      res.status(400).json({ error: msg });
    }
  });

  // Public Order Tracking by Order Code
  app.get('/api/orders/track', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const code = String(req.query.code || '').trim().toUpperCase();
      if (!/^MR7-\d{4}-\d{4,8}$/.test(code)) {
        res.status(400).json({ error: 'Enter a valid order reference (e.g. MR7-2026-123456).' });
        return;
      }
      const rows = await db
        .select()
        .from(orders)
        .where(eq(orders.orderCode, code))
        .limit(1);
      if (rows.length === 0) {
        res.status(404).json({ error: 'No order found with that reference code.' });
        return;
      }
      const mapped = mapOrderRecord(rows[0]);
      const digits = mapped.customer_phone.replace(/\s+/g, '');
      const maskedPhone =
        digits.length > 4 ? `${digits.slice(0, 3)}••••${digits.slice(-3)}` : '••••';
      res.json({
        order: {
          order_code: mapped.order_code,
          customer_name: mapped.customer_name,
          customer_phone_masked: maskedPhone,
          service_name: mapped.service_name,
          package_name: mapped.package_name,
          platform: mapped.platform,
          quantity: mapped.quantity,
          total_amount: mapped.total_amount,
          status: mapped.status,
          tracking_note: mapped.tracking_note,
          tracking_stage: mapped.tracking_stage,
          created_at: mapped.created_at,
          updated_at: mapped.updated_at,
        },
      });
    } catch (err) {
      console.error('Track order error:', err);
      res.status(500).json({ error: 'Unable to track order right now.' });
    }
  });

  // Public Product Review Submission
  app.post('/api/reviews', async (req, res) => {
    try {
      await ensureDatabaseSeeded();
      const b = req.body as Record<string, unknown>;
      const serviceId = Number(b.serviceId);
      const customerName = String(b.customerName || '').trim().slice(0, 80);
      const rating = Math.round(Number(b.rating || 0));
      const comment = String(b.comment || '').trim().slice(0, 600);

      if (
        !Number.isFinite(serviceId) ||
        customerName.length < 2 ||
        rating < 1 ||
        rating > 5 ||
        comment.length < 5
      ) {
        res
          .status(400)
          .json({ error: 'Provide your name, a 1–5 star rating, and a helpful comment.' });
        return;
      }

      const svc = (await getServices(false)).find((s) => s.id === serviceId);
      if (!svc) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }

      const [inserted] = await db
        .insert(productReviews)
        .values({
          serviceId,
          customerName,
          rating,
          comment,
          isVerifiedPurchase: false,
          isApproved: false,
          createdAt: new Date().toISOString(),
        })
        .returning();

      res.status(201).json({
        submitted: true,
        reviewId: inserted.id,
        message: 'Thank you! Your review has been submitted for moderation.',
      });
    } catch (err) {
      console.error('Submit review error:', err);
      res.status(500).json({ error: 'Unable to submit review.' });
    }
  });

  // Public Advertisement Tracking (Impressions & Clicks logged in Cloud SQL)
  app.post('/api/ads/:id/impression', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid advertisement ID.' });
      return;
    }
    const pageRoute = String((req.body as { pageRoute?: string })?.pageRoute || 'home');
    await recordAdEvent(id, 'impression', pageRoute);
    res.json({ tracked: true });
  });

  app.post('/api/ads/:id/click', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid advertisement ID.' });
      return;
    }
    const pageRoute = String((req.body as { pageRoute?: string })?.pageRoute || 'home');
    await recordAdEvent(id, 'click', pageRoute);
    res.json({ tracked: true });
  });

  // ---------------- CUSTOMER AUTH, PROFILE & LIVE ORDER TRACKING ----------------

  app.post('/api/customer/auth/google', async (req, res) => {
    try {
      const b = req.body as { idToken?: string };
      const idToken = String(b.idToken || '').trim();
      if (!idToken) {
        res.status(400).json({ error: 'Missing Google sign-in token.' });
        return;
      }
      const decoded = await adminAuth.verifyIdToken(idToken);
      const userEmail = (decoded.email || '').trim().toLowerCase();
      if (!userEmail || decoded.email_verified === false) {
        res.status(403).json({ error: 'A verified Google email address is required.' });
        return;
      }

      const profile = await upsertGoogleCustomerUser({
        uid: decoded.uid,
        email: userEmail,
        displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
        avatarUrl: typeof decoded.picture === 'string' ? decoded.picture : undefined,
      });

      const token = signCustomerSessionToken(profile.id, profile.email);
      res.json({ token, profile });
    } catch (err) {
      console.error('Customer Google auth error:', err);
      res.status(401).json({ error: 'Unable to verify Google sign-in. Please retry.' });
    }
  });

  app.post('/api/customer/auth/register', async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const displayName = String(b.displayName || '').trim().slice(0, 80);
      const whatsappPhone = String(b.whatsappPhone || '').trim().slice(0, 30);

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid Gmail or email address.' });
        return;
      }
      if (displayName.length < 2) {
        res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
        return;
      }
      if (!isStrongPassword(password)) {
        res.status(400).json({
          error: 'Password must be at least 8 characters with both letters and numbers.',
        });
        return;
      }

      const passwordHash = hashPassword(password);
      const profile = await registerEmailCustomerUser({
        email,
        passwordHash,
        displayName,
        whatsappPhone,
      });

      const token = signCustomerSessionToken(profile.id, profile.email);
      res.status(201).json({ token, profile });
    } catch (err) {
      const msg = (err as Error).message || 'Could not create customer account.';
      res.status(400).json({ error: msg });
    }
  });

  app.post('/api/customer/auth/login', async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');

      if (!email || !password) {
        res.status(400).json({ error: 'Enter both your email and password.' });
        return;
      }

      const userRow = await findCustomerUserByEmail(email);
      if (!userRow) {
        res.status(401).json({ error: 'No account found for this email. Please create an account first.' });
        return;
      }
      if (!userRow.passwordHash) {
        res.status(401).json({
          error: 'This email is linked with Google Sign-In. Please click Continue with Google.',
        });
        return;
      }
      if (!verifyPassword(password, userRow.passwordHash)) {
        res.status(401).json({ error: 'Incorrect email or password.' });
        return;
      }

      const profile = mapUserToCustomerProfile(userRow);
      const token = signCustomerSessionToken(profile.id, profile.email);
      res.json({ token, profile });
    } catch (err) {
      console.error('Customer login error:', err);
      res.status(500).json({ error: 'Sign in failed. Please try again.' });
    }
  });

  app.get(
    '/api/customer/me',
    requireCustomerAuth,
    async (req: AuthenticatedCustomerRequest, res) => {
      try {
        const customer = req.customer!;
        const [profile, customerOrders] = await Promise.all([
          findCustomerUserById(customer.id),
          getOrdersForCustomer(customer.id, customer.email),
        ]);
        if (!profile) {
          res.status(404).json({ error: 'Customer profile not found.' });
          return;
        }
        res.json({ profile, orders: customerOrders });
      } catch (err) {
        console.error('Customer profile load error:', err);
        res.status(500).json({ error: 'Unable to load customer profile.' });
      }
    }
  );

  app.patch(
    '/api/customer/profile',
    requireCustomerAuth,
    async (req: AuthenticatedCustomerRequest, res) => {
      try {
        const customer = req.customer!;
        const b = req.body as Record<string, unknown>;
        const current = await findCustomerUserById(customer.id);
        if (!current) {
          res.status(404).json({ error: 'Customer account not found.' });
          return;
        }

        const displayName = String(b.displayName ?? current.display_name)
          .trim()
          .slice(0, 80);
        const rawHandle = String(b.customerHandle ?? current.customer_handle)
          .trim()
          .replace(/^@+/, '')
          .slice(0, 32);
        const whatsappPhone = String(b.whatsappPhone ?? current.whatsapp_phone)
          .trim()
          .slice(0, 30);
        const socialHandle = String(b.socialHandle ?? current.social_handle)
          .trim()
          .slice(0, 60);
        const bio = String(b.bio ?? current.bio).trim().slice(0, 240);
        const avatarUrl = sanitizeUrl(b.avatarUrl, current.avatar_url);

        if (displayName.length < 2) {
          res.status(400).json({ error: 'Display name must be at least 2 characters.' });
          return;
        }
        if (rawHandle && !/^[a-zA-Z0-9_.-]{3,32}$/.test(rawHandle)) {
          res.status(400).json({
            error: 'Custom ID must be 3–32 letters, numbers, underscores, hyphens, or dots.',
          });
          return;
        }
        if (whatsappPhone && !/^[+\d\s()-]{7,25}$/.test(whatsappPhone)) {
          res.status(400).json({ error: 'Enter a valid WhatsApp phone number.' });
          return;
        }

        const updated = await updateCustomerUserProfile(customer.id, {
          displayName,
          customerHandle: rawHandle || current.customer_handle,
          whatsappPhone,
          socialHandle,
          avatarUrl,
          bio,
        });

        res.json({ profile: updated });
      } catch (err) {
        console.error('Update customer profile error:', err);
        res.status(500).json({ error: 'Failed to save profile changes.' });
      }
    }
  );

  app.get(
    '/api/customer/orders',
    requireCustomerAuth,
    async (req: AuthenticatedCustomerRequest, res) => {
      try {
        const customer = req.customer!;
        const list = await getOrdersForCustomer(customer.id, customer.email);
        res.json({ orders: list });
      } catch (err) {
        console.error('Customer orders error:', err);
        res.status(500).json({ error: 'Unable to load customer orders.' });
      }
    }
  );

  // ---------------- ADMIN AUTH ROUTES ----------------

  app.get('/api/admin/auth/status', async (req, res) => {
    try {
      const header = req.headers.authorization || '';
      let authenticated = false;
      if (header.startsWith('Bearer ')) {
        const decoded = verifySessionToken(header.slice(7).trim());
        if (decoded && decoded.role === 'admin') {
          const admin = await getPrimaryAdmin();
          authenticated = decoded.sub === admin.id;
        }
      }
      const meta = await getAdminAuthMeta(authenticated);
      res.json({
        authenticated,
        ...meta,
      });
    } catch (err) {
      console.error('Admin auth status error:', err);
      res.status(500).json({ error: 'Unable to verify authentication status.' });
    }
  });

  app.post('/api/admin/auth/claim', async (req, res) => {
    try {
      const admin = await getPrimaryAdmin();
      const envPass = getEnvAdminPassword();
      if (admin.passwordHash || envPass.length > 0) {
        res.status(409).json({
          error: 'Admin credentials are already initialized. Please sign in normally.',
        });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const email = String(body.email || '').trim().toLowerCase();
      const username = String(body.username || '').trim();
      const newPassword = String(body.newPassword || '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        res.status(400).json({
          error: 'Please enter a valid administrator email address.',
        });
        return;
      }
      if (!/^[a-zA-Z0-9_.@-]{3,32}$/.test(username)) {
        res.status(400).json({
          error: 'Username must be 3–32 characters (letters, numbers, _, -, ., or @).',
        });
        return;
      }
      if (!isStrongPassword(newPassword)) {
        res.status(400).json({
          error: 'Password must be at least 8 characters and include both letters and numbers.',
        });
        return;
      }

      const hash = hashPassword(newPassword);
      const now = new Date().toISOString();
      const updatedRows = await db
        .update(adminUsers)
        .set({
          email,
          username,
          passwordHash: hash,
          mustChangePassword: false,
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: now,
        })
        .where(and(eq(adminUsers.id, admin.id), isNull(adminUsers.passwordHash)))
        .returning();

      if (updatedRows.length === 0) {
        res.status(409).json({ error: 'Admin password has already been claimed.' });
        return;
      }

      const token = signSessionToken(admin.id, email);
      res.json({
        token,
        email,
        username,
        mustChangePassword: false,
      });
    } catch (err) {
      console.error('Admin claim error:', err);
      res.status(500).json({ error: 'Failed to initialize admin credentials.' });
    }
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    try {
      const admin = await getPrimaryAdmin();
      const lockMsg = checkLoginLockout(admin);
      if (lockMsg) {
        res.status(429).json({ error: lockMsg });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const email = String(body.email || '').trim().toLowerCase();
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!email || !username || !password) {
        res.status(400).json({ error: 'Email address, username, and password are required.' });
        return;
      }

      if (email !== admin.email.toLowerCase()) {
        await recordFailedLogin(admin.id, admin.failedAttempts);
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      if (admin.username && username.toLowerCase() !== admin.username.toLowerCase()) {
        await recordFailedLogin(admin.id, admin.failedAttempts);
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      const envPass = getEnvAdminPassword();
      let valid = false;
      let mustChange = Boolean(admin.mustChangePassword);

      if (admin.passwordHash && verifyPassword(password, admin.passwordHash)) {
        valid = true;
      } else if (envPass.length > 0 && constantTimeStringMatch(password, envPass)) {
        valid = true;
        if (!admin.passwordHash) {
          mustChange = true;
        }
      }

      if (!valid) {
        await recordFailedLogin(admin.id, admin.failedAttempts);
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      await resetLoginFailures(admin.id);
      const token = signSessionToken(admin.id, admin.email);
      res.json({
        token,
        email: admin.email,
        username: admin.username,
        mustChangePassword: mustChange,
      });
    } catch (err) {
      console.error('Admin login error:', err);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  app.post('/api/admin/auth/recovery/reset', async (req, res) => {
    try {
      const admin = await getPrimaryAdmin();
      const envPass = getEnvAdminPassword();
      if (!envPass) {
        res.status(400).json({
          error:
            'Server recovery secret (ADMIN_INITIAL_PASSWORD) is not configured in Environment Secrets.',
        });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const email = String(body.email || '').trim().toLowerCase();
      const username = String(body.username || '').trim();
      const recoverySecret = String(body.recoverySecret || '');
      const newPassword = String(body.newPassword || '');

      if (
        email !== admin.email.toLowerCase() ||
        (admin.username && username.toLowerCase() !== admin.username.toLowerCase()) ||
        !constantTimeStringMatch(recoverySecret, envPass)
      ) {
        res.status(403).json({ error: 'Invalid administrator credentials or recovery passcode.' });
        return;
      }
      if (!/^[a-zA-Z0-9_.@-]{3,32}$/.test(username)) {
        res.status(400).json({
          error: 'Username must be 3–32 characters (letters, numbers, _, -, ., or @).',
        });
        return;
      }
      if (!isStrongPassword(newPassword)) {
        res.status(400).json({
          error: 'New password must be at least 8 characters and include letters and numbers.',
        });
        return;
      }

      const hash = hashPassword(newPassword);
      const nextUsername = admin.username || username;
      await db
        .update(adminUsers)
        .set({
          username: nextUsername,
          passwordHash: hash,
          mustChangePassword: false,
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(adminUsers.id, admin.id));

      const token = signSessionToken(admin.id, admin.email);
      res.json({
        token,
        email: admin.email,
        username: nextUsername,
        mustChangePassword: false,
      });
    } catch (err) {
      console.error('Recovery reset error:', err);
      res.status(500).json({ error: 'Password recovery failed.' });
    }
  });

  // ---------------- PROTECTED ADMIN ROUTES ----------------

  app.get('/api/admin/overview', requireAdminAuth, async (_req, res) => {
    try {
      const [allOrders, allCustomers, allServices, allAds, visitorStats, adminNotifs] =
        await Promise.all([
          getOrdersList(),
          getCustomersSummary(),
          getServices(true),
          getAdvertisements(true, false),
          getVisitorCounts(),
          getAdminNotifications(),
        ]);

      const now = new Date();
      const todayPrefix = now.toISOString().slice(0, 10);
      const currentMonthPrefix = `${now.getUTCFullYear()}-${String(
        now.getUTCMonth() + 1
      ).padStart(2, '0')}`;

      let todayOrders = 0;
      let pendingOrders = 0;
      let approvedOrders = 0;
      let completedOrders = 0;
      let cancelledOrders = 0;
      let totalSales = 0;
      let todayRevenue = 0;
      let monthlyRevenue = 0;

      const dailyMap = new Map<string, { orders: number; revenue: number }>();
      const weeklyMap = new Map<string, { orders: number; revenue: number }>();
      const monthlyMap = new Map<string, { orders: number; revenue: number }>();
      const platformMap = new Map<string, { orders: number; revenue: number }>();

      for (const order of allOrders) {
        if (order.created_at.startsWith(todayPrefix)) {
          todayOrders++;
        }
        if (order.status === 'pending') pendingOrders++;
        else if (order.status === 'approved') approvedOrders++;
        else if (order.status === 'completed') completedOrders++;
        else if (order.status === 'cancelled') cancelledOrders++;

        const countsAsRevenue = order.status !== 'cancelled';
        if (countsAsRevenue) {
          totalSales += order.total_amount;
          if (order.created_at.startsWith(todayPrefix)) {
            todayRevenue += order.total_amount;
          }
          if (order.created_at.startsWith(currentMonthPrefix)) {
            monthlyRevenue += order.total_amount;
          }
        }

        const dayKey = order.created_at.slice(0, 10);
        const dayEntry = dailyMap.get(dayKey) || { orders: 0, revenue: 0 };
        dayEntry.orders += 1;
        if (countsAsRevenue) dayEntry.revenue += order.total_amount;
        dailyMap.set(dayKey, dayEntry);

        const dt = new Date(order.created_at);
        const startOfYear = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
        const dayOfYear = Math.floor((dt.getTime() - startOfYear.getTime()) / 86400000);
        const weekNum = Math.ceil((dayOfYear + startOfYear.getUTCDay() + 1) / 7);
        const weekKey = `${dt.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
        const weekEntry = weeklyMap.get(weekKey) || { orders: 0, revenue: 0 };
        weekEntry.orders += 1;
        if (countsAsRevenue) weekEntry.revenue += order.total_amount;
        weeklyMap.set(weekKey, weekEntry);

        const monthKey = order.created_at.slice(0, 7);
        const monthEntry = monthlyMap.get(monthKey) || { orders: 0, revenue: 0 };
        monthEntry.orders += 1;
        if (countsAsRevenue) monthEntry.revenue += order.total_amount;
        monthlyMap.set(monthKey, monthEntry);

        const platEntry = platformMap.get(order.platform) || { orders: 0, revenue: 0 };
        platEntry.orders += 1;
        if (countsAsRevenue) platEntry.revenue += order.total_amount;
        platformMap.set(order.platform, platEntry);
      }

      const toSeries = (m: Map<string, { orders: number; revenue: number }>) =>
        Array.from(m.entries())
          .sort((a, b) => a[0].localeCompare(b[0]))
          .slice(-14)
          .map(([label, val]) => ({ label, ...val }));

      let activeAds = 0;
      let adClicks = 0;
      let adImpressions = 0;
      for (const ad of allAds) {
        adClicks += ad.clicks;
        adImpressions += ad.impressions;
        if (
          ad.is_active &&
          (!ad.start_date || ad.start_date <= todayPrefix) &&
          (!ad.end_date || ad.end_date >= todayPrefix)
        ) {
          activeAds++;
        }
      }

      const stats: AdminOverviewStats = {
        totalOrders: allOrders.length,
        todayOrders,
        pendingOrders,
        approvedOrders,
        completedOrders,
        cancelledOrders,
        totalSales,
        todayRevenue,
        monthlyRevenue,
        totalCustomers: allCustomers.length,
        totalProducts: allServices.length,
        activeAds,
        adClicks,
        adImpressions,
        websiteVisitors: visitorStats.totalUniqueVisitors,
        todayVisitors: visitorStats.todayUniqueVisitors,
        unreadNotifications: adminNotifs.filter((n) => !n.is_read).length,
        notifications: adminNotifs,
        recentCustomers: allCustomers.slice(0, 10),
        recentOrders: allOrders.slice(0, 8),
        dailySeries: toSeries(dailyMap),
        weeklySeries: toSeries(weeklyMap),
        monthlySeries: toSeries(monthlyMap),
        platformBreakdown: Array.from(platformMap.entries()).map(([platform, val]) => ({
          platform,
          ...val,
        })),
      };

      res.json(stats);
    } catch (err) {
      console.error('Overview error:', err);
      res.status(500).json({ error: 'Failed to compute overview statistics.' });
    }
  });

  app.post('/api/admin/notifications/read', requireAdminAuth, async (_req, res) => {
    try {
      await markAllNotificationsRead();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update notifications.' });
    }
  });

  app.get('/api/admin/customers', requireAdminAuth, async (_req, res) => {
    try {
      const list = await getCustomersSummary();
      res.json({ customers: list });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load customers.' });
    }
  });

  // Orders Management + CSV Export
  app.get('/api/admin/orders', requireAdminAuth, async (req, res) => {
    try {
      const search = String(req.query.q || '').trim().toLowerCase();
      const status = String(req.query.status || 'all').trim().toLowerCase();
      let list = await getOrdersList();
      if (status && status !== 'all') {
        list = list.filter((o) => o.status === status);
      }
      if (search) {
        list = list.filter(
          (o) =>
            o.order_code.toLowerCase().includes(search) ||
            o.customer_name.toLowerCase().includes(search) ||
            o.customer_phone.toLowerCase().includes(search) ||
            o.service_name.toLowerCase().includes(search)
        );
      }
      res.json({ orders: list });
    } catch (err) {
      console.error('Admin orders error:', err);
      res.status(500).json({ error: 'Failed to load orders.' });
    }
  });

  app.patch('/api/admin/orders/:id/status', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const body = req.body as { status?: string; trackingNote?: string };
      const status = String(body.status || '') as OrderStatus;
      if (
        !Number.isFinite(id) ||
        !['pending', 'approved', 'completed', 'cancelled'].includes(status)
      ) {
        res.status(400).json({ error: 'Invalid order ID or status.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const trackingStage =
        status === 'completed'
          ? 3
          : status === 'approved'
            ? 2
            : status === 'cancelled'
              ? 0
              : 1;
      const customNote =
        typeof body.trackingNote === 'string'
          ? body.trackingNote.trim().slice(0, 300)
          : '';
      const defaultNote =
        status === 'completed'
          ? 'Order completed & delivered. Thank you for choosing MR7!'
          : status === 'approved'
            ? 'Payment & details verified. Fulfillment is now in progress.'
            : status === 'cancelled'
              ? 'Order cancelled by administrator.'
              : 'Order queued for MR7 concierge review.';

      const updatedRows = await db
        .update(orders)
        .set({
          status,
          trackingStage,
          trackingNote: customNote || defaultNote,
          updatedAt: nowIso,
        })
        .where(eq(orders.id, id))
        .returning();

      if (updatedRows.length === 0) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      const paymentStatus =
        status === 'completed'
          ? 'paid'
          : status === 'cancelled'
            ? 'cancelled'
            : status === 'approved'
              ? 'confirmed'
              : 'pending';
      await db
        .update(payments)
        .set({ status: paymentStatus, updatedAt: nowIso })
        .where(eq(payments.orderId, id));

      res.json({ order: mapOrderRecord(updatedRows[0]) });
    } catch (err) {
      console.error('Update order status error:', err);
      res.status(500).json({ error: 'Failed to update order status.' });
    }
  });

  app.get('/api/admin/orders/export', requireAdminAuth, async (_req, res) => {
    try {
      const list = await getOrdersList();
      const header = [
        'Order Code',
        'Customer Name',
        'WhatsApp Phone',
        'Platform',
        'Service',
        'Package',
        'Quantity',
        'Total Amount (PKR)',
        'Status',
        'Instructions',
        'Created At',
      ];
      const csvLines = [
        header.map(escapeCsvCell).join(','),
        ...list.map((o) =>
          [
            o.order_code,
            o.customer_name,
            o.customer_phone,
            o.platform,
            o.service_name,
            o.package_name,
            o.quantity,
            o.total_amount,
            o.status,
            o.instructions,
            o.created_at,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="mr7-orders-report.csv"');
      res.send(csvLines.join('\n'));
    } catch (err) {
      res.status(500).json({ error: 'Failed to export orders report.' });
    }
  });

  // Product / Services CRUD
  app.get('/api/admin/services', requireAdminAuth, async (_req, res) => {
    try {
      res.json({ services: await getServices(true) });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load services.' });
    }
  });

  app.post('/api/admin/services', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const name = String(b.name || '').trim().slice(0, 140);
      const platform = String(b.platform || 'tiktok').trim();
      const category = String(b.category || 'Digital Growth').trim().slice(0, 80);
      const description = String(b.description || '').trim().slice(0, 1000);
      const disclosure = String(b.disclosure || '').trim().slice(0, 800);
      const originalPrice = Math.max(0, Math.round(Number(b.original_price || 0)));
      const salePrice = Math.max(0, Math.round(Number(b.sale_price || 0)));
      const imageUrl = sanitizeUrl(
        b.image_url,
        '/src/assets/images/platform_media_prism_1796315552015.jpg'
      );
      const features = Array.isArray(b.features)
        ? b.features.map((f) => String(f).trim()).filter(Boolean)
        : [];
      const galleryImages = Array.isArray(b.gallery_images)
        ? b.gallery_images.map((u) => sanitizeUrl(u, '')).filter(Boolean).slice(0, 8)
        : [imageUrl];
      const packageOptions: ProductPackageOption[] = Array.isArray(b.package_options)
        ? b.package_options
            .slice(0, 8)
            .map((opt) => {
              const rec = opt as Record<string, unknown>;
              return {
                name: String(rec.name || '').trim().slice(0, 80),
                price: Math.max(0, Math.round(Number(rec.price || 0))),
                originalPrice:
                  rec.originalPrice !== undefined
                    ? Math.max(0, Math.round(Number(rec.originalPrice)))
                    : undefined,
              };
            })
            .filter((o) => o.name.length > 0 && o.price > 0)
        : [];
      const deliveryInfo = String(b.delivery_info || '').trim().slice(0, 600);
      const faqs: ProductFaqItem[] = Array.isArray(b.faqs)
        ? b.faqs
            .slice(0, 10)
            .map((item) => {
              const rec = item as Record<string, unknown>;
              return {
                question: String(rec.question || '').trim().slice(0, 200),
                answer: String(rec.answer || '').trim().slice(0, 500),
              };
            })
            .filter((f) => f.question.length > 0 && f.answer.length > 0)
        : [];
      const isFeatured = Boolean(b.is_featured);
      const isActive = b.is_active !== false;

      if (!name || !description) {
        res.status(400).json({ error: 'Service name and description are required.' });
        return;
      }

      const slugBase = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 50);
      const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
      const categoryId = await getCategoryIdForPlatform(platform);

      const [inserted] = await db
        .insert(services)
        .values({
          slug,
          categoryId,
          platform,
          category,
          name,
          description,
          features,
          disclosure,
          originalPrice,
          salePrice,
          imageUrl,
          galleryImages,
          packageOptions,
          deliveryInfo,
          faqs,
          isFeatured,
          isActive,
          sortOrder: 99,
          createdAt: new Date().toISOString(),
        })
        .returning();

      const created = (await getServices(true)).find((s) => s.id === inserted.id);
      res.status(201).json({ service: created });
    } catch (err) {
      console.error('Create service error:', err);
      res.status(500).json({ error: 'Failed to create service.' });
    }
  });

  app.put('/api/admin/services/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid service ID.' });
        return;
      }
      const existing = (await getServices(true)).find((s) => s.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      const name = b.name !== undefined ? String(b.name).trim() : existing.name;
      const platform = b.platform !== undefined ? String(b.platform).trim() : existing.platform;
      const category = b.category !== undefined ? String(b.category).trim() : existing.category;
      const description =
        b.description !== undefined ? String(b.description).trim() : existing.description;
      const disclosure =
        b.disclosure !== undefined ? String(b.disclosure).trim() : existing.disclosure;
      const originalPrice =
        b.original_price !== undefined
          ? Math.max(0, Math.round(Number(b.original_price)))
          : existing.original_price;
      const salePrice =
        b.sale_price !== undefined
          ? Math.max(0, Math.round(Number(b.sale_price)))
          : existing.sale_price;
      const imageUrl =
        b.image_url !== undefined ? sanitizeUrl(b.image_url, existing.image_url) : existing.image_url;
      const features = Array.isArray(b.features)
        ? b.features.map((f) => String(f).trim()).filter(Boolean)
        : existing.features;
      const galleryImages = Array.isArray(b.gallery_images)
        ? b.gallery_images.map((u) => sanitizeUrl(u, '')).filter(Boolean).slice(0, 8)
        : existing.gallery_images;
      const packageOptions: ProductPackageOption[] = Array.isArray(b.package_options)
        ? b.package_options
            .slice(0, 8)
            .map((opt) => {
              const rec = opt as Record<string, unknown>;
              return {
                name: String(rec.name || '').trim().slice(0, 80),
                price: Math.max(0, Math.round(Number(rec.price || 0))),
                originalPrice:
                  rec.originalPrice !== undefined
                    ? Math.max(0, Math.round(Number(rec.originalPrice)))
                    : undefined,
              };
            })
            .filter((o) => o.name.length > 0 && o.price > 0)
        : existing.package_options;
      const deliveryInfo =
        b.delivery_info !== undefined
          ? String(b.delivery_info).trim().slice(0, 600)
          : existing.delivery_info;
      const faqs: ProductFaqItem[] = Array.isArray(b.faqs)
        ? b.faqs
            .slice(0, 10)
            .map((item) => {
              const rec = item as Record<string, unknown>;
              return {
                question: String(rec.question || '').trim().slice(0, 200),
                answer: String(rec.answer || '').trim().slice(0, 500),
              };
            })
            .filter((f) => f.question.length > 0 && f.answer.length > 0)
        : existing.faqs;
      const isFeatured =
        b.is_featured !== undefined ? Boolean(b.is_featured) : existing.is_featured;
      const isActive = b.is_active !== undefined ? Boolean(b.is_active) : existing.is_active;
      const sortOrder =
        b.sort_order !== undefined && Number.isFinite(Number(b.sort_order))
          ? Math.round(Number(b.sort_order))
          : existing.sort_order;

      const categoryId = await getCategoryIdForPlatform(platform);

      await db
        .update(services)
        .set({
          categoryId,
          platform,
          category,
          name,
          description,
          features,
          disclosure,
          originalPrice,
          salePrice,
          imageUrl,
          galleryImages,
          packageOptions,
          deliveryInfo,
          faqs,
          isFeatured,
          isActive,
          sortOrder,
        })
        .where(eq(services.id, id));

      const updated = (await getServices(true)).find((s) => s.id === id);
      res.json({ service: updated });
    } catch (err) {
      console.error('Update service error:', err);
      res.status(500).json({ error: 'Failed to update service.' });
    }
  });

  app.delete('/api/admin/services/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) {
        res.status(400).json({ error: 'Invalid service ID.' });
        return;
      }
      const deleted = await db.delete(services).where(eq(services.id, id)).returning();
      if (deleted.length === 0) {
        res.status(404).json({ error: 'Service not found.' });
        return;
      }
      res.json({ deleted: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete service.' });
    }
  });

  // Homepage Circular Collections CRUD & Reordering
  app.get('/api/admin/collections', requireAdminAuth, async (_req, res) => {
    res.json({ collections: await getHomepageCollections(true) });
  });

  app.post('/api/admin/collections', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const title = String(b.title || '').trim().slice(0, 60);
      const subtitle = String(b.subtitle || '').trim().slice(0, 60);
      const platform = String(b.platform || 'tiktok').trim();
      const targetRoute = String(b.target_route || 'tiktok-services').trim();
      const iconUrl = sanitizeUrl(b.icon_url, '');
      const ringColor =
        typeof b.ring_color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.ring_color)
          ? b.ring_color
          : '#D4AF37';
      const isActive = b.is_active !== false;

      if (!title) {
        res.status(400).json({ error: 'Collection title is required.' });
        return;
      }

      const maxRow = await db
        .select({ m: sql<number>`COALESCE(MAX(${homepageCollections.sortOrder}), 0)::int` })
        .from(homepageCollections);

      const slugBase = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const slug = `${slugBase || 'collection'}-${Date.now().toString().slice(-4)}`;

      const [inserted] = await db
        .insert(homepageCollections)
        .values({
          slug,
          title,
          subtitle: subtitle || 'Collection',
          platform,
          targetRoute,
          iconUrl,
          ringColor,
          sortOrder: Number(maxRow[0]?.m || 0) + 1,
          isActive,
        })
        .returning();

      const created = (await getHomepageCollections(true)).find((c) => c.id === inserted.id);
      res.status(201).json({ collection: created });
    } catch (err) {
      console.error('Create collection error:', err);
      res.status(500).json({ error: 'Failed to create collection.' });
    }
  });

  app.put('/api/admin/collections/reorder', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as { orderedIds?: unknown };
      if (!Array.isArray(b.orderedIds)) {
        res.status(400).json({ error: 'orderedIds array is required.' });
        return;
      }
      const ids = b.orderedIds
        .map((x) => Number(x))
        .filter((x) => Number.isFinite(x) && x > 0);
      await db.transaction(async (tx) => {
        for (let idx = 0; idx < ids.length; idx++) {
          await tx
            .update(homepageCollections)
            .set({ sortOrder: idx + 1 })
            .where(eq(homepageCollections.id, ids[idx]));
        }
      });
      res.json({ collections: await getHomepageCollections(true) });
    } catch (err) {
      res.status(500).json({ error: 'Failed to reorder collections.' });
    }
  });

  app.put('/api/admin/collections/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getHomepageCollections(true)).find((c) => c.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Collection not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      const title =
        b.title !== undefined ? String(b.title).trim().slice(0, 60) : existing.title;
      const subtitle =
        b.subtitle !== undefined ? String(b.subtitle).trim().slice(0, 60) : existing.subtitle;
      const platform =
        b.platform !== undefined ? String(b.platform).trim() : existing.platform;
      const targetRoute =
        b.target_route !== undefined ? String(b.target_route).trim() : existing.target_route;
      const iconUrl =
        b.icon_url !== undefined ? sanitizeUrl(b.icon_url, '') : existing.icon_url;
      const ringColor =
        typeof b.ring_color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.ring_color)
          ? b.ring_color
          : existing.ring_color;
      const isActive =
        b.is_active !== undefined ? Boolean(b.is_active) : existing.is_active;

      await db
        .update(homepageCollections)
        .set({ title, subtitle, platform, targetRoute, iconUrl, ringColor, isActive })
        .where(eq(homepageCollections.id, id));

      const updated = (await getHomepageCollections(true)).find((c) => c.id === id);
      res.json({ collection: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update collection.' });
    }
  });

  app.delete('/api/admin/collections/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db
      .delete(homepageCollections)
      .where(eq(homepageCollections.id, id))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Collection not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Coin Packages CRUD
  app.get('/api/admin/coin-packages', requireAdminAuth, async (_req, res) => {
    res.json({ coinPackages: await getCoinPackages(true) });
  });

  app.post('/api/admin/coin-packages', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const coins = Math.max(1, Math.round(Number(b.coins || 0)));
      const price = Math.max(1, Math.round(Number(b.price || 0)));
      const label = String(b.label || '').trim().slice(0, 60);
      const isPopular = Boolean(b.is_popular);
      const isActive = b.is_active !== false;

      const [inserted] = await db
        .insert(coinPackages)
        .values({ coins, price, label, isPopular, isActive, sortOrder: coins })
        .returning();

      const created = (await getCoinPackages(true)).find((c) => c.id === inserted.id);
      res.status(201).json({ coinPackage: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create coin package.' });
    }
  });

  app.put('/api/admin/coin-packages/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getCoinPackages(true)).find((c) => c.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Coin package not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      const coins =
        b.coins !== undefined ? Math.max(1, Math.round(Number(b.coins))) : existing.coins;
      const price =
        b.price !== undefined ? Math.max(1, Math.round(Number(b.price))) : existing.price;
      const label = b.label !== undefined ? String(b.label).trim() : existing.label;
      const isPopular =
        b.is_popular !== undefined ? Boolean(b.is_popular) : existing.is_popular;
      const isActive = b.is_active !== undefined ? Boolean(b.is_active) : existing.is_active;

      await db
        .update(coinPackages)
        .set({ coins, price, label, isPopular, isActive })
        .where(eq(coinPackages.id, id));

      const updated = (await getCoinPackages(true)).find((c) => c.id === id);
      res.json({ coinPackage: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update coin package.' });
    }
  });

  app.delete('/api/admin/coin-packages/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db
      .delete(coinPackages)
      .where(eq(coinPackages.id, id))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Coin package not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Success Stories CRUD
  app.get('/api/admin/stories', requireAdminAuth, async (_req, res) => {
    res.json({ stories: await getSuccessStories(true) });
  });

  app.post('/api/admin/stories', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const clientName = String(b.client_name || '').trim().slice(0, 100);
      const roleOrHandle = String(b.role_or_handle || '').trim().slice(0, 100);
      const platform = String(b.platform || 'tiktok').trim();
      const serviceUsed = String(b.service_used || '').trim().slice(0, 120);
      const headline = String(b.headline || '').trim().slice(0, 160);
      const quote = String(b.quote || '').trim().slice(0, 800);
      const metricLabel = String(b.metric_label || '').trim().slice(0, 80);
      const imageUrl = sanitizeUrl(b.image_url, '');
      const videoUrl = sanitizeUrl(b.video_url, '');
      const storyType = String(b.story_type || 'review').trim();
      const isDemo = Boolean(b.is_demo);
      const isPublished = b.is_published !== false;

      if (!clientName || !quote) {
        res.status(400).json({ error: 'Client name and review quote are required.' });
        return;
      }

      const [inserted] = await db
        .insert(successStories)
        .values({
          clientName,
          roleOrHandle,
          platform,
          serviceUsed,
          headline: headline || clientName,
          quote,
          metricLabel: metricLabel || 'Verified Client Experience',
          imageUrl,
          videoUrl,
          storyType,
          isDemo,
          isPublished,
          createdAt: new Date().toISOString(),
        })
        .returning();

      const created = (await getSuccessStories(true)).find((s) => s.id === inserted.id);
      res.status(201).json({ story: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create story.' });
    }
  });

  app.put('/api/admin/stories/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getSuccessStories(true)).find((s) => s.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Story not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      await db
        .update(successStories)
        .set({
          clientName:
            b.client_name !== undefined ? String(b.client_name).trim() : existing.client_name,
          roleOrHandle:
            b.role_or_handle !== undefined
              ? String(b.role_or_handle).trim()
              : existing.role_or_handle,
          platform: b.platform !== undefined ? String(b.platform).trim() : existing.platform,
          serviceUsed:
            b.service_used !== undefined ? String(b.service_used).trim() : existing.service_used,
          headline: b.headline !== undefined ? String(b.headline).trim() : existing.headline,
          quote: b.quote !== undefined ? String(b.quote).trim() : existing.quote,
          metricLabel:
            b.metric_label !== undefined ? String(b.metric_label).trim() : existing.metric_label,
          imageUrl:
            b.image_url !== undefined
              ? sanitizeUrl(b.image_url, existing.image_url)
              : existing.image_url,
          videoUrl:
            b.video_url !== undefined
              ? sanitizeUrl(b.video_url, existing.video_url)
              : existing.video_url,
          storyType:
            b.story_type !== undefined ? String(b.story_type).trim() : existing.story_type,
          isDemo: b.is_demo !== undefined ? Boolean(b.is_demo) : existing.is_demo,
          isPublished:
            b.is_published !== undefined ? Boolean(b.is_published) : existing.is_published,
        })
        .where(eq(successStories.id, id));

      const updated = (await getSuccessStories(true)).find((s) => s.id === id);
      res.json({ story: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update story.' });
    }
  });

  app.delete('/api/admin/stories/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db
      .delete(successStories)
      .where(eq(successStories.id, id))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Story not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Popups CRUD
  app.get('/api/admin/popups', requireAdminAuth, async (_req, res) => {
    res.json({ popups: await getPopups(true) });
  });

  app.post('/api/admin/popups', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const title = String(b.title || '').trim().slice(0, 120);
      const subtitle = String(b.subtitle || '').trim().slice(0, 120);
      const message = String(b.message || '').trim().slice(0, 500);
      const ctaLabel = String(b.cta_label || 'Explore').trim().slice(0, 50);
      const ctaTarget = sanitizeUrl(b.cta_target, '#platforms');
      const popupType = String(b.popup_type || 'offer').trim();
      const delaySeconds = Math.max(
        10,
        Math.min(180, Math.round(Number(b.delay_seconds || 12)))
      );
      const isActive = b.is_active !== false;

      if (!title || !message) {
        res.status(400).json({ error: 'Title and message are required.' });
        return;
      }

      const [inserted] = await db
        .insert(popups)
        .values({
          title,
          subtitle,
          message,
          ctaLabel,
          ctaTarget,
          popupType,
          delaySeconds,
          isActive,
        })
        .returning();

      const created = (await getPopups(true)).find((p) => p.id === inserted.id);
      res.status(201).json({ popup: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create popup.' });
    }
  });

  app.put('/api/admin/popups/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getPopups(true)).find((p) => p.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Popup not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      await db
        .update(popups)
        .set({
          title: b.title !== undefined ? String(b.title).trim() : existing.title,
          subtitle: b.subtitle !== undefined ? String(b.subtitle).trim() : existing.subtitle,
          message: b.message !== undefined ? String(b.message).trim() : existing.message,
          ctaLabel: b.cta_label !== undefined ? String(b.cta_label).trim() : existing.cta_label,
          ctaTarget:
            b.cta_target !== undefined
              ? sanitizeUrl(b.cta_target, existing.cta_target)
              : existing.cta_target,
          popupType:
            b.popup_type !== undefined ? String(b.popup_type).trim() : existing.popup_type,
          delaySeconds:
            b.delay_seconds !== undefined
              ? Math.max(10, Math.min(180, Math.round(Number(b.delay_seconds))))
              : existing.delay_seconds,
          isActive: b.is_active !== undefined ? Boolean(b.is_active) : existing.is_active,
        })
        .where(eq(popups.id, id));

      const updated = (await getPopups(true)).find((p) => p.id === id);
      res.json({ popup: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update popup.' });
    }
  });

  app.delete('/api/admin/popups/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db.delete(popups).where(eq(popups.id, id)).returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Popup not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Site Settings & Customization
  app.get('/api/admin/settings', requireAdminAuth, async (_req, res) => {
    res.json({ settings: await getSiteSettings() });
  });

  app.put('/api/admin/settings', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const current = await getSiteSettings();
      const patch: Record<string, unknown> = {};

      if (typeof b.brandName === 'string' && b.brandName.trim()) {
        patch.brandName = b.brandName.trim().slice(0, 40);
      }
      if (typeof b.tagline === 'string') patch.tagline = b.tagline.trim().slice(0, 140);
      if (typeof b.heroHeading === 'string' && b.heroHeading.trim()) {
        patch.heroHeading = b.heroHeading.trim().slice(0, 120);
      }
      if (typeof b.heroSubheading === 'string') {
        patch.heroSubheading = b.heroSubheading.trim().slice(0, 240);
      }
      if (typeof b.heroBannerImage === 'string') {
        patch.heroBannerImage = sanitizeUrl(b.heroBannerImage, current.heroBannerImage);
      }
      if (typeof b.logoUrl === 'string') {
        patch.logoUrl = sanitizeUrl(b.logoUrl, '');
      }
      if (typeof b.ukBannerImage === 'string') {
        patch.ukBannerImage = sanitizeUrl(b.ukBannerImage, current.ukBannerImage);
      }
      if (typeof b.ukShowcaseImage === 'string') {
        patch.ukShowcaseImage = sanitizeUrl(b.ukShowcaseImage, current.ukShowcaseImage);
      }
      if (typeof b.coinWalletImage === 'string') {
        patch.coinWalletImage = sanitizeUrl(b.coinWalletImage, current.coinWalletImage);
      }
      if (typeof b.whatsappShowcaseImage === 'string') {
        patch.whatsappShowcaseImage = sanitizeUrl(
          b.whatsappShowcaseImage,
          current.whatsappShowcaseImage
        );
      }
      if (Array.isArray(b.ukEarningScreenshots)) {
        patch.ukEarningScreenshots = b.ukEarningScreenshots
          .slice(0, 30)
          .map((item, idx) => {
            const rec = item as Record<string, unknown>;
            return {
              id: String(rec.id || `uk-proof-${idx}-${Date.now()}`).slice(0, 60),
              title: String(rec.title || 'Verified UK Account Proof').trim().slice(0, 120),
              caption: String(rec.caption || '').trim().slice(0, 300),
              imageUrl: sanitizeUrl(rec.imageUrl, ''),
              isSample: Boolean(rec.isSample),
            };
          })
          .filter((item) => item.imageUrl.length > 0);
      }
      if (Array.isArray(b.coinScreenshots)) {
        patch.coinScreenshots = b.coinScreenshots
          .slice(0, 30)
          .map((item, idx) => {
            const rec = item as Record<string, unknown>;
            return {
              id: String(rec.id || `coin-proof-${idx}-${Date.now()}`).slice(0, 60),
              title: String(rec.title || 'Authorized Coin Delivery').trim().slice(0, 120),
              caption: String(rec.caption || '').trim().slice(0, 300),
              imageUrl: sanitizeUrl(rec.imageUrl, ''),
              isSample: Boolean(rec.isSample),
            };
          })
          .filter((item) => item.imageUrl.length > 0);
      }
      if (typeof b.primaryColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.primaryColor)) {
        patch.primaryColor = b.primaryColor;
      }
      if (typeof b.accentColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.accentColor)) {
        patch.accentColor = b.accentColor;
      }
      if (typeof b.purpleColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.purpleColor)) {
        patch.purpleColor = b.purpleColor;
      }
      if (typeof b.blueColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.blueColor)) {
        patch.blueColor = b.blueColor;
      }
      if (typeof b.pinkColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.pinkColor)) {
        patch.pinkColor = b.pinkColor;
      }
      if (typeof b.cyanColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(b.cyanColor)) {
        patch.cyanColor = b.cyanColor;
      }
      if (typeof b.animationsEnabled === 'boolean') {
        patch.animationsEnabled = b.animationsEnabled;
      }
      if (b.enabledSections && typeof b.enabledSections === 'object') {
        const es = b.enabledSections as Record<string, unknown>;
        patch.enabledSections = {
          collectionsGrid:
            typeof es.collectionsGrid === 'boolean'
              ? es.collectionsGrid
              : current.enabledSections.collectionsGrid,
          coinsPreview:
            typeof es.coinsPreview === 'boolean'
              ? es.coinsPreview
              : current.enabledSections.coinsPreview,
          ukPreview:
            typeof es.ukPreview === 'boolean' ? es.ukPreview : current.enabledSections.ukPreview,
          whatsappMockups:
            typeof es.whatsappMockups === 'boolean'
              ? es.whatsappMockups
              : current.enabledSections.whatsappMockups,
          circularStories:
            typeof es.circularStories === 'boolean'
              ? es.circularStories
              : current.enabledSections.circularStories,
        };
      }
      if (Array.isArray(b.customSections)) {
        patch.customSections = b.customSections.slice(0, 12).map((sec, idx) => {
          const rec = sec as Record<string, unknown>;
          const tone = String(rec.accentTone || 'purple');
          return {
            id: String(rec.id || `custom-sec-${idx}-${Date.now()}`).slice(0, 60),
            title: String(rec.title || 'Featured Spotlight').trim().slice(0, 120),
            subtitle: String(rec.subtitle || 'MR7 Collection').trim().slice(0, 120),
            description: String(rec.description || '').trim().slice(0, 500),
            ctaLabel: String(rec.ctaLabel || 'Explore').trim().slice(0, 40),
            ctaTarget: sanitizeUrl(rec.ctaTarget, 'tiktok-coins'),
            accentTone: ['purple', 'blue', 'gold', 'pink', 'cyan'].includes(tone)
              ? tone
              : 'purple',
            isActive: rec.isActive !== false,
          };
        });
      }
      if (typeof b.whatsappNumber === 'string' && b.whatsappNumber.trim()) {
        patch.whatsappNumber = b.whatsappNumber.replace(/[^\d]/g, '').slice(0, 20);
      }
      if (typeof b.whatsappDisplay === 'string' && b.whatsappDisplay.trim()) {
        patch.whatsappDisplay = b.whatsappDisplay.trim().slice(0, 30);
      }
      if (typeof b.contactEmail === 'string' && b.contactEmail.trim()) {
        patch.contactEmail = b.contactEmail.trim().slice(0, 100);
      }
      if (b.coinMinQuantity !== undefined) {
        patch.coinMinQuantity = Math.max(1, Math.round(Number(b.coinMinQuantity)));
      }
      if (b.pollMinQuantity !== undefined) {
        patch.pollMinQuantity = Math.max(1, Math.round(Number(b.pollMinQuantity)));
      }
      if (b.pollUnitRate !== undefined) {
        const rate = Number(b.pollUnitRate);
        if (Number.isFinite(rate) && rate > 0) patch.pollUnitRate = rate;
      }
      if (b.channelMinQuantity !== undefined) {
        patch.channelMinQuantity = Math.max(1, Math.round(Number(b.channelMinQuantity)));
      }
      if (b.channelUnitRate !== undefined) {
        const rate = Number(b.channelUnitRate);
        if (Number.isFinite(rate) && rate > 0) patch.channelUnitRate = rate;
      }
      if (typeof b.adSchedulerEnabled === 'boolean') {
        patch.adSchedulerEnabled = b.adSchedulerEnabled;
      }
      if (b.adIntervalMinutes !== undefined) {
        const mins = Number(b.adIntervalMinutes);
        if ([2, 3, 4, 5].includes(mins)) {
          patch.adIntervalMinutes = mins;
          if (b.adIntervalSeconds === undefined) {
            patch.adIntervalSeconds = mins * 60;
          }
        }
      }
      if (b.adIntervalSeconds !== undefined) {
        const secs = Math.max(5, Math.min(3600, Math.round(Number(b.adIntervalSeconds) || 300)));
        patch.adIntervalSeconds = secs;
      }
      if (b.adCloseDelaySeconds !== undefined) {
        patch.adCloseDelaySeconds = Math.max(
          0,
          Math.min(60, Math.round(Number(b.adCloseDelaySeconds)))
        );
      }
      if (b.adDefaultPopupSeconds !== undefined) {
        patch.adDefaultPopupSeconds = Math.max(
          5,
          Math.min(120, Math.round(Number(b.adDefaultPopupSeconds)))
        );
      }
      if (b.adDefaultVideoSeconds !== undefined) {
        patch.adDefaultVideoSeconds = Math.max(
          5,
          Math.min(120, Math.round(Number(b.adDefaultVideoSeconds)))
        );
      }
      if (b.socialLinks && typeof b.socialLinks === 'object') {
        const sl = b.socialLinks as Record<string, unknown>;
        patch.socialLinks = {
          tiktok: sanitizeUrl(sl.tiktok, current.socialLinks.tiktok),
          instagram: sanitizeUrl(sl.instagram, current.socialLinks.instagram),
          youtube: sanitizeUrl(sl.youtube, current.socialLinks.youtube),
          facebook: sanitizeUrl(sl.facebook, current.socialLinks.facebook),
          whatsapp: sanitizeUrl(sl.whatsapp, current.socialLinks.whatsapp),
        };
      }
      if (b.paymentConfig && typeof b.paymentConfig === 'object') {
        const pc = b.paymentConfig as Record<string, unknown>;
        const cow = (pc.cashOnWhatsapp || {}) as Record<string, unknown>;
        const ep = (pc.easypaisa || {}) as Record<string, unknown>;
        const jc = (pc.jazzcash || {}) as Record<string, unknown>;
        const rawCustomList = Array.isArray(pc.customMethods)
          ? pc.customMethods
          : current.paymentConfig.customMethods || [];
        const customMethods: CustomPaymentMethodConfig[] = rawCustomList
          .slice(0, 20)
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => {
            const m = item as Record<string, unknown>;
            const label = String(m.label || `Method ${idx + 1}`).trim().slice(0, 60);
            const rawId = String(m.id || '')
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9_-]/g, '_')
              .slice(0, 50);
            const fallbackId = `custom_${idx + 1}`;
            return {
              id:
                rawId && !['cash_on_whatsapp', 'easypaisa', 'jazzcash'].includes(rawId)
                  ? rawId
                  : `${rawId || fallbackId}_${idx + 1}`,
              enabled: m.enabled !== false,
              label: label || `Custom Method ${idx + 1}`,
              accountNumber: String(m.accountNumber ?? '').trim().slice(0, 60),
              accountTitle: String(m.accountTitle ?? '').trim().slice(0, 80),
              instructions: String(m.instructions ?? '').trim().slice(0, 300),
              logoUrl: sanitizePaymentLogo(m.logoUrl, 'preset:bank'),
              accentColor: sanitizeHexColor(m.accentColor, '#06B6D4'),
              requiresProof: m.requiresProof !== false,
            };
          });

        patch.paymentConfig = {
          cashOnWhatsapp: {
            enabled:
              typeof cow.enabled === 'boolean'
                ? cow.enabled
                : current.paymentConfig.cashOnWhatsapp.enabled,
            label:
              String(cow.label || current.paymentConfig.cashOnWhatsapp.label)
                .trim()
                .slice(0, 60) || 'Cash on WhatsApp',
            instructions: String(
              cow.instructions ?? current.paymentConfig.cashOnWhatsapp.instructions
            )
              .trim()
              .slice(0, 300),
            logoUrl: sanitizePaymentLogo(
              cow.logoUrl,
              current.paymentConfig.cashOnWhatsapp.logoUrl || 'preset:whatsapp'
            ),
          },
          easypaisa: {
            enabled:
              typeof ep.enabled === 'boolean'
                ? ep.enabled
                : current.paymentConfig.easypaisa.enabled,
            label:
              String(ep.label || current.paymentConfig.easypaisa.label)
                .trim()
                .slice(0, 60) || 'EasyPaisa',
            accountNumber: String(
              ep.accountNumber ?? current.paymentConfig.easypaisa.accountNumber
            )
              .trim()
              .slice(0, 60),
            accountTitle: String(
              ep.accountTitle ?? current.paymentConfig.easypaisa.accountTitle
            )
              .trim()
              .slice(0, 80),
            instructions: String(
              ep.instructions ?? current.paymentConfig.easypaisa.instructions
            )
              .trim()
              .slice(0, 300),
            logoUrl: sanitizePaymentLogo(
              ep.logoUrl,
              current.paymentConfig.easypaisa.logoUrl || 'preset:easypaisa'
            ),
          },
          jazzcash: {
            enabled:
              typeof jc.enabled === 'boolean'
                ? jc.enabled
                : current.paymentConfig.jazzcash.enabled,
            label:
              String(jc.label || current.paymentConfig.jazzcash.label)
                .trim()
                .slice(0, 60) || 'JazzCash',
            accountNumber: String(
              jc.accountNumber ?? current.paymentConfig.jazzcash.accountNumber
            )
              .trim()
              .slice(0, 60),
            accountTitle: String(
              jc.accountTitle ?? current.paymentConfig.jazzcash.accountTitle
            )
              .trim()
              .slice(0, 80),
            instructions: String(
              jc.instructions ?? current.paymentConfig.jazzcash.instructions
            )
              .trim()
              .slice(0, 300),
            logoUrl: sanitizePaymentLogo(
              jc.logoUrl,
              current.paymentConfig.jazzcash.logoUrl || 'preset:jazzcash'
            ),
          },
          customMethods,
        };
      }

      const updated = await updateSiteSettings(patch);
      res.json({ settings: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update website settings.' });
    }
  });

  // ---------------- ADMIN ADVERTISEMENT CRUD & ANALYTICS ----------------

  const VALID_PLACEMENTS: AdPlacement[] = [
    'homepage_banner',
    'between_collections',
    'uk_collection',
    'coins_collection',
    'whatsapp_services',
    'product_details',
    'footer_promo',
    'timed_popup',
  ];

  app.get('/api/admin/ads', requireAdminAuth, async (_req, res) => {
    res.json({ advertisements: await getAdvertisements(true, false) });
  });

  app.post('/api/admin/ads', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const title = String(b.title || '').trim().slice(0, 140);
      const description = String(b.description || '').trim().slice(0, 600);
      const rawType = String(b.ad_type || 'image');
      const adType: AdType = rawType === 'video' || rawType === 'link' ? rawType : 'image';
      const mediaUrl = sanitizeUrl(b.media_url, '');
      const destinationUrl = sanitizeUrl(b.destination_url, '');
      const ctaLabel = String(b.cta_label || 'Visit Website').trim().slice(0, 50);
      const placementsRaw = Array.isArray(b.placements) ? b.placements : ['timed_popup'];
      const placements = placementsRaw
        .map((p) => String(p) as AdPlacement)
        .filter((p) => VALID_PLACEMENTS.includes(p));
      const finalPlacements: AdPlacement[] =
        placements.length > 0 ? placements : ['timed_popup'];
      const popupDurationSeconds = Math.max(
        5,
        Math.min(120, Math.round(Number(b.popup_duration_seconds || 30)))
      );
      const soundEnabled = Boolean(b.sound_enabled);
      const startDate = String(b.start_date || '').trim().slice(0, 10);
      const endDate = String(b.end_date || '').trim().slice(0, 10);
      const frequencyLimit = Math.max(
        1,
        Math.min(100, Math.round(Number(b.frequency_limit || 20)))
      );
      const isActive = b.is_active !== false;

      if (!title) {
        res.status(400).json({ error: 'Advertisement title is required.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const [inserted] = await db
        .insert(advertisements)
        .values({
          title,
          description,
          adType,
          mediaUrl,
          destinationUrl,
          ctaLabel: ctaLabel || 'Visit Website',
          placements: finalPlacements,
          popupDurationSeconds,
          soundEnabled,
          startDate,
          endDate,
          frequencyLimit,
          isActive,
          impressions: 0,
          clicks: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        .returning();

      const created = (await getAdvertisements(true)).find((a) => a.id === inserted.id);
      res.status(201).json({ advertisement: created });
    } catch (err) {
      console.error('Create ad error:', err);
      res.status(500).json({ error: 'Failed to create advertisement.' });
    }
  });

  app.put('/api/admin/ads/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getAdvertisements(true)).find((a) => a.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Advertisement not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      const title =
        b.title !== undefined ? String(b.title).trim().slice(0, 140) : existing.title;
      const description =
        b.description !== undefined
          ? String(b.description).trim().slice(0, 600)
          : existing.description;
      const rawType = b.ad_type !== undefined ? String(b.ad_type) : existing.ad_type;
      const adType: AdType = rawType === 'video' || rawType === 'link' ? rawType : 'image';
      const mediaUrl =
        b.media_url !== undefined ? sanitizeUrl(b.media_url, '') : existing.media_url;
      const destinationUrl =
        b.destination_url !== undefined
          ? sanitizeUrl(b.destination_url, '')
          : existing.destination_url;
      const ctaLabel =
        b.cta_label !== undefined
          ? String(b.cta_label).trim().slice(0, 50)
          : existing.cta_label;
      const placements = Array.isArray(b.placements)
        ? b.placements
            .map((p) => String(p) as AdPlacement)
            .filter((p) => VALID_PLACEMENTS.includes(p))
        : existing.placements;
      const popupDurationSeconds =
        b.popup_duration_seconds !== undefined
          ? Math.max(5, Math.min(120, Math.round(Number(b.popup_duration_seconds))))
          : existing.popup_duration_seconds;
      const soundEnabled =
        b.sound_enabled !== undefined ? Boolean(b.sound_enabled) : existing.sound_enabled;
      const startDate =
        b.start_date !== undefined ? String(b.start_date).trim().slice(0, 10) : existing.start_date;
      const endDate =
        b.end_date !== undefined ? String(b.end_date).trim().slice(0, 10) : existing.end_date;
      const frequencyLimit =
        b.frequency_limit !== undefined
          ? Math.max(1, Math.min(100, Math.round(Number(b.frequency_limit))))
          : existing.frequency_limit;
      const isActive = b.is_active !== undefined ? Boolean(b.is_active) : existing.is_active;

      await db
        .update(advertisements)
        .set({
          title,
          description,
          adType,
          mediaUrl,
          destinationUrl,
          ctaLabel: ctaLabel || 'Visit Website',
          placements: placements.length > 0 ? placements : ['timed_popup'],
          popupDurationSeconds,
          soundEnabled,
          startDate,
          endDate,
          frequencyLimit,
          isActive,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(advertisements.id, id));

      const updated = (await getAdvertisements(true)).find((a) => a.id === id);
      res.json({ advertisement: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update advertisement.' });
    }
  });

  app.delete('/api/admin/ads/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db
      .delete(advertisements)
      .where(eq(advertisements.id, id))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Advertisement not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  const buildAdAnalytics = async (): Promise<AdAnalyticsSummary> => {
    const ads = await getAdvertisements(true, false);
    const today = new Date().toISOString().slice(0, 10);
    let totalImpressions = 0;
    let totalClicks = 0;
    let activeCount = 0;
    let expiredCount = 0;
    let pausedCount = 0;

    const enriched = ads.map((ad) => {
      totalImpressions += ad.impressions;
      totalClicks += ad.clicks;
      let statusLabel: 'active' | 'expired' | 'scheduled' | 'paused' = 'active';
      if (!ad.is_active) {
        statusLabel = 'paused';
        pausedCount++;
      } else if (ad.end_date && ad.end_date < today) {
        statusLabel = 'expired';
        expiredCount++;
      } else if (ad.start_date && ad.start_date > today) {
        statusLabel = 'scheduled';
      } else {
        statusLabel = 'active';
        activeCount++;
      }
      const ctrPercent =
        ad.impressions > 0 ? Math.round((ad.clicks / ad.impressions) * 10000) / 100 : 0;
      return {
        ...ad,
        ctrPercent,
        statusLabel,
      };
    });

    const ctrPercent =
      totalImpressions > 0 ? Math.round((totalClicks / totalImpressions) * 10000) / 100 : 0;

    return {
      totalImpressions,
      totalClicks,
      ctrPercent,
      activeCount,
      expiredCount,
      pausedCount,
      ads: enriched,
    };
  };

  app.get('/api/admin/ads/analytics', requireAdminAuth, async (_req, res) => {
    res.json(await buildAdAnalytics());
  });

  app.get('/api/admin/ads/export', requireAdminAuth, async (_req, res) => {
    const summary = await buildAdAnalytics();
    const header = [
      'Ad ID',
      'Title',
      'Type',
      'Status',
      'Placements',
      'Destination URL',
      'Impressions',
      'Clicks',
      'CTR (%)',
      'Start Date',
      'End Date',
    ];
    const lines = [
      header.map(escapeCsvCell).join(','),
      ...summary.ads.map((a) =>
        [
          a.id,
          a.title,
          a.ad_type,
          a.statusLabel,
          a.placements.join('; '),
          a.destination_url,
          a.impressions,
          a.clicks,
          a.ctrPercent,
          a.start_date,
          a.end_date,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="mr7-ad-analytics.csv"');
    res.send(lines.join('\n'));
  });

  // ---------------- ADMIN CUSTOMER REVIEWS CRUD ----------------

  app.get('/api/admin/reviews', requireAdminAuth, async (_req, res) => {
    res.json({ reviews: await getProductReviews(true) });
  });

  app.post('/api/admin/reviews', requireAdminAuth, async (req, res) => {
    try {
      const b = req.body as Record<string, unknown>;
      const serviceId = Number(b.service_id);
      const customerName = String(b.customer_name || '').trim().slice(0, 80);
      const rating = Math.max(1, Math.min(5, Math.round(Number(b.rating || 5))));
      const comment = String(b.comment || '').trim().slice(0, 600);
      const isVerifiedPurchase = Boolean(b.is_verified_purchase);
      const isApproved = b.is_approved !== false;

      if (!Number.isFinite(serviceId) || !customerName || !comment) {
        res
          .status(400)
          .json({ error: 'Service, customer name, and review comment are required.' });
        return;
      }

      const [inserted] = await db
        .insert(productReviews)
        .values({
          serviceId,
          customerName,
          rating,
          comment,
          isVerifiedPurchase,
          isApproved,
          createdAt: new Date().toISOString(),
        })
        .returning();

      const created = (await getProductReviews(true)).find((r) => r.id === inserted.id);
      res.status(201).json({ review: created });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create review.' });
    }
  });

  app.put('/api/admin/reviews/:id', requireAdminAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const existing = (await getProductReviews(true)).find((r) => r.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      const b = req.body as Record<string, unknown>;
      const isApproved =
        b.is_approved !== undefined ? Boolean(b.is_approved) : existing.is_approved;
      const isVerifiedPurchase =
        b.is_verified_purchase !== undefined
          ? Boolean(b.is_verified_purchase)
          : existing.is_verified_purchase;

      await db
        .update(productReviews)
        .set({ isApproved, isVerifiedPurchase })
        .where(eq(productReviews.id, id));

      const updated = (await getProductReviews(true)).find((r) => r.id === id);
      res.json({ review: updated });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update review.' });
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdminAuth, async (req, res) => {
    const id = Number(req.params.id);
    const deleted = await db
      .delete(productReviews)
      .where(eq(productReviews.id, id))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Secure Media Upload (chunked & direct)
  const handleMediaUpload = (req: AuthenticatedRequest, res: express.Response) => {
    try {
      const b = req.body as { dataUrl?: string };
      const dataUrl = String(b.dataUrl || '');
      const imgMatch = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      const vidMatch = /^data:video\/mp4;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);

      if (!imgMatch && !vidMatch) {
        res.status(400).json({ error: 'Only PNG, JPEG, WebP images or MP4 videos are supported.' });
        return;
      }

      const extMap: Record<string, 'png' | 'jpg' | 'webp'> = {
        png: 'png',
        jpeg: 'jpg',
        jpg: 'jpg',
        webp: 'webp',
      };
      const ext: 'png' | 'jpg' | 'webp' | 'mp4' = vidMatch ? 'mp4' : extMap[imgMatch![1]];
      const buffer = Buffer.from(vidMatch ? vidMatch[1] : imgMatch![2], 'base64');
      const result = saveValidatedMediaBuffer(ext, buffer);
      if (result.ok === false) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.status(201).json({ url: result.url, mediaType: result.mediaType });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Media upload failed.' });
    }
  };

  const chunkSessions = new Map<
    string,
    {
      ext: 'png' | 'jpg' | 'webp' | 'mp4';
      totalChunks: number;
      received: number;
      parts: Buffer[];
      totalBytes: number;
      createdAt: number;
    }
  >();

  app.post(
    '/api/admin/upload-chunk',
    requireAdminAuth,
    (req: AuthenticatedRequest, res: express.Response) => {
      try {
        const now = Date.now();
        for (const [k, s] of chunkSessions.entries()) {
          if (now - s.createdAt > 15 * 60 * 1000) chunkSessions.delete(k);
        }

        const b = req.body as {
          uploadId?: string;
          chunkIndex?: number;
          totalChunks?: number;
          mimeType?: string;
          chunkBase64?: string;
        };
        const uploadId = String(b.uploadId || '');
        const chunkIndex = Number(b.chunkIndex);
        const totalChunks = Number(b.totalChunks);
        const mimeType = String(b.mimeType || '').toLowerCase();
        const chunkBase64 = String(b.chunkBase64 || '');

        if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
          res.status(400).json({ error: 'Invalid upload session identifier.' });
          return;
        }
        if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 80) {
          res.status(400).json({ error: 'Invalid chunk count.' });
          return;
        }
        if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= totalChunks) {
          res.status(400).json({ error: 'Invalid chunk index.' });
          return;
        }
        const mimeToExt: Record<string, 'png' | 'jpg' | 'webp' | 'mp4'> = {
          'image/png': 'png',
          'image/jpeg': 'jpg',
          'image/jpg': 'jpg',
          'image/webp': 'webp',
          'video/mp4': 'mp4',
        };
        const ext = mimeToExt[mimeType];
        if (!ext) {
          res.status(400).json({ error: 'Only PNG, JPEG, WebP images or MP4 videos are supported.' });
          return;
        }

        const chunkBuf = Buffer.from(chunkBase64, 'base64');
        if (chunkBuf.length === 0 || chunkBuf.length > 1024 * 1024) {
          res.status(400).json({ error: 'Invalid upload chunk payload.' });
          return;
        }

        let session = chunkSessions.get(uploadId);
        if (chunkIndex === 0) {
          session = {
            ext,
            totalChunks,
            received: 0,
            parts: [],
            totalBytes: 0,
            createdAt: now,
          };
          chunkSessions.set(uploadId, session);
        }

        if (
          !session ||
          session.ext !== ext ||
          session.totalChunks !== totalChunks ||
          chunkIndex !== session.received
        ) {
          chunkSessions.delete(uploadId);
          res.status(400).json({ error: 'Upload sequence mismatch. Please retry.' });
          return;
        }

        const maxBytes = ext === 'mp4' ? 20 * 1024 * 1024 : 3 * 1024 * 1024;
        session.totalBytes += chunkBuf.length;
        if (session.totalBytes > maxBytes) {
          chunkSessions.delete(uploadId);
          res.status(400).json({
            error:
              ext === 'mp4'
                ? 'Video size must not exceed 20 MB.'
                : 'Image size must not exceed 3 MB.',
          });
          return;
        }

        session.parts.push(chunkBuf);
        session.received += 1;

        if (session.received < session.totalChunks) {
          res.json({ uploadedChunk: chunkIndex, complete: false });
          return;
        }

        const fullBuffer = Buffer.concat(session.parts);
        chunkSessions.delete(uploadId);

        const result = saveValidatedMediaBuffer(ext, fullBuffer);
        if (result.ok === false) {
          res.status(400).json({ error: result.error });
          return;
        }
        res.status(201).json({ url: result.url, mediaType: result.mediaType, complete: true });
      } catch (err) {
        console.error('Chunk upload error:', err);
        res.status(500).json({ error: 'Chunk upload failed.' });
      }
    }
  );

  app.post('/api/admin/upload', requireAdminAuth, handleMediaUpload);
  app.post('/api/admin/upload-media', requireAdminAuth, handleMediaUpload);

  // Account & Security Update
  app.put('/api/admin/account', requireAdminAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const admin = await getPrimaryAdmin();
      const b = req.body as Record<string, unknown>;
      const currentPassword = String(b.currentPassword || '');
      const newEmail = b.newEmail ? String(b.newEmail).trim().toLowerCase() : admin.email;
      const newUsername =
        typeof b.newUsername === 'string' ? b.newUsername.trim() : admin.username;
      const newPassword = b.newPassword ? String(b.newPassword) : '';

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!/^[a-zA-Z0-9_.@-]{3,32}$/.test(newUsername)) {
        res.status(400).json({
          error: 'Username must be 3–32 characters (letters, numbers, _, -, ., or @).',
        });
        return;
      }

      const envPass = getEnvAdminPassword();
      const verifiedCurrent =
        (admin.passwordHash && verifyPassword(currentPassword, admin.passwordHash)) ||
        (envPass.length > 0 && constantTimeStringMatch(currentPassword, envPass));

      if (!verifiedCurrent) {
        res.status(403).json({ error: 'Current password verification failed.' });
        return;
      }

      let nextHash = admin.passwordHash;
      let mustChange = admin.mustChangePassword;
      if (newPassword) {
        if (!isStrongPassword(newPassword)) {
          res.status(400).json({
            error: 'New password must be at least 8 characters and include letters and numbers.',
          });
          return;
        }
        nextHash = hashPassword(newPassword);
        mustChange = false;
      }

      await db
        .update(adminUsers)
        .set({
          email: newEmail,
          username: newUsername,
          passwordHash: nextHash,
          mustChangePassword: mustChange,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(adminUsers.id, admin.id));

      const token = signSessionToken(admin.id, newEmail);
      res.json({
        token,
        email: newEmail,
        username: newUsername,
        mustChangePassword: Boolean(mustChange),
      });
    } catch (err) {
      console.error('Account update error:', err);
      res.status(500).json({ error: 'Failed to update admin account.' });
    }
  });

  // Vite / Static Frontend Serving
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found.' });
    });
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MR7 platform listening on http://localhost:${PORT}`);
    // Non-blocking background DB warmup so scale-to-zero Cloud SQL wakes before first visitor hit
    void ensureDatabaseSeeded().catch((err) => {
      console.warn('[MR7 DB] Deferred background warmup pending:', (err as Error).message);
    });
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
