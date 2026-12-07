import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flame,
  Heart,
  MessageCircle,
  MessageSquarePlus,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  Share2,
  ShoppingCart,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import type {
  AuthUser,
  CategoryCard,
  Language,
  OrderRecord,
  Product,
  ProductCategory,
  SiteSettings,
  Testimonial,
} from '../types/khushboo.ts';
import { COPY, formatBDT, toBnDigits } from '../i18n.ts';
import { getVariantPricing } from '../utils/pricing.ts';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { ProductCard } from './ProductCard.tsx';

interface ProductDetailPageProps {
  product?: Product;
  allProducts: Product[];
  categories: CategoryCard[];
  testimonials: Testimonial[];
  userOrders: OrderRecord[];
  lang: Language;
  wishlist: string[];
  user: AuthUser | null;
  authToken: string | null;
  siteSettings: SiteSettings;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, sizeLabel: string, qty?: number) => void;
  onBuyNow: (product: Product, sizeLabel: string, qty: number) => void;
  onSelectCategoryAndBrowse: (cat: 'all' | ProductCategory) => void;
  onInspectProduct: (product: Product) => void;
  onNavigate: (path: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onReviewSubmitted?: (review: Testimonial) => void;
}

interface GallerySlide {
  key: string;
  src: string;
  label: string;
  customArt?: 'mind' | 'white-oudh';
}

function getEstimatedWindowLabel(lang: Language): string {
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() + 2);
  const end = new Date(now);
  end.setDate(now.getDate() + 5);
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  const fmt = (d: Date) =>
    d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${fmt(start)} – ${fmt(end)}`;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts,
  categories,
  testimonials,
  userOrders,
  lang,
  wishlist,
  user,
  authToken,
  siteSettings,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectCategoryAndBrowse,
  onInspectProduct,
  onNavigate,
  onOpenAuth,
  onReviewSubmitted,
}) => {
  const t = COPY[lang];

  const [sizeIdx, setSizeIdx] = useState<number>(product?.defaultSizeIndex ?? 0);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [descOpen, setDescOpen] = useState(true);

  // Review submission state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewCity, setReviewCity] = useState(user?.savedAddress?.city || 'Dhaka');
  const [reviewQuote, setReviewQuote] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  // Reset per-product state whenever product changes
  useEffect(() => {
    setSizeIdx(product?.defaultSizeIndex ?? 0);
    setActiveSlideIdx(0);
    setQty(1);
    setAddedFeedback(false);
    setShareCopied(false);
    setDescOpen(true);
    setReviewQuote('');
    setReviewRating(5);
    setReviewError('');
    setReviewSuccess('');
  }, [product?.id, product?.defaultSizeIndex]);

  useEffect(() => {
    if (user?.savedAddress?.city) {
      setReviewCity(user.savedAddress.city);
    }
  }, [user]);

  const safeSizeIdx = product
    ? sizeIdx < product.sizes.length
      ? sizeIdx
      : Math.min(product.defaultSizeIndex || 0, Math.max(0, product.sizes.length - 1))
    : 0;
  const selectedSize = product ? product.sizes[safeSizeIdx] || product.sizes[0] : undefined;

  const gallerySlides = useMemo<GallerySlide[]>(() => {
    if (!product) return [];
    const variantUrls =
      selectedSize?.images && selectedSize.images.length > 0
        ? selectedSize.images
        : selectedSize?.image
        ? [selectedSize.image]
        : [];

    if (variantUrls.length > 0) {
      return variantUrls.map((url, idx) => ({
        key: `variant-${selectedSize?.label}-${idx}-${url}`,
        src: url,
        label: `${product.name} (${selectedSize?.label})`,
      }));
    }

    const baseUrls =
      product.images && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [];

    if (baseUrls.length > 0) {
      return baseUrls.map((url, idx) => ({
        key: `base-${idx}-${url}`,
        src: url,
        label: product.name,
        customArt:
          idx === 0 && product.customArt && !product.image ? product.customArt : undefined,
      }));
    }

    if (product.customArt) {
      return [
        {
          key: `art:${product.customArt}`,
          src: '',
          label: product.name,
          customArt: product.customArt,
        },
      ];
    }

    return [];
  }, [product, selectedSize]);

  useEffect(() => {
    if (activeSlideIdx >= gallerySlides.length && gallerySlides.length > 0) {
      setActiveSlideIdx(0);
    }
  }, [activeSlideIdx, gallerySlides.length]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category
    );
    if (sameCategory.length >= 4) return sameCategory.slice(0, 4);
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [allProducts, product]);

  const productReviews = useMemo(() => {
    if (!product) return [];
    return testimonials.filter(
      (item) =>
        item.productId === product.id && (item.status ? item.status === 'approved' : true)
    );
  }, [product, testimonials]);

  const hasPurchasedProduct = useMemo(() => {
    if (!user || !product) return false;
    return userOrders.some(
      (order) =>
        order.status !== 'Cancelled' &&
        order.items.some((item) => item.productId === product.id)
    );
  }, [product, user, userOrders]);

  if (!product) {
    return (
      <section className="max-w-[1400px] mx-auto px-4 sm:px-8 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-2">
          {lang === 'en' ? 'Fragrance Catalog' : 'সুবাস ক্যাটালগ'}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1A1A1A] mb-3">
          {lang === 'en' ? 'Fragrance Not Found' : 'সুবাসটি খুঁজে পাওয়া যায়নি'}
        </h1>
        <p className="text-sm text-neutral-500 max-w-md mx-auto mb-6">
          {lang === 'en'
            ? 'This fragrance may have been moved or renamed. Explore our full collection to discover available perfumes and attars.'
            : 'সুবাসটি পাওয়া যায়নি। আমাদের সম্পূর্ণ কালেকশন ঘুরে দেখতে নিচে ক্লিক করুন।'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="px-6 py-3 rounded-md bg-[#1A1A1A] hover:bg-[#2B1B13] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          {lang === 'en' ? 'Browse All Fragrances' : 'সব সুবাস দেখুন'}
        </button>
      </section>
    );
  }

  const activeVariant = selectedSize || product.sizes[0];
  const pricing = getVariantPricing(product, activeVariant);
  const isInStock = activeVariant.inStock !== false;
  const isWishlisted = wishlist.includes(product.id);

  const matchedCategory = categories.find((c) => c.id === product.category);
  const categoryName = matchedCategory
    ? lang === 'en'
      ? matchedCategory.label
      : matchedCategory.labelBn || matchedCategory.label
    : product.category === 'perfume'
    ? lang === 'en'
      ? 'Perfume'
      : 'পারফিউম'
    : product.category === 'attar'
    ? lang === 'en'
      ? 'Attar & Oud'
      : 'আতর ও উদ'
    : product.category === 'combo'
    ? lang === 'en'
      ? 'Combos'
      : 'কম্বো'
    : product.category;

  const activeSlide = gallerySlides[activeSlideIdx] || gallerySlides[0];
  const realReviewCount =
    productReviews.length > 0 ? productReviews.length : product.reviewCount || 0;
  const realRating =
    productReviews.length > 0
      ? Math.round(
          (productReviews.reduce(
            (sum, r) =>
              sum + (typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5 ? r.rating : 5),
            0
          ) /
            productReviews.length) *
            10
        ) / 10
      : product.rating || 0;
  const realSoldCount = typeof product.soldCount === 'number' && product.soldCount > 0 ? product.soldCount : 0;

  const handleSelectSize = (idx: number) => {
    setSizeIdx(idx);
    setActiveSlideIdx(0);
  };

  const stepSlide = (dir: -1 | 1) => {
    if (gallerySlides.length <= 1) return;
    setActiveSlideIdx((prev) => (prev + dir + gallerySlides.length) % gallerySlides.length);
  };

  const handleAddToCartClick = () => {
    if (!isInStock || !activeVariant) return;
    onAddToCart(product, activeVariant.label, qty);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleBuyNowClick = () => {
    if (!isInStock || !activeVariant) return;
    onBuyNow(product, activeVariant.label, qty);
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${product.name} — Khushboo`,
          text: product.inspiredBy || product.notes,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const normalizedWa = (siteSettings.whatsappNumber || '8801410040796').replace(/\D/g, '');
  const waTarget = normalizedWa.startsWith('880')
    ? normalizedWa
    : normalizedWa.startsWith('0')
    ? `88${normalizedWa}`
    : '8801410040796';

  const waText =
    lang === 'en'
      ? `Assalamu Alaikum Khushboo, I would like to order:\n• Fragrance: ${product.name}\n• Size: ${activeVariant?.label || ''}\n• Quantity: ${qty}\n• Unit Price: ৳${pricing.finalPrice}\n• Total: ৳${pricing.finalPrice * qty}`
      : `আসসালামু আলাইকুম খুশবু, আমি অর্ডার করতে চাই:\n• সুবাস: ${product.nameBn}\n• সাইজ: ${activeVariant?.labelBn || ''}\n• পরিমাণ: ${toBnDigits(qty)}\n• দাম: ৳${toBnDigits(pricing.finalPrice * qty)}`;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setReviewLoading(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          city: reviewCity.trim(),
          quote: reviewQuote.trim(),
        }),
      });
      const data = (await res.json()) as { review?: Testimonial; error?: string };
      if (!res.ok || !data.review) {
        setReviewError(data.error || 'Could not submit review.');
        return;
      }
      setReviewQuote('');
      setReviewRating(5);
      setReviewSuccess(
        lang === 'en'
          ? 'Thank you! Your review has been sent for Admin approval.'
          : 'ধন্যবাদ! আপনার রিভিউ অনুমোদনের জন্য পাঠানো হয়েছে।'
      );
      onReviewSubmitted?.(data.review);
    } catch {
      setReviewError('Network error while submitting review.');
    } finally {
      setReviewLoading(false);
    }
  };

  const insideFee = siteSettings.insideDhakaDeliveryFee ?? 60;
  const estDates = getEstimatedWindowLabel(lang);

  return (
    <div className="bg-white text-[#1A1A1A]">
      {/* Breadcrumb & Main Two-Column Product Hero */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-8 pt-6 pb-16">
        {/* Top Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 mb-6"
        >
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="hover:text-[#1A1A1A] transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'Home' : 'হোম'}
          </button>
          <span aria-hidden="true">&gt;</span>
          <button
            type="button"
            onClick={() => onSelectCategoryAndBrowse('all')}
            className="hover:text-[#1A1A1A] transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'Shop' : 'শপ'}
          </button>
          <span aria-hidden="true">&gt;</span>
          <button
            type="button"
            onClick={() => onSelectCategoryAndBrowse(product.category)}
            className="hover:text-[#1A1A1A] transition-colors cursor-pointer"
          >
            {categoryName}
          </button>
          <span aria-hidden="true">&gt;</span>
          <span className="text-neutral-700 font-medium truncate max-w-[260px] sm:max-w-none">
            {lang === 'en' ? product.name : product.nameBn}
          </span>
        </nav>

        {/* Two-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT COLUMN: Vertical Thumbnail Gallery + Main Image Slider */}
          <div className="lg:col-span-6 flex flex-col-reverse sm:flex-row gap-3.5 sm:gap-4">
            {/* Thumbnail Stack */}
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-visible no-scrollbar shrink-0">
              {gallerySlides.map((slide, idx) => {
                const isSelected = idx === activeSlideIdx;
                return (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`w-16 h-16 rounded-md border overflow-hidden bg-[#F7F6F2] shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1A1A1A] ring-1 ring-[#1A1A1A]'
                        : 'border-neutral-200 hover:border-neutral-400 opacity-75 hover:opacity-100'
                    }`}
                  >
                    {slide.customArt ? (
                      <CustomBottleArt variant={slide.customArt} scale={0.95} />
                    ) : (
                      <img
                        src={slide.src}
                        alt={slide.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Main Product Image Frame */}
            <div className="flex-1 bg-[#F7F6F2] rounded-lg relative aspect-[4/5] sm:aspect-square lg:aspect-[4/4.4] overflow-hidden border border-neutral-200/70">
              {activeSlide?.customArt ? (
                <CustomBottleArt
                  variant={activeSlide.customArt}
                  scale={activeVariant?.bottleScale || 1}
                />
              ) : (
                <img
                  src={activeSlide?.src || product.image}
                  alt={lang === 'en' ? product.name : product.nameBn}
                  referrerPolicy="no-referrer"
                  style={{
                    transform: `scale(${
                      activeSlideIdx === 0 ? activeVariant?.bottleScale || 1 : 1
                    })`,
                  }}
                  className={`w-full h-full object-cover object-center transition-transform duration-300 ${
                    !isInStock ? 'opacity-70 grayscale-[25%]' : ''
                  }`}
                />
              )}

              {/* Left / Right Circular White Chevron Arrows */}
              {gallerySlides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepSlide(-1)}
                    aria-label="Previous product image"
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#1A1A1A] shadow-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSlide(1)}
                    aria-label="Next product image"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#1A1A1A] shadow-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* Bottom Dot Indicators */}
              {gallerySlides.length > 1 && (
                <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-xs">
                  {gallerySlides.map((slide, idx) => (
                    <button
                      key={`dot-${slide.key}`}
                      type="button"
                      onClick={() => setActiveSlideIdx(idx)}
                      aria-label={`Select image ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeSlideIdx
                          ? 'w-5 bg-[#E85D3F]'
                          : 'w-1.5 bg-white/75 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Product Purchase & Details Panel */}
          <div className="lg:col-span-6 space-y-5">
            {/* Top Badges + Share & Wishlist */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {product.isNewArrival && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EEF4FF] text-[#2563EB] text-[10.5px] font-semibold uppercase tracking-wider">
                    {lang === 'en' ? 'NEW ARRIVAL' : 'নতুন এসেছে'}
                  </span>
                )}
                {product.isBestseller && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#D97706] text-[10.5px] font-semibold uppercase tracking-wider">
                    {lang === 'en' ? 'BEST SELLER' : 'বেস্ট সেলার'}
                  </span>
                )}
                {pricing.hasDiscount && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FFF0EB] text-[#E85D3F] text-[10.5px] font-semibold uppercase tracking-wider tabular-nums">
                    {lang === 'en' ? pricing.discountBadgeEn : pricing.discountBadgeBn}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 relative">
                {shareCopied && (
                  <span className="text-[11px] font-medium text-[#1A1A1A] bg-neutral-100 border border-neutral-200 px-2.5 py-1 rounded-md whitespace-nowrap">
                    {lang === 'en' ? 'Link copied' : 'লিংক কপি হয়েছে'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="w-9 h-9 rounded-full border border-neutral-200 hover:border-neutral-400 bg-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isWishlisted ? 'fill-[#E85D3F] text-[#E85D3F]' : 'text-neutral-700'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product link"
                  className="w-9 h-9 rounded-full border border-neutral-200 hover:border-neutral-400 bg-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-neutral-700" />
                </button>
              </div>
            </div>

            {/* Product Title, Inspired By, Rating & Live Sold Indicator */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A] leading-tight">
                {lang === 'en' ? product.name : product.nameBn}
              </h1>
              {product.inspiredBy && (
                <p className="text-xs sm:text-sm text-neutral-500 mt-1">
                  {lang === 'en' ? product.inspiredBy : product.inspiredByBn}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs text-neutral-600">
                {realReviewCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('product-reviews')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 hover:opacity-80 cursor-pointer"
                  >
                    <div className="flex items-center gap-0.5 text-[#D97706]">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= Math.round(realRating)
                              ? 'fill-[#D97706] text-[#D97706]'
                              : 'text-neutral-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-semibold text-[#1A1A1A] tabular-nums">
                      {lang === 'en' ? realRating.toFixed(1) : toBnDigits(realRating.toFixed(1))}
                    </span>
                    <span className="text-neutral-500 tabular-nums">
                      (
                      {lang === 'en'
                        ? `${realReviewCount} ${realReviewCount === 1 ? 'Review' : 'Reviews'}`
                        : `${toBnDigits(realReviewCount)}টি রিভিউ`}
                      )
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('product-reviews')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-neutral-500 hover:text-[#1A1A1A] transition-colors cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 text-neutral-300" />
                    <span>
                      {lang === 'en'
                        ? 'No reviews yet — Be the first to review'
                        : 'এখনো কোনো রিভিউ নেই — প্রথম রিভিউ দিন'}
                    </span>
                  </button>
                )}

                {realSoldCount > 0 && (
                  <>
                    <span className="text-neutral-300" aria-hidden="true">
                      |
                    </span>

                    <span className="inline-flex items-center gap-1 font-medium text-[#1A1A1A] tabular-nums">
                      <Flame className="w-3.5 h-3.5 text-[#E85D3F]" />
                      <span>
                        {lang === 'en'
                          ? `${realSoldCount} Sold`
                          : `${toBnDigits(realSoldCount)}টি বিক্রি হয়েছে`}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Dynamic BDT Price & Delivery Note */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-2xl sm:text-[26px] font-bold text-[#1A1A1A] tabular-nums">
                  {formatBDT(pricing.finalPrice, lang)}
                </span>
                {pricing.hasDiscount && pricing.compareAtPrice && (
                  <>
                    <span className="text-sm text-neutral-400 line-through tabular-nums">
                      {formatBDT(pricing.compareAtPrice, lang)}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFF0EB] text-[#E85D3F] text-[11px] font-semibold tabular-nums">
                      {lang === 'en' ? pricing.discountBadgeEn : pricing.discountBadgeBn}
                    </span>
                  </>
                )}
              </div>

              <p className="text-xs text-neutral-600">
                {product.isFreeDelivery ? (
                  <span className="font-medium text-emerald-700">
                    {lang === 'en'
                      ? 'Free Delivery included all over Bangladesh'
                      : 'সারাদেশে ফ্রি ডেলিভারি প্রযোজ্য'}
                  </span>
                ) : lang === 'en' ? (
                  <>
                    Delivery Cost will be added{' '}
                    <strong className="font-semibold text-[#1A1A1A] tabular-nums">
                      inside Dhaka ৳{insideFee}
                    </strong>
                  </>
                ) : (
                  <>
                    ডেলিভারি চার্জ যুক্ত হবে{' '}
                    <strong className="font-semibold text-[#1A1A1A] tabular-nums">
                      ঢাকার ভেতরে ৳{toBnDigits(insideFee)}
                    </strong>
                  </>
                )}
              </p>
            </div>

            {/* Dynamic Bottle Size Selector */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-700">
                  {lang === 'en' ? 'Bottle Size' : 'বোতলের সাইজ'}:{' '}
                  <strong className="text-[#1A1A1A]">
                    {lang === 'en' ? activeVariant?.label : activeVariant?.labelBn}
                  </strong>
                  {activeVariant?.vesselSubtitle && (
                    <span className="text-neutral-500 font-normal">
                      {' '}
                      · {lang === 'en' ? activeVariant.vesselSubtitle : activeVariant.vesselSubtitleBn}
                    </span>
                  )}
                </span>
                <span
                  className={`font-semibold ${
                    isInStock ? 'text-emerald-700' : 'text-[#8E2424]'
                  }`}
                >
                  {isInStock ? t.inStock : t.outOfStock}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size, idx) => {
                  const isActive = idx === safeSizeIdx;
                  const out = size.inStock === false;
                  return (
                    <button
                      key={size.label}
                      type="button"
                      onClick={() => handleSelectSize(idx)}
                      className={`px-3.5 py-2 rounded-md text-xs font-medium transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-xs'
                          : 'bg-white text-[#1A1A1A] border-neutral-300 hover:border-[#1A1A1A]'
                      } ${out ? 'opacity-50 line-through' : ''}`}
                    >
                      {lang === 'en' ? size.label : size.labelBn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Primary Action Buttons */}
            <div className="space-y-3 pt-1">
              <div>
                <p className="text-xs font-medium text-neutral-700 mb-1.5">
                  {lang === 'en' ? 'Quantity' : 'পরিমাণ'}
                </p>
                <div className="inline-flex items-center border border-neutral-300 rounded-md h-11 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-full flex items-center justify-center text-neutral-600 hover:text-[#1A1A1A] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {lang === 'en' ? qty : toBnDigits(qty)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-full flex items-center justify-center text-neutral-600 hover:text-[#1A1A1A] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Two-Column Button Row: Add To Cart + Buy Now */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!isInStock}
                  onClick={handleAddToCartClick}
                  className={`h-12 rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    !isInStock
                      ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                      : addedFeedback
                      ? 'bg-[#7A8B6E] text-white cursor-pointer'
                      : 'bg-[#E85D3F] hover:bg-[#D44C2E] text-white cursor-pointer'
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Added To Cart' : 'ব্যাগে যোগ হয়েছে'}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>
                        {!isInStock
                          ? t.outOfStock
                          : lang === 'en'
                          ? 'Add To Cart'
                          : 'ব্যাগে যোগ করুন'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!isInStock}
                  onClick={handleBuyNowClick}
                  className={`h-12 rounded-md border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    !isInStock
                      ? 'border-neutral-200 bg-neutral-50 text-neutral-400 cursor-not-allowed'
                      : 'border-neutral-300 hover:border-[#1A1A1A] bg-white text-[#1A1A1A] cursor-pointer'
                  }`}
                >
                  <Tag className="w-4 h-4" />
                  <span>{lang === 'en' ? 'Buy Now' : 'এখনই কিনুন'}</span>
                </button>
              </div>

              {/* Full-Width Order on WhatsApp Button */}
              <a
                href={`https://wa.me/${waTarget}?text=${encodeURIComponent(waText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-md border border-[#25D366]/50 bg-[#25D366]/6 hover:bg-[#25D366]/14 text-[#1A1A1A] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#128C7E]" />
                <span>{lang === 'en' ? 'Order on WhatsApp' : 'হোয়াটসঅ্যাপে অর্ডার করুন'}</span>
              </a>
            </div>

            {/* Delivery & Guarantee Info Box */}
            <div className="border border-neutral-200 rounded-lg divide-y divide-neutral-200 mt-6 bg-white">
              <div className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Truck className="w-4 h-4 text-neutral-700 mt-0.5 shrink-0" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#1A1A1A]">{estDates}</p>
                    <p className="text-neutral-500 mt-0.5">
                      {lang === 'en'
                        ? 'Standard delivery: 1–2 days Inside Dhaka, 2–4 days Outside Dhaka'
                        : 'স্ট্যান্ডার্ড ডেলিভারি: ঢাকায় ১–২ দিন, ঢাকার বাইরে ২–৪ দিন'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/refund-policy')}
                  className="text-xs font-medium text-[#1A1A1A] hover:underline shrink-0 cursor-pointer"
                >
                  {lang === 'en' ? 'Our policy' : 'নীতিমালা'}
                </button>
              </div>

              <div className="p-3.5 sm:p-4 flex items-start gap-3">
                <PackageCheck className="w-4 h-4 text-neutral-700 mt-0.5 shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold text-[#1A1A1A]">
                    {lang === 'en'
                      ? 'Cash on Delivery · All over Bangladesh'
                      : 'ক্যাশ অন ডেলিভারি · সারাদেশে'}
                  </p>
                  <p className="text-neutral-500 mt-0.5">
                    {lang === 'en'
                      ? 'Pay when you buy. No advance payment required.'
                      : 'পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন। কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই।'}
                  </p>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-xs">
                  <RefreshCw className="w-4 h-4 text-neutral-700 shrink-0" />
                  <span className="font-semibold text-[#1A1A1A]">
                    {lang === 'en'
                      ? 'Easy replacement policy for damaged/leaked items'
                      : 'ক্ষতিগ্রস্ত বা লিক হওয়া পণ্যের জন্য সহজ রিপ্লেসমেন্ট সুবিধা'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/refund-policy')}
                  className="text-xs font-medium text-[#C8A165] hover:underline shrink-0 cursor-pointer"
                >
                  {lang === 'en' ? 'Details' : 'বিস্তারিত'}
                </button>
              </div>
            </div>

            {/* Expandable Product Description & Scent Notes Accordion */}
            <div className="border-t border-neutral-200 pt-4">
              <button
                type="button"
                onClick={() => setDescOpen((prev) => !prev)}
                aria-expanded={descOpen}
                className="w-full flex items-center justify-between py-2 text-left cursor-pointer"
              >
                <span className="text-sm font-semibold text-[#1A1A1A]">
                  {lang === 'en' ? 'Product Description' : 'পণ্যের বিবরণ ও নোটস'}
                </span>
                {descOpen ? (
                  <ChevronUp className="w-4 h-4 text-neutral-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-600" />
                )}
              </button>

              {descOpen && (
                <div className="pt-2 pb-3 space-y-4 text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                  <p>{lang === 'en' ? product.description : product.descriptionBn}</p>

                  {/* Olfactory Pyramid: Top, Heart, Base Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-[#FAF9F6] border border-neutral-200/80">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#C8A165] font-semibold mb-1">
                        {lang === 'en' ? 'Top Notes' : 'টপ নোটস'}
                      </p>
                      <p className="text-xs text-[#1A1A1A] font-medium">
                        {product.topNotes?.length ? product.topNotes.join(', ') : product.notes}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#C8A165] font-semibold mb-1">
                        {lang === 'en' ? 'Heart Notes' : 'হার্ট নোটস'}
                      </p>
                      <p className="text-xs text-[#1A1A1A] font-medium">
                        {product.heartNotes?.length ? product.heartNotes.join(', ') : product.notes}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#C8A165] font-semibold mb-1">
                        {lang === 'en' ? 'Base Notes' : 'বেস নোটস'}
                      </p>
                      <p className="text-xs text-[#1A1A1A] font-medium">
                        {product.baseNotes?.length ? product.baseNotes.join(', ') : product.notes}
                      </p>
                    </div>
                  </div>

                  {/* Longevity & Projection */}
                  <div className="flex flex-wrap gap-4 text-xs text-neutral-600">
                    <span>
                      <strong className="text-[#1A1A1A]">
                        {lang === 'en' ? 'Longevity:' : 'স্থায়িত্ব:'}
                      </strong>{' '}
                      {lang === 'en' ? product.longevity : product.longevityBn}
                    </span>
                    <span>
                      <strong className="text-[#1A1A1A]">
                        {lang === 'en' ? 'Projection:' : 'প্রজেকশন:'}
                      </strong>{' '}
                      {lang === 'en' ? product.projection : product.projectionBn}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Recommended RELATED PRODUCTS Band */}
      {relatedProducts.length > 0 && (
        <section className="bg-[#F4F5F7] border-t border-neutral-200 py-14 sm:py-16 px-4 sm:px-8">
          <div className="max-w-[1400px] mx-auto">
            <div className="text-center mb-10">
              <p className="text-[10.5px] uppercase tracking-[0.22em] text-neutral-500 font-semibold mb-1.5">
                {lang === 'en' ? 'RECOMMENDED FOR YOU' : 'আপনার জন্য বাছাইকৃত'}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-wide text-[#1A1A1A] uppercase">
                {lang === 'en' ? 'RELATED PRODUCTS' : 'সম্পর্কিত সুবাসসমূহ'}
              </h2>
              <button
                type="button"
                onClick={() => onSelectCategoryAndBrowse(product.category)}
                className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-700 hover:text-[#1A1A1A] cursor-pointer"
              >
                <span>
                  {lang === 'en'
                    ? `VIEW ALL IN ${categoryName.toUpperCase()}`
                    : `${categoryName} এর সব সুবাস দেখুন`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  lang={lang}
                  categories={categories}
                  isWishlisted={wishlist.includes(rel.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onInspect={onInspectProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Verified Customer Reviews & Write a Review Section */}
      <section id="product-reviews" className="bg-white border-t border-neutral-200 py-14 px-4 sm:px-8">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Verified Reviews List */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-neutral-200">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#C8A165] font-semibold mb-1">
                  {lang === 'en' ? 'VERIFIED REVIEWS' : 'যাচাইকৃত রিভিউ'}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#1A1A1A]">
                  {lang === 'en' ? 'Customer Impressions' : 'গ্রাহকদের অভিজ্ঞতা'}
                </h2>
              </div>
              {realReviewCount > 0 ? (
                <div className="flex items-center gap-2 text-sm">
                  <div className="flex items-center gap-0.5 text-[#D97706]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(realRating)
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-semibold text-[#1A1A1A] tabular-nums">
                    {lang === 'en' ? realRating.toFixed(1) : toBnDigits(realRating.toFixed(1))}
                  </span>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    (
                    {lang === 'en'
                      ? `${realReviewCount} ${realReviewCount === 1 ? 'review' : 'reviews'}`
                      : `${toBnDigits(realReviewCount)}টি রিভিউ`}
                    )
                  </span>
                </div>
              ) : (
                <span className="text-xs text-neutral-500">
                  {lang === 'en' ? 'No reviews yet' : 'এখনো কোনো রিভিউ নেই'}
                </span>
              )}
            </div>

            {productReviews.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FAF9F6] border border-neutral-200 text-xs sm:text-sm text-neutral-600">
                {lang === 'en'
                  ? `No customer comments posted on ${product.name} yet. Buyers who order this fragrance can share their impressions right here.`
                  : `${product.nameBn} সম্পর্কে এখনো কোনো রিভিউ যোগ করা হয়নি। অর্ডার করার পর আপনি এখানে মতামত জানাতে পারবেন।`}
              </div>
            ) : (
              <div className="space-y-3.5">
                {productReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-5 rounded-xl bg-[#FAF9F6] border border-neutral-200/80 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#1A1A1A]">{rev.author}</span>
                        <span className="text-xs text-neutral-500">
                          · {lang === 'en' ? rev.city : rev.cityBn || rev.city}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-[#D97706]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= (rev.rating || 5)
                                ? 'fill-[#D97706] text-[#D97706]'
                                : 'text-neutral-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                      {lang === 'en' ? rev.quote : rev.quoteBn || rev.quote}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Right: Write a Review Form */}
          <div className="lg:col-span-5 bg-[#FAF9F6] border border-neutral-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-[#C8A165]" />
              <h3 className="font-editorial text-xl font-semibold text-[#1A1A1A]">
                {lang === 'en' ? 'Write a Review' : 'রিভিউ লিখুন'}
              </h3>
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {lang === 'en'
                    ? 'Sign in with your Khushboo account to share a verified review on fragrances you have ordered.'
                    : 'আপনার অর্ডারকৃত সুবাসের রিভিউ দিতে অনুগ্রহ করে অ্যাকাউন্টে সাইন ইন করুন।'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-5 py-2.5 rounded-md bg-[#1A1A1A] hover:bg-[#2B1B13] text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Sign In to Write a Review' : 'সাইন ইন করুন'}
                </button>
              </div>
            ) : !hasPurchasedProduct ? (
              <div className="space-y-2.5">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {lang === 'en'
                    ? `Verified buyer reviews open automatically once you place an order containing ${product.name}.`
                    : `${product.nameBn} অর্ডার করার পর আপনি এখান থেকে সরাসরি রিভিউ জমা দিতে পারবেন।`}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/profile')}
                  className="text-xs font-semibold text-[#1A1A1A] underline cursor-pointer"
                >
                  {lang === 'en' ? 'View My Orders & Reviews' : 'আমার অর্ডার ও রিভিউ দেখুন'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    {lang === 'en' ? 'Your Rating *' : 'রেটিং *'}
                  </label>
                  <div className="inline-flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`${star} stars`}
                        className="p-1 rounded hover:bg-neutral-200/70 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#D97706] text-[#D97706]'
                              : 'text-neutral-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    {lang === 'en' ? 'Your City *' : 'আপনার শহর *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={reviewCity}
                    onChange={(e) => setReviewCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-md bg-white border border-neutral-300 text-xs focus:outline-none focus:border-[#1A1A1A]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-700 mb-1">
                    {lang === 'en' ? 'Your Review *' : 'আপনার মতামত *'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={600}
                    value={reviewQuote}
                    onChange={(e) => setReviewQuote(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? 'How was the projection, longevity, and bottle finish?'
                        : 'সুবাসের স্থায়িত্ব ও বোতলের মান সম্পর্কে লিখুন...'
                    }
                    className="w-full p-3 rounded-md bg-white border border-neutral-300 text-xs focus:outline-none focus:border-[#1A1A1A]"
                  />
                </div>

                {reviewError && <p className="text-xs text-[#8E2424] font-medium">{reviewError}</p>}
                {reviewSuccess && (
                  <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{reviewSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="h-10 px-5 rounded-md bg-[#1A1A1A] hover:bg-[#2B1B13] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {reviewLoading
                    ? '...'
                    : lang === 'en'
                    ? 'Submit Review'
                    : 'রিভিউ জমা দিন'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
