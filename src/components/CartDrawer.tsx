import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  CartItem,
  Language,
  OrderRecord,
  Product,
  SiteSettings,
} from '../types/khushboo.ts';
import { COPY, formatBDT } from '../i18n.ts';
import { CustomBottleArt } from './CustomBottleArt.tsx';
import { getVariantPricing } from '../utils/pricing.ts';
import { DEFAULT_SITE_SETTINGS } from '../data/catalog.ts';
import { InvoiceModal } from './InvoiceModal.tsx';
import { trackMetaInitiateCheckout } from '../utils/metaPixel.ts';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  lang: Language;
  user: AuthUser | null;
  authToken: string | null;
  siteSettings?: SiteSettings;
  onUpdateQty: (productId: string, sizeLabel: string, delta: number) => void;
  onRemoveItem: (productId: string, sizeLabel: string) => void;
  onClearCart: () => void;
  onOrderComplete: (order: OrderRecord) => void;
  initialStep?: 'bag' | 'checkout';
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  products,
  lang,
  user,
  authToken,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderComplete,
  initialStep = 'bag',
}) => {
  const t = COPY[lang];
  const [step, setStep] = useState<'bag' | 'checkout' | 'receipt'>(initialStep);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [zone, setZone] = useState<'inside-dhaka' | 'outside-dhaka'>('inside-dhaka');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'nagad'>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name || '');
      setPhone((prev) => prev || user.phone || '');
      setEmail((prev) => prev || user.email || '');
      if (user.savedAddress) {
        setAddress((prev) => prev || user.savedAddress!.address || '');
        setCity(user.savedAddress.city || 'Dhaka');
        setZone(user.savedAddress.zone || 'inside-dhaka');
      }
    }
  }, [user]);

  const enriched = useMemo(() => {
    return items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const sizeObj = product.sizes.find((s) => s.label === item.sizeLabel) || product.sizes[0];
        const pricing = getVariantPricing(product, sizeObj);
        return {
          ...item,
          product,
          sizeObj,
          unitPrice: pricing.finalPrice,
          compareAtPrice: pricing.compareAtPrice,
          lineTotal: pricing.finalPrice * item.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [items, products]);

  const freeThreshold = siteSettings.freeDeliveryThreshold ?? 2500;
  const insideFee = siteSettings.insideDhakaDeliveryFee ?? 60;
  const outsideFee = siteSettings.outsideDhakaDeliveryFee ?? 120;

  const subtotal = enriched.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountSaved = enriched.reduce(
    (sum, item) =>
      sum +
      (item.compareAtPrice && item.compareAtPrice > item.unitPrice
        ? (item.compareAtPrice - item.unitPrice) * item.quantity
        : 0),
    0
  );
  const hasFreeDeliveryProduct = enriched.some((item) => Boolean(item.product.isFreeDelivery));
  const freeDeliveryUnlocked = hasFreeDeliveryProduct || subtotal >= freeThreshold;
  const deliveryFee =
    subtotal === 0 || freeDeliveryUnlocked ? 0 : zone === 'inside-dhaka' ? insideFee : outsideFee;
  const couponDiscount = appliedCoupon ? Math.min(subtotal, appliedCoupon.discountAmount) : 0;
  const total = Math.max(0, subtotal - couponDiscount) + deliveryFee;
  const remainingForFree = hasFreeDeliveryProduct ? 0 : Math.max(0, freeThreshold - subtotal);

  useEffect(() => {
    if (!appliedCoupon) return;
    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setCouponError('');
      return;
    }
    let cancelled = false;
    const revalidate = async () => {
      try {
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: appliedCoupon.code, subtotal }),
        });
        const data = (await res.json()) as {
          valid?: boolean;
          discountAmount?: number;
          coupon?: { code: string };
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.valid) {
          setAppliedCoupon(null);
          setCouponError(data.error || '');
          return;
        }
        const nextAmt = Math.max(0, Math.round(data.discountAmount || 0));
        setAppliedCoupon((prev) =>
          prev && prev.discountAmount === nextAmt
            ? prev
            : { code: data.coupon?.code || appliedCoupon.code, discountAmount: nextAmt }
        );
      } catch {
        // Keep existing applied coupon state on transient network glitch
      }
    };
    void revalidate();
    return () => {
      cancelled = true;
    };
  }, [subtotal, appliedCoupon?.code]);

  useEffect(() => {
    if (!open) return;
    if (initialStep === 'checkout') {
      setStep('checkout');
      trackMetaInitiateCheckout(items, total, siteSettings.metaPixelId);
    } else {
      setStep('bag');
    }
  }, [open, initialStep]);

  if (!open) return null;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError(lang === 'en' ? 'Please enter a promo code.' : 'প্রোমো কোড লিখুন।');
      return;
    }
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        discountAmount?: number;
        coupon?: { code: string };
        error?: string;
      };
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(
          data.error || (lang === 'en' ? 'Invalid promo code.' : 'সঠিক প্রোমো কোড নয়।')
        );
        return;
      }
      setAppliedCoupon({
        code: data.coupon?.code || code,
        discountAmount: Math.max(0, Math.round(data.discountAmount || 0)),
      });
      setCouponInput(data.coupon?.code || code);
      setCouponError('');
    } catch {
      setCouponError(
        lang === 'en'
          ? 'Could not verify promo code. Please try again.'
          : 'প্রোমো কোড যাচাই করা যায়নি।'
      );
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const renderPromoCodeBox = () => (
    <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#1A1A1A]/10 space-y-2">
      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1A1A1A]">
        <Tag className="w-3.5 h-3.5 text-[#211B17]" />
        <span>{lang === 'en' ? 'Promo / Coupon Code' : 'প্রোমো / কুপন কোড'}</span>
      </label>

      {appliedCoupon ? (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#211B17]">
          <div className="flex items-center gap-1.5 min-w-0 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {lang === 'en'
                ? `Coupon ${appliedCoupon.code} applied: -${formatBDT(couponDiscount, lang)} OFF`
                : `কুপন ${appliedCoupon.code} প্রয়োগ হয়েছে: -${formatBDT(couponDiscount, lang)} ছাড়`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemoveCoupon}
            className="text-[11px] font-semibold text-[#8E2424] hover:underline shrink-0 cursor-pointer"
          >
            {lang === 'en' ? 'Remove' : 'মুছুন'}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={couponInput}
            onChange={(e) => {
              setCouponInput(e.target.value.toUpperCase());
              if (couponError) setCouponError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleApplyCoupon();
              }
            }}
            placeholder={lang === 'en' ? 'e.g. KHUSHBOO10' : 'যেমন: KHUSHBOO10'}
            className="flex-1 h-9 px-3 rounded-xl border border-[#1A1A1A]/15 bg-white text-xs font-medium uppercase tracking-wide text-[#1A1A1A] focus:outline-none focus:border-[#211B17]"
          />
          <button
            type="button"
            disabled={couponLoading || !couponInput.trim()}
            onClick={() => void handleApplyCoupon()}
            className="h-9 px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#211B17] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 shrink-0"
          >
            {couponLoading ? '...' : lang === 'en' ? 'Apply' : 'প্রয়োগ'}
          </button>
        </div>
      )}

      {couponError && (
        <p className="text-[11px] text-[#8E2424] font-medium">{couponError}</p>
      )}
    </div>
  );

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          phone,
          email,
          city,
          address,
          zone,
          paymentMethod,
          couponCode: appliedCoupon?.code,
          items,
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || 'Could not confirm order.');
        setSubmitting(false);
        return;
      }
      setConfirmedOrder(data.order);
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError('');
      onOrderComplete(data.order);
      onClearCart();
      setStep('receipt');
    } catch {
      setError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('bag');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs" onClick={resetAndClose}>
      <aside
        className="w-full sm:max-w-md bg-white h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        aria-label={t.yourBag}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1A1A1A]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label="Back to bag"
                className="w-8 h-8 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-editorial text-xl font-semibold text-[#1A1A1A]">
              {step === 'receipt'
                ? lang === 'en'
                  ? 'Order Confirmed'
                  : 'অর্ডার নিশ্চিত হয়েছে'
                : step === 'checkout'
                ? lang === 'en'
                  ? 'Delivery Details'
                  : 'ডেলিভারি তথ্য'
                : t.yourBag}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close bag"
            className="w-8 h-8 rounded-full hover:bg-[#FAF9F6] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'receipt' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#211B17] text-white">
                <div className="flex items-center gap-2 text-[#C8A165] text-xs font-semibold uppercase tracking-wider mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{confirmedOrder.status}</span>
                </div>
                <p className="font-editorial text-2xl font-semibold">
                  Order #{confirmedOrder.orderNumber}
                </p>
                <p className="text-xs text-[#FFF5E8]/80 mt-1">
                  {confirmedOrder.customerName} · {confirmedOrder.phone}
                </p>
                <p className="text-xs text-[#FFF5E8]/75 mt-0.5">
                  {confirmedOrder.address}, {confirmedOrder.city}
                </p>
              </div>

              <div className="space-y-3">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.sizeLabel}`}
                    className="flex items-center justify-between text-xs py-2 border-b border-[#1A1A1A]/8"
                  >
                    <div>
                      <p className="font-semibold text-[#1A1A1A]">
                        {lang === 'en' ? item.name : item.nameBn} ({item.sizeLabel})
                      </p>
                      <p className="text-[#1A1A1A]/55">Qty: {item.quantity}</p>
                    </div>
                    <span className="font-semibold tabular-nums">
                      {formatBDT(item.lineTotal, lang)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#1A1A1A]/70">{lang === 'en' ? 'Subtotal' : 'সাবটোটাল'}</span>
                  <span className="font-semibold tabular-nums">
                    {formatBDT(confirmedOrder.subtotal, lang)}
                  </span>
                </div>
                {(confirmedOrder.discountTotal ?? 0) > 0 && (
                  <div className="flex justify-between text-[#211B17]">
                    <span>{lang === 'en' ? 'Product Savings' : 'পণ্য ছাড়'}</span>
                    <span className="font-semibold tabular-nums">
                      -{formatBDT(confirmedOrder.discountTotal!, lang)}
                    </span>
                  </div>
                )}
                {(confirmedOrder.couponDiscount ?? 0) > 0 && (
                  <div className="flex justify-between text-[#211B17] font-medium">
                    <span>
                      {lang === 'en'
                        ? `Promo (${confirmedOrder.couponCode})`
                        : `প্রোমো (${confirmedOrder.couponCode})`}
                    </span>
                    <span className="font-semibold tabular-nums">
                      -{formatBDT(confirmedOrder.couponDiscount!, lang)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#1A1A1A]/70">{lang === 'en' ? 'Delivery' : 'ডেলিভারি'}</span>
                  <span className="font-semibold tabular-nums">
                    {confirmedOrder.deliveryFee === 0
                      ? lang === 'en'
                        ? 'Free'
                        : 'ফ্রি'
                      : formatBDT(confirmedOrder.deliveryFee, lang)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#1A1A1A]/10 text-sm font-bold">
                  <span>{lang === 'en' ? 'Total Payable' : 'মোট'}</span>
                  <span className="tabular-nums">{formatBDT(confirmedOrder.total, lang)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="w-full h-11 rounded-full bg-[#211B17] hover:bg-[#1A1A1A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#C8A165]" />
                  <span>{lang === 'en' ? 'View / Print Official Invoice' : 'অফিসিয়াল ইনভয়েস দেখুন'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full h-11 rounded-full bg-[#1A1A1A] text-white text-xs font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Continue Exploring Khushboo' : 'কেনাকাটা চালিয়ে যান'}
                </button>
              </div>
            </div>
          ) : enriched.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#FAF9F6] text-[#211B17] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-editorial text-xl text-[#1A1A1A] mb-1.5">
                {lang === 'en' ? 'Your bag is empty' : 'আপনার ব্যাগ খালি'}
              </p>
              <p className="text-xs text-[#1A1A1A]/60 max-w-xs">{t.emptyBag}</p>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-4">
              {/* Free Delivery Progress */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] text-xs">
                <p className="font-medium text-[#1A1A1A] mb-2 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#211B17] shrink-0" />
                  <span>
                    {hasFreeDeliveryProduct
                      ? lang === 'en'
                        ? 'Free Delivery unlocked via qualifying product'
                        : 'ফ্রি ডেলিভারি প্রোডাক্টের কারণে ডেলিভারি ফ্রি'
                      : remainingForFree === 0
                      ? t.freeDeliveryUnlocked
                      : `${formatBDT(remainingForFree, lang)} ${t.freeDeliveryAway}`}
                  </span>
                </p>
                <div className="h-1.5 w-full rounded-full bg-[#1A1A1A]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#211B17] transition-all duration-300"
                    style={{
                      width: `${freeDeliveryUnlocked ? 100 : Math.min(100, (subtotal / Math.max(1, freeThreshold)) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {enriched.map(({ product, sizeObj, unitPrice, compareAtPrice, quantity, lineTotal }) => {
                const thumbImage = sizeObj.image || product.image;
                return (
                  <div
                    key={`${product.id}-${sizeObj.label}`}
                    className="flex gap-3.5 pb-4 border-b border-[#1A1A1A]/8"
                  >
                    <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#121417] shrink-0">
                      {product.customArt && !sizeObj.image ? (
                        <CustomBottleArt variant={product.customArt} />
                      ) : (
                        <img
                          src={thumbImage}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-sans text-sm font-semibold text-[#1A1A1A] truncate">
                            {lang === 'en' ? product.name : product.nameBn}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id, sizeObj.label)}
                            aria-label="Remove item"
                            className="text-[#1A1A1A]/40 hover:text-[#8E2424] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-[#1A1A1A]/60">
                          {lang === 'en' ? sizeObj.label : sizeObj.labelBn} ·{' '}
                          {formatBDT(unitPrice, lang)}
                          {compareAtPrice && (
                            <span className="line-through opacity-60 ml-1">
                              {formatBDT(compareAtPrice, lang)}
                            </span>
                          )}
                        </p>
                        {product.isFreeDelivery && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#FFF5E8]/70 text-[10px] font-semibold text-[#1A1A1A]">
                            {lang === 'en' ? 'Free Delivery' : 'ফ্রি ডেলিভারি'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center rounded-full border border-[#1A1A1A]/15 h-7 px-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, sizeObj.label, -1)}
                            aria-label="Decrease"
                            className="w-5 h-5 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, sizeObj.label, 1)}
                            aria-label="Increase"
                            className="w-5 h-5 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-bold tabular-nums">
                          {formatBDT(lineTotal, lang)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {renderPromoCodeBox()}
            </div>
          ) : (
            /* Checkout Form */
            <form id="khushboo-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {lang === 'en' ? 'Full Name *' : 'পুরো নাম *'}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tariqul Islam"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {lang === 'en' ? 'Mobile Number *' : 'মোবাইল নম্বর *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {lang === 'en' ? 'Email (Optional)' : 'ইমেইল (ঐচ্ছিক)'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {lang === 'en' ? 'Delivery Zone' : 'ডেলিভারি এলাকা'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setZone('inside-dhaka');
                      setCity('Dhaka');
                    }}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                      zone === 'inside-dhaka'
                        ? 'border-[#211B17] bg-[#211B17]/5 text-[#211B17]'
                        : 'border-[#1A1A1A]/15 text-[#1A1A1A]/70'
                    }`}
                  >
                    <div>{lang === 'en' ? 'Inside Dhaka' : 'ঢাকার ভেতরে'}</div>
                    <div className="text-[11px] font-normal opacity-75">
                      {freeDeliveryUnlocked ? 'Free' : formatBDT(insideFee, lang)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setZone('outside-dhaka')}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold text-left cursor-pointer transition-colors ${
                      zone === 'outside-dhaka'
                        ? 'border-[#211B17] bg-[#211B17]/5 text-[#211B17]'
                        : 'border-[#1A1A1A]/15 text-[#1A1A1A]/70'
                    }`}
                  >
                    <div>{lang === 'en' ? 'Outside Dhaka' : 'ঢাকার বাইরে'}</div>
                    <div className="text-[11px] font-normal opacity-75">
                      {freeDeliveryUnlocked ? 'Free' : formatBDT(outsideFee, lang)}
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {lang === 'en' ? 'District / City *' : 'জেলা / শহর *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    {lang === 'en' ? 'Payment Method' : 'পেমেন্ট মাধ্যম'}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                    className="w-full h-11 px-3 rounded-xl border border-[#1A1A1A]/15 text-sm bg-white focus:outline-none focus:border-[#211B17]"
                  >
                    <option value="cod">Cash on Delivery</option>
                    <option value="bkash">bKash (Pay at Confirmation)</option>
                    <option value="nagad">Nagad (Pay at Confirmation)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {lang === 'en' ? 'Full Delivery Address *' : 'সম্পূর্ণ ঠিকানা *'}
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Block / Thana..."
                  className="w-full p-3 rounded-xl border border-[#1A1A1A]/15 text-sm focus:outline-none focus:border-[#211B17]"
                />
              </div>

              {renderPromoCodeBox()}

              {error && <p className="text-xs text-[#8E2424] font-medium">{error}</p>}
            </form>
          )}
        </div>

        {/* Footer Totals */}
        {enriched.length > 0 && step !== 'receipt' && (
          <div className="p-6 border-t border-[#1A1A1A]/10 bg-[#FAF7F2] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#1A1A1A]/70">
                <span>{lang === 'en' ? 'Subtotal' : 'সাবটোটাল'}</span>
                <span className="font-semibold text-[#1A1A1A] tabular-nums">
                  {formatBDT(subtotal, lang)}
                </span>
              </div>
              {discountSaved > 0 && (
                <div className="flex justify-between text-[#211B17]">
                  <span>{lang === 'en' ? 'Savings' : 'সাশ্রয়'}</span>
                  <span className="font-semibold tabular-nums">-{formatBDT(discountSaved, lang)}</span>
                </div>
              )}
              {appliedCoupon && couponDiscount > 0 && (
                <div className="flex justify-between text-[#211B17] font-medium">
                  <span>
                    {lang === 'en'
                      ? `Promo (${appliedCoupon.code})`
                      : `প্রোমো (${appliedCoupon.code})`}
                  </span>
                  <span className="font-semibold tabular-nums">
                    -{formatBDT(couponDiscount, lang)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#1A1A1A]/70">
                <span>{lang === 'en' ? 'Delivery Charge' : 'ডেলিভারি চার্জ'}</span>
                <span className="font-semibold text-[#1A1A1A] tabular-nums">
                  {deliveryFee === 0 ? (lang === 'en' ? 'Free' : 'ফ্রি') : formatBDT(deliveryFee, lang)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#1A1A1A]/10 text-sm font-bold text-[#1A1A1A]">
                <span>{lang === 'en' ? 'Total' : 'সর্বমোট'}</span>
                <span className="tabular-nums">{formatBDT(total, lang)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => {
                  trackMetaInitiateCheckout(items, total, siteSettings.metaPixelId);
                  setStep('checkout');
                }}
                className="w-full h-11 rounded-full bg-[#1A1A1A] hover:bg-[#211B17] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
              >
                {t.checkout}
              </button>
            ) : (
              <button
                type="submit"
                form="khushboo-checkout-form"
                disabled={submitting}
                className="w-full h-11 rounded-full bg-[#211B17] hover:bg-[#1A1A1A] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? lang === 'en'
                    ? 'Confirming Order...'
                    : 'নিশ্চিত হচ্ছে...'
                  : `${t.placeOrder} · ${formatBDT(total, lang)}`}
              </button>
            )}
          </div>
        )}
      </aside>
      <InvoiceModal
        order={invoiceOpen ? confirmedOrder : null}
        lang={lang}
        siteSettings={siteSettings}
        onClose={() => setInvoiceOpen(false)}
      />
    </div>
  );
};
