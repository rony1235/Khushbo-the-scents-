import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  FileText,
  Heart,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  CampaignConfig,
  CategoryCard,
  Language,
  ProductCategory,
} from '../types/khushboo.ts';
import { COPY } from '../i18n.ts';
import { DEFAULT_CATEGORIES } from '../data/catalog.ts';
import { KhushbooLogo } from './KhushbooLogo.tsx';

interface NavbarProps {
  lang: Language;
  onToggleLang: (lang: Language) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: 'all' | ProductCategory;
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  categories?: CategoryCard[];
  wishlistCount: number;
  cartCount: number;
  user: AuthUser | null;
  campaigns?: CampaignConfig[];
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenTrackOrder: () => void;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  searchQuery,
  onSearchChange,
  activeCategory,
  onSelectCategory,
  categories = DEFAULT_CATEGORIES,
  wishlistCount,
  cartCount,
  user,
  campaigns = [],
  currentPath,
  onNavigate,
  onOpenWishlist,
  onOpenCart,
  onOpenAuth,
  onOpenTrackOrder,
  onLogout,
}) => {
  const t = COPY[lang];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string>('collections');
  const headerRef = useRef<HTMLElement | null>(null);

  const activeCampaigns = campaigns.filter((c) => c.enabled);

  const [routePath, routeSearch = ''] = currentPath.split('?');
  const shopParams = new URLSearchParams(routeSearch);
  const isShopRoute = routePath === '/shop';
  const shopFilter = shopParams.get('filter') || '';
  const shopCategory = shopParams.get('category') || '';
  const shopCampaign = shopParams.get('campaign') || '';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    if (routePath !== '/') {
      onNavigate('/');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleWhatsNewClick = () => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    onSelectCategory('all');
    onNavigate('/shop?filter=new');
  };

  const handleCategoryClick = (cat: 'all' | ProductCategory) => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    onSelectCategory(cat);
    onNavigate(cat === 'all' ? '/shop' : `/shop?category=${encodeURIComponent(cat)}`);
  };

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
    if (value.trim() && !isShopRoute) {
      onNavigate('/shop');
    }
  };

  const handleCampaignClick = (slug: string) => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    onNavigate(`/shop?campaign=${encodeURIComponent(slug)}`);
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'K';

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-white border-b border-neutral-200 w-full max-w-full"
      >
        {/* TOP ROW: Logo ONLY (Left) | Search + EN/বাংলা + Cart + Auth (Right) */}
        <div className="max-w-[1600px] mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          {/* Left: ONLY <KhushbooLogo /> */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setUserMenuOpen(false);
              if (currentPath !== '/') {
                onNavigate('/');
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center shrink-0 group focus:outline-none py-0.5"
            aria-label={t.brand}
          >
            <KhushbooLogo
              className="h-10 sm:h-11 w-auto text-[#212121] transition-opacity duration-200 group-hover:opacity-80"
              label={t.brand}
            />
          </a>

          {/* Desktop Right Group (md+) */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {/* 1. Rounded Search Input Pill */}
            <div className="relative w-64 lg:w-80">
              <Search
                className="w-4 h-4 text-[#1A1A1A]/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full h-[38px] rounded-full border border-neutral-200 bg-[#FAFAFA] focus:bg-white pl-10 pr-8 text-[13px] text-[#1A1A1A] placeholder:text-[#1A1A1A]/45 focus:outline-none focus:border-[#1A1A1A]/40 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#1A1A1A] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Language Toggle Pill */}
            <div
              className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-0.5 shrink-0"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#161514] text-white' : 'text-[#1A1A1A]/65 hover:text-[#1A1A1A]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                lang="bn"
                onClick={() => onToggleLang('bn')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn' ? 'bg-[#161514] text-white' : 'text-[#1A1A1A]/65 hover:text-[#1A1A1A]'
                }`}
              >
                বাংলা
              </button>
            </div>

            {/* 3. Cart Pill Button (count badge rendered only when > 0) */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.yourBag}
              className="h-[38px] inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 px-4 text-[13px] font-medium text-[#1A1A1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#1A1A1A]" />
              <span>{lang === 'en' ? 'Cart' : 'কার্ট'}</span>
              {cartCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#7A8B6E] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* 4. Account Buttons: Sign In link + dark pill Sign Up OR My Profile dropdown */}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="h-[38px] inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 pl-1.5 pr-3 text-[13px] font-medium text-[#1A1A1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="w-6.5 h-6.5 rounded-full bg-[#161514] text-[#FAF9F6] text-xs font-semibold flex items-center justify-center">
                    {userInitial}
                  </span>
                  <span className="max-w-[100px] truncate">
                    {lang === 'en' ? 'My Profile' : user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#1A1A1A]/60" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 rounded-xl bg-white border border-neutral-200 shadow-[0_18px_40px_rgba(26,26,26,0.12)] py-2 z-50">
                    <div className="px-4 py-2 border-b border-neutral-100">
                      <p className="text-xs font-semibold text-[#1A1A1A] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#1A1A1A]/55 truncate">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile');
                      }}
                      className="w-full text-left px-4 py-2.5 text-[13px] text-[#1A1A1A] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                    >
                      <User className="w-4 h-4 text-[#C8A165]" />
                      <span>{t.manageAccount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate('/profile');
                      }}
                      className="w-full text-left px-4 py-2.5 text-[13px] text-[#1A1A1A] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#C8A165]" />
                      <span>{t.yourOrders}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenWishlist();
                      }}
                      className="w-full text-left px-4 py-2.5 text-[13px] text-[#1A1A1A] hover:bg-[#FAF9F6] flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Heart className="w-4 h-4 text-[#C8A165]" />
                        <span>{t.yourWishlist}</span>
                      </span>
                      {wishlistCount > 0 && (
                        <span className="text-[11px] font-semibold text-[#C8A165] tabular-nums">
                          {wishlistCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenTrackOrder();
                      }}
                      className="w-full text-left px-4 py-2.5 text-[13px] text-[#1A1A1A] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Package className="w-4 h-4 text-[#C8A165]" />
                      <span>{t.trackOrder}</span>
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left px-4 py-2.5 text-[13px] text-[#8E2424] hover:bg-[#FAF9F6] border-t border-neutral-100 mt-1 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t.logout}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="text-[13px] font-medium text-[#1A1A1A]/85 hover:text-[#1A1A1A] whitespace-nowrap cursor-pointer transition-colors"
                >
                  {t.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="bg-[#161514] hover:bg-[#2B1B13] text-white rounded-full h-[38px] px-5 text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                >
                  {t.signUp}
                </button>
              </div>
            )}
          </div>

          {/* Mobile Compact Top Controls (< 768px): Lang + Cart + Hamburger */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center p-0.5 rounded-full border border-neutral-200 bg-white shrink-0"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#161514] text-white' : 'text-[#1A1A1A]/65'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                lang="bn"
                onClick={() => onToggleLang('bn')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn' ? 'bg-[#161514] text-white' : 'text-[#1A1A1A]/65'
                }`}
              >
                বাংলা
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.yourBag}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              {cartCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#7A8B6E] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="w-9 h-9 rounded-full border border-neutral-200 flex items-center justify-center text-[#1A1A1A] hover:bg-[#FAF9F6] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Search Row (< 768px) */}
        <div className="md:hidden px-4 pb-2.5 bg-white">
          <div className="relative w-full">
            <Search
              className="w-4 h-4 text-[#1A1A1A]/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full h-9 pl-9 pr-9 rounded-full bg-[#FAFAFA] border border-neutral-200 text-xs text-[#1A1A1A] placeholder:text-[#1A1A1A]/45 focus:outline-none focus:border-[#1A1A1A]/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#1A1A1A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* BOTTOM NAVIGATION ROW (Desktop md+): Left-aligned What's New + Dynamic Categories + Active Campaign Pills */}
        <div className="hidden md:block border-t border-neutral-100 bg-white">
          <nav
            aria-label="Primary Collections"
            className="max-w-[1600px] mx-auto px-4 sm:px-8 py-2.5 flex items-center gap-6 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={handleWhatsNewClick}
              className={`whitespace-nowrap shrink-0 text-[13.5px] font-medium transition-colors cursor-pointer py-1 ${
                isShopRoute && shopFilter === 'new'
                  ? 'text-[#1A1A1A] underline underline-offset-8 decoration-2'
                  : 'text-[#1A1A1A]/80 hover:text-[#1A1A1A]'
              }`}
            >
              {t.navWhatsNew}
            </button>

            {categories.map((cat) => {
              const label = lang === 'en' ? cat.label : cat.labelBn || cat.label;
              const isActive =
                isShopRoute && !shopFilter && !shopCampaign && shopCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`whitespace-nowrap shrink-0 text-[13.5px] font-medium transition-colors cursor-pointer py-1 ${
                    isActive
                      ? 'text-[#1A1A1A] underline underline-offset-8 decoration-2'
                      : 'text-[#1A1A1A]/80 hover:text-[#1A1A1A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {/* Active Campaigns Immediately Next to Last Category (Left-Aligned Together) */}
            {activeCampaigns.map((camp) => {
              const isCurrent =
                (isShopRoute && shopCampaign === camp.slug) ||
                routePath === `/campaign/${camp.slug}` ||
                (routePath === '/campaign' && camp.slug === activeCampaigns[0]?.slug);
              const campLabel =
                lang === 'en'
                  ? camp.navLabel || camp.title
                  : camp.navLabelBn || camp.titleBn || camp.navLabel;
              return (
                <button
                  key={camp.id || camp.slug}
                  type="button"
                  onClick={() => handleCampaignClick(camp.slug)}
                  className={`bg-[#3B2618] hover:bg-[#2B1B13] text-white rounded-lg px-3 py-1.5 flex items-center gap-2 shrink-0 whitespace-nowrap text-xs font-medium transition-all cursor-pointer ${
                    isCurrent ? 'ring-2 ring-[#E6C280] ring-offset-1' : ''
                  }`}
                >
                  <span className="bg-[#E6C280] text-[#1A1A1A] text-[9.5px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-1 uppercase tracking-wide leading-none">
                    <Megaphone className="w-2.5 h-2.5 shrink-0" />
                    <span>{lang === 'en' ? 'CAMPAIGN' : 'ক্যাম্পেইন'}</span>
                  </span>
                  <span>{campLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Slide-Over Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex justify-end bg-black/55 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav
            aria-label="Mobile Navigation"
            onClick={(e) => e.stopPropagation()}
            className="w-[86%] max-w-xs bg-[#FAF9F6] h-full flex flex-col justify-between shadow-2xl p-5 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <KhushbooLogo className="h-8 w-auto text-[#212121]" label={t.brand} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeCampaigns.length > 0 && (
                <div className="mt-4 space-y-2">
                  {activeCampaigns.map((camp) => {
                    const campLabel =
                      lang === 'en'
                        ? camp.navLabel || camp.title
                        : camp.navLabelBn || camp.titleBn || camp.navLabel;
                    return (
                      <button
                        key={camp.id || camp.slug}
                        type="button"
                        onClick={() => handleCampaignClick(camp.slug)}
                        className="w-full bg-[#3B2618] text-white rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span className="bg-[#E6C280] text-[#1A1A1A] text-[9.5px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-1 uppercase shrink-0">
                            <Megaphone className="w-2.5 h-2.5" />
                            <span>{lang === 'en' ? 'CAMPAIGN' : 'ক্যাম্পেইন'}</span>
                          </span>
                          <span className="truncate">{campLabel}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Accordion 1: Collections */}
              <div className="mt-5 border-b border-neutral-200 pb-3">
                <button
                  type="button"
                  onClick={() =>
                    setMobileAccordion((prev) => (prev === 'collections' ? '' : 'collections'))
                  }
                  className="w-full flex items-center justify-between py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]/75 cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Collections' : 'কালেকশন'}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      mobileAccordion === 'collections' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {mobileAccordion === 'collections' && (
                  <div className="space-y-1 mt-1.5">
                    <button
                      type="button"
                      onClick={() => handleCategoryClick('all')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        isShopRoute && !shopFilter && !shopCampaign && !shopCategory
                          ? 'bg-[#161514] text-white'
                          : 'text-[#1A1A1A] hover:bg-white'
                      }`}
                    >
                      {lang === 'en' ? 'All Products' : 'সব প্রোডাক্ট'}
                    </button>
                    <button
                      type="button"
                      onClick={handleWhatsNewClick}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        isShopRoute && shopFilter === 'new'
                          ? 'bg-[#161514] text-white'
                          : 'text-[#1A1A1A] hover:bg-white'
                      }`}
                    >
                      {t.navWhatsNew}
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryClick(cat.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                          isShopRoute && !shopFilter && !shopCampaign && shopCategory === cat.id
                            ? 'bg-[#161514] text-white'
                            : 'text-[#1A1A1A] hover:bg-white'
                        }`}
                      >
                        {lang === 'en' ? cat.label : cat.labelBn || cat.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Accordion 2: Discover & Offers */}
              <div className="mt-2 border-b border-neutral-200 pb-3">
                <button
                  type="button"
                  onClick={() => setMobileAccordion((prev) => (prev === 'discover' ? '' : 'discover'))}
                  className="w-full flex items-center justify-between py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1A1A1A]/75 cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Curated & Offers' : 'বাছাইকৃত ও অফার'}</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      mobileAccordion === 'discover' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {mobileAccordion === 'discover' && (
                  <div className="space-y-1 mt-1.5">
                    <button
                      type="button"
                      onClick={() => scrollToSection('curated-lines')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1A1A1A] hover:bg-white cursor-pointer"
                    >
                      {t.curatedLinesKicker}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('flash-sale')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1A1A1A] hover:bg-white cursor-pointer"
                    >
                      {t.flashSaleTitle}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('bestsellers')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1A1A1A] hover:bg-white cursor-pointer"
                    >
                      {t.bestsellersTitle}
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('loyalty-showcase')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-[#1A1A1A] hover:bg-white flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C8A165]" />
                      <span>{t.loyaltyKicker}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Services */}
              <div className="mt-4 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenTrackOrder();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-[#1A1A1A] hover:bg-white cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Package className="w-4 h-4 text-[#C8A165]" />
                    <span>{t.trackOrder}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenWishlist();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-[#1A1A1A] hover:bg-white cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-[#C8A165]" />
                    <span>{t.yourWishlist}</span>
                  </span>
                  {wishlistCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#C8A165] text-white text-[11px] font-semibold tabular-nums">
                      {wishlistCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-200 space-y-2.5">
              {user ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('/profile');
                    }}
                    className="w-full h-10 rounded-full bg-[#161514] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <User className="w-4 h-4" />
                    <span>{t.yourOrders}</span>
                  </button>
                  {onLogout && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full h-9 rounded-full border border-neutral-200 text-xs font-medium text-[#8E2424] cursor-pointer"
                    >
                      {t.logout}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="h-10 rounded-full border border-neutral-300 bg-white text-[#1A1A1A] text-sm font-medium cursor-pointer"
                  >
                    {t.signIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('register');
                    }}
                    className="h-10 rounded-full bg-[#161514] text-white text-sm font-medium cursor-pointer"
                  >
                    {t.signUp}
                  </button>
                </div>
              )}
              <p className="text-[11px] text-center text-[#1A1A1A]/55">{t.slogan}</p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
