import type { ProductSizeOption } from '../types/khushboo.ts';

export interface PresetBottleSizeSpec {
  label: string;
  labelBn: string;
  defaultPrice: number;
  bottleScale: number;
  vesselSubtitle: string;
  vesselSubtitleBn: string;
}

export const PRESET_BOTTLE_SIZES: PresetBottleSizeSpec[] = [
  {
    label: '3ml',
    labelBn: '৩মিলি',
    defaultPrice: 490,
    bottleScale: 0.88,
    vesselSubtitle: '3ml Crystal Vial',
    vesselSubtitleBn: '৩মিলি ক্রিস্টাল ভায়াল',
  },
  {
    label: '3.5ml',
    labelBn: '৩.৫মিলি',
    defaultPrice: 540,
    bottleScale: 0.9,
    vesselSubtitle: '3.5ml Crystal Vial',
    vesselSubtitleBn: '৩.৫মিলি ক্রিস্টাল ভায়াল',
  },
  {
    label: '4ml',
    labelBn: '৪মিলি',
    defaultPrice: 590,
    bottleScale: 0.91,
    vesselSubtitle: '4ml Essence Vial',
    vesselSubtitleBn: '৪মিলি এসেন্স ভায়াল',
  },
  {
    label: '5ml',
    labelBn: '৫মিলি',
    defaultPrice: 740,
    bottleScale: 0.94,
    vesselSubtitle: '5ml Pocket Flacon',
    vesselSubtitleBn: '৫মিলি পকেট বোতল',
  },
  {
    label: '6ml',
    labelBn: '৬মিলি',
    defaultPrice: 890,
    bottleScale: 0.98,
    vesselSubtitle: '6ml Royal Flacon',
    vesselSubtitleBn: '৬মিলি রয়্যাল বোতল',
  },
  {
    label: '10ml',
    labelBn: '১০মিলি',
    defaultPrice: 1290,
    bottleScale: 1.0,
    vesselSubtitle: '10ml Signature Roll-On',
    vesselSubtitleBn: '১০মিলি সিগনেচার রোল-অন',
  },
  {
    label: '12ml',
    labelBn: '১২মিলি',
    defaultPrice: 1590,
    bottleScale: 1.04,
    vesselSubtitle: '12ml Grand Decanter',
    vesselSubtitleBn: '১২মিলি গ্র্যান্ড ডিক্যান্টার',
  },
  {
    label: '15ml',
    labelBn: '১৫মিলি',
    defaultPrice: 1190,
    bottleScale: 0.96,
    vesselSubtitle: '15ml Travel Atomizer',
    vesselSubtitleBn: '১৫মিলি ট্রাভেল অ্যাটোমাইজার',
  },
  {
    label: '30ml',
    labelBn: '৩০মিলি',
    defaultPrice: 1990,
    bottleScale: 1.0,
    vesselSubtitle: '30ml Signature Spray',
    vesselSubtitleBn: '৩০মিলি সিগনেচার স্প্রে',
  },
  {
    label: '50ml',
    labelBn: '৫০মিলি',
    defaultPrice: 2890,
    bottleScale: 1.05,
    vesselSubtitle: '50ml Atelier EDP',
    vesselSubtitleBn: '৫০মিলি আতেলিয়ার স্প্রে',
  },
  {
    label: '100ml',
    labelBn: '১০০মিলি',
    defaultPrice: 4490,
    bottleScale: 1.1,
    vesselSubtitle: '100ml Reserve Decanter',
    vesselSubtitleBn: '১০০মিলি রিজার্ভ বোতল',
  },
];

export function createVariantFromLabel(rawLabel: string): ProductSizeOption {
  const clean = rawLabel.trim();
  const preset = PRESET_BOTTLE_SIZES.find(
    (p) => p.label.toLowerCase() === clean.toLowerCase()
  );
  if (preset) {
    return {
      label: preset.label,
      labelBn: preset.labelBn,
      price: preset.defaultPrice,
      bottleScale: preset.bottleScale,
      vesselSubtitle: preset.vesselSubtitle,
      vesselSubtitleBn: preset.vesselSubtitleBn,
      stock: 20,
      sold: 0,
    };
  }
  return {
    label: clean,
    labelBn: clean,
    price: 2990,
    bottleScale: 1.0,
    vesselSubtitle: `${clean} Pack`,
    vesselSubtitleBn: `${clean} প্যাক`,
    stock: 15,
    sold: 0,
  };
}
