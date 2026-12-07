export type Language = 'en' | 'bn';

export type ProductCategory = string;

export type ScentFamily = string;

export type DiscountType = 'none' | 'percent' | 'flat';

export type CouponDiscountType = 'percent' | 'flat';

export interface Coupon {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  expiryDate?: string;
  maxUses?: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ProductSizeOption {
  label: string;
  labelBn: string;
  price: number;
  originalPrice?: number;
  bottleScale: number;
  vesselSubtitle: string;
  vesselSubtitleBn: string;
  image?: string;
  images?: string[];
  // Admin-only inventory metrics (stripped from public API responses)
  stock?: number;
  sold?: number;
  // Public-only availability boolean
  inStock?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  inspiredBy: string;
  inspiredByBn: string;
  category: ProductCategory;
  scentFamily: ScentFamily;
  notes: string;
  notesBn: string;
  description: string;
  descriptionBn: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  longevity: string;
  longevityBn: string;
  projection: string;
  projectionBn: string;
  image: string;
  images?: string[];
  customArt?: 'mind' | 'white-oudh';
  badge?: string;
  badgeBn?: string;
  discountPercent?: number;
  discountType?: DiscountType;
  discountValue?: number;
  isFreeDelivery?: boolean;
  rating: number;
  reviewCount: number;
  soldCount?: number;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  isFeatured?: boolean;
  sizes: ProductSizeOption[];
  defaultSizeIndex: number;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  kickerBn: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  ctaLabel: string;
  ctaLabelBn: string;
  targetProductId: string;
  image: string;
  bgColor?: string;
  hideTextOverlay?: boolean;
}

export interface UpcomingRelease {
  id: string;
  name: string;
  nameBn: string;
  kicker: string;
  kickerBn: string;
  subtitle: string;
  subtitleBn: string;
  notes: string;
  notesBn: string;
  releaseWindow: string;
  releaseWindowBn: string;
  image?: string;
  customArt?: 'white-oudh';
  visible?: boolean;
}

export interface Testimonial {
  id: string;
  quote: string;
  quoteBn: string;
  author: string;
  city: string;
  cityBn: string;
  productName: string;
  productNameBn: string;
  productId: string;
  productImage: string;
  featured?: boolean;
  rating?: number;
  status?: ReviewStatus;
  source?: 'admin' | 'customer';
  userId?: string;
  createdAt?: string;
}

export interface TestimonialsConfig {
  lifestyleImage: string;
  lifestyleProductId: string;
  lifestyleCtaLabel: string;
  lifestyleCtaLabelBn: string;
  lifestyleReelLabel: string;
  lifestyleReelLabelBn: string;
  spotlightTitle: string;
  spotlightTitleBn: string;
  spotlightDescription: string;
  spotlightDescriptionBn: string;
}

export interface CategoryCard {
  id: ProductCategory;
  label: string;
  labelBn: string;
  countText: string;
  countTextBn: string;
  image: string;
}

export interface ScentFamilyItem {
  id: ScentFamily;
  name: string;
  nameBn: string;
}

export interface CampaignConfig {
  id: string;
  slug: string;
  enabled: boolean;
  navLabel: string;
  navLabelBn: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  slides: HeroSlide[];
  productIds: string[];
}

export interface PolicyClause {
  id: string;
  title: string;
  titleBn: string;
  body: string;
  bodyBn: string;
}

export interface PolicyHighlightCard {
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
}

export interface PolicyFaqItem {
  id: string;
  question: string;
  questionBn: string;
  answer: string;
  answerBn: string;
}

export interface PolicyPagesConfig {
  refundPolicy: {
    eyebrow: string;
    eyebrowBn: string;
    title: string;
    titleBn: string;
    subtitle: string;
    subtitleBn: string;
    leftCard: PolicyHighlightCard;
    rightCard: PolicyHighlightCard;
    clauses: PolicyClause[];
    ctaTitle: string;
    ctaTitleBn: string;
    ctaSubtitle: string;
    ctaSubtitleBn: string;
  };
  privacyPolicy: {
    eyebrow: string;
    eyebrowBn: string;
    title: string;
    titleBn: string;
    subtitle: string;
    subtitleBn: string;
    cards: PolicyHighlightCard[];
    clauses: PolicyClause[];
  };
  termsConditions: {
    eyebrow: string;
    eyebrowBn: string;
    title: string;
    titleBn: string;
    subtitle: string;
    subtitleBn: string;
    cards: PolicyHighlightCard[];
    clauses: PolicyClause[];
  };
  helpContact: {
    eyebrow: string;
    eyebrowBn: string;
    title: string;
    titleBn: string;
    subtitle: string;
    subtitleBn: string;
    studioKicker: string;
    studioKickerBn: string;
    studioHeading: string;
    studioHeadingBn: string;
    studioIntro: string;
    studioIntroBn: string;
    address: string;
    email: string;
    phone: string;
    businessHours: string;
    businessHoursBn: string;
    faqs: PolicyFaqItem[];
  };
}

export interface SiteSettings {
  whatsappNumber: string;
  insideDhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  freeDeliveryThreshold: number;
  showUpcomingBanner: boolean;
  address: string;
  email: string;
  phoneDisplay: string;
  slogan: string;
  sloganBn: string;
  facebookUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  policyPages?: PolicyPagesConfig;
  metaPixelId?: string;
  metaCapiAccessToken?: string;
  metaTestEventCode?: string;
}

export interface CartItem {
  productId: string;
  sizeLabel: string;
  quantity: number;
}

export interface OrderItemReceipt {
  productId: string;
  name: string;
  nameBn: string;
  sizeLabel: string;
  quantity: number;
  unitPrice: number;
  originalUnitPrice?: number;
  lineTotal: number;
  image: string;
  isFreeDelivery?: boolean;
}

export interface OrderRecord {
  orderNumber: string;
  invoiceNumber?: string;
  invoiceGeneratedAt?: string;
  createdAt: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  zone: 'inside-dhaka' | 'outside-dhaka';
  paymentMethod: 'cod' | 'bkash' | 'nagad';
  items: OrderItemReceipt[];
  subtotal: number;
  discountTotal?: number;
  couponCode?: string;
  couponDiscount?: number;
  deliveryFee: number;
  freeDeliveryApplied?: boolean;
  total: number;
  userId?: string;
  stockDeducted?: boolean;
}

export interface SavedDeliveryAddress {
  address: string;
  city: string;
  zone: 'inside-dhaka' | 'outside-dhaka';
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  savedAddress?: SavedDeliveryAddress;
  createdAt: string;
}

export interface LowStockVariant {
  productId: string;
  productName: string;
  sizeLabel: string;
  stock: number;
  sold: number;
  image: string;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalUnitsSold: number;
  pendingDeliveries: number;
  pendingOrdersCount: number;
  cancelledOrdersCount: number;
  lowStockVariants: LowStockVariant[];
}

export type PolicyPageSlug =
  | '/refund-policy'
  | '/privacy-policy'
  | '/terms-and-conditions'
  | '/help-and-contact';

export interface CustomerInquiry {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'unread' | 'resolved';
  createdAt: string;
}

