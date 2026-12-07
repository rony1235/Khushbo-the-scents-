import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Megaphone,
  Plus,
  Save,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CampaignConfig,
  CategoryCard,
  HeroSlide,
  Product,
  ScentFamilyItem,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
  UpcomingRelease,
} from '../../types/khushboo.ts';
import { DEFAULT_SCENT_FAMILIES } from '../../data/catalog.ts';
import { AdminImageField } from './AdminImageField.tsx';
import { AdminPolicyPagesEditor } from './AdminPolicyPagesEditor.tsx';

const SLIDE_BG_PRESETS = [
  {
    label: 'Khushboo Emerald',
    value: 'linear-gradient(90deg, #242C24 0%, #1B2A23 55%, #121C18 100%)',
  },
  {
    label: 'Midnight Slate',
    value: 'linear-gradient(90deg, #181E24 0%, #121C22 55%, #0D1216 100%)',
  },
  {
    label: 'Warm Oud Amber',
    value: 'linear-gradient(90deg, #2A2018 0%, #1E1915 55%, #14110E 100%)',
  },
  {
    label: 'Deep Forest Gold',
    value: 'linear-gradient(90deg, #0D2B22 0%, #15392D 55%, #0A1D17 100%)',
  },
];

interface SlideListEditorProps {
  slides: HeroSlide[];
  products: Product[];
  adminToken: string;
  onChange: (slides: HeroSlide[]) => void;
}

const SlideListEditor: React.FC<SlideListEditorProps> = ({
  slides,
  products,
  adminToken,
  onChange,
}) => {
  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    const next = [...slides];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    onChange(next);
  };

  const addSlide = () => {
    onChange([
      ...slides,
      {
        id: `slide-${Date.now()}`,
        kicker: 'NEW COLLECTION',
        kickerBn: 'নতুন কালেকশন',
        title: 'Signature Essence',
        titleBn: 'সিগনেচার এসেন্স',
        subtitle: 'Alcohol-free artisanal extracts crafted for enduring presence.',
        subtitleBn: 'দীর্ঘস্থায়ী উপস্থিতির জন্য বিশুদ্ধ সুবাস।',
        ctaLabel: 'Shop Now',
        ctaLabelBn: 'এখনই কিনুন',
        targetProductId: products[0]?.id || 'the-creation',
        image: '/images/hero-creation.jpg',
        bgColor: SLIDE_BG_PRESETS[0].value,
      },
    ]);
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    onChange(slides.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          All slides render in the fixed landscape banner frame ({slides.length} active).
        </p>
        <button
          type="button"
          onClick={addSlide}
          className="h-8 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Slide</span>
        </button>
      </div>

      {slides.map((slide, idx) => (
        <div
          key={slide.id}
          className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <span className="text-xs font-semibold text-[#C8A464] tabular-nums">
              Slide #{idx + 1} · {slide.title}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveSlide(idx, -1)}
                aria-label="Move up"
                className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === slides.length - 1}
                onClick={() => moveSlide(idx, 1)}
                aria-label="Move down"
                className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSlide(idx)}
                  aria-label="Delete slide"
                  className="w-7 h-7 rounded hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Title (EN)</label>
              <input
                type="text"
                value={slide.title}
                onChange={(e) => updateSlide(idx, { title: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Title (BN)</label>
              <input
                type="text"
                value={slide.titleBn}
                onChange={(e) => updateSlide(idx, { titleBn: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Kicker (EN)</label>
              <input
                type="text"
                value={slide.kicker}
                onChange={(e) => updateSlide(idx, { kicker: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">CTA Text (EN)</label>
              <input
                type="text"
                value={slide.ctaLabel}
                onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Subtitle (EN)</label>
              <input
                type="text"
                value={slide.subtitle}
                onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Subtitle (BN)</label>
              <input
                type="text"
                value={slide.subtitleBn}
                onChange={(e) => updateSlide(idx, { subtitleBn: e.target.value })}
                className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Target Product Link</label>
              <select
                value={slide.targetProductId}
                onChange={(e) => updateSlide(idx, { targetProductId: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Background Tone</label>
              <select
                value={slide.bgColor || SLIDE_BG_PRESETS[0].value}
                onChange={(e) => updateSlide(idx, { bgColor: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              >
                {SLIDE_BG_PRESETS.map((preset) => (
                  <option key={preset.label} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
            <AdminImageField
              label="Slide Banner Image (Full-Width Landscape)"
              value={slide.image}
              onChange={(url) => updateSlide(idx, { image: url })}
              adminToken={adminToken}
              compact
            />
          </div>

          <label className="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={Boolean(slide.hideTextOverlay)}
              onChange={(e) => updateSlide(idx, { hideTextOverlay: e.target.checked })}
              className="accent-[#C8A464]"
            />
            <span>Hide text overlay (show uploaded banner image cleanly across the full card)</span>
          </label>
        </div>
      ))}
    </div>
  );
};

/* ========================================================================= */
/* 1. MULTI-CAMPAIGN SALE BUILDER                                            */
/* ========================================================================= */

function toCampaignSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'campaign'
  );
}

function makeUniqueSlug(base: string, existing: CampaignConfig[], excludeId?: string): string {
  const cleanBase = toCampaignSlug(base);
  const used = new Set(existing.filter((c) => c.id !== excludeId).map((c) => c.slug));
  if (!used.has(cleanBase)) return cleanBase;
  let counter = 2;
  while (used.has(`${cleanBase}-${counter}`)) {
    counter += 1;
  }
  return `${cleanBase}-${counter}`;
}

export const AdminCampaignEditor: React.FC<{
  campaigns: CampaignConfig[];
  products: Product[];
  adminToken: string;
  onSaved: () => void;
  onNavigateCampaign: (slug: string) => void;
}> = ({ campaigns: initialCampaigns, products, adminToken, onSaved, onNavigateCampaign }) => {
  const [campaignsList, setCampaignsList] = useState<CampaignConfig[]>(() =>
    JSON.parse(JSON.stringify(initialCampaigns))
  );
  const [selectedId, setSelectedId] = useState<string>(
    () => initialCampaigns[0]?.id || ''
  );
  const [slugLockedIds, setSlugLockedIds] = useState<Record<string, boolean>>({});
  const [filterText, setFilterText] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');

  const selected =
    campaignsList.find((c) => c.id === selectedId) || campaignsList[0] || null;

  const updateSelected = (patch: Partial<CampaignConfig>) => {
    if (!selected) return;
    setCampaignsList((prev) =>
      prev.map((c) => (c.id === selected.id ? { ...c, ...patch } : c))
    );
  };

  const handleToggleHeader = (id: string) => {
    setCampaignsList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
    );
  };

  const handleCreateCampaign = () => {
    const newId = `camp-${Date.now()}`;
    const slug = makeUniqueSlug('new-campaign', campaignsList);
    const created: CampaignConfig = {
      id: newId,
      slug,
      enabled: true,
      navLabel: 'Flash Sale',
      navLabelBn: 'ফ্ল্যাশ সেল',
      title: 'Signature Flash Sale',
      titleBn: 'সিগনেচার ফ্ল্যাশ সেল',
      subtitle: 'Handpicked fragrances & gift sets with limited-time seasonal savings.',
      subtitleBn: 'সীমিত সময়ের বিশেষ অফারে বাছাইকৃত সুবাস ও গিফট সেট।',
      slides: [
        {
          id: `camp-slide-${Date.now()}`,
          kicker: 'LIMITED OFFER',
          kickerBn: 'সীমিত সময়ের অফার',
          title: 'Signature Flash Sale',
          titleBn: 'সিগনেচার ফ্ল্যাশ সেল',
          subtitle: 'Handpicked attars and perfumes crafted for unforgettable presence.',
          subtitleBn: 'দীর্ঘস্থায়ী সুবাসে সজ্জিত বিশেষ কালেকশন।',
          ctaLabel: 'Explore Sale',
          ctaLabelBn: 'অফার দেখুন',
          targetProductId: products[0]?.id || 'the-creation',
          image: products[0]?.image || '/images/hero-creation.jpg',
          bgColor: SLIDE_BG_PRESETS[3].value,
        },
      ],
      productIds: products.slice(0, 4).map((p) => p.id),
    };
    setCampaignsList((prev) => [...prev, created]);
    setSelectedId(newId);
    setSavedNotice('');
    setErrorNotice('');
  };

  const handleDuplicateCampaign = (source: CampaignConfig) => {
    const copyId = `camp-${Date.now()}`;
    const copySlug = makeUniqueSlug(`${source.slug}-copy`, campaignsList);
    const cloned: CampaignConfig = {
      ...JSON.parse(JSON.stringify(source)),
      id: copyId,
      slug: copySlug,
      enabled: false,
      navLabel: `${source.navLabel} Copy`,
      title: `${source.title} (Copy)`,
    };
    setCampaignsList((prev) => [...prev, cloned]);
    setSelectedId(copyId);
    setSlugLockedIds((prev) => ({ ...prev, [copyId]: true }));
    setSavedNotice('');
  };

  const handleDeleteCampaign = (id: string) => {
    if (campaignsList.length <= 1) return;
    const remaining = campaignsList.filter((c) => c.id !== id);
    setCampaignsList(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id || '');
    }
    setSavedNotice('');
  };

  const toggleProduct = (id: string) => {
    if (!selected) return;
    const exists = selected.productIds.includes(id);
    updateSelected({
      productIds: exists
        ? selected.productIds.filter((x) => x !== id)
        : [...selected.productIds, id],
    });
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setSavedNotice('');
    setErrorNotice('');
    try {
      const normalized = campaignsList.map((c, idx) => ({
        ...c,
        slug: toCampaignSlug(c.slug || c.navLabel || c.title || `campaign-${idx + 1}`),
      }));
      const res = await fetch('/api/admin/campaigns', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ campaigns: normalized }),
      });
      const data = (await res.json()) as { campaigns?: CampaignConfig[]; error?: string };
      if (!res.ok) {
        setErrorNotice(data.error || 'Could not save campaigns.');
        return;
      }
      if (Array.isArray(data.campaigns)) {
        setCampaignsList(data.campaigns);
      }
      setSavedNotice('All campaigns saved and synced to the storefront.');
      onSaved();
    } catch {
      setErrorNotice('Network error while saving campaigns.');
    } finally {
      setSaving(false);
    }
  };

  const visibleProducts = products.filter((p) =>
    `${p.name} ${p.inspiredBy} ${p.category}`.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Multi-Campaign List & Quick Controls */}
      <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#C8A464]" />
              <span>Campaign Manager ({campaignsList.length})</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Create unlimited seasonal campaigns. Any campaign with Show in Header turned ON renders as a dark espresso campaign badge in the storefront navbar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateCampaign}
              className="h-9 px-3.5 rounded-xl bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] border border-[#C8A464]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create New Campaign</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="h-9 px-5 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save All Campaigns'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {campaignsList.map((camp) => {
            const isSelected = selected?.id === camp.id;
            return (
              <div
                key={camp.id}
                onClick={() => setSelectedId(camp.id)}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#0D2B22]/45 border-[#C8A464]'
                    : 'bg-[#0B0E11] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#E6C280] text-[#2A1A10] text-[9.5px] font-bold uppercase tracking-wide">
                        CAMPAIGN
                      </span>
                      <p className="text-xs font-semibold text-white truncate">
                        {camp.navLabel || camp.title}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-1">
                      /campaign/{camp.slug} · {camp.slides.length} slide(s) · {camp.productIds.length} products
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={camp.enabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleHeader(camp.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 cursor-pointer transition-colors ${
                      camp.enabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-slate-800 text-slate-400 border border-white/10'
                    }`}
                  >
                    {camp.enabled ? 'Header: ON' : 'Header: OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigateCampaign(camp.slug);
                    }}
                    className="text-[#C8A464] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Preview</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicateCampaign(camp);
                      }}
                      title="Duplicate campaign"
                      className="px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Duplicate</span>
                    </button>
                    {campaignsList.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCampaign(camp.id);
                        }}
                        title="Delete campaign"
                        className="p-1.5 rounded hover:bg-red-500/15 text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <>
          {/* Selected Campaign Metadata */}
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C8A464]" />
                  <span>Editing: {selected.title || selected.navLabel}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure this campaign&apos;s header badge label, page URL slug, slider banners, and assigned products.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateCampaign(selected.slug)}
                  className="h-9 px-3.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Preview /campaign/{selected.slug}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={selected.enabled}
                  onClick={() => updateSelected({ enabled: !selected.enabled })}
                  className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selected.enabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-slate-800 text-slate-400 border border-white/10'
                  }`}
                >
                  {selected.enabled ? 'Show in Header: ON' : 'Show in Header: OFF'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Header Badge Label (EN)</label>
                <input
                  type="text"
                  value={selected.navLabel}
                  onChange={(e) => {
                    const nextLabel = e.target.value;
                    const patch: Partial<CampaignConfig> = { navLabel: nextLabel };
                    if (!slugLockedIds[selected.id] && selected.id.startsWith('camp-')) {
                      patch.slug = makeUniqueSlug(nextLabel, campaignsList, selected.id);
                    }
                    updateSelected(patch);
                  }}
                  placeholder="Eid Offer / Winter Sale"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Header Badge Label (BN)</label>
                <input
                  type="text"
                  value={selected.navLabelBn}
                  onChange={(e) => updateSelected({ navLabelBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">URL Slug (/campaign/...)</label>
                <input
                  type="text"
                  value={selected.slug}
                  onChange={(e) => {
                    setSlugLockedIds((prev) => ({ ...prev, [selected.id]: true }));
                    updateSelected({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') });
                  }}
                  placeholder="eid-offer"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Campaign Page Title (EN)</label>
                <input
                  type="text"
                  value={selected.title}
                  onChange={(e) => updateSelected({ title: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Campaign Page Title (BN)</label>
                <input
                  type="text"
                  value={selected.titleBn}
                  onChange={(e) => updateSelected({ titleBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Campaign Subtitle (EN)</label>
                <input
                  type="text"
                  value={selected.subtitle}
                  onChange={(e) => updateSelected({ subtitle: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Campaign Subtitle (BN)</label>
                <input
                  type="text"
                  value={selected.subtitleBn}
                  onChange={(e) => updateSelected({ subtitleBn: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Campaign Hero Slider Builder */}
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
            <h3 className="text-base font-semibold text-white">
              Campaign Hero Banners / Slider ({selected.navLabel})
            </h3>
            <SlideListEditor
              slides={selected.slides}
              products={products}
              adminToken={adminToken}
              onChange={(slides) => updateSelected({ slides })}
            />
          </div>

          {/* Product Assignment Multi-Select */}
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Assigned Campaign Products ({selected.productIds.length} selected)
                </h3>
                <p className="text-xs text-slate-400">
                  Checked products render in the collection grid at /campaign/{selected.slug}.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter products..."
                  className="h-8 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => updateSelected({ productIds: products.map((p) => p.id) })}
                  className="h-8 px-3 rounded-lg bg-white/10 text-[11px] font-medium text-slate-200 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected({ productIds: [] })}
                  className="h-8 px-3 rounded-lg bg-white/5 text-[11px] font-medium text-slate-400 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {visibleProducts.map((p) => {
                const checked = selected.productIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#0D2B22]/50 border-[#C8A464]/50 text-white'
                        : 'bg-[#0B0E11] border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProduct(p.id)}
                      className="accent-[#C8A464]"
                    />
                    <img
                      src={p.image}
                      alt={p.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover shrink-0 bg-black"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{p.name}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{p.category}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div className="flex items-center justify-end gap-3">
        {errorNotice && <span className="text-xs text-red-400">{errorNotice}</span>}
        {savedNotice && (
          <span className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            {savedNotice}
          </span>
        )}
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="h-10 px-6 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save All Campaigns'}</span>
        </button>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. HOMEPAGE & CONTENT CONTROLS (SLIDER, UPCOMING, TESTIMONIALS, SETTINGS) */
/* ========================================================================= */

export const AdminHomepageContentEditor: React.FC<{
  heroSlides: HeroSlide[];
  upcomingReleases: UpcomingRelease[];
  testimonials: Testimonial[];
  testimonialsMeta: TestimonialsConfig;
  categories: CategoryCard[];
  scentFamilies?: ScentFamilyItem[];
  siteSettings: SiteSettings;
  products: Product[];
  adminToken: string;
  onSaved: () => void;
}> = ({
  heroSlides: initSlides,
  upcomingReleases: initUpcoming,
  testimonials: initTestimonials,
  testimonialsMeta: initMeta,
  categories: initCategories,
  scentFamilies: initScentFamilies = DEFAULT_SCENT_FAMILIES,
  siteSettings: initSettings,
  products,
  adminToken,
  onSaved,
}) => {
  const [subTab, setSubTab] = useState<'hero' | 'upcoming' | 'testimonials' | 'settings' | 'policies'>('hero');
  const [slides, setSlides] = useState<HeroSlide[]>(() => JSON.parse(JSON.stringify(initSlides)));
  const [upcoming, setUpcoming] = useState<UpcomingRelease[]>(() =>
    JSON.parse(JSON.stringify(initUpcoming))
  );
  const [showUpcomingBanner, setShowUpcomingBanner] = useState(initSettings.showUpcomingBanner);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() =>
    JSON.parse(JSON.stringify(initTestimonials))
  );
  const [meta, setMeta] = useState<TestimonialsConfig>(() => JSON.parse(JSON.stringify(initMeta)));
  const [categories, setCategories] = useState<CategoryCard[]>(() =>
    JSON.parse(JSON.stringify(initCategories))
  );
  const [scentFamilies, setScentFamilies] = useState<ScentFamilyItem[]>(() =>
    JSON.parse(JSON.stringify(initScentFamilies))
  );
  const [newScentName, setNewScentName] = useState('');
  const [newScentNameBn, setNewScentNameBn] = useState('');
  const [editingScentId, setEditingScentId] = useState<string | null>(null);
  const [editingScentName, setEditingScentName] = useState('');
  const [editingScentNameBn, setEditingScentNameBn] = useState('');
  const [scentError, setScentError] = useState('');
  const [settings, setSettings] = useState<SiteSettings>(() =>
    JSON.parse(JSON.stringify(initSettings))
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [showCapiToken, setShowCapiToken] = useState(false);

  useEffect(() => {
    fetch('/api/scent-families')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.scentFamilies)) {
          setScentFamilies(data.scentFamilies);
        }
      })
      .catch(() => {});
  }, []);

  const handleAddScentFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newScentName.trim();
    if (!cleanName) return;
    setSaving(true);
    setScentError('');
    setSavedMsg('');
    try {
      const res = await fetch('/api/scent-families', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: cleanName,
          nameBn: newScentNameBn.trim() || cleanName,
        }),
      });
      const data = (await res.json()) as {
        scentFamilies?: ScentFamilyItem[];
        error?: string;
      };
      if (!res.ok) {
        setScentError(data.error || 'Could not add scent family.');
        return;
      }
      if (Array.isArray(data.scentFamilies)) {
        setScentFamilies(data.scentFamilies);
      }
      setNewScentName('');
      setNewScentNameBn('');
      setSavedMsg(`Added scent family "${cleanName}".`);
      onSaved();
    } catch {
      setScentError('Network error while adding scent family.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEditScentFamily = async (id: string) => {
    const cleanName = editingScentName.trim();
    if (!cleanName) return;
    setSaving(true);
    setScentError('');
    setSavedMsg('');
    try {
      const res = await fetch(`/api/scent-families/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: cleanName,
          nameBn: editingScentNameBn.trim() || cleanName,
        }),
      });
      const data = (await res.json()) as {
        scentFamilies?: ScentFamilyItem[];
        error?: string;
      };
      if (!res.ok) {
        setScentError(data.error || 'Could not update scent family.');
        return;
      }
      if (Array.isArray(data.scentFamilies)) {
        setScentFamilies(data.scentFamilies);
      }
      setEditingScentId(null);
      setSavedMsg(`Updated "${cleanName}".`);
      onSaved();
    } catch {
      setScentError('Network error while updating scent family.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScentFamily = async (sf: ScentFamilyItem) => {
    setSaving(true);
    setScentError('');
    setSavedMsg('');
    try {
      const res = await fetch(`/api/scent-families/${encodeURIComponent(sf.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        scentFamilies?: ScentFamilyItem[];
        error?: string;
      };
      if (!res.ok) {
        setScentError(data.error || 'Could not delete scent family.');
        return;
      }
      if (Array.isArray(data.scentFamilies)) {
        setScentFamilies(data.scentFamilies);
      }
      setSavedMsg(`Deleted scent family "${sf.name}".`);
      onSaved();
    } catch {
      setScentError('Network error while deleting scent family.');
    } finally {
      setSaving(false);
    }
  };

  const saveEndpoint = async (url: string, body: unknown, label: string) => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setSavedMsg(`${label} saved.`);
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  const moderateCustomerReview = async (
    id: string,
    action: 'approve' | 'reject' | 'feature' | 'delete'
  ) => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await fetch(
        `/api/admin/testimonials/${encodeURIComponent(id)}/moderate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ action }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { testimonials?: Testimonial[] };
        if (Array.isArray(data.testimonials)) {
          setTestimonials(data.testimonials);
        }
        const labelMap = {
          approve: 'Review approved & published',
          reject: 'Review hidden from storefront',
          feature: 'Set as Dark Featured Card',
          delete: 'Review deleted',
        };
        setSavedMsg(labelMap[action]);
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  const customerReviews = testimonials.filter((t) => t.source === 'customer');
  const curatedReviews = testimonials.filter((t) => t.source !== 'customer');
  const pendingCustomerCount = customerReviews.filter((t) => t.status === 'pending').length;

  return (
    <div className="space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#13171D] border border-white/10">
          {(
            [
              ['hero', 'Hero Slider'],
              ['upcoming', 'Upcoming Banner'],
              ['testimonials', 'Testimonials & Lifestyle'],
              ['settings', 'Categories & Site Settings'],
              ['policies', 'Policy & Contact Pages'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSubTab(key);
                setSavedMsg('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                subTab === key
                  ? 'bg-[#C8A464] text-[#121212]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>{label}</span>
              {key === 'testimonials' && pendingCustomerCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#121212] text-[10px] font-bold tabular-nums">
                  {pendingCustomerCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {savedMsg && (
          <span className="text-xs text-emerald-300 inline-flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            {savedMsg}
          </span>
        )}
      </div>

      {/* Sub-tab 1: Homepage Hero Slider */}
      {subTab === 'hero' && (
        <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Homepage Hero Slider Manager</h3>
            <button
              type="button"
              onClick={() => saveEndpoint('/api/admin/hero-slides', { heroSlides: slides }, 'Hero slides')}
              disabled={saving}
              className="h-9 px-5 rounded-lg bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Hero Slider'}</span>
            </button>
          </div>
          <SlideListEditor
            slides={slides}
            products={products}
            adminToken={adminToken}
            onChange={setSlides}
          />
        </div>
      )}

      {/* Sub-tab 2: Upcoming Promo Banner */}
      {subTab === 'upcoming' && (
        <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-base font-semibold text-white">Upcoming / Special Release Banner</h3>
              <p className="text-xs text-slate-400">
                Edit releases shown inside the dark emerald Coming Soon banner or hide the section.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowUpcomingBanner((v) => !v)}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  showUpcomingBanner
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-400 border border-white/10'
                }`}
              >
                {showUpcomingBanner ? 'Section Visible: ON' : 'Section Visible: OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setUpcoming([
                    ...upcoming,
                    {
                      id: `release-${Date.now()}`,
                      name: 'New Private Blend',
                      nameBn: 'নতুন ব্লেন্ড',
                      kicker: 'COMING SOON',
                      kickerBn: 'শীঘ্রই আসছে',
                      subtitle: 'Limited artisanal distillation.',
                      subtitleBn: 'সীমিত সংস্করণ।',
                      notes: 'Oud · Saffron · Amber',
                      notesBn: 'উদ · জাফরান · অ্যাম্বার',
                      releaseWindow: 'Winter 2026',
                      releaseWindowBn: '২০২৬',
                      image: '/images/upcoming-jannatul.jpg',
                      visible: true,
                    },
                  ])
                }
                className="h-9 px-3 rounded-lg bg-[#0D2B22] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Release</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  saveEndpoint(
                    '/api/admin/upcoming',
                    { upcomingReleases: upcoming, showUpcomingBanner },
                    'Upcoming banner'
                  )
                }
                disabled={saving}
                className="h-9 px-5 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Banner'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {upcoming.map((rel, idx) => (
              <div
                key={rel.id}
                className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#C8A464]">{rel.name}</span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rel.visible !== false}
                        onChange={(e) => {
                          const next = [...upcoming];
                          next[idx] = { ...rel, visible: e.target.checked };
                          setUpcoming(next);
                        }}
                        className="accent-[#C8A464]"
                      />
                      <span>Visible</span>
                    </label>
                    {upcoming.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setUpcoming(upcoming.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Name (EN)</label>
                    <input
                      type="text"
                      value={rel.name}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, name: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Name (BN)</label>
                    <input
                      type="text"
                      value={rel.nameBn}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, nameBn: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Release Text (EN)</label>
                    <input
                      type="text"
                      value={rel.releaseWindow}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, releaseWindow: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Notes (EN)</label>
                    <input
                      type="text"
                      value={rel.notes}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, notes: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Subtitle (EN)</label>
                    <input
                      type="text"
                      value={rel.subtitle}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, subtitle: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Subtitle (BN)</label>
                    <input
                      type="text"
                      value={rel.subtitleBn}
                      onChange={(e) => {
                        const next = [...upcoming];
                        next[idx] = { ...rel, subtitleBn: e.target.value };
                        setUpcoming(next);
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>

                <AdminImageField
                  label="Release Image"
                  value={rel.image || ''}
                  onChange={(url) => {
                    const next = [...upcoming];
                    next[idx] = { ...rel, image: url, customArt: undefined };
                    setUpcoming(next);
                  }}
                  adminToken={adminToken}
                  compact
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Testimonials & Lifestyle Media */}
      {subTab === 'testimonials' && (
        <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="text-base font-semibold text-white">"What They Say" Testimonials & Lifestyle Card</h3>
              <p className="text-xs text-slate-400">
                Manage the left lifestyle media card and customer reviews shown on the storefront.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setTestimonials([
                    ...testimonials,
                    {
                      id: `t-${Date.now()}`,
                      quote: '"Long-lasting presence and authentic oils."',
                      quoteBn: '"অসাধারণ স্থায়িত্ব ও খাঁটি সুবাস।"',
                      author: 'New Customer',
                      city: 'Dhaka',
                      cityBn: 'ঢাকা',
                      productId: products[0]?.id || 'ar-rizq',
                      productName: products[0]?.name || 'Ar-Rizq',
                      productNameBn: products[0]?.nameBn || 'আর-রিজক',
                      productImage: products[0]?.image || '/images/ar-rizq.jpg',
                      featured: false,
                    },
                  ])
                }
                className="h-9 px-3 rounded-lg bg-[#0D2B22] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Review</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  saveEndpoint(
                    '/api/admin/testimonials',
                    { testimonials, testimonialsMeta: meta },
                    'Testimonials'
                  )
                }
                disabled={saving}
                className="h-9 px-5 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Testimonials'}</span>
              </button>
            </div>
          </div>

          {/* Lifestyle Media Card Controls */}
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold text-[#C8A464] uppercase tracking-wider">
              Featured Lifestyle Media Card
            </h4>
            <AdminImageField
              label="Lifestyle Card Image"
              value={meta.lifestyleImage}
              onChange={(url) => setMeta({ ...meta, lifestyleImage: url })}
              adminToken={adminToken}
              compact
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Linked Product</label>
                <select
                  value={meta.lifestyleProductId}
                  onChange={(e) => setMeta({ ...meta, lifestyleProductId: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Button Label (EN)</label>
                <input
                  type="text"
                  value={meta.lifestyleCtaLabel}
                  onChange={(e) => setMeta({ ...meta, lifestyleCtaLabel: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Spotlight Title (EN)</label>
                <input
                  type="text"
                  value={meta.spotlightTitle}
                  onChange={(e) => setMeta({ ...meta, spotlightTitle: e.target.value })}
                  className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Customer Submitted Reviews Moderation Queue */}
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-[#C8A464] uppercase tracking-wider">
                  Customer Submitted Reviews ({customerReviews.length})
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Reviews submitted by customers from their Profile. Pending reviews remain hidden until approved.
                </p>
              </div>
              {pendingCustomerCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-semibold tabular-nums">
                  {pendingCustomerCount} pending approval
                </span>
              )}
            </div>

            {customerReviews.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                No customer-submitted reviews yet. Customers can submit reviews from their Profile page.
              </p>
            ) : (
              <div className="space-y-3">
                {customerReviews.map((item) => {
                  const status = item.status || 'pending';
                  const statusBadge =
                    status === 'approved'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      : status === 'rejected'
                      ? 'bg-red-500/15 text-red-300 border-red-400/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-400/30';
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-[#13171D] border border-white/10 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-white">{item.author}</span>
                            <span className="text-[11px] text-slate-400">· {item.city}</span>
                            <span className="text-[11px] text-[#EAD8C8] font-medium">
                              on {item.productName}
                            </span>
                            {item.rating && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-[#C8A464] font-semibold">
                                <Star className="w-3 h-3 fill-current" />
                                {item.rating}/5
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {item.featured && (
                            <span className="px-2 py-0.5 rounded-full bg-[#C8A464]/20 border border-[#C8A464]/40 text-[#C8A464] text-[10px] font-semibold">
                              Dark Featured Card
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${statusBadge}`}
                          >
                            {status === 'rejected' ? 'Hidden' : status}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-200 leading-relaxed">{item.quote}</p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {status !== 'approved' && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => moderateCustomerReview(item.id, 'approve')}
                            className="h-7 px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={saving || item.featured}
                          onClick={() => moderateCustomerReview(item.id, 'feature')}
                          className="h-7 px-3 rounded-lg bg-[#C8A464]/15 hover:bg-[#C8A464]/30 border border-[#C8A464]/35 text-[#C8A464] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{item.featured ? 'Featured Card' : 'Set as Dark Featured Card'}</span>
                        </button>
                        {status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => moderateCustomerReview(item.id, 'reject')}
                            className="h-7 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Hide / Reject</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => moderateCustomerReview(item.id, 'delete')}
                          className="h-7 px-2.5 rounded-lg bg-red-500/10 hover:bg-red-500/25 border border-red-500/25 text-red-300 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ml-auto disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Manual / Curated Testimonials */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Manual / Curated Storefront Testimonials ({curatedReviews.length})
            </h4>
            {curatedReviews.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-white">{item.author}</span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#C8A464] cursor-pointer">
                      <input
                        type="radio"
                        name="featuredTestimonial"
                        checked={Boolean(item.featured)}
                        onChange={() =>
                          setTestimonials(
                            testimonials.map((t) => ({ ...t, featured: t.id === item.id }))
                          )
                        }
                        className="accent-[#C8A464]"
                      />
                      <span>Dark Featured Card</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonials(testimonials.filter((t) => t.id !== item.id))
                    }
                    className="text-slate-400 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Author Name</label>
                    <input
                      type="text"
                      value={item.author}
                      onChange={(e) =>
                        setTestimonials(
                          testimonials.map((t) =>
                            t.id === item.id ? { ...t, author: e.target.value } : t
                          )
                        )
                      }
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">City</label>
                    <input
                      type="text"
                      value={item.city}
                      onChange={(e) =>
                        setTestimonials(
                          testimonials.map((t) =>
                            t.id === item.id ? { ...t, city: e.target.value } : t
                          )
                        )
                      }
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Product</label>
                    <select
                      value={item.productId}
                      onChange={(e) => {
                        const chosen = products.find((p) => p.id === e.target.value);
                        setTestimonials(
                          testimonials.map((t) =>
                            t.id === item.id
                              ? {
                                  ...t,
                                  productId: e.target.value,
                                  productName: chosen?.name || t.productName,
                                  productNameBn: chosen?.nameBn || t.productNameBn,
                                  productImage: chosen?.image || t.productImage,
                                }
                              : t
                          )
                        );
                      }}
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Quote (EN)</label>
                    <textarea
                      rows={2}
                      value={item.quote}
                      onChange={(e) =>
                        setTestimonials(
                          testimonials.map((t) =>
                            t.id === item.id ? { ...t, quote: e.target.value } : t
                          )
                        )
                      }
                      className="w-full p-2 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Quote (BN)</label>
                    <textarea
                      rows={2}
                      value={item.quoteBn}
                      onChange={(e) =>
                        setTestimonials(
                          testimonials.map((t) =>
                            t.id === item.id ? { ...t, quoteBn: e.target.value } : t
                          )
                        )
                      }
                      className="w-full p-2 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Categories & Site Settings */}
      {subTab === 'settings' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Dynamic Storefront Categories ({categories.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Add, edit, or delete fragrance categories. Changes sync with Homepage cards, Filter tabs, Navigation, Footer, and Product Editor.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCategories([
                      ...categories,
                      {
                        id: `category-${categories.length + 1}`,
                        label: 'New Collection',
                        labelBn: 'নতুন কালেকশন',
                        countText: 'Signature Collection',
                        countTextBn: 'সিগনেচার কালেকশন',
                        image: '/images/cat-perfume.jpg',
                      },
                    ])
                  }
                  className="h-9 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Category</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveEndpoint(
                      '/api/admin/settings',
                      { categories, siteSettings: settings },
                      'Categories & settings'
                    )
                  }
                  disabled={saving}
                  className="h-9 px-5 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {categories.map((cat, idx) => (
                <div
                  key={`${idx}-${cat.id}`}
                  className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A464]">
                      Category #{idx + 1}
                    </span>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCategories(categories.filter((_, i) => i !== idx))}
                        aria-label={`Delete ${cat.label}`}
                        className="w-7 h-7 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Category Slug / Key *
                    </label>
                    <input
                      type="text"
                      value={cat.id}
                      onChange={(e) => {
                        const next = [...categories];
                        next[idx] = {
                          ...cat,
                          id: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
                        };
                        setCategories(next);
                      }}
                      placeholder="e.g. bakhoor"
                      className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Label (EN)</label>
                      <input
                        type="text"
                        value={cat.label}
                        onChange={(e) => {
                          const next = [...categories];
                          next[idx] = { ...cat, label: e.target.value };
                          setCategories(next);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Label (BN)</label>
                      <input
                        type="text"
                        value={cat.labelBn}
                        onChange={(e) => {
                          const next = [...categories];
                          next[idx] = { ...cat, labelBn: e.target.value };
                          setCategories(next);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Subtitle (EN)</label>
                      <input
                        type="text"
                        value={cat.countText}
                        onChange={(e) => {
                          const next = [...categories];
                          next[idx] = { ...cat, countText: e.target.value };
                          setCategories(next);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Subtitle (BN)</label>
                      <input
                        type="text"
                        value={cat.countTextBn}
                        onChange={(e) => {
                          const next = [...categories];
                          next[idx] = { ...cat, countTextBn: e.target.value };
                          setCategories(next);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                      />
                    </div>
                  </div>

                  <AdminImageField
                    label="Category Image"
                    value={cat.image}
                    onChange={(url) => {
                      const next = [...categories];
                      next[idx] = { ...cat, image: url };
                      setCategories(next);
                    }}
                    adminToken={adminToken}
                    compact
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Scent Families Manager */}
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#C8A464]" />
                  <span>Scent Families ({scentFamilies.length})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Manage fragrance scent families. Changes sync immediately with the Product Editor dropdown and the storefront Shop filter sidebar.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAddScentFamily}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  English Name *
                </label>
                <input
                  type="text"
                  required
                  value={newScentName}
                  onChange={(e) => setNewScentName(e.target.value)}
                  placeholder="e.g. Woody & Oud"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Bangla Name (Optional)
                </label>
                <input
                  type="text"
                  value={newScentNameBn}
                  onChange={(e) => setNewScentNameBn(e.target.value)}
                  placeholder="e.g. উডি ও উদ"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
                />
              </div>
              <button
                type="submit"
                disabled={saving || !newScentName.trim()}
                className="h-9 px-4 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Scent Family</span>
              </button>
            </form>

            {scentError && <p className="text-xs text-red-400">{scentError}</p>}

            {scentFamilies.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                No scent families configured yet. Add one above.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {scentFamilies.map((sf) => {
                  const isEditing = editingScentId === sf.id;
                  if (isEditing) {
                    return (
                      <div
                        key={sf.id}
                        className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#0B0E11] border border-[#C8A464]/50"
                      >
                        <input
                          type="text"
                          value={editingScentName}
                          onChange={(e) => setEditingScentName(e.target.value)}
                          placeholder="English name"
                          className="h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white w-36"
                        />
                        <input
                          type="text"
                          value={editingScentNameBn}
                          onChange={(e) => setEditingScentNameBn(e.target.value)}
                          placeholder="Bangla name"
                          className="h-8 px-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white w-36"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditScentFamily(sf.id)}
                          disabled={saving || !editingScentName.trim()}
                          aria-label={`Save ${sf.name}`}
                          className="h-8 px-2.5 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingScentId(null)}
                          aria-label="Cancel edit"
                          className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={sf.id}
                      className="inline-flex items-center gap-2.5 pl-3.5 pr-2 py-2 rounded-xl bg-[#0B0E11] border border-white/10 text-xs text-white"
                    >
                      <div className="leading-tight">
                        <span className="font-medium text-white">{sf.name}</span>
                        {sf.nameBn && sf.nameBn !== sf.name && (
                          <span className="text-slate-400 ml-1.5">({sf.nameBn})</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingScentId(sf.id);
                          setEditingScentName(sf.name);
                          setEditingScentNameBn(sf.nameBn || '');
                        }}
                        aria-label={`Edit ${sf.name}`}
                        className="w-6 h-6 rounded-md hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteScentFamily(sf)}
                        disabled={saving}
                        aria-label={`Delete ${sf.name}`}
                        className="w-6 h-6 rounded-md hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Delivery Charges, Contact &amp; Social Media Links
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure Dhaka/nationwide delivery rates, contact studio info, and Footer/Contact social profiles.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  saveEndpoint(
                    '/api/admin/settings',
                    { categories, siteSettings: settings },
                    'Contact & social settings'
                  )
                }
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Site Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Inside Dhaka Fee (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.insideDhakaDeliveryFee}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      insideDhakaDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Outside Dhaka Fee (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.outsideDhakaDeliveryFee}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      outsideDhakaDeliveryFee: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Free Delivery Threshold (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.freeDeliveryThreshold}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeDeliveryThreshold: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  WhatsApp Concierge Number
                </label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Footer Address</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Contact Email</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Brand Slogan (EN)</label>
                <input
                  type="text"
                  value={settings.slogan}
                  onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            {/* Social Media Links (Facebook, Instagram, TikTok) */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
                  Social Media Links (Footer &amp; Contact Page)
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Paste full profile links below. Leave any field blank to hide that icon from the storefront.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={settings.facebookUrl ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, facebookUrl: e.target.value })
                    }
                    placeholder="https://facebook.com/khushboobd"
                    className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8A464]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={settings.instagramUrl ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, instagramUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/khushboobd"
                    className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8A464]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">
                    TikTok URL
                  </label>
                  <input
                    type="url"
                    value={settings.tiktokUrl ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, tiktokUrl: e.target.value })
                    }
                    placeholder="https://tiktok.com/@khushboobd"
                    className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#C8A464]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Marketing & Meta Pixel (CAPI) Card */}
          <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#C8A464]" />
                  <span>Marketing &amp; Meta Pixel (CAPI)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automatically tracks PageView, ViewContent, AddToCart, InitiateCheckout, and deduplicated browser + server Purchase events in BDT.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  saveEndpoint(
                    '/api/admin/settings',
                    { categories, siteSettings: settings },
                    'Marketing & Pixel settings'
                  )
                }
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-[#C8A464] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Pixel Settings'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Meta Pixel ID
                </label>
                <input
                  type="text"
                  value={settings.metaPixelId || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      metaPixelId: e.target.value.replace(/[^0-9]/g, ''),
                    })
                  }
                  placeholder="e.g. 123456789012345"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-[#C8A464]"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Meta Conversion API (CAPI) Access Token
                </label>
                <div className="relative">
                  <input
                    type={showCapiToken ? 'text' : 'password'}
                    value={settings.metaCapiAccessToken || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        metaCapiAccessToken: e.target.value,
                      })
                    }
                    placeholder="EAAG..."
                    autoComplete="off"
                    className="w-full h-9 pl-3 pr-9 rounded-lg bg-[#0B0E11] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#C8A464]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCapiToken((prev) => !prev)}
                    aria-label={showCapiToken ? 'Hide access token' : 'Show access token'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showCapiToken ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Kept strictly server-side — never exposed to storefront visitors.
                </p>
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 mb-1">
                  Meta Test Event Code (Optional)
                </label>
                <input
                  type="text"
                  value={settings.metaTestEventCode || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      metaTestEventCode: e.target.value.trim(),
                    })
                  }
                  placeholder="e.g. TEST12345"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#C8A464]"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Leave blank in production; use during Events Manager testing.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 5: Policy & Contact Pages CMS */}
      {subTab === 'policies' && (
        <AdminPolicyPagesEditor
          categories={categories}
          settings={settings}
          adminToken={adminToken}
          onUpdatedSettings={(next) => setSettings(next)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
};
