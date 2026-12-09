import { Pool, type PoolClient } from 'pg';
import {
  DEFAULT_CAMPAIGN,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
  DEFAULT_COUPONS,
  DEFAULT_SCENT_FAMILIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS_META,
  HERO_SLIDES,
  PRODUCTS,
  TESTIMONIALS,
  UPCOMING_RELEASES,
} from '../data/catalog.ts';
import type {
  CampaignConfig,
  CategoryCard,
  Coupon,
  CustomerInquiry,
  HeroSlide,
  OrderItemReceipt,
  OrderRecord,
  OrderStatus,
  Product,
  ProductSizeOption,
  SavedDeliveryAddress,
  ScentFamilyItem,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
  UpcomingRelease,
} from '../types/khushboo.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  savedAddress?: SavedDeliveryAddress;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface AdminCredential {
  hash: string;
  salt: string;
  claimedAt: string;
}

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required.');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').replace(/^88/, '');
}

const SCHEMA_SQL = `
CREATE SEQUENCE IF NOT EXISTS order_seq START 1042;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  saved_address JSONB,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wishlists (
  owner_key TEXT NOT NULL,
  product_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (owner_key, product_id)
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  inspired_by TEXT NOT NULL DEFAULT '',
  inspired_by_bn TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  scent_family TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  notes_bn TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  description_bn TEXT NOT NULL DEFAULT '',
  top_notes TEXT[] NOT NULL DEFAULT '{}',
  heart_notes TEXT[] NOT NULL DEFAULT '{}',
  base_notes TEXT[] NOT NULL DEFAULT '{}',
  longevity TEXT NOT NULL DEFAULT '',
  longevity_bn TEXT NOT NULL DEFAULT '',
  projection TEXT NOT NULL DEFAULT '',
  projection_bn TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  images TEXT[] NOT NULL DEFAULT '{}',
  custom_art TEXT,
  badge TEXT,
  badge_bn TEXT,
  discount_percent NUMERIC,
  discount_type TEXT,
  discount_value NUMERIC,
  is_free_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  default_size_index INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_sizes (
  id SERIAL PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  label TEXT NOT NULL,
  label_bn TEXT NOT NULL,
  price NUMERIC NOT NULL,
  original_price NUMERIC,
  bottle_scale NUMERIC NOT NULL DEFAULT 1,
  vessel_subtitle TEXT NOT NULL DEFAULT '',
  vessel_subtitle_bn TEXT NOT NULL DEFAULT '',
  image TEXT,
  images TEXT[],
  stock INTEGER NOT NULL DEFAULT 0,
  sold INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  order_number TEXT PRIMARY KEY,
  invoice_number TEXT,
  invoice_generated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  zone TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  subtotal NUMERIC NOT NULL,
  discount_total NUMERIC,
  coupon_code TEXT,
  coupon_discount NUMERIC,
  delivery_fee NUMERIC NOT NULL,
  free_delivery_applied BOOLEAN NOT NULL DEFAULT FALSE,
  total NUMERIC NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  stock_deducted BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL REFERENCES orders(order_number) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  size_label TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price NUMERIC NOT NULL,
  original_unit_price NUMERIC,
  line_total NUMERIC NOT NULL,
  image TEXT NOT NULL,
  is_free_delivery BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL,
  discount_value NUMERIC NOT NULL,
  max_discount_amount NUMERIC,
  min_order_amount NUMERIC NOT NULL DEFAULT 0,
  expiry_date TEXT,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  quote TEXT NOT NULL,
  quote_bn TEXT NOT NULL,
  author TEXT NOT NULL,
  city TEXT NOT NULL,
  city_bn TEXT NOT NULL,
  product_name TEXT NOT NULL,
  product_name_bn TEXT NOT NULL,
  product_id TEXT NOT NULL,
  product_image TEXT NOT NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  rating NUMERIC NOT NULL DEFAULT 5,
  status TEXT NOT NULL DEFAULT 'approved',
  source TEXT NOT NULL DEFAULT 'admin',
  user_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  label_bn TEXT NOT NULL,
  count_text TEXT NOT NULL,
  count_text_bn TEXT NOT NULL,
  image TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scent_families (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS hero_slides (
  id TEXT PRIMARY KEY,
  kicker TEXT NOT NULL,
  kicker_bn TEXT NOT NULL,
  title TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  subtitle_bn TEXT NOT NULL,
  cta_label TEXT NOT NULL,
  cta_label_bn TEXT NOT NULL,
  target_product_id TEXT NOT NULL,
  image TEXT NOT NULL,
  bg_color TEXT,
  hide_text_overlay BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS upcoming_releases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  kicker TEXT NOT NULL,
  kicker_bn TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  subtitle_bn TEXT NOT NULL,
  notes TEXT NOT NULL,
  notes_bn TEXT NOT NULL,
  release_window TEXT NOT NULL,
  release_window_bn TEXT NOT NULL,
  image TEXT,
  custom_art TEXT,
  visible BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  nav_label TEXT NOT NULL,
  nav_label_bn TEXT NOT NULL,
  title TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  subtitle_bn TEXT NOT NULL,
  slides JSONB NOT NULL DEFAULT '[]',
  product_ids TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS upcoming_notifications (
  email TEXT NOT NULL,
  release_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (email, release_id)
);

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
`;

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await fn(client);
    await client.query('COMMIT');
    return res;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initDb(normalizeProduct: (p: Product) => Product): Promise<void> {
  await pool.query(SCHEMA_SQL);

  const { rows: seededRows } = await pool.query<{ value: boolean }>(
    "SELECT value FROM app_config WHERE key = 'seeded'"
  );
  if (seededRows.length > 0) return;

  await withTransaction(async (client) => {
    const products = PRODUCTS.map(normalizeProduct);
    for (let i = 0; i < products.length; i++) {
      await insertProductTx(client, products[i], i);
    }

    for (let i = 0; i < HERO_SLIDES.length; i++) {
      const s = HERO_SLIDES[i];
      await client.query(
        `INSERT INTO hero_slides (id, kicker, kicker_bn, title, title_bn, subtitle, subtitle_bn, cta_label, cta_label_bn, target_product_id, image, bg_color, hide_text_overlay, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING`,
        [
          s.id, s.kicker, s.kickerBn, s.title, s.titleBn, s.subtitle, s.subtitleBn,
          s.ctaLabel, s.ctaLabelBn, s.targetProductId, s.image, s.bgColor ?? null,
          Boolean(s.hideTextOverlay), i,
        ]
      );
    }

    for (let i = 0; i < UPCOMING_RELEASES.length; i++) {
      const r = UPCOMING_RELEASES[i];
      await client.query(
        `INSERT INTO upcoming_releases (id, name, name_bn, kicker, kicker_bn, subtitle, subtitle_bn, notes, notes_bn, release_window, release_window_bn, image, custom_art, visible, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT (id) DO NOTHING`,
        [
          r.id, r.name, r.nameBn, r.kicker, r.kickerBn, r.subtitle, r.subtitleBn,
          r.notes, r.notesBn, r.releaseWindow, r.releaseWindowBn, r.image ?? null,
          r.customArt ?? null, r.visible !== false, i,
        ]
      );
    }

    for (let i = 0; i < TESTIMONIALS.length; i++) {
      const t = TESTIMONIALS[i];
      await client.query(
        `INSERT INTO testimonials (id, quote, quote_bn, author, city, city_bn, product_name, product_name_bn, product_id, product_image, featured, rating, status, source, user_id, created_at, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT (id) DO NOTHING`,
        [
          t.id, t.quote, t.quoteBn, t.author, t.city, t.cityBn,
          t.productName, t.productNameBn, t.productId, t.productImage,
          Boolean(t.featured), t.rating ?? 5, t.status ?? 'approved', t.source ?? 'admin',
          t.userId ?? null, t.createdAt ? new Date(t.createdAt) : new Date(), i,
        ]
      );
    }

    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const c = DEFAULT_CATEGORIES[i];
      await client.query(
        `INSERT INTO categories (id, label, label_bn, count_text, count_text_bn, image, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
        [c.id, c.label, c.labelBn, c.countText, c.countTextBn, c.image, i]
      );
    }

    for (let i = 0; i < DEFAULT_SCENT_FAMILIES.length; i++) {
      const sf = DEFAULT_SCENT_FAMILIES[i];
      await client.query(
        `INSERT INTO scent_families (id, name, name_bn, sort_order)
         VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`,
        [sf.id, sf.name, sf.nameBn, i]
      );
    }

    const campaigns = DEFAULT_CAMPAIGNS.length > 0 ? DEFAULT_CAMPAIGNS : [DEFAULT_CAMPAIGN];
    for (let i = 0; i < campaigns.length; i++) {
      const camp = campaigns[i];
      await client.query(
        `INSERT INTO campaigns (id, slug, enabled, nav_label, nav_label_bn, title, title_bn, subtitle, subtitle_bn, slides, product_ids, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
        [
          camp.id, camp.slug, Boolean(camp.enabled), camp.navLabel, camp.navLabelBn,
          camp.title, camp.titleBn, camp.subtitle, camp.subtitleBn,
          JSON.stringify(camp.slides), camp.productIds, i,
        ]
      );
    }

    for (const c of DEFAULT_COUPONS) {
      await client.query(
        `INSERT INTO coupons (id, code, discount_type, discount_value, max_discount_amount, min_order_amount, expiry_date, max_uses, used_count, active, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`,
        [
          c.id, c.code, c.discountType, c.discountValue, c.maxDiscountAmount ?? null,
          c.minOrderAmount, c.expiryDate ?? null, c.maxUses ?? null, c.usedCount,
          c.active, new Date(c.createdAt),
        ]
      );
    }

    await client.query(
      `INSERT INTO app_config (key, value) VALUES ($1,$2),($3,$4),($5,$6) ON CONFLICT (key) DO NOTHING`,
      [
        'siteSettings', JSON.stringify(DEFAULT_SITE_SETTINGS),
        'testimonialsMeta', JSON.stringify(DEFAULT_TESTIMONIALS_META),
        'seeded', JSON.stringify(true),
      ]
    );
  });
}

async function insertProductTx(client: PoolClient, p: Product, sortOrder: number): Promise<void> {
  await client.query(
    `INSERT INTO products (
      id, slug, name, name_bn, inspired_by, inspired_by_bn, category, scent_family,
      notes, notes_bn, description, description_bn, top_notes, heart_notes, base_notes,
      longevity, longevity_bn, projection, projection_bn, image, images, custom_art,
      badge, badge_bn, discount_percent, discount_type, discount_value,
      is_free_delivery, is_new_arrival, is_bestseller, is_featured, default_size_index, sort_order
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,
      $23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33
    )
    ON CONFLICT (id) DO UPDATE SET
      slug=EXCLUDED.slug, name=EXCLUDED.name, name_bn=EXCLUDED.name_bn,
      inspired_by=EXCLUDED.inspired_by, inspired_by_bn=EXCLUDED.inspired_by_bn,
      category=EXCLUDED.category, scent_family=EXCLUDED.scent_family,
      notes=EXCLUDED.notes, notes_bn=EXCLUDED.notes_bn,
      description=EXCLUDED.description, description_bn=EXCLUDED.description_bn,
      top_notes=EXCLUDED.top_notes, heart_notes=EXCLUDED.heart_notes, base_notes=EXCLUDED.base_notes,
      longevity=EXCLUDED.longevity, longevity_bn=EXCLUDED.longevity_bn,
      projection=EXCLUDED.projection, projection_bn=EXCLUDED.projection_bn,
      image=EXCLUDED.image, images=EXCLUDED.images, custom_art=EXCLUDED.custom_art,
      badge=EXCLUDED.badge, badge_bn=EXCLUDED.badge_bn,
      discount_percent=EXCLUDED.discount_percent, discount_type=EXCLUDED.discount_type,
      discount_value=EXCLUDED.discount_value, is_free_delivery=EXCLUDED.is_free_delivery,
      is_new_arrival=EXCLUDED.is_new_arrival, is_bestseller=EXCLUDED.is_bestseller,
      is_featured=EXCLUDED.is_featured, default_size_index=EXCLUDED.default_size_index`,
    [
      p.id, p.slug, p.name, p.nameBn, p.inspiredBy, p.inspiredByBn, p.category, p.scentFamily,
      p.notes, p.notesBn, p.description, p.descriptionBn, p.topNotes, p.heartNotes, p.baseNotes,
      p.longevity, p.longevityBn, p.projection, p.projectionBn, p.image, p.images ?? [],
      p.customArt ?? null, p.badge ?? null, p.badgeBn ?? null, p.discountPercent ?? null,
      p.discountType ?? null, p.discountValue ?? null, Boolean(p.isFreeDelivery),
      Boolean(p.isNewArrival), Boolean(p.isBestseller), Boolean(p.isFeatured),
      p.defaultSizeIndex ?? 0, sortOrder,
    ]
  );

  await client.query('DELETE FROM product_sizes WHERE product_id = $1', [p.id]);
  for (let i = 0; i < p.sizes.length; i++) {
    const s = p.sizes[i];
    await client.query(
      `INSERT INTO product_sizes (
        product_id, sort_order, label, label_bn, price, original_price, bottle_scale,
        vessel_subtitle, vessel_subtitle_bn, image, images, stock, sold
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        p.id, i, s.label, s.labelBn, s.price, s.originalPrice ?? null, s.bottleScale,
        s.vesselSubtitle, s.vesselSubtitleBn, s.image ?? null, s.images ?? null,
        s.stock ?? 0, s.sold ?? 0,
      ]
    );
  }
}

function mapProductRow(row: Record<string, any>, sizes: ProductSizeOption[]): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameBn: row.name_bn,
    inspiredBy: row.inspired_by,
    inspiredByBn: row.inspired_by_bn,
    category: row.category,
    scentFamily: row.scent_family,
    notes: row.notes,
    notesBn: row.notes_bn,
    description: row.description,
    descriptionBn: row.description_bn,
    topNotes: row.top_notes || [],
    heartNotes: row.heart_notes || [],
    baseNotes: row.base_notes || [],
    longevity: row.longevity,
    longevityBn: row.longevity_bn,
    projection: row.projection,
    projectionBn: row.projection_bn,
    image: row.image,
    images: row.images?.length ? row.images : undefined,
    customArt: row.custom_art ?? undefined,
    badge: row.badge ?? undefined,
    badgeBn: row.badge_bn ?? undefined,
    discountPercent: row.discount_percent !== null ? Number(row.discount_percent) : undefined,
    discountType: row.discount_type ?? undefined,
    discountValue: row.discount_value !== null ? Number(row.discount_value) : undefined,
    isFreeDelivery: Boolean(row.is_free_delivery),
    rating: 0,
    reviewCount: 0,
    isNewArrival: Boolean(row.is_new_arrival),
    isBestseller: Boolean(row.is_bestseller),
    isFeatured: Boolean(row.is_featured),
    sizes,
    defaultSizeIndex: Number(row.default_size_index ?? 0),
  };
}

function mapSizeRow(row: Record<string, any>): ProductSizeOption {
  return {
    label: row.label,
    labelBn: row.label_bn,
    price: Number(row.price),
    originalPrice: row.original_price !== null ? Number(row.original_price) : undefined,
    bottleScale: Number(row.bottle_scale),
    vesselSubtitle: row.vessel_subtitle,
    vesselSubtitleBn: row.vessel_subtitle_bn,
    image: row.image ?? undefined,
    images: row.images ?? undefined,
    stock: Number(row.stock ?? 0),
    sold: Number(row.sold ?? 0),
  };
}

export async function loadProducts(): Promise<Product[]> {
  const { rows: pRows } = await pool.query('SELECT * FROM products ORDER BY sort_order ASC, id ASC');
  const { rows: sRows } = await pool.query('SELECT * FROM product_sizes ORDER BY product_id, sort_order ASC');
  const sizesByProduct = new Map<string, ProductSizeOption[]>();
  for (const r of sRows) {
    const list = sizesByProduct.get(r.product_id) || [];
    list.push(mapSizeRow(r));
    sizesByProduct.set(r.product_id, list);
  }
  return pRows.map((r) => mapProductRow(r, sizesByProduct.get(r.id) || []));
}

export async function findProductByIdOrSlug(idOrSlug: string): Promise<Product | undefined> {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1 OR slug = $1 LIMIT 1', [idOrSlug]);
  if (!rows.length) return undefined;
  const { rows: sRows } = await pool.query(
    'SELECT * FROM product_sizes WHERE product_id = $1 ORDER BY sort_order ASC',
    [rows[0].id]
  );
  return mapProductRow(rows[0], sRows.map(mapSizeRow));
}

export async function upsertProduct(product: Product, prepend = false): Promise<void> {
  await withTransaction(async (client) => {
    let sortOrder = 0;
    if (prepend) {
      const { rows } = await client.query<{ min_sort: number | null }>(
        'SELECT MIN(sort_order) AS min_sort FROM products'
      );
      sortOrder = (rows[0]?.min_sort ?? 0) - 1;
    } else {
      const { rows } = await client.query<{ sort_order: number }>(
        'SELECT sort_order FROM products WHERE id = $1',
        [product.id]
      );
      sortOrder = rows[0]?.sort_order ?? 0;
    }
    await insertProductTx(client, product, sortOrder);
  });
}

export async function deleteProductById(id: string): Promise<boolean> {
  return withTransaction(async (client) => {
    const res = await client.query('DELETE FROM products WHERE id = $1', [id]);
    if ((res.rowCount ?? 0) === 0) return false;
    await client.query('UPDATE campaigns SET product_ids = array_remove(product_ids, $1)', [id]);
    return true;
  });
}

export async function resetAllProductDiscounts(): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(
      `UPDATE products SET discount_type = 'none', discount_value = 0, discount_percent = NULL`
    );
    await client.query(`UPDATE product_sizes SET original_price = NULL`);
  });
}

// Users
function mapUserRow(r: Record<string, any>): StoredUser {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone ?? undefined,
    savedAddress: r.saved_address ?? undefined,
    passwordHash: r.password_hash,
    passwordSalt: r.password_salt,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function findUserById(id: string): Promise<StoredUser | undefined> {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ? mapUserRow(rows[0]) : undefined;
}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  return rows[0] ? mapUserRow(rows[0]) : undefined;
}

export async function findUserByPhone(rawPhone: string): Promise<StoredUser | undefined> {
  const norm = normalizePhone(rawPhone);
  if (norm.length < 6) return undefined;
  const { rows } = await pool.query('SELECT * FROM users WHERE phone IS NOT NULL');
  const match = rows.find((r) => r.phone && normalizePhone(r.phone) === norm);
  return match ? mapUserRow(match) : undefined;
}

export async function createUser(user: StoredUser): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO users (id, name, email, phone, saved_address, password_hash, password_salt, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        user.id, user.name, user.email, user.phone ?? null,
        user.savedAddress ? JSON.stringify(user.savedAddress) : null,
        user.passwordHash, user.passwordSalt, new Date(user.createdAt),
      ]
    );
    await client.query(
      `UPDATE orders SET user_id = $1 WHERE user_id IS NULL AND LOWER(email) = $2`,
      [user.id, user.email.toLowerCase()]
    );
  });
}

export async function updateUserProfile(
  userId: string,
  name: string,
  phone: string | undefined,
  savedAddress: SavedDeliveryAddress | undefined
): Promise<StoredUser | undefined> {
  const { rows } = await pool.query(
    `UPDATE users SET name = $2, phone = $3, saved_address = $4 WHERE id = $1 RETURNING *`,
    [userId, name, phone ?? null, savedAddress ? JSON.stringify(savedAddress) : null]
  );
  return rows[0] ? mapUserRow(rows[0]) : undefined;
}

// Orders
function mapOrderRow(r: Record<string, any>, items: OrderItemReceipt[]): OrderRecord {
  return {
    orderNumber: r.order_number,
    invoiceNumber: r.invoice_number ?? undefined,
    invoiceGeneratedAt: r.invoice_generated_at ? new Date(r.invoice_generated_at).toISOString() : undefined,
    createdAt: new Date(r.created_at).toISOString(),
    status: r.status as OrderStatus,
    customerName: r.customer_name,
    phone: r.phone,
    email: r.email ?? undefined,
    address: r.address,
    city: r.city,
    zone: r.zone,
    paymentMethod: r.payment_method,
    items,
    subtotal: Number(r.subtotal),
    discountTotal: r.discount_total !== null ? Number(r.discount_total) : undefined,
    couponCode: r.coupon_code ?? undefined,
    couponDiscount: r.coupon_discount !== null ? Number(r.coupon_discount) : undefined,
    deliveryFee: Number(r.delivery_fee),
    freeDeliveryApplied: Boolean(r.free_delivery_applied),
    total: Number(r.total),
    userId: r.user_id ?? undefined,
    stockDeducted: Boolean(r.stock_deducted),
  };
}

function mapOrderItemRow(r: Record<string, any>): OrderItemReceipt {
  return {
    productId: r.product_id,
    name: r.name,
    nameBn: r.name_bn,
    sizeLabel: r.size_label,
    quantity: Number(r.quantity),
    unitPrice: Number(r.unit_price),
    originalUnitPrice: r.original_unit_price !== null ? Number(r.original_unit_price) : undefined,
    lineTotal: Number(r.line_total),
    image: r.image,
    isFreeDelivery: Boolean(r.is_free_delivery),
  };
}

export async function loadOrders(): Promise<OrderRecord[]> {
  const { rows: oRows } = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
  const { rows: iRows } = await pool.query('SELECT * FROM order_items ORDER BY id ASC');
  const itemsByOrder = new Map<string, OrderItemReceipt[]>();
  for (const r of iRows) {
    const list = itemsByOrder.get(r.order_number) || [];
    list.push(mapOrderItemRow(r));
    itemsByOrder.set(r.order_number, list);
  }
  return oRows.map((r) => mapOrderRow(r, itemsByOrder.get(r.order_number) || []));
}

export async function findOrderByNumber(orderNumber: string): Promise<OrderRecord | undefined> {
  const { rows } = await pool.query(
    'SELECT * FROM orders WHERE UPPER(order_number) = UPPER($1) LIMIT 1',
    [orderNumber]
  );
  if (!rows.length) return undefined;
  const { rows: iRows } = await pool.query(
    'SELECT * FROM order_items WHERE order_number = $1 ORDER BY id ASC',
    [rows[0].order_number]
  );
  return mapOrderRow(rows[0], iRows.map(mapOrderItemRow));
}

export async function getOrdersForUser(userId: string, email: string): Promise<OrderRecord[]> {
  const { rows: oRows } = await pool.query(
    `SELECT * FROM orders WHERE user_id = $1 OR (user_id IS NULL AND LOWER(email) = $2) ORDER BY created_at DESC`,
    [userId, email.toLowerCase()]
  );
  if (!oRows.length) return [];
  const orderNums = oRows.map((r) => r.order_number);
  const { rows: iRows } = await pool.query(
    'SELECT * FROM order_items WHERE order_number = ANY($1) ORDER BY id ASC',
    [orderNums]
  );
  const itemsByOrder = new Map<string, OrderItemReceipt[]>();
  for (const r of iRows) {
    const list = itemsByOrder.get(r.order_number) || [];
    list.push(mapOrderItemRow(r));
    itemsByOrder.set(r.order_number, list);
  }
  return oRows.map((r) => mapOrderRow(r, itemsByOrder.get(r.order_number) || []));
}

export async function nextOrderNumber(client: PoolClient): Promise<string> {
  const { rows } = await client.query<{ seq: string }>("SELECT nextval('order_seq')::text AS seq");
  return `KHB-${rows[0].seq}`;
}

// Wishlists
export async function getWishlist(ownerKey: string): Promise<string[]> {
  const { rows } = await pool.query<{ product_id: string }>(
    'SELECT product_id FROM wishlists WHERE owner_key = $1 ORDER BY created_at ASC',
    [ownerKey]
  );
  return rows.map((r) => r.product_id);
}

export async function toggleWishlistItem(
  ownerKey: string,
  productId: string
): Promise<{ wishlist: string[]; wishlisted: boolean }> {
  const del = await pool.query(
    'DELETE FROM wishlists WHERE owner_key = $1 AND product_id = $2',
    [ownerKey, productId]
  );
  let wishlisted = false;
  if ((del.rowCount ?? 0) === 0) {
    await pool.query(
      'INSERT INTO wishlists (owner_key, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [ownerKey, productId]
    );
    wishlisted = true;
  }
  const wishlist = await getWishlist(ownerKey);
  return { wishlist, wishlisted };
}

// Coupons
function mapCouponRow(r: Record<string, any>): Coupon {
  return {
    id: r.id,
    code: r.code,
    discountType: r.discount_type,
    discountValue: Number(r.discount_value),
    maxDiscountAmount: r.max_discount_amount !== null ? Number(r.max_discount_amount) : undefined,
    minOrderAmount: Number(r.min_order_amount ?? 0),
    expiryDate: r.expiry_date ?? undefined,
    maxUses: r.max_uses !== null ? Number(r.max_uses) : undefined,
    usedCount: Number(r.used_count ?? 0),
    active: Boolean(r.active),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function loadCoupons(): Promise<Coupon[]> {
  const { rows } = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
  return rows.map(mapCouponRow);
}

export async function findCouponByCode(code: string): Promise<Coupon | undefined> {
  const { rows } = await pool.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
  return rows[0] ? mapCouponRow(rows[0]) : undefined;
}

export async function findCouponById(id: string): Promise<Coupon | undefined> {
  const { rows } = await pool.query('SELECT * FROM coupons WHERE id = $1 LIMIT 1', [id]);
  return rows[0] ? mapCouponRow(rows[0]) : undefined;
}

export async function upsertCoupon(c: Coupon): Promise<void> {
  await pool.query(
    `INSERT INTO coupons (id, code, discount_type, discount_value, max_discount_amount, min_order_amount, expiry_date, max_uses, used_count, active, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       code=EXCLUDED.code, discount_type=EXCLUDED.discount_type, discount_value=EXCLUDED.discount_value,
       max_discount_amount=EXCLUDED.max_discount_amount, min_order_amount=EXCLUDED.min_order_amount,
       expiry_date=EXCLUDED.expiry_date, max_uses=EXCLUDED.max_uses, used_count=EXCLUDED.used_count,
       active=EXCLUDED.active`,
    [
      c.id, c.code, c.discountType, c.discountValue, c.maxDiscountAmount ?? null,
      c.minOrderAmount, c.expiryDate ?? null, c.maxUses ?? null, c.usedCount,
      c.active, new Date(c.createdAt),
    ]
  );
}

export async function deleteCouponById(id: string): Promise<boolean> {
  const res = await pool.query('DELETE FROM coupons WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

// Testimonials
function mapTestimonialRow(r: Record<string, any>): Testimonial {
  return {
    id: r.id,
    quote: r.quote,
    quoteBn: r.quote_bn,
    author: r.author,
    city: r.city,
    cityBn: r.city_bn,
    productName: r.product_name,
    productNameBn: r.product_name_bn,
    productId: r.product_id,
    productImage: r.product_image,
    featured: Boolean(r.featured),
    rating: r.rating !== null ? Number(r.rating) : undefined,
    status: r.status,
    source: r.source,
    userId: r.user_id ?? undefined,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
  };
}

export async function loadTestimonials(): Promise<Testimonial[]> {
  const { rows } = await pool.query('SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC');
  return rows.map(mapTestimonialRow);
}

export async function loadTestimonialsByUser(userId: string): Promise<Testimonial[]> {
  const { rows } = await pool.query(
    'SELECT * FROM testimonials WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows.map(mapTestimonialRow);
}

export async function insertTestimonial(t: Testimonial): Promise<void> {
  const { rows } = await pool.query<{ min_sort: number | null }>(
    'SELECT MIN(sort_order) AS min_sort FROM testimonials'
  );
  const sortOrder = (rows[0]?.min_sort ?? 0) - 1;
  await pool.query(
    `INSERT INTO testimonials (id, quote, quote_bn, author, city, city_bn, product_name, product_name_bn, product_id, product_image, featured, rating, status, source, user_id, created_at, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [
      t.id, t.quote, t.quoteBn, t.author, t.city, t.cityBn,
      t.productName, t.productNameBn, t.productId, t.productImage,
      Boolean(t.featured), t.rating ?? 5, t.status ?? 'approved', t.source ?? 'customer',
      t.userId ?? null, t.createdAt ? new Date(t.createdAt) : new Date(), sortOrder,
    ]
  );
}

export async function replaceTestimonials(items: Testimonial[]): Promise<void> {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM testimonials');
    for (let i = 0; i < items.length; i++) {
      const t = items[i];
      await client.query(
        `INSERT INTO testimonials (id, quote, quote_bn, author, city, city_bn, product_name, product_name_bn, product_id, product_image, featured, rating, status, source, user_id, created_at, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [
          t.id, t.quote, t.quoteBn, t.author, t.city, t.cityBn,
          t.productName, t.productNameBn, t.productId, t.productImage,
          Boolean(t.featured), t.rating ?? 5, t.status ?? 'approved', t.source ?? 'admin',
          t.userId ?? null, t.createdAt ? new Date(t.createdAt) : new Date(), i,
        ]
      );
    }
  });
}

// Categories, Scent Families, Hero Slides, Upcoming, Campaigns
export async function loadCategories(): Promise<CategoryCard[]> {
  const { rows } = await pool.query('SELECT * FROM categories ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    labelBn: r.label_bn,
    countText: r.count_text,
    countTextBn: r.count_text_bn,
    image: r.image,
  }));
}

export async function replaceCategories(categories: CategoryCard[]): Promise<void> {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM categories');
    for (let i = 0; i < categories.length; i++) {
      const c = categories[i];
      await client.query(
        `INSERT INTO categories (id, label, label_bn, count_text, count_text_bn, image, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [c.id, c.label, c.labelBn, c.countText, c.countTextBn, c.image, i]
      );
    }
  });
}

export async function loadScentFamilies(): Promise<ScentFamilyItem[]> {
  const { rows } = await pool.query('SELECT * FROM scent_families ORDER BY sort_order ASC');
  return rows.map((r) => ({ id: r.id, name: r.name, nameBn: r.name_bn }));
}

export async function upsertScentFamily(sf: ScentFamilyItem): Promise<void> {
  const { rows } = await pool.query<{ max_sort: number | null }>('SELECT MAX(sort_order) AS max_sort FROM scent_families');
  const nextSort = (rows[0]?.max_sort ?? 0) + 1;
  await pool.query(
    `INSERT INTO scent_families (id, name, name_bn, sort_order) VALUES ($1,$2,$3,$4)
     ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, name_bn=EXCLUDED.name_bn`,
    [sf.id, sf.name, sf.nameBn, nextSort]
  );
}

export async function deleteScentFamilyById(id: string): Promise<boolean> {
  const res = await pool.query('DELETE FROM scent_families WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function loadHeroSlides(): Promise<HeroSlide[]> {
  const { rows } = await pool.query('SELECT * FROM hero_slides ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    kicker: r.kicker,
    kickerBn: r.kicker_bn,
    title: r.title,
    titleBn: r.title_bn,
    subtitle: r.subtitle,
    subtitleBn: r.subtitle_bn,
    ctaLabel: r.cta_label,
    ctaLabelBn: r.cta_label_bn,
    targetProductId: r.target_product_id,
    image: r.image,
    bgColor: r.bg_color ?? undefined,
    hideTextOverlay: Boolean(r.hide_text_overlay),
  }));
}

export async function replaceHeroSlides(slides: HeroSlide[]): Promise<void> {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM hero_slides');
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i];
      await client.query(
        `INSERT INTO hero_slides (id, kicker, kicker_bn, title, title_bn, subtitle, subtitle_bn, cta_label, cta_label_bn, target_product_id, image, bg_color, hide_text_overlay, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          s.id, s.kicker, s.kickerBn, s.title, s.titleBn, s.subtitle, s.subtitleBn,
          s.ctaLabel, s.ctaLabelBn, s.targetProductId, s.image, s.bgColor ?? null,
          Boolean(s.hideTextOverlay), i,
        ]
      );
    }
  });
}

export async function loadUpcomingReleases(): Promise<UpcomingRelease[]> {
  const { rows } = await pool.query('SELECT * FROM upcoming_releases ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    nameBn: r.name_bn,
    kicker: r.kicker,
    kickerBn: r.kicker_bn,
    subtitle: r.subtitle,
    subtitleBn: r.subtitle_bn,
    notes: r.notes,
    notesBn: r.notes_bn,
    releaseWindow: r.release_window,
    releaseWindowBn: r.release_window_bn,
    image: r.image ?? undefined,
    customArt: r.custom_art ?? undefined,
    visible: Boolean(r.visible),
  }));
}

export async function replaceUpcomingReleases(items: UpcomingRelease[]): Promise<void> {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM upcoming_releases');
    for (let i = 0; i < items.length; i++) {
      const r = items[i];
      await client.query(
        `INSERT INTO upcoming_releases (id, name, name_bn, kicker, kicker_bn, subtitle, subtitle_bn, notes, notes_bn, release_window, release_window_bn, image, custom_art, visible, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          r.id, r.name, r.nameBn, r.kicker, r.kickerBn, r.subtitle, r.subtitleBn,
          r.notes, r.notesBn, r.releaseWindow, r.releaseWindowBn, r.image ?? null,
          r.customArt ?? null, r.visible !== false, i,
        ]
      );
    }
  });
}

export async function loadCampaigns(): Promise<CampaignConfig[]> {
  const { rows } = await pool.query('SELECT * FROM campaigns ORDER BY sort_order ASC');
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    enabled: Boolean(r.enabled),
    navLabel: r.nav_label,
    navLabelBn: r.nav_label_bn,
    title: r.title,
    titleBn: r.title_bn,
    subtitle: r.subtitle,
    subtitleBn: r.subtitle_bn,
    slides: Array.isArray(r.slides) ? r.slides : [],
    productIds: r.product_ids || [],
  }));
}

export async function replaceCampaigns(campaigns: CampaignConfig[]): Promise<void> {
  await withTransaction(async (client) => {
    await client.query('DELETE FROM campaigns');
    for (let i = 0; i < campaigns.length; i++) {
      const c = campaigns[i];
      await client.query(
        `INSERT INTO campaigns (id, slug, enabled, nav_label, nav_label_bn, title, title_bn, subtitle, subtitle_bn, slides, product_ids, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          c.id, c.slug, Boolean(c.enabled), c.navLabel, c.navLabelBn,
          c.title, c.titleBn, c.subtitle, c.subtitleBn,
          JSON.stringify(c.slides), c.productIds, i,
        ]
      );
    }
  });
}

// Inquiries, Newsletter, Notifications
export async function loadInquiries(): Promise<CustomerInquiry[]> {
  const { rows } = await pool.query('SELECT * FROM inquiries ORDER BY created_at DESC');
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email ?? undefined,
    subject: r.subject,
    message: r.message,
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function insertInquiry(inq: CustomerInquiry): Promise<void> {
  await pool.query(
    `INSERT INTO inquiries (id, name, phone, email, subject, message, status, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [inq.id, inq.name, inq.phone, inq.email ?? null, inq.subject, inq.message, inq.status, new Date(inq.createdAt)]
  );
}

export async function updateInquiryStatus(id: string, status: 'unread' | 'resolved'): Promise<CustomerInquiry | undefined> {
  const { rows } = await pool.query(
    'UPDATE inquiries SET status = $2 WHERE id = $1 RETURNING *',
    [id, status]
  );
  if (!rows[0]) return undefined;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email ?? undefined,
    subject: r.subject,
    message: r.message,
    status: r.status,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function deleteInquiryById(id: string): Promise<boolean> {
  const res = await pool.query('DELETE FROM inquiries WHERE id = $1', [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function addNewsletterSubscriber(email: string): Promise<void> {
  await pool.query(
    'INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING',
    [email]
  );
}

export async function getNewsletterCount(): Promise<number> {
  const { rows } = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM newsletter_subscribers');
  return Number(rows[0]?.cnt ?? 0);
}

export async function addUpcomingNotification(email: string, releaseId: string): Promise<void> {
  await pool.query(
    'INSERT INTO upcoming_notifications (email, release_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [email, releaseId]
  );
}

export async function getWaitlistCount(): Promise<number> {
  const { rows } = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM upcoming_notifications');
  return Number(rows[0]?.cnt ?? 0);
}

// App Config (siteSettings, testimonialsMeta, adminCredential)
export async function getAppConfig<T>(key: string): Promise<T | undefined> {
  const { rows } = await pool.query<{ value: T }>('SELECT value FROM app_config WHERE key = $1', [key]);
  return rows[0]?.value;
}

export async function setAppConfig(key: string, value: unknown): Promise<void> {
  await pool.query(
    `INSERT INTO app_config (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, JSON.stringify(value)]
  );
}
