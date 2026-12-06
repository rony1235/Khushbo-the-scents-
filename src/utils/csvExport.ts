import type { OrderRecord } from '../types/khushboo.ts';

export type CourierProvider = 'steadfast' | 'pathao' | 'redx';

export function formatBdPhone11(raw: string): string {
  let digits = (raw || '').replace(/\D/g, '');
  if (digits.startsWith('880')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('88') && digits.length >= 13) {
    digits = digits.slice(2);
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    digits = `0${digits}`;
  }
  return digits || raw.trim();
}

export function summarizeOrderItems(order: OrderRecord): string {
  return order.items
    .map((item) => `${item.name} (${item.sizeLabel}) x${item.quantity}`)
    .join(', ');
}

function escapeCsvCell(value: string | number | undefined | null): string {
  if (value === undefined || value === null) return '';
  let str = String(value).replace(/\r\n|\r|\n/g, ' ');
  // Guard against spreadsheet formula injection on leading =, +, @, or tab
  if (/^[=+@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes('"') || str.includes(',') || str.includes("'")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, rows: (string | number | undefined)[][]): void {
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getTodayDhakaSlug(): string {
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

export function exportCourierCsv(orders: OrderRecord[], provider: CourierProvider): void {
  if (orders.length === 0) return;
  const dateSlug = getTodayDhakaSlug();

  if (provider === 'steadfast') {
    const header = ['Invoice', 'Name', 'Address', 'Phone', 'Amount', 'Note'];
    const rows = orders.map((order) => [
      `#${order.orderNumber}`,
      order.customerName,
      `${order.address}, ${order.city}`,
      formatBdPhone11(order.phone),
      Math.round(order.total),
      summarizeOrderItems(order),
    ]);
    triggerCsvDownload(`khushboo-steadfast-${dateSlug}.csv`, [header, ...rows]);
    return;
  }

  // Pathao & RedX bulk parcel format
  const header = [
    'RecipientName',
    'RecipientPhone',
    'RecipientAddress',
    'RecipientCity',
    'AmountToCollect',
    'ItemDescription',
    'MerchantOrderId',
  ];
  const rows = orders.map((order) => [
    order.customerName,
    formatBdPhone11(order.phone),
    `${order.address}, ${order.city}`,
    order.city,
    Math.round(order.total),
    summarizeOrderItems(order),
    `#${order.orderNumber}`,
  ]);
  triggerCsvDownload(`khushboo-${provider}-${dateSlug}.csv`, [header, ...rows]);
}

export function exportSalesReportCsv(orders: OrderRecord[], rangeLabel: string): void {
  const dateSlug = getTodayDhakaSlug();
  const safeRange = rangeLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const header = [
    'Order ID',
    'Date',
    'Customer',
    'Phone',
    'City',
    'Items & Sizes',
    'Subtotal (BDT)',
    'Product Savings (BDT)',
    'Promo Code',
    'Coupon Discount (BDT)',
    'Delivery Charge (BDT)',
    'Grand Total (BDT)',
    'Payment Method',
    'Status',
  ];

  const rows = orders.map((order) => {
    const dhakaDate = new Date(
      new Date(order.createdAt).getTime() + 6 * 3600 * 1000
    )
      .toISOString()
      .slice(0, 10);
    return [
      `#${order.orderNumber}`,
      dhakaDate,
      order.customerName,
      formatBdPhone11(order.phone),
      order.city,
      summarizeOrderItems(order),
      Math.round(order.subtotal),
      Math.round(order.discountTotal ?? 0),
      order.couponCode || '',
      Math.round(order.couponDiscount ?? 0),
      Math.round(order.deliveryFee),
      Math.round(order.total),
      order.paymentMethod.toUpperCase(),
      order.status,
    ];
  });

  triggerCsvDownload(
    `khushboo-sales-report-${safeRange || 'export'}-${dateSlug}.csv`,
    [header, ...rows]
  );
}
