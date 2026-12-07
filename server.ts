import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  DEFAULT_CAMPAIGN,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_POLICY_PAGES,
  DEFAULT_SCENT_FAMILIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS_META,
  HERO_SLIDES,
  PRODUCTS,
  TESTIMONIALS,
  UPCOMING_RELEASES,
} from './src/data/catalog.ts';
import type {
  AdminAnalytics,
  AuthUser,
  CampaignConfig,
  CategoryCard,
  Coupon,
  CustomerInquiry,
  HeroSlide,
  LowStockVariant,
  OrderItemReceipt,
  OrderRecord,
  OrderStatus,
  PolicyClause,
  PolicyFaqItem,
  PolicyHighlightCard,
  PolicyPagesConfig,
  Product,
  ProductCategory,
  ProductSizeOption,
  ScentFamily,
  ScentFamilyItem,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
  UpcomingRelease,
} from './src/types/khushboo.ts';
import { getVariantPricing } from './src/utils/pricing.ts';

interface StoredUser extends AuthUser {
  passwordHash: string;
  passwordSalt: string;
}

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^88/, '');
}

interface AdminCredential {
  hash: string;
  salt: string;
  claimedAt: string;
}

interface StoreData {
  users: StoredUser[];
  orders: OrderRecord[];
  wishlists: Record<string, string[]>;
  newsletterSubscribers: { email: string; subscribedAt: string }[];
  upcomingNotifications: { email: string; releaseId: string; createdAt: string }[];
  inquiries: CustomerInquiry[];
  orderSeq: number;
  adminCredential?: AdminCredential;
  products: Product[];
  heroSlides: HeroSlide[];
  upcomingReleases: UpcomingRelease[];
  testimonials: Testimonial[];
  testimonialsMeta: TestimonialsConfig;
  categories: CategoryCard[];
  scentFamilies: ScentFamilyItem[];
  campaign: CampaignConfig;
  campaigns: CampaignConfig[];
  coupons: Coupon[];
  siteSettings: SiteSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function cloneDefault<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function sanitizeImageListServer(rawList: unknown, primaryFallback?: unknown): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      const safe = isSafeMediaUrl(item);
      if (safe && !seen.has(safe)) {
        seen.add(safe);
        result.push(safe);
      }
    }
  }
  const safeFallback = isSafeMediaUrl(primaryFallback);
  if (safeFallback && !seen.has(safeFallback) && result.length === 0) {
    result.push(safeFallback);
  }
  return result;
}

function normalizeProduct(p: Product): Product {
  const discountType = p.discountType ?? (p.discountPercent ? 'percent' : 'none');
  const discountValue =
    discountType === 'none' ? 0 : Math.max(0, Number(p.discountValue ?? p.discountPercent ?? 0));
  const hasDiscount = discountType !== 'none' && discountValue > 0;
  const baseImages = sanitizeImageListServer(p.images, p.image);
  const primaryImage = baseImages[0] || isSafeMediaUrl(p.image) || '/images/ar-rizq.jpg';
  return {
    ...p,
    image: primaryImage,
    images: baseImages.length > 0 ? baseImages : [primaryImage],
    discountType: hasDiscount ? discountType : 'none',
    discountValue: hasDiscount ? discountValue : 0,
    discountPercent: hasDiscount && discountType === 'percent' ? discountValue : undefined,
    isFreeDelivery: Boolean(p.isFreeDelivery),
    isFeatured: Boolean(p.isFeatured),
    sizes: (Array.isArray(p.sizes) ? p.sizes : []).map((s) => {
      const sizeImages = sanitizeImageListServer(s.images, s.image);
      return {
        ...s,
        image: sizeImages[0] || isSafeMediaUrl(s.image),
        images: sizeImages.length > 0 ? sizeImages : undefined,
        originalPrice: hasDiscount ? s.originalPrice : undefined,
        stock: typeof s.stock === 'number' && Number.isFinite(s.stock) ? Math.max(0, Math.floor(s.stock)) : 20,
        sold: typeof s.sold === 'number' && Number.isFinite(s.sold) ? Math.max(0, Math.floor(s.sold)) : 0,
      };
    }),
  };
}

function getDhakaTodayDateString(): string {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

function sanitizeSiteSettingsForPublic(settings: SiteSettings): SiteSettings {
  const { metaCapiAccessToken: _token, metaTestEventCode: _test, ...publicSettings } = settings;
  return publicSettings;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function formatBdPhoneForMeta(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return digits;
}

async function sendMetaCapiPurchaseEvent(
  order: OrderRecord,
  req: express.Request,
  settings: SiteSettings
): Promise<void> {
  const pixelId = (settings.metaPixelId || '').trim();
  const accessToken = (settings.metaCapiAccessToken || '').trim();
  if (!pixelId || !accessToken) return;

  const userData: Record<string, unknown> = {};
  if (order.email) {
    userData.em = [sha256Hex(order.email.trim().toLowerCase())];
  }
  const metaPhone = formatBdPhoneForMeta(order.phone || '');
  if (metaPhone) {
    userData.ph = [sha256Hex(metaPhone)];
  }
  if (order.customerName) {
    const firstName = order.customerName.trim().toLowerCase().split(/\s+/)[0];
    if (firstName) userData.fn = [sha256Hex(firstName)];
  }
  if (order.city) {
    userData.ct = [sha256Hex(order.city.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))];
  }
  userData.country = [sha256Hex('bd')];

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || undefined;
  const userAgent =
    typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined;
  if (clientIp) userData.client_ip_address = clientIp;
  if (userAgent) userData.client_user_agent = userAgent;

  const numItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const eventPayload: Record<string, unknown> = {
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    event_id: `purchase_${order.orderNumber}`,
    action_source: 'website',
    user_data: userData,
    custom_data: {
      currency: 'BDT',
      value: order.total,
      order_id: order.orderNumber,
      content_type: 'product',
      content_ids: order.items.map((item) => item.productId),
      num_items: numItems,
      contents: order.items.map((item) => ({
        id: item.productId,
        quantity: item.quantity,
        item_price: item.unitPrice,
      })),
    },
  };

  const body: Record<string, unknown> = { data: [eventPayload] };
  const testCode = (settings.metaTestEventCode || '').trim();
  if (testCode) {
    body.test_event_code = testCode;
  }

  try {
    const endpoint = `https://graph.facebook.com/v20.0/${encodeURIComponent(
      pixelId
    )}/events?access_token=${encodeURIComponent(accessToken)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.warn(`Meta CAPI Purchase returned ${response.status}: ${errText.slice(0, 240)}`);
    }
  } catch (err) {
    console.warn('Meta CAPI Purchase request failed:', err instanceof Error ? err.message : err);
  }
}

function normalizeCouponRecord(raw: Partial<Coupon>, idx = 0): Coupon {
  const code =
    typeof raw.code === 'string' && raw.code.trim()
      ? raw.code.trim().toUpperCase()
      : `PROMO${idx + 1}`;
  const discountType = raw.discountType === 'flat' ? 'flat' : 'percent';
  const discountValue = Math.max(0, Number(raw.discountValue) || 0);
  const maxDiscountAmount =
    discountType === 'percent' &&
    typeof raw.maxDiscountAmount === 'number' &&
    Number.isFinite(raw.maxDiscountAmount) &&
    raw.maxDiscountAmount > 0
      ? Math.round(raw.maxDiscountAmount)
      : undefined;
  const minOrderAmount =
    typeof raw.minOrderAmount === 'number' && Number.isFinite(raw.minOrderAmount)
      ? Math.max(0, Math.round(raw.minOrderAmount))
      : 0;
  const expiryDate =
    typeof raw.expiryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.expiryDate.trim())
      ? raw.expiryDate.trim()
      : undefined;
  const maxUses =
    typeof raw.maxUses === 'number' && Number.isFinite(raw.maxUses) && raw.maxUses >= 1
      ? Math.floor(raw.maxUses)
      : undefined;
  const usedCount =
    typeof raw.usedCount === 'number' && Number.isFinite(raw.usedCount)
      ? Math.max(0, Math.floor(raw.usedCount))
      : 0;
  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `coupon-${code.toLowerCase()}`,
    code,
    discountType,
    discountValue: discountType === 'percent' ? Math.min(100, discountValue) : Math.round(discountValue),
    maxDiscountAmount,
    minOrderAmount,
    expiryDate,
    maxUses,
    usedCount,
    active: raw.active !== false,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt
        ? raw.createdAt
        : new Date().toISOString(),
  };
}

function evaluateCoupon(
  coupon: Coupon,
  subtotal: number
): { valid: true; discountAmount: number } | { valid: false; error: string } {
  if (!coupon.active) {
    return { valid: false, error: `Promo code ${coupon.code} is currently inactive.` };
  }
  if (coupon.expiryDate) {
    const todayDhaka = getDhakaTodayDateString();
    if (todayDhaka > coupon.expiryDate) {
      return { valid: false, error: `Promo code ${coupon.code} has expired.` };
    }
  }
  if (typeof coupon.maxUses === 'number' && coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return { valid: false, error: `Promo code ${coupon.code} has reached its usage limit.` };
  }
  const minSpend = coupon.minOrderAmount || 0;
  if (subtotal < minSpend) {
    return {
      valid: false,
      error: `Minimum order of ৳${minSpend.toLocaleString('en-US')} required for ${coupon.code}.`,
    };
  }
  let rawDiscount =
    coupon.discountType === 'percent'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : Math.round(coupon.discountValue);
  if (
    coupon.discountType === 'percent' &&
    typeof coupon.maxDiscountAmount === 'number' &&
    coupon.maxDiscountAmount > 0
  ) {
    rawDiscount = Math.min(rawDiscount, coupon.maxDiscountAmount);
  }
  const discountAmount = Math.max(0, Math.min(subtotal, rawDiscount));
  return { valid: true, discountAmount };
}

function sanitizeCouponInput(
  body: unknown,
  existing?: Coupon
): { coupon: Coupon } | { error: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid coupon payload.' };
  }
  const r = body as Record<string, unknown>;
  const code = typeof r.code === 'string' ? r.code.trim().toUpperCase() : '';
  if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
    return {
      error: 'Coupon code must be 2–32 characters using only letters, numbers, hyphens, or underscores.',
    };
  }
  const discountType = r.discountType === 'flat' ? 'flat' : r.discountType === 'percent' ? 'percent' : null;
  if (!discountType) {
    return { error: 'Discount type must be percent or flat.' };
  }
  const rawVal = Number(r.discountValue);
  if (!Number.isFinite(rawVal) || rawVal <= 0) {
    return { error: 'Discount value must be greater than 0.' };
  }
  if (discountType === 'percent' && rawVal > 100) {
    return { error: 'Percentage discount cannot exceed 100%.' };
  }
  const discountValue = discountType === 'percent' ? Math.round(rawVal * 100) / 100 : Math.round(rawVal);

  let maxDiscountAmount: number | undefined;
  if (discountType === 'percent' && r.maxDiscountAmount !== '' && r.maxDiscountAmount !== null && r.maxDiscountAmount !== undefined) {
    const rawCap = Number(r.maxDiscountAmount);
    if (!Number.isFinite(rawCap) || rawCap <= 0) {
      return { error: 'Max discount cap must be a positive number or left blank.' };
    }
    maxDiscountAmount = Math.round(rawCap);
  }

  const rawMin =
    r.minOrderAmount === '' || r.minOrderAmount === null || r.minOrderAmount === undefined
      ? 0
      : Number(r.minOrderAmount);
  if (!Number.isFinite(rawMin) || rawMin < 0) {
    return { error: 'Minimum order amount must be 0 or greater.' };
  }
  const minOrderAmount = Math.round(rawMin);

  let expiryDate: string | undefined;
  if (typeof r.expiryDate === 'string' && r.expiryDate.trim()) {
    const cleanedDate = r.expiryDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanedDate)) {
      return { error: 'Expiry date must use YYYY-MM-DD format.' };
    }
    expiryDate = cleanedDate;
  }

  let maxUses: number | undefined;
  if (r.maxUses !== '' && r.maxUses !== null && r.maxUses !== undefined) {
    const rawMaxUses = Number(r.maxUses);
    if (!Number.isInteger(rawMaxUses) || rawMaxUses < 1) {
      return { error: 'Usage limit must be a whole number of at least 1, or left blank for unlimited.' };
    }
    maxUses = rawMaxUses;
  }

  return {
    coupon: {
      id: existing?.id || `coupon-${crypto.randomBytes(4).toString('hex')}`,
      code,
      discountType,
      discountValue,
      maxDiscountAmount,
      minOrderAmount,
      expiryDate,
      maxUses,
      usedCount: existing?.usedCount ?? 0,
      active: typeof r.active === 'boolean' ? r.active : existing ? existing.active : true,
      createdAt: existing?.createdAt || new Date().toISOString(),
    },
  };
}

function createInitialStore(): StoreData {
  return {
    users: [],
    orders: [],
    wishlists: {},
    newsletterSubscribers: [],
    upcomingNotifications: [],
    inquiries: [],
    orderSeq: 1041,
    products: cloneDefault(PRODUCTS).map(normalizeProduct),
    heroSlides: cloneDefault(HERO_SLIDES),
    upcomingReleases: cloneDefault(UPCOMING_RELEASES),
    testimonials: cloneDefault(TESTIMONIALS),
    testimonialsMeta: cloneDefault(DEFAULT_TESTIMONIALS_META),
    categories: cloneDefault(DEFAULT_CATEGORIES),
    scentFamilies: cloneDefault(DEFAULT_SCENT_FAMILIES),
    campaign: cloneDefault(DEFAULT_CAMPAIGN),
    campaigns: cloneDefault(DEFAULT_CAMPAIGNS),
    coupons: cloneDefault(DEFAULT_COUPONS),
    siteSettings: cloneDefault(DEFAULT_SITE_SETTINGS),
  };
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    let needsResave = false;

    const products =
      Array.isArray(parsed.products) && parsed.products.length > 0
        ? parsed.products.map(normalizeProduct)
        : ((needsResave = true), cloneDefault(PRODUCTS).map(normalizeProduct));

    const heroSlides =
      Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0
        ? parsed.heroSlides
        : ((needsResave = true), cloneDefault(HERO_SLIDES));

    const upcomingReleases =
      Array.isArray(parsed.upcomingReleases)
        ? parsed.upcomingReleases
        : ((needsResave = true), cloneDefault(UPCOMING_RELEASES));

    const testimonials =
      Array.isArray(parsed.testimonials)
        ? parsed.testimonials
        : ((needsResave = true), cloneDefault(TESTIMONIALS));

    const testimonialsMeta =
      parsed.testimonialsMeta && typeof parsed.testimonialsMeta === 'object'
        ? { ...cloneDefault(DEFAULT_TESTIMONIALS_META), ...parsed.testimonialsMeta }
        : ((needsResave = true), cloneDefault(DEFAULT_TESTIMONIALS_META));

    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : ((needsResave = true), cloneDefault(DEFAULT_CATEGORIES));

    const scentFamilies: ScentFamilyItem[] = Array.isArray(parsed.scentFamilies)
      ? parsed.scentFamilies
          .filter(
            (sf): sf is ScentFamilyItem =>
              Boolean(sf && typeof sf === 'object' && typeof sf.id === 'string' && typeof sf.name === 'string')
          )
          .map((sf) => ({
            id: sf.id.trim(),
            name: sf.name.trim(),
            nameBn: typeof sf.nameBn === 'string' && sf.nameBn.trim() ? sf.nameBn.trim() : sf.name.trim(),
          }))
      : ((needsResave = true), cloneDefault(DEFAULT_SCENT_FAMILIES));

    const legacyCampaign =
      parsed.campaign && typeof parsed.campaign === 'object'
        ? {
            ...cloneDefault(DEFAULT_CAMPAIGN),
            ...parsed.campaign,
            slides: Array.isArray(parsed.campaign.slides)
              ? parsed.campaign.slides
              : cloneDefault(DEFAULT_CAMPAIGN.slides),
            productIds: Array.isArray(parsed.campaign.productIds)
              ? parsed.campaign.productIds
              : cloneDefault(DEFAULT_CAMPAIGN.productIds),
          }
        : ((needsResave = true), cloneDefault(DEFAULT_CAMPAIGN));

    const rawCampaignList =
      Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0
        ? parsed.campaigns
        : ((needsResave = true), [legacyCampaign]);

    const seenCampSlugs = new Set<string>();
    const campaigns: CampaignConfig[] = rawCampaignList.map((rawCamp, idx) => {
      const baseTitle =
        typeof rawCamp.navLabel === 'string' && rawCamp.navLabel.trim()
          ? rawCamp.navLabel.trim()
          : typeof rawCamp.title === 'string' && rawCamp.title.trim()
          ? rawCamp.title.trim()
          : `campaign-${idx + 1}`;
      const rawSlug =
        typeof rawCamp.slug === 'string' && rawCamp.slug.trim()
          ? slugify(rawCamp.slug)
          : slugify(baseTitle);
      let uniqueSlug = rawSlug || `campaign-${idx + 1}`;
      let suffix = 2;
      while (seenCampSlugs.has(uniqueSlug)) {
        uniqueSlug = `${rawSlug || 'campaign'}-${suffix++}`;
      }
      seenCampSlugs.add(uniqueSlug);
      return {
        ...cloneDefault(DEFAULT_CAMPAIGN),
        ...rawCamp,
        id: typeof rawCamp.id === 'string' && rawCamp.id.trim() ? rawCamp.id.trim() : uniqueSlug,
        slug: uniqueSlug,
        slides: Array.isArray(rawCamp.slides) && rawCamp.slides.length > 0
          ? rawCamp.slides
          : cloneDefault(DEFAULT_CAMPAIGN.slides),
        productIds: Array.isArray(rawCamp.productIds) ? rawCamp.productIds : [],
      };
    });
    const campaign = campaigns.find((c) => c.enabled) || campaigns[0] || legacyCampaign;

    const rawSiteSettings =
      parsed.siteSettings && typeof parsed.siteSettings === 'object'
        ? { ...cloneDefault(DEFAULT_SITE_SETTINGS), ...parsed.siteSettings }
        : ((needsResave = true), cloneDefault(DEFAULT_SITE_SETTINGS));
    const siteSettings: SiteSettings = {
      ...rawSiteSettings,
      policyPages: sanitizePolicyPagesInput(
        rawSiteSettings.policyPages,
        cloneDefault(DEFAULT_POLICY_PAGES)
      ),
    };

    const normalizedOrders: OrderRecord[] = Array.isArray(parsed.orders)
      ? parsed.orders.map((ord) => {
          if (!ord.invoiceNumber || !ord.invoiceGeneratedAt) {
            needsResave = true;
            return {
              ...ord,
              invoiceNumber: ord.invoiceNumber || `INV-${ord.orderNumber}`,
              invoiceGeneratedAt: ord.invoiceGeneratedAt || ord.createdAt,
            };
          }
          return ord;
        })
      : [];

    const coupons: Coupon[] = Array.isArray(parsed.coupons)
      ? parsed.coupons.map((c, idx) => normalizeCouponRecord(c, idx))
      : ((needsResave = true), cloneDefault(DEFAULT_COUPONS));

    const store: StoreData = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: normalizedOrders,
      wishlists: parsed.wishlists && typeof parsed.wishlists === 'object' ? parsed.wishlists : {},
      newsletterSubscribers: Array.isArray(parsed.newsletterSubscribers)
        ? parsed.newsletterSubscribers
        : [],
      upcomingNotifications: Array.isArray(parsed.upcomingNotifications)
        ? parsed.upcomingNotifications
        : [],
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      orderSeq: typeof parsed.orderSeq === 'number' ? parsed.orderSeq : 1041,
      adminCredential: parsed.adminCredential,
      products,
      heroSlides,
      upcomingReleases,
      testimonials,
      testimonialsMeta,
      categories,
      scentFamilies,
      campaign,
      campaigns,
      coupons,
      siteSettings,
    };

    if (needsResave) {
      saveStore(store);
    }
    return store;
  } catch {
    return createInitialStore();
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const { hash } = hashPassword(password, storedSalt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function timingSafeComparePlain(input: string, secret: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, role: 'user', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): { uid?: string; role?: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      role?: string;
      exp: number;
    };
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function extractBearerUserId(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const decoded = verifyToken(authHeader.slice(7).trim());
  if (!decoded || decoded.role !== 'user' || !decoded.uid) return null;
  return decoded.uid;
}

function isAdminAuthenticated(req: express.Request): boolean {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const decoded = verifyToken(authHeader.slice(7).trim());
  return Boolean(decoded && decoded.role === 'admin');
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function getEnvAdminPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE;
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'MY_ADMIN_PASSCODE') return null;
  return trimmed;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isSafeMediaUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/uploads/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeSocialUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : !trimmed.includes(':') && trimmed.includes('.')
    ? `https://${trimmed}`
    : trimmed;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return withProtocol;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function cleanStr(val: unknown, fallback: string, maxLen = 8000): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function cleanHighlightCard(
  raw: unknown,
  fallback: PolicyHighlightCard
): PolicyHighlightCard {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    title: cleanStr(c.title, fallback.title, 300),
    titleBn: cleanStr(c.titleBn, fallback.titleBn, 300),
    description: cleanStr(c.description, fallback.description, 4000),
    descriptionBn: cleanStr(c.descriptionBn, fallback.descriptionBn, 4000),
  };
}

function cleanCardList(
  raw: unknown,
  fallback: PolicyHighlightCard[]
): PolicyHighlightCard[] {
  if (!Array.isArray(raw)) return fallback.map((item) => ({ ...item }));
  return fallback.map((defCard, idx) => cleanHighlightCard(raw[idx], defCard));
}

function cleanClauseList(raw: unknown, fallback: PolicyClause[]): PolicyClause[] {
  if (!Array.isArray(raw)) return fallback.map((c) => ({ ...c }));
  const next: PolicyClause[] = [];
  for (let i = 0; i < raw.length && i < 30; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const title = cleanStr(item.title, '', 300);
    const titleBn = cleanStr(item.titleBn, '', 300);
    const body = cleanStr(item.body, '', 8000);
    const bodyBn = cleanStr(item.bodyBn, '', 8000);
    if (!title && !titleBn && !body && !bodyBn) continue;
    next.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `clause-${i + 1}-${Date.now()}`,
      title: title || titleBn,
      titleBn: titleBn || title,
      body,
      bodyBn: bodyBn || body,
    });
  }
  return next;
}

function cleanFaqList(raw: unknown, fallback: PolicyFaqItem[]): PolicyFaqItem[] {
  if (!Array.isArray(raw)) return fallback.map((f) => ({ ...f }));
  const next: PolicyFaqItem[] = [];
  for (let i = 0; i < raw.length && i < 30; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const question = cleanStr(item.question, '', 500);
    const questionBn = cleanStr(item.questionBn, '', 500);
    const answer = cleanStr(item.answer, '', 4000);
    const answerBn = cleanStr(item.answerBn, '', 4000);
    if (!question && !questionBn && !answer && !answerBn) continue;
    next.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `faq-${i + 1}-${Date.now()}`,
      question: question || questionBn,
      questionBn: questionBn || question,
      answer,
      answerBn: answerBn || answer,
    });
  }
  return next;
}

function sanitizePolicyPagesInput(
  raw: unknown,
  fallback: PolicyPagesConfig = DEFAULT_POLICY_PAGES
): PolicyPagesConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rRaw = (src.refundPolicy && typeof src.refundPolicy === 'object'
    ? src.refundPolicy
    : {}) as Record<string, unknown>;
  const pRaw = (src.privacyPolicy && typeof src.privacyPolicy === 'object'
    ? src.privacyPolicy
    : {}) as Record<string, unknown>;
  const tRaw = (src.termsConditions && typeof src.termsConditions === 'object'
    ? src.termsConditions
    : {}) as Record<string, unknown>;
  const hRaw = (src.helpContact && typeof src.helpContact === 'object'
    ? src.helpContact
    : {}) as Record<string, unknown>;

  const fb = fallback;
  return {
    refundPolicy: {
      eyebrow: cleanStr(rRaw.eyebrow, fb.refundPolicy.eyebrow, 200),
      eyebrowBn: cleanStr(rRaw.eyebrowBn, fb.refundPolicy.eyebrowBn, 200),
      title: cleanStr(rRaw.title, fb.refundPolicy.title, 300),
      titleBn: cleanStr(rRaw.titleBn, fb.refundPolicy.titleBn, 300),
      subtitle: cleanStr(rRaw.subtitle, fb.refundPolicy.subtitle, 1000),
      subtitleBn: cleanStr(rRaw.subtitleBn, fb.refundPolicy.subtitleBn, 1000),
      leftCard: cleanHighlightCard(rRaw.leftCard, fb.refundPolicy.leftCard),
      rightCard: cleanHighlightCard(rRaw.rightCard, fb.refundPolicy.rightCard),
      clauses: cleanClauseList(rRaw.clauses, fb.refundPolicy.clauses),
      ctaTitle: cleanStr(rRaw.ctaTitle, fb.refundPolicy.ctaTitle, 300),
      ctaTitleBn: cleanStr(rRaw.ctaTitleBn, fb.refundPolicy.ctaTitleBn, 300),
      ctaSubtitle: cleanStr(rRaw.ctaSubtitle, fb.refundPolicy.ctaSubtitle, 600),
      ctaSubtitleBn: cleanStr(rRaw.ctaSubtitleBn, fb.refundPolicy.ctaSubtitleBn, 600),
    },
    privacyPolicy: {
      eyebrow: cleanStr(pRaw.eyebrow, fb.privacyPolicy.eyebrow, 200),
      eyebrowBn: cleanStr(pRaw.eyebrowBn, fb.privacyPolicy.eyebrowBn, 200),
      title: cleanStr(pRaw.title, fb.privacyPolicy.title, 300),
      titleBn: cleanStr(pRaw.titleBn, fb.privacyPolicy.titleBn, 300),
      subtitle: cleanStr(pRaw.subtitle, fb.privacyPolicy.subtitle, 1000),
      subtitleBn: cleanStr(pRaw.subtitleBn, fb.privacyPolicy.subtitleBn, 1000),
      cards: cleanCardList(pRaw.cards, fb.privacyPolicy.cards),
      clauses: cleanClauseList(pRaw.clauses, fb.privacyPolicy.clauses),
    },
    termsConditions: {
      eyebrow: cleanStr(tRaw.eyebrow, fb.termsConditions.eyebrow, 200),
      eyebrowBn: cleanStr(tRaw.eyebrowBn, fb.termsConditions.eyebrowBn, 200),
      title: cleanStr(tRaw.title, fb.termsConditions.title, 300),
      titleBn: cleanStr(tRaw.titleBn, fb.termsConditions.titleBn, 300),
      subtitle: cleanStr(tRaw.subtitle, fb.termsConditions.subtitle, 1000),
      subtitleBn: cleanStr(tRaw.subtitleBn, fb.termsConditions.subtitleBn, 1000),
      cards: cleanCardList(tRaw.cards, fb.termsConditions.cards),
      clauses: cleanClauseList(tRaw.clauses, fb.termsConditions.clauses),
    },
    helpContact: {
      eyebrow: cleanStr(hRaw.eyebrow, fb.helpContact.eyebrow, 200),
      eyebrowBn: cleanStr(hRaw.eyebrowBn, fb.helpContact.eyebrowBn, 200),
      title: cleanStr(hRaw.title, fb.helpContact.title, 300),
      titleBn: cleanStr(hRaw.titleBn, fb.helpContact.titleBn, 300),
      subtitle: cleanStr(hRaw.subtitle, fb.helpContact.subtitle, 1000),
      subtitleBn: cleanStr(hRaw.subtitleBn, fb.helpContact.subtitleBn, 1000),
      studioKicker: cleanStr(hRaw.studioKicker, fb.helpContact.studioKicker, 200),
      studioKickerBn: cleanStr(hRaw.studioKickerBn, fb.helpContact.studioKickerBn, 200),
      studioHeading: cleanStr(hRaw.studioHeading, fb.helpContact.studioHeading, 300),
      studioHeadingBn: cleanStr(hRaw.studioHeadingBn, fb.helpContact.studioHeadingBn, 300),
      studioIntro: cleanStr(hRaw.studioIntro, fb.helpContact.studioIntro, 1000),
      studioIntroBn: cleanStr(hRaw.studioIntroBn, fb.helpContact.studioIntroBn, 1000),
      address: cleanStr(hRaw.address, fb.helpContact.address, 400),
      email: cleanStr(hRaw.email, fb.helpContact.email, 200),
      phone: cleanStr(hRaw.phone, fb.helpContact.phone, 80),
      businessHours: cleanStr(hRaw.businessHours, fb.helpContact.businessHours, 200),
      businessHoursBn: cleanStr(hRaw.businessHoursBn, fb.helpContact.businessHoursBn, 200),
      faqs: cleanFaqList(hRaw.faqs, fb.helpContact.faqs),
    },
  };
}

interface ProductLiveStats {
  rating: number;
  reviewCount: number;
  soldCount: number;
}

function computeProductLiveStats(store: StoreData): Map<string, ProductLiveStats> {
  const reviewAgg = new Map<string, { sum: number; count: number }>();
  for (const rev of store.testimonials) {
    if (rev.status === 'pending' || rev.status === 'rejected') continue;
    if (!rev.productId) continue;
    const score =
      typeof rev.rating === 'number' && rev.rating >= 1 && rev.rating <= 5 ? rev.rating : 5;
    const prev = reviewAgg.get(rev.productId) || { sum: 0, count: 0 };
    prev.sum += score;
    prev.count += 1;
    reviewAgg.set(rev.productId, prev);
  }

  const soldAgg = new Map<string, number>();
  for (const order of store.orders) {
    if (order.status === 'Cancelled') continue;
    for (const item of order.items) {
      if (!item.productId) continue;
      const qty = typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 0;
      if (qty > 0) {
        soldAgg.set(item.productId, (soldAgg.get(item.productId) || 0) + qty);
      }
    }
  }

  const result = new Map<string, ProductLiveStats>();
  for (const p of store.products) {
    const rev = reviewAgg.get(p.id);
    const reviewCount = rev ? rev.count : 0;
    const rating = rev && rev.count > 0 ? Math.round((rev.sum / rev.count) * 10) / 10 : 0;
    const soldCount = soldAgg.get(p.id) || 0;
    result.set(p.id, { rating, reviewCount, soldCount });
  }
  return result;
}

// Strictly strip exact stock counts and internal variant metrics from public responses,
// and attach live database-derived rating, reviewCount, and soldCount
function sanitizeProductForPublic(product: Product, liveStats?: ProductLiveStats): Product {
  return {
    ...product,
    rating: liveStats ? liveStats.rating : 0,
    reviewCount: liveStats ? liveStats.reviewCount : 0,
    soldCount: liveStats ? liveStats.soldCount : 0,
    images:
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [],
    sizes: product.sizes.map((s) => {
      const stockNum = typeof s.stock === 'number' ? s.stock : 0;
      const sizeImages =
        Array.isArray(s.images) && s.images.length > 0
          ? s.images
          : s.image
          ? [s.image]
          : undefined;
      const publicSize: ProductSizeOption = {
        label: s.label,
        labelBn: s.labelBn,
        price: s.price,
        originalPrice: s.originalPrice,
        bottleScale: s.bottleScale,
        vesselSubtitle: s.vesselSubtitle,
        vesselSubtitleBn: s.vesselSubtitleBn,
        image: sizeImages?.[0] || s.image,
        images: sizeImages,
        inStock: stockNum > 0,
      };
      return publicSize;
    }),
  };
}

function computeAnalytics(store: StoreData): AdminAnalytics {
  let totalRevenue = 0;
  let pendingDeliveries = 0;
  let pendingOrdersCount = 0;
  let cancelledOrdersCount = 0;

  for (const order of store.orders) {
    if (order.status === 'Cancelled') {
      cancelledOrdersCount += 1;
    } else {
      totalRevenue += order.total;
      if (
        order.status === 'Pending' ||
        order.status === 'Confirmed' ||
        order.status === 'Shipped' ||
        String(order.status).startsWith('Confirmed') ||
        String(order.status) === 'Dispatched'
      ) {
        pendingDeliveries += 1;
      }
      if (order.status === 'Pending') {
        pendingOrdersCount += 1;
      }
    }
  }

  let totalUnitsSold = 0;
  const lowStockVariants: LowStockVariant[] = [];

  for (const product of store.products) {
    for (const size of product.sizes) {
      const stock = typeof size.stock === 'number' ? size.stock : 0;
      const sold = typeof size.sold === 'number' ? size.sold : 0;
      totalUnitsSold += sold;
      if (stock < 5) {
        lowStockVariants.push({
          productId: product.id,
          productName: product.name,
          sizeLabel: size.label,
          stock,
          sold,
          image: size.image || product.image,
        });
      }
    }
  }

  lowStockVariants.sort((a, b) => a.stock - b.stock);

  return {
    totalRevenue,
    totalOrders: store.orders.length,
    totalUnitsSold,
    pendingDeliveries,
    pendingOrdersCount,
    cancelledOrdersCount,
    lowStockVariants,
  };
}

function toPublicUser(u: StoredUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    savedAddress: u.savedAddress,
    createdAt: u.createdAt,
  };
}

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'gif';
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function sanitizeProductInput(raw: unknown, existing?: Product): Product | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  if (!name) return null;

  const categoryRaw = typeof r.category === 'string' ? r.category.trim().toLowerCase() : 'perfume';
  const category: ProductCategory = slugify(categoryRaw) || 'perfume';

  const scentRaw = typeof r.scentFamily === 'string' ? r.scentFamily.trim().toLowerCase() : 'woody-oud';
  const scentFamily: ScentFamily = slugify(scentRaw) || 'woody-oud';

  const discountTypeRaw = typeof r.discountType === 'string' ? r.discountType : 'none';
  const parsedDiscountType =
    discountTypeRaw === 'percent' || discountTypeRaw === 'flat' ? discountTypeRaw : 'none';
  const discountValue =
    parsedDiscountType === 'none'
      ? 0
      : Math.max(
          0,
          Math.min(
            parsedDiscountType === 'percent' ? 95 : 100000,
            Math.round(Number(r.discountValue) || 0)
          )
        );
  const discountType = discountValue > 0 ? parsedDiscountType : 'none';
  const hasActiveDiscount = discountType !== 'none' && discountValue > 0;

  const rawSizes = Array.isArray(r.sizes) ? r.sizes : [];
  const sizes: ProductSizeOption[] = [];
  for (const rs of rawSizes) {
    if (!rs || typeof rs !== 'object') continue;
    const s = rs as Record<string, unknown>;
    const label = typeof s.label === 'string' ? s.label.trim() : '';
    const price = Number(s.price);
    if (!label || !Number.isFinite(price) || price < 0) continue;
    const stock = Number.isFinite(Number(s.stock)) ? Math.max(0, Math.floor(Number(s.stock))) : 0;
    const sold = Number.isFinite(Number(s.sold)) ? Math.max(0, Math.floor(Number(s.sold))) : 0;
    const sizeImages = sanitizeImageListServer(s.images, s.image);
    sizes.push({
      label,
      labelBn: typeof s.labelBn === 'string' && s.labelBn.trim() ? s.labelBn.trim() : label,
      price: Math.round(price),
      originalPrice:
        hasActiveDiscount && s.originalPrice && Number(s.originalPrice) > price
          ? Math.round(Number(s.originalPrice))
          : undefined,
      bottleScale:
        Number.isFinite(Number(s.bottleScale)) && Number(s.bottleScale) > 0
          ? Number(s.bottleScale)
          : sizes.length === 0
          ? 0.9
          : sizes.length === 1
          ? 1
          : 1.08,
      vesselSubtitle:
        typeof s.vesselSubtitle === 'string' && s.vesselSubtitle.trim()
          ? s.vesselSubtitle.trim()
          : `${label} Bottle`,
      vesselSubtitleBn:
        typeof s.vesselSubtitleBn === 'string' && s.vesselSubtitleBn.trim()
          ? s.vesselSubtitleBn.trim()
          : `${label} বোতল`,
      image: sizeImages[0],
      images: sizeImages.length > 0 ? sizeImages : undefined,
      stock,
      sold,
    });
  }

  if (sizes.length === 0) return null;

  const defaultIdxRaw = Number(r.defaultSizeIndex);
  const defaultSizeIndex =
    Number.isInteger(defaultIdxRaw) && defaultIdxRaw >= 0 && defaultIdxRaw < sizes.length
      ? defaultIdxRaw
      : Math.min(1, sizes.length - 1);

  const id =
    existing?.id ||
    (typeof r.id === 'string' && r.id.trim()
      ? slugify(r.id.trim())
      : `${slugify(name) || 'scent'}-${crypto.randomBytes(2).toString('hex')}`);

  const baseGallery = sanitizeImageListServer(r.images, r.image);
  const safeImage = baseGallery[0] || isSafeMediaUrl(r.image) || existing?.image || '/images/ar-rizq.jpg';
  const safeImages = baseGallery.length > 0 ? baseGallery : [safeImage];

  const splitNotes = (val: unknown, fallback: string[]) =>
    Array.isArray(val)
      ? val.map((x) => String(x).trim()).filter(Boolean)
      : typeof val === 'string'
      ? val
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
      : fallback;

  return {
    id,
    slug: existing?.slug || id,
    name,
    nameBn: typeof r.nameBn === 'string' && r.nameBn.trim() ? r.nameBn.trim() : name,
    inspiredBy: typeof r.inspiredBy === 'string' ? r.inspiredBy.trim() : '',
    inspiredByBn:
      typeof r.inspiredByBn === 'string' && r.inspiredByBn.trim()
        ? r.inspiredByBn.trim()
        : typeof r.inspiredBy === 'string'
        ? r.inspiredBy.trim()
        : '',
    category,
    scentFamily,
    notes: typeof r.notes === 'string' ? r.notes.trim() : '',
    notesBn:
      typeof r.notesBn === 'string' && r.notesBn.trim()
        ? r.notesBn.trim()
        : typeof r.notes === 'string'
        ? r.notes.trim()
        : '',
    description: typeof r.description === 'string' ? r.description.trim() : '',
    descriptionBn:
      typeof r.descriptionBn === 'string' && r.descriptionBn.trim()
        ? r.descriptionBn.trim()
        : typeof r.description === 'string'
        ? r.description.trim()
        : '',
    topNotes: splitNotes(r.topNotes, ['Bergamot']),
    heartNotes: splitNotes(r.heartNotes, ['Amberwood']),
    baseNotes: splitNotes(r.baseNotes, ['Musk']),
    longevity: typeof r.longevity === 'string' && r.longevity.trim() ? r.longevity.trim() : '12+ Hours',
    longevityBn:
      typeof r.longevityBn === 'string' && r.longevityBn.trim()
        ? r.longevityBn.trim()
        : '১২+ ঘণ্টা',
    projection:
      typeof r.projection === 'string' && r.projection.trim() ? r.projection.trim() : 'Refined Trail',
    projectionBn:
      typeof r.projectionBn === 'string' && r.projectionBn.trim()
        ? r.projectionBn.trim()
        : 'আকর্ষণীয় প্রজেকশন',
    image: safeImage,
    images: safeImages,
    customArt:
      r.customArt === 'mind' || r.customArt === 'white-oudh'
        ? r.customArt
        : existing?.customArt && safeImage === existing.image
        ? existing.customArt
        : undefined,
    badge: typeof r.badge === 'string' && r.badge.trim() ? r.badge.trim() : undefined,
    badgeBn: typeof r.badgeBn === 'string' && r.badgeBn.trim() ? r.badgeBn.trim() : undefined,
    discountType,
    discountValue,
    discountPercent: discountType === 'percent' && discountValue > 0 ? discountValue : undefined,
    isFreeDelivery: Boolean(r.isFreeDelivery),
    rating: 0,
    reviewCount: 0,
    isNewArrival: Boolean(r.isNewArrival),
    isBestseller: Boolean(r.isBestseller),
    isFeatured: Boolean(r.isFeatured),
    sizes,
    defaultSizeIndex,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Ensure initial store & upload directory exist
  ensureStore();

  // Serve uploaded product/banner imagery cleanly with nosniff
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'Khushboo' });
  });

  // Public Catalog endpoint (strictly sanitized — no stock counts or sold metrics exposed)
  app.get('/api/catalog', (req, res) => {
    const store = ensureStore();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : 'all';

    const liveStatsMap = computeProductLiveStats(store);
    const sanitizedAll = store.products.map((p) =>
      sanitizeProductForPublic(p, liveStatsMap.get(p.id))
    );
    let items = sanitizedAll;
    if (category && category !== 'all') {
      items = items.filter((p) => p.category === category);
    }
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.includes(q) ||
          p.inspiredBy.toLowerCase().includes(q) ||
          p.notes.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    res.json({
      products: items,
      allProducts: sanitizedAll,
      heroSlides: store.heroSlides,
      upcomingReleases: store.upcomingReleases.filter((r) => r.visible !== false),
      testimonials: store.testimonials.filter(
        (t) => t.status !== 'pending' && t.status !== 'rejected'
      ),
      testimonialsMeta: store.testimonialsMeta,
      categories: store.categories,
      scentFamilies: store.scentFamilies,
      campaign: store.campaigns.find((c) => c.enabled) || store.campaigns[0] || store.campaign,
      campaigns: store.campaigns,
      siteSettings: sanitizeSiteSettingsForPublic(store.siteSettings),
    });
  });

  // Public Site Settings read endpoint
  app.get('/api/settings', (_req, res) => {
    const store = ensureStore();
    res.json({
      categories: store.categories,
      siteSettings: sanitizeSiteSettingsForPublic(store.siteSettings),
    });
  });

  // Public Scent Families read endpoint
  app.get('/api/scent-families', (_req, res) => {
    const store = ensureStore();
    res.json({ scentFamilies: store.scentFamilies });
  });

  // Admin Scent Families create / update / delete endpoints
  app.post('/api/scent-families', requireAdmin, (req, res) => {
    const store = ensureStore();
    const rawId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const nameBnRaw = typeof req.body?.nameBn === 'string' ? req.body.nameBn.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Scent family name is required.' });
      return;
    }

    if (rawId) {
      const existing = store.scentFamilies.find((sf) => sf.id === rawId);
      if (existing) {
        existing.name = name;
        existing.nameBn = nameBnRaw || name;
        saveStore(store);
        res.json({ scentFamily: existing, scentFamilies: store.scentFamilies });
        return;
      }
    }

    const baseSlug = slugify(rawId || name) || `scent-${crypto.randomBytes(2).toString('hex')}`;
    let uniqueId = baseSlug;
    let suffix = 2;
    while (store.scentFamilies.some((sf) => sf.id === uniqueId)) {
      uniqueId = `${baseSlug}-${suffix++}`;
    }

    const created: ScentFamilyItem = {
      id: uniqueId,
      name,
      nameBn: nameBnRaw || name,
    };
    store.scentFamilies.push(created);
    saveStore(store);
    res.status(201).json({ scentFamily: created, scentFamilies: store.scentFamilies });
  });

  app.put('/api/scent-families/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const target = store.scentFamilies.find((sf) => sf.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Scent family not found.' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const nameBnRaw = typeof req.body?.nameBn === 'string' ? req.body.nameBn.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Scent family name is required.' });
      return;
    }
    target.name = name;
    target.nameBn = nameBnRaw || name;
    saveStore(store);
    res.json({ scentFamily: target, scentFamilies: store.scentFamilies });
  });

  app.delete('/api/scent-families/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.scentFamilies.findIndex((sf) => sf.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Scent family not found.' });
      return;
    }
    store.scentFamilies.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true, scentFamilies: store.scentFamilies });
  });

  app.get('/api/products/:id', (req, res) => {
    const store = ensureStore();
    const product = store.products.find(
      (p) => p.id === req.params.id || p.slug === req.params.id
    );
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const liveStatsMap = computeProductLiveStats(store);
    res.json({ product: sanitizeProductForPublic(product, liveStatsMap.get(product.id)) });
  });

  // Customer Auth & Profile routes
  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Please provide your name, a valid email, and a password of at least 6 characters.',
      });
      return;
    }

    const store = ensureStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length >= 6 && store.users.some((u) => u.phone && normalizePhone(u.phone) === cleanPhone)) {
      res.status(409).json({ error: 'An account with this phone number already exists.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      phone: phone || undefined,
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);

    // Automatically attach any prior unowned guest orders with matching email
    for (const ord of store.orders) {
      if (!ord.userId && ord.email && ord.email.toLowerCase() === email) {
        ord.userId = newUser.id;
      }
    }

    saveStore(store);

    const token = signToken(newUser.id);
    const orders = store.orders.filter((o) => o.userId === newUser.id);
    res.status(201).json({ token, user: toPublicUser(newUser), orders });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawIdentifier =
      typeof req.body?.identifier === 'string'
        ? req.body.identifier.trim()
        : typeof req.body?.email === 'string'
        ? req.body.email.trim()
        : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawIdentifier || !password) {
      res.status(400).json({ error: 'Email or phone number and password are required.' });
      return;
    }

    const store = ensureStore();
    const isEmail = rawIdentifier.includes('@');
    const normPhone = normalizePhone(rawIdentifier);
    const user = isEmail
      ? store.users.find((u) => u.email === rawIdentifier.toLowerCase())
      : store.users.find((u) => u.phone && normPhone.length >= 6 && normalizePhone(u.phone) === normPhone);

    if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
      res.status(401).json({ error: 'Invalid credentials or password.' });
      return;
    }

    const token = signToken(user.id);
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const store = ensureStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(401).json({ error: 'Account not found' });
      return;
    }
    const orders = store.orders.filter(
      (o) => o.userId === userId || (!o.userId && o.email && o.email.toLowerCase() === user.email)
    );
    const wishlist = store.wishlists[userId] || [];
    const myReviews = store.testimonials.filter((t) => t.userId === userId);
    res.json({ user: toPublicUser(user), orders, wishlist, myReviews });
  });

  app.put('/api/auth/profile', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const store = ensureStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(401).json({ error: 'Account not found' });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : user.name;
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : user.phone || '';
    if (name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    const normPhone = normalizePhone(phone);
    if (
      normPhone.length >= 6 &&
      store.users.some((u) => u.id !== userId && u.phone && normalizePhone(u.phone) === normPhone)
    ) {
      res.status(409).json({ error: 'Another account already uses this phone number.' });
      return;
    }

    user.name = name;
    user.phone = phone || undefined;

    if (req.body?.savedAddress && typeof req.body.savedAddress === 'object') {
      const sa = req.body.savedAddress as Record<string, unknown>;
      const addr = typeof sa.address === 'string' ? sa.address.trim() : '';
      const city = typeof sa.city === 'string' ? sa.city.trim() : 'Dhaka';
      const zone = sa.zone === 'outside-dhaka' ? 'outside-dhaka' : 'inside-dhaka';
      if (addr) {
        user.savedAddress = { address: addr, city: city || 'Dhaka', zone };
      } else {
        user.savedAddress = undefined;
      }
    }

    saveStore(store);
    res.json({ user: toPublicUser(user) });
  });

  // Public Approved Reviews read endpoint (optionally filtered by productId)
  app.get('/api/reviews', (req, res) => {
    const store = ensureStore();
    const productId = typeof req.query.productId === 'string' ? req.query.productId.trim() : '';
    const approved = store.testimonials.filter(
      (t) =>
        t.status !== 'pending' &&
        t.status !== 'rejected' &&
        (!productId || t.productId === productId)
    );
    const reviewCount = approved.length;
    const sum = approved.reduce(
      (acc, r) => acc + (typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5 ? r.rating : 5),
      0
    );
    const averageRating = reviewCount > 0 ? Math.round((sum / reviewCount) * 10) / 10 : 0;
    res.json({ reviews: approved, reviewCount, averageRating });
  });

  // Customer-submitted Product Review (requires authenticated customer + verified purchase)
  app.post('/api/reviews', (req, res) => {
    const userId = extractBearerUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Please sign in to submit a review.' });
      return;
    }
    const store = ensureStore();
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }

    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    const ratingNum = Number(req.body?.rating);
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const rawQuote = typeof req.body?.quote === 'string' ? req.body.quote.trim() : '';

    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      res.status(400).json({ error: 'Please select a valid fragrance from your orders.' });
      return;
    }
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (city.length < 2 || city.length > 60) {
      res.status(400).json({ error: 'Please enter your city (2–60 characters).' });
      return;
    }
    if (rawQuote.length < 5 || rawQuote.length > 600) {
      res.status(400).json({ error: 'Review must be between 5 and 600 characters.' });
      return;
    }

    const hasOrderedProduct = store.orders.some(
      (o) =>
        o.status !== 'Cancelled' &&
        (o.userId === userId || (!o.userId && o.email && o.email.toLowerCase() === user.email)) &&
        o.items.some((item) => item.productId === productId)
    );
    if (!hasOrderedProduct) {
      res.status(403).json({
        error: 'You can only review fragrances you have ordered with this account.',
      });
      return;
    }

    const formattedQuote =
      rawQuote.startsWith('"') && rawQuote.endsWith('"') ? rawQuote : `"${rawQuote}"`;

    const newReview: Testimonial = {
      id: `rev_${crypto.randomUUID().slice(0, 8)}`,
      quote: formattedQuote,
      quoteBn: formattedQuote,
      author: user.name,
      city,
      cityBn: city,
      productId: product.id,
      productName: product.name,
      productNameBn: product.nameBn,
      productImage: product.image,
      featured: false,
      rating: ratingNum,
      status: 'pending',
      source: 'customer',
      userId: user.id,
      createdAt: new Date().toISOString(),
    };

    store.testimonials.unshift(newReview);
    saveStore(store);
    res.status(201).json({ review: newReview });
  });

  // Wishlist toggle
  app.post('/api/wishlist/toggle', (req, res) => {
    const productId = typeof req.body?.productId === 'string' ? req.body.productId : '';
    const sessionKeyRaw = typeof req.body?.clientKey === 'string' ? req.body.clientKey.trim() : '';
    const userId = extractBearerUserId(req);
    const ownerKey =
      userId ||
      (sessionKeyRaw && /^[a-zA-Z0-9_-]{8,64}$/.test(sessionKeyRaw) ? `guest:${sessionKeyRaw}` : '');

    const store = ensureStore();
    if (!store.products.some((p) => p.id === productId)) {
      res.status(400).json({ error: 'Invalid product ID' });
      return;
    }
    if (!ownerKey) {
      res.status(400).json({ error: 'Missing wishlist session identifier' });
      return;
    }

    const current = new Set(store.wishlists[ownerKey] || []);
    let wishlisted = false;
    if (current.has(productId)) {
      current.delete(productId);
      wishlisted = false;
    } else {
      current.add(productId);
      wishlisted = true;
    }
    store.wishlists[ownerKey] = Array.from(current);
    saveStore(store);

    res.json({ wishlist: store.wishlists[ownerKey], wishlisted });
  });

  app.get('/api/wishlist', (req, res) => {
    const userId = extractBearerUserId(req);
    const clientKey = typeof req.query.clientKey === 'string' ? req.query.clientKey.trim() : '';
    const ownerKey =
      userId ||
      (clientKey && /^[a-zA-Z0-9_-]{8,64}$/.test(clientKey) ? `guest:${clientKey}` : '');
    if (!ownerKey) {
      res.json({ wishlist: [] });
      return;
    }
    const store = ensureStore();
    res.json({ wishlist: store.wishlists[ownerKey] || [] });
  });

  // Promo / Coupon Code validation endpoint
  app.post('/api/coupons/validate', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const rawSubtotal = Number(req.body?.subtotal);
    const subtotal = Number.isFinite(rawSubtotal) && rawSubtotal >= 0 ? Math.round(rawSubtotal) : 0;

    if (!code) {
      res.status(400).json({ error: 'Please enter a promo code.' });
      return;
    }

    const store = ensureStore();
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);
    if (!coupon) {
      res.status(404).json({ error: 'Invalid promo code. Please check and try again.' });
      return;
    }

    const result = evaluateCoupon(coupon, subtotal);
    if (!result.valid) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.json({
      valid: true,
      discountAmount: result.discountAmount,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        maxDiscountAmount: coupon.maxDiscountAmount,
        minOrderAmount: coupon.minOrderAmount,
      },
    });
  });

  // Order creation with authoritative server-side discount, coupon, free-delivery, and stock deduction
  app.post('/api/orders', (req, res) => {
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const zone = req.body?.zone === 'outside-dhaka' ? 'outside-dhaka' : 'inside-dhaka';
    const paymentMethod =
      req.body?.paymentMethod === 'bkash' || req.body?.paymentMethod === 'nagad'
        ? req.body.paymentMethod
        : 'cod';
    const rawCouponCode =
      typeof req.body?.couponCode === 'string' ? req.body.couponCode.trim().toUpperCase() : '';
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (customerName.length < 2 || phone.length < 8 || address.length < 5 || city.length < 2) {
      res.status(400).json({
        error: 'Please complete your delivery name, phone number, city, and full address.',
      });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    const store = ensureStore();
    const receiptItems: OrderItemReceipt[] = [];
    const deductions: { sizeObj: ProductSizeOption; qty: number }[] = [];
    let subtotal = 0;
    let discountTotal = 0;
    let hasFreeDeliveryItem = false;

    for (const rawItem of rawItems) {
      const productId = typeof rawItem?.productId === 'string' ? rawItem.productId : '';
      const sizeLabel = typeof rawItem?.sizeLabel === 'string' ? rawItem.sizeLabel : '';
      const qty = Number(rawItem?.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        res.status(400).json({ error: 'Invalid item quantity.' });
        return;
      }
      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: 'One or more products are no longer available.' });
        return;
      }
      const sizeObj =
        product.sizes.find((s) => s.label === sizeLabel) ||
        product.sizes[product.defaultSizeIndex] ||
        product.sizes[0];
      if (!sizeObj) {
        res.status(400).json({ error: 'Selected variant is unavailable.' });
        return;
      }

      const currentStock = typeof sizeObj.stock === 'number' ? sizeObj.stock : 0;
      if (currentStock <= 0) {
        res.status(400).json({
          error: `${product.name} (${sizeObj.label}) is currently out of stock.`,
        });
        return;
      }
      if (currentStock < qty) {
        res.status(400).json({
          error: `Requested quantity for ${product.name} (${sizeObj.label}) exceeds available stock.`,
        });
        return;
      }

      const pricing = getVariantPricing(product, sizeObj);
      const lineTotal = pricing.finalPrice * qty;
      subtotal += lineTotal;
      if (pricing.compareAtPrice && pricing.compareAtPrice > pricing.finalPrice) {
        discountTotal += (pricing.compareAtPrice - pricing.finalPrice) * qty;
      }
      if (product.isFreeDelivery) {
        hasFreeDeliveryItem = true;
      }

      deductions.push({ sizeObj, qty });
      receiptItems.push({
        productId: product.id,
        name: product.name,
        nameBn: product.nameBn,
        sizeLabel: sizeObj.label,
        quantity: qty,
        unitPrice: pricing.finalPrice,
        originalUnitPrice: pricing.compareAtPrice,
        lineTotal,
        image: sizeObj.image || product.image,
        isFreeDelivery: Boolean(product.isFreeDelivery),
      });
    }

    let appliedCoupon: Coupon | undefined;
    let couponDiscount = 0;
    if (rawCouponCode) {
      const matchedCoupon = store.coupons.find((c) => c.code.toUpperCase() === rawCouponCode);
      if (!matchedCoupon) {
        res.status(400).json({ error: `Invalid promo code ${rawCouponCode}.` });
        return;
      }
      const couponEval = evaluateCoupon(matchedCoupon, subtotal);
      if (!couponEval.valid) {
        res.status(400).json({ error: couponEval.error });
        return;
      }
      appliedCoupon = matchedCoupon;
      couponDiscount = couponEval.discountAmount;
    }

    // Apply stock deductions and coupon usage count atomically after all validations pass
    for (const { sizeObj, qty } of deductions) {
      sizeObj.stock = Math.max(0, (sizeObj.stock ?? 0) - qty);
      sizeObj.sold = (sizeObj.sold ?? 0) + qty;
    }
    if (appliedCoupon) {
      appliedCoupon.usedCount = (appliedCoupon.usedCount || 0) + 1;
    }

    const freeThreshold = store.siteSettings.freeDeliveryThreshold ?? 2500;
    const baseDelivery =
      zone === 'inside-dhaka'
        ? store.siteSettings.insideDhakaDeliveryFee ?? 60
        : store.siteSettings.outsideDhakaDeliveryFee ?? 120;
    const freeDeliveryApplied = hasFreeDeliveryItem || subtotal >= freeThreshold;
    const deliveryFee = freeDeliveryApplied ? 0 : baseDelivery;
    const total = Math.max(0, subtotal - couponDiscount) + deliveryFee;

    store.orderSeq += 1;
    const orderNumber = `KHB-${store.orderSeq}`;
    const invoiceNumber = `INV-${orderNumber}`;
    const nowIso = new Date().toISOString();
    let userId = extractBearerUserId(req) || undefined;

    if (userId) {
      const loggedUser = store.users.find((u) => u.id === userId);
      if (loggedUser && !loggedUser.savedAddress) {
        loggedUser.savedAddress = { address, city, zone };
      }
      if (loggedUser && !loggedUser.phone && phone) {
        loggedUser.phone = phone;
      }
    } else {
      const matchedByEmail = email
        ? store.users.find((u) => u.email === email)
        : undefined;
      const normOrderPhone = normalizePhone(phone);
      const matchedByPhone =
        !matchedByEmail && normOrderPhone.length >= 6
          ? store.users.find((u) => u.phone && normalizePhone(u.phone) === normOrderPhone)
          : undefined;
      const matchedUser = matchedByEmail || matchedByPhone;
      if (matchedUser) {
        userId = matchedUser.id;
      }
    }

    const order: OrderRecord = {
      orderNumber,
      invoiceNumber,
      invoiceGeneratedAt: nowIso,
      createdAt: nowIso,
      status: 'Pending',
      customerName,
      phone,
      email: email || undefined,
      address,
      city,
      zone,
      paymentMethod,
      items: receiptItems,
      subtotal,
      discountTotal,
      couponCode: appliedCoupon ? appliedCoupon.code : undefined,
      couponDiscount: couponDiscount > 0 ? couponDiscount : undefined,
      deliveryFee,
      freeDeliveryApplied,
      total,
      userId,
      stockDeducted: true,
    };

    store.orders.unshift(order);
    saveStore(store);

    // Fire server-side Meta Conversion API Purchase event asynchronously if configured
    void sendMetaCapiPurchaseEvent(order, req, store.siteSettings);

    res.status(201).json({ order });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const cleaned = req.params.orderNumber.trim().replace(/^#/, '').toUpperCase();
    const store = ensureStore();
    const order = store.orders.find((o) => o.orderNumber.toUpperCase() === cleaned);
    if (!order) {
      res.status(404).json({ error: 'Order number not found. Check your receipt (e.g. KHB-1042).' });
      return;
    }
    res.json({
      order: {
        orderNumber: order.orderNumber,
        invoiceNumber: order.invoiceNumber,
        createdAt: order.createdAt,
        status: order.status,
        city: order.city,
        paymentMethod: order.paymentMethod,
        items: order.items,
        subtotal: order.subtotal,
        discountTotal: order.discountTotal,
        couponCode: order.couponCode,
        couponDiscount: order.couponDiscount,
        deliveryFee: order.deliveryFee,
        freeDeliveryApplied: order.freeDeliveryApplied,
        total: order.total,
      },
    });
  });

  // Newsletter signup
  app.post('/api/newsletter', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = ensureStore();
    if (!store.newsletterSubscribers.some((s) => s.email === email)) {
      store.newsletterSubscribers.push({ email, subscribedAt: new Date().toISOString() });
      saveStore(store);
    }
    res.json({ subscribed: true, email });
  });

  // Upcoming release notify waitlist
  app.post('/api/upcoming/notify', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const releaseId = typeof req.body?.releaseId === 'string' ? req.body.releaseId.trim() : '';
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = ensureStore();
    if (!store.upcomingReleases.some((r) => r.id === releaseId)) {
      res.status(400).json({ error: 'Unknown release selected.' });
      return;
    }
    if (!store.upcomingNotifications.some((n) => n.email === email && n.releaseId === releaseId)) {
      store.upcomingNotifications.push({
        email,
        releaseId,
        createdAt: new Date().toISOString(),
      });
      saveStore(store);
    }
    res.json({ notified: true, releaseId, email });
  });

  // Public customer inquiry / support message submission
  app.post('/api/contact', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (normalizePhone(phone).length < 6) {
      res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }
    if (subject.length < 2 || subject.length > 120) {
      res.status(400).json({ error: 'Please enter a short subject for your inquiry.' });
      return;
    }
    if (message.length < 5 || message.length > 1500) {
      res.status(400).json({ error: 'Please enter a message (5–1500 characters).' });
      return;
    }

    const store = ensureStore();
    const inquiry: CustomerInquiry = {
      id: `INQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      name,
      phone,
      email: email || undefined,
      subject,
      message,
      status: 'unread',
      createdAt: new Date().toISOString(),
    };
    store.inquiries.unshift(inquiry);
    saveStore(store);

    res.status(201).json({ inquiry });
  });

  // =========================================================================
  // ADMIN AUTHENTICATION & MANAGEMENT ROUTES (/api/admin/*)
  // =========================================================================

  app.get('/api/admin/status', (req, res) => {
    const store = ensureStore();
    const envPasscode = getEnvAdminPasscode();
    res.json({
      envConfigured: Boolean(envPasscode),
      needsClaim: !envPasscode && !store.adminCredential,
      authenticated: isAdminAuthenticated(req),
    });
  });

  // One-time bootstrap claim when ADMIN_PASSCODE env var is not yet configured
  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = getEnvAdminPasscode();
    const store = ensureStore();
    if (envPasscode || store.adminCredential) {
      res.status(403).json({
        error: 'Admin passcode is already configured. Please sign in with your passcode.',
      });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 6 and 128 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(passcode);
    store.adminCredential = {
      hash,
      salt,
      claimedAt: new Date().toISOString(),
    };
    saveStore(store);
    res.status(201).json({ token: signAdminToken() });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    const store = ensureStore();

    let valid = false;
    if (envPasscode) {
      valid = timingSafeComparePlain(passcode, envPasscode);
    } else if (store.adminCredential) {
      valid = verifyPassword(passcode, store.adminCredential.hash, store.adminCredential.salt);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    res.json({ token: signAdminToken() });
  });

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const store = ensureStore();
    res.json({
      analytics: computeAnalytics(store),
      products: store.products,
      orders: store.orders,
      heroSlides: store.heroSlides,
      upcomingReleases: store.upcomingReleases,
      testimonials: store.testimonials,
      testimonialsMeta: store.testimonialsMeta,
      categories: store.categories,
      scentFamilies: store.scentFamilies,
      campaign: store.campaigns.find((c) => c.enabled) || store.campaigns[0] || store.campaign,
      campaigns: store.campaigns,
      coupons: store.coupons,
      siteSettings: store.siteSettings,
      inquiries: store.inquiries,
      newsletterCount: store.newsletterSubscribers.length,
      waitlistCount: store.upcomingNotifications.length,
    });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const item = store.inquiries.find((i) => i.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    const nextStatus = req.body?.status === 'resolved' ? 'resolved' : 'unread';
    item.status = nextStatus;
    saveStore(store);
    res.json({ inquiry: item, inquiries: store.inquiries });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.inquiries.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    store.inquiries.splice(idx, 1);
    saveStore(store);
    res.json({ inquiries: store.inquiries });
  });

  // Persistent image upload endpoint (stored in data/uploads/<uuid>.<ext>)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      res.status(400).json({ error: 'Malformed image data URL.' });
      return;
    }
    const base64Part = dataUrl.slice(commaIdx + 1);
    const buf = Buffer.from(base64Part, 'base64');
    if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be between 1 byte and 5 MB.' });
      return;
    }

    const ext = detectImageExtension(buf);
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format. Upload JPEG, PNG, WEBP, or GIF.' });
      return;
    }

    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buf);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Product CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const store = ensureStore();
    const product = sanitizeProductInput(req.body);
    if (!product) {
      res.status(400).json({ error: 'Product name and at least one valid size variant are required.' });
      return;
    }
    while (store.products.some((p) => p.id === product.id)) {
      product.id = `${product.id}-${crypto.randomBytes(2).toString('hex')}`;
      product.slug = product.id;
    }
    store.products.unshift(product);
    saveStore(store);
    res.status(201).json({ product, analytics: computeAnalytics(store) });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = store.products[idx];
    const updated = sanitizeProductInput(req.body, existing);
    if (!updated) {
      res.status(400).json({ error: 'Invalid product fields or missing size variants.' });
      return;
    }
    store.products[idx] = updated;
    saveStore(store);
    res.json({ product: updated, analytics: computeAnalytics(store) });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    store.campaign.productIds = store.campaign.productIds.filter((id) => id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true, analytics: computeAnalytics(store) });
  });

  // Bulk Reset All Discounts across all products
  app.post('/api/admin/products/reset-discounts', requireAdmin, (_req, res) => {
    const store = ensureStore();
    store.products = store.products.map((p) => ({
      ...p,
      discountType: 'none',
      discountValue: 0,
      discountPercent: undefined,
      sizes: p.sizes.map((sz) => ({
        ...sz,
        originalPrice: undefined,
      })),
    }));
    saveStore(store);
    res.json({ products: store.products, analytics: computeAnalytics(store) });
  });

  // Order status management + automatic stock restore / re-deduction
  app.patch('/api/admin/orders/:orderNumber/status', requireAdmin, (req, res) => {
    const store = ensureStore();
    const order = store.orders.find(
      (o) => o.orderNumber.toUpperCase() === req.params.orderNumber.trim().toUpperCase()
    );
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextStatus = req.body?.status as OrderStatus;
    if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const wasDeducted = order.stockDeducted !== false && order.status !== 'Cancelled';
    const shouldBeDeducted = nextStatus !== 'Cancelled';

    if (wasDeducted && !shouldBeDeducted) {
      // Restore stock & reverse sold counter
      for (const item of order.items) {
        const product = store.products.find((p) => p.id === item.productId);
        const sizeObj = product?.sizes.find((s) => s.label === item.sizeLabel);
        if (sizeObj) {
          sizeObj.stock = (sizeObj.stock ?? 0) + item.quantity;
          sizeObj.sold = Math.max(0, (sizeObj.sold ?? 0) - item.quantity);
        }
      }
      order.stockDeducted = false;
    } else if (!wasDeducted && shouldBeDeducted) {
      // Re-deduct stock if transitioning back out of Cancelled
      for (const item of order.items) {
        const product = store.products.find((p) => p.id === item.productId);
        const sizeObj = product?.sizes.find((s) => s.label === item.sizeLabel);
        if (sizeObj && (sizeObj.stock ?? 0) < item.quantity) {
          res.status(400).json({
            error: `Insufficient stock to reactivate ${item.name} (${item.sizeLabel}).`,
          });
          return;
        }
      }
      for (const item of order.items) {
        const product = store.products.find((p) => p.id === item.productId);
        const sizeObj = product?.sizes.find((s) => s.label === item.sizeLabel);
        if (sizeObj) {
          sizeObj.stock = Math.max(0, (sizeObj.stock ?? 0) - item.quantity);
          sizeObj.sold = (sizeObj.sold ?? 0) + item.quantity;
        }
      }
      order.stockDeducted = true;
    }

    order.status = nextStatus;
    saveStore(store);
    res.json({
      order,
      products: store.products,
      analytics: computeAnalytics(store),
    });
  });

  // Hero Slider Manager
  app.put('/api/admin/hero-slides', requireAdmin, (req, res) => {
    const rawSlides: unknown[] = Array.isArray(req.body?.heroSlides) ? req.body.heroSlides : [];
    if (rawSlides.length === 0) {
      res.status(400).json({ error: 'At least one hero slide is required.' });
      return;
    }
    const sanitized: HeroSlide[] = rawSlides
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s: Record<string, unknown>, idx: number) => ({
        id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `slide-${idx + 1}`,
        kicker: typeof s.kicker === 'string' ? s.kicker.trim() : 'THE FRAGRANCE EDIT',
        kickerBn: typeof s.kickerBn === 'string' ? s.kickerBn.trim() : 'দ্য ফ্র্যাগ্র্যান্স এডিট',
        title: typeof s.title === 'string' && s.title.trim() ? s.title.trim() : 'Khushboo Collection',
        titleBn: typeof s.titleBn === 'string' ? s.titleBn.trim() : 'খুশবু কালেকশন',
        subtitle: typeof s.subtitle === 'string' ? s.subtitle.trim() : '',
        subtitleBn: typeof s.subtitleBn === 'string' ? s.subtitleBn.trim() : '',
        ctaLabel: typeof s.ctaLabel === 'string' && s.ctaLabel.trim() ? s.ctaLabel.trim() : 'Shop Now',
        ctaLabelBn: typeof s.ctaLabelBn === 'string' ? s.ctaLabelBn.trim() : 'এখনই কিনুন',
        targetProductId: typeof s.targetProductId === 'string' ? s.targetProductId.trim() : 'the-creation',
        image: isSafeMediaUrl(s.image) || '/images/hero-creation.jpg',
        bgColor: typeof s.bgColor === 'string' && s.bgColor.trim() ? s.bgColor.trim() : undefined,
        hideTextOverlay: Boolean(s.hideTextOverlay),
      }));

    const store = ensureStore();
    store.heroSlides = sanitized;
    saveStore(store);
    res.json({ heroSlides: store.heroSlides });
  });

  // Multi-Campaign Manager (and backward-compatible single campaign route)
  const sanitizeCampaignList = (
    rawList: unknown[],
    store: StoreData
  ): CampaignConfig[] => {
    const validProductSet = new Set(store.products.map((p) => p.id));
    const seenSlugs = new Set<string>();
    const results: CampaignConfig[] = [];

    for (let idx = 0; idx < rawList.length; idx++) {
      const item = rawList[idx];
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      const navLabel =
        typeof c.navLabel === 'string' && c.navLabel.trim()
          ? c.navLabel.trim()
          : 'Campaign Sale';
      const title =
        typeof c.title === 'string' && c.title.trim() ? c.title.trim() : navLabel;
      const rawSlug = slugify(
        typeof c.slug === 'string' && c.slug.trim() ? c.slug.trim() : navLabel
      );
      let uniqueSlug = rawSlug || `campaign-${idx + 1}`;
      let suffix = 2;
      while (seenSlugs.has(uniqueSlug)) {
        uniqueSlug = `${rawSlug || 'campaign'}-${suffix++}`;
      }
      seenSlugs.add(uniqueSlug);

      const rawSlides: unknown[] = Array.isArray(c.slides) ? c.slides : [];
      const slides: HeroSlide[] = rawSlides
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s: Record<string, unknown>, sIdx: number) => ({
          id:
            typeof s.id === 'string' && s.id.trim()
              ? s.id.trim()
              : `camp-${uniqueSlug}-slide-${sIdx + 1}`,
          kicker: typeof s.kicker === 'string' ? s.kicker.trim() : 'CAMPAIGN',
          kickerBn: typeof s.kickerBn === 'string' ? s.kickerBn.trim() : 'ক্যাম্পেইন',
          title:
            typeof s.title === 'string' && s.title.trim() ? s.title.trim() : title,
          titleBn:
            typeof s.titleBn === 'string' ? s.titleBn.trim() : 'বিশেষ অফার',
          subtitle: typeof s.subtitle === 'string' ? s.subtitle.trim() : '',
          subtitleBn: typeof s.subtitleBn === 'string' ? s.subtitleBn.trim() : '',
          ctaLabel:
            typeof s.ctaLabel === 'string' && s.ctaLabel.trim()
              ? s.ctaLabel.trim()
              : 'Explore',
          ctaLabelBn: typeof s.ctaLabelBn === 'string' ? s.ctaLabelBn.trim() : 'দেখুন',
          targetProductId:
            typeof s.targetProductId === 'string' ? s.targetProductId.trim() : '',
          image: isSafeMediaUrl(s.image) || '/images/hero-creation.jpg',
          bgColor:
            typeof s.bgColor === 'string' && s.bgColor.trim()
              ? s.bgColor.trim()
              : undefined,
          hideTextOverlay: Boolean(s.hideTextOverlay),
        }));

      const productIds = Array.isArray(c.productIds)
        ? Array.from(
            new Set(c.productIds.map((id) => String(id)).filter((id) => validProductSet.has(id)))
          )
        : [];

      results.push({
        id:
          typeof c.id === 'string' && c.id.trim() ? c.id.trim() : uniqueSlug,
        slug: uniqueSlug,
        enabled: Boolean(c.enabled),
        navLabel,
        navLabelBn:
          typeof c.navLabelBn === 'string' && c.navLabelBn.trim()
            ? c.navLabelBn.trim()
            : navLabel,
        title,
        titleBn:
          typeof c.titleBn === 'string' && c.titleBn.trim()
            ? c.titleBn.trim()
            : title,
        subtitle: typeof c.subtitle === 'string' ? c.subtitle.trim() : '',
        subtitleBn: typeof c.subtitleBn === 'string' ? c.subtitleBn.trim() : '',
        slides:
          slides.length > 0 ? slides : cloneDefault(DEFAULT_CAMPAIGN.slides),
        productIds,
      });
    }
    return results;
  };

  app.put('/api/admin/campaigns', requireAdmin, (req, res) => {
    const rawList = Array.isArray(req.body?.campaigns) ? req.body.campaigns : null;
    if (!rawList) {
      res.status(400).json({ error: 'Invalid campaigns list.' });
      return;
    }
    const store = ensureStore();
    const nextCampaigns = sanitizeCampaignList(rawList, store);
    store.campaigns = nextCampaigns;
    store.campaign =
      nextCampaigns.find((c) => c.enabled) ||
      nextCampaigns[0] ||
      cloneDefault(DEFAULT_CAMPAIGN);
    saveStore(store);
    res.json({ campaigns: store.campaigns, campaign: store.campaign });
  });

  app.put('/api/admin/campaign', requireAdmin, (req, res) => {
    const raw = req.body?.campaign;
    if (!raw || typeof raw !== 'object') {
      res.status(400).json({ error: 'Invalid campaign configuration.' });
      return;
    }
    const store = ensureStore();
    const [sanitized] = sanitizeCampaignList([raw], store);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid campaign configuration.' });
      return;
    }
    const idx = store.campaigns.findIndex(
      (c) => c.id === sanitized.id || c.slug === sanitized.slug
    );
    if (idx >= 0) {
      store.campaigns[idx] = sanitized;
    } else {
      store.campaigns.unshift(sanitized);
    }
    store.campaign = sanitized;
    saveStore(store);
    res.json({ campaign: sanitized, campaigns: store.campaigns });
  });

  // Upcoming Releases & Banner Visibility
  app.put('/api/admin/upcoming', requireAdmin, (req, res) => {
    const rawList: unknown[] | null = Array.isArray(req.body?.upcomingReleases)
      ? req.body.upcomingReleases
      : null;
    if (!rawList) {
      res.status(400).json({ error: 'Invalid upcoming releases list.' });
      return;
    }
    const store = ensureStore();
    store.upcomingReleases = rawList
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r: Record<string, unknown>, idx: number) => ({
        id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `upcoming-${idx + 1}`,
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : 'Upcoming Release',
        nameBn: typeof r.nameBn === 'string' ? r.nameBn.trim() : 'নতুন সুবাস',
        kicker: typeof r.kicker === 'string' ? r.kicker.trim() : 'COMING SOON',
        kickerBn: typeof r.kickerBn === 'string' ? r.kickerBn.trim() : 'শীঘ্রই আসছে',
        subtitle: typeof r.subtitle === 'string' ? r.subtitle.trim() : '',
        subtitleBn: typeof r.subtitleBn === 'string' ? r.subtitleBn.trim() : '',
        notes: typeof r.notes === 'string' ? r.notes.trim() : '',
        notesBn: typeof r.notesBn === 'string' ? r.notesBn.trim() : '',
        releaseWindow: typeof r.releaseWindow === 'string' ? r.releaseWindow.trim() : '',
        releaseWindowBn: typeof r.releaseWindowBn === 'string' ? r.releaseWindowBn.trim() : '',
        image: isSafeMediaUrl(r.image),
        customArt: r.customArt === 'white-oudh' && !isSafeMediaUrl(r.image) ? 'white-oudh' : undefined,
        visible: r.visible !== false,
      }));
    if (typeof req.body?.showUpcomingBanner === 'boolean') {
      store.siteSettings.showUpcomingBanner = req.body.showUpcomingBanner;
    }
    saveStore(store);
    res.json({
      upcomingReleases: store.upcomingReleases,
      siteSettings: store.siteSettings,
    });
  });

  // Testimonials & Lifestyle Media Manager
  app.put('/api/admin/testimonials', requireAdmin, (req, res) => {
    const rawItems: unknown[] | null = Array.isArray(req.body?.testimonials)
      ? req.body.testimonials
      : null;
    if (!rawItems) {
      res.status(400).json({ error: 'Invalid testimonials payload.' });
      return;
    }
    const store = ensureStore();
    const existingById = new Map(store.testimonials.map((item) => [item.id, item]));
    store.testimonials = rawItems
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t: Record<string, unknown>, idx: number) => {
        const pid = typeof t.productId === 'string' ? t.productId.trim() : 'ar-rizq';
        const linked = store.products.find((p) => p.id === pid);
        const id = typeof t.id === 'string' && t.id.trim() ? t.id.trim() : `t-${idx + 1}`;
        const prev = existingById.get(id);
        const rawStatus = typeof t.status === 'string' ? t.status : prev?.status;
        const status: 'pending' | 'approved' | 'rejected' =
          rawStatus === 'pending' || rawStatus === 'rejected' || rawStatus === 'approved'
            ? rawStatus
            : 'approved';
        const ratingRaw = Number(t.rating ?? prev?.rating);
        const rating =
          Number.isInteger(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : undefined;
        const source: 'admin' | 'customer' =
          t.source === 'customer' || prev?.source === 'customer' ? 'customer' : 'admin';

        return {
          id,
          quote: typeof t.quote === 'string' ? t.quote.trim() : '',
          quoteBn: typeof t.quoteBn === 'string' ? t.quoteBn.trim() : '',
          author: typeof t.author === 'string' ? t.author.trim() : 'Collector',
          city: typeof t.city === 'string' ? t.city.trim() : 'Dhaka',
          cityBn: typeof t.cityBn === 'string' ? t.cityBn.trim() : 'ঢাকা',
          productId: pid,
          productName:
            typeof t.productName === 'string' && t.productName.trim()
              ? t.productName.trim()
              : linked?.name || 'Khushboo',
          productNameBn:
            typeof t.productNameBn === 'string' && t.productNameBn.trim()
              ? t.productNameBn.trim()
              : linked?.nameBn || 'খুশবু',
          productImage: isSafeMediaUrl(t.productImage) || linked?.image || '/images/ar-rizq.jpg',
          featured: status === 'approved' ? Boolean(t.featured) : false,
          rating,
          status,
          source,
          userId: typeof t.userId === 'string' ? t.userId : prev?.userId,
          createdAt: typeof t.createdAt === 'string' ? t.createdAt : prev?.createdAt,
        };
      });

    if (req.body?.testimonialsMeta && typeof req.body.testimonialsMeta === 'object') {
      const m = req.body.testimonialsMeta as Record<string, unknown>;
      store.testimonialsMeta = {
        lifestyleImage: isSafeMediaUrl(m.lifestyleImage) || store.testimonialsMeta.lifestyleImage,
        lifestyleProductId:
          typeof m.lifestyleProductId === 'string' && m.lifestyleProductId.trim()
            ? m.lifestyleProductId.trim()
            : store.testimonialsMeta.lifestyleProductId,
        lifestyleCtaLabel:
          typeof m.lifestyleCtaLabel === 'string'
            ? m.lifestyleCtaLabel.trim()
            : store.testimonialsMeta.lifestyleCtaLabel,
        lifestyleCtaLabelBn:
          typeof m.lifestyleCtaLabelBn === 'string'
            ? m.lifestyleCtaLabelBn.trim()
            : store.testimonialsMeta.lifestyleCtaLabelBn,
        lifestyleReelLabel:
          typeof m.lifestyleReelLabel === 'string'
            ? m.lifestyleReelLabel.trim()
            : store.testimonialsMeta.lifestyleReelLabel,
        lifestyleReelLabelBn:
          typeof m.lifestyleReelLabelBn === 'string'
            ? m.lifestyleReelLabelBn.trim()
            : store.testimonialsMeta.lifestyleReelLabelBn,
        spotlightTitle:
          typeof m.spotlightTitle === 'string'
            ? m.spotlightTitle.trim()
            : store.testimonialsMeta.spotlightTitle,
        spotlightTitleBn:
          typeof m.spotlightTitleBn === 'string'
            ? m.spotlightTitleBn.trim()
            : store.testimonialsMeta.spotlightTitleBn,
        spotlightDescription:
          typeof m.spotlightDescription === 'string'
            ? m.spotlightDescription.trim()
            : store.testimonialsMeta.spotlightDescription,
        spotlightDescriptionBn:
          typeof m.spotlightDescriptionBn === 'string'
            ? m.spotlightDescriptionBn.trim()
            : store.testimonialsMeta.spotlightDescriptionBn,
      };
    }

    saveStore(store);
    res.json({
      testimonials: store.testimonials,
      testimonialsMeta: store.testimonialsMeta,
    });
  });

  // One-click Admin Moderation for Customer-Submitted Reviews
  app.patch('/api/admin/testimonials/:id/moderate', requireAdmin, (req, res) => {
    const id = String(req.params.id || '').trim();
    const action = typeof req.body?.action === 'string' ? req.body.action : '';
    if (action !== 'approve' && action !== 'reject' && action !== 'feature' && action !== 'delete') {
      res.status(400).json({ error: 'Invalid moderation action.' });
      return;
    }

    const store = ensureStore();
    const idx = store.testimonials.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    if (action === 'delete') {
      store.testimonials.splice(idx, 1);
    } else if (action === 'approve') {
      store.testimonials[idx] = { ...store.testimonials[idx], status: 'approved' };
    } else if (action === 'reject') {
      store.testimonials[idx] = {
        ...store.testimonials[idx],
        status: 'rejected',
        featured: false,
      };
    } else if (action === 'feature') {
      store.testimonials = store.testimonials.map((t, i) =>
        i === idx ? { ...t, status: 'approved', featured: true } : { ...t, featured: false }
      );
    }

    saveStore(store);
    res.json({ testimonials: store.testimonials });
  });

  // Categories & Site Settings Manager (Dynamic Creation & Deletion)
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const store = ensureStore();

    if (Array.isArray(req.body?.categories) && req.body.categories.length > 0) {
      const rawCats: unknown[] = req.body.categories;
      const seenIds = new Set<string>();
      const nextCategories: CategoryCard[] = [];
      for (const item of rawCats) {
        if (!item || typeof item !== 'object') continue;
        const c = item as Record<string, unknown>;
        const label =
          typeof c.label === 'string' && c.label.trim() ? c.label.trim() : 'Collection';
        const baseSlug = slugify(
          typeof c.id === 'string' && c.id.trim() ? c.id.trim() : label
        );
        if (!baseSlug) continue;
        let uniqueId = baseSlug;
        let suffix = 2;
        while (seenIds.has(uniqueId)) {
          uniqueId = `${baseSlug}-${suffix++}`;
        }
        seenIds.add(uniqueId);
        nextCategories.push({
          id: uniqueId,
          label,
          labelBn:
            typeof c.labelBn === 'string' && c.labelBn.trim() ? c.labelBn.trim() : label,
          countText: typeof c.countText === 'string' ? c.countText.trim() : '',
          countTextBn: typeof c.countTextBn === 'string' ? c.countTextBn.trim() : '',
          image: isSafeMediaUrl(c.image) || '/images/cat-perfume.jpg',
        });
      }
      if (nextCategories.length > 0) {
        store.categories = nextCategories;
      }
    }

    if (req.body?.siteSettings && typeof req.body.siteSettings === 'object') {
      const s = req.body.siteSettings as Record<string, unknown>;
      const nextFacebookUrl = sanitizeSocialUrl(s.facebookUrl);
      const nextInstagramUrl = sanitizeSocialUrl(s.instagramUrl);
      const nextTiktokUrl = sanitizeSocialUrl(s.tiktokUrl);
      const nextPolicyPages =
        s.policyPages !== undefined || req.body?.policyPages !== undefined
          ? sanitizePolicyPagesInput(
              s.policyPages ?? req.body?.policyPages,
              store.siteSettings.policyPages || DEFAULT_POLICY_PAGES
            )
          : store.siteSettings.policyPages || DEFAULT_POLICY_PAGES;

      store.siteSettings = {
        whatsappNumber:
          typeof s.whatsappNumber === 'string' && s.whatsappNumber.trim()
            ? s.whatsappNumber.trim()
            : store.siteSettings.whatsappNumber,
        insideDhakaDeliveryFee: Number.isFinite(Number(s.insideDhakaDeliveryFee))
          ? Math.max(0, Math.round(Number(s.insideDhakaDeliveryFee)))
          : store.siteSettings.insideDhakaDeliveryFee,
        outsideDhakaDeliveryFee: Number.isFinite(Number(s.outsideDhakaDeliveryFee))
          ? Math.max(0, Math.round(Number(s.outsideDhakaDeliveryFee)))
          : store.siteSettings.outsideDhakaDeliveryFee,
        freeDeliveryThreshold: Number.isFinite(Number(s.freeDeliveryThreshold))
          ? Math.max(0, Math.round(Number(s.freeDeliveryThreshold)))
          : store.siteSettings.freeDeliveryThreshold,
        showUpcomingBanner:
          typeof s.showUpcomingBanner === 'boolean'
            ? s.showUpcomingBanner
            : store.siteSettings.showUpcomingBanner,
        address:
          typeof s.address === 'string' && s.address.trim()
            ? s.address.trim()
            : store.siteSettings.address,
        email:
          typeof s.email === 'string' && s.email.trim()
            ? s.email.trim()
            : store.siteSettings.email,
        phoneDisplay:
          typeof s.phoneDisplay === 'string' && s.phoneDisplay.trim()
            ? s.phoneDisplay.trim()
            : store.siteSettings.phoneDisplay,
        slogan:
          typeof s.slogan === 'string' && s.slogan.trim()
            ? s.slogan.trim()
            : store.siteSettings.slogan,
        sloganBn:
          typeof s.sloganBn === 'string' && s.sloganBn.trim()
            ? s.sloganBn.trim()
            : store.siteSettings.sloganBn,
        facebookUrl:
          nextFacebookUrl !== undefined
            ? nextFacebookUrl
            : store.siteSettings.facebookUrl ?? '',
        instagramUrl:
          nextInstagramUrl !== undefined
            ? nextInstagramUrl
            : store.siteSettings.instagramUrl ?? '',
        tiktokUrl:
          nextTiktokUrl !== undefined
            ? nextTiktokUrl
            : store.siteSettings.tiktokUrl ?? '',
        policyPages: nextPolicyPages,
        metaPixelId:
          typeof s.metaPixelId === 'string'
            ? s.metaPixelId.trim().replace(/[^0-9]/g, '')
            : store.siteSettings.metaPixelId || '',
        metaCapiAccessToken:
          typeof s.metaCapiAccessToken === 'string'
            ? s.metaCapiAccessToken.trim()
            : store.siteSettings.metaCapiAccessToken || '',
        metaTestEventCode:
          typeof s.metaTestEventCode === 'string'
            ? s.metaTestEventCode.trim()
            : store.siteSettings.metaTestEventCode || '',
      };
    } else if (req.body?.policyPages && typeof req.body.policyPages === 'object') {
      store.siteSettings = {
        ...store.siteSettings,
        policyPages: sanitizePolicyPagesInput(
          req.body.policyPages,
          store.siteSettings.policyPages || DEFAULT_POLICY_PAGES
        ),
      };
    }

    saveStore(store);
    res.json({
      categories: store.categories,
      siteSettings: store.siteSettings,
    });
  });

  // Coupons & Promo Codes CRUD
  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const parsed = sanitizeCouponInput(req.body);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    const store = ensureStore();
    if (store.coupons.some((c) => c.code.toUpperCase() === parsed.coupon.code)) {
      res.status(400).json({ error: `Promo code ${parsed.coupon.code} already exists.` });
      return;
    }
    store.coupons.unshift(parsed.coupon);
    saveStore(store);
    res.status(201).json({ coupon: parsed.coupon, coupons: store.coupons });
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const existing = store.coupons[idx];
    const parsed = sanitizeCouponInput(req.body, existing);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }
    if (
      store.coupons.some(
        (c, i) => i !== idx && c.code.toUpperCase() === parsed.coupon.code
      )
    ) {
      res.status(400).json({ error: `Another promo code already uses ${parsed.coupon.code}.` });
      return;
    }
    store.coupons[idx] = parsed.coupon;
    saveStore(store);
    res.json({ coupon: parsed.coupon, coupons: store.coupons });
  });

  app.patch('/api/admin/coupons/:id/toggle', requireAdmin, (req, res) => {
    const store = ensureStore();
    const coupon = store.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    coupon.active = typeof req.body?.active === 'boolean' ? req.body.active : !coupon.active;
    saveStore(store);
    res.json({ coupon, coupons: store.coupons });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const store = ensureStore();
    const idx = store.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    store.coupons.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true, coupons: store.coupons });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Khushboo storefront server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
