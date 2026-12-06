import React, { useState } from 'react';
import { Check, Heart, Star, Truck } from 'lucide-react';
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
  theme = 'light',
}) => {
  const t = COPY[lang];
  const [sizeIdx, setSizeIdx] = useState<number>(product.defaultSizeIndex || 0);
  const [justAdded, setJustAdded] = useState(false);

  const safeIdx =
    sizeIdx < product.sizes.length
      ? sizeIdx
      : Math.min(product.defaultSizeIndex || 0, Math.max(0, product.sizes.length - 1));
  const selectedSize = product.sizes[safeIdx] || product.sizes[0];
  const isEmerald = theme === 'emerald';
  const pricing = getVariantPricing(product, selectedSize);
  const isInStock = selectedSize.inStock !== false;
  const activeImage = selectedSize.image || product.image;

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

  const topLeftBadge = pricing.hasDiscount
    ? lang === 'en'
      ? pricing.discountBadgeEn
      : pricing.discountBadgeBn
    : product.badge
    ? lang === 'en'
      ? product.badge
      : product.badgeBn || product.badge
    : undefined;

  return (
    <article
      className={`group min-w-0 flex flex-col justify-between rounded-xl sm:rounded-2xl p-2.5 sm:p-3 transition-transform duration-200 hover:-translate-y-0.5 ${
        isEmerald
          ? 'bg-[#12362B] border border-[#C8A464]/20 text-white'
          : 'bg-white border border-[#121212]/8 text-[#121212] shadow-[0_4px_20px_rgba(18,18,18,0.04)] hover:shadow-[0_10px_28px_rgba(18,18,18,0.08)]'
      }`}
    >
      <div className="min-w-0">
        {/* Product Image Container */}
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
          className="relative aspect-[4/4.6] rounded-lg sm:rounded-xl overflow-hidden bg-[#121417] cursor-pointer mb-2.5 sm:mb-3"
        >
          {/* Top-left discount or collection badge */}
          {topLeftBadge && (
            <span
              className={`absolute top-2 left-2 z-20 px-1.5 sm:px-2 py-0.5 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${
                pricing.hasDiscount
                  ? 'bg-[#8E2424] text-white'
                  : 'bg-[#121212]/90 text-[#EAD8C8] border border-white/15'
              }`}
            >
              {topLeftBadge}
            </span>
          )}

          {/* Top-right wishlist heart */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute top-2 right-2 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              isWishlisted
                ? 'bg-[#121212] text-[#EAD8C8] shadow-md'
                : 'bg-white/95 text-[#121212] hover:scale-105 shadow-sm'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current text-[#E05252]' : ''}`} />
          </button>

          {/* Studio Bottle Image — dynamically uses variant-specific image if uploaded, else main image */}
          <div className="w-full h-full relative overflow-hidden">
            {product.customArt && !selectedSize.image ? (
              <CustomBottleArt variant={product.customArt} scale={selectedSize.bottleScale} />
            ) : (
              <img
                src={activeImage}
                alt={`${product.name} — ${product.inspiredBy}`}
                referrerPolicy="no-referrer"
                style={{ transform: `scale(${selectedSize.bottleScale})` }}
                className={`w-full h-full object-cover object-center transition-transform duration-300 ease-out ${
                  !isInStock ? 'opacity-65 grayscale-[30%]' : ''
                }`}
              />
            )}

            {/* Dynamic Vessel Size Caption */}
            <div className="absolute bottom-1.5 sm:bottom-2 inset-x-1.5 sm:inset-x-2 z-10 flex justify-center pointer-events-none">
              <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-white/15 text-[9px] sm:text-[10px] font-medium text-[#F5EFE6] tracking-wide truncate max-w-full">
                {lang === 'en' ? selectedSize.vesselSubtitle : selectedSize.vesselSubtitleBn}
              </span>
            </div>
          </div>
        </div>

        {/* Category + Rating Row */}
        <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] mb-1">
          <span
            className={`font-semibold tracking-[0.08em] sm:tracking-[0.12em] uppercase truncate ${
              isEmerald ? 'text-[#C8A464]' : 'text-[#121212]/55'
            }`}
          >
            {categoryLabel}
          </span>
          <span
            className={`inline-flex items-center gap-0.5 sm:gap-1 shrink-0 tabular-nums ${
              isEmerald ? 'text-[#F5EFE6]/80' : 'text-[#121212]/70'
            }`}
          >
            <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-[#D49B35] text-[#D49B35]" />
            <span>{product.rating.toFixed(1)}</span>
            <span className="hidden sm:inline opacity-45">|</span>
            <span className="hidden sm:inline opacity-75">{product.reviewCount}</span>
          </span>
        </div>

        {/* Title & Inspired-by */}
        <button
          type="button"
          onClick={() => onInspect(product)}
          className="text-left w-full group/title cursor-pointer focus:outline-none"
        >
          <h3
            className={`font-sans text-[13px] sm:text-[15px] font-semibold leading-snug line-clamp-1 group-hover/title:underline ${
              isEmerald ? 'text-white' : 'text-[#121212]'
            }`}
          >
            {lang === 'en' ? product.name : product.nameBn}{' '}
            {product.inspiredBy && (
              <span className={`font-normal text-[11.5px] sm:text-[13px] ${isEmerald ? 'text-[#EAD8C8]/75' : 'text-[#121212]/60'}`}>
                — {lang === 'en' ? product.inspiredBy : product.inspiredByBn}
              </span>
            )}
          </h3>
        </button>

        {/* Subtle Notes */}
        <p
          className={`text-[10.5px] sm:text-[11.5px] mt-0.5 sm:mt-1 line-clamp-1 ${
            isEmerald ? 'text-[#EAD8C8]/70' : 'text-[#121212]/55'
          }`}
        >
          {lang === 'en' ? product.notes : product.notesBn}
        </p>

        {/* Public Availability (In Stock / Out of Stock only) + Free Delivery Pill */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              isInStock
                ? isEmerald
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                  : 'bg-[#0D2B22]/10 text-[#0D2B22]'
                : isEmerald
                ? 'bg-red-500/20 text-red-200 border border-red-400/30'
                : 'bg-[#8E2424]/10 text-[#8E2424]'
            }`}
          >
            {isInStock
              ? lang === 'en'
                ? 'In Stock'
                : 'স্টক আছে'
              : lang === 'en'
              ? 'Out of Stock'
              : 'স্টক শেষ'}
          </span>

          {product.isFreeDelivery && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                isEmerald
                  ? 'bg-[#C8A464]/20 text-[#EAD8C8] border border-[#C8A464]/35'
                  : 'bg-[#EAD8C8]/70 text-[#121212]'
              }`}
            >
              <Truck className="w-2.5 h-2.5" />
              <span>{lang === 'en' ? 'Free Delivery' : 'ফ্রি ডেলিভারি'}</span>
            </span>
          )}
        </div>

        {/* Interactive Bottle Size Selector Pills */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-2">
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
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? isEmerald
                      ? 'bg-[#EAD8C8] text-[#121212]'
                      : 'bg-[#121212] text-white'
                    : isEmerald
                    ? 'bg-white/10 text-[#F5EFE6]/80 hover:bg-white/20'
                    : 'bg-[#F5EFE6] text-[#121212]/75 hover:bg-[#EAD8C8]'
                } ${variantOut ? 'opacity-55 line-through' : ''}`}
              >
                {lang === 'en' ? size.label : size.labelBn}
              </button>
            );
          })}
        </div>

        {/* Dynamic Price */}
        <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 mt-2 mb-2.5 sm:mb-3">
          <span
            className={`text-sm sm:text-[15px] font-bold tabular-nums ${
              isEmerald ? 'text-white' : 'text-[#121212]'
            }`}
          >
            {formatBDT(pricing.finalPrice, lang)}
          </span>
          {pricing.hasDiscount && pricing.compareAtPrice && (
            <span
              className={`text-[11px] sm:text-xs line-through tabular-nums ${
                isEmerald ? 'text-white/45' : 'text-[#121212]/40'
              }`}
            >
              {formatBDT(pricing.compareAtPrice, lang)}
            </span>
          )}
          {pricing.hasDiscount && pricing.discountPercentEffective && (
            <span className="text-[10px] sm:text-[11px] font-semibold text-[#C86452]">
              ({pricing.discountPercentEffective}% off)
            </span>
          )}
        </div>
      </div>

      {/* Full-width Black Pill Add to Cart Button */}
      <button
        type="button"
        disabled={!isInStock}
        onClick={handleAdd}
        className={`w-full h-9 sm:h-10 rounded-full text-[11.5px] sm:text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all duration-200 whitespace-nowrap ${
          !isInStock
            ? isEmerald
              ? 'bg-white/10 text-white/45 cursor-not-allowed'
              : 'bg-[#121212]/12 text-[#121212]/45 cursor-not-allowed'
            : justAdded
            ? 'bg-[#0D2B22] text-[#EAD8C8] ring-1 ring-[#C8A464] cursor-pointer'
            : isEmerald
            ? 'bg-[#081A14] hover:bg-[#EAD8C8] text-white hover:text-[#121212] border border-[#C8A464]/35 cursor-pointer'
            : 'bg-[#121212] hover:bg-[#0D2B22] text-white cursor-pointer'
        }`}
      >
        {justAdded && <Check className="w-3.5 h-3.5" />}
        <span>
          {!isInStock
            ? lang === 'en'
              ? 'Out of Stock'
              : 'স্টক শেষ'
            : justAdded
            ? t.added
            : t.addToCart}
        </span>
      </button>
    </article>
  );
};
