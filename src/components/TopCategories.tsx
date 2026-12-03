import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { CategoryCard, Language, ProductCategory } from '../types/khushboo.ts';
import { COPY } from '../i18n.ts';

interface TopCategoriesProps {
  lang: Language;
  categories: CategoryCard[];
  onSelectCategory: (category: ProductCategory | 'all') => void;
}

export const TopCategories: React.FC<TopCategoriesProps> = ({
  lang,
  categories,
  onSelectCategory,
}) => {
  const t = COPY[lang];

  const handleClick = (category: ProductCategory | 'all') => {
    onSelectCategory(category);
    document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="bg-white py-9 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex items-end justify-between gap-3 mb-5 sm:mb-8">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212] tracking-tight">
              {t.topCategoriesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#121212]/65 mt-1 sm:mt-2 max-w-lg">{t.topCategoriesSub}</p>
          </div>
          <button
            type="button"
            onClick={() => handleClick('all')}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-[#121212]/15 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#121212] hover:bg-[#121212] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>
        </div>

        <div
          className={`grid gap-2.5 sm:gap-4 md:gap-6 ${
            categories.length <= 3
              ? 'grid-cols-3 max-w-4xl'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleClick(cat.id)}
              className="group relative aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-[#18181B] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D2B22] cursor-pointer shadow-[0_6px_24px_rgba(18,18,18,0.06)]"
            >
              <img
                src={cat.image}
                alt={lang === 'en' ? cat.label : cat.labelBn}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4 md:p-5 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <span className="hidden sm:block text-[11px] text-[#EAD8C8]/80 mb-0.5 truncate">
                    {lang === 'en' ? cat.countText : cat.countTextBn}
                  </span>
                  <span className="font-editorial text-sm sm:text-xl md:text-2xl font-medium text-white block truncate">
                    {lang === 'en' ? cat.label : cat.labelBn}
                  </span>
                </div>
                <span className="hidden sm:flex w-7 h-7 md:w-8 md:h-8 rounded-full bg-white/15 backdrop-blur-sm text-white items-center justify-center group-hover:bg-white group-hover:text-[#121212] transition-colors shrink-0">
                  <ArrowUpRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
