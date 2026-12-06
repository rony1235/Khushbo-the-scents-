import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  DollarSign,
  Download,
  Package,
  Percent,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
import type { OrderRecord, Product } from '../../types/khushboo.ts';
import { exportSalesReportCsv } from '../../utils/csvExport.ts';

type DateRangePreset = 'today' | '7d' | 'month' | 'all' | 'custom';

interface AdminSalesAnalyticsProps {
  orders: OrderRecord[];
  products: Product[];
  pendingDeliveriesCount: number;
  newsletterCount: number;
}

function toDhakaDateString(dateInput: Date | string): string {
  const ms = typeof dateInput === 'string' ? new Date(dateInput).getTime() : dateInput.getTime();
  if (!Number.isFinite(ms)) return '';
  return new Date(ms + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function enumerateDays(startStr: string, endStr: string, maxDays = 45): string[] {
  if (!startStr || !endStr || startStr > endStr) return [];
  const days: string[] = [];
  let cursor = startStr;
  while (cursor <= endStr && days.length < maxDays) {
    days.push(cursor);
    cursor = addDaysToDateStr(cursor, 1);
  }
  return days;
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export const AdminSalesAnalytics: React.FC<AdminSalesAnalyticsProps> = ({
  orders,
  products,
  pendingDeliveriesCount,
  newsletterCount,
}) => {
  const todayDhaka = useMemo(() => toDhakaDateString(new Date()), []);
  const [preset, setPreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState<string>(() => addDaysToDateStr(todayDhaka, -6));
  const [customEnd, setCustomEnd] = useState<string>(() => todayDhaka);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const { startDate, endDate, rangeLabel } = useMemo(() => {
    if (preset === 'today') {
      return { startDate: todayDhaka, endDate: todayDhaka, rangeLabel: 'Today' };
    }
    if (preset === '7d') {
      return {
        startDate: addDaysToDateStr(todayDhaka, -6),
        endDate: todayDhaka,
        rangeLabel: 'Last 7 Days',
      };
    }
    if (preset === 'month') {
      const monthStart = `${todayDhaka.slice(0, 7)}-01`;
      return { startDate: monthStart, endDate: todayDhaka, rangeLabel: 'This Month' };
    }
    if (preset === 'custom') {
      const s = customStart || todayDhaka;
      const e = customEnd || todayDhaka;
      const orderedStart = s <= e ? s : e;
      const orderedEnd = s <= e ? e : s;
      return {
        startDate: orderedStart,
        endDate: orderedEnd,
        rangeLabel: `${orderedStart} to ${orderedEnd}`,
      };
    }
    return { startDate: '', endDate: '', rangeLabel: 'All Time' };
  }, [preset, customStart, customEnd, todayDhaka]);

  const filteredOrders = useMemo(() => {
    if (!startDate && !endDate) return orders;
    return orders.filter((order) => {
      const d = toDhakaDateString(order.createdAt);
      if (!d) return false;
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [orders, startDate, endDate]);

  const metrics = useMemo(() => {
    const activeOrders = filteredOrders.filter((o) => o.status !== 'Cancelled');
    const cancelledOrders = filteredOrders.filter((o) => o.status === 'Cancelled');
    const deliveredOrders = activeOrders.filter((o) => o.status === 'Delivered');

    const grossRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const deliveredRevenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrders = filteredOrders.length;
    const aov = activeOrders.length > 0 ? Math.round(grossRevenue / activeOrders.length) : 0;

    let totalUnitsSold = 0;
    let totalProductSavings = 0;
    let totalCouponDiscounts = 0;

    const productMap = new Map<
      string,
      { productId: string; name: string; units: number; revenue: number }
    >();
    const sizeMap = new Map<string, { sizeLabel: string; units: number; revenue: number }>();
    const dailyMap = new Map<
      string,
      { date: string; revenue: number; deliveredRevenue: number; orders: number; units: number }
    >();

    for (const order of activeOrders) {
      totalProductSavings += order.discountTotal ?? 0;
      totalCouponDiscounts += order.couponDiscount ?? 0;

      const dayKey = toDhakaDateString(order.createdAt);
      const existingDay = dailyMap.get(dayKey) || {
        date: dayKey,
        revenue: 0,
        deliveredRevenue: 0,
        orders: 0,
        units: 0,
      };
      existingDay.revenue += order.total;
      if (order.status === 'Delivered') {
        existingDay.deliveredRevenue += order.total;
      }
      existingDay.orders += 1;

      for (const item of order.items) {
        totalUnitsSold += item.quantity;
        existingDay.units += item.quantity;

        const prevProd = productMap.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          units: 0,
          revenue: 0,
        };
        prevProd.units += item.quantity;
        prevProd.revenue += item.lineTotal;
        productMap.set(item.productId, prevProd);

        const sizeKey = item.sizeLabel || 'Standard';
        const prevSize = sizeMap.get(sizeKey) || {
          sizeLabel: sizeKey,
          units: 0,
          revenue: 0,
        };
        prevSize.units += item.quantity;
        prevSize.revenue += item.lineTotal;
        sizeMap.set(sizeKey, prevSize);
      }

      dailyMap.set(dayKey, existingDay);
    }

    const totalDiscountsGiven = totalProductSavings + totalCouponDiscounts;

    // Build sorted daily series
    let dailySeries: {
      date: string;
      revenue: number;
      deliveredRevenue: number;
      orders: number;
      units: number;
    }[] = [];

    if (preset === 'today' || preset === '7d' || preset === 'month') {
      const span = enumerateDays(startDate, endDate, 35);
      dailySeries = span.map(
        (d) =>
          dailyMap.get(d) || {
            date: d,
            revenue: 0,
            deliveredRevenue: 0,
            orders: 0,
            units: 0,
          }
      );
    } else if (preset === 'custom' && startDate && endDate) {
      const span = enumerateDays(startDate, endDate, 35);
      if (span.length > 0 && addDaysToDateStr(startDate, 35) > endDate) {
        dailySeries = span.map(
          (d) =>
            dailyMap.get(d) || {
              date: d,
              revenue: 0,
              deliveredRevenue: 0,
              orders: 0,
              units: 0,
            }
        );
      } else {
        dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
      }
    } else {
      const activeDays = Array.from(dailyMap.values()).sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      if (activeDays.length > 0) {
        const earliest = activeDays[0].date;
        const latest =
          activeDays[activeDays.length - 1].date > todayDhaka
            ? activeDays[activeDays.length - 1].date
            : todayDhaka;
        const span = enumerateDays(earliest, latest, 31);
        dailySeries =
          span.length > 0 && addDaysToDateStr(earliest, 31) > latest
            ? span.map(
                (d) =>
                  dailyMap.get(d) || {
                    date: d,
                    revenue: 0,
                    deliveredRevenue: 0,
                    orders: 0,
                    units: 0,
                  }
              )
            : activeDays.slice(-30);
      } else {
        dailySeries = enumerateDays(addDaysToDateStr(todayDhaka, -6), todayDhaka, 7).map((d) => ({
          date: d,
          revenue: 0,
          deliveredRevenue: 0,
          orders: 0,
          units: 0,
        }));
      }
    }

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
      .slice(0, 7);

    const bottleSizes = Array.from(sizeMap.values()).sort(
      (a, b) => b.units - a.units || b.revenue - a.revenue
    );

    return {
      grossRevenue,
      deliveredRevenue,
      deliveredCount: deliveredOrders.length,
      totalOrders,
      activeCount: activeOrders.length,
      cancelledCount: cancelledOrders.length,
      aov,
      totalUnitsSold,
      totalDiscountsGiven,
      totalCouponDiscounts,
      dailySeries,
      topProducts,
      bottleSizes,
    };
  }, [filteredOrders, preset, startDate, endDate, todayDhaka]);

  const maxDailyRevenue = Math.max(
    1,
    ...metrics.dailySeries.map((d) => d.revenue)
  );
  const maxProductRevenue = Math.max(
    1,
    ...metrics.topProducts.map((p) => p.revenue)
  );
  const maxSizeUnits = Math.max(
    1,
    ...metrics.bottleSizes.map((s) => s.units)
  );

  const activeHoverDay =
    (hoveredDay && metrics.dailySeries.find((d) => d.date === hoveredDay)) ||
    metrics.dailySeries[metrics.dailySeries.length - 1] ||
    null;

  return (
    <div className="space-y-6">
      {/* Date Range Toolbar & Sales Report CSV Export */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#13171D] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8A464] mr-1">
            <Calendar className="w-4 h-4" />
            <span>Period:</span>
          </span>

          {(
            [
              ['today', 'Today'],
              ['7d', 'Last 7 Days'],
              ['month', 'This Month'],
              ['all', 'All Time'],
              ['custom', 'Custom Range'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                preset === key
                  ? 'bg-[#C8A464] text-[#121212]'
                  : 'bg-[#0B0E11] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {label}
            </button>
          ))}

          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 ml-1">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Start date"
                className="h-8 px-2.5 rounded-lg bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="End date"
                className="h-8 px-2.5 rounded-lg bg-[#0B0E11] border border-white/15 text-xs text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3 py-1 rounded-full bg-white/6 text-[11px] text-slate-300 inline-flex items-center gap-1.5 tabular-nums">
            <Truck className="w-3.5 h-3.5 text-[#C8A464]" />
            <span>{pendingDeliveriesCount} pending deliveries</span>
          </span>
          <button
            type="button"
            disabled={filteredOrders.length === 0}
            onClick={() => exportSalesReportCsv(filteredOrders, rangeLabel)}
            className="h-9 px-4 rounded-xl bg-[#0D2B22] hover:bg-[#143d31] border border-[#C8A464]/40 text-[#EAD8C8] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-[#C8A464]" />
            <span>Export Sales Report (.csv)</span>
          </button>
        </div>
      </div>

      {/* 6 Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Gross Revenue</span>
            <DollarSign className="w-4 h-4 text-[#C8A464]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatBDT(metrics.grossRevenue)}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1">
            {metrics.activeCount} active order(s)
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-[#C8A464]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
            {metrics.totalOrders}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
            {metrics.cancelledCount} cancelled · {newsletterCount} subscribers
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Delivered Revenue</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
            {formatBDT(metrics.deliveredRevenue)}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
            {metrics.deliveredCount} delivered order(s)
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Average Order Value</span>
            <TrendingUp className="w-4 h-4 text-[#C8A464]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatBDT(metrics.aov)}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1">AOV ({rangeLabel})</p>
        </div>

        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Total Units Sold</span>
            <Package className="w-4 h-4 text-[#C8A464]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
            {metrics.totalUnitsSold}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
            Across {products.length} catalog SKUs
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#13171D] border border-white/10">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Discounts Given</span>
            <Percent className="w-4 h-4 text-[#C8A464]" />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums">
            {formatBDT(metrics.totalDiscountsGiven)}
          </p>
          <p className="text-[10.5px] text-slate-400 mt-1 tabular-nums">
            {formatBDT(metrics.totalCouponDiscounts)} via promo codes
          </p>
        </div>
      </div>

      {/* Daily Sales Revenue Trend Bar Chart */}
      <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#C8A464]" />
              <span>Daily Sales Revenue Trend ({rangeLabel})</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Hover or tap any day bar to inspect gross revenue, order volume, and bottle units.
            </p>
          </div>

          {activeHoverDay && (
            <div className="px-3.5 py-1.5 rounded-xl bg-[#0B0E11] border border-[#C8A464]/30 text-xs flex flex-wrap items-center gap-3 tabular-nums">
              <span className="font-semibold text-white">
                {formatShortDate(activeHoverDay.date)}
              </span>
              <span className="text-[#C8A464] font-bold">
                {formatBDT(activeHoverDay.revenue)}
              </span>
              <span className="text-slate-400">
                {activeHoverDay.orders} order(s) · {activeHoverDay.units} unit(s)
              </span>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto pb-1">
          <div className="min-w-[460px] pt-4">
            <div className="h-44 flex items-end gap-1.5 sm:gap-2 border-b border-white/10 pb-2 px-1">
              {metrics.dailySeries.map((day) => {
                const heightPct =
                  day.revenue > 0
                    ? Math.max(8, Math.round((day.revenue / maxDailyRevenue) * 100))
                    : 2;
                const deliveredPct =
                  day.revenue > 0
                    ? Math.round((day.deliveredRevenue / day.revenue) * 100)
                    : 0;
                const isSelected = activeHoverDay?.date === day.date;

                return (
                  <div
                    key={day.date}
                    onMouseEnter={() => setHoveredDay(day.date)}
                    onClick={() => setHoveredDay(day.date)}
                    className="flex-1 min-w-[14px] h-full flex flex-col justify-end items-center group cursor-pointer"
                    title={`${day.date}: ${formatBDT(day.revenue)} (${day.orders} orders)`}
                  >
                    <div
                      className={`w-full max-w-[34px] rounded-t-md relative overflow-hidden transition-all ${
                        day.revenue === 0
                          ? 'bg-white/8'
                          : isSelected
                          ? 'bg-[#d8b678] ring-2 ring-[#C8A464]/50'
                          : 'bg-[#C8A464]/80 group-hover:bg-[#C8A464]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    >
                      {day.deliveredRevenue > 0 && (
                        <div
                          className="absolute bottom-0 left-0 right-0 bg-emerald-500/75"
                          style={{ height: `${deliveredPct}%` }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 px-1 tabular-nums">
              <span>{formatShortDate(metrics.dailySeries[0]?.date || todayDhaka)}</span>
              <span className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C8A464]" />
                  Gross Revenue
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/80" />
                  Delivered Portion
                </span>
              </span>
              <span>
                {formatShortDate(
                  metrics.dailySeries[metrics.dailySeries.length - 1]?.date || todayDhaka
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Selling Fragrances & Bottle Sizes Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Top Selling Fragrances ({rangeLabel})
            </h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              By revenue &amp; units
            </span>
          </div>

          {metrics.topProducts.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No product sales recorded in this date range yet.
            </div>
          ) : (
            <div className="space-y-3">
              {metrics.topProducts.map((prod, idx) => {
                const widthPct = Math.max(
                  6,
                  Math.round((prod.revenue / maxProductRevenue) * 100)
                );
                return (
                  <div key={prod.productId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-white truncate">
                        <span className="text-[#C8A464] font-bold mr-1.5 tabular-nums">
                          #{idx + 1}
                        </span>
                        {prod.name}
                      </span>
                      <span className="text-slate-300 tabular-nums shrink-0">
                        <strong className="text-white">{prod.units}</strong> unit(s) ·{' '}
                        <strong className="text-[#C8A464]">
                          {formatBDT(prod.revenue)}
                        </strong>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0B0E11] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0D2B22] to-[#C8A464]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Bottle Sizes &amp; Variants Breakdown
            </h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              3ml · 3.5ml · 6ml · 12ml · 30ml · 50ml · 100ml · Combos
            </span>
          </div>

          {metrics.bottleSizes.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No bottle variant sales recorded in this date range yet.
            </div>
          ) : (
            <div className="space-y-3">
              {metrics.bottleSizes.map((sz) => {
                const widthPct = Math.max(
                  6,
                  Math.round((sz.units / maxSizeUnits) * 100)
                );
                const unitShare =
                  metrics.totalUnitsSold > 0
                    ? Math.round((sz.units / metrics.totalUnitsSold) * 100)
                    : 0;
                return (
                  <div key={sz.sizeLabel} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-white">
                        <span className="px-2 py-0.5 rounded bg-[#0B0E11] border border-white/15 text-[#C8A464] font-mono text-[11px]">
                          {sz.sizeLabel}
                        </span>
                        <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                          {unitShare}% share
                        </span>
                      </span>
                      <span className="text-slate-300 tabular-nums shrink-0">
                        <strong className="text-white">{sz.units}</strong> sold ·{' '}
                        <strong className="text-emerald-300">
                          {formatBDT(sz.revenue)}
                        </strong>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#0B0E11] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
