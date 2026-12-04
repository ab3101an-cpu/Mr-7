export type PlatformSlug =
  | 'tiktok'
  | 'instagram'
  | 'youtube'
  | 'facebook'
  | 'whatsapp'
  | 'uk-accounts';

export type PageRoute =
  | 'home'
  | 'tiktok-coins'
  | 'uk-accounts'
  | 'tiktok-services'
  | 'instagram-services'
  | 'youtube-services'
  | 'facebook-services'
  | 'whatsapp-services'
  | 'product-details'
  | 'checkout'
  | 'success-stories'
  | 'contact-us'
  | 'customer-profile'
  | 'admin';

export type OrderStatus = 'pending' | 'approved' | 'completed' | 'cancelled';

export type StoryCategoryType =
  | 'tiktok_earning'
  | 'withdrawal_proof'
  | 'growth_analytics'
  | 'whatsapp_review'
  | 'review'
  | 'whatsapp_card'
  | 'video_testimonial';

export type AdType = 'image' | 'video' | 'link';

export type AdPlacement =
  | 'homepage_banner'
  | 'between_collections'
  | 'uk_collection'
  | 'coins_collection'
  | 'whatsapp_services'
  | 'product_details'
  | 'footer_promo'
  | 'timed_popup';

export interface ProductPackageOption {
  name: string;
  price: number;
  originalPrice?: number;
}

export interface ProductFaqItem {
  question: string;
  answer: string;
}

export interface ProductReview {
  id: number;
  service_id: number;
  customer_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface HomepageCollectionItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  platform: PlatformSlug;
  target_route: PageRoute;
  icon_url: string;
  ring_color: string;
  sort_order: number;
  is_active: boolean;
}

export interface CoinPackage {
  id: number;
  coins: number;
  price: number;
  label: string;
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface ServiceItem {
  id: number;
  slug: string;
  platform: PlatformSlug;
  category: string;
  name: string;
  description: string;
  features: string[];
  disclosure: string;
  original_price: number;
  sale_price: number;
  image_url: string;
  gallery_images: string[];
  package_options: ProductPackageOption[];
  delivery_info: string;
  faqs: ProductFaqItem[];
  rating_average: number;
  rating_count: number;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export interface OrderRecord {
  id: number;
  order_code: string;
  user_id?: number | null;
  customer_email?: string;
  customer_name: string;
  customer_phone: string;
  service_name: string;
  package_name: string;
  platform: string;
  quantity: number;
  total_amount: number;
  instructions: string;
  metadata: Record<string, string | number | boolean>;
  status: OrderStatus;
  tracking_note: string;
  tracking_stage: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerProfile {
  id: number;
  uid: string;
  email: string;
  auth_provider: 'google' | 'email';
  display_name: string;
  customer_handle: string;
  whatsapp_phone: string;
  social_handle: string;
  avatar_url: string;
  bio: string;
  role: string;
  created_at: string;
}

export interface SuccessStory {
  id: number;
  client_name: string;
  role_or_handle: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | 'facebook' | 'whatsapp';
  service_used: string;
  headline: string;
  quote: string;
  metric_label: string;
  image_url: string;
  video_url: string;
  story_type: StoryCategoryType;
  is_demo: boolean;
  is_published: boolean;
  created_at: string;
}

export interface PromoPopup {
  id: number;
  title: string;
  subtitle: string;
  message: string;
  cta_label: string;
  cta_target: string;
  popup_type: 'welcome' | 'earning' | 'offer' | 'announcement' | 'discount' | 'support' | 'review';
  delay_seconds: number;
  is_active: boolean;
}

export interface AdvertisementItem {
  id: number;
  title: string;
  description: string;
  ad_type: AdType;
  media_url: string;
  destination_url: string;
  cta_label: string;
  placements: AdPlacement[];
  popup_duration_seconds: number;
  sound_enabled: boolean;
  start_date: string;
  end_date: string;
  frequency_limit: number;
  is_active: boolean;
  impressions: number;
  clicks: number;
  created_at: string;
  updated_at: string;
}

export interface AdAnalyticsSummary {
  totalImpressions: number;
  totalClicks: number;
  ctrPercent: number;
  activeCount: number;
  expiredCount: number;
  pausedCount: number;
  ads: Array<AdvertisementItem & { ctrPercent: number; statusLabel: 'active' | 'expired' | 'scheduled' | 'paused' }>;
}

export interface SocialLinks {
  tiktok: string;
  instagram: string;
  youtube: string;
  facebook: string;
  whatsapp: string;
}

export interface VisualProofItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  isSample: boolean;
}

export interface CustomWebsiteSection {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
  ctaTarget: string;
  accentTone: 'purple' | 'blue' | 'gold' | 'pink' | 'cyan';
  isActive: boolean;
}

export interface EnabledSectionsMap {
  collectionsGrid: boolean;
  coinsPreview: boolean;
  ukPreview: boolean;
  whatsappMockups: boolean;
  circularStories: boolean;
}

export type PaymentMethodId = string;

export interface PaymentMethodAccountConfig {
  enabled: boolean;
  label: string;
  accountNumber: string;
  accountTitle: string;
  instructions: string;
  logoUrl?: string;
}

export interface CustomPaymentMethodConfig {
  id: string;
  enabled: boolean;
  label: string;
  accountNumber: string;
  accountTitle: string;
  instructions: string;
  logoUrl: string;
  accentColor: string;
  requiresProof: boolean;
}

export interface PaymentMethodsConfig {
  cashOnWhatsapp: {
    enabled: boolean;
    label: string;
    instructions: string;
    logoUrl?: string;
  };
  easypaisa: PaymentMethodAccountConfig;
  jazzcash: PaymentMethodAccountConfig;
  customMethods?: CustomPaymentMethodConfig[];
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  heroHeading: string;
  heroSubheading: string;
  heroBannerImage: string;
  logoUrl: string;
  ukBannerImage: string;
  ukShowcaseImage: string;
  coinWalletImage: string;
  whatsappShowcaseImage: string;
  ukEarningScreenshots: VisualProofItem[];
  coinScreenshots: VisualProofItem[];
  primaryColor: string;
  accentColor: string;
  purpleColor: string;
  blueColor: string;
  pinkColor: string;
  cyanColor: string;
  animationsEnabled: boolean;
  enabledSections: EnabledSectionsMap;
  customSections: CustomWebsiteSection[];
  whatsappNumber: string;
  whatsappDisplay: string;
  contactEmail: string;
  socialLinks: SocialLinks;
  coinMinQuantity: number;
  pollMinQuantity: number;
  pollUnitRate: number;
  channelMinQuantity: number;
  channelUnitRate: number;
  adSchedulerEnabled: boolean;
  adIntervalMinutes: 2 | 3 | 4 | 5;
  adIntervalSeconds: number;
  adCloseDelaySeconds: number;
  adDefaultPopupSeconds: number;
  adDefaultVideoSeconds: number;
  paymentConfig: PaymentMethodsConfig;
}

export interface StorefrontBootstrap {
  settings: SiteSettings;
  collections: HomepageCollectionItem[];
  coinPackages: CoinPackage[];
  services: ServiceItem[];
  stories: SuccessStory[];
  popups: PromoPopup[];
  advertisements: AdvertisementItem[];
  reviews: ProductReview[];
}

export interface CartItem {
  id: string;
  serviceId?: number;
  serviceName: string;
  packageName: string;
  platform: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  orderKind: 'service' | 'coins' | 'poll' | 'whatsapp_channel';
  metadata?: Record<string, string | number | boolean>;
}

export interface CoinCalculationResult {
  quantity: number;
  totalPrice: number;
  unitRate: number;
  tierCoins: number;
  tierPrice: number;
  isExactPackage: boolean;
  matchedPackage: CoinPackage | null;
  explanation: string;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  email: string;
  username: string;
  needsInitialClaim: boolean;
  mustChangePassword: boolean;
  hasEnvPasswordConfigured: boolean;
}

export interface CustomerRecord {
  id: number;
  full_name: string;
  whatsapp_phone: string;
  email: string;
  total_orders: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface AdminNotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  related_order_code: string;
  is_read: boolean;
  created_at: string;
}

export interface AdminOverviewStats {
  totalOrders: number;
  todayOrders: number;
  pendingOrders: number;
  approvedOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSales: number;
  todayRevenue: number;
  monthlyRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  activeAds: number;
  adClicks: number;
  adImpressions: number;
  websiteVisitors: number;
  todayVisitors: number;
  unreadNotifications: number;
  notifications: AdminNotificationItem[];
  recentCustomers: CustomerRecord[];
  recentOrders: OrderRecord[];
  dailySeries: { label: string; orders: number; revenue: number }[];
  weeklySeries: { label: string; orders: number; revenue: number }[];
  monthlySeries: { label: string; orders: number; revenue: number }[];
  platformBreakdown: { platform: string; orders: number; revenue: number }[];
}
