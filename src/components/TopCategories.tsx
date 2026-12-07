import React from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { CategoryCard, Language, ProductCategory } from '../types/khushboo.ts';
import { COPY } from '../i18n.ts';
import { OvalAccentTitle } from './OvalAccentTitle.tsx';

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
  };

  return (
    <section className="bg-[#FAF9F6] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex items-end justify-between gap-4 mb-7 sm:mb-9">
          <div className="min-w-0">
            <OvalAccentTitle title={t.topCategoriesTitle} />
            <p className="text-xs sm:text-sm text-[#1A1A1A]/65 mt-2 max-w-lg">
              {t.topCategoriesSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleClick('all')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D2D8DD] bg-white hover:bg-[#1A1A1A] hover:text-white hover:border-[#1A1A1A] text-xs font-medium text-[#1A1A1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleClick(cat.id)}
              className="group text-left focus:outline-none cursor-pointer"
            >
              <div className="aspect-square rounded-2xl overflow-hidden bg-[#EEECE3] border border-[#EAE6DF] mb-2.5">
                <img
                  src={cat.image}
                  alt={lang === 'en' ? cat.label : cat.labelBn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <span className="block text-sm sm:text-[15px] font-medium text-[#1A1A1A] truncate group-hover:text-[#C8A165] transition-colors">
                    {lang === 'en' ? cat.label : cat.labelBn}
                  </span>
                  <span className="block text-[11px] text-[#1A1A1A]/50 truncate">
                    {lang === 'en' ? cat.countText : cat.countTextBn}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#1A1A1A]/55 group-hover:text-[#C8A165] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
