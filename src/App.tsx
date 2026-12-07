import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CAMPAIGN,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
  DEFAULT_SCENT_FAMILIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS_META,
  HERO_SLIDES,
  PRODUCTS,
  TESTIMONIALS,
  UPCOMING_RELEASES,
} from './data/catalog.ts';
import type {
  AuthUser,
  CampaignConfig,
  CartItem,
  CategoryCard,
  HeroSlide,
  Language,
  OrderRecord,
  PolicyPageSlug,
  Product,
  ProductCategory,
  ScentFamilyItem,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
  UpcomingRelease,
} from './types/khushboo.ts';
import { Navbar } from './components/Navbar.tsx';
import { HeroSlider } from './components/HeroSlider.tsx';
import { TopCategories } from './components/TopCategories.tsx';
import {
  AllFragrancesSection,
  BestsellersSection,
  CategoryShowcaseSection,
  CuratedLinesSection,
  FlashSaleSection,
  LoyaltyShowcaseSection,
  NewArrivalsSection,
  UpcomingBannerSection,
} from './components/CatalogSections.tsx';
import { ProductDetailPage } from './components/ProductDetailPage.tsx';
import {
  Footer,
  NewsletterSection,
  TestimonialsSection,
  TrustBadgesSection,
} from './components/CommunityAndFooter.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { AuthAndTrackModal } from './components/AuthAndTrackModal.tsx';
import { ShopPage } from './components/ShopPage.tsx';
import { AdminPage } from './components/AdminPage.tsx';
import { CustomerProfilePage } from './components/CustomerProfilePage.tsx';
import { PolicyAndContactPage } from './components/PolicyPages.tsx';
import { getVariantPricing } from './utils/pricing.ts';
import {
  trackMetaAddToCart,
  trackMetaPageView,
  trackMetaPurchase,
  trackMetaViewContent,
} from './utils/metaPixel.ts';

function getOrCreateClientKey(): string {
  const existing = window.localStorage.getItem('khushboo_client_key');
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
  const generated = `kb_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
  window.localStorage.setItem('khushboo_client_key', generated);
  return generated;
}

function normalizePath(raw: string): string {
  const [rawPath, rawSearch = ''] = raw.split('?');
  const trimmed = (rawPath || '/').replace(/\/+$/, '') || '/';
  if (trimmed === '/admin' || trimmed.startsWith('/admin/')) return '/admin';
  if (trimmed === '/shop') return rawSearch ? `/shop?${rawSearch}` : '/shop';
  if (trimmed === '/campaign' || trimmed.startsWith('/campaign/')) return trimmed;
  if (trimmed.startsWith('/product/') || trimmed.startsWith('/shop/product/')) return trimmed;
  if (trimmed === '/profile' || trimmed.startsWith('/profile/')) return '/profile';
  if (trimmed === '/refund-policy') return '/refund-policy';
  if (trimmed === '/privacy-policy') return '/privacy-policy';
  if (trimmed === '/terms-and-conditions') return '/terms-and-conditions';
  if (trimmed === '/help-and-contact' || trimmed === '/contact') return '/help-and-contact';
  return '/';
}

const POLICY_SLUGS: ReadonlySet<string> = new Set<PolicyPageSlug>([
  '/refund-policy',
  '/privacy-policy',
  '/terms-and-conditions',
  '/help-and-contact',
]);

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined'
      ? normalizePath(`${window.location.pathname}${window.location.search}`)
      : '/'
  );
  const [lang, setLang] = useState<Language>('en');
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [upcomingReleases, setUpcomingReleases] = useState<UpcomingRelease[]>(UPCOMING_RELEASES);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(TESTIMONIALS);
  const [testimonialsMeta, setTestimonialsMeta] =
    useState<TestimonialsConfig>(DEFAULT_TESTIMONIALS_META);
  const [categories, setCategories] = useState<CategoryCard[]>(DEFAULT_CATEGORIES);
  const [scentFamilies, setScentFamilies] = useState<ScentFamilyItem[]>(DEFAULT_SCENT_FAMILIES);
  const [campaigns, setCampaigns] = useState<CampaignConfig[]>(DEFAULT_CAMPAIGNS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [clientKey] = useState<string>(() =>
    typeof window !== 'undefined' ? getOrCreateClientKey() : 'kb_ssr_default'
  );

  // In-memory customer auth session token (never stored in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [myReviews, setMyReviews] = useState<Testimonial[]>([]);

  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'bag' | 'checkout'>('bag');
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{
    open: boolean;
    tab: 'account' | 'track';
    authMode: 'login' | 'register';
  }>({
    open: false,
    tab: 'account',
    authMode: 'login',
  });

  useEffect(() => {
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  }, [lang]);

  const navigate = useCallback((path: string) => {
    const next = normalizePath(path);
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentFull !== next) {
      window.history.pushState({}, '', next);
    }
    setCurrentPath(next);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(`${window.location.pathname}${window.location.search}`));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const refreshCatalog = useCallback(() => {
    fetch('/api/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.allProducts)) setProducts(data.allProducts);
        if (Array.isArray(data?.heroSlides) && data.heroSlides.length) {
          setHeroSlides(data.heroSlides);
        }
        if (Array.isArray(data?.upcomingReleases)) setUpcomingReleases(data.upcomingReleases);
        if (Array.isArray(data?.testimonials)) setTestimonials(data.testimonials);
        if (data?.testimonialsMeta) setTestimonialsMeta(data.testimonialsMeta);
        if (Array.isArray(data?.categories) && data.categories.length) {
          setCategories(data.categories);
        }
        if (Array.isArray(data?.scentFamilies)) {
          setScentFamilies(data.scentFamilies);
        }
        if (Array.isArray(data?.campaigns) && data.campaigns.length) {
          setCampaigns(data.campaigns);
        } else if (data?.campaign) {
          setCampaigns([data.campaign]);
        }
        if (data?.siteSettings) setSiteSettings(data.siteSettings);
      })
      .catch(() => {
        // Keep hydrated fallback data
      });
  }, []);

  useEffect(() => {
    refreshCatalog();

    fetch(`/api/wishlist?clientKey=${encodeURIComponent(clientKey)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.wishlist)) setWishlist(data.wishlist);
      })
      .catch(() => {});
  }, [clientKey, refreshCatalog]);

  // Fire Meta Pixel PageView automatically on route change and when Pixel ID loads
  useEffect(() => {
    if (currentPath === '/admin') return;
    trackMetaPageView(siteSettings.metaPixelId);
  }, [currentPath, siteSettings.metaPixelId]);

  const isProductRoute =
    currentPath.startsWith('/product/') || currentPath.startsWith('/shop/product/');
  const requestedProductSlug = currentPath.startsWith('/shop/product/')
    ? decodeURIComponent(currentPath.slice('/shop/product/'.length).split('/')[0] || '')
    : currentPath.startsWith('/product/')
    ? decodeURIComponent(currentPath.slice('/product/'.length).split('/')[0] || '')
    : '';
  const activeRouteProduct = isProductRoute
    ? products.find((p) => p.slug === requestedProductSlug || p.id === requestedProductSlug)
    : undefined;

  // Fire Meta Pixel ViewContent whenever a dedicated Product Detail Page opens
  useEffect(() => {
    if (!activeRouteProduct) return;
    trackMetaViewContent(activeRouteProduct, siteSettings.metaPixelId);
  }, [activeRouteProduct, siteSettings.metaPixelId]);

  const handleToggleWishlist = async (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers,
        body: JSON.stringify({ productId, clientKey }),
      });
      if (res.ok) {
        const data = (await res.json()) as { wishlist?: string[] };
        if (Array.isArray(data.wishlist)) setWishlist(data.wishlist);
      }
    } catch {
      // Optimistic state already updated
    }
  };

  const handleAddToCart = (product: Product, sizeLabel: string, qty = 1) => {
    const sizeObj = product.sizes.find((s) => s.label === sizeLabel) || product.sizes[0];
    if (sizeObj && sizeObj.inStock === false) return;

    if (sizeObj) {
      const unitValue = getVariantPricing(product, sizeObj).finalPrice * qty;
      trackMetaAddToCart(product, sizeObj.label, unitValue, siteSettings.metaPixelId);
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) => item.productId === product.id && item.sizeLabel === sizeLabel
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: Math.min(20, updated[existingIdx].quantity + qty),
        };
        return updated;
      }
      return [...prev, { productId: product.id, sizeLabel, quantity: qty }];
    });
  };

  const handleUpdateQty = (productId: string, sizeLabel: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.sizeLabel === sizeLabel
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string, sizeLabel: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.sizeLabel === sizeLabel))
    );
  };

  const handleBuyNow = (product: Product, sizeLabel: string, qty = 1) => {
    handleAddToCart(product, sizeLabel, qty);
    setCartInitialStep('checkout');
    setCartOpen(true);
  };

  const handleInspectProduct = useCallback(
    (product: Product) => {
      navigate(`/product/${encodeURIComponent(product.slug || product.id)}`);
    },
    [navigate]
  );

  const handleInspectById = useCallback(
    (productId: string) => {
      const found = products.find((p) => p.id === productId || p.slug === productId);
      if (found) handleInspectProduct(found);
    },
    [handleInspectProduct, products]
  );

  const handleSelectCategoryAndBrowse = useCallback(
    (cat: 'all' | ProductCategory) => {
      setActiveCategory(cat);
      navigate(cat === 'all' ? '/shop' : `/shop?category=${encodeURIComponent(cat)}`);
    },
    [navigate]
  );

  const handleExploreHero = useCallback(
    (target: string, ctaLabel?: string) => {
      const normalizedCta = (ctaLabel || '').trim().toLowerCase();
      if (target === 'all') {
        navigate('/shop');
        return;
      }
      if (categories.some((c) => c.id === target)) {
        navigate(`/shop?category=${encodeURIComponent(target)}`);
        return;
      }
      if (normalizedCta === 'shop now' || normalizedCta === 'shop all') {
        navigate('/shop');
        return;
      }
      if (normalizedCta.includes('shop attar')) {
        navigate('/shop?category=attar');
        return;
      }
      if (normalizedCta.includes('shop perfume')) {
        navigate('/shop?category=perfume');
        return;
      }
      if (normalizedCta.includes('shop combo')) {
        navigate('/shop?category=combo');
        return;
      }
      handleInspectById(target);
    },
    [categories, handleInspectById, navigate]
  );

  const handleAuthSuccess = async (
    loggedUser: AuthUser,
    token: string,
    initialOrders?: OrderRecord[]
  ) => {
    setUser(loggedUser);
    setAuthToken(token);
    if (Array.isArray(initialOrders)) {
      setUserOrders(initialOrders);
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          user?: AuthUser;
          orders?: OrderRecord[];
          wishlist?: string[];
          myReviews?: Testimonial[];
        };
        if (data.user) setUser(data.user);
        if (Array.isArray(data.orders)) setUserOrders(data.orders);
        if (Array.isArray(data.myReviews)) setMyReviews(data.myReviews);
        if (Array.isArray(data.wishlist) && data.wishlist.length > 0) {
          setWishlist((prev) => Array.from(new Set([...prev, ...data.wishlist!])));
        }
      }
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setUser(null);
    setAuthToken(null);
    setUserOrders([]);
    setMyReviews([]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Dedicated standalone Admin Panel route (/admin)
  if (currentPath === '/admin') {
    return <AdminPage onNavigate={navigate} onStorefrontSync={refreshCatalog} />;
  }

  const [routePath, routeSearch = ''] = currentPath.split('?');
  const shopParams = new URLSearchParams(routeSearch);
  const isShopRoute = routePath === '/shop';
  const isLegacyCampaignRoute =
    routePath === '/campaign' || routePath.startsWith('/campaign/');
  const shopFilter = shopParams.get('filter') || '';
  const shopCategoryParam = shopParams.get('category') || '';
  const shopCampaignSlug =
    shopParams.get('campaign') ||
    (routePath.startsWith('/campaign/')
      ? decodeURIComponent(routePath.slice('/campaign/'.length).split('/')[0] || '')
      : '');

  const activeShopCampaign =
    shopCampaignSlug || isLegacyCampaignRoute
      ? (shopCampaignSlug
          ? campaigns.find((c) => c.slug === shopCampaignSlug)
          : undefined) ||
        campaigns.find((c) => c.enabled) ||
        campaigns[0] ||
        DEFAULT_CAMPAIGN
      : undefined;

  const shopCategory: 'all' | ProductCategory =
    shopCategoryParam && shopCategoryParam !== 'all'
      ? (shopCategoryParam as ProductCategory)
      : 'all';

  return (
    <div
      id="top"
      lang={lang}
      className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1A1A1A] overflow-x-hidden max-w-full"
    >
      <Navbar
        lang={lang}
        onToggleLang={setLang}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        categories={categories}
        wishlistCount={wishlist.length}
        cartCount={cartCount}
        user={user}
        campaigns={campaigns}
        currentPath={currentPath}
        onNavigate={navigate}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => {
          setCartInitialStep('bag');
          setCartOpen(true);
        }}
        onOpenAuth={(mode = 'login') =>
          setAuthModal({ open: true, tab: 'account', authMode: mode })
        }
        onOpenTrackOrder={() =>
          setAuthModal({ open: true, tab: 'track', authMode: 'login' })
        }
        onLogout={handleLogout}
      />

      {routePath === '/profile' ? (
        <main className="flex-1">
          <CustomerProfilePage
            lang={lang}
            user={user}
            authToken={authToken}
            orders={userOrders}
            myReviews={myReviews}
            siteSettings={siteSettings}
            onAuthSuccess={handleAuthSuccess}
            onProfileUpdated={setUser}
            onReviewSubmitted={(review) => setMyReviews((prev) => [review, ...prev])}
            onLogout={handleLogout}
            onBackToStore={() => navigate('/')}
          />
        </main>
      ) : isProductRoute ? (
        <main className="flex-1">
          <ProductDetailPage
            product={activeRouteProduct}
            allProducts={products}
            categories={categories}
            testimonials={testimonials}
            userOrders={userOrders}
            lang={lang}
            wishlist={wishlist}
            user={user}
            authToken={authToken}
            siteSettings={siteSettings}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSelectCategoryAndBrowse={handleSelectCategoryAndBrowse}
            onInspectProduct={handleInspectProduct}
            onNavigate={navigate}
            onOpenAuth={(mode = 'login') =>
              setAuthModal({ open: true, tab: 'account', authMode: mode })
            }
            onReviewSubmitted={(review) => setMyReviews((prev) => [review, ...prev])}
          />
          <NewsletterSection lang={lang} />
        </main>
      ) : isShopRoute || isLegacyCampaignRoute ? (
        <main className="flex-1">
          <ShopPage
            products={products}
            categories={categories}
            scentFamilies={scentFamilies}
            campaigns={campaigns}
            lang={lang}
            wishlist={wishlist}
            searchQuery={searchQuery}
            activeCategory={shopCategory}
            isWhatsNew={shopFilter === 'new'}
            activeCampaign={activeShopCampaign}
            onClearSearch={() => setSearchQuery('')}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
            onNavigate={navigate}
          />
          <NewsletterSection lang={lang} />
        </main>
      ) : POLICY_SLUGS.has(routePath) ? (
        <main className="flex-1">
          <PolicyAndContactPage
            page={currentPath as PolicyPageSlug}
            lang={lang}
            siteSettings={siteSettings}
            user={user}
            onNavigate={navigate}
          />
        </main>
      ) : (
        <main className="flex-1">
          {/* 1. Panoramic Hero Carousel */}
          <HeroSlider
            slides={heroSlides}
            lang={lang}
            onExploreProduct={handleExploreHero}
          />

          {/* 2. Top Categories */}
          <TopCategories
            lang={lang}
            categories={categories}
            onSelectCategory={handleSelectCategoryAndBrowse}
          />

          {/* 3. All Products Filterable Grid */}
          <AllFragrancesSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
          />

          {/* 4. Curated Perfume Lines */}
          <CuratedLinesSection
            products={products}
            lang={lang}
            onSelectCategory={handleSelectCategoryAndBrowse}
            onInspect={handleInspectProduct}
          />

          {/* 5. Khushboo Privé / Loyalty & Rewards Tabs */}
          <LoyaltyShowcaseSection
            lang={lang}
            user={user}
            onOpenAuth={(mode = 'register') =>
              setAuthModal({ open: true, tab: 'account', authMode: mode })
            }
            onNavigateProfile={() => navigate('/profile')}
            onBrowseAll={() => navigate('/shop')}
          />

          {/* 6. New & Exclusive Carousel */}
          <NewArrivalsSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
            onViewAll={() => navigate('/shop?filter=new')}
          />

          {/* 7. Best Sellers & Flash Sale */}
          <BestsellersSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
            onViewAll={() => navigate('/shop')}
          />

          <FlashSaleSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
          />

          {/* 8. Category Editorial Showcases */}
          <CategoryShowcaseSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={handleInspectProduct}
            onSelectCategory={handleSelectCategoryAndBrowse}
          />

          <UpcomingBannerSection
            releases={upcomingReleases}
            lang={lang}
            showBanner={siteSettings.showUpcomingBanner}
          />

          {/* 9. What People Say */}
          <TestimonialsSection
            testimonials={testimonials}
            testimonialsMeta={testimonialsMeta}
            lang={lang}
            onInspectProduct={handleInspectById}
          />

          {/* 10. Service Highlights & Minimalist Newsletter */}
          <TrustBadgesSection lang={lang} />

          <NewsletterSection lang={lang} />
        </main>
      )}

      <Footer
        lang={lang}
        siteSettings={siteSettings}
        categories={categories}
        campaigns={campaigns}
        onSelectCategory={setActiveCategory}
        onNavigate={navigate}
        onOpenTrackOrder={() =>
          setAuthModal({ open: true, tab: 'track', authMode: 'login' })
        }
        onOpenAuth={() =>
          setAuthModal({ open: true, tab: 'account', authMode: 'login' })
        }
      />

      {/* Slide-Over Drawers */}
      <CartDrawer
        open={cartOpen}
        initialStep={cartInitialStep}
        onClose={() => {
          setCartOpen(false);
          setCartInitialStep('bag');
        }}
        items={cart}
        products={products}
        lang={lang}
        user={user}
        authToken={authToken}
        siteSettings={siteSettings}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOrderComplete={(order) => {
          trackMetaPurchase(order, siteSettings.metaPixelId);
          setUserOrders((prev) => [order, ...prev]);
          refreshCatalog();
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
        wishlistIds={wishlist}
        products={products}
        lang={lang}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onInspect={handleInspectProduct}
      />

      <AuthAndTrackModal
        open={authModal.open}
        initialTab={authModal.tab}
        initialAuthMode={authModal.authMode}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        lang={lang}
        user={user}
        orders={userOrders}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
        onOpenProfile={() => navigate('/profile')}
      />
    </div>
  );
}
