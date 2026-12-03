import type { Product, ProductSizeOption } from '../types/khushboo.ts';

export interface VariantPricing {
  basePrice: number;
  finalPrice: number;
  compareAtPrice?: number;
  discountBadgeEn?: string;
  discountBadgeBn?: string;
  discountPercentEffective?: number;
  hasDiscount: boolean;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBnDigits(input: string): string {
  return input.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function getVariantPricing(
  product: Pick<Product, 'discountType' | 'discountValue' | 'discountPercent'>,
  size: Pick<ProductSizeOption, 'price' | 'originalPrice'>
): VariantPricing {
  const basePrice = Math.max(0, Math.round(size.price));
  const dType = product.discountType ?? (product.discountPercent ? 'percent' : 'none');
  const dVal = Number(product.discountValue ?? product.discountPercent ?? 0);

  if (dType === 'percent' && dVal > 0) {
    const pct = Math.min(95, Math.max(1, Math.round(dVal)));
    const finalPrice = Math.max(0, Math.round(basePrice * (1 - pct / 100)));
    return {
      basePrice,
      finalPrice,
      compareAtPrice: basePrice > finalPrice ? basePrice : undefined,
      discountBadgeEn: `-${pct}% OFF`,
      discountBadgeBn: `-${toBnDigits(String(pct))}% ছাড়`,
      discountPercentEffective: pct,
      hasDiscount: finalPrice < basePrice,
    };
  }

  if (dType === 'flat' && dVal > 0) {
    const flat = Math.max(1, Math.round(dVal));
    const finalPrice = Math.max(0, basePrice - flat);
    const pct = basePrice > 0 ? Math.round(((basePrice - finalPrice) / basePrice) * 100) : 0;
    return {
      basePrice,
      finalPrice,
      compareAtPrice: basePrice > finalPrice ? basePrice : undefined,
      discountBadgeEn: `-৳${flat} OFF`,
      discountBadgeBn: `-৳${toBnDigits(String(flat))} ছাড়`,
      discountPercentEffective: pct > 0 ? pct : undefined,
      hasDiscount: finalPrice < basePrice,
    };
  }

  if (size.originalPrice && size.originalPrice > basePrice) {
    const compare = Math.round(size.originalPrice);
    const pct = Math.round(((compare - basePrice) / compare) * 100);
    return {
      basePrice: compare,
      finalPrice: basePrice,
      compareAtPrice: compare,
      discountBadgeEn: pct > 0 ? `-${pct}% OFF` : undefined,
      discountBadgeBn: pct > 0 ? `-${toBnDigits(String(pct))}% ছাড়` : undefined,
      discountPercentEffective: pct > 0 ? pct : undefined,
      hasDiscount: true,
    };
  }

  return {
    basePrice,
    finalPrice: basePrice,
    hasDiscount: false,
  };
}
