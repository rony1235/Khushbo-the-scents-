import React, { useState } from 'react';
import { Check, Clock, Heart, Minus, Plus, Sparkles, Star, Truck, Wind, X } from 'lucide-react';
import type { Language, Product } from '../types/khushboo.ts';
import { COPY, formatBDT } from '../i18n.ts';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { getVariantPricing } from '../utils/pricing.ts';

interface ProductModalProps {
  product: Product | null;
  lang: Language;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, sizeLabel: string, qty: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  lang,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
}) => {
  const [sizeIdx, setSizeIdx] = useState(product?.defaultSizeIndex ?? 0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const t = COPY[lang];
  const safeIdx =
    sizeIdx < product.sizes.length
      ? sizeIdx
      : Math.min(product.defaultSizeIndex || 0, Math.max(0, product.sizes.length - 1));
  const selectedSize = product.sizes[safeIdx] || product.sizes[0];
  const pricing = getVariantPricing(product, selectedSize);
  const isInStock = selectedSize.inStock !== false;
  const activeImage = selectedSize.image || product.image;

  const handleAdd = () => {
    if (!isInStock) return;
    onAddToCart(product, selectedSize.label, qty);
    setAdded(true);
    window.setTimeout(() => {
      setAdded(false);
      onClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="relative w-full max-w-3xl bg-white rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/90 text-[#121212] hover:bg-[#121212] hover:text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Image Studio Frame */}
        <div className="md:col-span-5 bg-[#F7F6F2] relative min-h-[280px] flex items-center justify-center overflow-hidden">
          {pricing.hasDiscount && (
            <span className="absolute top-3.5 left-3.5 z-20 px-2.5 py-1 rounded bg-[#1A1A1A] text-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider">
              {lang === 'en' ? pricing.discountBadgeEn : pricing.discountBadgeBn}
            </span>
          )}
          {product.customArt && !selectedSize.image ? (
            <CustomBottleArt variant={product.customArt} scale={selectedSize.bottleScale} />
          ) : (
            <img
              src={activeImage}
              alt={product.name}
              referrerPolicy="no-referrer"
              style={{ transform: `scale(${selectedSize.bottleScale})` }}
              className="w-full h-full object-cover transition-transform duration-300"
            />
          )}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-sm text-[11px] font-medium text-[#FAF9F6] border border-white/15">
              {lang === 'en' ? selectedSize.vesselSubtitle : selectedSize.vesselSubtitleBn}
            </span>
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Wishlist"
              className="w-9 h-9 rounded-full bg-white text-[#1A1A1A] flex items-center justify-center cursor-pointer shadow-xs"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#C8A165] text-[#C8A165]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Right Details */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-white">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#1A1A1A]/60 mb-1.5">
              <span className="uppercase tracking-[0.14em] font-semibold text-[#C8A165]">
                {product.category}
              </span>
              {product.reviewCount > 0 && product.rating > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#C8A165] text-[#C8A165]" />
                    {product.rating.toFixed(1)} ({product.reviewCount})
                  </span>
                </>
              )}
              <span>·</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  isInStock ? 'bg-[#7A8B6E]/15 text-[#5E6E52]' : 'bg-[#8E2424]/10 text-[#8E2424]'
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
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F7F1E8] text-[#1A1A1A] text-[11px] font-semibold">
                  <Truck className="w-3 h-3 text-[#C8A165]" />
                  <span>{lang === 'en' ? 'Free Delivery' : 'ফ্রি ডেলিভারি'}</span>
                </span>
              )}
            </div>

            <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[#1A1A1A]">
              {lang === 'en' ? product.name : product.nameBn}
            </h2>
            {product.inspiredBy && (
              <p className="text-xs text-[#1A1A1A]/60 mt-0.5">
                {lang === 'en' ? `Inspired by ${product.inspiredBy}` : `${product.inspiredByBn} অনুপ্রাণিত`}
              </p>
            )}

            <p className="text-sm text-[#1A1A1A]/80 leading-relaxed mt-4">
              {lang === 'en' ? product.description : product.descriptionBn}
            </p>

            {/* Fragrance Pyramid */}
            <div className="mt-5 p-4 rounded-2xl bg-[#FAF9F6] border border-[#EAE6DF] space-y-2 text-xs">
              <div>
                <span className="font-semibold text-[#1A1A1A]">
                  {lang === 'en' ? 'Top Notes:' : 'টপ নোটস:'}
                </span>{' '}
                <span className="text-[#1A1A1A]/75">{product.topNotes.join(' · ')}</span>
              </div>
              <div>
                <span className="font-semibold text-[#1A1A1A]">
                  {lang === 'en' ? 'Heart Notes:' : 'হার্ট নোটস:'}
                </span>{' '}
                <span className="text-[#1A1A1A]/75">{product.heartNotes.join(' · ')}</span>
              </div>
              <div>
                <span className="font-semibold text-[#1A1A1A]">
                  {lang === 'en' ? 'Base Notes:' : 'বেস নোটস:'}
                </span>{' '}
                <span className="text-[#1A1A1A]/75">{product.baseNotes.join(' · ')}</span>
              </div>
              <div className="pt-2 border-t border-[#EAE6DF] flex flex-wrap gap-4 text-[11px] text-[#C8A165] font-medium">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {lang === 'en' ? product.longevity : product.longevityBn}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5" />
                  {lang === 'en' ? product.projection : product.projectionBn}
                </span>
              </div>
            </div>

            {/* Size Selector */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]/60 mb-2">
                {lang === 'en' ? 'Select Bottle Size' : 'সাইজ নির্বাচন করুন'}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size, idx) => {
                  const sizePrice = getVariantPricing(product, size).finalPrice;
                  return (
                    <button
                      key={size.label}
                      type="button"
                      onClick={() => setSizeIdx(idx)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                        idx === safeIdx
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#EAE6DF] hover:border-[#C8A165]'
                      } ${size.inStock === false ? 'opacity-50 line-through' : ''}`}
                    >
                      {lang === 'en' ? size.label : size.labelBn} · {formatBDT(sizePrice, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Purchase Row */}
          <div className="mt-6 pt-5 border-t border-[#EAE6DF] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-[#C8A165] tabular-nums">
                  {formatBDT(pricing.finalPrice * qty, lang)}
                </span>
                {pricing.compareAtPrice && (
                  <span className="text-sm line-through text-[#1A1A1A]/40 tabular-nums">
                    {formatBDT(pricing.compareAtPrice * qty, lang)}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#1A1A1A]/65 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#C8A165]" />
                {product.isFreeDelivery
                  ? lang === 'en'
                    ? 'Free Delivery included with this fragrance'
                    : 'এই সুবাসে ফ্রি ডেলিভারি'
                  : lang === 'en'
                  ? 'Cash on Delivery available nationwide'
                  : 'সারাদেশে ক্যাশ অন ডেলিভারি'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#D2D8DD] bg-[#FAF9F6] h-11 px-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!isInStock}
                onClick={handleAdd}
                className={`h-11 px-7 rounded-full text-xs font-medium tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                  !isInStock
                    ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                    : 'bg-[#1A1A1A] hover:bg-[#2B1B13] text-white cursor-pointer'
                }`}
              >
                {added && <Check className="w-4 h-4" />}
                <span>
                  {!isInStock
                    ? lang === 'en'
                      ? 'Out of Stock'
                      : 'স্টক শেষ'
                    : added
                    ? t.added
                    : t.addToCart}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
