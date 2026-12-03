import React, { useMemo } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import type { CampaignConfig, Language, Product } from '../types/khushboo.ts';
import { HeroSlider } from './HeroSlider.tsx';
import { ProductCard } from './ProductCard.tsx';

interface CampaignPageProps {
  campaign: CampaignConfig;
  campaigns?: CampaignConfig[];
  products: Product[];
  lang: Language;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, sizeLabel: string) => void;
  onInspect: (product: Product) => void;
  onSelectCampaign?: (slug: string) => void;
  onBackToStore: () => void;
}

export const CampaignPage: React.FC<CampaignPageProps> = ({
  campaign,
  campaigns = [],
  products,
  lang,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onInspect,
  onSelectCampaign,
  onBackToStore,
}) => {
  const assignedProducts = useMemo(() => {
    const idSet = new Set(campaign.productIds);
    return products.filter((p) => idSet.has(p.id));
  }, [campaign.productIds, products]);

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.enabled),
    [campaigns]
  );

  const handleExplore = (targetId: string) => {
    const found = products.find((p) => p.id === targetId);
    if (found) {
      onInspect(found);
      return;
    }
    document.getElementById('campaign-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-[75vh] bg-[#F5EFE6]">
      {/* Campaign Hero Slider using exact same fixed-height landscape component */}
      {campaign.slides.length > 0 && (
        <HeroSlider
          key={campaign.id || campaign.slug}
          slides={campaign.slides}
          lang={lang}
          onExploreProduct={handleExplore}
        />
      )}

      {/* Campaign Assigned Products Grid */}
      <section id="campaign-products" className="py-10 sm:py-14 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          {activeCampaigns.length > 1 && onSelectCampaign && (
            <div className="flex flex-wrap items-center gap-2 mb-6">
              {activeCampaigns.map((c) => {
                const isSelected = c.slug === campaign.slug;
                return (
                  <button
                    key={c.id || c.slug}
                    type="button"
                    onClick={() => onSelectCampaign(c.slug)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#3B2618] text-white'
                        : 'bg-white text-[#121212] border border-[#121212]/12 hover:bg-[#EAD8C8]'
                    }`}
                  >
                    {lang === 'en' ? c.navLabel : c.navLabelBn || c.navLabel}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7 pb-5 border-b border-[#121212]/10">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#0D2B22] font-semibold mb-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C8A464]" />
                <span>{lang === 'en' ? campaign.navLabel : campaign.navLabelBn}</span>
              </div>
              <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#121212]">
                {lang === 'en' ? campaign.title : campaign.titleBn}
              </h1>
              <p className="text-xs sm:text-sm text-[#121212]/70 mt-1.5 max-w-2xl">
                {lang === 'en' ? campaign.subtitle : campaign.subtitleBn}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-medium text-[#121212]/60 tabular-nums">
                {assignedProducts.length}{' '}
                {lang === 'en' ? 'curated items' : 'টি প্রোডাক্ট'}
              </span>
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#121212]/15 text-xs font-semibold text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'All Fragrances' : 'হোমে ফিরুন'}</span>
              </button>
            </div>
          </div>

          {!campaign.enabled && (
            <div className="mb-6 rounded-2xl bg-[#EAD8C8] border border-[#121212]/10 px-5 py-4 text-xs text-[#121212]">
              {lang === 'en'
                ? 'This campaign is currently hidden from the main header navigation.'
                : 'এই ক্যাম্পেইনটি বর্তমানে হেডার নেভিগেশন থেকে লুকানো আছে।'}
            </div>
          )}

          {assignedProducts.length === 0 ? (
            <div className="rounded-2xl bg-white p-12 text-center border border-[#121212]/10">
              <p className="font-editorial text-2xl text-[#121212] mb-2">
                {lang === 'en' ? 'No campaign fragrances selected yet' : 'এখনো কোনো প্রোডাক্ট যুক্ত হয়নি'}
              </p>
              <p className="text-xs text-[#121212]/60 mb-5">
                {lang === 'en'
                  ? 'Assign products to this campaign from the Khushboo Admin Panel.'
                  : 'অ্যাডমিন প্যানেল থেকে এই ক্যাম্পেইনে প্রোডাক্ট যোগ করুন।'}
              </p>
              <button
                type="button"
                onClick={onBackToStore}
                className="px-6 py-2.5 rounded-full bg-[#121212] text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Browse Full Storefront' : 'সব সুবাস দেখুন'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
              {assignedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onInspect={onInspect}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
