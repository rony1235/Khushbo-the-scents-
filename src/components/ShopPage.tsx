import React, { useEffect, useMemo, useState } from 'react';
import { Check, Megaphone, SlidersHorizontal, X } from 'lucide-react';
import type {
  CampaignConfig,
  CategoryCard,
  Language,
  Product,
  ProductCategory,
  ScentFamilyItem,
} from '../types/khushboo.ts';
import { COPY, toBnDigits } from '../i18n.ts';
import { DEFAULT_SCENT_FAMILIES } from '../data/catalog.ts';
import { ProductCard } from './ProductCard.tsx';
import { getVariantPricing } from '../utils/pricing.ts';

export type ScentFilterKey = string;

interface ShopPageProps {
  products: Product[];
  categories: CategoryCard[];
  scentFamilies?: ScentFamilyItem[];
  campaigns: CampaignConfig[];
  lang: Language;
  wishlist: string[];
  searchQuery: string;
  activeCategory: 'all' | ProductCategory;
  isWhatsNew: boolean;
  activeCampaign?: CampaignConfig;
  onClearSearch: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, sizeLabel: string) => void;
  onInspect: (product: Product) => void;
  onNavigate: (url: string) => void;
}

function matchesScentFilter(product: Product, scent: ScentFilterKey): boolean {
  if (scent === 'all') return true;
  if (product.scentFamily === scent) return true;

  const corpus = [
    product.notes,
    ...(product.topNotes || []),
    ...(product.heartNotes || []),
    ...(product.baseNotes || []),
  ]
    .join(' ')
    .toLowerCase();

  switch (scent) {
    case 'woody-oud':
    case 'oud-woody':
      return (
        product.scentFamily === 'oud-woody' ||
        /\b(oud|oudh|agarwood|wood|cedar|cedarwood|sandalwood|leather|birch|vetiver|akigalawood|oakmoss)\b/.test(
          corpus
        )
      );
    case 'fresh-aquatic':
    case 'floral-fresh':
      return (
        product.scentFamily === 'floral-fresh' ||
        /\b(bergamot|apple|lemon|marine|aquatic|ambroxan|plums?|citrus|ice|fresh)\b/.test(corpus)
      );
    case 'floral-amber':
      return (
        product.scentFamily === 'floral-fresh' ||
        /\b(rose|jasmine|violet|iris|amber|amberwood|ambergris|vanilla)\b/.test(corpus)
      );
    case 'spicy-oriental':
    case 'amber-spice':
      return (
        product.scentFamily === 'amber-spice' ||
        /\b(saffron|pepper|frankincense|myrrh|cardamom|tonka|oregano|spice|incense|caramel)\b/.test(
          corpus
        )
      );
    case 'signature-set':
    case 'gift-combos':
      return product.category === 'combo' || product.scentFamily === 'signature-set';
    default:
      return false;
  }
}

export const ShopPage: React.FC<ShopPageProps> = ({
  products,
  categories,
  scentFamilies: propScentFamilies = DEFAULT_SCENT_FAMILIES,
  campaigns,
  lang,
  wishlist,
  searchQuery,
  activeCategory,
  isWhatsNew,
  activeCampaign,
  onClearSearch,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  onNavigate,
}) => {
  const t = COPY[lang];
  const [liveScentFamilies, setLiveScentFamilies] = useState<ScentFamilyItem[]>(propScentFamilies);
  const [scentFilter, setScentFilter] = useState<ScentFilterKey>('all');
  const [sortBy, setSortBy] = useState<'best' | 'price-asc' | 'price-desc' | 'newest'>(
    isWhatsNew ? 'newest' : 'best'
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setLiveScentFamilies(propScentFamilies);
  }, [propScentFamilies]);

  useEffect(() => {
    fetch('/api/scent-families')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.scentFamilies)) {
          setLiveScentFamilies(data.scentFamilies);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scentFilter !== 'all' && !liveScentFamilies.some((sf) => sf.id === scentFilter)) {
      setScentFilter('all');
    }
  }, [liveScentFamilies, scentFilter]);

  useEffect(() => {
    setSortBy(isWhatsNew ? 'newest' : 'best');
  }, [isWhatsNew]);

  const isCampaignMode = Boolean(activeCampaign);
  const activeCampaigns = useMemo(() => campaigns.filter((c) => c.enabled), [campaigns]);
  const matchedCategory = useMemo(
    () => categories.find((c) => c.id === activeCategory),
    [categories, activeCategory]
  );

  // Banner Title & Image
  const bannerTitle = useMemo(() => {
    if (activeCampaign) {
      return lang === 'en'
        ? activeCampaign.title || activeCampaign.navLabel
        : activeCampaign.titleBn || activeCampaign.navLabelBn || activeCampaign.title;
    }
    if (isWhatsNew) {
      return lang === 'en' ? "WHAT'S NEW" : 'নতুন কালেকশন';
    }
    if (activeCategory !== 'all') {
      if (matchedCategory) {
        return lang === 'en'
          ? matchedCategory.label
          : matchedCategory.labelBn || matchedCategory.label;
      }
      return activeCategory;
    }
    return lang === 'en' ? 'ALL PRODUCTS' : 'সব প্রোডাক্ট';
  }, [activeCampaign, activeCategory, isWhatsNew, lang, matchedCategory]);

  const bannerImage = useMemo(() => {
    if (activeCampaign) {
      return activeCampaign.slides?.[0]?.image || '/images/hero-creation.jpg';
    }
    if (isWhatsNew) {
      return '/images/lifestyle-space.jpg';
    }
    if (matchedCategory?.image) {
      return matchedCategory.image;
    }
    return '/images/hero-creation.jpg';
  }, [activeCampaign, isWhatsNew, matchedCategory]);

  const scentOptions = useMemo(
    () => [
      { key: 'all', label: 'All Scents', labelBn: 'সব ধরনের সুবাস' },
      ...liveScentFamilies.map((sf) => ({
        key: sf.id,
        label: sf.name,
        labelBn: sf.nameBn || sf.name,
      })),
    ],
    [liveScentFamilies]
  );

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let list = products;

    if (activeCampaign) {
      const idSet = new Set(activeCampaign.productIds);
      list = list.filter((p) => idSet.has(p.id));
    } else {
      if (isWhatsNew) {
        const arrivals = list.filter((p) => p.isNewArrival);
        list = arrivals.length > 0 ? arrivals : list;
      } else if (activeCategory !== 'all') {
        list = list.filter((p) => p.category === activeCategory);
      }

      if (scentFilter !== 'all') {
        list = list.filter((p) => matchesScentFilter(p, scentFilter));
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameBn.toLowerCase().includes(q) ||
          p.inspiredBy.toLowerCase().includes(q) ||
          p.inspiredByBn.toLowerCase().includes(q) ||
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
    } else if (sortBy === 'newest') {
      copy.sort(
        (a, b) =>
          Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)) ||
          Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller))
      );
    } else {
      copy.sort(
        (a, b) =>
          Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) ||
          (b.soldCount || 0) - (a.soldCount || 0) ||
          (b.reviewCount || 0) - (a.reviewCount || 0)
      );
    }

    return copy;
  }, [activeCampaign, activeCategory, isWhatsNew, products, scentFilter, searchQuery, sortBy]);

  const handleSelectCollection = (targetUrl: string) => {
    setMobileFiltersOpen(false);
    onNavigate(targetUrl);
  };

  return (
    <div className="bg-[#FAF9F6] text-[#1A1A1A]">
      {/* 1. Full-Bleed Category & Campaign Page Header Banner */}
      <section className="w-full h-56 sm:h-72 relative overflow-hidden bg-[#1A1A1A]">
        <img
          src={bannerImage}
          alt={bannerTitle}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/50" aria-hidden="true" />

        <div className="relative z-10 h-full max-w-[1600px] mx-auto px-4 sm:px-8 flex flex-col items-center justify-center text-center">
          {activeCampaign && (
            <span className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#E6C280] text-[#1A1A1A] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]">
              <Megaphone className="w-3 h-3" />
              <span>{lang === 'en' ? activeCampaign.navLabel : activeCampaign.navLabelBn}</span>
            </span>
          )}

          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-white tracking-wider uppercase leading-tight">
            {bannerTitle}
          </h1>

          {/* Centered Breadcrumb: HOME > SHOP > [CURRENT COLLECTION NAME] */}
          <nav
            aria-label="Shop Breadcrumb"
            className="mt-3 flex flex-wrap items-center justify-center gap-2.5 text-[11px] tracking-[0.2em] text-white/80 uppercase"
          >
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {lang === 'en' ? 'HOME' : 'হোম'}
            </button>
            <span className="text-white/45" aria-hidden="true">
              &gt;
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/shop')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {lang === 'en' ? 'SHOP' : 'শপ'}
            </button>
            <span className="text-white/45" aria-hidden="true">
              &gt;
            </span>
            <span className="text-white font-semibold">{bannerTitle}</span>
          </nav>

          {activeCampaign && activeCampaign.subtitle && (
            <p className="mt-2.5 text-xs sm:text-sm text-white/80 max-w-xl line-clamp-2">
              {lang === 'en' ? activeCampaign.subtitle : activeCampaign.subtitleBn}
            </p>
          )}
        </div>
      </section>

      {/* 2. Shop Body */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-8 py-10 sm:py-12">
        {/* Campaign Switcher Pills (when multiple active campaigns exist) */}
        {isCampaignMode && activeCampaigns.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 mb-6">
            {activeCampaigns.map((camp) => {
              const isSelected = camp.slug === activeCampaign?.slug;
              return (
                <button
                  key={camp.id || camp.slug}
                  type="button"
                  onClick={() => onNavigate(`/shop?campaign=${encodeURIComponent(camp.slug)}`)}
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#3B2618] text-white'
                      : 'bg-white text-[#1A1A1A] border border-neutral-200 hover:bg-[#F7F1E8]'
                  }`}
                >
                  {lang === 'en' ? camp.navLabel : camp.navLabelBn || camp.navLabel}
                </button>
              );
            })}
          </div>
        )}

        <div
          className={
            isCampaignMode
              ? 'w-full'
              : 'grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start'
          }
        >
          {/* Left Filter Sidebar (Non-Campaign Views) */}
          {!isCampaignMode && (
            <aside aria-label="Shop Filters" className="lg:sticky lg:top-28 space-y-5">
              {/* Mobile Filter Toggle Button */}
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="w-full h-11 rounded-lg bg-white border border-neutral-200 px-4 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#C8A165]" />
                    <span>{lang === 'en' ? 'Filter Collections & Scents' : 'ফিল্টার ও সুবাস'}</span>
                  </span>
                  <span>{mobileFiltersOpen ? '−' : '+'}</span>
                </button>
              </div>

              <div className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block space-y-5`}>
                {/* Card 1: All Products & Dynamic Categories */}
                <div className="bg-white rounded-lg border border-neutral-200/80 p-5">
                  <h2 className="font-sans text-sm font-semibold text-[#1A1A1A] mb-3.5 pb-2.5 border-b border-neutral-100">
                    {lang === 'en' ? 'All Products' : 'সব প্রোডাক্ট'}
                  </h2>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectCollection('/shop')}
                      className="w-full flex items-center gap-3 text-left text-[13px] text-[#1A1A1A] hover:text-[#C8A165] transition-colors cursor-pointer py-0.5"
                    >
                      <span
                        className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                          !isWhatsNew && activeCategory === 'all'
                            ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                            : 'bg-white border-neutral-300'
                        }`}
                      >
                        {!isWhatsNew && activeCategory === 'all' && <Check className="w-3 h-3" />}
                      </span>
                      <span
                        className={
                          !isWhatsNew && activeCategory === 'all' ? 'font-semibold' : 'font-normal'
                        }
                      >
                        {lang === 'en' ? 'All Products' : 'সব প্রোডাক্ট'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectCollection('/shop?filter=new')}
                      className="w-full flex items-center gap-3 text-left text-[13px] text-[#1A1A1A] hover:text-[#C8A165] transition-colors cursor-pointer py-0.5"
                    >
                      <span
                        className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                          isWhatsNew
                            ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                            : 'bg-white border-neutral-300'
                        }`}
                      >
                        {isWhatsNew && <Check className="w-3 h-3" />}
                      </span>
                      <span className={isWhatsNew ? 'font-semibold' : 'font-normal'}>
                        {t.navWhatsNew}
                      </span>
                    </button>

                    {categories.map((cat) => {
                      const checked = !isWhatsNew && activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            handleSelectCollection(`/shop?category=${encodeURIComponent(cat.id)}`)
                          }
                          className="w-full flex items-center gap-3 text-left text-[13px] text-[#1A1A1A] hover:text-[#C8A165] transition-colors cursor-pointer py-0.5"
                        >
                          <span
                            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                                : 'bg-white border-neutral-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className={checked ? 'font-semibold' : 'font-normal'}>
                            {lang === 'en' ? cat.label : cat.labelBn || cat.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card 2: Scent Family */}
                <div className="bg-white rounded-lg border border-neutral-200/80 p-5">
                  <h2 className="font-sans text-sm font-semibold text-[#1A1A1A] mb-3.5 pb-2.5 border-b border-neutral-100">
                    {lang === 'en' ? 'Scent Family' : 'সুবাসের ধরন'}
                  </h2>

                  <div className="space-y-2.5">
                    {scentOptions.map((opt) => {
                      const checked = scentFilter === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setScentFilter(opt.key);
                            setMobileFiltersOpen(false);
                          }}
                          className="w-full flex items-center gap-3 text-left text-[13px] text-[#1A1A1A] hover:text-[#C8A165] transition-colors cursor-pointer py-0.5"
                        >
                          <span
                            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                                : 'bg-white border-neutral-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className={checked ? 'font-semibold' : 'font-normal'}>
                            {lang === 'en' ? opt.label : opt.labelBn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Right Product Area (or Full-Width Campaign Product Grid) */}
          <div className="min-w-0">
            {/* Top Toolbar: SHOWING X PRODUCTS + Sort Dropdown */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[11px] uppercase tracking-[0.18em] text-neutral-600 font-medium tabular-nums">
                  {lang === 'en'
                    ? `SHOWING ${filteredProducts.length} ${
                        filteredProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'
                      }`
                    : `${toBnDigits(filteredProducts.length)}টি প্রোডাক্ট দেখানো হচ্ছে`}
                </p>

                {searchQuery.trim() && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-neutral-200 px-3 py-1 text-[11px] text-[#1A1A1A]">
                    <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                    <button
                      type="button"
                      onClick={onClearSearch}
                      aria-label="Clear search query"
                      className="text-neutral-400 hover:text-[#1A1A1A] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {!isCampaignMode && scentFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setScentFilter('all')}
                    className="inline-flex items-center gap-1 rounded-full bg-[#F7F1E8] border border-[#EAE6DF] px-3 py-1 text-[11px] font-medium text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors cursor-pointer"
                  >
                    <span>
                      {lang === 'en'
                        ? scentOptions.find((o) => o.key === scentFilter)?.label
                        : scentOptions.find((o) => o.key === scentFilter)?.labelBn}
                    </span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="h-9 px-4 rounded-full bg-white border border-neutral-200 text-xs font-medium text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] cursor-pointer"
                >
                  <option value="best">{t.sortBest}</option>
                  <option value="price-asc">{t.sortPriceAsc}</option>
                  <option value="price-desc">{t.sortPriceDesc}</option>
                  <option value="newest">{t.sortNewest}</option>
                </select>
              </div>
            </div>

            {/* Product Grid or Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-neutral-200/80">
                <p className="font-editorial text-2xl text-[#1A1A1A] mb-2">
                  {lang === 'en'
                    ? 'No fragrances matched your filter.'
                    : 'আপনার ফিল্টার অনুযায়ী কোনো সুবাস পাওয়া যায়নি।'}
                </p>
                <p className="text-xs text-neutral-500 mb-5">
                  {lang === 'en'
                    ? 'Reset your active filters to explore our full perfume and royal attar collection.'
                    : 'সব পারফিউম ও রয়্যাল আতর দেখতে ফিল্টার রিসেট করুন।'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setScentFilter('all');
                    onClearSearch();
                    onNavigate('/shop');
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#1A1A1A] hover:bg-[#2B1B13] text-white text-xs font-medium cursor-pointer"
                >
                  {lang === 'en' ? 'Show All Products' : 'সব প্রোডাক্ট দেখুন'}
                </button>
              </div>
            ) : (
              <>
                <div
                  className={
                    isCampaignMode
                      ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6'
                      : 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6'
                  }
                >
                  {filteredProducts.map((product) => (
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

                <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-400 mt-12 text-center">
                  {lang === 'en' ? "YOU'VE REACHED THE END" : 'সব প্রোডাক্ট দেখানো শেষ হয়েছে'}
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
