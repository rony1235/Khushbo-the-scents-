import React, { useMemo, useState } from 'react';
import { ArrowRight, Bell, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  CategoryCard,
  Language,
  Product,
  ProductCategory,
  ScentFamily,
  UpcomingRelease,
} from '../types/khushboo.ts';
import { COPY } from '../i18n.ts';
import { DEFAULT_CATEGORIES } from '../data/catalog.ts';
import { ProductCard } from './ProductCard.tsx';
import { CustomBottleArt } from './CustomBottleArt.tsx';

import { getVariantPricing } from '../utils/pricing.ts';

interface SharedGridProps {
  products: Product[];
  lang: Language;
  categories?: CategoryCard[];
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, sizeLabel: string) => void;
  onInspect: (product: Product) => void;
}

interface AllFragrancesProps extends SharedGridProps {
  activeCategory: 'all' | ProductCategory;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  searchQuery: string;
  onClearSearch: () => void;
}

function rotateSlice<T>(items: T[], offset: number, count: number): T[] {
  if (items.length <= count) return items;
  const out: T[] = [];
  for (let i = 0; i < count; i++) {
    out.push(items[(offset + i) % items.length]);
  }
  return out;
}

export const AllFragrancesSection: React.FC<AllFragrancesProps> = ({
  products,
  lang,
  categories = DEFAULT_CATEGORIES,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onClearSearch,
}) => {
  const t = COPY[lang];
  const [sortBy, setSortBy] = useState<'best' | 'price-asc' | 'price-desc' | 'rating'>('best');
  const [expanded, setExpanded] = useState(false);

  const hasUpcomingProducts = useMemo(() => products.some((p) => p.category === 'upcoming'), [products]);

  const filtered = useMemo(() => {
    let list = products;
    if (activeCategory !== 'all') {
      list = list.filter((p) => p.category === activeCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.includes(q) ||
          p.inspiredBy.toLowerCase().includes(q) ||
          p.notes.toLowerCase().includes(q)
      );
    }
    const copy = [...list];
    const effectivePrice = (p: Product) => {
      const s = p.sizes[p.defaultSizeIndex] || p.sizes[0];
      return s ? getVariantPricing(p, s).finalPrice : 0;
    };
    if (sortBy === 'price-asc') {
      copy.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    } else if (sortBy === 'price-desc') {
      copy.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    } else if (sortBy === 'rating') {
      copy.sort((a, b) => b.rating - a.rating);
    }
    return copy;
  }, [products, activeCategory, searchQuery, sortBy]);

  const visibleProducts = expanded || searchQuery.trim() ? filtered : filtered.slice(0, 10);

  const tabs = useMemo<readonly ['all' | ProductCategory, string][]>(() => {
    const dynamicTabs: ['all' | ProductCategory, string][] = [
      ['all', t.tabAll],
      ...categories.map((cat): [ProductCategory, string] => [
        cat.id,
        lang === 'en' ? cat.label : cat.labelBn || cat.label,
      ]),
    ];
    if (hasUpcomingProducts && !categories.some((c) => c.id === 'upcoming')) {
      dynamicTabs.push(['upcoming', lang === 'en' ? 'Upcoming' : 'শীঘ্রই আসছে']);
    }
    return dynamicTabs;
  }, [categories, hasUpcomingProducts, lang, t.tabAll]);

  return (
    <section id="all-fragrances" className="cream-ornament-bg py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-4 mb-5 sm:mb-6">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.allFragrancesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1 sm:mt-1.5">{t.allFragrancesSub}</p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <select
              aria-label="Sort fragrances"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 px-3.5 rounded-full bg-white border border-[#121212]/15 text-xs font-medium text-[#121212] focus:outline-none focus:border-[#0D2B22] cursor-pointer"
            >
              <option value="best">{t.sortBest}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
              <option value="rating">{t.sortRating}</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs — horizontally scrollable on narrow phones */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-7">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-nowrap pb-1 -mx-1 px-1">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onSelectCategory(key)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCategory === key
                    ? 'bg-[#121212] text-white'
                    : 'bg-white text-[#121212]/80 border border-[#121212]/10 hover:bg-[#EAD8C8]/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {searchQuery.trim() && (
            <div className="text-xs text-[#121212]/70 flex items-center gap-2">
              <span>
                {lang === 'en'
                  ? `Showing ${filtered.length} results for "${searchQuery}"`
                  : `"${searchQuery}" এর জন্য ${filtered.length}টি ফলাফল`}
              </span>
              <button
                type="button"
                onClick={onClearSearch}
                className="underline font-semibold text-[#0D2B22] cursor-pointer"
              >
                {lang === 'en' ? 'Reset' : 'রিসেট'}
              </button>
            </div>
          )}
        </div>

        {visibleProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 sm:p-12 text-center border border-[#121212]/10">
            <p className="font-editorial text-xl text-[#121212] mb-2">
              {lang === 'en' ? 'No fragrances matched your filter.' : 'কোনো সুবাস পাওয়া যায়নি।'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onClearSearch();
              }}
              className="mt-2 px-5 py-2 rounded-full bg-[#121212] text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'en' ? 'Show All Fragrances' : 'সব সুবাস দেখুন'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                lang={lang}
                categories={categories}
                isWishlisted={wishlist.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onInspect={onInspect}
              />
            ))}
          </div>
        )}

        {filtered.length > 10 && !searchQuery.trim() && (
          <div className="mt-8 sm:mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="px-7 py-3 rounded-full bg-[#121212] hover:bg-[#0D2B22] text-white text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            >
              {expanded ? t.showFewer : t.viewAllProducts}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export const NewArrivalsSection: React.FC<SharedGridProps> = ({
  products,
  lang,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
}) => {
  const t = COPY[lang];
  const [offset, setOffset] = useState(0);

  const items = useMemo(() => {
    const arrivals = products.filter((p) => p.isNewArrival);
    return arrivals.length >= 5 ? arrivals : products.slice(0, 6);
  }, [products]);

  const visible = useMemo(() => rotateSlice(items, offset, Math.min(5, items.length)), [items, offset]);

  const step = (dir: -1 | 1) => {
    setOffset((prev) => (prev + dir + items.length) % items.length);
  };

  return (
    <section
      id="new-arrivals"
      className="scroll-mt-28 bg-[#F5EFE6] border-t border-[#121212]/8 py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10"
    >
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.newArrivalsTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1 sm:mt-1.5">{t.newArrivalsSub}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous arrivals"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#121212]/12 text-[#121212] hover:bg-[#121212] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next arrivals"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#121212]/12 text-[#121212] hover:bg-[#121212] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              categories={categories}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onInspect={onInspect}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export const BestsellersSection: React.FC<SharedGridProps> = ({
  products,
  lang,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
}) => {
  const t = COPY[lang];
  const [offset, setOffset] = useState(0);

  const items = useMemo(() => {
    const best = products.filter((p) => p.isBestseller);
    return best.length >= 5 ? best : products.slice(0, 5);
  }, [products]);

  const visible = useMemo(() => rotateSlice(items, offset, Math.min(5, items.length)), [items, offset]);

  const step = (dir: -1 | 1) => {
    setOffset((prev) => (prev + dir + items.length) % items.length);
  };

  return (
    <section className="emerald-geometric-bg py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10 text-white">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-white">
              {t.bestsellersTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#EAD8C8]/80 mt-1 sm:mt-1.5">{t.bestsellersSub}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous bestsellers"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 border border-white/20 text-white hover:bg-[#EAD8C8] hover:text-[#121212] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next bestsellers"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 border border-white/20 text-white hover:bg-[#EAD8C8] hover:text-[#121212] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              categories={categories}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onInspect={onInspect}
              theme="emerald"
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export const AttarCollectionSection: React.FC<
  SharedGridProps & { onViewAllAttars: () => void }
> = ({ products, lang, categories, wishlist, onToggleWishlist, onAddToCart, onInspect, onViewAllAttars }) => {
  const t = COPY[lang];
  const [family, setFamily] = useState<'all' | ScentFamily>('all');

  const attars = useMemo(() => {
    const base = products.filter((p) => p.category === 'attar');
    if (family === 'all') return base;
    return base.filter((p) => p.scentFamily === family);
  }, [products, family]);

  return (
    <section className="peach-ornament-bg py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.attarCollectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/70 mt-1 sm:mt-1.5">{t.attarCollectionSub}</p>
          </div>
          <button
            type="button"
            onClick={onViewAllAttars}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#121212] text-white text-xs font-semibold hover:bg-[#0D2B22] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Horizontally scrollable Attar Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-nowrap pb-1 mb-6 sm:mb-7 -mx-1 px-1">
          {(
            [
              ['all', t.attarFilterAll],
              ['oud-woody', t.attarFilterOud],
              ['amber-spice', t.attarFilterAmber],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFamily(key)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                family === key
                  ? 'bg-[#121212] text-white'
                  : 'bg-white/80 text-[#121212] hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {attars.slice(0, 5).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              categories={categories}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onInspect={onInspect}
            />
          ))}
        </div>

        <div className="mt-8 sm:mt-9 flex justify-center">
          <button
            type="button"
            onClick={onViewAllAttars}
            className="px-7 py-2.5 rounded-full border border-[#121212]/25 bg-white/80 hover:bg-[#121212] hover:text-white text-xs font-semibold uppercase tracking-wider text-[#121212] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.viewAll}
          </button>
        </div>
      </div>
    </section>
  );
};

export const ComboOffersSection: React.FC<
  SharedGridProps & { onExploreCombos: () => void }
> = ({ products, lang, categories, wishlist, onToggleWishlist, onAddToCart, onInspect, onExploreCombos }) => {
  const t = COPY[lang];
  const combos = useMemo(() => products.filter((p) => p.category === 'combo'), [products]);

  return (
    <section className="bg-white py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.comboOffersTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1 sm:mt-1.5">{t.comboOffersSub}</p>
          </div>
          <button
            type="button"
            onClick={onExploreCombos}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121212] hover:text-[#0D2B22] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Responsive 5-column layout: Featured Combo Highlight Card + 4 Combo Product Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5 items-stretch">
          {/* Featured Highlight Card spans full width on mobile/tablet, 1 column on desktop */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 rounded-2xl bg-[#0D2B22] text-white p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 80% 15%, rgba(200,164,100,0.45), transparent 60%)',
              }}
            />
            <div className="relative z-10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A464] font-semibold mb-2">
                {t.comboHighlightKicker}
              </p>
              <h3 className="font-editorial text-2xl sm:text-[26px] leading-tight font-semibold text-white mb-2">
                {t.comboHighlightTitle}
              </h3>
              <p className="text-xs leading-relaxed text-[#EAD8C8]/80">{t.comboHighlightDesc}</p>
            </div>

            <div className="relative z-10 mt-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-stretch gap-4">
              <div className="rounded-xl overflow-hidden aspect-[16/9] sm:w-44 lg:w-full lg:aspect-[4/3] border border-white/10 shrink-0">
                <img
                  src="/images/cat-combo.jpg"
                  alt="Khushboo Collector Sets"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={onExploreCombos}
                className="w-full h-10 rounded-full bg-[#EAD8C8] hover:bg-white text-[#121212] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.comboHighlightCta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 4 Combo Product Cards */}
          {combos.slice(0, 4).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              categories={categories}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onInspect={onInspect}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export const PerfumeCollectionSection: React.FC<SharedGridProps> = ({
  products,
  lang,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
}) => {
  const t = COPY[lang];
  const [offset, setOffset] = useState(0);
  const perfumes = useMemo(() => products.filter((p) => p.category === 'perfume'), [products]);

  const visible = useMemo(
    () => rotateSlice(perfumes, offset, Math.min(5, perfumes.length)),
    [perfumes, offset]
  );

  const step = (dir: -1 | 1) => {
    setOffset((prev) => (prev + dir + perfumes.length) % perfumes.length);
  };

  return (
    <section className="cream-ornament-bg py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.perfumeCollectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1 sm:mt-1.5">{t.perfumeCollectionSub}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous perfumes"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#121212]/12 text-[#121212] hover:bg-[#121212] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next perfumes"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-[#121212]/12 text-[#121212] hover:bg-[#121212] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              categories={categories}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onInspect={onInspect}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

interface UpcomingBannerProps {
  releases: UpcomingRelease[];
  lang: Language;
  showBanner?: boolean;
}

export const UpcomingBannerSection: React.FC<UpcomingBannerProps> = ({
  releases,
  lang,
  showBanner = true,
}) => {
  const t = COPY[lang];
  const [idx, setIdx] = useState(0);
  const [showNotifyForm, setShowNotifyForm] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyStatus, setNotifyStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [notifyMessage, setNotifyMessage] = useState('');

  if (!showBanner) return null;
  const active = releases[idx] || releases[0];
  if (!active) return null;

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifyStatus('loading');
    setNotifyMessage('');
    try {
      const res = await fetch('/api/upcoming/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: notifyEmail, releaseId: active.id }),
      });
      const data = (await res.json()) as { notified?: boolean; error?: string };
      if (!res.ok) {
        setNotifyStatus('error');
        setNotifyMessage(data.error || 'Could not register email.');
        return;
      }
      setNotifyStatus('done');
      setNotifyMessage(
        lang === 'en'
          ? `You're on the private launch list for ${active.name}.`
          : `${active.nameBn} রিলিজ হলেই আপনাকে জানানো হবে।`
      );
      setNotifyEmail('');
    } catch {
      setNotifyStatus('error');
      setNotifyMessage('Network error. Please try again.');
    }
  };

  return (
    <section className="bg-white py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
          <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
            {lang === 'en' ? 'Coming Soon' : 'শীঘ্রই আসছে'}
          </h2>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {releases.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setIdx(i);
                  setShowNotifyForm(false);
                  setNotifyStatus('idle');
                  setNotifyMessage('');
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  i === idx
                    ? 'bg-[#0D2B22] text-white'
                    : 'bg-[#F5EFE6] text-[#121212] hover:bg-[#EAD8C8]'
                }`}
              >
                {lang === 'en' ? r.name : r.nameBn}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl sm:rounded-3xl overflow-hidden emerald-geometric-bg text-white grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[300px] sm:min-h-[340px] shadow-[0_18px_45px_rgba(13,43,34,0.18)]">
          {/* Left Visual */}
          <div className="lg:col-span-5 relative h-[220px] sm:h-[260px] lg:h-auto lg:min-h-full overflow-hidden bg-[#0A2018]">
            {active.customArt === 'white-oudh' && !active.image ? (
              <CustomBottleArt variant="white-oudh" />
            ) : (
              <img
                src={active.image || '/images/upcoming-jannatul.jpg'}
                alt={active.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            )}
            <div className="hidden lg:block absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#0D2B22] to-transparent pointer-events-none" />
          </div>

          {/* Right Copy & Notify Me */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-[10.5px] sm:text-[11px] uppercase tracking-[0.22em] text-[#C8A464] font-semibold mb-2">
              {lang === 'en' ? active.kicker : active.kickerBn}
            </p>
            <h3 className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-semibold text-white mb-2.5 sm:mb-3">
              {lang === 'en' ? active.name : active.nameBn}
            </h3>
            <p className="text-xs sm:text-[15px] text-[#EAD8C8]/85 max-w-xl leading-relaxed mb-3">
              {lang === 'en' ? active.subtitle : active.subtitleBn}
            </p>
            <p className="text-[11px] sm:text-xs text-[#C8A464] tracking-wide mb-5 sm:mb-6">
              {lang === 'en' ? active.notes : active.notesBn} ·{' '}
              <span className="text-white/75">
                {lang === 'en' ? active.releaseWindow : active.releaseWindowBn}
              </span>
            </p>

            {!showNotifyForm ? (
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowNotifyForm(true)}
                  className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-white hover:bg-[#EAD8C8] text-[#121212] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-4 h-4" />
                  <span>{t.notifyMe}</span>
                </button>
                {releases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIdx((prev) => (prev + 1) % releases.length)}
                    className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {t.explore}{' '}
                      {lang === 'en'
                        ? releases[(idx + 1) % releases.length].name
                        : releases[(idx + 1) % releases.length].nameBn}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="max-w-md space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="flex-1 h-11 px-4 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder:text-white/55 focus:outline-none focus:border-[#C8A464]"
                  />
                  <button
                    type="submit"
                    disabled={notifyStatus === 'loading'}
                    className="h-11 px-6 rounded-full bg-[#EAD8C8] hover:bg-white text-[#121212] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {notifyStatus === 'loading'
                      ? lang === 'en'
                        ? 'Saving...'
                        : 'সংরক্ষণ...'
                      : t.notifyMe}
                  </button>
                </div>
                {notifyMessage && (
                  <p
                    className={`text-xs flex items-center gap-1.5 ${
                      notifyStatus === 'error' ? 'text-red-300' : 'text-[#C8A464]'
                    }`}
                  >
                    {notifyStatus === 'done' && <Check className="w-3.5 h-3.5" />}
                    <span>{notifyMessage}</span>
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
