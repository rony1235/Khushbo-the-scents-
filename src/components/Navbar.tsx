import React, { useState } from 'react';
import {
  Heart,
  Megaphone,
  Menu,
  Package,
  Search,
  ShoppingCart,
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
}) => {
  const t = COPY[lang];
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [whatsNewActive, setWhatsNewActive] = useState(false);

  const activeCampaigns = campaigns.filter((c) => c.enabled);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (currentPath !== '/') {
      onNavigate('/');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleWhatsNewClick = () => {
    setWhatsNewActive(true);
    onSelectCategory('all');
    scrollToSection('new-arrivals');
  };

  const handleCategoryClick = (cat: 'all' | ProductCategory) => {
    setWhatsNewActive(false);
    onSelectCategory(cat);
    scrollToSection('all-fragrances');
  };

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
    if (value.trim()) {
      if (currentPath !== '/') {
        onNavigate('/');
      }
      window.setTimeout(() => {
        document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    }
  };

  const handleCampaignClick = (slug: string) => {
    setMobileMenuOpen(false);
    setWhatsNewActive(false);
    onNavigate(`/campaign/${slug}`);
  };

  const searchPlaceholder =
    lang === 'en' ? 'Search perfumes, attar, gift sets.' : 'পারফিউম, আতর, গিফট সেট খুঁজুন।';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-neutral-200 w-full max-w-full">
        {/* TOP ROW: Logo Left · Search + EN/বাংলা + Cart + Wishlist + Track Order + Sign In/Sign Up Right */}
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-2.5 md:py-3.5 flex items-center justify-between gap-2 md:gap-4">
          {/* Left: Custom Khushboo Logo SVG */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setWhatsNewActive(false);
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
              className="h-9 sm:h-10 md:h-11 lg:h-12 w-auto text-[#212121] transition-opacity duration-200 group-hover:opacity-80"
              label={t.brand}
            />
          </a>

          {/* Desktop Right Group (md+) */}
          <div className="hidden md:flex items-center gap-2.5 lg:gap-3 shrink-0">
            {/* 1. Rounded Search Input Pill */}
            <div className="relative w-52 lg:w-72 xl:w-80">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full rounded-full border border-neutral-200 bg-white pl-10 pr-8 py-2 text-sm text-[#121212] placeholder:text-neutral-400 focus:outline-none focus:border-[#0D2B22] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#121212] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Language Toggle Pill (EN / বাংলা) */}
            <div
              className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-0.5 shrink-0"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#161514] text-white' : 'text-neutral-600 hover:text-[#121212]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                lang="bn"
                onClick={() => onToggleLang('bn')}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn' ? 'bg-[#161514] text-white' : 'text-neutral-600 hover:text-[#121212]'
                }`}
              >
                বাংলা
              </button>
            </div>

            {/* 3. Cart Pill Button */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.yourBag}
              className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 px-4 py-2 text-sm font-medium text-[#121212] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#121212]" />
              <span>{lang === 'en' ? 'Cart' : 'ব্যাগ'}</span>
              {cartCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#161514] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* 4. Wishlist Heart Icon & Track Order Link */}
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={t.yourWishlist}
              title={t.yourWishlist}
              className="relative w-9 h-9 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 flex items-center justify-center text-[#121212] transition-colors shrink-0 cursor-pointer"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#0D2B22] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="hidden xl:inline-flex items-center px-1.5 py-1.5 text-sm font-medium text-neutral-700 hover:text-[#121212] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {t.trackOrder}
            </button>

            {/* 5. Account Controls: Sign In + Sign Up (logged out) OR My Profile (logged in) */}
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('/profile')}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/profile'
                    ? 'bg-[#0D2B22] text-[#EAD8C8] ring-1 ring-[#C8A464]'
                    : 'bg-[#161514] hover:bg-[#0D2B22] text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'My Profile' : 'আমার প্রোফাইল'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-2 py-1.5 text-sm font-medium text-[#121212]/85 hover:text-[#121212] whitespace-nowrap cursor-pointer transition-colors"
                >
                  {t.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="bg-[#161514] hover:bg-[#0D2B22] text-white rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
                >
                  {lang === 'en' ? 'Sign Up' : 'সাইন আপ'}
                </button>
              </div>
            )}
          </div>

          {/* Mobile Compact Controls (< 768px) */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <div
              className="inline-flex items-center p-0.5 rounded-full border border-neutral-200 bg-white shrink-0"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#161514] text-white' : 'text-neutral-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                lang="bn"
                onClick={() => onToggleLang('bn')}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn' ? 'bg-[#161514] text-white' : 'text-neutral-600'
                }`}
              >
                বাংলা
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#121212] hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            >
              {mobileSearchOpen ? <X className="w-[17px] h-[17px]" /> : <Search className="w-[17px] h-[17px]" />}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.yourBag}
              className="relative w-8 h-8 rounded-full flex items-center justify-center text-[#121212] hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-[17px] h-[17px]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#161514] text-white text-[9.5px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#121212] hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* BOTTOM NAVIGATION ROW (Desktop md+): What's New + Dynamic Categories + Active Campaign Badges */}
        <div className="hidden md:block border-t border-neutral-100 bg-white">
          <nav
            aria-label="Primary Collections"
            className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-7 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={handleWhatsNewClick}
              className={`whitespace-nowrap shrink-0 text-[15px] font-medium py-0.5 border-b-2 transition-colors cursor-pointer ${
                currentPath === '/' && whatsNewActive
                  ? 'text-[#121212] border-[#121212]'
                  : 'text-neutral-700 border-transparent hover:text-[#121212]'
              }`}
            >
              {lang === 'en' ? "What's New" : 'নতুন এসেছে'}
            </button>

            {categories.map((cat) => {
              const label = lang === 'en' ? cat.label : cat.labelBn || cat.label;
              const isActive = currentPath === '/' && !whatsNewActive && activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`whitespace-nowrap shrink-0 text-[15px] font-medium py-0.5 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#121212] border-[#121212]'
                      : 'text-neutral-700 border-transparent hover:text-[#121212]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {/* Active Campaign Espresso Pills with Gold CAMPAIGN Inner Badge */}
            {activeCampaigns.map((camp) => {
              const isCurrent =
                currentPath === `/campaign/${camp.slug}` ||
                (currentPath === '/campaign' && camp.slug === activeCampaigns[0]?.slug);
              const campLabel =
                lang === 'en'
                  ? camp.navLabel || camp.title
                  : camp.navLabelBn || camp.titleBn || camp.navLabel;
              return (
                <button
                  key={camp.id || camp.slug}
                  type="button"
                  onClick={() => handleCampaignClick(camp.slug)}
                  className={`bg-[#3B2618] hover:bg-[#2a1b11] text-white rounded-lg px-3 py-1.5 flex items-center gap-2 shrink-0 whitespace-nowrap text-sm font-medium transition-all cursor-pointer ${
                    isCurrent ? 'ring-2 ring-[#E6C280] ring-offset-1' : ''
                  }`}
                >
                  <span className="bg-[#E6C280] text-[#2A1A10] text-[10px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-1 uppercase tracking-wide leading-none">
                    <Megaphone className="w-3 h-3 shrink-0" />
                    <span>{lang === 'en' ? 'CAMPAIGN' : 'ক্যাম্পেইন'}</span>
                  </span>
                  <span>{campLabel}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Expandable Mobile Search Bar Dropdown */}
        {mobileSearchOpen && (
          <div className="md:hidden px-3 pb-3 pt-1 bg-white border-t border-neutral-100">
            <div className="relative w-full">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full h-10 pl-9 pr-9 rounded-full bg-neutral-50 border border-neutral-200 text-sm text-[#121212] placeholder:text-neutral-400 focus:outline-none focus:border-[#0D2B22]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#121212] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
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
            className="w-[82%] max-w-xs bg-white h-full flex flex-col justify-between shadow-2xl p-5 overflow-y-auto"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <KhushbooLogo className="h-8 w-auto text-[#212121]" label={t.brand} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full hover:bg-[#F5EFE6] flex items-center justify-center cursor-pointer"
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
                        className="w-full bg-[#3B2618] hover:bg-[#2a1b11] text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm font-medium cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <span className="bg-[#E6C280] text-[#2A1A10] text-[9.5px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-1 uppercase shrink-0">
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

              <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500 font-semibold mt-5 mb-2.5">
                {lang === 'en' ? 'Collections' : 'কালেকশন'}
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={handleWhatsNewClick}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    currentPath === '/' && whatsNewActive
                      ? 'bg-[#0D2B22] text-white'
                      : 'text-[#121212] hover:bg-[#F5EFE6]'
                  }`}
                >
                  {lang === 'en' ? "What's New" : 'নতুন এসেছে'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCategoryClick('all')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    currentPath === '/' && !whatsNewActive && activeCategory === 'all'
                      ? 'bg-[#0D2B22] text-white'
                      : 'text-[#121212] hover:bg-[#F5EFE6]'
                  }`}
                >
                  {t.navAll}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      currentPath === '/' && !whatsNewActive && activeCategory === cat.id
                        ? 'bg-[#0D2B22] text-white'
                        : 'text-[#121212] hover:bg-[#F5EFE6]'
                    }`}
                  >
                    {lang === 'en' ? cat.label : cat.labelBn || cat.label}
                  </button>
                ))}
              </div>

              <p className="text-[11px] uppercase tracking-[0.16em] text-neutral-500 font-semibold mt-6 mb-2.5">
                {lang === 'en' ? 'Services' : 'সেবা'}
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenTrackOrder();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#121212] hover:bg-[#F5EFE6] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Package className="w-4 h-4 text-[#0D2B22]" />
                    <span>{t.trackOrder}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenWishlist();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#121212] hover:bg-[#F5EFE6] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Heart className="w-4 h-4 text-[#0D2B22]" />
                    <span>{t.yourWishlist}</span>
                  </span>
                  {wishlistCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0D2B22] text-white text-[11px] font-semibold tabular-nums">
                      {wishlistCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-200 space-y-2.5">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('/profile');
                  }}
                  className="w-full h-11 rounded-full bg-[#161514] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>{lang === 'en' ? 'My Profile' : 'আমার প্রোফাইল'}</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="h-10 rounded-full border border-neutral-300 text-[#121212] text-sm font-medium cursor-pointer"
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
                    {lang === 'en' ? 'Sign Up' : 'সাইন আপ'}
                  </button>
                </div>
              )}
              <p className="text-[11px] text-center text-neutral-500">{t.slogan}</p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
