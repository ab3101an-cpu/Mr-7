import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  AdPlacement,
  ProductFaqItem,
  ProductPackageOption,
} from '../shared/types.ts';

// 1. Registered Users (Google Sign-In & Email/Password Customer Accounts)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    passwordHash: text('password_hash'),
    authProvider: text('auth_provider').notNull().default('email'),
    displayName: text('display_name').notNull().default(''),
    customerHandle: text('customer_handle').notNull().default(''),
    whatsappPhone: text('whatsapp_phone').notNull().default(''),
    socialHandle: text('social_handle').notNull().default(''),
    avatarUrl: text('avatar_url').notNull().default(''),
    bio: text('bio').notNull().default(''),
    role: text('role').notNull().default('customer'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: text('updated_at').notNull().default(''),
  },
  (table) => [index('users_email_idx').on(table.email)]
);

// 2. Admin credentials (email + username + password auth)
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().default(''),
  passwordHash: text('password_hash'),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  recoveryTokenHash: text('recovery_token_hash'),
  recoveryExpiresAt: text('recovery_expires_at'),
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: text('locked_until'),
  updatedAt: text('updated_at').notNull(),
});

// 3. Website settings key-value store
export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 4. Product categories (UK Accounts, TikTok, YouTube, Instagram, Facebook, WhatsApp)
export const productCategories = pgTable('product_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  platform: text('platform').notNull(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

// 5. Homepage circular story collections
export const homepageCollections = pgTable('homepage_collections', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  platform: text('platform').notNull(),
  targetRoute: text('target_route').notNull(),
  iconUrl: text('icon_url').notNull().default(''),
  ringColor: text('ring_color').notNull().default('#D4AF37'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

// 6. TikTok Coin packages
export const coinPackages = pgTable('coin_packages', {
  id: serial('id').primaryKey(),
  coins: integer('coins').notNull(),
  price: integer('price').notNull(),
  label: text('label').notNull().default(''),
  isPopular: boolean('is_popular').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 7. Products & digital services catalog (linked to product_categories)
export const services = pgTable(
  'services',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    categoryId: integer('category_id').references(() => productCategories.id, {
      onDelete: 'set null',
    }),
    platform: text('platform').notNull(),
    category: text('category').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    features: jsonb('features').$type<string[]>().notNull().default([]),
    disclosure: text('disclosure').notNull().default(''),
    originalPrice: integer('original_price').notNull(),
    salePrice: integer('sale_price').notNull(),
    imageUrl: text('image_url').notNull(),
    galleryImages: jsonb('gallery_images').$type<string[]>().notNull().default([]),
    packageOptions: jsonb('package_options')
      .$type<ProductPackageOption[]>()
      .notNull()
      .default([]),
    deliveryInfo: text('delivery_info').notNull().default(''),
    faqs: jsonb('faqs').$type<ProductFaqItem[]>().notNull().default([]),
    isFeatured: boolean('is_featured').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('services_platform_idx').on(table.platform),
    index('services_active_idx').on(table.isActive),
    index('services_category_idx').on(table.categoryId),
  ]
);

// 8. Customers directory
export const customers = pgTable(
  'customers',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    fullName: text('full_name').notNull(),
    whatsappPhone: text('whatsapp_phone').notNull().unique(),
    email: text('email').notNull().default(''),
    totalOrders: integer('total_orders').notNull().default(0),
    totalSpent: integer('total_spent').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('customers_phone_idx').on(table.whatsappPhone),
    index('customers_user_idx').on(table.userId),
  ]
);

// 9. Customer orders (linked to user account & live tracking stage/note)
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderCode: text('order_code').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    customerId: integer('customer_id').references(() => customers.id, {
      onDelete: 'set null',
    }),
    customerEmail: text('customer_email').notNull().default(''),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    serviceName: text('service_name').notNull(),
    packageName: text('package_name').notNull(),
    platform: text('platform').notNull(),
    quantity: integer('quantity').notNull(),
    totalAmount: integer('total_amount').notNull(),
    instructions: text('instructions').notNull().default(''),
    metadata: jsonb('metadata')
      .$type<Record<string, string | number | boolean>>()
      .notNull()
      .default({}),
    status: text('status').notNull().default('pending'),
    trackingNote: text('tracking_note')
      .notNull()
      .default('Order received and queued for concierge review.'),
    trackingStage: integer('tracking_stage').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('orders_status_idx').on(table.status),
    index('orders_created_idx').on(table.createdAt),
    index('orders_customer_idx').on(table.customerId),
    index('orders_user_idx').on(table.userId),
  ]
);

// 10. Order line items
export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    serviceId: integer('service_id').references(() => services.id, {
      onDelete: 'set null',
    }),
    serviceName: text('service_name').notNull(),
    packageName: text('package_name').notNull(),
    platform: text('platform').notNull(),
    quantity: integer('quantity').notNull(),
    unitPrice: integer('unit_price').notNull(),
    lineTotal: integer('line_total').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

// 11. Payments & payment status
export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    method: text('method').notNull().default('whatsapp_concierge'),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull().default('PKR'),
    status: text('status').notNull().default('pending'),
    reference: text('reference').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('payments_order_idx').on(table.orderId),
    index('payments_status_idx').on(table.status),
  ]
);

// 12. Advertisements
export const advertisements = pgTable('advertisements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  adType: text('ad_type').notNull().default('image'),
  mediaUrl: text('media_url').notNull().default(''),
  destinationUrl: text('destination_url').notNull().default(''),
  ctaLabel: text('cta_label').notNull().default('Visit Website'),
  placements: jsonb('placements')
    .$type<AdPlacement[]>()
    .notNull()
    .default(['timed_popup']),
  popupDurationSeconds: integer('popup_duration_seconds').notNull().default(30),
  soundEnabled: boolean('sound_enabled').notNull().default(false),
  startDate: text('start_date').notNull().default(''),
  endDate: text('end_date').notNull().default(''),
  frequencyLimit: integer('frequency_limit').notNull().default(20),
  isActive: boolean('is_active').notNull().default(true),
  impressions: integer('impressions').notNull().default(0),
  clicks: integer('clicks').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 13. Advertisement clicks & impressions log
export const advertisementEvents = pgTable(
  'advertisement_events',
  {
    id: serial('id').primaryKey(),
    advertisementId: integer('advertisement_id')
      .notNull()
      .references(() => advertisements.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(), // 'impression' | 'click'
    pageRoute: text('page_route').notNull().default('home'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('ad_events_ad_idx').on(table.advertisementId),
    index('ad_events_created_idx').on(table.createdAt),
  ]
);

// 14. Success stories & visual proofs
export const successStories = pgTable('success_stories', {
  id: serial('id').primaryKey(),
  clientName: text('client_name').notNull(),
  roleOrHandle: text('role_or_handle').notNull(),
  platform: text('platform').notNull(),
  serviceUsed: text('service_used').notNull(),
  headline: text('headline').notNull(),
  quote: text('quote').notNull(),
  metricLabel: text('metric_label').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  videoUrl: text('video_url').notNull().default(''),
  storyType: text('story_type').notNull().default('whatsapp_review'),
  isDemo: boolean('is_demo').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: text('created_at').notNull(),
});

// 15. Promotional popups
export const popups = pgTable('popups', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  message: text('message').notNull(),
  ctaLabel: text('cta_label').notNull(),
  ctaTarget: text('cta_target').notNull(),
  popupType: text('popup_type').notNull().default('offer'),
  delaySeconds: integer('delay_seconds').notNull().default(12),
  isActive: boolean('is_active').notNull().default(true),
});

// 16. Customer reviews
export const productReviews = pgTable(
  'product_reviews',
  {
    id: serial('id').primaryKey(),
    serviceId: integer('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'cascade' }),
    customerName: text('customer_name').notNull(),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
    isApproved: boolean('is_approved').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('reviews_service_idx').on(table.serviceId),
    index('reviews_approved_idx').on(table.isApproved),
  ]
);

// 17. Website visitors tracking
export const websiteVisitors = pgTable(
  'website_visitors',
  {
    id: serial('id').primaryKey(),
    visitorKey: text('visitor_key').notNull(),
    pageRoute: text('page_route').notNull().default('home'),
    userAgent: text('user_agent').notNull().default(''),
    visitedDate: text('visited_date').notNull(), // YYYY-MM-DD
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('visitors_date_idx').on(table.visitedDate),
    index('visitors_key_idx').on(table.visitorKey),
  ]
);

// 18. Admin notifications feed
export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    type: text('type').notNull().default('order'),
    title: text('title').notNull(),
    message: text('message').notNull(),
    relatedOrderCode: text('related_order_code').notNull().default(''),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('notifications_read_idx').on(table.isRead),
    index('notifications_created_idx').on(table.createdAt),
  ]
);

// 19. Daily analytics summary snapshots
export const analyticsSnapshots = pgTable('analytics_snapshots', {
  id: serial('id').primaryKey(),
  metricDate: text('metric_date').notNull().unique(),
  visitorsCount: integer('visitors_count').notNull().default(0),
  ordersCount: integer('orders_count').notNull().default(0),
  revenueTotal: integer('revenue_total').notNull().default(0),
  adImpressions: integer('ad_impressions').notNull().default(0),
  adClicks: integer('ad_clicks').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
});

// ---------------- DRIZZLE RELATIONS ----------------

export const productCategoriesRelations = relations(productCategories, ({ many }) => ({
  services: many(services),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  categoryRef: one(productCategories, {
    fields: [services.categoryId],
    references: [productCategories.id],
  }),
  reviews: many(productReviews),
  orderItems: many(orderItems),
}));

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  customers: many(customers),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  user: one(users, {
    fields: [customers.userId],
    references: [users.id],
  }),
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
  payments: many(payments),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  service: one(services, {
    fields: [orderItems.serviceId],
    references: [services.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
}));

export const advertisementsRelations = relations(advertisements, ({ many }) => ({
  events: many(advertisementEvents),
}));

export const advertisementEventsRelations = relations(advertisementEvents, ({ one }) => ({
  advertisement: one(advertisements, {
    fields: [advertisementEvents.advertisementId],
    references: [advertisements.id],
  }),
}));

export const productReviewsRelations = relations(productReviews, ({ one }) => ({
  service: one(services, {
    fields: [productReviews.serviceId],
    references: [services.id],
  }),
}));
