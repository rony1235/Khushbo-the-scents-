import type { CartItem, OrderRecord, Product } from '../types/khushboo.ts';
import { getVariantPricing } from './pricing.ts';

type FbqFn = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: (...args: unknown[]) => void;
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
  }
}

const initializedPixels = new Set<string>();

function isValidPixelId(pixelId?: string): pixelId is string {
  return typeof pixelId === 'string' && /^\d{5,25}$/.test(pixelId.trim());
}

export function initMetaPixel(pixelId?: string): boolean {
  if (typeof window === 'undefined' || !isValidPixelId(pixelId)) return false;
  const cleanId = pixelId.trim();

  if (!window.fbq) {
    const n: FbqFn = function (...args: unknown[]) {
      if (n.callMethod) {
        n.callMethod(...args);
      } else {
        n.queue = n.queue || [];
        n.queue.push(args);
      }
    };
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
    window.fbq = n;

    if (!document.getElementById('khushboo-meta-pixel-script')) {
      const script = document.createElement('script');
      script.id = 'khushboo-meta-pixel-script';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
  }

  if (!initializedPixels.has(cleanId)) {
    window.fbq('init', cleanId);
    initializedPixels.add(cleanId);
  }
  return true;
}

export function trackMetaPageView(pixelId?: string): void {
  if (!initMetaPixel(pixelId) || !window.fbq) return;
  window.fbq('track', 'PageView');
}

export function trackMetaViewContent(product: Product, pixelId?: string): void {
  if (!initMetaPixel(pixelId) || !window.fbq) return;
  const defaultSize = product.sizes[product.defaultSizeIndex] || product.sizes[0];
  const value = defaultSize ? getVariantPricing(product, defaultSize).finalPrice : 0;
  window.fbq('track', 'ViewContent', {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value,
    currency: 'BDT',
  });
}

export function trackMetaAddToCart(
  product: Product,
  sizeLabel: string,
  value: number,
  pixelId?: string
): void {
  if (!initMetaPixel(pixelId) || !window.fbq) return;
  window.fbq('track', 'AddToCart', {
    content_ids: [product.id],
    content_name: `${product.name} (${sizeLabel})`,
    content_type: 'product',
    value,
    currency: 'BDT',
  });
}

export function trackMetaInitiateCheckout(
  items: CartItem[],
  value: number,
  pixelId?: string
): void {
  if (!initMetaPixel(pixelId) || !window.fbq) return;
  const numItems = items.reduce((sum, item) => sum + item.quantity, 0);
  window.fbq('track', 'InitiateCheckout', {
    content_ids: items.map((item) => item.productId),
    content_type: 'product',
    num_items: numItems,
    value,
    currency: 'BDT',
  });
}

export function trackMetaPurchase(order: OrderRecord, pixelId?: string): void {
  if (!initMetaPixel(pixelId) || !window.fbq) return;
  const numItems = order.items.reduce((sum, item) => sum + item.quantity, 0);
  window.fbq(
    'track',
    'Purchase',
    {
      value: order.total,
      currency: 'BDT',
      content_ids: order.items.map((item) => item.productId),
      content_type: 'product',
      num_items: numItems,
      order_id: order.orderNumber,
    },
    { eventID: `purchase_${order.orderNumber}` }
  );
}
