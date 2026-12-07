import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  AdminAnalytics,
  CampaignConfig,
  CategoryCard,
  Coupon,
  CustomerInquiry,
  HeroSlide,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  ScentFamilyItem,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
  UpcomingRelease,
} from '../types/khushboo.ts';
import { getVariantPricing } from '../utils/pricing.ts';
import { AdminProductEditorModal } from './admin/AdminProductEditorModal.tsx';
import {
  AdminCampaignEditor,
  AdminHomepageContentEditor,
} from './admin/AdminContentEditors.tsx';
import { AdminCouponsManager } from './admin/AdminCouponsManager.tsx';
import { AdminSalesAnalytics } from './admin/AdminSalesAnalytics.tsx';
import { InvoiceModal } from './InvoiceModal.tsx';
import { KhushbooLogo } from './KhushbooLogo.tsx';
import { exportCourierCsv, type CourierProvider } from '../utils/csvExport.ts';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'coupons'
  | 'inquiries'
  | 'campaign'
  | 'content';

interface AdminDashboardPayload {
  analytics: AdminAnalytics;
  products: Product[];
  orders: OrderRecord[];
  heroSlides: HeroSlide[];
  upcomingReleases: UpcomingRelease[];
  testimonials: Testimonial[];
  testimonialsMeta: TestimonialsConfig;
  categories: CategoryCard[];
  scentFamilies?: ScentFamilyItem[];
  campaign: CampaignConfig;
  campaigns?: CampaignConfig[];
  coupons?: Coupon[];
  siteSettings: SiteSettings;
  inquiries?: CustomerInquiry[];
  newsletterCount: number;
  waitlistCount: number;
}

interface AdminPageProps {
  onNavigate: (path: string) => void;
  onStorefrontSync: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  Pending: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  Confirmed: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  Shipped: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
  Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Cancelled: 'bg-red-500/15 text-red-300 border-red-400/30',
};

function formatCurrency(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate, onStorefrontSync }) => {
  // Admin token stays strictly in React memory — never persisted to localStorage/sessionStorage
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [needsClaim, setNeedsClaim] = useState(false);

  // Login / Claim form state
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState('');
  const [contentVersion, setContentVersion] = useState(1);

  // Products tab state
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [editingModal, setEditingModal] = useState<{
    open: boolean;
    product: Product | null;
    isNew: boolean;
  }>({ open: false, product: null, isNew: false });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetDiscounts, setConfirmResetDiscounts] = useState(false);
  const [resettingDiscounts, setResettingDiscounts] = useState(false);

  // Orders tab state
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [updatingOrderNo, setUpdatingOrderNo] = useState<string | null>(null);
  const [orderActionError, setOrderActionError] = useState('');
  const [inspectInvoiceOrder, setInspectInvoiceOrder] = useState<OrderRecord | null>(null);
  const [selectedOrderNos, setSelectedOrderNos] = useState<string[]>([]);
  const [courierMenuOpen, setCourierMenuOpen] = useState(false);

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      if (res.ok) {
        const data = (await res.json()) as {
          envConfigured?: boolean;
          needsClaim?: boolean;
        };
        setEnvConfigured(Boolean(data.envConfigured));
        setNeedsClaim(Boolean(data.needsClaim));
      }
    } catch {
      // Ignore network hiccup
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  const fetchDashboard = useCallback(
    async (token: string) => {
      setLoadingDash(true);
      setDashError('');
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAdminToken(null);
          setDashboard(null);
          setAuthError('Admin session expired. Please sign in again.');
          return;
        }
        const data = (await res.json()) as AdminDashboardPayload & { error?: string };
        if (!res.ok) {
          setDashError(data.error || 'Could not load admin dashboard.');
          return;
        }
        setDashboard(data);
        setContentVersion((v) => v + 1);
      } catch {
        setDashError('Network error while loading admin data.');
      } finally {
        setLoadingDash(false);
      }
    },
    []
  );

  const handleRefreshAll = useCallback(async () => {
    if (!adminToken) return;
    await fetchDashboard(adminToken);
    onStorefrontSync();
  }, [adminToken, fetchDashboard, onStorefrontSync]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (needsClaim) {
      if (passcode.trim().length < 6) {
        setAuthError('Choose a passcode of at least 6 characters.');
        return;
      }
      if (passcode.trim() !== confirmPasscode.trim()) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint = needsClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setNeedsClaim(false);
      setAdminToken(data.token);
      await fetchDashboard(data.token);
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setConfirmDeleteId(null);
        await handleRefreshAll();
      }
    } catch {
      // ignore
    }
  };

  const handleResetAllDiscounts = async () => {
    if (!adminToken) return;
    setResettingDiscounts(true);
    try {
      const res = await fetch('/api/admin/products/reset-discounts', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setConfirmResetDiscounts(false);
        await handleRefreshAll();
      }
    } catch {
      // ignore
    } finally {
      setResettingDiscounts(false);
    }
  };

  const handleOrderStatusChange = async (orderNumber: string, nextStatus: OrderStatus) => {
    if (!adminToken) return;
    setUpdatingOrderNo(orderNumber);
    setOrderActionError('');
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setOrderActionError(data.error || 'Could not update order status.');
        return;
      }
      await handleRefreshAll();
    } catch {
      setOrderActionError('Network error while updating order status.');
    } finally {
      setUpdatingOrderNo(null);
    }
  };

  const handleInquiryStatus = async (id: string, status: 'unread' | 'resolved') => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await fetchDashboard(adminToken);
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        await fetchDashboard(adminToken);
      }
    } catch {
      // ignore
    }
  };

  const filteredProducts = useMemo(() => {
    if (!dashboard) return [];
    const q = productSearch.trim().toLowerCase();
    return dashboard.products.filter((p) => {
      if (productCategoryFilter !== 'all' && p.category !== productCategoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nameBn.includes(q) ||
        p.inspiredBy.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q)
      );
    });
  }, [dashboard, productSearch, productCategoryFilter]);

  const filteredOrders = useMemo(() => {
    if (!dashboard) return [];
    const q = orderSearch.trim().toLowerCase();
    return dashboard.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [dashboard, orderStatusFilter, orderSearch]);

  /* ========================================================================= */
  /* LOGIN / FIRST-RUN CLAIM GATE                                              */
  /* ========================================================================= */
  if (!adminToken) {
    return (
      <div className="admin-root min-h-screen bg-[#0B0E11] text-slate-100 flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Khushboo Storefront</span>
          </button>
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#C8A464] font-semibold">
            Khushboo Operations
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-10 rounded-3xl bg-[#13171D] border border-white/10 p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between gap-3 mb-5">
            <KhushbooLogo className="h-10 w-auto text-white" label="Khushboo" />
            <div className="w-10 h-10 rounded-xl bg-[#0D2B22] border border-[#C8A464]/30 text-[#C8A464] flex items-center justify-center shrink-0">
              {needsClaim ? <KeyRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A464] font-semibold mb-1">
            {needsClaim ? 'First-Run Admin Setup' : 'Restricted Console'}
          </p>
          <h1 className="font-editorial text-3xl font-semibold text-white mb-2">
            {needsClaim ? 'Set Your Admin Passcode' : 'Khushboo Admin Portal'}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            {statusLoading
              ? 'Checking security configuration...'
              : needsClaim
              ? 'No ADMIN_PASSCODE secret is set in the environment yet. Create a persistent passcode now (or configure ADMIN_PASSCODE in Environment Secrets to override it).'
              : envConfigured
              ? 'Enter the workspace ADMIN_PASSCODE to manage products, variant stock, orders, campaigns, and storefront content.'
              : 'Enter your administrator passcode to unlock inventory, order fulfillment, and storefront controls.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
                {needsClaim ? 'New Admin Passcode (min 6 chars)' : 'Admin Passcode'}
              </label>
              <input
                type="password"
                required
                autoFocus
                minLength={needsClaim ? 6 : 1}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-11 px-4 rounded-xl bg-[#0B0E11] border border-white/15 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#C8A464]"
              />
            </div>

            {needsClaim && (
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
                  Confirm Passcode
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-11 px-4 rounded-xl bg-[#0B0E11] border border-white/15 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#C8A464]"
                />
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting || statusLoading}
              className="w-full h-11 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold tracking-wide transition-colors cursor-pointer disabled:opacity-50"
            >
              {authSubmitting
                ? 'Verifying...'
                : needsClaim
                ? 'Activate Admin Passcode & Enter'
                : 'Unlock Admin Panel'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Stock quantities &amp; sold metrics remain strictly encrypted behind admin authentication.
            </span>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Khushboo Fragrance House · Persistent File Store &amp; Inventory Engine
        </p>
      </div>
    );
  }

  /* ========================================================================= */
  /* AUTHENTICATED ADMIN DASHBOARD                                             */
  /* ========================================================================= */
  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Inventory', icon: Package },
    { id: 'orders', label: 'Orders & Delivery', icon: ClipboardList },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'inquiries', label: 'Customer Inquiries', icon: MessageSquare },
    { id: 'campaign', label: 'Campaign Sale', icon: Sparkles },
    { id: 'content', label: 'Homepage & Content', icon: LayoutTemplate },
  ];

  const unreadInquiriesCount = (dashboard?.inquiries || []).filter(
    (inq) => inq.status === 'unread'
  ).length;

  const analytics = dashboard?.analytics;

  return (
    <div className="admin-root min-h-screen bg-[#0B0E11] text-slate-100 flex flex-col lg:flex-row">
      {/* Left Sidebar (Desktop) */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#13171D] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <KhushbooLogo className="h-8 w-auto text-white self-start" label="Khushboo" />
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#C8A464]">
                Admin Studio
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="lg:hidden px-3 py-1.5 rounded-lg bg-white/5 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Store</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <nav className="p-2.5 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0D2B22] text-[#EAD8C8] border border-[#C8A464]/35'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#C8A464]' : 'text-slate-400'}`} />
                  <span>{label}</span>
                  {id === 'orders' && (analytics?.pendingDeliveries ?? 0) > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#C8A464] text-[#121212] text-[10px] font-bold tabular-nums">
                      {analytics?.pendingDeliveries}
                    </span>
                  )}
                  {id === 'inquiries' && unreadInquiriesCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#121212] text-[10px] font-bold tabular-nums">
                      {unreadInquiriesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full h-9 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 flex items-center justify-between cursor-pointer"
          >
            <span>View Live Storefront</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C8A464]" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminToken(null);
              setDashboard(null);
            }}
            className="w-full h-9 px-3 rounded-xl hover:bg-red-500/10 text-xs font-medium text-slate-400 hover:text-red-300 flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock &amp; Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#0B0E11]/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-white">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p className="text-[11px] text-slate-400">
              Changes save persistently to the server database &amp; immediately reflect on the storefront.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {tab === 'products' && (
              confirmResetDiscounts ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-red-500/15 border border-red-400/35">
                  <span className="text-[11px] font-medium text-red-200">
                    Clear all product discounts?
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAllDiscounts}
                    disabled={resettingDiscounts}
                    className="h-7 px-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {resettingDiscounts ? 'Clearing...' : 'Confirm'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetDiscounts(false)}
                    disabled={resettingDiscounts}
                    className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetDiscounts(true)}
                  className="h-9 px-3 rounded-xl bg-[#13171D] hover:bg-red-500/15 border border-white/15 hover:border-red-400/35 text-xs font-medium text-slate-200 hover:text-red-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Reset All Discounts</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={loadingDash}
              className="h-9 px-3 rounded-xl bg-[#13171D] hover:bg-white/10 border border-white/10 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setEditingModal({ open: true, product: null, isNew: true })}
              className="h-9 px-3.5 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Fragrance</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1400px] w-full mx-auto space-y-6">
          {dashError && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {dashError}
            </div>
          )}

          {!dashboard ? (
            <div className="py-20 text-center text-sm text-slate-400">
              Loading Khushboo operational metrics...
            </div>
          ) : (
            <>
              {/* ============================================================= */}
              {/* TAB 1: ANALYTICS OVERVIEW & LOW STOCK ALERTS                  */}
              {/* ============================================================= */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <AdminSalesAnalytics
                    orders={dashboard.orders}
                    products={dashboard.products}
                    pendingDeliveriesCount={analytics?.pendingDeliveries ?? 0}
                    newsletterCount={dashboard.newsletterCount}
                  />

                  {/* Low Stock Alert List (< 5 units remaining) + Recent Orders */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-6 p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                          <h2 className="text-sm font-semibold text-white">
                            Low Stock Alerts (&lt; 5 units)
                          </h2>
                        </div>
                        <span className="text-xs font-semibold text-amber-300 tabular-nums">
                          {analytics?.lowStockVariants.length ?? 0} variant(s)
                        </span>
                      </div>

                      {!analytics || analytics.lowStockVariants.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                          <span>All bottle variants have healthy stock levels (5+ units).</span>
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                          {analytics.lowStockVariants.map((item) => {
                            const matchedProduct = dashboard.products.find(
                              (p) => p.id === item.productId
                            );
                            return (
                              <div
                                key={`${item.productId}-${item.sizeLabel}`}
                                className="p-3 rounded-xl bg-[#0B0E11] border border-amber-500/25 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={item.image}
                                    alt={item.productName}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-lg object-cover shrink-0 bg-black"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-white truncate">
                                      {item.productName}{' '}
                                      <span className="text-[#C8A464]">({item.sizeLabel})</span>
                                    </p>
                                    <p className="text-[11px] text-slate-400 tabular-nums">
                                      <strong
                                        className={
                                          item.stock === 0 ? 'text-red-400' : 'text-amber-300'
                                        }
                                      >
                                        {item.stock === 0 ? 'OUT OF STOCK' : `${item.stock} left`}
                                      </strong>{' '}
                                      · {item.sold} sold
                                    </p>
                                  </div>
                                </div>
                                {matchedProduct && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingModal({
                                        open: true,
                                        product: matchedProduct,
                                        isNew: false,
                                      })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-[11px] font-semibold shrink-0 cursor-pointer"
                                  >
                                    Restock
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-6 p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-white">Recent Orders</h2>
                        <button
                          type="button"
                          onClick={() => setTab('orders')}
                          className="text-xs text-[#C8A464] hover:underline cursor-pointer"
                        >
                          Manage All Orders →
                        </button>
                      </div>

                      {dashboard.orders.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No orders placed yet. Orders from checkout appear here in real time.
                        </div>
                      ) : (
                        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                          {dashboard.orders.slice(0, 6).map((ord) => (
                            <div
                              key={ord.orderNumber}
                              className="p-3 rounded-xl bg-[#0B0E11] border border-white/10 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-white tabular-nums">
                                    #{ord.orderNumber}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                      STATUS_BADGE_CLASS[ord.status]
                                    }`}
                                  >
                                    {ord.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {ord.customerName} · {ord.phone} · {ord.city}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-xs font-bold text-[#C8A464] tabular-nums">
                                  {formatCurrency(ord.total)}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {ord.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 2: PRODUCTS & INVENTORY MANAGEMENT                        */}
              {/* ============================================================= */}
              {tab === 'products' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search fragrance name, notes, inspired by..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {Array.from(
                        new Set([
                          'all',
                          ...dashboard.categories.map((c) => c.id),
                          'upcoming',
                        ])
                      ).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setProductCategoryFilter(cat)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                            productCategoryFilter === cat
                              ? 'bg-[#C8A464] text-[#121212]'
                              : 'bg-[#0B0E11] text-slate-300 hover:text-white border border-white/10'
                          }`}
                        >
                          {cat === 'all'
                            ? 'all'
                            : dashboard.categories.find((c) => c.id === cat)?.label || cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredProducts.map((product) => {
                      const defaultSize =
                        product.sizes[product.defaultSizeIndex] || product.sizes[0];
                      const pricing = defaultSize ? getVariantPricing(product, defaultSize) : null;
                      const totalStock = product.sizes.reduce((s, sz) => s + (sz.stock ?? 0), 0);
                      const totalSold = product.sizes.reduce((s, sz) => s + (sz.sold ?? 0), 0);

                      return (
                        <div
                          key={product.id}
                          className="p-4 rounded-2xl bg-[#13171D] border border-white/10 flex flex-col justify-between gap-3"
                        >
                          <div className="flex gap-3.5">
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              className="w-16 h-20 rounded-xl object-cover shrink-0 bg-black border border-white/10"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="text-sm font-semibold text-white truncate">
                                    {product.name}
                                  </h3>
                                  <p className="text-[11px] text-slate-400 truncate">
                                    {product.inspiredBy || product.notes}
                                  </p>
                                </div>
                                <span className="px-2 py-0.5 rounded bg-white/8 text-[10px] uppercase tracking-wider text-slate-300 shrink-0">
                                  {product.category}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                {pricing?.hasDiscount && pricing.discountBadgeEn && (
                                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-semibold">
                                    {pricing.discountBadgeEn}
                                  </span>
                                )}
                                {product.isFreeDelivery && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                                    Free Delivery
                                  </span>
                                )}
                                {product.isBestseller && (
                                  <span className="px-2 py-0.5 rounded bg-[#C8A464]/20 text-[#C8A464] text-[10px] font-semibold">
                                    Bestseller
                                  </span>
                                )}
                                {product.isNewArrival && (
                                  <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-semibold">
                                    New
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Exact Admin-Only Variant Stock & Sold Table */}
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                            {product.sizes.map((sz) => {
                              const vp = getVariantPricing(product, sz);
                              const stockNum = sz.stock ?? 0;
                              return (
                                <div
                                  key={sz.label}
                                  className="p-2 rounded-lg bg-[#0B0E11] border border-white/8 text-[11px] tabular-nums"
                                >
                                  <div className="flex items-center justify-between font-semibold text-white">
                                    <span>{sz.label}</span>
                                    <span className="text-[#C8A464]">৳{vp.finalPrice}</span>
                                  </div>
                                  <div className="flex items-center justify-between mt-1 text-[10px]">
                                    <span
                                      className={
                                        stockNum === 0
                                          ? 'text-red-400 font-semibold'
                                          : stockNum < 5
                                          ? 'text-amber-300 font-semibold'
                                          : 'text-emerald-300'
                                      }
                                    >
                                      {stockNum} stock
                                    </span>
                                    <span className="text-slate-400">{sz.sold ?? 0} sold</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              Total: <strong className="text-white">{totalStock}</strong> in stock ·{' '}
                              <strong className="text-white">{totalSold}</strong> sold
                            </span>
                            <div className="flex items-center gap-2">
                              {confirmDeleteId === product.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product.id)}
                                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingModal({
                                        open: true,
                                        product,
                                        isNew: false,
                                      })
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-100 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit / Stock</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(product.id)}
                                    aria-label="Delete product"
                                    className="w-7 h-7 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 3: ORDER & DELIVERY MANAGEMENT                            */}
              {/* ============================================================= */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search Order #, customer name, phone, city..."
                        className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', ...ORDER_STATUSES] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                            orderStatusFilter === st
                              ? 'bg-[#C8A464] text-[#121212]'
                              : 'bg-[#0B0E11] text-slate-300 hover:text-white border border-white/10'
                          }`}
                        >
                          {st === 'all' ? 'All' : st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {orderActionError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                      {orderActionError}
                    </div>
                  )}

                  {/* Courier Bulk Selection & CSV Export Bar */}
                  <div className="p-3.5 sm:px-4 rounded-2xl bg-[#13171D] border border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const confirmedIds = dashboard.orders
                            .filter((o) => o.status === 'Confirmed')
                            .map((o) => o.orderNumber);
                          setSelectedOrderNos(confirmedIds);
                        }}
                        className="h-8 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] border border-[#C8A464]/35 text-[#EAD8C8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-[#C8A464]" />
                        <span>
                          Select All Confirmed (
                          {dashboard.orders.filter((o) => o.status === 'Confirmed').length})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const visibleIds = filteredOrders.map((o) => o.orderNumber);
                          const allVisibleSelected =
                            visibleIds.length > 0 &&
                            visibleIds.every((id) => selectedOrderNos.includes(id));
                          if (allVisibleSelected) {
                            setSelectedOrderNos((prev) =>
                              prev.filter((id) => !visibleIds.includes(id))
                            );
                          } else {
                            setSelectedOrderNos((prev) =>
                              Array.from(new Set([...prev, ...visibleIds]))
                            );
                          }
                        }}
                        className="h-8 px-3 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 text-xs font-medium cursor-pointer"
                      >
                        {filteredOrders.length > 0 &&
                        filteredOrders.every((o) => selectedOrderNos.includes(o.orderNumber))
                          ? 'Deselect Visible'
                          : 'Select Visible'}
                      </button>

                      {selectedOrderNos.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSelectedOrderNos([])}
                          className="h-8 px-2.5 rounded-lg text-slate-400 hover:text-white text-xs cursor-pointer"
                        >
                          Clear ({selectedOrderNos.length})
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        disabled={selectedOrderNos.length === 0}
                        onClick={() => setCourierMenuOpen((prev) => !prev)}
                        className="h-9 px-4 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          Export Courier CSV
                          {selectedOrderNos.length > 0 ? ` (${selectedOrderNos.length})` : ''}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>

                      {courierMenuOpen && selectedOrderNos.length > 0 && (
                        <div
                          className="absolute right-0 mt-2 w-60 rounded-xl bg-[#1A2028] border border-white/15 shadow-2xl py-1.5 z-30"
                          onMouseLeave={() => setCourierMenuOpen(false)}
                        >
                          {(
                            [
                              {
                                id: 'steadfast' as CourierProvider,
                                name: 'Steadfast Courier (.csv)',
                                sub: 'Invoice, Name, Address, Phone, Amount, Note',
                              },
                              {
                                id: 'pathao' as CourierProvider,
                                name: 'Pathao Parcel (.csv)',
                                sub: 'RecipientName, RecipientPhone, AmountToCollect...',
                              },
                              {
                                id: 'redx' as CourierProvider,
                                name: 'RedX Parcel (.csv)',
                                sub: 'Standard RedX bulk parcel upload columns',
                              },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                const chosen = dashboard.orders.filter((o) =>
                                  selectedOrderNos.includes(o.orderNumber)
                                );
                                exportCourierCsv(chosen, opt.id);
                                setCourierMenuOpen(false);
                              }}
                              className="w-full px-3.5 py-2 text-left hover:bg-white/8 transition-colors cursor-pointer"
                            >
                              <p className="text-xs font-semibold text-white">{opt.name}</p>
                              <p className="text-[10px] text-slate-400 truncate">{opt.sub}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="p-12 rounded-2xl bg-[#13171D] border border-white/10 text-center text-xs text-slate-400">
                      No matching orders found.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => {
                        const isChecked = selectedOrderNos.includes(order.orderNumber);
                        return (
                        <div
                          key={order.orderNumber}
                          className={`p-4 sm:p-5 rounded-2xl bg-[#13171D] border space-y-3 transition-colors ${
                            isChecked ? 'border-[#C8A464]/60' : 'border-white/10'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10">
                            <div>
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() =>
                                    setSelectedOrderNos((prev) =>
                                      prev.includes(order.orderNumber)
                                        ? prev.filter((id) => id !== order.orderNumber)
                                        : [...prev, order.orderNumber]
                                    )
                                  }
                                  aria-label={`Select order ${order.orderNumber} for courier export`}
                                  className="w-4 h-4 accent-[#C8A464] rounded cursor-pointer"
                                />
                                <span className="text-sm font-bold text-white tabular-nums">
                                  #{order.orderNumber}
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                    STATUS_BADGE_CLASS[order.status]
                                  }`}
                                >
                                  {order.status}
                                </span>
                                <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-white/8 text-slate-300">
                                  {order.paymentMethod}
                                </span>
                                {order.freeDeliveryApplied && (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">
                                    Free Delivery
                                  </span>
                                )}
                                {order.couponCode && (order.couponDiscount ?? 0) > 0 && (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#C8A464]/15 text-[#C8A464] border border-[#C8A464]/30 font-semibold tabular-nums">
                                    Promo: {order.couponCode} (-৳{order.couponDiscount})
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-300 mt-1.5">
                                <strong>{order.customerName}</strong> · {order.phone}
                                {order.email ? ` · ${order.email}` : ''}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {order.address}, {order.city} (
                                {order.zone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
                                {' · '}
                                {new Date(order.createdAt).toLocaleString()}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="text-right mr-1">
                                <p className="text-base font-bold text-[#C8A464] tabular-nums">
                                  {formatCurrency(order.total)}
                                </p>
                                <p className="text-[10px] text-slate-400 tabular-nums">
                                  Delivery: {order.deliveryFee === 0 ? 'Free' : `৳${order.deliveryFee}`}
                                  {order.couponCode && (order.couponDiscount ?? 0) > 0
                                    ? ` · Promo -৳${order.couponDiscount}`
                                    : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setInspectInvoiceOrder(order)}
                                className="h-9 px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5 text-[#C8A464]" />
                                <span>Invoice</span>
                              </button>
                              <select
                                value={order.status}
                                disabled={updatingOrderNo === order.orderNumber}
                                onChange={(e) =>
                                  handleOrderStatusChange(
                                    order.orderNumber,
                                    e.target.value as OrderStatus
                                  )
                                }
                                aria-label={`Update status for order ${order.orderNumber}`}
                                className="h-9 px-3 rounded-xl bg-[#0B0E11] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-[#C8A464] cursor-pointer"
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {order.items.map((item) => (
                              <div
                                key={`${order.orderNumber}-${item.productId}-${item.sizeLabel}`}
                                className="flex items-center gap-2.5 p-2 rounded-xl bg-[#0B0E11] border border-white/8 text-xs"
                              >
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-9 h-9 rounded-lg object-cover shrink-0 bg-black"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-white truncate">
                                    {item.name} ({item.sizeLabel})
                                  </p>
                                  <p className="text-[11px] text-slate-400 tabular-nums">
                                    {item.quantity} × ৳{item.unitPrice} ={' '}
                                    <strong className="text-slate-200">৳{item.lineTotal}</strong>
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 4: PROMO & COUPON CODE MANAGER                            */}
              {/* ============================================================= */}
              {tab === 'coupons' && (
                <AdminCouponsManager
                  coupons={dashboard.coupons || []}
                  adminToken={adminToken}
                  onSaved={handleRefreshAll}
                />
              )}

              {/* ============================================================= */}
              {/* TAB 5: CUSTOMER INQUIRIES                                     */}
              {/* ============================================================= */}
              {tab === 'inquiries' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        Help &amp; Contact Messages
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Messages submitted from /help-and-contact appear here immediately.
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/8 text-xs text-slate-300 tabular-nums">
                      {unreadInquiriesCount} unread · {(dashboard.inquiries || []).length} total
                    </span>
                  </div>

                  {!dashboard.inquiries || dashboard.inquiries.length === 0 ? (
                    <div className="p-12 rounded-2xl bg-[#13171D] border border-white/10 text-center text-xs text-slate-400">
                      No customer inquiries yet. Messages from the Help &amp; Contact page will appear here.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dashboard.inquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className={`p-5 rounded-2xl border space-y-3 ${
                            inq.status === 'unread'
                              ? 'bg-[#13171D] border-[#C8A464]/40'
                              : 'bg-[#13171D]/70 border-white/10'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-[#C8A464] tabular-nums">
                                  {inq.id}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                                    inq.status === 'unread'
                                      ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                                  }`}
                                >
                                  {inq.status}
                                </span>
                                <span className="text-[11px] text-slate-400 tabular-nums">
                                  {new Date(inq.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <h3 className="text-sm font-semibold text-white mt-1.5">
                                {inq.subject}
                              </h3>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300 mt-1">
                                <span className="font-medium text-white">{inq.name}</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Phone className="w-3 h-3 text-[#C8A464]" />
                                  {inq.phone}
                                </span>
                                {inq.email && (
                                  <span className="inline-flex items-center gap-1">
                                    <Mail className="w-3 h-3 text-[#C8A464]" />
                                    {inq.email}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleInquiryStatus(
                                    inq.id,
                                    inq.status === 'unread' ? 'resolved' : 'unread'
                                  )
                                }
                                className={`h-8 px-3 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                  inq.status === 'unread'
                                    ? 'bg-[#0D2B22] hover:bg-[#154234] text-[#EAD8C8] border border-[#C8A464]/30'
                                    : 'bg-white/8 hover:bg-white/15 text-slate-300'
                                }`}
                              >
                                {inq.status === 'unread' ? 'Mark Resolved' : 'Reopen'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                aria-label="Delete inquiry"
                                className="w-8 h-8 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="p-3.5 rounded-xl bg-[#0B0E11] border border-white/8 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                            {inq.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================= */}
              {/* TAB 5: DYNAMIC CAMPAIGN SALE BUILDER                          */}
              {/* ============================================================= */}
              {tab === 'campaign' && (
                <AdminCampaignEditor
                  key={`camp-${contentVersion}`}
                  campaigns={
                    dashboard.campaigns?.length ? dashboard.campaigns : [dashboard.campaign]
                  }
                  products={dashboard.products}
                  adminToken={adminToken}
                  onSaved={handleRefreshAll}
                  onNavigateCampaign={(slug) => onNavigate(`/campaign/${slug}`)}
                />
              )}

              {/* ============================================================= */}
              {/* TAB 5: HOMEPAGE & CONTENT CONTROLS                            */}
              {/* ============================================================= */}
              {tab === 'content' && (
                <AdminHomepageContentEditor
                  key={`content-${contentVersion}`}
                  heroSlides={dashboard.heroSlides}
                  upcomingReleases={dashboard.upcomingReleases}
                  testimonials={dashboard.testimonials}
                  testimonialsMeta={dashboard.testimonialsMeta}
                  categories={dashboard.categories}
                  scentFamilies={dashboard.scentFamilies}
                  siteSettings={dashboard.siteSettings}
                  products={dashboard.products}
                  adminToken={adminToken}
                  onSaved={handleRefreshAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add / Edit Product & Variant Stock Modal */}
      {editingModal.open && (
        <AdminProductEditorModal
          product={editingModal.product}
          isNew={editingModal.isNew}
          categories={dashboard?.categories}
          scentFamilies={dashboard?.scentFamilies}
          adminToken={adminToken}
          onClose={() => setEditingModal({ open: false, product: null, isNew: false })}
          onSaved={handleRefreshAll}
        />
      )}

      {/* Official Printable Order Invoice Modal */}
      <InvoiceModal
        order={inspectInvoiceOrder}
        siteSettings={dashboard?.siteSettings}
        onClose={() => setInspectInvoiceOrder(null)}
      />
    </div>
  );
};
