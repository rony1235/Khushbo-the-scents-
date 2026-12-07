import React, { useMemo, useState } from 'react';
import { Check, Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import type { CategoryCard, Language, Product } from '../types/khushboo.ts';
import { COPY, formatBDT } from '../i18n.ts';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { getVariantPricing } from '../utils/pricing.ts';

interface ProductCardProps {
  product: Product;
  lang: Language;
  categories?: CategoryCard[];
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, sizeLabel: string) => void;
  onInspect: (product: Product) => void;
  onDark?: boolean;
  theme?: 'light' | 'emerald';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  lang,
  categories,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  onDark = false,
  theme,
}) => {
  const isDark = onDark || theme === 'emerald';
  const t = COPY[lang];
  const [sizeIdx, setSizeIdx] = useState<number>(product.defaultSizeIndex || 0);
  const [justAdded, setJustAdded] = useState(false);

  const safeIdx =
    sizeIdx < product.sizes.length
      ? sizeIdx
      : Math.min(product.defaultSizeIndex || 0, Math.max(0, product.sizes.length - 1));
  const selectedSize = product.sizes[safeIdx] || product.sizes[0];
  const pricing = getVariantPricing(product, selectedSize);
  const isInStock = selectedSize.inStock !== false;
  const activeImage =
    selectedSize.images?.[0] ||
    selectedSize.image ||
    product.images?.[0] ||
    product.image;

  // Alternate hover image: 2nd variant photo -> 2nd base product.images photo -> other variant photo
  const hoverImage = useMemo(() => {
    const variantSecond = selectedSize.images?.find((img) => img && img !== activeImage);
    if (variantSecond) return variantSecond;

    const baseSecond = product.images?.find((img) => img && img !== activeImage);
    if (baseSecond) return baseSecond;

    const altVariant = product.sizes.find(
      (s) => (s.images?.[0] || s.image) && (s.images?.[0] || s.image) !== activeImage
    );
    const altUrl = altVariant?.images?.[0] || altVariant?.image;
    return altUrl || (activeImage !== product.image ? product.image : null);
  }, [activeImage, product.image, product.images, product.sizes, selectedSize.images]);

  const matchedCategory = categories?.find((c) => c.id === product.category);
  const categoryLabel = matchedCategory
    ? (lang === 'en' ? matchedCategory.label : matchedCategory.labelBn || matchedCategory.label).toUpperCase()
    : product.category === 'perfume'
    ? lang === 'en'
      ? 'PERFUME'
      : 'পারফিউম'
    : product.category === 'attar'
    ? lang === 'en'
      ? 'ATTAR & OUD'
      : 'আতর ও উদ'
    : product.category === 'upcoming'
    ? lang === 'en'
      ? 'UPCOMING'
      : 'শীঘ্রই আসছে'
    : product.category === 'combo'
    ? lang === 'en'
      ? 'COMBO SETS'
      : 'কম্বো সেট'
    : product.category.replace(/-/g, ' ').toUpperCase();

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isInStock) return;
    onAddToCart(product, selectedSize.label);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  // Strict discount gating: never show a percentage/discount badge unless pricing.hasDiscount is true
  const discountBadge = pricing.hasDiscount
    ? lang === 'en'
      ? pricing.discountBadgeEn
      : pricing.discountBadgeBn
    : undefined;

  const secondaryStatusTag = !isInStock
    ? t.outOfStock
    : product.isBestseller
    ? lang === 'en'
      ? 'Hot'
      : 'জনপ্রিয়'
    : product.isNewArrival
    ? lang === 'en'
      ? 'New'
      : 'নতুন'
    : product.badge && !/off|%/i.test(product.badge)
    ? lang === 'en'
      ? product.badge
      : product.badgeBn || product.badge
    : undefined;

  return (
    <article
      className={`group min-w-0 flex flex-col justify-between border rounded-xl p-2.5 sm:p-3 transition-all duration-200 hover:-translate-y-0.5 ${
        isDark
          ? 'bg-[#0E362F]/90 border-[#1E5248] hover:border-[#C8A165]/45 hover:shadow-[0_14px_34px_rgba(0,0,0,0.32)]'
          : 'bg-white border-[#EAE6DF] hover:shadow-[0_14px_34px_rgba(26,26,26,0.06)]'
      }`}
    >
      <div className="min-w-0">
        {/* Aspect 4/5 Studio Frame */}
        <div
          onClick={() => onInspect(product)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onInspect(product);
            }
          }}
          className={`relative aspect-[4/5] rounded-lg overflow-hidden cursor-pointer mb-3 ${
            isDark ? 'bg-[#07201C]' : 'bg-[#F7F6F2]'
          }`}
        >
          {/* Top-left disciplined status / discount badges */}
          <div className="absolute top-2.5 left-2.5 z-20 flex flex-wrap gap-1.5 max-w-[75%]">
            {discountBadge && (
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider tabular-nums ${
                  isDark ? 'bg-[#C8A165] text-[#092A25]' : 'bg-[#1A1A1A] text-[#FAF9F6]'
                }`}
              >
                {discountBadge}
              </span>
            )}
            {!discountBadge && secondaryStatusTag && (
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                  !isInStock
                    ? 'bg-[#8E2424] text-white'
                    : isDark
                    ? 'bg-[#092A25]/90 text-[#FFF5E8] border border-[#1E5248]'
                    : 'bg-white/95 text-[#1A1A1A] border border-[#E8ECEF]'
                }`}
              >
                {secondaryStatusTag}
              </span>
            )}
            {product.isFreeDelivery && isInStock && (
              <span
                className={`px-2 py-0.5 rounded text-[9.5px] font-medium ${
                  isDark
                    ? 'bg-[#092A25]/90 text-[#FFF5E8] border border-[#C8A165]/40'
                    : 'bg-[#FAF9F6]/95 text-[#1A1A1A] border border-[#C8A165]/35'
                }`}
              >
                {lang === 'en' ? 'Free Delivery' : 'ফ্রি ডেলিভারি'}
              </span>
            )}
          </div>

          {/* Top-right wishlist heart */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              isWishlisted
                ? isDark
                  ? 'bg-[#092A25] text-white border border-[#C8A165]/60 shadow-sm'
                  : 'bg-[#1A1A1A] text-white shadow-sm'
                : isDark
                ? 'bg-[#092A25]/80 text-white hover:bg-[#092A25] border border-[#1E5248] shadow-xs'
                : 'bg-white/90 text-[#1A1A1A] hover:bg-white shadow-xs'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#C8A165] text-[#C8A165]' : ''}`}
            />
          </button>

          {/* Primary Image + Secondary Crossfade */}
          <div className="w-full h-full relative overflow-hidden">
            {product.customArt && !selectedSize.image ? (
              <CustomBottleArt variant={product.customArt} scale={selectedSize.bottleScale} />
            ) : (
              <>
                <img
                  src={activeImage}
                  alt={`${product.name}${product.inspiredBy ? ` — ${product.inspiredBy}` : ''}`}
                  referrerPolicy="no-referrer"
                  style={{ transform: `scale(${selectedSize.bottleScale})` }}
                  className={`w-full h-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-[1.04] ${
                    !isInStock ? 'opacity-60 grayscale-[35%]' : ''
                  }`}
                />
                {hoverImage && (
                  <img
                    src={hoverImage}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out"
                  />
                )}
              </>
            )}
          </div>

          {/* Desktop Bottom Hover Quick-Action Bar */}
          <div
            className={`hidden md:flex absolute inset-x-2.5 bottom-2.5 z-20 items-center justify-between gap-1 backdrop-blur-sm border rounded-lg p-1 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 shadow-sm ${
              isDark
                ? 'bg-[#092A25]/95 border-[#1E5248]'
                : 'bg-white/95 border-[#E8ECEF]'
            }`}
          >
            <button
              type="button"
              disabled={!isInStock}
              onClick={handleAdd}
              className={`flex-1 h-7 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'bg-[#C8A165] hover:bg-[#d8b47c] disabled:bg-white/10 disabled:text-white/40 text-[#092A25]'
                  : 'bg-[#1A1A1A] hover:bg-[#2B1B13] disabled:bg-neutral-200 disabled:text-neutral-500 text-white'
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>{justAdded ? t.added : t.addToCart}</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product.id);
              }}
              aria-label={t.wishlistLabel}
              title={t.wishlistLabel}
              className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer shrink-0 ${
                isDark ? 'hover:bg-[#13423A] text-white' : 'hover:bg-[#FAF9F6] text-[#1A1A1A]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-[#C8A165] text-[#C8A165]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspect(product);
              }}
              aria-label={t.viewDetails}
              title={t.viewDetails}
              className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer shrink-0 ${
                isDark ? 'hover:bg-[#13423A] text-white' : 'hover:bg-[#FAF9F6] text-[#1A1A1A]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Gold Uppercase Category Label & Real Star Rating (hidden if 0 reviews) */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10.5px] font-semibold tracking-[0.14em] uppercase text-[#C8A165] truncate">
            {categoryLabel}
          </span>
          {product.reviewCount > 0 && product.rating > 0 && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                isDark ? 'text-white/75' : 'text-[#1A1A1A]/65'
              }`}
            >
              <Star className="w-3 h-3 fill-[#C8A165] text-[#C8A165]" />
              <span>{product.rating.toFixed(1)}</span>
            </span>
          )}
        </div>

        {/* Product Title */}
        <button
          type="button"
          onClick={() => onInspect(product)}
          className="text-left w-full group/title cursor-pointer focus:outline-none"
        >
          <h3
            className={`font-sans text-[14px] sm:text-[15px] font-semibold leading-snug line-clamp-1 group-hover/title:underline ${
              isDark ? 'text-white' : 'text-[#1A1A1A]'
            }`}
          >
            {lang === 'en' ? product.name : product.nameBn}
          </h3>
          {product.inspiredBy && (
            <p
              className={`text-[11.5px] line-clamp-1 mt-0.5 ${
                isDark ? 'text-white/65' : 'text-[#1A1A1A]/55'
              }`}
            >
              {lang === 'en' ? product.inspiredBy : product.inspiredByBn}
            </p>
          )}
        </button>

        {/* Inline Dynamic Variant Selector Pills (strictly enabled Admin sizes) */}
        <div className="flex flex-wrap items-center gap-1 mt-2.5">
          {product.sizes.map((size, idx) => {
            const active = idx === safeIdx;
            const variantOut = size.inStock === false;
            return (
              <button
                key={size.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSizeIdx(idx);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer border ${
                  active
                    ? isDark
                      ? 'bg-[#C8A165] text-[#092A25] border-[#C8A165]'
                      : 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                    : isDark
                    ? 'bg-[#092A25]/70 text-white/80 border-[#1E5248] hover:border-[#C8A165]'
                    : 'bg-[#FAF9F6] text-[#1A1A1A]/75 border-[#EAE6DF] hover:border-[#C8A165]'
                } ${variantOut ? 'opacity-50 line-through' : ''}`}
              >
                {lang === 'en' ? size.label : size.labelBn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price + Stock Status + Direct Add Button */}
      <div
        className={`mt-3 pt-2.5 border-t ${
          isDark ? 'border-[#1E5248]/75' : 'border-[#F0ECE4]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-[15px] font-semibold text-[#C8A165] tabular-nums">
              {formatBDT(pricing.finalPrice, lang)}
            </span>
            {pricing.hasDiscount && pricing.compareAtPrice && (
              <span
                className={`text-[11.5px] line-through tabular-nums ${
                  isDark ? 'text-white/45' : 'text-[#1A1A1A]/40'
                }`}
              >
                {formatBDT(pricing.compareAtPrice, lang)}
              </span>
            )}
          </div>
          <span
            className={`text-[10.5px] font-medium shrink-0 ${
              isInStock
                ? isDark
                  ? 'text-[#9ED3B6]'
                  : 'text-[#5E6E52]'
                : isDark
                ? 'text-[#FCA5A5]'
                : 'text-[#8E2424]'
            }`}
          >
            {isInStock ? t.inStock : t.outOfStock}
          </span>
        </div>

        <button
          type="button"
          disabled={!isInStock}
          onClick={handleAdd}
          className={`w-full h-9 rounded-lg text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            !isInStock
              ? isDark
                ? 'bg-white/10 text-white/40 cursor-not-allowed'
                : 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
              : justAdded
              ? 'bg-[#7A8B6E] text-white cursor-pointer'
              : isDark
              ? 'bg-[#FAF9F6] hover:bg-[#C8A165] text-[#092A25] cursor-pointer'
              : 'bg-[#1A1A1A] hover:bg-[#2B1B13] text-white cursor-pointer'
          }`}
        >
          {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
          <span>{!isInStock ? t.outOfStock : justAdded ? t.added : t.addToCart}</span>
        </button>
      </div>
    </article>
  );
};
