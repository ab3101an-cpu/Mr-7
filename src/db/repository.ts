import crypto from 'crypto';
import { and, asc, desc, eq, isNull, or, sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import type {
  AdPlacement,
  AdType,
  AdminNotificationItem,
  AdvertisementItem,
  CoinPackage,
  CustomerProfile,
  CustomerRecord,
  CustomPaymentMethodConfig,
  CustomWebsiteSection,
  EnabledSectionsMap,
  HomepageCollectionItem,
  OrderRecord,
  OrderStatus,
  PlatformSlug,
  ProductFaqItem,
  ProductPackageOption,
  ProductReview,
  PromoPopup,
  ServiceItem,
  SiteSettings,
  StoryCategoryType,
  SuccessStory,
  VisualProofItem,
} from '../shared/types.ts';
import { db, pool, withDbRetry } from './index.ts';
import {
  adminUsers,
  advertisementEvents,
  advertisements,
  analyticsSnapshots,
  coinPackages,
  customers,
  homepageCollections,
  notifications,
  orderItems,
  orders,
  payments,
  popups,
  productCategories,
  productReviews,
  services,
  siteSettings,
  successStories,
  users,
  websiteVisitors,
} from './schema.ts';

const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export function getUploadsDir(): string {
  return UPLOADS_DIR;
}

const DEFAULT_ENABLED_SECTIONS: EnabledSectionsMap = {
  collectionsGrid: true,
  coinsPreview: true,
  ukPreview: true,
  whatsappMockups: true,
  circularStories: true,
};

const DEFAULT_UK_SCREENSHOTS: VisualProofItem[] = [
  {
    id: 'uk-sample-1',
    title: 'UK Account Setup & LIVE Readiness (Sample)',
    caption:
      'Sample placeholder — Upload authentic customer-approved UK account setup and LIVE eligibility screenshots from the Admin Dashboard.',
    imageUrl: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
    isSample: true,
  },
  {
    id: 'uk-sample-2',
    title: 'UK Monetization Progress Snapshot (Sample)',
    caption:
      'Sample placeholder — Replace with customer-approved monetization eligibility or payout readiness screenshots.',
    imageUrl: '/src/assets/images/uk_london_bigben_1796314885363.jpg',
    isSample: true,
  },
];

const DEFAULT_COIN_SCREENSHOTS: VisualProofItem[] = [
  {
    id: 'coin-sample-1',
    title: 'Authorized TikTok Coin Fulfillment (Sample)',
    caption:
      'Sample placeholder — Administrator can upload genuine customer-approved coin balance confirmation screenshots.',
    imageUrl: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
    isSample: true,
  },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: 'MR7',
  tagline: 'International Digital Growth & Multi-Platform Marketplace',
  heroHeading: 'YOUR DIGITAL GROWTH STARTS HERE',
  heroSubheading:
    'Premium Social Media Services, Digital Solutions & Professional Support.',
  heroBannerImage: '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
  logoUrl: '/src/assets/images/mr7_dp_emblem_1796314887546.jpg',
  ukBannerImage: '/src/assets/images/uk_london_bigben_1796314885363.jpg',
  ukShowcaseImage: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
  coinWalletImage: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
  whatsappShowcaseImage: '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
  ukEarningScreenshots: DEFAULT_UK_SCREENSHOTS,
  coinScreenshots: DEFAULT_COIN_SCREENSHOTS,
  primaryColor: '#D4AF37',
  accentColor: '#F3E5AB',
  purpleColor: '#7C3AED',
  blueColor: '#2563EB',
  pinkColor: '#EC4899',
  cyanColor: '#06B6D4',
  animationsEnabled: true,
  enabledSections: DEFAULT_ENABLED_SECTIONS,
  customSections: [] as CustomWebsiteSection[],
  whatsappNumber: '923077898599',
  whatsappDisplay: '0307 7898599',
  contactEmail: 'concierge@mr7digital.com',
  socialLinks: {
    tiktok: 'https://www.tiktok.com/',
    instagram: 'https://www.instagram.com/',
    youtube: 'https://www.youtube.com/',
    facebook: 'https://www.facebook.com/',
    whatsapp: 'https://wa.me/923077898599',
  },
  coinMinQuantity: 30,
  pollMinQuantity: 50,
  pollUnitRate: 1.5,
  channelMinQuantity: 100,
  channelUnitRate: 2.0,
  adSchedulerEnabled: true,
  adIntervalMinutes: 5,
  adIntervalSeconds: 300,
  adCloseDelaySeconds: 30,
  adDefaultPopupSeconds: 30,
  adDefaultVideoSeconds: 30,
  paymentConfig: {
    cashOnWhatsapp: {
      enabled: true,
      label: 'Cash on WhatsApp',
      instructions:
        'Order now and get EasyPaisa / JazzCash details directly on WhatsApp to send payment & screenshot.',
      logoUrl: 'preset:whatsapp',
    },
    easypaisa: {
      enabled: true,
      label: 'EasyPaisa',
      accountNumber: '03049090816',
      accountTitle: 'Muhammad Ahmad',
      instructions:
        'Send the total order amount to this EasyPaisa account, then enter your Transaction ID or upload the payment screenshot.',
      logoUrl: 'preset:easypaisa',
    },
    jazzcash: {
      enabled: true,
      label: 'JazzCash',
      accountNumber: '03049090816',
      accountTitle: 'Muhammad Ahmad',
      instructions:
        'Send the total order amount to this JazzCash account, then enter your Transaction ID or upload the payment screenshot.',
      logoUrl: 'preset:jazzcash',
    },
    customMethods: [],
  },
};

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getDefaultEnrichmentForService(
  slug: string,
  platform: string,
  imageUrl: string,
  salePrice: number,
  originalPrice: number
): {
  gallery: string[];
  packages: ProductPackageOption[];
  delivery: string;
  faqs: ProductFaqItem[];
} {
  if (platform === 'uk-accounts') {
    const isPremium = slug.includes('premium');
    return {
      gallery: [
        imageUrl,
        '/src/assets/images/uk_london_bigben_1796314885363.jpg',
        '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
      ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i),
      packages: [
        { name: 'UK Account Standard', price: 1500, originalPrice: 3000 },
        { name: 'UK Premium Account (+120 Coins)', price: 2000, originalPrice: 4000 },
      ],
      delivery: isPremium
        ? 'Fulfilled within 30–90 minutes via WhatsApp concierge onboarding. Password-free authorized coin credit included where permitted.'
        : 'Fulfilled within 30–90 minutes with step-by-step UK account setup and TikTok LIVE & Creator Rewards readiness consultation.',
      faqs: [
        {
          question: 'Do I need to share my personal password?',
          answer: 'No. MR7 provides structured setup guidance and password-free authorized onboarding.',
        },
        {
          question: 'Are TikTok LIVE and monetization guaranteed?',
          answer: 'LIVE access and Creator Rewards always remain subject to official TikTok regional and content compliance rules.',
        },
      ],
    };
  }

  if (platform === 'whatsapp') {
    return {
      gallery: [
        imageUrl,
        '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
        '/src/assets/images/service_whatsapp_campaign_1796313639939.jpg',
      ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i),
      packages: [
        { name: 'Starter Outreach Tier', price: salePrice, originalPrice },
        {
          name: 'Growth Campaign Tier (2x Reach)',
          price: Math.round(salePrice * 1.9),
          originalPrice: Math.round(originalPrice * 1.9),
        },
      ],
      delivery:
        'Campaign launches within 1–3 hours after WhatsApp link confirmation. Transparent, authentic audience outreach only.',
      faqs: [
        {
          question: 'Does MR7 manipulate poll outcomes?',
          answer: 'No. MR7 strictly runs legitimate campaign promotion and authentic audience invitation funnels.',
        },
        {
          question: 'What details do I need to share?',
          answer: 'Only your public WhatsApp channel or poll link and preferred campaign option.',
        },
      ],
    };
  }

  return {
    gallery: [
      imageUrl,
      '/src/assets/images/platform_media_prism_1796315552015.jpg',
      '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
    ].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i),
    packages: [
      { name: 'Standard Growth Package', price: salePrice, originalPrice },
      {
        name: 'Priority Accelerator Package',
        price: Math.round(salePrice * 1.75),
        originalPrice: Math.round(originalPrice * 1.75),
      },
    ],
    delivery:
      'Password-free execution via public handle or post URL. Onboarding begins within 1–2 hours of WhatsApp confirmation.',
    faqs: [
      {
        question: 'Is this service password-free and platform-compliant?',
        answer:
          'Yes. MR7 never asks for account passwords and operates strictly through compliant promotional channels.',
      },
      {
        question: 'How do I receive order updates?',
        answer:
          'You receive an instant MR7 Order Reference code upon checkout plus direct concierge updates on WhatsApp (0307 7898599).',
      },
    ],
  };
}

function getCoreSeedServices() {
  return [
    {
      slug: 'uk-account-standard',
      platform: 'uk-accounts',
      category: 'UK Account',
      name: 'UK Account',
      description:
        'Structured UK TikTok account setup consulting, LIVE eligibility guidance, and For You optimization roadmap for international creator reach.',
      features: [
        'UK TikTok account setup assistance',
        'TikTok LIVE eligibility guidance, subject to platform rules',
        'For You page optimization guidance',
        'Monetization eligibility roadmap & onboarding support',
      ],
      disclosure:
        'Eligibility Notice: TikTok LIVE and monetization remain subject to TikTok official regional policies and creator content compliance.',
      original_price: 3000,
      sale_price: 1500,
      image_url: '/src/assets/images/uk_london_bigben_1796314885363.jpg',
      is_featured: true,
      sort_order: 1,
    },
    {
      slug: 'uk-account-premium',
      platform: 'uk-accounts',
      category: 'UK Premium Account',
      name: 'UK Premium Account',
      description:
        'Executive UK TikTok account package with full monetization guidance, trending content audits, and 120 complimentary authorized coins where permitted.',
      features: [
        'Complete UK account setup & verification guidance',
        'TikTok LIVE & Creator Rewards eligibility support',
        'Trending content & For You optimization audit',
        '120 complimentary coins (password-free, where permitted)',
      ],
      disclosure:
        'Eligibility Notice: Complimentary coins are fulfilled via authorized recharge channels without password access. LIVE and earnings depend on platform requirements.',
      original_price: 4000,
      sale_price: 2000,
      image_url: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
      is_featured: true,
      sort_order: 2,
    },
    {
      slug: 'tiktok-followers-growth',
      platform: 'tiktok',
      category: 'Followers',
      name: 'TikTok Followers Growth',
      description:
        'Targeted TikTok audience outreach and profile funnel optimization designed to grow real, niche-relevant followers in compliance with platform rules.',
      features: [
        'Niche audience discovery & creator positioning',
        'Profile conversion & bio optimization',
        'Compliant organic + Spark outreach workflow',
        'Password-free execution via public handle',
      ],
      disclosure: '100% policy-compliant audience outreach without bots or password access.',
      original_price: 2800,
      sale_price: 1800,
      image_url: '/src/assets/images/coins_3d_gold_stack_1796315552649.jpg',
      is_featured: true,
      sort_order: 3,
    },
    {
      slug: 'tiktok-views-campaign',
      platform: 'tiktok',
      category: 'Views',
      name: 'TikTok Views Promotion',
      description:
        'High-retention Spark Ads and discovery promotion focused on putting your short-form videos in front of genuine regional viewers.',
      features: [
        'Official TikTok Promote / Spark Ads alignment',
        'Retention hook audit before launch',
        'Regional & interest audience targeting',
        'Transparent view performance tracking',
      ],
      disclosure: 'Operated strictly through legitimate TikTok promotional channels.',
      original_price: 2200,
      sale_price: 1400,
      image_url: '/src/assets/images/tiktok_coins_wallet_1796314885018.jpg',
      is_featured: true,
      sort_order: 4,
    },
    {
      slug: 'tiktok-likes-outreach',
      platform: 'tiktok',
      category: 'Likes',
      name: 'TikTok Likes & Engagement',
      description:
        'Encourage authentic viewer appreciation and interaction through structured content hooks, trending audio pairing, and promoted reach.',
      features: [
        'Interactive caption & comment-prompt framing',
        'Targeted promoted distribution',
        'Engagement-rate diagnostic review',
        'Compliant organic engagement support',
      ],
      disclosure: 'Genuine audience interaction promoted safely within TikTok guidelines.',
      original_price: 2000,
      sale_price: 1200,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: false,
      sort_order: 5,
    },
    {
      slug: 'tiktok-account-consultation',
      platform: 'tiktok',
      category: 'Account Consultation',
      name: 'TikTok Account Consultation',
      description:
        'One-on-one strategic audit of niche positioning, retention curves, monetization readiness, and posting cadence for emerging creators.',
      features: [
        'Full profile & bio conversion audit',
        'Niche authority content pillars',
        'Retention curve diagnostic walkthrough',
        '30-day structured roadmap',
      ],
      disclosure: 'Live consultation delivered via WhatsApp concierge.',
      original_price: 3000,
      sale_price: 1800,
      image_url: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
      is_featured: false,
      sort_order: 6,
    },
    {
      slug: 'tiktok-content-promotion',
      platform: 'tiktok',
      category: 'Content Promotion',
      name: 'TikTok Content Promotion',
      description:
        'Targeted Spark Ads and legitimate audience reach campaigns structured around your best-performing short-form videos.',
      features: [
        'Official ad-account campaign structuring',
        'Audience interest & geo targeting',
        'Retention hook review before promotion',
        'Campaign performance reporting',
      ],
      disclosure: '100% policy-compliant promotion via legitimate ad channels.',
      original_price: 3500,
      sale_price: 2200,
      image_url: '/src/assets/images/service_tiktok_coins_1796313639529.jpg',
      is_featured: true,
      sort_order: 7,
    },
    {
      slug: 'youtube-subscribers-growth',
      platform: 'youtube',
      category: 'Subscribers',
      name: 'YouTube Subscribers Growth',
      description:
        'Channel positioning, binge-session playlist architecture, and discovery promotion aimed at converting viewers into long-term subscribers.',
      features: [
        'Subscribe-funnel end-screen & pinned CTA setup',
        'Discovery & Shorts-to-long-form bridge',
        'Compliant Google Ads channel promotion',
        'Zero bots or policy-violating traffic',
      ],
      disclosure: 'Built strictly on white-hat YouTube audience growth standards.',
      original_price: 4200,
      sale_price: 2700,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 8,
    },
    {
      slug: 'youtube-views-campaigns',
      platform: 'youtube',
      category: 'Views',
      name: 'YouTube Views & Discovery',
      description:
        'Official Google Ads in-feed and discovery campaigns engineered to connect your videos with high-intent viewers.',
      features: [
        'Google Ads in-feed & discovery campaign setup',
        'Keyword & competitor placement targeting',
        'CPV & watch-time retention optimization',
        'Verified campaign analytics summary',
      ],
      disclosure: 'Executed exclusively through official Google Ads infrastructure.',
      original_price: 4500,
      sale_price: 2900,
      image_url: '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
      is_featured: true,
      sort_order: 9,
    },
    {
      slug: 'youtube-channel-optimization',
      platform: 'youtube',
      category: 'Channel Optimization',
      name: 'YouTube Channel Optimization',
      description:
        'Complete channel layout restructuring, playlist funnels, high-contrast thumbnails, and keyword SEO for sustained discoverability.',
      features: [
        'Channel homepage & trailer layout',
        'Search intent keyword & description SEO',
        'High-CTR thumbnail direction',
        'End-screen & card retention setup',
      ],
      disclosure: 'Advisory and optimization delivered safely via Studio review.',
      original_price: 4500,
      sale_price: 2800,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 10,
    },
    {
      slug: 'youtube-video-promotion',
      platform: 'youtube',
      category: 'Video Promotion',
      name: 'YouTube Video Promotion',
      description:
        'Full video launch packaging combining title A/B hooks, thumbnail design, metadata SEO, and targeted ad distribution.',
      features: [
        '3 high-CTR title variations per video',
        'Custom luxury thumbnail asset',
        'Targeted search & topic distribution',
        'Post-launch analytics breakdown',
      ],
      disclosure: 'Compliant YouTube promotion tailored to your niche.',
      original_price: 3800,
      sale_price: 2400,
      image_url: '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
      is_featured: false,
      sort_order: 11,
    },
    {
      slug: 'instagram-followers-growth',
      platform: 'instagram',
      category: 'Followers',
      name: 'Instagram Followers Strategy',
      description:
        'Authority grid positioning, targeted Meta discovery campaigns, and share-worthy carousel frameworks to attract genuine followers.',
      features: [
        'Targeted Meta audience discovery setup',
        'Visual grid & aesthetic authority overhaul',
        'Save & share carousel templates',
        'Authentic follower conversion tracking',
      ],
      disclosure: 'Strictly policy-compliant Meta growth—no automated bots.',
      original_price: 3400,
      sale_price: 2100,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 12,
    },
    {
      slug: 'instagram-likes-engagement',
      platform: 'instagram',
      category: 'Likes',
      name: 'Instagram Likes & Engagement',
      description:
        'Community activation systems leveraging interactive Stories, Reels hooks, and compliant Meta promotion for organic likes and saves.',
      features: [
        'Interactive Story poll & Q&A cadence',
        'Visual contrast & cover hook polish',
        'Compliant engagement ad boost setup',
        'Comment-to-DM funnel guidance',
      ],
      disclosure: 'Authentic audience interaction aligned with Instagram terms.',
      original_price: 2600,
      sale_price: 1600,
      image_url: '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
      is_featured: false,
      sort_order: 13,
    },
    {
      slug: 'instagram-reels-promotion',
      platform: 'instagram',
      category: 'Reels Promotion',
      name: 'Instagram Reels Promotion',
      description:
        'Meta-compliant Reels amplification campaigns engineered to attract relevant regional audiences and qualified profile visits.',
      features: [
        'Meta Ads Manager campaign alignment',
        'Targeted demographic & interest setup',
        'Cover & caption optimization',
        'Post-campaign insight summary',
      ],
      disclosure: 'Operated solely through legitimate Meta advertising workflows.',
      original_price: 4000,
      sale_price: 2500,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 14,
    },
    {
      slug: 'instagram-profile-optimization',
      platform: 'instagram',
      category: 'Profile Optimization',
      name: 'Instagram Profile Optimization',
      description:
        'Complete optimization of bio keywords, story highlight covers, link-in-bio hierarchy, and search discoverability.',
      features: [
        'Searchable username & name-field SEO',
        'High-converting bio copy rewrite',
        'Story highlights architecture',
        'DM inquiry funnel setup',
      ],
      disclosure: 'Consulting deliverables provided via document and live walkthrough.',
      original_price: 2000,
      sale_price: 1200,
      image_url: '/src/assets/images/uk_crown_account_card_1796315552408.jpg',
      is_featured: false,
      sort_order: 15,
    },
    {
      slug: 'facebook-page-promotion',
      platform: 'facebook',
      category: 'Page Promotion',
      name: 'Facebook Page Promotion',
      description:
        'Targeted Meta Page promotion campaigns, Business Suite setup, and messaging automation to expand regional brand presence.',
      features: [
        'Official Meta Page promotion campaign setup',
        'Business Suite & WhatsApp CTA linking',
        'Regional demographic & interest targeting',
        'Weekly campaign snapshot',
      ],
      disclosure: 'Compliant Meta Business Page advertising setup.',
      original_price: 3200,
      sale_price: 1900,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 16,
    },
    {
      slug: 'facebook-followers-growth',
      platform: 'facebook',
      category: 'Followers',
      name: 'Facebook Followers Outreach',
      description:
        'Audience-building Page campaigns and Reels cross-posting systems designed to grow authentic Facebook page followers.',
      features: [
        'Targeted Page-like & follow ad structuring',
        'Page quality & policy compliance audit',
        'Reels cross-posting organic funnel',
        'Audience insight alignment',
      ],
      disclosure: 'Policy-aligned Meta growth without automated traffic.',
      original_price: 2800,
      sale_price: 1700,
      image_url: '/src/assets/images/mr7_vibrant_hero_1796314884260.jpg',
      is_featured: false,
      sort_order: 17,
    },
    {
      slug: 'facebook-content-promotion',
      platform: 'facebook',
      category: 'Content Promotion',
      name: 'Facebook Content Promotion',
      description:
        'Targeted Meta post and video promotion tailored to regional demographics, interests, and conversion objectives.',
      features: [
        'Targeted regional audience build',
        'Creative copy & call-to-action polish',
        'Cost-per-engagement optimization',
        'Meta Pixel & ad creative testing',
      ],
      disclosure: 'Official Meta ad delivery only.',
      original_price: 3400,
      sale_price: 2100,
      image_url: '/src/assets/images/platform_media_prism_1796315552015.jpg',
      is_featured: true,
      sort_order: 18,
    },
    {
      slug: 'whatsapp-poll-campaign-outreach',
      platform: 'whatsapp',
      category: 'WhatsApp Poll Campaign',
      name: 'WhatsApp Poll Campaign',
      description:
        'Legitimate poll campaign structuring, option A–H promotion, and transparent audience outreach calculated at Rs. 1.50 per campaign unit (min. 50 units).',
      features: [
        'Legitimate poll creation & option structuring (A–H)',
        'Channel audience promotion & outreach strategy',
        'Transparent unit pricing: 1,000 units = Rs. 1,500',
        'Compliant organic engagement reporting',
      ],
      disclosure:
        'Compliance Policy: MR7 strictly provides legitimate poll creation, campaign promotion, and authentic audience outreach. We never manipulate actual poll results or fabricate votes.',
      original_price: 2000,
      sale_price: 1500,
      image_url: '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
      is_featured: true,
      sort_order: 19,
    },
    {
      slug: 'whatsapp-channel-followers-outreach',
      platform: 'whatsapp',
      category: 'WhatsApp Channel Followers',
      name: 'WhatsApp Channel Followers',
      description:
        'Structured WhatsApp Channel promotion and legitimate audience outreach calculated live by quantity (min. 100 units at Rs. 2.00/unit).',
      features: [
        'Channel link positioning & broadcast promotion',
        'Cross-platform subscriber invitation funnels',
        'Live custom quantity calculator',
        '100% authentic audience outreach compliance',
      ],
      disclosure:
        'Compliance Policy: Strictly authentic channel promotion and organic audience invitation campaigns.',
      original_price: 2500,
      sale_price: 2000,
      image_url: '/src/assets/images/whatsapp_campaign_crystal_1796315552626.jpg',
      is_featured: true,
      sort_order: 20,
    },
  ];
}

function getSampleSuccessStoryEntries() {
  const platforms: Array<'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp'> = [
    'tiktok',
    'tiktok',
    'youtube',
    'instagram',
    'whatsapp',
    'facebook',
  ];

  const categories: Array<{
    type: 'tiktok_earning' | 'withdrawal_proof' | 'growth_analytics' | 'whatsapp_review';
    service: string;
    headlines: string[];
    metrics: string[];
    quotes: string[];
  }> = [
    {
      type: 'tiktok_earning',
      service: 'UK TikTok Account & Monetization Guidance',
      headlines: [
        'Creator Rewards Dashboard Overview',
        'Monthly RPM & Qualified Views Summary',
        'UK Creator Monetization Progress Milestone',
      ],
      metrics: [
        'SAMPLE · Est. $420.00 Dashboard Layout',
        'SAMPLE · Est. $865.50 Creator Rewards Mockup',
        'SAMPLE · Est. $1,240.00 Monthly Overview',
      ],
      quotes: [
        'Thank you MR7. My account is growing and I really appreciate your support.',
        'Sir, my account reach has improved. Thank you for guiding me throughout the process.',
        'Clear monetization eligibility guidance helped me structure original content consistently.',
      ],
    },
    {
      type: 'withdrawal_proof',
      service: 'UK Account Payout & Withdrawal Guidance',
      headlines: [
        'Creator Payout Confirmation Layout',
        'Bank Transfer Settlement Receipt Card',
        'Monthly Earnings Withdrawal Summary',
      ],
      metrics: [
        'SAMPLE · Payout $350.00 Illustration',
        'SAMPLE · Settlement $680.00 Demo Card',
        'SAMPLE · Transfer $1,050.00 Demo Layout',
      ],
      quotes: [
        'Thank you so much, sir! My withdrawal has been received successfully. I am very happy with your support.',
        'Thank you MR7. My payout setup went smoothly with your step-by-step guidance.',
        'Really appreciate the clear verification walkthrough and responsive WhatsApp support.',
      ],
    },
    {
      type: 'growth_analytics',
      service: 'Multi-Platform Growth & Reach Optimization',
      headlines: [
        'TikTok Followers & For You Reach Analytics',
        'YouTube Subscribers & Watch-Time Growth',
        'Instagram & Facebook Reach Acceleration',
      ],
      metrics: [
        'SAMPLE · +18.4K Followers Growth Chart',
        'SAMPLE · +142K Video Views Analytics',
        'SAMPLE · +9.2K Subscribers Reach Card',
      ],
      quotes: [
        'Sir, my account reach has improved. Thank you for guiding me throughout the process.',
        'Reworking hooks and thumbnail contrast doubled our organic discovery across uploads.',
        'Very transparent service—clear analytics guidance without ever asking for a password.',
      ],
    },
    {
      type: 'whatsapp_review',
      service: 'TikTok Coins & WhatsApp Campaign Support',
      headlines: [
        'Verified WhatsApp Client Feedback Card',
        'Instant Coins & Campaign Delivery Review',
        'Dedicated Concierge Client Endorsement',
      ],
      metrics: [
        'SAMPLE · WhatsApp Review Card',
        'SAMPLE · Authorized Fulfillment Review',
        'SAMPLE · Priority Support Feedback',
      ],
      quotes: [
        'Thank you so much, sir! My withdrawal has been received successfully. I am very happy with your support.',
        'Thank you MR7. My account is growing and I really appreciate your support.',
        'Fast WhatsApp confirmation and transparent coin calculator pricing every single time.',
      ],
    },
  ];

  const rows: Array<{
    clientName: string;
    roleOrHandle: string;
    platform: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp';
    serviceUsed: string;
    headline: string;
    quote: string;
    metricLabel: string;
    storyType: string;
    createdAt: string;
  }> = [];

  const baseTime = Date.UTC(2026, 10, 1, 10, 0, 0);
  for (let i = 1; i <= 45; i++) {
    const cat = categories[(i - 1) % categories.length];
    const subIdx = Math.floor((i - 1) / categories.length) % 3;
    const plat = platforms[(i - 1) % platforms.length];
    const num = String(i).padStart(2, '0');
    rows.push({
      clientName: `Demo Slot #${num}`,
      roleOrHandle: `SAMPLE · ${cat.type.replace('_', ' ').toUpperCase()}`,
      platform: plat,
      serviceUsed: cat.service,
      headline: `${cat.headlines[subIdx]} (Sample #${num})`,
      quote: cat.quotes[subIdx],
      metricLabel: cat.metrics[subIdx],
      storyType: cat.type,
      createdAt: new Date(baseTime + i * 86400000).toISOString(),
    });
  }
  return rows;
}

// Lazy single-run seed initializer with cold-start retry & idempotent table guard
let seedPromise: Promise<void> | null = null;

async function ensureTablesExist(): Promise<void> {
  const probe = await pool.query<{ exists: boolean }>(
    "SELECT to_regclass('public.site_settings') IS NOT NULL AS exists"
  );
  if (probe.rows[0]?.exists) {
    return;
  }

  let ddlPool = pool;
  let shouldCloseDdlPool = false;
  if (process.env.SQL_ADMIN_USER && process.env.SQL_ADMIN_PASSWORD && process.env.SQL_HOST) {
    const { Pool: PgPool } = await import('pg');
    ddlPool = new PgPool({
      host: process.env.SQL_HOST,
      port: Number(process.env.SQL_PORT || 5432),
      user: process.env.SQL_ADMIN_USER,
      password: process.env.SQL_ADMIN_PASSWORD,
      database: process.env.SQL_DB_NAME,
      connectionTimeoutMillis: 15000,
    });
    shouldCloseDdlPool = true;
  }

  try {
    await ddlPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      uid TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      password_hash TEXT,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      display_name TEXT NOT NULL DEFAULT '',
      customer_handle TEXT NOT NULL DEFAULT '',
      whatsapp_phone TEXT NOT NULL DEFAULT '',
      social_handle TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);

    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      username TEXT NOT NULL DEFAULT '',
      password_hash TEXT,
      must_change_password BOOLEAN NOT NULL DEFAULT false,
      recovery_token_hash TEXT,
      recovery_expires_at TEXT,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_categories (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      platform TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT true
    );

    CREATE TABLE IF NOT EXISTS homepage_collections (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL,
      target_route TEXT NOT NULL,
      icon_url TEXT NOT NULL DEFAULT '',
      ring_color TEXT NOT NULL DEFAULT '#D4AF37',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT true
    );

    CREATE TABLE IF NOT EXISTS coin_packages (
      id SERIAL PRIMARY KEY,
      coins INTEGER NOT NULL,
      price INTEGER NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      is_popular BOOLEAN NOT NULL DEFAULT false,
      is_active BOOLEAN NOT NULL DEFAULT true,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS services (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_id INTEGER REFERENCES product_categories(id) ON DELETE SET NULL,
      platform TEXT NOT NULL,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      features JSONB NOT NULL DEFAULT '[]'::jsonb,
      disclosure TEXT NOT NULL DEFAULT '',
      original_price INTEGER NOT NULL,
      sale_price INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      gallery_images JSONB NOT NULL DEFAULT '[]'::jsonb,
      package_options JSONB NOT NULL DEFAULT '[]'::jsonb,
      delivery_info TEXT NOT NULL DEFAULT '',
      faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
      is_featured BOOLEAN NOT NULL DEFAULT false,
      is_active BOOLEAN NOT NULL DEFAULT true,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      whatsapp_phone TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL DEFAULT '',
      total_orders INTEGER NOT NULL DEFAULT 0,
      total_spent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      service_name TEXT NOT NULL,
      package_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      instructions TEXT NOT NULL DEFAULT '',
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      status TEXT NOT NULL DEFAULT 'pending',
      tracking_note TEXT NOT NULL DEFAULT 'Order received and queued for concierge review.',
      tracking_stage INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
      service_name TEXT NOT NULL,
      package_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      method TEXT NOT NULL DEFAULT 'whatsapp_concierge',
      amount INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'PKR',
      status TEXT NOT NULL DEFAULT 'pending',
      reference TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS advertisements (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      ad_type TEXT NOT NULL DEFAULT 'image',
      media_url TEXT NOT NULL DEFAULT '',
      destination_url TEXT NOT NULL DEFAULT '',
      cta_label TEXT NOT NULL DEFAULT 'Visit Website',
      placements JSONB NOT NULL DEFAULT '["timed_popup"]'::jsonb,
      popup_duration_seconds INTEGER NOT NULL DEFAULT 30,
      sound_enabled BOOLEAN NOT NULL DEFAULT false,
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      frequency_limit INTEGER NOT NULL DEFAULT 20,
      is_active BOOLEAN NOT NULL DEFAULT true,
      impressions INTEGER NOT NULL DEFAULT 0,
      clicks INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS advertisement_events (
      id SERIAL PRIMARY KEY,
      advertisement_id INTEGER NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      page_route TEXT NOT NULL DEFAULT 'home',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS success_stories (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL,
      role_or_handle TEXT NOT NULL,
      platform TEXT NOT NULL,
      service_used TEXT NOT NULL,
      headline TEXT NOT NULL,
      quote TEXT NOT NULL,
      metric_label TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      story_type TEXT NOT NULL DEFAULT 'whatsapp_review',
      is_demo BOOLEAN NOT NULL DEFAULT true,
      is_published BOOLEAN NOT NULL DEFAULT true,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS popups (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      message TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_target TEXT NOT NULL,
      popup_type TEXT NOT NULL DEFAULT 'offer',
      delay_seconds INTEGER NOT NULL DEFAULT 12,
      is_active BOOLEAN NOT NULL DEFAULT true
    );

    CREATE TABLE IF NOT EXISTS product_reviews (
      id SERIAL PRIMARY KEY,
      service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      is_verified_purchase BOOLEAN NOT NULL DEFAULT false,
      is_approved BOOLEAN NOT NULL DEFAULT false,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_visitors (
      id SERIAL PRIMARY KEY,
      visitor_key TEXT NOT NULL,
      page_route TEXT NOT NULL DEFAULT 'home',
      user_agent TEXT NOT NULL DEFAULT '',
      visited_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'order',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      related_order_code TEXT NOT NULL DEFAULT '',
      is_read BOOLEAN NOT NULL DEFAULT false,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS analytics_snapshots (
      id SERIAL PRIMARY KEY,
      metric_date TEXT NOT NULL UNIQUE,
      visitors_count INTEGER NOT NULL DEFAULT 0,
      orders_count INTEGER NOT NULL DEFAULT 0,
      revenue_total INTEGER NOT NULL DEFAULT 0,
      ad_impressions INTEGER NOT NULL DEFAULT 0,
      ad_clicks INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
  `);
  } finally {
    if (shouldCloseDdlPool) {
      await ddlPool.end().catch(() => {});
    }
  }
}

export async function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = withDbRetry(() => runIdempotentSeed(), 'database-seed', 4).catch((err) => {
      seedPromise = null;
      console.error('Database seed failed:', err);
      throw new Error('Database initialization failed. Please try again later.', { cause: err });
    });
  }
  return seedPromise;
}

async function runIdempotentSeed(): Promise<void> {
  await ensureTablesExist();
  const now = new Date().toISOString();

  // 1. Seed primary admin user if table empty
  const existingAdmin = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  if (existingAdmin.length === 0) {
    const adminEmail = (process.env.ADMIN_EMAIL || 'h8243293@gmail.com')
      .trim()
      .toLowerCase();
    await db
      .insert(adminUsers)
      .values({
        email: adminEmail,
        passwordHash: null,
        mustChangePassword: true,
        updatedAt: now,
      })
      .onConflictDoNothing();
  }

  // 2. Seed site settings idempotently
  const settingsEntries: Array<{ key: string; value: string; updatedAt: string }> = [
    { key: 'brandName', value: DEFAULT_SETTINGS.brandName, updatedAt: now },
    { key: 'tagline', value: DEFAULT_SETTINGS.tagline, updatedAt: now },
    { key: 'heroHeading', value: DEFAULT_SETTINGS.heroHeading, updatedAt: now },
    { key: 'heroSubheading', value: DEFAULT_SETTINGS.heroSubheading, updatedAt: now },
    { key: 'heroBannerImage', value: DEFAULT_SETTINGS.heroBannerImage, updatedAt: now },
    { key: 'logoUrl', value: DEFAULT_SETTINGS.logoUrl, updatedAt: now },
    { key: 'ukBannerImage', value: DEFAULT_SETTINGS.ukBannerImage, updatedAt: now },
    { key: 'ukShowcaseImage', value: DEFAULT_SETTINGS.ukShowcaseImage, updatedAt: now },
    { key: 'coinWalletImage', value: DEFAULT_SETTINGS.coinWalletImage, updatedAt: now },
    { key: 'whatsappShowcaseImage', value: DEFAULT_SETTINGS.whatsappShowcaseImage, updatedAt: now },
    {
      key: 'ukEarningScreenshots',
      value: JSON.stringify(DEFAULT_SETTINGS.ukEarningScreenshots),
      updatedAt: now,
    },
    {
      key: 'coinScreenshots',
      value: JSON.stringify(DEFAULT_SETTINGS.coinScreenshots),
      updatedAt: now,
    },
    { key: 'primaryColor', value: DEFAULT_SETTINGS.primaryColor, updatedAt: now },
    { key: 'accentColor', value: DEFAULT_SETTINGS.accentColor, updatedAt: now },
    { key: 'purpleColor', value: DEFAULT_SETTINGS.purpleColor, updatedAt: now },
    { key: 'blueColor', value: DEFAULT_SETTINGS.blueColor, updatedAt: now },
    { key: 'pinkColor', value: DEFAULT_SETTINGS.pinkColor, updatedAt: now },
    { key: 'cyanColor', value: DEFAULT_SETTINGS.cyanColor, updatedAt: now },
    { key: 'animationsEnabled', value: String(DEFAULT_SETTINGS.animationsEnabled), updatedAt: now },
    {
      key: 'enabledSections',
      value: JSON.stringify(DEFAULT_SETTINGS.enabledSections),
      updatedAt: now,
    },
    {
      key: 'customSections',
      value: JSON.stringify(DEFAULT_SETTINGS.customSections),
      updatedAt: now,
    },
    { key: 'whatsappNumber', value: DEFAULT_SETTINGS.whatsappNumber, updatedAt: now },
    { key: 'whatsappDisplay', value: DEFAULT_SETTINGS.whatsappDisplay, updatedAt: now },
    { key: 'contactEmail', value: DEFAULT_SETTINGS.contactEmail, updatedAt: now },
    { key: 'socialLinks', value: JSON.stringify(DEFAULT_SETTINGS.socialLinks), updatedAt: now },
    { key: 'coinMinQuantity', value: String(DEFAULT_SETTINGS.coinMinQuantity), updatedAt: now },
    { key: 'pollMinQuantity', value: String(DEFAULT_SETTINGS.pollMinQuantity), updatedAt: now },
    { key: 'pollUnitRate', value: String(DEFAULT_SETTINGS.pollUnitRate), updatedAt: now },
    { key: 'channelMinQuantity', value: String(DEFAULT_SETTINGS.channelMinQuantity), updatedAt: now },
    { key: 'channelUnitRate', value: String(DEFAULT_SETTINGS.channelUnitRate), updatedAt: now },
    { key: 'adSchedulerEnabled', value: String(DEFAULT_SETTINGS.adSchedulerEnabled), updatedAt: now },
    { key: 'adIntervalMinutes', value: String(DEFAULT_SETTINGS.adIntervalMinutes), updatedAt: now },
    { key: 'adIntervalSeconds', value: String(DEFAULT_SETTINGS.adIntervalSeconds), updatedAt: now },
    { key: 'adCloseDelaySeconds', value: String(DEFAULT_SETTINGS.adCloseDelaySeconds), updatedAt: now },
    {
      key: 'adDefaultPopupSeconds',
      value: String(DEFAULT_SETTINGS.adDefaultPopupSeconds),
      updatedAt: now,
    },
    {
      key: 'adDefaultVideoSeconds',
      value: String(DEFAULT_SETTINGS.adDefaultVideoSeconds),
      updatedAt: now,
    },
    {
      key: 'paymentConfig',
      value: JSON.stringify(DEFAULT_SETTINGS.paymentConfig),
      updatedAt: now,
    },
  ];
  await db.insert(siteSettings).values(settingsEntries).onConflictDoNothing();

  // 3. Seed product categories
  const existingCats = await db.select().from(productCategories);
  if (existingCats.length === 0) {
    await db
      .insert(productCategories)
      .values([
        {
          slug: 'uk-accounts',
          name: 'UK TikTok Accounts',
          platform: 'uk-accounts',
          description: 'UK creator account setup consulting, LIVE & monetization roadmaps.',
          sortOrder: 1,
          isActive: true,
        },
        {
          slug: 'tiktok',
          name: 'TikTok Services',
          platform: 'tiktok',
          description: 'TikTok Coins, followers, views, likes & Spark Ads growth.',
          sortOrder: 2,
          isActive: true,
        },
        {
          slug: 'youtube',
          name: 'YouTube Services',
          platform: 'youtube',
          description: 'Channel optimization, subscribers & Google Ads discovery.',
          sortOrder: 3,
          isActive: true,
        },
        {
          slug: 'instagram',
          name: 'Instagram Services',
          platform: 'instagram',
          description: 'Instagram followers, Reels promotion & profile optimization.',
          sortOrder: 4,
          isActive: true,
        },
        {
          slug: 'facebook',
          name: 'Facebook Services',
          platform: 'facebook',
          description: 'Facebook Page promotion, followers & Meta ad reach.',
          sortOrder: 5,
          isActive: true,
        },
        {
          slug: 'whatsapp',
          name: 'WhatsApp Services',
          platform: 'whatsapp',
          description: 'WhatsApp Poll outreach & Channel follower campaigns.',
          sortOrder: 6,
          isActive: true,
        },
      ])
      .onConflictDoNothing();
  }
  const allCats = await db.select().from(productCategories);
  const categoryByPlatform = new Map(allCats.map((c) => [c.platform, c.id]));

  // 4. Seed homepage collections
  const existingCols = await db
    .select({ id: homepageCollections.id })
    .from(homepageCollections)
    .limit(1);
  if (existingCols.length === 0) {
    await db
      .insert(homepageCollections)
      .values([
        {
          slug: 'uk-accounts',
          title: 'UK Accounts',
          subtitle: 'London Setup',
          platform: 'uk-accounts',
          targetRoute: 'uk-accounts',
          iconUrl: '',
          ringColor: '#2563EB',
          sortOrder: 1,
          isActive: true,
        },
        {
          slug: 'tiktok-coins',
          title: 'TikTok Coins',
          subtitle: 'Golden Wallet',
          platform: 'tiktok',
          targetRoute: 'tiktok-coins',
          iconUrl: '',
          ringColor: '#D4AF37',
          sortOrder: 2,
          isActive: true,
        },
        {
          slug: 'whatsapp-poll',
          title: 'WhatsApp Poll Votes',
          subtitle: 'A–H Campaign',
          platform: 'whatsapp',
          targetRoute: 'whatsapp-services',
          iconUrl: '',
          ringColor: '#25D366',
          sortOrder: 3,
          isActive: true,
        },
        {
          slug: 'whatsapp-followers',
          title: 'WhatsApp Channel Followers',
          subtitle: 'Channel Outreach',
          platform: 'whatsapp',
          targetRoute: 'whatsapp-services',
          iconUrl: '',
          ringColor: '#10B981',
          sortOrder: 4,
          isActive: true,
        },
        {
          slug: 'tiktok-followers',
          title: 'TikTok Followers',
          subtitle: 'Creator Growth',
          platform: 'tiktok',
          targetRoute: 'tiktok-services',
          iconUrl: '',
          ringColor: '#06B6D4',
          sortOrder: 5,
          isActive: true,
        },
        {
          slug: 'tiktok-views',
          title: 'TikTok Views',
          subtitle: 'Reach Boost',
          platform: 'tiktok',
          targetRoute: 'tiktok-services',
          iconUrl: '',
          ringColor: '#EC4899',
          sortOrder: 6,
          isActive: true,
        },
        {
          slug: 'tiktok-likes',
          title: 'TikTok Likes',
          subtitle: 'Content Pulse',
          platform: 'tiktok',
          targetRoute: 'tiktok-services',
          iconUrl: '',
          ringColor: '#7C3AED',
          sortOrder: 7,
          isActive: true,
        },
        {
          slug: 'youtube-services',
          title: 'YouTube Services',
          subtitle: 'Subscribers & Views',
          platform: 'youtube',
          targetRoute: 'youtube-services',
          iconUrl: '',
          ringColor: '#EF4444',
          sortOrder: 8,
          isActive: true,
        },
        {
          slug: 'instagram-services',
          title: 'Instagram Services',
          subtitle: 'Reels & Followers',
          platform: 'instagram',
          targetRoute: 'instagram-services',
          iconUrl: '',
          ringColor: '#E1306C',
          sortOrder: 9,
          isActive: true,
        },
        {
          slug: 'facebook-services',
          title: 'Facebook Services',
          subtitle: 'Page & Promotion',
          platform: 'facebook',
          targetRoute: 'facebook-services',
          iconUrl: '',
          ringColor: '#1877F2',
          sortOrder: 10,
          isActive: true,
        },
      ])
      .onConflictDoNothing();
  }

  // 5. Seed TikTok coin packages
  const existingCoins = await db.select({ id: coinPackages.id }).from(coinPackages).limit(1);
  if (existingCoins.length === 0) {
    await db.insert(coinPackages).values([
      { coins: 30, price: 180, label: 'Starter Pack', isPopular: false, isActive: true, sortOrder: 1 },
      { coins: 70, price: 350, label: 'Creator Standard', isPopular: false, isActive: true, sortOrder: 2 },
      { coins: 100, price: 500, label: 'Essential Tier', isPopular: false, isActive: true, sortOrder: 3 },
      { coins: 235, price: 1000, label: 'Best Value Tier', isPopular: true, isActive: true, sortOrder: 4 },
      { coins: 1000, price: 4500, label: 'Studio Reserve', isPopular: false, isActive: true, sortOrder: 5 },
    ]);
  }

  // 6. Seed services/products catalog
  const existingServices = await db.select({ id: services.id }).from(services).limit(1);
  if (existingServices.length === 0) {
    const coreServices = getCoreSeedServices().map((s) => {
      const enrich = getDefaultEnrichmentForService(
        s.slug,
        s.platform,
        s.image_url,
        s.sale_price,
        s.original_price
      );
      return {
        slug: s.slug,
        categoryId: categoryByPlatform.get(s.platform) ?? null,
        platform: s.platform,
        category: s.category,
        name: s.name,
        description: s.description,
        features: s.features,
        disclosure: s.disclosure,
        originalPrice: s.original_price,
        salePrice: s.sale_price,
        imageUrl: s.image_url,
        galleryImages: enrich.gallery,
        packageOptions: enrich.packages,
        deliveryInfo: enrich.delivery,
        faqs: enrich.faqs,
        isFeatured: s.is_featured,
        isActive: true,
        sortOrder: s.sort_order,
        createdAt: now,
      };
    });
    await db.insert(services).values(coreServices).onConflictDoNothing();
  }

  // 7. Seed popups
  const existingPopups = await db.select({ id: popups.id }).from(popups).limit(1);
  if (existingPopups.length === 0) {
    await db.insert(popups).values([
      {
        title: 'Welcome to MR7 Marketplace',
        subtitle: 'International Digital Growth Suite',
        message:
          'Explore dedicated collections for UK TikTok Accounts, TikTok Coins, WhatsApp Campaigns, YouTube, Instagram, and Facebook.',
        ctaLabel: 'Explore Coins',
        ctaTarget: 'tiktok-coins',
        popupType: 'welcome',
        delaySeconds: 11,
        isActive: true,
      },
      {
        title: 'UK TikTok Accounts · 50% Launch Rate',
        subtitle: 'London Creator Division',
        message:
          'Start your digital journey with UK Account (Rs. 1,500) or UK Premium Account (Rs. 2,000) including monetization & LIVE eligibility guidance.',
        ctaLabel: 'View UK Accounts',
        ctaTarget: 'uk-accounts',
        popupType: 'earning',
        delaySeconds: 22,
        isActive: true,
      },
      {
        title: 'Custom TikTok Coins Wallet Calculator',
        subtitle: 'Instant Tier Rates from 30 Coins',
        message:
          'Calculate any custom coin quantity starting from 30 coins with live tier pricing and password-free fulfillment.',
        ctaLabel: 'Open Calculator',
        ctaTarget: 'tiktok-coins',
        popupType: 'discount',
        delaySeconds: 35,
        isActive: true,
      },
    ]);
  }

  // 8. Seed sample success stories
  const existingStories = await db
    .select({ id: successStories.id })
    .from(successStories)
    .limit(1);
  if (existingStories.length === 0) {
    const sampleRows = getSampleSuccessStoryEntries().map((r) => ({
      clientName: r.clientName,
      roleOrHandle: r.roleOrHandle,
      platform: r.platform,
      serviceUsed: r.serviceUsed,
      headline: r.headline,
      quote: r.quote,
      metricLabel: r.metricLabel,
      imageUrl: '',
      videoUrl: '',
      storyType: r.storyType,
      isDemo: true,
      isPublished: true,
      createdAt: r.createdAt,
    }));
    await db.insert(successStories).values(sampleRows);
  }
}

// ---------------- REPOSITORY QUERIES ----------------

export async function getOrCreateFirebaseUser(uid: string, email: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        authProvider: 'google',
        displayName: cleanEmail.split('@')[0] || 'MR7 Admin',
        role: 'admin',
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: cleanEmail, updatedAt: new Date().toISOString() },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to sync Firebase user:', error);
    throw new Error('Failed to verify user account.', { cause: error });
  }
}

export function mapUserToCustomerProfile(u: typeof users.$inferSelect): CustomerProfile {
  const fallbackName = u.email.includes('@') ? u.email.split('@')[0] : 'MR7 Member';
  return {
    id: u.id,
    uid: u.uid,
    email: u.email,
    auth_provider: u.authProvider === 'google' ? 'google' : 'email',
    display_name: u.displayName || fallbackName,
    customer_handle: u.customerHandle || `mr7_${u.id}`,
    whatsapp_phone: u.whatsappPhone || '',
    social_handle: u.socialHandle || '',
    avatar_url: u.avatarUrl || '',
    bio: u.bio || '',
    role: u.role || 'customer',
    created_at:
      u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
  };
}

export async function findCustomerUserByEmail(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, cleanEmail))
    .limit(1);
  return rows[0] || null;
}

export async function findCustomerUserById(userId: number): Promise<CustomerProfile | null> {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ? mapUserToCustomerProfile(rows[0]) : null;
}

export async function upsertGoogleCustomerUser(input: {
  uid: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<CustomerProfile> {
  try {
    await ensureDatabaseSeeded();
    const cleanEmail = input.email.trim().toLowerCase();
    const nowIso = new Date().toISOString();
    const fallbackName =
      (input.displayName || '').trim() || cleanEmail.split('@')[0] || 'MR7 Customer';

    const byUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);
    const byEmail = byUid.length
      ? byUid
      : await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);

    if (byEmail.length > 0) {
      const existing = byEmail[0];
      const [updated] = await db
        .update(users)
        .set({
          uid: input.uid,
          email: cleanEmail,
          authProvider: 'google',
          displayName: existing.displayName || fallbackName,
          avatarUrl: existing.avatarUrl || (input.avatarUrl || ''),
          customerHandle: existing.customerHandle || `mr7_${existing.id}`,
          updatedAt: nowIso,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return mapUserToCustomerProfile(updated);
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: cleanEmail,
        authProvider: 'google',
        displayName: fallbackName,
        customerHandle: '',
        whatsappPhone: '',
        socialHandle: '',
        avatarUrl: input.avatarUrl || '',
        bio: '',
        role: 'customer',
        updatedAt: nowIso,
      })
      .returning();

    const defaultHandle = `mr7_${created.id}`;
    const [finalRow] = await db
      .update(users)
      .set({ customerHandle: defaultHandle })
      .where(eq(users.id, created.id))
      .returning();

    return mapUserToCustomerProfile(finalRow || created);
  } catch (error) {
    console.error('Google customer sync failed:', error);
    throw new Error('Unable to sign in with Google right now.', { cause: error });
  }
}

export async function registerEmailCustomerUser(input: {
  email: string;
  passwordHash: string;
  displayName: string;
  whatsappPhone?: string;
}): Promise<CustomerProfile> {
  await ensureDatabaseSeeded();
  const cleanEmail = input.email.trim().toLowerCase();
  const existing = await findCustomerUserByEmail(cleanEmail);
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const nowIso = new Date().toISOString();
  const uid = `cust_${crypto.randomBytes(10).toString('hex')}`;
  const [created] = await db
    .insert(users)
    .values({
      uid,
      email: cleanEmail,
      passwordHash: input.passwordHash,
      authProvider: 'email',
      displayName: input.displayName.trim(),
      customerHandle: '',
      whatsappPhone: (input.whatsappPhone || '').trim(),
      socialHandle: '',
      avatarUrl: '',
      bio: '',
      role: 'customer',
      updatedAt: nowIso,
    })
    .returning();

  const defaultHandle = `mr7_${created.id}`;
  const [finalRow] = await db
    .update(users)
    .set({ customerHandle: defaultHandle })
    .where(eq(users.id, created.id))
    .returning();

  return mapUserToCustomerProfile(finalRow || created);
}

export async function updateCustomerUserProfile(
  userId: number,
  patch: {
    displayName: string;
    customerHandle: string;
    whatsappPhone: string;
    socialHandle: string;
    avatarUrl: string;
    bio: string;
  }
): Promise<CustomerProfile> {
  const nowIso = new Date().toISOString();
  const [updated] = await db
    .update(users)
    .set({
      displayName: patch.displayName,
      customerHandle: patch.customerHandle,
      whatsappPhone: patch.whatsappPhone,
      socialHandle: patch.socialHandle,
      avatarUrl: patch.avatarUrl,
      bio: patch.bio,
      updatedAt: nowIso,
    })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) {
    throw new Error('Customer account not found.');
  }

  // Keep linked customers record synced if phone/userId matches
  await db
    .update(customers)
    .set({
      fullName: patch.displayName,
      email: updated.email,
      updatedAt: nowIso,
    })
    .where(eq(customers.userId, userId));

  return mapUserToCustomerProfile(updated);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(siteSettings);
    const map = new Map(rows.map((r) => [r.key, r.value]));

    return {
      brandName: map.get('brandName') || DEFAULT_SETTINGS.brandName,
      tagline: map.get('tagline') || DEFAULT_SETTINGS.tagline,
      heroHeading: map.get('heroHeading') || DEFAULT_SETTINGS.heroHeading,
      heroSubheading: map.get('heroSubheading') || DEFAULT_SETTINGS.heroSubheading,
      heroBannerImage: map.get('heroBannerImage') || DEFAULT_SETTINGS.heroBannerImage,
      logoUrl: map.get('logoUrl') ?? DEFAULT_SETTINGS.logoUrl,
      ukBannerImage: map.get('ukBannerImage') || DEFAULT_SETTINGS.ukBannerImage,
      ukShowcaseImage: map.get('ukShowcaseImage') || DEFAULT_SETTINGS.ukShowcaseImage,
      coinWalletImage: map.get('coinWalletImage') || DEFAULT_SETTINGS.coinWalletImage,
      whatsappShowcaseImage:
        map.get('whatsappShowcaseImage') || DEFAULT_SETTINGS.whatsappShowcaseImage,
      ukEarningScreenshots: parseJsonSafe<VisualProofItem[]>(
        map.get('ukEarningScreenshots'),
        DEFAULT_SETTINGS.ukEarningScreenshots
      ),
      coinScreenshots: parseJsonSafe<VisualProofItem[]>(
        map.get('coinScreenshots'),
        DEFAULT_SETTINGS.coinScreenshots
      ),
      primaryColor: map.get('primaryColor') || DEFAULT_SETTINGS.primaryColor,
      accentColor: map.get('accentColor') || DEFAULT_SETTINGS.accentColor,
      purpleColor: map.get('purpleColor') || DEFAULT_SETTINGS.purpleColor,
      blueColor: map.get('blueColor') || DEFAULT_SETTINGS.blueColor,
      pinkColor: map.get('pinkColor') || DEFAULT_SETTINGS.pinkColor,
      cyanColor: map.get('cyanColor') || DEFAULT_SETTINGS.cyanColor,
      animationsEnabled:
        map.get('animationsEnabled') !== undefined
          ? map.get('animationsEnabled') !== 'false'
          : DEFAULT_SETTINGS.animationsEnabled,
      enabledSections: {
        ...DEFAULT_ENABLED_SECTIONS,
        ...parseJsonSafe<Partial<EnabledSectionsMap>>(map.get('enabledSections'), {}),
      },
      customSections: parseJsonSafe<CustomWebsiteSection[]>(
        map.get('customSections'),
        DEFAULT_SETTINGS.customSections
      ),
      whatsappNumber: map.get('whatsappNumber') || DEFAULT_SETTINGS.whatsappNumber,
      whatsappDisplay: map.get('whatsappDisplay') || DEFAULT_SETTINGS.whatsappDisplay,
      contactEmail: map.get('contactEmail') || DEFAULT_SETTINGS.contactEmail,
      socialLinks: {
        ...DEFAULT_SETTINGS.socialLinks,
        ...parseJsonSafe(map.get('socialLinks'), {}),
      },
      coinMinQuantity: Number(map.get('coinMinQuantity') || DEFAULT_SETTINGS.coinMinQuantity),
      pollMinQuantity: Number(map.get('pollMinQuantity') || DEFAULT_SETTINGS.pollMinQuantity),
      pollUnitRate: Number(map.get('pollUnitRate') || DEFAULT_SETTINGS.pollUnitRate),
      channelMinQuantity: Number(
        map.get('channelMinQuantity') || DEFAULT_SETTINGS.channelMinQuantity
      ),
      channelUnitRate: Number(map.get('channelUnitRate') || DEFAULT_SETTINGS.channelUnitRate),
      adSchedulerEnabled:
        map.get('adSchedulerEnabled') !== undefined
          ? map.get('adSchedulerEnabled') !== 'false'
          : DEFAULT_SETTINGS.adSchedulerEnabled,
      adIntervalMinutes: ([2, 3, 4, 5].includes(Number(map.get('adIntervalMinutes')))
        ? Number(map.get('adIntervalMinutes'))
        : DEFAULT_SETTINGS.adIntervalMinutes) as 2 | 3 | 4 | 5,
      adIntervalSeconds:
        map.get('adIntervalSeconds') !== undefined
          ? Math.max(
              5,
              Math.min(
                3600,
                Number(map.get('adIntervalSeconds')) || DEFAULT_SETTINGS.adIntervalSeconds
              )
            )
          : DEFAULT_SETTINGS.adIntervalSeconds,
      adCloseDelaySeconds:
        map.get('adCloseDelaySeconds') !== undefined
          ? Math.max(0, Math.min(60, Number(map.get('adCloseDelaySeconds'))))
          : DEFAULT_SETTINGS.adCloseDelaySeconds,
      adDefaultPopupSeconds: Number(
        map.get('adDefaultPopupSeconds') || DEFAULT_SETTINGS.adDefaultPopupSeconds
      ),
      adDefaultVideoSeconds: Number(
        map.get('adDefaultVideoSeconds') || DEFAULT_SETTINGS.adDefaultVideoSeconds
      ),
      paymentConfig: (() => {
        const parsed = parseJsonSafe<Partial<SiteSettings['paymentConfig']>>(
          map.get('paymentConfig'),
          {}
        );
        const rawCustom = Array.isArray(parsed.customMethods) ? parsed.customMethods : [];
        const customMethods: CustomPaymentMethodConfig[] = rawCustom
          .filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && m.id.trim())
          .map((m) => ({
            id: String(m.id).trim(),
            enabled: m.enabled !== false,
            label: String(m.label || 'Custom Method').trim() || 'Custom Method',
            accountNumber: String(m.accountNumber || '').trim(),
            accountTitle: String(m.accountTitle || '').trim(),
            instructions: String(m.instructions || '').trim(),
            logoUrl: String(m.logoUrl || 'preset:bank').trim() || 'preset:bank',
            accentColor: String(m.accentColor || '#06B6D4').trim() || '#06B6D4',
            requiresProof: m.requiresProof !== false,
          }));

        return {
          cashOnWhatsapp: {
            ...DEFAULT_SETTINGS.paymentConfig.cashOnWhatsapp,
            ...(parsed.cashOnWhatsapp || {}),
            logoUrl:
              parsed.cashOnWhatsapp?.logoUrl ||
              DEFAULT_SETTINGS.paymentConfig.cashOnWhatsapp.logoUrl,
          },
          easypaisa: {
            ...DEFAULT_SETTINGS.paymentConfig.easypaisa,
            ...(parsed.easypaisa || {}),
            logoUrl:
              parsed.easypaisa?.logoUrl || DEFAULT_SETTINGS.paymentConfig.easypaisa.logoUrl,
          },
          jazzcash: {
            ...DEFAULT_SETTINGS.paymentConfig.jazzcash,
            ...(parsed.jazzcash || {}),
            logoUrl:
              parsed.jazzcash?.logoUrl || DEFAULT_SETTINGS.paymentConfig.jazzcash.logoUrl,
          },
          customMethods,
        };
      })(),
    };
  } catch (error) {
    console.error('Database error loading site settings:', error);
    throw new Error('Unable to load marketplace settings.', { cause: error });
  }
}

export async function updateSiteSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  try {
    await ensureDatabaseSeeded();
    const jsonKeys = new Set([
      'socialLinks',
      'ukEarningScreenshots',
      'coinScreenshots',
      'enabledSections',
      'customSections',
      'paymentConfig',
    ]);
    const now = new Date().toISOString();
    for (const [key, val] of Object.entries(patch)) {
      if (val === undefined) continue;
      const serialized = jsonKeys.has(key) ? JSON.stringify(val) : String(val);
      await db
        .insert(siteSettings)
        .values({ key, value: serialized, updatedAt: now })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: serialized, updatedAt: now },
        });
    }
    return getSiteSettings();
  } catch (error) {
    console.error('Database error updating settings:', error);
    throw new Error('Unable to save settings.', { cause: error });
  }
}

export async function getHomepageCollections(
  includeInactive = false
): Promise<HomepageCollectionItem[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeInactive
      ? await db
          .select()
          .from(homepageCollections)
          .orderBy(asc(homepageCollections.sortOrder), asc(homepageCollections.id))
      : await db
          .select()
          .from(homepageCollections)
          .where(eq(homepageCollections.isActive, true))
          .orderBy(asc(homepageCollections.sortOrder), asc(homepageCollections.id));

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      subtitle: r.subtitle,
      platform: r.platform as PlatformSlug,
      target_route: r.targetRoute as HomepageCollectionItem['target_route'],
      icon_url: r.iconUrl,
      ring_color: r.ringColor,
      sort_order: r.sortOrder,
      is_active: r.isActive,
    }));
  } catch (error) {
    console.error('Database error loading collections:', error);
    throw new Error('Unable to load collections.', { cause: error });
  }
}

export async function getCoinPackages(includeInactive = false): Promise<CoinPackage[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeInactive
      ? await db
          .select()
          .from(coinPackages)
          .orderBy(asc(coinPackages.sortOrder), asc(coinPackages.coins))
      : await db
          .select()
          .from(coinPackages)
          .where(eq(coinPackages.isActive, true))
          .orderBy(asc(coinPackages.sortOrder), asc(coinPackages.coins));

    return rows.map((r) => ({
      id: r.id,
      coins: r.coins,
      price: r.price,
      label: r.label,
      is_popular: r.isPopular,
      is_active: r.isActive,
      sort_order: r.sortOrder,
    }));
  } catch (error) {
    console.error('Database error loading coin packages:', error);
    throw new Error('Unable to load coin packages.', { cause: error });
  }
}

export async function getServices(includeInactive = false): Promise<ServiceItem[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeInactive
      ? await db
          .select()
          .from(services)
          .orderBy(asc(services.sortOrder), asc(services.id))
      : await db
          .select()
          .from(services)
          .where(eq(services.isActive, true))
          .orderBy(asc(services.sortOrder), asc(services.id));

    const reviewAggs = await db
      .select({
        serviceId: productReviews.serviceId,
        avgRating: sql<number>`AVG(${productReviews.rating})`,
        cnt: sql<number>`COUNT(*)::int`,
      })
      .from(productReviews)
      .where(eq(productReviews.isApproved, true))
      .groupBy(productReviews.serviceId);

    const ratingMap = new Map(
      reviewAggs.map((r) => [
        r.serviceId,
        { avg: Math.round(Number(r.avgRating || 0) * 10) / 10, count: Number(r.cnt || 0) },
      ])
    );

    return rows.map((r) => {
      const stats = ratingMap.get(r.id);
      const galleryImages =
        Array.isArray(r.galleryImages) && r.galleryImages.length > 0
          ? r.galleryImages
          : [r.imageUrl].filter(Boolean);
      return {
        id: r.id,
        slug: r.slug,
        platform: r.platform as PlatformSlug,
        category: r.category,
        name: r.name,
        description: r.description,
        features: Array.isArray(r.features) ? r.features : [],
        disclosure: r.disclosure,
        original_price: r.originalPrice,
        sale_price: r.salePrice,
        image_url: r.imageUrl,
        gallery_images: galleryImages,
        package_options: Array.isArray(r.packageOptions) ? r.packageOptions : [],
        delivery_info: r.deliveryInfo || '',
        faqs: Array.isArray(r.faqs) ? r.faqs : [],
        rating_average: stats ? stats.avg : 0,
        rating_count: stats ? stats.count : 0,
        is_featured: r.isFeatured,
        is_active: r.isActive,
        sort_order: r.sortOrder,
      };
    });
  } catch (error) {
    console.error('Database error loading services:', error);
    throw new Error('Unable to load services catalog.', { cause: error });
  }
}

export async function getSuccessStories(includeUnpublished = false): Promise<SuccessStory[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeUnpublished
      ? await db.select().from(successStories).orderBy(desc(successStories.id))
      : await db
          .select()
          .from(successStories)
          .where(eq(successStories.isPublished, true))
          .orderBy(asc(successStories.id));

    return rows.map((r) => ({
      id: r.id,
      client_name: r.clientName,
      role_or_handle: r.roleOrHandle,
      platform: r.platform as SuccessStory['platform'],
      service_used: r.serviceUsed,
      headline: r.headline,
      quote: r.quote,
      metric_label: r.metricLabel,
      image_url: r.imageUrl,
      video_url: r.videoUrl,
      story_type: r.storyType as StoryCategoryType,
      is_demo: r.isDemo,
      is_published: r.isPublished,
      created_at: r.createdAt,
    }));
  } catch (error) {
    console.error('Database error loading stories:', error);
    throw new Error('Unable to load success stories.', { cause: error });
  }
}

export async function getPopups(includeInactive = false): Promise<PromoPopup[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeInactive
      ? await db.select().from(popups).orderBy(asc(popups.id))
      : await db.select().from(popups).where(eq(popups.isActive, true)).orderBy(asc(popups.id));

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      message: r.message,
      cta_label: r.ctaLabel,
      cta_target: r.ctaTarget,
      popup_type: r.popupType as PromoPopup['popup_type'],
      delay_seconds: r.delaySeconds,
      is_active: r.isActive,
    }));
  } catch (error) {
    console.error('Database error loading popups:', error);
    throw new Error('Unable to load popups.', { cause: error });
  }
}

export function mapAdvertisementRecord(r: typeof advertisements.$inferSelect): AdvertisementItem {
  const adType: AdType =
    r.adType === 'video' || r.adType === 'link' ? r.adType : 'image';
  const placements: AdPlacement[] =
    Array.isArray(r.placements) && r.placements.length > 0
      ? r.placements
      : ['timed_popup'];
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    ad_type: adType,
    media_url: r.mediaUrl,
    destination_url: r.destinationUrl,
    cta_label: r.ctaLabel || 'Visit Website',
    placements,
    popup_duration_seconds: r.popupDurationSeconds,
    sound_enabled: r.soundEnabled,
    start_date: r.startDate,
    end_date: r.endDate,
    frequency_limit: r.frequencyLimit,
    is_active: r.isActive,
    impressions: r.impressions,
    clicks: r.clicks,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  };
}

export async function getAdvertisements(
  includeInactive = false,
  onlyCurrentWindow = false
): Promise<AdvertisementItem[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = includeInactive
      ? await db.select().from(advertisements).orderBy(desc(advertisements.id))
      : await db
          .select()
          .from(advertisements)
          .where(eq(advertisements.isActive, true))
          .orderBy(desc(advertisements.id));

    const mapped = rows.map(mapAdvertisementRecord);
    if (!onlyCurrentWindow) return mapped;

    const today = new Date().toISOString().slice(0, 10);
    return mapped.filter((ad) => {
      if (ad.start_date && ad.start_date > today) return false;
      if (ad.end_date && ad.end_date < today) return false;
      return true;
    });
  } catch (error) {
    console.error('Database error loading advertisements:', error);
    throw new Error('Unable to load advertisements.', { cause: error });
  }
}

export async function getProductReviews(
  includeUnapproved = false,
  serviceId?: number
): Promise<ProductReview[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(productReviews)
      .orderBy(desc(productReviews.id));

    return rows
      .filter((r) => (includeUnapproved ? true : r.isApproved))
      .filter((r) => (serviceId !== undefined && Number.isFinite(serviceId) ? r.serviceId === serviceId : true))
      .map((r) => ({
        id: r.id,
        service_id: r.serviceId,
        customer_name: r.customerName,
        rating: r.rating,
        comment: r.comment,
        is_verified_purchase: r.isVerifiedPurchase,
        is_approved: r.isApproved,
        created_at: r.createdAt,
      }));
  } catch (error) {
    console.error('Database error loading reviews:', error);
    throw new Error('Unable to load reviews.', { cause: error });
  }
}

export function mapOrderRecord(r: typeof orders.$inferSelect): OrderRecord {
  return {
    id: r.id,
    order_code: r.orderCode,
    user_id: r.userId ?? null,
    customer_email: r.customerEmail || '',
    customer_name: r.customerName,
    customer_phone: r.customerPhone,
    service_name: r.serviceName,
    package_name: r.packageName,
    platform: r.platform,
    quantity: r.quantity,
    total_amount: r.totalAmount,
    instructions: r.instructions,
    metadata: r.metadata || {},
    status: r.status as OrderStatus,
    tracking_note:
      r.trackingNote || 'Order received and queued for concierge review.',
    tracking_stage: Number(r.trackingStage ?? 1),
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  };
}

export async function getOrdersList(): Promise<OrderRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(orders).orderBy(desc(orders.id));
    return rows.map(mapOrderRecord);
  } catch (error) {
    console.error('Database error loading orders:', error);
    throw new Error('Unable to load orders.', { cause: error });
  }
}

export async function getOrdersForCustomer(
  userId: number,
  email: string
): Promise<OrderRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const cleanEmail = email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(orders)
      .where(
        cleanEmail
          ? or(
              eq(orders.userId, userId),
              and(isNull(orders.userId), eq(orders.customerEmail, cleanEmail))
            )
          : eq(orders.userId, userId)
      )
      .orderBy(desc(orders.id));
    return rows.map(mapOrderRecord);
  } catch (error) {
    console.error('Database error loading customer orders:', error);
    throw new Error('Unable to load customer orders.', { cause: error });
  }
}

export async function createOrderWithRelations(input: {
  orderCode: string;
  userId?: number | null;
  customerEmail?: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  packageName: string;
  platform: string;
  quantity: number;
  totalAmount: number;
  instructions: string;
  metadata: Record<string, string | number | boolean>;
  paymentMethod?: string;
  paymentStatus?: 'pending' | 'verified';
  paymentReference?: string;
  trackingNote?: string;
  lineItems: Array<{
    serviceId?: number;
    serviceName: string;
    packageName: string;
    platform: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}): Promise<OrderRecord> {
  try {
    await ensureDatabaseSeeded();
    const nowIso = new Date().toISOString();
    const todayKey = nowIso.slice(0, 10);
    const cleanEmail = (input.customerEmail || '').trim().toLowerCase();
    const payMethod = input.paymentMethod || 'cash_on_whatsapp';
    const payStatus = input.paymentStatus || 'pending';
    const payRef = input.paymentReference || input.orderCode;
    const initialTrackingNote =
      input.trackingNote ||
      (payStatus === 'verified'
        ? `Payment verified (${payMethod.toUpperCase()}). Order queued for fast MR7 delivery.`
        : 'Order received and queued for MR7 concierge review.');

    const createdOrder = await db.transaction(async (tx) => {
      // 1. Upsert customer profile by WhatsApp phone
      const normalizedPhone = input.customerPhone.replace(/\s+/g, '');
      const [customer] = await tx
        .insert(customers)
        .values({
          userId: input.userId ?? null,
          fullName: input.customerName,
          whatsappPhone: normalizedPhone,
          email: cleanEmail,
          totalOrders: 1,
          totalSpent: input.totalAmount,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        .onConflictDoUpdate({
          target: customers.whatsappPhone,
          set: {
            userId: input.userId ? input.userId : customers.userId,
            email: cleanEmail ? cleanEmail : customers.email,
            fullName: input.customerName,
            totalOrders: sql`${customers.totalOrders} + 1`,
            totalSpent: sql`${customers.totalSpent} + ${input.totalAmount}`,
            updatedAt: nowIso,
          },
        })
        .returning();

      // 2. Insert parent order
      const [orderRow] = await tx
        .insert(orders)
        .values({
          orderCode: input.orderCode,
          userId: input.userId ?? null,
          customerId: customer.id,
          customerEmail: cleanEmail,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          serviceName: input.serviceName,
          packageName: input.packageName,
          platform: input.platform,
          quantity: input.quantity,
          totalAmount: input.totalAmount,
          instructions: input.instructions,
          metadata: input.metadata,
          status: 'pending',
          trackingNote: initialTrackingNote,
          trackingStage: 1,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
        .returning();

      // 3. Insert order line items
      if (input.lineItems.length > 0) {
        await tx.insert(orderItems).values(
          input.lineItems.map((li) => ({
            orderId: orderRow.id,
            serviceId: li.serviceId ?? null,
            serviceName: li.serviceName,
            packageName: li.packageName,
            platform: li.platform,
            quantity: li.quantity,
            unitPrice: li.unitPrice,
            lineTotal: li.lineTotal,
            createdAt: nowIso,
          }))
        );
      }

      // 4. Create initial payment status record
      await tx.insert(payments).values({
        orderId: orderRow.id,
        method: payMethod,
        amount: input.totalAmount,
        currency: 'PKR',
        status: payStatus,
        reference: payRef,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      // 5. Create live admin notification
      await tx.insert(notifications).values({
        type: 'order',
        title:
          payStatus === 'verified'
            ? `Paid Order ${input.orderCode} (${payMethod.toUpperCase()})`
            : `New Order ${input.orderCode} (Cash on WhatsApp)`,
        message: `${input.customerName} (${input.customerPhone}) placed ${input.serviceName} · Rs. ${input.totalAmount.toLocaleString()} · Payment: ${payStatus === 'verified' ? `Verified (${payRef})` : 'Pending on WhatsApp'}`,
        relatedOrderCode: input.orderCode,
        isRead: false,
        createdAt: nowIso,
      });

      // 6. Update daily analytics snapshot
      await tx
        .insert(analyticsSnapshots)
        .values({
          metricDate: todayKey,
          visitorsCount: 0,
          ordersCount: 1,
          revenueTotal: input.totalAmount,
          adImpressions: 0,
          adClicks: 0,
          updatedAt: nowIso,
        })
        .onConflictDoUpdate({
          target: analyticsSnapshots.metricDate,
          set: {
            ordersCount: sql`${analyticsSnapshots.ordersCount} + 1`,
            revenueTotal: sql`${analyticsSnapshots.revenueTotal} + ${input.totalAmount}`,
            updatedAt: nowIso,
          },
        });

      return orderRow;
    });

    return mapOrderRecord(createdOrder);
  } catch (error) {
    console.error('Database error creating order:', error);
    throw new Error('Unable to record order in database. Please retry.', { cause: error });
  }
}

export async function recordVisitorHit(visitorKey: string, pageRoute: string, userAgent: string) {
  try {
    await ensureDatabaseSeeded();
    const nowIso = new Date().toISOString();
    const visitedDate = nowIso.slice(0, 10);

    await db.insert(websiteVisitors).values({
      visitorKey: visitorKey.slice(0, 80),
      pageRoute: pageRoute.slice(0, 60),
      userAgent: userAgent.slice(0, 200),
      visitedDate,
      createdAt: nowIso,
    });

    await db
      .insert(analyticsSnapshots)
      .values({
        metricDate: visitedDate,
        visitorsCount: 1,
        ordersCount: 0,
        revenueTotal: 0,
        adImpressions: 0,
        adClicks: 0,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: analyticsSnapshots.metricDate,
        set: {
          visitorsCount: sql`${analyticsSnapshots.visitorsCount} + 1`,
          updatedAt: nowIso,
        },
      });
  } catch (error) {
    console.error('Visitor track error:', error);
  }
}

export async function recordAdEvent(adId: number, eventType: 'impression' | 'click', pageRoute = 'home') {
  try {
    await ensureDatabaseSeeded();
    const nowIso = new Date().toISOString();
    const todayKey = nowIso.slice(0, 10);

    await db.transaction(async (tx) => {
      if (eventType === 'impression') {
        await tx
          .update(advertisements)
          .set({ impressions: sql`${advertisements.impressions} + 1` })
          .where(eq(advertisements.id, adId));
      } else {
        await tx
          .update(advertisements)
          .set({ clicks: sql`${advertisements.clicks} + 1` })
          .where(eq(advertisements.id, adId));
      }

      await tx.insert(advertisementEvents).values({
        advertisementId: adId,
        eventType,
        pageRoute: pageRoute.slice(0, 60),
        createdAt: nowIso,
      });

      await tx
        .insert(analyticsSnapshots)
        .values({
          metricDate: todayKey,
          visitorsCount: 0,
          ordersCount: 0,
          revenueTotal: 0,
          adImpressions: eventType === 'impression' ? 1 : 0,
          adClicks: eventType === 'click' ? 1 : 0,
          updatedAt: nowIso,
        })
        .onConflictDoUpdate({
          target: analyticsSnapshots.metricDate,
          set: {
            adImpressions:
              eventType === 'impression'
                ? sql`${analyticsSnapshots.adImpressions} + 1`
                : analyticsSnapshots.adImpressions,
            adClicks:
              eventType === 'click'
                ? sql`${analyticsSnapshots.adClicks} + 1`
                : analyticsSnapshots.adClicks,
            updatedAt: nowIso,
          },
        });
    });
  } catch (error) {
    console.error('Ad event tracking error:', error);
  }
}

export async function getCustomersSummary(): Promise<CustomerRecord[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db.select().from(customers).orderBy(desc(customers.id));
    return rows.map((c) => ({
      id: c.id,
      full_name: c.fullName,
      whatsapp_phone: c.whatsappPhone,
      email: c.email,
      total_orders: c.totalOrders,
      total_spent: c.totalSpent,
      created_at: c.createdAt,
      updated_at: c.updatedAt,
    }));
  } catch (error) {
    console.error('Database error loading customers:', error);
    throw new Error('Unable to load customers.', { cause: error });
  }
}

export async function getAdminNotifications(): Promise<AdminNotificationItem[]> {
  try {
    await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(notifications)
      .orderBy(desc(notifications.id))
      .limit(20);
    return rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      related_order_code: n.relatedOrderCode,
      is_read: n.isRead,
      created_at: n.createdAt,
    }));
  } catch (error) {
    console.error('Database error loading notifications:', error);
    throw new Error('Unable to load notifications.', { cause: error });
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.isRead, false));
  } catch (error) {
    console.error('Failed to mark notifications read:', error);
    throw new Error('Unable to update notifications.', { cause: error });
  }
}

export async function getCategoryIdForPlatform(platform: string): Promise<number | null> {
  const rows = await db
    .select({ id: productCategories.id })
    .from(productCategories)
    .where(eq(productCategories.platform, platform))
    .limit(1);
  return rows[0]?.id ?? null;
}

export async function getVisitorCounts(): Promise<{
  totalUniqueVisitors: number;
  todayUniqueVisitors: number;
}> {
  try {
    await ensureDatabaseSeeded();
    const today = new Date().toISOString().slice(0, 10);
    const totalRes = await db
      .select({ cnt: sql<number>`COUNT(DISTINCT ${websiteVisitors.visitorKey})::int` })
      .from(websiteVisitors);
    const todayRes = await db
      .select({ cnt: sql<number>`COUNT(DISTINCT ${websiteVisitors.visitorKey})::int` })
      .from(websiteVisitors)
      .where(eq(websiteVisitors.visitedDate, today));
    return {
      totalUniqueVisitors: Number(totalRes[0]?.cnt || 0),
      todayUniqueVisitors: Number(todayRes[0]?.cnt || 0),
    };
  } catch (error) {
    console.error('Visitor count query failed:', error);
    return { totalUniqueVisitors: 0, todayUniqueVisitors: 0 };
  }
}
