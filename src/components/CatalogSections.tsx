import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  Gift,
  MoveLeft,
  MoveRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AuthUser,
  CategoryCard,
  Language,
  Product,
  ProductCategory,
  ScentFamily,
  UpcomingRelease,
} from '../types/khushboo.ts';
import { COPY, toBnDigits } from '../i18n.ts';
import { DEFAULT_CATEGORIES } from '../data/catalog.ts';
import { ProductCard } from './ProductCard.tsx';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { OvalAccentTitle } from './OvalAccentTitle.tsx';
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

interface AllProductsProps extends SharedGridProps {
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

/* -------------------------------------------------------------------------- */
/* SECTION 3: ALL PRODUCTS FILTERABLE GRID                                    */
/* -------------------------------------------------------------------------- */
export const AllFragrancesSection: React.FC<AllProductsProps> = ({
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
  const [sortBy, setSortBy] = useState<'best' | 'price-asc' | 'price-desc' | 'newest'>('best');
  const [visibleCount, setVisibleCount] = useState(10);

  const hasUpcomingProducts = useMemo(
    () => products.some((p) => p.category === 'upcoming'),
    [products]
  );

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
    } else if (sortBy === 'newest') {
      copy.sort((a, b) => Number(Boolean(b.isNewArrival)) - Number(Boolean(a.isNewArrival)));
    } else {
      copy.sort(
        (a, b) =>
          Number(Boolean(b.isBestseller)) - Number(Boolean(a.isBestseller)) ||
          (b.soldCount || 0) - (a.soldCount || 0) ||
          (b.reviewCount || 0) - (a.reviewCount || 0)
      );
    }
    return copy;
  }, [products, activeCategory, searchQuery, sortBy]);

  const visibleProducts = searchQuery.trim() ? filtered : filtered.slice(0, visibleCount);
  const canLoadMore = !searchQuery.trim() && visibleCount < filtered.length;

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
    <section
      id="all-fragrances"
      className="bg-[#FAF9F6] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-[#EAE6DF]"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <OvalAccentTitle title={t.allFragrancesTitle} />
            <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2">{t.allFragrancesSub}</p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <select
              aria-label="Sort fragrances"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 px-3.5 rounded-lg bg-white border border-[#D2D8DD] text-xs font-medium text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] cursor-pointer"
            >
              <option value="best">{t.sortBest}</option>
              <option value="price-asc">{t.sortPriceAsc}</option>
              <option value="price-desc">{t.sortPriceDesc}</option>
              <option value="newest">{t.sortNewest}</option>
            </select>
          </div>
        </div>

        {/* Square-edged Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-nowrap pb-1">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSelectCategory(key);
                  setVisibleCount(10);
                }}
                className={`px-4 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  activeCategory === key
                    ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                    : 'bg-white text-[#1A1A1A]/75 border-[#EAE6DF] hover:border-[#1A1A1A]/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {searchQuery.trim() && (
            <div className="text-xs text-[#1A1A1A]/70 flex items-center gap-2">
              <span>
                {lang === 'en'
                  ? `Showing ${filtered.length} results for "${searchQuery}"`
                  : `"${searchQuery}" এর জন্য ${toBnDigits(filtered.length)}টি ফলাফল`}
              </span>
              <button
                type="button"
                onClick={onClearSearch}
                className="underline font-semibold text-[#C8A165] cursor-pointer"
              >
                {lang === 'en' ? 'Reset' : 'রিসেট'}
              </button>
            </div>
          )}
        </div>

        {visibleProducts.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-[#EAE6DF]">
            <p className="font-editorial text-2xl text-[#1A1A1A] mb-2">
              {lang === 'en' ? 'No fragrances matched your filter.' : 'কোনো সুবাস পাওয়া যায়নি।'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                onClearSearch();
              }}
              className="mt-3 px-6 py-2.5 rounded-full bg-[#1A1A1A] text-white text-xs font-medium cursor-pointer"
            >
              {lang === 'en' ? 'Show All Products' : 'সব প্রোডাক্ট দেখুন'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-5">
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

        {(canLoadMore || (visibleCount > 10 && filtered.length > 10)) && !searchQuery.trim() && (
          <div className="mt-9 flex justify-center">
            <button
              type="button"
              onClick={() =>
                canLoadMore
                  ? setVisibleCount((prev) => prev + 10)
                  : setVisibleCount(10)
              }
              className="px-7 py-3 rounded-full bg-[#1A1A1A] hover:bg-[#2B1B13] text-white text-xs font-medium tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap"
            >
              {canLoadMore ? t.loadMoreProducts : t.showFewer}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* SECTION 4: CURATED PERFUME LINES (#F8F4EF EDITORIAL 5-CARD GRID)           */
/* -------------------------------------------------------------------------- */
interface CuratedLinesProps {
  products: Product[];
  lang: Language;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  onInspect: (product: Product) => void;
}

export const CuratedLinesSection: React.FC<CuratedLinesProps> = ({
  products,
  lang,
  onSelectCategory,
  onInspect,
}) => {
  const t = COPY[lang];

  const lines: {
    id: string;
    title: string;
    titleBn: string;
    sub: string;
    subBn: string;
    tag: string;
    tagBn: string;
    image: string;
    category: ProductCategory;
    family?: ScentFamily;
    featuredProductId: string;
  }[] = [
    {
      id: 'line-royal-oud',
      title: 'Royal Oud & Woods',
      titleBn: 'রয়্যাল উদ ও উডস',
      sub: 'Deep Cambodian oud, smoky frankincense & sacred cedar.',
      subBn: 'গভীর উদ, লোবান ও সিডারউডের রাজকীয় মিশ্রণ।',
      tag: 'Heritage Attars',
      tagBn: 'হেরিটেজ আতর',
      image: '/images/an-nujum.jpg',
      category: 'attar',
      family: 'oud-woody',
      featuredProductId: 'an-nujum',
    },
    {
      id: 'line-amber-tonka',
      title: 'Amber & Spiced Tonka',
      titleBn: 'অ্যাম্বার ও স্পাইসড টঙ্কা',
      sub: 'Golden Persian saffron, caramelized tonka & warm resin.',
      subBn: 'সোনালি জাফরান ও টঙ্কা বিনের উষ্ণ উপস্থিতি।',
      tag: 'Evening Icons',
      tagBn: 'সন্ধ্যার আইকন',
      image: '/images/ar-rizq.jpg',
      category: 'attar',
      family: 'amber-spice',
      featuredProductId: 'ar-rizq',
    },
    {
      id: 'line-modern-edp',
      title: 'Space & Marine Fresh',
      titleBn: 'স্পেস ও মেরিন ফ্রেশ',
      sub: 'Frosty apple, Italian bergamot & crisp mineral ambroxan.',
      subBn: 'বরফশীতল আপেল ও বার্গামটের সারাদিনের সতেজতা।',
      tag: 'Eau de Parfum',
      tagBn: 'ও দে পারফিউম',
      image: '/images/space.jpg',
      category: 'perfume',
      family: 'floral-fresh',
      featuredProductId: 'space',
    },
    {
      id: 'line-noir-leather',
      title: 'Leather & Evening Trail',
      titleBn: 'লেদার ও ইভেনিং ট্রেইল',
      sub: 'Supple black leather, cardamom & glowing amberwood.',
      subBn: 'ব্ল্যাক লেদার ও এলাচের অভিজাত ব্যক্তিত্ব।',
      tag: 'Collector Favorites',
      tagBn: 'কালেক্টর ফেভারিট',
      image: '/images/al-jibal.jpg',
      category: 'attar',
      featuredProductId: 'al-jibal',
    },
    {
      id: 'line-gift-vaults',
      title: 'Heirloom Gift Vaults',
      titleBn: 'এয়ারলুম গিফট ভল্ট',
      sub: 'Six-flacon crystal boxes crafted for timeless gifting.',
      subBn: 'প্রিয়জনকে উপহারের জন্য ৬টি ক্রিস্টাল বোতলের বক্স।',
      tag: 'Presentation Sets',
      tagBn: 'গিফট সেট',
      image: '/images/the-creation.jpg',
      category: 'combo',
      featuredProductId: 'the-creation',
    },
  ];

  const handleOpenLine = (line: (typeof lines)[number]) => {
    const match = products.find((p) => p.id === line.featuredProductId);
    if (match) {
      onInspect(match);
      return;
    }
    onSelectCategory(line.category);
  };

  return (
    <section
      id="curated-lines"
      className="bg-[#F8F4EF] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-[#EAE6DF]"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-2">
              {t.curatedLinesKicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] font-normal tracking-[-0.03em] text-[#1A1A1A]">
              {t.curatedLinesTitle}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#1A1A1A]/65 max-w-md">{t.curatedLinesSub}</p>
        </div>

        {/* 5-Card Asymmetric Editorial Grid (first card spans 2 cols & 2 rows on lg) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {lines.map((line, idx) => {
            const isHeroTile = idx === 0;
            return (
              <button
                key={line.id}
                type="button"
                onClick={() => handleOpenLine(line)}
                className={`group relative rounded-2xl overflow-hidden bg-[#211B17] text-left cursor-pointer border border-[#EAE6DF] ${
                  isHeroTile
                    ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 min-h-[300px] lg:min-h-[440px]'
                    : 'min-h-[210px]'
                }`}
              >
                <img
                  src={line.image}
                  alt={lang === 'en' ? line.title : line.titleBn}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/90 via-[#1A1A1A]/35 to-transparent" />
                <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-between">
                  <span className="inline-flex self-start px-2.5 py-1 rounded bg-white/15 backdrop-blur-xs text-[10px] uppercase tracking-[0.16em] text-[#FAF9F6] font-medium">
                    {lang === 'en' ? line.tag : line.tagBn}
                  </span>
                  <div className="flex items-end justify-between gap-3 pt-12">
                    <div>
                      <h3
                        className={`font-editorial font-normal text-white leading-tight ${
                          isHeroTile ? 'text-2xl sm:text-3xl lg:text-4xl' : 'text-xl sm:text-2xl'
                        }`}
                      >
                        {lang === 'en' ? line.title : line.titleBn}
                      </h3>
                      <p className="text-xs text-[#FAF9F6]/78 mt-1 line-clamp-2 max-w-sm">
                        {lang === 'en' ? line.sub : line.subBn}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-white/90 group-hover:bg-[#C8A165] text-[#1A1A1A] flex items-center justify-center shrink-0 transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* SECTION 5: KHUSHBOO PRIVÉ / LOYALTY & REWARDS TABS                         */
/* -------------------------------------------------------------------------- */
interface LoyaltyShowcaseProps {
  lang: Language;
  user: AuthUser | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigateProfile: () => void;
  onBrowseAll: () => void;
}

export const LoyaltyShowcaseSection: React.FC<LoyaltyShowcaseProps> = ({
  lang,
  user,
  onOpenAuth,
  onNavigateProfile,
  onBrowseAll,
}) => {
  const t = COPY[lang];
  const [activeTab, setActiveTab] = useState<'redeem' | 'earn' | 'eligible'>('redeem');

  const tabs: {
    key: 'redeem' | 'earn' | 'eligible';
    label: string;
    eyebrow: string;
    heading: string;
    body: string;
    bullets: string[];
    cta: string;
    image: string;
  }[] = [
    {
      key: 'redeem',
      label: t.loyaltyTabRedeem,
      eyebrow: lang === 'en' ? 'PRIVÉ REDEMPTION' : 'প্রিভে রিডেম্পশন',
      heading:
        lang === 'en'
          ? 'Turn Scent Points into Crystal Travel Vials & Vault Credit'
          : 'পয়েন্ট দিয়ে নিন ট্রাভেল ভায়াল ও বিশেষ ছাড়',
      body:
        lang === 'en'
          ? 'Apply earned collector credits directly at Cash on Delivery checkout or unlock complimentary 3ml attar vials on your next Khushboo parcel.'
          : 'ক্যাশ অন ডেলিভারি চেকআউটে আপনার অর্জিত পয়েন্ট সরাসরি ছাড় হিসেবে ব্যবহার করুন অথবা পান ফ্রি ৩মিলি আতর ভায়াল।',
      bullets:
        lang === 'en'
          ? ['Complimentary 3ml sample vial from 500 pts', 'Instant BDT invoice credit on orders', 'Priority access to seasonal Oud releases']
          : ['৫০০ পয়েন্ট থেকে ফ্রি ৩মিলি স্যাম্পল ভায়াল', 'অর্ডারে তাৎক্ষণিক টাকা ছাড়', 'নতুন উদ ব্যাচে অগ্রাধিকার'],
      cta: user
        ? lang === 'en'
          ? 'View My Account'
          : 'আমার অ্যাকাউন্ট দেখুন'
        : lang === 'en'
        ? 'Join Khushboo Privé'
        : 'প্রিভে-তে যোগ দিন',
      image: '/images/lifestyle-space.jpg',
    },
    {
      key: 'earn',
      label: t.loyaltyTabEarn,
      eyebrow: lang === 'en' ? 'COLLECTOR REWARDS' : 'পয়েন্ট সংগ্রহ',
      heading:
        lang === 'en'
          ? 'Earn 10 Points for Every ৳100 Delivered Nationwide'
          : 'প্রতি ৳১০০ অর্ডারে অর্জন করুন ১০ পয়েন্ট',
      body:
        lang === 'en'
          ? 'Every signed-in order across Dhaka and all 64 districts automatically accumulates loyalty credit, alongside verified buyer review bonuses.'
          : 'ঢাকা ও সারাদেশের প্রতিটি সফল ডেলিভারির সাথে স্বয়ংক্রিয়ভাবে পয়েন্ট যুক্ত হবে, পাশাপাশি ভেরিফায়েড রিভিউতে থাকছে বোনাস।',
      bullets:
        lang === 'en'
          ? ['Automatic accrual on every delivered parcel', 'Bonus points for verified fragrance reviews', 'Zero expiry while your profile stays active']
          : ['প্রতিটি সফল ডেলিভারিতে স্বয়ংক্রিয় পয়েন্ট', 'ভেরিফায়েড রিভিউয়ে অতিরিক্ত বোনাস পয়েন্ট', 'সক্রিয় প্রোফাইলে পয়েন্টের কোনো মেয়াদ শেষ হয় না'],
      cta: lang === 'en' ? 'Shop Signature Scents' : 'সিগনেচার সুবাস কিনুন',
      image: '/images/hero-creation.jpg',
    },
    {
      key: 'eligible',
      label: t.loyaltyTabEligible,
      eyebrow: lang === 'en' ? 'NATIONWIDE ELIGIBILITY' : 'সারাদেশে প্রযোজ্য',
      heading:
        lang === 'en'
          ? 'Valid Across Attars, Perfumes, Combos & Active Campaigns'
          : 'আতর, পারফিউম, কম্বো ও ক্যাম্পেইনে প্রযোজ্য',
      body:
        lang === 'en'
          ? 'Enjoy unified Cash on Delivery convenience, coupon stacking eligibility on seasonal campaigns, and printed collector invoices inside every parcel.'
          : 'ক্যাশ অন ডেলিভারি সুবিধা, সিজনাল প্রোমো কোড এবং প্রতিটি পার্সেলের সাথে প্রিন্টেড কালেক্টর ইনভয়েস পান।',
      bullets:
        lang === 'en'
          ? ['1–2 days Dhaka & 2–4 days outside Dhaka delivery', 'Promo & coupon code support in Cart & Checkout', '100% authentic oil & crystal flacon guarantee']
          : ['ঢাকায় ১–২ দিন ও ঢাকার বাইরে ২–৪ দিনে ডেলিভারি', 'কার্ট ও চেকআউটে প্রোমো কোড সুবিধা', '১০০% খাঁটি তেল ও ক্রিস্টাল বোতলের নিশ্চয়তা'],
      cta: lang === 'en' ? 'Explore Eligible Scents' : 'সুবাসগুলো দেখুন',
      image: '/images/infinity-combo.jpg',
    },
  ];

  const current = tabs.find((item) => item.key === activeTab) || tabs[0];

  const handleAction = () => {
    if (activeTab === 'redeem') {
      if (user) {
        onNavigateProfile();
      } else {
        onOpenAuth('register');
      }
      return;
    }
    onBrowseAll();
  };

  return (
    <section
      id="loyalty-showcase"
      className="bg-[#FAF9F6] py-12 sm:py-16 px-4 sm:px-6 lg:px-8 border-t border-[#EAE6DF]"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7 sm:mb-9">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-2">
              {t.loyaltyKicker}
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] font-normal tracking-[-0.03em] text-[#1A1A1A]">
              {t.loyaltyTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2 max-w-xl">{t.loyaltySub}</p>
          </div>

          {/* 3 Interactive Pill/Segment Tabs */}
          <div className="inline-flex items-center p-1 rounded-full bg-[#EEECE3] border border-[#EAE6DF] self-start lg:self-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 sm:px-5 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-[#211B17] text-[#FFF5E8]'
                    : 'text-[#1A1A1A]/70 hover:text-[#1A1A1A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split Dark Espresso Card (#211B17) */}
        <div className="rounded-2xl overflow-hidden bg-[#211B17] text-[#FFF5E8] grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-[0_20px_55px_rgba(33,27,23,0.16)]">
          <div className="lg:col-span-5 relative h-[240px] sm:h-[300px] lg:h-auto lg:min-h-[380px] overflow-hidden bg-[#181310]">
            <img
              src={current.image}
              alt={current.heading}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-all duration-500"
            />
            <div className="hidden lg:block absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#211B17] to-transparent pointer-events-none" />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-3">
              {activeTab === 'redeem' ? (
                <Gift className="w-3.5 h-3.5" />
              ) : activeTab === 'earn' ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>{current.eyebrow}</span>
            </div>

            <h3 className="font-editorial text-2xl sm:text-4xl font-normal tracking-[-0.02em] text-[#FFF5E8] mb-3">
              {current.heading}
            </h3>
            <p className="text-xs sm:text-[14px] text-[#FFF5E8]/78 leading-relaxed max-w-xl mb-5">
              {current.body}
            </p>

            <ul className="space-y-2 mb-7">
              {current.bullets.map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#FFF5E8]/90"
                >
                  <span className="w-4 h-4 rounded-full bg-[#C8A165]/20 text-[#C8A165] flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div>
              <button
                type="button"
                onClick={handleAction}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFF5E8] hover:bg-[#C8A165] text-[#211B17] text-xs font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{current.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* SECTION 6: NEW & EXCLUSIVE CAROUSEL (#F7F1E8 WARM BOTANICAL CREAM)          */
/* -------------------------------------------------------------------------- */
export const NewArrivalsSection: React.FC<
  SharedGridProps & { onViewAll?: () => void }
> = ({ products, lang, categories, wishlist, onToggleWishlist, onAddToCart, onInspect, onViewAll }) => {
  const t = COPY[lang];
  const [offset, setOffset] = useState(0);

  const items = useMemo(() => {
    const arrivals = products.filter((p) => p.isNewArrival);
    return arrivals.length >= 5 ? arrivals : products.slice(0, 6);
  }, [products]);

  const visible = useMemo(
    () => rotateSlice(items, offset, Math.min(5, items.length)),
    [items, offset]
  );

  const step = (dir: -1 | 1) => {
    if (items.length === 0) return;
    setOffset((prev) => (prev + dir + items.length) % items.length);
  };

  return (
    <section
      id="new-arrivals"
      className="scroll-mt-28 bg-[#F7F1E8] border-t border-[#EAE6DF] py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 sm:mb-9">
          <div className="min-w-0">
            <OvalAccentTitle title={t.newArrivalsTitle} />
            <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2">{t.newArrivalsSub}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#D2D8DD] hover:bg-[#1A1A1A] hover:text-white text-xs font-medium text-[#1A1A1A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous arrivals"
              className="w-9 h-9 rounded-full bg-white border border-[#D2D8DD] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoveLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next arrivals"
              className="w-9 h-9 rounded-full bg-white border border-[#D2D8DD] text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoveRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-5">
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

/* -------------------------------------------------------------------------- */
/* SECTION 7A: BEST SELLERS SHOWCASE (#092A25 EMERALD + CONCENTRIC RINGS)     */
/* -------------------------------------------------------------------------- */
const BEST_SELLERS_RING_RADII = Array.from({ length: 21 }, (_, idx) => 50 + idx * 65);

export const BestsellersSection: React.FC<
  SharedGridProps & { onViewAll?: () => void }
> = ({
  products,
  lang,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  onViewAll,
}) => {
  const t = COPY[lang];
  const [offset, setOffset] = useState(0);

  const items = useMemo(() => {
    const best = products.filter((p) => p.isBestseller);
    return best.length >= 5 ? best : products.slice(0, 5);
  }, [products]);

  const visible = useMemo(
    () => rotateSlice(items, offset, Math.min(5, items.length)),
    [items, offset]
  );

  const step = (dir: -1 | 1) => {
    if (items.length === 0) return;
    setOffset((prev) => (prev + dir + items.length) % items.length);
  };

  return (
    <section
      id="bestsellers"
      style={{
        backgroundImage: "url('/khushboo/best-sellers-bg.svg')",
        backgroundPosition: 'top right',
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
      }}
      className="scroll-mt-28 relative overflow-hidden bg-[#092A25] py-20 px-4 sm:px-6 lg:px-8 text-white"
    >
      {/* Crisp Inline Concentric Geometric Ring Motif Overlay */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMaxYMin slice"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <g fill="none" strokeWidth="1.2">
          {BEST_SELLERS_RING_RADII.map((radius, idx) =>
            idx % 2 === 0 ? (
              <circle
                key={radius}
                cx="1320"
                cy="80"
                r={radius}
                stroke="#1E5248"
              />
            ) : (
              <ellipse
                key={radius}
                cx="1320"
                cy="80"
                rx={radius}
                ry={Math.round(radius * 0.905)}
                stroke="rgba(200, 161, 101, 0.14)"
              />
            )
          )}
        </g>
      </svg>

      <div className="relative z-10 max-w-[1600px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 sm:mb-9">
          <div className="min-w-0">
            <OvalAccentTitle
              title={t.bestsellersTitle}
              className="text-3xl sm:text-4xl lg:text-[44px] leading-[1.08] text-white"
            />
            <p className="text-xs sm:text-sm text-white/75 mt-2">{t.bestsellersSub}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (onViewAll) {
                  onViewAll();
                } else {
                  document
                    .getElementById('all-fragrances')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#C8A165] hover:text-[#FFF5E8] transition-colors cursor-pointer whitespace-nowrap mr-1"
            >
              <span>{t.viewAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous bestsellers"
              className="w-9 h-9 rounded-full bg-[#0E362F]/90 border border-[#1E5248] text-white hover:bg-[#C8A165] hover:text-[#092A25] hover:border-[#C8A165] flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoveLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next bestsellers"
              className="w-9 h-9 rounded-full bg-[#0E362F]/90 border border-[#1E5248] text-white hover:bg-[#C8A165] hover:text-[#092A25] hover:border-[#C8A165] flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoveRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-5">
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
              onDark={true}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* SECTION 7B: FLASH SALE WITH LIVE COUNTDOWN TIMER                           */
/* -------------------------------------------------------------------------- */
export const FlashSaleSection: React.FC<SharedGridProps> = ({
  products,
  lang,
  categories,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
}) => {
  const t = COPY[lang];

  const discountedProducts = useMemo(
    () =>
      products.filter((p) => {
        const s = p.sizes[p.defaultSizeIndex] || p.sizes[0];
        return s ? getVariantPricing(p, s).hasDiscount : false;
      }),
    [products]
  );

  // Rolling 48-hour cycle countdown in Dhaka time / UTC+6 anchored neatly
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    const cycleMs = 48 * 60 * 60 * 1000;
    return cycleMs - (Date.now() % cycleMs);
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      const cycleMs = 48 * 60 * 60 * 1000;
      setRemainingMs(cycleMs - (Date.now() % cycleMs));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  if (discountedProducts.length === 0) return null;

  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const timerUnits = [
    { val: String(days).padStart(2, '0'), label: lang === 'en' ? 'Days' : 'দিন' },
    { val: String(hrs).padStart(2, '0'), label: lang === 'en' ? 'Hrs' : 'ঘণ্টা' },
    { val: String(mins).padStart(2, '0'), label: lang === 'en' ? 'Min' : 'মিনিট' },
    { val: String(secs).padStart(2, '0'), label: lang === 'en' ? 'Sec' : 'সেকেন্ড' },
  ];

  return (
    <section
      id="flash-sale"
      className="scroll-mt-28 bg-[#F8F4EF] border-t border-[#EAE6DF] py-12 sm:py-16 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-7 sm:mb-9">
          <div>
            <OvalAccentTitle title={t.flashSaleTitle} />
            <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2">{t.flashSaleSub}</p>
          </div>

          {/* Live Countdown Pill Boxes */}
          <div className="flex items-center gap-2 sm:gap-2.5 self-start md:self-auto">
            {timerUnits.map((unit, uIdx) => (
              <React.Fragment key={unit.label}>
                <div className="min-w-[54px] sm:min-w-[60px] rounded-xl bg-[#211B17] text-[#FFF5E8] px-2.5 py-2 text-center border border-[#C8A165]/25">
                  <span className="block text-base sm:text-lg font-semibold tabular-nums leading-none">
                    {lang === 'en' ? unit.val : toBnDigits(unit.val)}
                  </span>
                  <span className="block text-[10px] uppercase tracking-wider text-[#C8A165] mt-1">
                    {unit.label}
                  </span>
                </div>
                {uIdx < timerUnits.length - 1 && (
                  <span className="text-sm font-bold text-[#1A1A1A]/40">:</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3.5 sm:gap-5">
          {discountedProducts.slice(0, 5).map((product) => (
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

/* -------------------------------------------------------------------------- */
/* SECTION 8: DYNAMIC CATEGORY EDITORIAL SHOWCASES                            */
/* -------------------------------------------------------------------------- */
interface CategoryShowcaseProps extends SharedGridProps {
  onSelectCategory: (cat: ProductCategory | 'all') => void;
}

export const CategoryShowcaseSection: React.FC<CategoryShowcaseProps> = ({
  products,
  lang,
  categories = DEFAULT_CATEGORIES,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  onSelectCategory,
}) => {
  const t = COPY[lang];

  const showcaseBlocks = useMemo(() => {
    return categories
      .map((cat) => {
        const catProducts = products.filter((p) => p.category === cat.id);
        return { category: cat, items: catProducts };
      })
      .filter((block) => block.items.length > 0);
  }, [categories, products]);

  const handleExploreCategory = (catId: ProductCategory) => {
    onSelectCategory(catId);
  };

  if (showcaseBlocks.length === 0) return null;

  return (
    <div id="category-showcases">
      {showcaseBlocks.map(({ category, items }, bIdx) => {
        const title = lang === 'en' ? category.label : category.labelBn || category.label;
        const subtitle =
          lang === 'en'
            ? category.countText || `Explore signature ${category.label}`
            : category.countTextBn || category.labelBn;
        const bgClass = bIdx % 2 === 0 ? 'bg-[#FAF9F6]' : 'bg-[#F7F1E8]';

        return (
          <section
            key={category.id}
            className={`${bgClass} border-t border-[#EAE6DF] py-12 sm:py-16 px-4 sm:px-6 lg:px-8`}
          >
            <div className="max-w-[1600px] mx-auto">
              <div className="flex items-end justify-between gap-4 mb-7 sm:mb-9">
                <div>
                  <OvalAccentTitle title={title} />
                  <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2">{subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleExploreCategory(category.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1A1A] hover:text-[#C8A165] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{t.viewAll}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 5-Column Editorial Showcase: Col 1 Tall Poster + Cols 2–5 Live Product Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-5 items-stretch">
                {/* Tall Editorial Poster Card */}
                <div className="col-span-2 md:col-span-3 lg:col-span-1 rounded-2xl overflow-hidden bg-[#211B17] text-[#FFF5E8] relative min-h-[260px] lg:min-h-full flex flex-col justify-between p-5 sm:p-6">
                  <img
                    src={category.image || '/images/cat-perfume.jpg'}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#211B17] via-[#211B17]/60 to-[#211B17]/20" />
                  <div className="relative z-10">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold">
                      {lang === 'en' ? 'CURATED EDIT' : 'কিউরেটেড এডিট'}
                    </span>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-normal text-white mt-1.5 leading-tight">
                      {title}
                    </h3>
                    <p className="text-xs text-[#FFF5E8]/80 mt-2 line-clamp-3">{subtitle}</p>
                  </div>
                  <div className="relative z-10 mt-6">
                    <button
                      type="button"
                      onClick={() => handleExploreCategory(category.id)}
                      className="w-full h-10 rounded-full bg-[#FFF5E8] hover:bg-[#C8A165] text-[#211B17] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.exploreCollection}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Live Product Cards */}
                {items.slice(0, 4).map((product) => (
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
      })}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* OPTIONAL UPCOMING RELEASES BANNER (CONTROLLED BY ADMIN SITE SETTINGS)      */
/* -------------------------------------------------------------------------- */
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
    <section className="bg-[#FAF9F6] border-t border-[#EAE6DF] py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 className="font-editorial text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[#1A1A1A]">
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  i === idx
                    ? 'bg-[#211B17] text-[#FFF5E8]'
                    : 'bg-white border border-[#EAE6DF] text-[#1A1A1A] hover:bg-[#F7F1E8]'
                }`}
              >
                {lang === 'en' ? r.name : r.nameBn}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden bg-[#211B17] text-[#FFF5E8] grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[320px] shadow-[0_18px_45px_rgba(33,27,23,0.16)]">
          <div className="lg:col-span-5 relative h-[220px] sm:h-[260px] lg:h-auto lg:min-h-full overflow-hidden bg-[#181310]">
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
            <div className="hidden lg:block absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#211B17] to-transparent pointer-events-none" />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C8A165] font-semibold mb-2">
              {lang === 'en' ? active.kicker : active.kickerBn}
            </p>
            <h3 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-normal text-white mb-3">
              {lang === 'en' ? active.name : active.nameBn}
            </h3>
            <p className="text-xs sm:text-[14px] text-[#FFF5E8]/80 max-w-xl leading-relaxed mb-3">
              {lang === 'en' ? active.subtitle : active.subtitleBn}
            </p>
            <p className="text-xs text-[#C8A165] tracking-wide mb-6">
              {lang === 'en' ? active.notes : active.notesBn} ·{' '}
              <span className="text-white/75">
                {lang === 'en' ? active.releaseWindow : active.releaseWindowBn}
              </span>
            </p>

            {!showNotifyForm ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowNotifyForm(true)}
                  className="px-6 py-2.5 rounded-full bg-[#FFF5E8] hover:bg-[#C8A165] text-[#211B17] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bell className="w-4 h-4" />
                  <span>{t.notifyMe}</span>
                </button>
                {releases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIdx((prev) => (prev + 1) % releases.length)}
                    className="px-6 py-2.5 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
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
                    className="flex-1 h-10 px-4 rounded-full bg-white/10 border border-white/25 text-sm text-white placeholder:text-white/55 focus:outline-none focus:border-[#C8A165]"
                  />
                  <button
                    type="submit"
                    disabled={notifyStatus === 'loading'}
                    className="h-10 px-6 rounded-full bg-[#FFF5E8] hover:bg-white text-[#211B17] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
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
                      notifyStatus === 'error' ? 'text-red-300' : 'text-[#C8A165]'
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
