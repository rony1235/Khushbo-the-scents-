import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type {
  CategoryCard,
  DiscountType,
  Product,
  ProductCategory,
  ProductSizeOption,
  ScentFamily,
  ScentFamilyItem,
} from '../../types/khushboo.ts';
import { DEFAULT_CATEGORIES, DEFAULT_SCENT_FAMILIES } from '../../data/catalog.ts';
import { AdminMultiImageField } from './AdminMultiImageField.tsx';
import { getVariantPricing } from '../../utils/pricing.ts';
import { createVariantFromLabel, PRESET_BOTTLE_SIZES } from '../../utils/variants.ts';

interface AdminProductEditorModalProps {
  product: Product | null;
  isNew: boolean;
  categories?: CategoryCard[];
  scentFamilies?: ScentFamilyItem[];
  adminToken: string;
  onClose: () => void;
  onSaved: () => void;
}

const EMPTY_SIZE: ProductSizeOption = {
  label: '6ml',
  labelBn: '৬মিলি',
  price: 890,
  bottleScale: 1,
  vesselSubtitle: '6ml Royal Flacon',
  vesselSubtitleBn: '৬মিলি রয়্যাল বোতল',
  stock: 20,
  sold: 0,
};

function createBlankProduct(): Product {
  return {
    id: '',
    slug: '',
    name: '',
    nameBn: '',
    inspiredBy: '',
    inspiredByBn: '',
    category: 'attar',
    scentFamily: 'woody-oud',
    notes: '',
    notesBn: '',
    description: '',
    descriptionBn: '',
    topNotes: ['Bergamot'],
    heartNotes: ['Amberwood'],
    baseNotes: ['Oud', 'Musk'],
    longevity: '18+ Hours',
    longevityBn: '১৮+ ঘণ্টা',
    projection: 'Royal Trail',
    projectionBn: 'রয়্যাল প্রজেকশন',
    image: '/images/ar-rizq.jpg',
    images: ['/images/ar-rizq.jpg'],
    discountType: 'none',
    discountValue: 0,
    isFreeDelivery: false,
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    isNewArrival: true,
    isBestseller: false,
    isFeatured: false,
    defaultSizeIndex: 1,
    sizes: [
      {
        label: '3ml',
        labelBn: '৩মিলি',
        price: 490,
        bottleScale: 0.9,
        vesselSubtitle: '3ml Crystal Vial',
        vesselSubtitleBn: '৩মিলি ক্রিস্টাল ভায়াল',
        stock: 25,
        sold: 0,
      },
      {
        label: '6ml',
        labelBn: '৬মিলি',
        price: 890,
        bottleScale: 1,
        vesselSubtitle: '6ml Royal Flacon',
        vesselSubtitleBn: '৬মিলি রয়্যাল বোতল',
        stock: 25,
        sold: 0,
      },
      {
        label: '12ml',
        labelBn: '১২মিলি',
        price: 1590,
        bottleScale: 1.08,
        vesselSubtitle: '12ml Grand Decanter',
        vesselSubtitleBn: '১২মিলি গ্র্যান্ড ডিক্যান্টার',
        stock: 15,
        sold: 0,
      },
    ],
  };
}

const LEGACY_SCENT_MAP: Record<string, string> = {
  'oud-woody': 'woody-oud',
  'floral-fresh': 'fresh-aquatic',
  'amber-spice': 'spicy-oriental',
};

export const AdminProductEditorModal: React.FC<AdminProductEditorModalProps> = ({
  product,
  isNew,
  categories = DEFAULT_CATEGORIES,
  scentFamilies: initScentFamilies = DEFAULT_SCENT_FAMILIES,
  adminToken,
  onClose,
  onSaved,
}) => {
  const [scentFamilies, setScentFamilies] = useState<ScentFamilyItem[]>(initScentFamilies);
  const [form, setForm] = useState<Product>(() => {
    if (!product) {
      const blank = createBlankProduct();
      if (initScentFamilies.length > 0 && !initScentFamilies.some((sf) => sf.id === blank.scentFamily)) {
        blank.scentFamily = initScentFamilies[0].id;
      }
      return blank;
    }
    const cloned = JSON.parse(JSON.stringify(product)) as Product;
    if (!Array.isArray(cloned.images) || cloned.images.length === 0) {
      cloned.images = cloned.image ? [cloned.image] : [];
    }
    cloned.sizes = (cloned.sizes || []).map((sz) => ({
      ...sz,
      images:
        Array.isArray(sz.images) && sz.images.length > 0
          ? sz.images
          : sz.image
          ? [sz.image]
          : undefined,
    }));
    if (
      LEGACY_SCENT_MAP[cloned.scentFamily] &&
      !initScentFamilies.some((sf) => sf.id === cloned.scentFamily) &&
      initScentFamilies.some((sf) => sf.id === LEGACY_SCENT_MAP[cloned.scentFamily])
    ) {
      cloned.scentFamily = LEGACY_SCENT_MAP[cloned.scentFamily];
    }
    return cloned;
  });
  const [topNotesStr, setTopNotesStr] = useState((form.topNotes || []).join(', '));
  const [heartNotesStr, setHeartNotesStr] = useState((form.heartNotes || []).join(', '));
  const [baseNotesStr, setBaseNotesStr] = useState((form.baseNotes || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [customSizeLabel, setCustomSizeLabel] = useState('');

  useEffect(() => {
    fetch('/api/scent-families')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.scentFamilies) && data.scentFamilies.length > 0) {
          setScentFamilies(data.scentFamilies);
        }
      })
      .catch(() => {});
  }, []);

  const updateSize = (idx: number, patch: Partial<ProductSizeOption>) => {
    setForm((prev) => {
      const nextSizes = [...prev.sizes];
      nextSizes[idx] = { ...nextSizes[idx], ...patch };
      return { ...prev, sizes: nextSizes };
    });
  };

  const togglePresetSize = (label: string) => {
    setError('');
    setForm((prev) => {
      const existsIdx = prev.sizes.findIndex(
        (s) => s.label.toLowerCase() === label.toLowerCase()
      );
      if (existsIdx >= 0) {
        if (prev.sizes.length <= 1) {
          setError('At least one bottle size variant must remain enabled.');
          return prev;
        }
        const next = prev.sizes.filter((_, i) => i !== existsIdx);
        return {
          ...prev,
          sizes: next,
          defaultSizeIndex: Math.min(prev.defaultSizeIndex, next.length - 1),
        };
      }
      const next = [...prev.sizes, createVariantFromLabel(label)];
      // Sort preset ml sizes naturally when adding
      const orderMap = new Map(
        PRESET_BOTTLE_SIZES.map((p, index) => [p.label.toLowerCase(), index])
      );
      next.sort((a, b) => {
        const ia = orderMap.get(a.label.toLowerCase()) ?? 999;
        const ib = orderMap.get(b.label.toLowerCase()) ?? 999;
        return ia - ib;
      });
      return {
        ...prev,
        sizes: next,
        defaultSizeIndex: Math.min(prev.defaultSizeIndex, next.length - 1),
      };
    });
  };

  const addCustomComboSize = () => {
    const clean = customSizeLabel.trim();
    if (!clean) return;
    if (form.sizes.some((s) => s.label.toLowerCase() === clean.toLowerCase())) {
      setError(`Variant "${clean}" is already enabled.`);
      return;
    }
    setError('');
    setForm((prev) => ({
      ...prev,
      sizes: [...prev.sizes, createVariantFromLabel(clean)],
    }));
    setCustomSizeLabel('');
  };

  const removeSize = (idx: number) => {
    if (form.sizes.length <= 1) {
      setError('At least one bottle size variant must remain enabled.');
      return;
    }
    setForm((prev) => {
      const next = prev.sizes.filter((_, i) => i !== idx);
      return {
        ...prev,
        sizes: next,
        defaultSizeIndex: Math.min(prev.defaultSizeIndex, next.length - 1),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const effectiveDiscountType: DiscountType =
      form.discountType === 'percent' || form.discountType === 'flat'
        ? form.discountType
        : 'none';
    const effectiveDiscountValue =
      effectiveDiscountType === 'none' ? 0 : Math.max(0, Number(form.discountValue) || 0);
    const isDiscountActive = effectiveDiscountType !== 'none' && effectiveDiscountValue > 0;

    const baseGallery = (form.images && form.images.length > 0
      ? form.images
      : form.image
      ? [form.image]
      : []
    )
      .map((u) => u.trim())
      .filter(Boolean);

    const payload: Product = {
      ...form,
      image: baseGallery[0] || form.image || '/images/ar-rizq.jpg',
      images: baseGallery,
      discountType: isDiscountActive ? effectiveDiscountType : 'none',
      discountValue: isDiscountActive ? effectiveDiscountValue : 0,
      discountPercent:
        isDiscountActive && effectiveDiscountType === 'percent'
          ? effectiveDiscountValue
          : undefined,
      sizes: form.sizes.map((s) => {
        const sizeGallery = (s.images && s.images.length > 0 ? s.images : s.image ? [s.image] : [])
          .map((u) => u.trim())
          .filter(Boolean);
        return {
          ...s,
          image: sizeGallery[0] || undefined,
          images: sizeGallery.length > 0 ? sizeGallery : undefined,
          originalPrice: isDiscountActive ? s.originalPrice : undefined,
        };
      }),
      topNotes: topNotesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      heartNotes: heartNotesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      baseNotes: baseNotesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const url = isNew ? '/api/admin/products' : `/api/admin/products/${encodeURIComponent(form.id)}`;
      const method = isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save product.');
        setSaving(false);
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError('Network error while saving product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#13171D] border border-white/10 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 px-5 sm:px-6 py-4 bg-[#13171D]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {isNew ? 'Add New Fragrance' : `Edit ${form.name}`}
            </h2>
            <p className="text-xs text-slate-400">
              Manage bilingual catalog copy, discount, free delivery, and per-size variant stock.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          {/* Basic & Bilingual Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Product Name (English) *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Product Name (Bangla)
              </label>
              <input
                type="text"
                value={form.nameBn}
                onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Inspired By / Subtitle (English)
              </label>
              <input
                type="text"
                value={form.inspiredBy}
                onChange={(e) => setForm({ ...form, inspiredBy: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Inspired By / Subtitle (Bangla)
              </label>
              <input
                type="text"
                value={form.inspiredByBn}
                onChange={(e) => setForm({ ...form, inspiredByBn: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
                {!categories.some((c) => c.id === 'upcoming') && (
                  <option value="upcoming">Upcoming</option>
                )}
                {form.category &&
                  form.category !== 'upcoming' &&
                  !categories.some((c) => c.id === form.category) && (
                    <option value={form.category}>{form.category}</option>
                  )}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">Scent Family</label>
              <select
                value={form.scentFamily}
                onChange={(e) => setForm({ ...form, scentFamily: e.target.value as ScentFamily })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              >
                {scentFamilies.map((sf) => (
                  <option key={sf.id} value={sf.id}>
                    {sf.name}
                  </option>
                ))}
                {form.scentFamily &&
                  !scentFamilies.some((sf) => sf.id === form.scentFamily) && (
                    <option value={form.scentFamily}>{form.scentFamily}</option>
                  )}
              </select>
            </div>
          </div>

          {/* Notes & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Scent Notes Line (English)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Saffron · Tonka Bean · Amber"
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Scent Notes Line (Bangla)
              </label>
              <input
                type="text"
                value={form.notesBn}
                onChange={(e) => setForm({ ...form, notesBn: e.target.value })}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Description (English)
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Description (Bangla)
              </label>
              <textarea
                rows={2}
                value={form.descriptionBn}
                onChange={(e) => setForm({ ...form, descriptionBn: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
              />
            </div>
          </div>

          {/* Fragrance Pyramid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Top Notes (comma-separated)
              </label>
              <input
                type="text"
                value={topNotesStr}
                onChange={(e) => setTopNotesStr(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Heart Notes (comma-separated)
              </label>
              <input
                type="text"
                value={heartNotesStr}
                onChange={(e) => setHeartNotesStr(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Base Notes (comma-separated)
              </label>
              <input
                type="text"
                value={baseNotesStr}
                onChange={(e) => setBaseNotesStr(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          {/* Base Product Gallery Images & Flags + Discount + Free Delivery */}
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-4">
            <AdminMultiImageField
              label="Base Product Gallery Images"
              helperText="Upload multiple product angles, box + bottle, or scent visual photos. The 1st image is the primary storefront thumbnail."
              images={
                form.images && form.images.length > 0
                  ? form.images
                  : form.image
                  ? [form.image]
                  : []
              }
              onChange={(nextImages) =>
                setForm((prev) => ({
                  ...prev,
                  images: nextImages,
                  image: nextImages[0] || '',
                  customArt: nextImages.length > 0 ? undefined : prev.customArt,
                }))
              }
              adminToken={adminToken}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
                  Discount Mode
                </label>
                <div className="flex gap-2">
                  <select
                    value={form.discountType || 'none'}
                    onChange={(e) => {
                      const nextType = e.target.value as DiscountType;
                      setForm((prev) => ({
                        ...prev,
                        discountType: nextType,
                        discountValue: nextType === 'none' ? 0 : prev.discountValue || 10,
                        discountPercent: undefined,
                        sizes:
                          nextType === 'none'
                            ? prev.sizes.map((sz) => ({ ...sz, originalPrice: undefined }))
                            : prev.sizes,
                      }));
                    }}
                    className="h-9 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                  >
                    <option value="none">No Discount</option>
                    <option value="percent">Percent (% OFF)</option>
                    <option value="flat">Flat (৳ OFF)</option>
                  </select>
                  {form.discountType && form.discountType !== 'none' && (
                    <input
                      type="number"
                      min={0}
                      max={form.discountType === 'percent' ? 95 : 100000}
                      value={form.discountValue ?? 0}
                      onChange={(e) =>
                        setForm({ ...form, discountValue: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-24 h-9 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white tabular-nums"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
                  Delivery Privilege
                </label>
                <label className="inline-flex items-center gap-2.5 px-3 h-9 rounded-lg bg-[#13171D] border border-white/10 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(form.isFreeDelivery)}
                    onChange={(e) => setForm({ ...form, isFreeDelivery: e.target.checked })}
                    className="accent-[#C8A464]"
                  />
                  <span>Enable Free Delivery Badge & Waiver</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1.5">
                  Homepage Section Flags
                </label>
                <div className="flex flex-wrap gap-3 pt-1 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isNewArrival)}
                      onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                      className="accent-[#C8A464]"
                    />
                    <span>New Arrival</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isBestseller)}
                      onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                      className="accent-[#C8A464]"
                    />
                    <span>Bestseller</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.isFeatured)}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="accent-[#C8A464]"
                    />
                    <span>Featured</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Preset Variant Builder (3ml to 100ml + Custom Combo Packs) */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Dynamic Bottle Variant Builder ({form.sizes.length} enabled)
              </h3>
              <p className="text-[11px] text-slate-400">
                Toggle ONLY the bottle sizes available for this fragrance. Only checked variants appear on the storefront.
              </p>
            </div>

            {/* Preset Sizes Toggle Grid + Custom Pack Input */}
            <div className="p-3.5 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
              <div className="flex flex-wrap gap-2">
                {PRESET_BOTTLE_SIZES.map((preset) => {
                  const enabled = form.sizes.some(
                    (s) => s.label.toLowerCase() === preset.label.toLowerCase()
                  );
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => togglePresetSize(preset.label)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        enabled
                          ? 'bg-[#C8A464] text-[#121212] border-[#C8A464]'
                          : 'bg-[#13171D] text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                          enabled
                            ? 'bg-[#121212] text-[#C8A464] border-[#121212]'
                            : 'border-white/25'
                        }`}
                      >
                        {enabled && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={customSizeLabel}
                  onChange={(e) => setCustomSizeLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomComboSize();
                    }
                  }}
                  placeholder="Custom Combo / Box label (e.g. Full Box, 6 x 6ml Box)"
                  className="flex-1 min-w-[210px] h-8 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={addCustomComboSize}
                  className="h-8 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Size</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {form.sizes.map((size, idx) => {
                const previewPricing = getVariantPricing(form, size);
                return (
                  <div
                    key={`${idx}-${size.label}`}
                    className="p-3.5 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Size Label *</label>
                        <input
                          type="text"
                          required
                          value={size.label}
                          onChange={(e) => updateSize(idx, { label: e.target.value })}
                          className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Label (Bangla)</label>
                        <input
                          type="text"
                          value={size.labelBn}
                          onChange={(e) => updateSize(idx, { labelBn: e.target.value })}
                          className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Base Price (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={size.price}
                          onChange={(e) => updateSize(idx, { price: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Current Stock
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={size.stock ?? 0}
                          onChange={(e) =>
                            updateSize(idx, { stock: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                          }
                          className={`w-full h-8 px-2.5 rounded-lg bg-[#13171D] border text-xs tabular-nums ${
                            (size.stock ?? 0) < 5
                              ? 'border-amber-500/60 text-amber-300'
                              : 'border-white/10 text-emerald-300'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">Total Sold</label>
                        <input
                          type="number"
                          min={0}
                          value={size.sold ?? 0}
                          onChange={(e) =>
                            updateSize(idx, { sold: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                          }
                          className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-slate-300 tabular-nums"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="radio"
                            name="defaultSizeIndex"
                            checked={form.defaultSizeIndex === idx}
                            onChange={() => setForm({ ...form, defaultSizeIndex: idx })}
                            className="accent-[#C8A464]"
                          />
                          <span>Default</span>
                        </label>
                        {form.sizes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSize(idx)}
                            aria-label="Remove size"
                            className="w-8 h-8 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <AdminMultiImageField
                        label="Optional Variant-Specific Bottle Gallery"
                        helperText="Shown when customer selects this bottle size (optional; falls back to base product gallery)."
                        images={
                          size.images && size.images.length > 0
                            ? size.images
                            : size.image
                            ? [size.image]
                            : []
                        }
                        onChange={(nextImages) =>
                          updateSize(idx, {
                            images: nextImages.length > 0 ? nextImages : undefined,
                            image: nextImages[0] || undefined,
                          })
                        }
                        adminToken={adminToken}
                        compact
                      />
                      <div className="text-right text-[11px] text-slate-400 tabular-nums">
                        Storefront price:{' '}
                        <strong className="text-[#C8A464]">৳{previewPricing.finalPrice}</strong>
                        {previewPricing.compareAtPrice && (
                          <span className="line-through ml-1.5 opacity-60">
                            ৳{previewPricing.compareAtPrice}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs text-red-400 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-6 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving Product...' : isNew ? 'Create Product' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
