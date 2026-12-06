import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  FileText,
  LogOut,
  MapPin,
  MessageSquarePlus,
  Package,
  Phone,
  ShoppingBag,
  Star,
  User,
} from 'lucide-react';
import type {
  AuthUser,
  Language,
  OrderRecord,
  OrderStatus,
  SiteSettings,
  Testimonial,
} from '../types/khushboo.ts';
import { formatBDT } from '../i18n.ts';
import { InvoiceModal } from './InvoiceModal.tsx';

interface CustomerProfilePageProps {
  lang: Language;
  user: AuthUser | null;
  authToken: string | null;
  orders: OrderRecord[];
  myReviews?: Testimonial[];
  siteSettings: SiteSettings;
  onAuthSuccess: (user: AuthUser, token: string, orders?: OrderRecord[]) => void;
  onProfileUpdated: (user: AuthUser) => void;
  onReviewSubmitted?: (review: Testimonial) => void;
  onLogout: () => void;
  onBackToStore: () => void;
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'text-amber-800 bg-amber-50 border-amber-200',
  Confirmed: 'text-sky-800 bg-sky-50 border-sky-200',
  Shipped: 'text-indigo-800 bg-indigo-50 border-indigo-200',
  Delivered: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-red-800 bg-red-50 border-red-200',
};

export const CustomerProfilePage: React.FC<CustomerProfilePageProps> = ({
  lang,
  user,
  authToken,
  orders,
  myReviews = [],
  siteSettings,
  onAuthSuccess,
  onProfileUpdated,
  onReviewSubmitted,
  onLogout,
  onBackToStore,
}) => {
  // Auth form states when signed out
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Editable Profile & Saved Delivery Address states
  const [editName, setEditName] = useState(user?.name || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editAddress, setEditAddress] = useState(user?.savedAddress?.address || '');
  const [editCity, setEditCity] = useState(user?.savedAddress?.city || 'Dhaka');
  const [editZone, setEditZone] = useState<'inside-dhaka' | 'outside-dhaka'>(
    user?.savedAddress?.zone || 'inside-dhaka'
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // Active Invoice modal
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<OrderRecord | null>(null);

  // Ordered products deduplicated for Customer Review submission
  const orderedProducts = React.useMemo(() => {
    const map = new Map<string, { id: string; name: string; nameBn: string }>();
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      for (const item of order.items) {
        if (!map.has(item.productId)) {
          map.set(item.productId, {
            id: item.productId,
            name: item.name,
            nameBn: item.nameBn || item.name,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [orders]);

  // Write a Review form states
  const [reviewProductId, setReviewProductId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewCity, setReviewCity] = useState(user?.savedAddress?.city || 'Dhaka');
  const [reviewQuote, setReviewQuote] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');

  React.useEffect(() => {
    if (orderedProducts.length > 0 && !orderedProducts.some((p) => p.id === reviewProductId)) {
      setReviewProductId(orderedProducts[0].id);
    }
  }, [orderedProducts, reviewProductId]);

  React.useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone || '');
      setEditAddress(user.savedAddress?.address || '');
      setEditCity(user.savedAddress?.city || 'Dhaka');
      setEditZone(user.savedAddress?.zone || 'inside-dhaka');
      if (user.savedAddress?.city) setReviewCity(user.savedAddress.city);
    }
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { identifier: identifier.trim(), password }
          : { name: name.trim(), phone: phone.trim(), email: email.trim(), password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        orders?: OrderRecord[];
        error?: string;
      };
      if (!res.ok || !data.user || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      onAuthSuccess(data.user, data.token, data.orders);
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingProfile(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: editName.trim(),
          phone: editPhone.trim(),
          savedAddress: editAddress.trim()
            ? {
                address: editAddress.trim(),
                city: editCity.trim() || 'Dhaka',
                zone: editZone,
              }
            : undefined,
        }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setProfileErr(data.error || 'Could not update profile.');
        return;
      }
      onProfileUpdated(data.user);
      setProfileMsg(lang === 'en' ? 'Profile & address saved.' : 'প্রোফাইল ও ঠিকানা সংরক্ষিত হয়েছে।');
    } catch {
      setProfileErr('Network error while saving profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !reviewProductId) return;
    setSubmittingReview(true);
    setReviewMsg('');
    setReviewErr('');
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          productId: reviewProductId,
          rating: reviewRating,
          city: reviewCity.trim(),
          quote: reviewQuote.trim(),
        }),
      });
      const data = (await res.json()) as { review?: Testimonial; error?: string };
      if (!res.ok || !data.review) {
        setReviewErr(data.error || 'Could not submit review.');
        return;
      }
      setReviewQuote('');
      setReviewRating(5);
      setReviewMsg(
        lang === 'en'
          ? 'Thank you! Your review has been sent for approval.'
          : 'ধন্যবাদ! আপনার রিভিউ অনুমোদনের জন্য পাঠানো হয়েছে।'
      );
      onReviewSubmitted?.(data.review);
    } catch {
      setReviewErr('Network error while submitting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!user) {
    return (
      <section className="min-h-[75vh] bg-[#F5EFE6] py-10 sm:py-16 px-4 sm:px-6 lg:px-10">
        <div className="max-w-md mx-auto">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121212]/70 hover:text-[#121212] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Back to Khushboo' : 'হোমে ফিরুন'}</span>
          </button>

          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-[#121212]/10">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#0D2B22] font-semibold mb-1">
              {lang === 'en' ? 'Khushboo Account' : 'খুশবু অ্যাকাউন্ট'}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#121212] mb-2">
              {authMode === 'login'
                ? lang === 'en'
                  ? 'Sign In to Your Profile'
                  : 'সাইন ইন করুন'
                : lang === 'en'
                ? 'Create Your Account'
                : 'নতুন অ্যাকাউন্ট খুলুন'}
            </h1>
            <p className="text-xs text-[#121212]/65 mb-6">
              {lang === 'en'
                ? 'Access your saved delivery address, track orders, and print official Khushboo invoices.'
                : 'আপনার সংরক্ষিত ঠিকানা, অর্ডারের ইতিহাস এবং অফিসিয়াল ইনভয়েস দেখুন।'}
            </p>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' ? (
                <>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'en' ? 'Full Name *' : 'পুরো নাম *'}
                    className="w-full h-11 px-4 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={lang === 'en' ? 'Phone Number (e.g. 01XXXXXXXXX) *' : 'মোবাইল নম্বর *'}
                    className="w-full h-11 px-4 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={lang === 'en' ? 'Email Address *' : 'ইমেইল *'}
                    className="w-full h-11 px-4 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                  />
                </>
              ) : (
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={lang === 'en' ? 'Email or Phone Number *' : 'ইমেইল বা মোবাইল নম্বর *'}
                  className="w-full h-11 px-4 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                />
              )}

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={lang === 'en' ? 'Password (min 6 characters) *' : 'পাসওয়ার্ড *'}
                className="w-full h-11 px-4 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
              />

              {authError && <p className="text-xs text-[#8E2424] font-medium">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full h-11 rounded-full bg-[#121212] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {authLoading
                  ? '...'
                  : authMode === 'login'
                  ? lang === 'en'
                    ? 'Sign In'
                    : 'সাইন ইন'
                  : lang === 'en'
                  ? 'Create Account'
                  : 'অ্যাকাউন্ট তৈরি করুন'}
              </button>
            </form>

            <p className="text-xs text-center text-[#121212]/65 mt-5">
              {authMode === 'login' ? (
                <>
                  {lang === 'en' ? 'New to Khushboo?' : 'নতুন গ্রাহক?'}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError('');
                    }}
                    className="font-semibold text-[#0D2B22] underline cursor-pointer"
                  >
                    {lang === 'en' ? 'Sign Up' : 'রেজিস্টার করুন'}
                  </button>
                </>
              ) : (
                <>
                  {lang === 'en' ? 'Already have an account?' : 'আগে থেকেই অ্যাকাউন্ট আছে?'}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError('');
                    }}
                    className="font-semibold text-[#0D2B22] underline cursor-pointer"
                  >
                    {lang === 'en' ? 'Sign In' : 'সাইন ইন করুন'}
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[80vh] bg-[#F5EFE6] py-8 sm:py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#121212]/10">
          <div>
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121212]/65 hover:text-[#121212] mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Continue Shopping' : 'কেনাকাটায় ফিরুন'}</span>
            </button>
            <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#121212]">
              {lang === 'en' ? `Welcome, ${user.name}` : `স্বাগতম, ${user.name}`}
            </h1>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1">
              {user.email}
              {user.phone ? ` · ${user.phone}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#121212]/15 text-xs font-semibold text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Sign Out' : 'লগ আউট'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Account Details & Saved Delivery Address */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 border border-[#121212]/10 space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-[#121212]/10">
              <div className="w-11 h-11 rounded-full bg-[#0D2B22] text-[#EAD8C8] flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-editorial text-xl font-semibold text-[#121212] truncate">
                  {lang === 'en' ? 'Profile & Delivery' : 'প্রোফাইল ও ঠিকানা'}
                </h2>
                <p className="text-[11px] text-[#121212]/60 truncate">{user.email}</p>
              </div>
            </div>

            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1">
                  {lang === 'en' ? 'Full Name' : 'পুরো নাম'}
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1 inline-flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  <span>{lang === 'en' ? 'Phone Number' : 'মোবাইল নম্বর'}</span>
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                />
              </div>

              <div className="pt-2 border-t border-[#121212]/10 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D2B22] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Saved Delivery Address' : 'সংরক্ষিত ঠিকানা'}</span>
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditZone('inside-dhaka');
                      if (!editCity) setEditCity('Dhaka');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      editZone === 'inside-dhaka'
                        ? 'border-[#0D2B22] bg-[#0D2B22]/8 text-[#0D2B22]'
                        : 'border-[#121212]/15 text-[#121212]/70'
                    }`}
                  >
                    Inside Dhaka
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditZone('outside-dhaka')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      editZone === 'outside-dhaka'
                        ? 'border-[#0D2B22] bg-[#0D2B22]/8 text-[#0D2B22]'
                        : 'border-[#121212]/15 text-[#121212]/70'
                    }`}
                  >
                    Outside Dhaka
                  </button>
                </div>

                <input
                  type="text"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  placeholder={lang === 'en' ? 'District / City' : 'জেলা / শহর'}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                />

                <textarea
                  rows={2}
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder={lang === 'en' ? 'House, Road, Block / Thana...' : 'সম্পূর্ণ ঠিকানা...'}
                  className="w-full p-3 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                />
              </div>

              {profileErr && <p className="text-xs text-[#8E2424]">{profileErr}</p>}
              {profileMsg && (
                <p className="text-xs text-[#0D2B22] font-medium flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>{profileMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full h-10 rounded-full bg-[#121212] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingProfile
                  ? '...'
                  : lang === 'en'
                  ? 'Save Profile & Address'
                  : 'প্রোফাইল সংরক্ষণ করুন'}
              </button>
            </form>
          </div>

          {/* Right Column: My Orders History & Official Saved Invoices */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[#0D2B22]" />
                <h2 className="font-editorial text-2xl font-semibold text-[#121212]">
                  {lang === 'en' ? 'My Orders & Invoices' : 'আমার অর্ডার ও ইনভয়েস'}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#121212]/60 tabular-nums">
                {orders.length} {lang === 'en' ? 'order(s)' : 'টি অর্ডার'}
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-[#121212]/10 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#F5EFE6] text-[#0D2B22] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <h3 className="font-editorial text-xl font-semibold text-[#121212]">
                  {lang === 'en' ? 'No orders placed yet' : 'এখনো কোনো অর্ডার করা হয়নি'}
                </h3>
                <p className="text-xs text-[#121212]/65 max-w-sm mx-auto">
                  {lang === 'en'
                    ? 'Every fragrance order you place automatically generates a printable official Khushboo invoice right here.'
                    : 'আপনি অর্ডার করার সাথে সাথে এখানে অফিসিয়াল ইনভয়েস সংরক্ষিত হবে।'}
                </p>
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="px-6 py-2.5 rounded-full bg-[#121212] text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Explore Fragrances' : 'সুবাস দেখুন'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.orderNumber}
                    className="bg-white rounded-2xl p-5 border border-[#121212]/10 space-y-4 shadow-[0_4px_20px_rgba(18,18,18,0.03)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#121212]/10">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#121212] tabular-nums">
                            #{order.orderNumber}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              STATUS_STYLE[order.status]
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-[11px] text-[#121212]/55 tabular-nums">
                            {new Date(order.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-[#121212]/65 mt-1">
                          {order.address}, {order.city} ·{' '}
                          {order.paymentMethod === 'cod'
                            ? 'Cash on Delivery'
                            : order.paymentMethod.toUpperCase()}
                        </p>
                        {order.couponCode && (order.couponDiscount ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#0D2B22]">
                            {lang === 'en'
                              ? `Promo ${order.couponCode}: -${formatBDT(order.couponDiscount!, lang)}`
                              : `প্রোমো ${order.couponCode}: -${formatBDT(order.couponDiscount!, lang)}`}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-base font-bold text-[#121212] tabular-nums">
                            {formatBDT(order.total, lang)}
                          </p>
                          <p className="text-[10.5px] text-[#121212]/55">
                            {order.deliveryFee === 0
                              ? lang === 'en'
                                ? 'Free Delivery'
                                : 'ফ্রি ডেলিভারি'
                              : `${lang === 'en' ? 'Incl. delivery' : 'ডেলিভারি সহ'}`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveInvoiceOrder(order)}
                          className="h-9 px-3.5 rounded-full bg-[#0D2B22] hover:bg-[#121212] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#C8A464]" />
                          <span>{lang === 'en' ? 'View Invoice' : 'ইনভয়েস দেখুন'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Itemized Chips */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {order.items.map((item) => (
                        <div
                          key={`${order.orderNumber}-${item.productId}-${item.sizeLabel}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#121212]/8 text-xs"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-lg object-cover shrink-0 bg-[#121417]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-[#121212] truncate">
                              {lang === 'en' ? item.name : item.nameBn || item.name}
                            </p>
                            <p className="text-[11px] text-[#121212]/60 tabular-nums">
                              {item.sizeLabel} · Qty {item.quantity} ·{' '}
                              <strong className="text-[#121212]">
                                {formatBDT(item.lineTotal, lang)}
                              </strong>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Write a Review & Customer Submitted Reviews Section */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-[#0D2B22]" />
                <h2 className="font-editorial text-2xl font-semibold text-[#121212]">
                  {lang === 'en' ? 'Write a Review' : 'রিভিউ লিখুন'}
                </h2>
              </div>

              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#121212]/10 space-y-4">
                {orderedProducts.length === 0 ? (
                  <p className="text-xs text-[#121212]/65">
                    {lang === 'en'
                      ? 'Once you place an order, you can share a verified review for any fragrance you purchased.'
                      : 'অর্ডার করার পর আপনি এখানে আপনার পছন্দের সুবাস সম্পর্কে রিভিউ দিতে পারবেন।'}
                  </p>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1">
                          {lang === 'en' ? 'Select Ordered Fragrance *' : 'অর্ডারকৃত সুবাস নির্বাচন করুন *'}
                        </label>
                        <select
                          required
                          value={reviewProductId}
                          onChange={(e) => setReviewProductId(e.target.value)}
                          className="w-full h-10 px-3.5 rounded-xl border border-[#121212]/15 text-sm bg-white focus:outline-none focus:border-[#0D2B22]"
                        >
                          {orderedProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {lang === 'en' ? p.name : p.nameBn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1">
                          {lang === 'en' ? 'Your City *' : 'আপনার শহর *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={60}
                          value={reviewCity}
                          onChange={(e) => setReviewCity(e.target.value)}
                          placeholder={lang === 'en' ? 'e.g. Dhaka' : 'যেমন: ঢাকা'}
                          className="w-full h-10 px-3.5 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1.5">
                        {lang === 'en' ? 'Rating *' : 'রেটিং *'}
                      </label>
                      <div className="inline-flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`${star} star${star > 1 ? 's' : ''}`}
                            className="p-1 rounded-lg hover:bg-[#F5EFE6] transition-colors cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= reviewRating
                                  ? 'fill-[#D49B35] text-[#D49B35]'
                                  : 'text-[#121212]/25'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="ml-2 text-xs font-semibold text-[#121212]/70 tabular-nums">
                          {reviewRating} / 5
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#121212]/70 mb-1">
                        {lang === 'en' ? 'Your Review *' : 'আপনার মতামত *'}
                      </label>
                      <textarea
                        rows={3}
                        required
                        minLength={5}
                        maxLength={600}
                        value={reviewQuote}
                        onChange={(e) => setReviewQuote(e.target.value)}
                        placeholder={
                          lang === 'en'
                            ? 'Share how the scent longevity, projection, and bottle felt for you...'
                            : 'সুবাসের স্থায়িত্ব এবং আপনার অভিজ্ঞতা শেয়ার করুন...'
                        }
                        className="w-full p-3 rounded-xl border border-[#121212]/15 text-sm focus:outline-none focus:border-[#0D2B22]"
                      />
                    </div>

                    {reviewErr && <p className="text-xs text-[#8E2424] font-medium">{reviewErr}</p>}
                    {reviewMsg && (
                      <p className="text-xs text-[#0D2B22] font-medium flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        <span>{reviewMsg}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="h-10 px-6 rounded-full bg-[#121212] hover:bg-[#0D2B22] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {submittingReview
                        ? '...'
                        : lang === 'en'
                        ? 'Submit Review'
                        : 'রিভিউ জমা দিন'}
                    </button>
                  </form>
                )}

                {myReviews.length > 0 && (
                  <div className="pt-4 border-t border-[#121212]/10 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#121212]/60">
                      {lang === 'en' ? 'Your Submitted Reviews' : 'আপনার জমাকৃত রিভিউ'}
                    </p>
                    {myReviews.map((rev) => {
                      const status = rev.status || 'approved';
                      const badgeCls =
                        status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : status === 'rejected'
                          ? 'bg-red-50 text-red-800 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200';
                      const badgeText =
                        status === 'approved'
                          ? lang === 'en'
                            ? 'Published'
                            : 'প্রকাশিত'
                          : status === 'rejected'
                          ? lang === 'en'
                            ? 'Hidden'
                            : 'লুকানো'
                          : lang === 'en'
                          ? 'Pending Approval'
                          : 'অনুমোদনের অপেক্ষায়';
                      return (
                        <div
                          key={rev.id}
                          className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#121212]/8 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-[#121212]">
                                {lang === 'en' ? rev.productName : rev.productNameBn || rev.productName}
                              </span>
                              {rev.rating && (
                                <span className="inline-flex items-center gap-0.5 text-[11px] text-[#D49B35] font-semibold">
                                  <Star className="w-3 h-3 fill-current" />
                                  {rev.rating}
                                </span>
                              )}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls}`}
                            >
                              {badgeText}
                            </span>
                          </div>
                          <p className="text-xs text-[#121212]/80 italic">{rev.quote}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Official Invoice Modal */}
      <InvoiceModal
        order={activeInvoiceOrder}
        lang={lang}
        siteSettings={siteSettings}
        onClose={() => setActiveInvoiceOrder(null)}
      />
    </section>
  );
};
