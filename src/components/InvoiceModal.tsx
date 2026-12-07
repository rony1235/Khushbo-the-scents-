import React from 'react';
import { Printer, Truck, X } from 'lucide-react';
import type { Language, OrderRecord, SiteSettings } from '../types/khushboo.ts';
import { DEFAULT_SITE_SETTINGS } from '../data/catalog.ts';
import { formatBDT } from '../i18n.ts';
import { KhushbooLogo } from './KhushbooLogo.tsx';

interface InvoiceModalProps {
  order: OrderRecord | null;
  lang?: Language;
  siteSettings?: SiteSettings;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  order,
  lang = 'en',
  siteSettings = DEFAULT_SITE_SETTINGS,
  onClose,
}) => {
  if (!order) return null;

  const invoiceId = order.invoiceNumber || `INV-${order.orderNumber}`;
  const formattedDate = new Date(order.createdAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const paymentLabel =
    order.paymentMethod === 'bkash'
      ? 'bKash'
      : order.paymentMethod === 'nagad'
      ? 'Nagad'
      : 'Cash on Delivery';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoiceId}`}
    >
      <div
        className="w-full max-w-2xl bg-white text-[#1A1A1A] rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (Hidden on Print) */}
        <div className="no-print px-5 sm:px-7 py-3.5 bg-[#211B17] text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#C8A165] font-semibold">
              {lang === 'en' ? 'Official Khushboo Invoice' : 'খুশবু অফিসিয়াল ইনভয়েস'}
            </p>
            <p className="text-xs text-[#FFF5E8]/85 tabular-nums">
              {invoiceId} · Order #{order.orderNumber}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-full bg-[#C8A165] hover:bg-[#d8b678] text-[#1A1A1A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Print / Save PDF' : 'প্রিন্ট / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div id="khushboo-printable-invoice" className="p-6 sm:p-9 space-y-6 bg-white text-[#1A1A1A]">
          {/* Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#1A1A1A]/15">
            <div className="space-y-2">
              <KhushbooLogo className="h-10 sm:h-11 w-auto text-[#1A1A1A]" label="Khushboo" />
              <p className="text-xs italic text-[#C8A165] font-medium">
                {siteSettings.slogan || 'Scents That Defines Your Presence.'}
              </p>
              <p className="text-[11px] text-[#1A1A1A]/65">
                {siteSettings.address} · {siteSettings.email} · {siteSettings.whatsappNumber}
              </p>
            </div>

            <div className="sm:text-right space-y-1 text-xs">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#1A1A1A]/55 font-semibold">
                Tax / Retail Invoice
              </p>
              <p className="text-base font-bold text-[#1A1A1A] tabular-nums">{invoiceId}</p>
              <p className="text-[#1A1A1A]/70 tabular-nums">Order ID: #{order.orderNumber}</p>
              <p className="text-[#1A1A1A]/65 tabular-nums">{formattedDate}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#211B17]">
                Status: {order.status}
              </p>
            </div>
          </div>

          {/* Customer & Fulfillment Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-xl bg-[#FAF9F6] border border-[#1A1A1A]/10 text-xs">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#1A1A1A]/55 font-semibold">
                Billed &amp; Delivered To
              </p>
              <p className="text-sm font-semibold text-[#1A1A1A]">{order.customerName}</p>
              <p className="text-[#1A1A1A]/80 tabular-nums">Phone: {order.phone}</p>
              {order.email && <p className="text-[#1A1A1A]/70">Email: {order.email}</p>}
              <p className="text-[#1A1A1A]/80 leading-relaxed pt-0.5">
                {order.address}, {order.city}
              </p>
            </div>

            <div className="space-y-1.5 sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#1A1A1A]/55 font-semibold">
                Payment &amp; Shipping Method
              </p>
              <p className="text-sm font-semibold text-[#1A1A1A]">{paymentLabel}</p>
              <p className="text-[#1A1A1A]/75">
                Zone: {order.zone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'}
              </p>
              {order.freeDeliveryApplied && (
                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#211B17]">
                  <Truck className="w-3.5 h-3.5 text-[#C8A165]" />
                  <span>Free Delivery Applied</span>
                </p>
              )}
            </div>
          </div>

          {/* Itemized Product Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1A1A1A]/20 text-[10.5px] uppercase tracking-wider text-[#1A1A1A]/60">
                  <th className="py-2.5 pr-3 font-semibold">Fragrance</th>
                  <th className="py-2.5 px-2 font-semibold">Size</th>
                  <th className="py-2.5 px-2 font-semibold text-center">Qty</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Unit Price</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]/10">
                {order.items.map((item) => (
                  <tr key={`${item.productId}-${item.sizeLabel}`}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-[#1A1A1A]">
                        {lang === 'en' ? item.name : item.nameBn || item.name}
                      </p>
                      {item.isFreeDelivery && (
                        <span className="text-[10px] text-[#C8A165] font-medium">Free Delivery Item</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-[#1A1A1A]/75 whitespace-nowrap">
                      {item.sizeLabel}
                    </td>
                    <td className="py-3 px-2 text-center font-medium tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap">
                      <span>{formatBDT(item.unitPrice, lang)}</span>
                      {item.originalUnitPrice && item.originalUnitPrice > item.unitPrice && (
                        <span className="block text-[10px] line-through text-[#1A1A1A]/45">
                          {formatBDT(item.originalUnitPrice, lang)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pl-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatBDT(item.lineTotal, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Breakdown */}
          <div className="flex justify-end pt-2 border-t border-[#1A1A1A]/15">
            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-[#1A1A1A]/75">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1A1A1A] tabular-nums">
                  {formatBDT(order.subtotal, lang)}
                </span>
              </div>
              {(order.discountTotal ?? 0) > 0 && (
                <div className="flex justify-between text-[#211B17]">
                  <span>{lang === 'en' ? 'Product Savings' : 'পণ্য ছাড়'}</span>
                  <span className="font-semibold tabular-nums">
                    -{formatBDT(order.discountTotal!, lang)}
                  </span>
                </div>
              )}
              {(order.couponDiscount ?? 0) > 0 && (
                <div className="flex justify-between text-[#211B17] font-medium">
                  <span>
                    {lang === 'en'
                      ? `Promo Code (${order.couponCode || 'PROMO'})`
                      : `প্রোমো কোড (${order.couponCode || 'PROMO'})`}
                  </span>
                  <span className="font-semibold tabular-nums">
                    -{formatBDT(order.couponDiscount!, lang)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#1A1A1A]/75">
                <span>Delivery Fee</span>
                <span className="font-semibold text-[#1A1A1A] tabular-nums">
                  {order.deliveryFee === 0 ? 'Free (৳0)' : formatBDT(order.deliveryFee, lang)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#1A1A1A]/20 text-base font-bold text-[#1A1A1A]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatBDT(order.total, lang)}</span>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="pt-5 border-t border-[#1A1A1A]/10 text-center space-y-1 text-[11px] text-[#1A1A1A]/60">
            <p className="font-medium text-[#1A1A1A]">
              Thank you for choosing Khushboo — Scents That Defines Your Presence.
            </p>
            <p>
              For assistance with your order, message WhatsApp {siteSettings.whatsappNumber} quoting #{order.orderNumber}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
