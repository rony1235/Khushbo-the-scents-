import React, { useState } from 'react';
import {
  Heart,
  Menu,
  Package,
  Search,
  ShoppingBag,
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
  campaign?: CampaignConfig;
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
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
  campaign,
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
  const navCategoryLinks: ['all' | ProductCategory, string][] = [
    ['all', t.navAll],
    ...categories.map((cat): [ProductCategory, string] => [
      cat.id,
      lang === 'en' ? cat.label : cat.labelBn || cat.label,
    ]),
  ];

  const handleNavClick = (cat: 'all' | ProductCategory) => {
    onSelectCategory(cat);
    setMobileMenuOpen(false);
    if (currentPath !== '/') {
      onNavigate('/');
      window.setTimeout(() => {
        document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
      return;
    }
    const el = document.getElementById('all-fragrances');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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

  const handleCampaignClick = () => {
    setMobileMenuOpen(false);
    onNavigate('/campaign');
  };

  const campaignEnabled = Boolean(campaign?.enabled);
  const campaignLabel = lang === 'en' ? campaign?.navLabel || 'Campaign Sale' : campaign?.navLabelBn || 'ক্যাম্পেইন অফার';
  const isCampaignRoute = currentPath === '/campaign';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#121212]/10 w-full max-w-full">
        <div className="max-w-[1400px] mx-auto px-3 py-2.5 md:px-6 lg:px-10 md:py-0 md:h-16 flex items-center justify-between gap-2 md:gap-6">
          {/* Left: Compact Khushboo Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              if (currentPath !== '/') {
                onNavigate('/');
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-2 shrink-0 group focus:outline-none"
          >
            <span className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-[#0D2B22] text-[#EAD8C8] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M9 4h6M10 4v3l-4 4v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-8l-4-4V4" />
                <circle cx="12" cy="14" r="2" />
              </svg>
            </span>
            <span className="font-editorial text-base md:text-xl font-semibold tracking-[0.12em] md:tracking-[0.14em] text-[#121212] whitespace-nowrap">
              {t.brand}
            </span>
          </a>

          {/* Center (Desktop md+): Nav Links + Optional Campaign Link + Search Input */}
          <div className="hidden md:flex flex-1 max-w-3xl items-center justify-center gap-4 lg:gap-5 min-w-0">
            <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13px] font-medium text-[#121212]/70 shrink-0">
              {navCategoryLinks.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleNavClick(key)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                    currentPath === '/' && activeCategory === key
                      ? 'text-[#121212] border-[#121212]'
                      : 'border-transparent hover:text-[#121212]'
                  }`}
                >
                  {label}
                </button>
              ))}

              {campaignEnabled && (
                <button
                  type="button"
                  onClick={handleCampaignClick}
                  className={`whitespace-nowrap shrink-0 px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isCampaignRoute
                      ? 'bg-[#0D2B22] text-[#EAD8C8] ring-1 ring-[#C8A464]'
                      : 'bg-[#0D2B22]/10 text-[#0D2B22] hover:bg-[#0D2B22] hover:text-[#EAD8C8] border border-[#0D2B22]/20'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#C8A464]" />
                  <span>{campaignLabel}</span>
                </button>
              )}
            </nav>

            <div className="relative w-full max-w-[260px] xl:max-w-[290px]">
              <Search
                className="w-4 h-4 text-[#121212]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full h-9 pl-9 pr-8 rounded-full bg-[#F5EFE6]/85 border border-[#121212]/10 text-[13px] text-[#121212] placeholder:text-[#121212]/45 focus:outline-none focus:border-[#0D2B22] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#121212]/50 hover:text-[#121212] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Controls: Mobile fits cleanly inside viewport without clipping */}
          <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
            {/* Compact EN / বাং Toggle */}
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[#F5EFE6] border border-[#121212]/10 shrink-0"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                className={`px-2 py-1 rounded-full text-[10.5px] md:text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#121212] text-white' : 'text-[#121212]/70 hover:text-[#121212]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('bn')}
                className={`px-2 py-1 rounded-full text-[10.5px] md:text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'bn' ? 'bg-[#121212] text-white' : 'text-[#121212]/70 hover:text-[#121212]'
                }`}
              >
                বাং
              </button>
            </div>

            {/* Mobile Search Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-[#121212] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            >
              {mobileSearchOpen ? <X className="w-[17px] h-[17px]" /> : <Search className="w-[17px] h-[17px]" />}
            </button>

            {/* Desktop Track Order */}
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="hidden xl:inline-flex items-center px-2.5 py-1.5 text-xs font-medium text-[#121212]/75 hover:text-[#121212] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.trackOrder}
            </button>

            {/* Desktop Wishlist */}
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={t.yourWishlist}
              className="hidden md:flex relative w-9 h-9 rounded-full items-center justify-center text-[#121212] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#0D2B22] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart Button (Mobile & Desktop) */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={t.yourBag}
              className="relative w-8 h-8 md:w-auto md:px-3 md:h-9 rounded-full flex items-center justify-center gap-1.5 text-[#121212] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            >
              <ShoppingBag className="w-[17px] h-[17px] md:w-[18px] md:h-[18px]" />
              <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
                {lang === 'en' ? 'Cart' : 'ব্যাগ'}
              </span>
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 md:static min-w-[16px] h-[16px] md:min-w-[18px] md:h-[18px] px-1 rounded-full bg-[#121212] text-white text-[9.5px] md:text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Desktop Sign In / My Account */}
            <button
              type="button"
              onClick={() => (user ? onNavigate('/profile') : onOpenAuth())}
              className={`hidden md:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPath === '/profile'
                  ? 'bg-[#0D2B22] text-[#EAD8C8] ring-1 ring-[#C8A464]'
                  : 'bg-[#121212] text-white hover:bg-[#0D2B22]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[140px] truncate">
                {user
                  ? lang === 'en'
                    ? 'My Account / Orders'
                    : 'আমার অ্যাকাউন্ট'
                  : t.signIn}
              </span>
            </button>

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-8 h-8 rounded-full flex items-center justify-center text-[#121212] hover:bg-[#F5EFE6] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>

        {/* Expandable Mobile Search Bar Dropdown */}
        {mobileSearchOpen && (
          <div className="md:hidden px-3 pb-3 pt-1 bg-white border-t border-[#121212]/8">
            <div className="relative w-full">
              <Search
                className="w-4 h-4 text-[#121212]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full h-10 pl-9 pr-9 rounded-full bg-[#F5EFE6] border border-[#121212]/10 text-sm text-[#121212] placeholder:text-[#121212]/45 focus:outline-none focus:border-[#0D2B22]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#121212]/50 hover:text-[#121212] cursor-pointer"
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
              <div className="flex items-center justify-between pb-4 border-b border-[#121212]/10">
                <span className="font-editorial text-lg font-semibold tracking-[0.14em] text-[#121212]">
                  {t.brand}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-8 h-8 rounded-full hover:bg-[#F5EFE6] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {campaignEnabled && (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={handleCampaignClick}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isCampaignRoute
                        ? 'bg-[#0D2B22] text-[#EAD8C8]'
                        : 'bg-[#0D2B22]/10 text-[#0D2B22] border border-[#0D2B22]/20'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#C8A464]" />
                      <span>{campaignLabel}</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#C8A464]">
                      {lang === 'en' ? 'Live' : 'চলছে'}
                    </span>
                  </button>
                </div>
              )}

              <p className="text-[11px] uppercase tracking-[0.16em] text-[#121212]/50 font-semibold mt-5 mb-2.5">
                {lang === 'en' ? 'Collections' : 'কালেকশন'}
              </p>
              <div className="space-y-1">
                {navCategoryLinks.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleNavClick(key)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      currentPath === '/' && activeCategory === key
                        ? 'bg-[#0D2B22] text-white'
                        : 'text-[#121212] hover:bg-[#F5EFE6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <p className="text-[11px] uppercase tracking-[0.16em] text-[#121212]/50 font-semibold mt-6 mb-2.5">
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

            <div className="pt-4 border-t border-[#121212]/10 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (user) {
                    onNavigate('/profile');
                  } else {
                    onOpenAuth();
                  }
                }}
                className="w-full h-11 rounded-full bg-[#121212] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>
                  {user
                    ? lang === 'en'
                      ? `${user.name.split(' ')[0]} · My Account / Orders`
                      : `${user.name.split(' ')[0]} · আমার অ্যাকাউন্ট`
                    : t.signIn}
                </span>
              </button>
              <p className="text-[11px] text-center text-[#121212]/55">{t.slogan}</p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
