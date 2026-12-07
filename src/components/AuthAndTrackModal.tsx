import React, { useState } from 'react';
import { ArrowRight, LogOut, Package, Search, User, X } from 'lucide-react';
import type { AuthUser, Language, OrderRecord } from '../types/khushboo.ts';
import { formatBDT } from '../i18n.ts';

interface AuthAndTrackModalProps {
  open: boolean;
  initialTab: 'account' | 'track';
  initialAuthMode?: 'login' | 'register';
  onClose: () => void;
  lang: Language;
  user: AuthUser | null;
  orders: OrderRecord[];
  onAuthSuccess: (user: AuthUser, token: string, orders?: OrderRecord[]) => void;
  onLogout: () => void;
  onOpenProfile?: () => void;
}

export const AuthAndTrackModal: React.FC<AuthAndTrackModalProps> = ({
  open,
  initialTab,
  initialAuthMode = 'login',
  onClose,
  lang,
  user,
  orders,
  onAuthSuccess,
  onLogout,
  onOpenProfile,
}) => {
  const [tab, setTab] = useState<'account' | 'track'>(initialTab);
  const [mode, setMode] = useState<'login' | 'register'>(initialAuthMode);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [trackCode, setTrackCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackError, setTrackError] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
    setMode(initialAuthMode);
    setError('');
    setTrackError('');
  }, [initialTab, initialAuthMode, open]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { identifier: identifier.trim(), password }
          : { name: name.trim(), phone: phone.trim(), email: email.trim(), password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        orders?: OrderRecord[];
        error?: string;
      };
      if (!res.ok || !data.user || !data.token) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }
      onAuthSuccess(data.user, data.token, data.orders);
      setPassword('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    if (!trackCode.trim()) return;
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(trackCode.trim())}`);
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setTrackError(data.error || 'Order not found.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setTrackError('Network error while checking order.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Tabs */}
        <div className="inline-flex p-1 rounded-full bg-[#FAF9F6] mb-6">
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'account' ? 'bg-[#1A1A1A] text-white' : 'text-[#1A1A1A]/70'
            }`}
          >
            {lang === 'en' ? 'Account' : 'অ্যাকাউন্ট'}
          </button>
          <button
            type="button"
            onClick={() => setTab('track')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'track' ? 'bg-[#1A1A1A] text-white' : 'text-[#1A1A1A]/70'
            }`}
          >
            {lang === 'en' ? 'Track Order' : 'অর্ডার ট্র্যাক'}
          </button>
        </div>

        {tab === 'account' ? (
          user ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#FAF9F6] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#211B17] text-[#FFF5E8] flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1A1A] truncate">{user.name}</p>
                    <p className="text-xs text-[#1A1A1A]/60 truncate">
                      {user.phone ? `${user.phone} · ` : ''}
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-xs font-semibold text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Sign Out' : 'লগ আউট'}</span>
                </button>
              </div>

              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProfile();
                  }}
                  className="w-full h-11 rounded-full bg-[#211B17] hover:bg-[#1A1A1A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {lang === 'en'
                      ? 'Open My Account, Orders & Invoices'
                      : 'আমার অ্যাকাউন্ট, অর্ডার ও ইনভয়েস'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              <div>
                <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-[#1A1A1A]/60 mb-3">
                  {lang === 'en' ? 'Recent Orders' : 'সাম্প্রতিক অর্ডার'}
                </h3>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#1A1A1A]/60 py-4 text-center bg-[#FAF7F2] rounded-xl">
                    {lang === 'en' ? 'No orders placed in this account yet.' : 'এখনো কোনো অর্ডার নেই।'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.slice(0, 4).map((ord) => (
                      <div
                        key={ord.orderNumber}
                        className="p-3.5 rounded-xl border border-[#1A1A1A]/10 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#1A1A1A]">#{ord.orderNumber}</p>
                          <p className="text-[#211B17] text-[11px]">{ord.status}</p>
                        </div>
                        <span className="font-bold tabular-nums">{formatBDT(ord.total, lang)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1A] mb-1">
                {mode === 'login'
                  ? lang === 'en'
                    ? 'Welcome Back'
                    : 'স্বাগতম'
                  : lang === 'en'
                  ? 'Join Khushboo'
                  : 'খুশবু অ্যাকাউন্ট খুলুন'}
              </h2>
              <p className="text-xs text-[#1A1A1A]/60 mb-5">
                {lang === 'en'
                  ? 'Save your delivery address, view order history, and print official invoices.'
                  : 'আপনার ঠিকানা সংরক্ষণ করুন এবং অর্ডার ও ইনভয়েস দেখুন।'}
              </p>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {mode === 'register' ? (
                  <>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'en' ? 'Full Name *' : 'পুরো নাম *'}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                    />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={lang === 'en' ? 'Phone Number (01XXXXXXXXX) *' : 'মোবাইল নম্বর *'}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                    />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={lang === 'en' ? 'Email Address *' : 'ইমেইল *'}
                      className="w-full h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                    />
                  </>
                ) : (
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={lang === 'en' ? 'Email or Phone Number' : 'ইমেইল বা মোবাইল নম্বর'}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                  />
                )}
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lang === 'en' ? 'Password (min 6 chars)' : 'পাসওয়ার্ড'}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                />
                {error && <p className="text-xs text-[#8E2424]">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-full bg-[#1A1A1A] hover:bg-[#211B17] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading
                    ? '...'
                    : mode === 'login'
                    ? lang === 'en'
                      ? 'Sign In'
                      : 'সাইন ইন'
                    : lang === 'en'
                    ? 'Create Account'
                    : 'অ্যাকাউন্ট তৈরি করুন'}
                </button>
              </form>

              <p className="text-xs text-center text-[#1A1A1A]/65 mt-4">
                {mode === 'login' ? (
                  <>
                    {lang === 'en' ? 'New to Khushboo?' : 'নতুন গ্রাহক?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                      }}
                      className="font-semibold text-[#211B17] underline cursor-pointer"
                    >
                      {lang === 'en' ? 'Create Account' : 'রেজিস্টার করুন'}
                    </button>
                  </>
                ) : (
                  <>
                    {lang === 'en' ? 'Already have an account?' : 'আগে থেকেই অ্যাকাউন্ট আছে?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                      }}
                      className="font-semibold text-[#211B17] underline cursor-pointer"
                    >
                      {lang === 'en' ? 'Sign In' : 'সাইন ইন করুন'}
                    </button>
                  </>
                )}
              </p>
            </div>
          )
        ) : (
          /* Order Tracking */
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1A1A] mb-1">
              {lang === 'en' ? 'Track Your Order' : 'অর্ডার ট্র্যাক করুন'}
            </h2>
            <p className="text-xs text-[#1A1A1A]/60 mb-4">
              {lang === 'en'
                ? 'Enter your Khushboo order number (e.g. KHB-1042) to view status.'
                : 'অর্ডারের অবস্থা জানতে আপনার অর্ডার নম্বর (যেমন KHB-1042) দিন।'}
            </p>
            <form onSubmit={handleTrack} className="flex gap-2 mb-4">
              <input
                type="text"
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="KHB-1042"
                className="flex-1 h-10 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-[#1A1A1A] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Check' : 'দেখুন'}</span>
              </button>
            </form>

            {trackError && <p className="text-xs text-[#8E2424]">{trackError}</p>}
            {trackedOrder && (
              <div className="p-4 rounded-2xl bg-[#FAF9F6] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#1A1A1A] inline-flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#211B17]" />
                    #{trackedOrder.orderNumber}
                  </span>
                  <span className="font-semibold text-[#211B17]">{trackedOrder.status}</span>
                </div>
                <p className="text-[#1A1A1A]/65">
                  {trackedOrder.city} · {trackedOrder.items.length} item(s) ·{' '}
                  <strong className="tabular-nums">{formatBDT(trackedOrder.total, lang)}</strong>
                </p>
                {trackedOrder.couponCode && (trackedOrder.couponDiscount ?? 0) > 0 && (
                  <p className="text-[11px] font-semibold text-[#211B17] tabular-nums">
                    {lang === 'en'
                      ? `Promo ${trackedOrder.couponCode}: -${formatBDT(trackedOrder.couponDiscount!, lang)}`
                      : `প্রোমো ${trackedOrder.couponCode}: -${formatBDT(trackedOrder.couponDiscount!, lang)}`}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
