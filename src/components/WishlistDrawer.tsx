import React from 'react';
import { Heart, Trash2, X } from 'lucide-react';
import type { Language, Product } from '../types/khushboo.ts';
import { COPY, formatBDT } from '../i18n.ts';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { getVariantPricing } from '../utils/pricing.ts';

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
  wishlistIds: string[];
  products: Product[];
  lang: Language;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, sizeLabel: string) => void;
  onInspect: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  open,
  onClose,
  wishlistIds,
  products,
  lang,
  onToggleWishlist,
  onAddToCart,
  onInspect,
}) => {
  if (!open) return null;
  const t = COPY[lang];
  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="w-full sm:max-w-md bg-[#FAF9F6] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label={t.yourWishlist}
      >
        <div className="px-6 py-4 bg-white border-b border-[#EAE6DF] flex items-center justify-between">
          <h2 className="font-editorial text-2xl font-normal text-[#1A1A1A]">{t.yourWishlist}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-8 h-8 rounded-full hover:bg-[#F7F1E8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {saved.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#F7F1E8] text-[#C8A165] flex items-center justify-center mb-4">
                <Heart className="w-6 h-6" />
              </div>
              <p className="font-editorial text-2xl text-[#1A1A1A] mb-1.5">
                {lang === 'en' ? 'No saved scents yet' : 'তালিকা এখনো খালি'}
              </p>
              <p className="text-xs text-[#1A1A1A]/60 max-w-xs">{t.emptyWishlist}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {saved.map((product) => {
                const defaultSize = product.sizes[product.defaultSizeIndex] || product.sizes[0];
                const pricing = getVariantPricing(product, defaultSize);
                const isInStock = defaultSize.inStock !== false;
                const imgSrc = defaultSize.image || product.image;
                return (
                  <div
                    key={product.id}
                    className="flex gap-3.5 pb-4 border-b border-[#EAE6DF]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspect(product);
                      }}
                      className="w-20 h-24 rounded-xl overflow-hidden bg-[#F7F6F2] shrink-0 cursor-pointer border border-[#EAE6DF]"
                    >
                      {product.customArt && !defaultSize.image ? (
                        <CustomBottleArt variant={product.customArt} />
                      ) : (
                        <img
                          src={imgSrc}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </button>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-sans text-sm font-semibold text-[#1A1A1A] truncate">
                            {lang === 'en' ? product.name : product.nameBn}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(product.id)}
                            aria-label="Remove from wishlist"
                            className="text-[#1A1A1A]/40 hover:text-[#8E2424] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-[#1A1A1A]/60">
                          {lang === 'en' ? product.inspiredBy : product.inspiredByBn}
                        </p>
                        <p className="text-xs font-semibold text-[#C8A165] mt-1 tabular-nums">
                          {formatBDT(pricing.finalPrice, lang)}{' '}
                          <span className="font-normal text-[#1A1A1A]/55">
                            ({lang === 'en' ? defaultSize.label : defaultSize.labelBn})
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isInStock}
                        onClick={() => onAddToCart(product, defaultSize.label)}
                        className={`mt-2 h-8 px-4 rounded-full text-[11px] font-medium self-start ${
                          isInStock
                            ? 'bg-[#1A1A1A] hover:bg-[#2B1B13] text-white cursor-pointer'
                            : 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                        }`}
                      >
                        {isInStock ? t.addToCart : lang === 'en' ? 'Out of Stock' : 'স্টক শেষ'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
