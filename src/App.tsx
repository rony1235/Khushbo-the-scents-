import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CAMPAIGN,
  DEFAULT_CAMPAIGNS,
  DEFAULT_CATEGORIES,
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
  AttarCollectionSection,
  BestsellersSection,
  ComboOffersSection,
  NewArrivalsSection,
  PerfumeCollectionSection,
  UpcomingBannerSection,
} from './components/CatalogSections.tsx';
import { ProductModal } from './components/ProductModal.tsx';
import {
  Footer,
  NewsletterSection,
  TestimonialsSection,
  TrustBadgesSection,
} from './components/CommunityAndFooter.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { AuthAndTrackModal } from './components/AuthAndTrackModal.tsx';
import { CampaignPage } from './components/CampaignPage.tsx';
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
  const trimmed = raw.replace(/\/+$/, '') || '/';
  if (trimmed === '/admin' || trimmed.startsWith('/admin/')) return '/admin';
  if (trimmed === '/campaign' || trimmed.startsWith('/campaign/')) return trimmed;
  if (trimmed === '/profile' || trimmed.startsWith('/profile/')) return '/profile';
  if (trimmed === '/refund-policy') return '/refund-policy';
  if (trimmed === '/privacy-policy') return '/privacy-policy';
  if (trimmed === '/terms-and-conditions') return '/terms-and-conditions';
  if (trimmed === '/help-and-contact') return '/help-and-contact';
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
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [lang, setLang] = useState<Language>('en');
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(HERO_SLIDES);
  const [upcomingReleases, setUpcomingReleases] = useState<UpcomingRelease[]>(UPCOMING_RELEASES);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(TESTIMONIALS);
  const [testimonialsMeta, setTestimonialsMeta] =
    useState<TestimonialsConfig>(DEFAULT_TESTIMONIALS_META);
  const [categories, setCategories] = useState<CategoryCard[]>(DEFAULT_CATEGORIES);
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

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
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
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    setCurrentPath(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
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

  // Fire Meta Pixel ViewContent whenever a fragrance modal opens
  useEffect(() => {
    if (!inspectedProduct) return;
    trackMetaViewContent(inspectedProduct, siteSettings.metaPixelId);
  }, [inspectedProduct, siteSettings.metaPixelId]);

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

  const handleInspectById = (productId: string) => {
    const found = products.find((p) => p.id === productId);
    if (found) setInspectedProduct(found);
  };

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

  const isCampaignRoute =
    currentPath === '/campaign' || currentPath.startsWith('/campaign/');
  const requestedCampaignSlug = currentPath.startsWith('/campaign/')
    ? currentPath.slice('/campaign/'.length).split('/')[0]
    : '';
  const resolvedCampaign =
    (requestedCampaignSlug
      ? campaigns.find((c) => c.slug === requestedCampaignSlug)
      : undefined) ||
    campaigns.find((c) => c.enabled) ||
    campaigns[0] ||
    DEFAULT_CAMPAIGN;

  return (
    <div
      id="top"
      lang={lang}
      className="min-h-screen flex flex-col bg-white text-[#121212] overflow-x-hidden max-w-full"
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
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={(mode = 'login') =>
          setAuthModal({ open: true, tab: 'account', authMode: mode })
        }
        onOpenTrackOrder={() =>
          setAuthModal({ open: true, tab: 'track', authMode: 'login' })
        }
      />

      {currentPath === '/profile' ? (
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
      ) : isCampaignRoute ? (
        <main className="flex-1">
          <CampaignPage
            campaign={resolvedCampaign}
            campaigns={campaigns}
            products={products}
            lang={lang}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
            onSelectCampaign={(slug) => navigate(`/campaign/${slug}`)}
            onBackToStore={() => navigate('/')}
          />
        </main>
      ) : POLICY_SLUGS.has(currentPath) ? (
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
          <HeroSlider
            slides={heroSlides}
            lang={lang}
            onExploreProduct={handleInspectById}
          />

          <TopCategories
            lang={lang}
            categories={categories}
            onSelectCategory={(cat) => setActiveCategory(cat)}
          />

          <AllFragrancesSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
          />

          <NewArrivalsSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
          />

          <BestsellersSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
          />

          <AttarCollectionSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
            onViewAllAttars={() => {
              setActiveCategory('attar');
              document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          <ComboOffersSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
            onExploreCombos={() => {
              setActiveCategory('combo');
              document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />

          <PerfumeCollectionSection
            products={products}
            lang={lang}
            categories={categories}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onInspect={setInspectedProduct}
          />

          <UpcomingBannerSection
            releases={upcomingReleases}
            lang={lang}
            showBanner={siteSettings.showUpcomingBanner}
          />

          <TestimonialsSection
            testimonials={testimonials}
            testimonialsMeta={testimonialsMeta}
            lang={lang}
            onInspectProduct={handleInspectById}
          />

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

      {/* Interactive Modals & Slide-Over Drawers */}
      <ProductModal
        key={inspectedProduct?.id || 'none'}
        product={inspectedProduct}
        lang={lang}
        isWishlisted={inspectedProduct ? wishlist.includes(inspectedProduct.id) : false}
        onClose={() => setInspectedProduct(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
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
        onInspect={setInspectedProduct}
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
