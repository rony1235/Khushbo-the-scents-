import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { HeroSlide, Language } from '../types/khushboo.ts';

interface HeroSliderProps {
  slides: HeroSlide[];
  lang: Language;
  onExploreProduct: (target: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ slides, lang, onExploreProduct }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length === 0) return;
    setIndex((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const active = slides[index] || slides[0];
  if (!active) return null;

  const prevSlide = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <section id="top" className="bg-[#F5EFE6] py-3.5 sm:py-6 md:py-8 px-3 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div
          style={active.bgColor ? { background: active.bgColor } : undefined}
          className="relative h-[230px] sm:h-[320px] md:h-[480px] lg:h-[540px] rounded-2xl md:rounded-3xl overflow-hidden bg-gradient-to-r from-[#242C24] via-[#1B2A23] to-[#121C18] text-white shadow-[0_14px_40px_rgba(13,43,34,0.14)]"
        >
          {/* Strictly side-by-side landscape layout on ALL screen sizes */}
          <div className="h-full w-full flex flex-row items-stretch">
            {/* Left Editorial Panel (54% mobile, 45% md+) */}
            <div className="w-[54%] md:w-[45%] h-full flex flex-col justify-between p-3.5 sm:p-7 md:p-10 lg:p-12 z-10 min-w-0">
              <div className="flex-1 flex flex-col justify-center min-h-0">
                <p className="text-[9px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#EAD8C8]/80 font-medium mb-1 sm:mb-2.5 truncate">
                  {lang === 'en' ? active.kicker : active.kickerBn}
                </p>
                <h1 className="font-editorial text-xl sm:text-3xl md:text-5xl lg:text-[54px] leading-[1.08] font-semibold text-white mb-1.5 sm:mb-3 md:mb-4">
                  {lang === 'en' ? active.title : active.titleBn}
                </h1>
                <p className="text-[11px] sm:text-sm md:text-[15px] leading-snug sm:leading-relaxed text-[#F5EFE6]/80 max-w-md mb-2.5 sm:mb-5 md:mb-7 line-clamp-2">
                  {lang === 'en' ? active.subtitle : active.subtitleBn}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => onExploreProduct(active.targetProductId)}
                    className="inline-flex items-center gap-1.5 sm:gap-2.5 px-3.5 py-1.5 sm:px-5 sm:py-2.5 md:px-6 md:py-3 rounded-full bg-[#121212] hover:bg-[#C8A464] hover:text-[#121212] text-white text-[11px] sm:text-xs md:text-[13px] font-semibold tracking-wide transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>{lang === 'en' ? active.ctaLabel : active.ctaLabelBn}</span>
                    <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Slide Counter + Hairline Progress + Mobile Dots */}
              <div className="flex items-center gap-2.5 sm:gap-4 pt-2 shrink-0">
                <span className="text-[10px] sm:text-xs font-medium tracking-widest text-[#EAD8C8]/85 tabular-nums whitespace-nowrap">
                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
                <div className="hidden sm:block h-[1px] w-20 md:w-28 bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#C8A464] transition-all duration-300"
                    style={{ width: `${((index + 1) / slides.length) * 100}%` }}
                  />
                </div>
                <div className="flex items-center gap-1 ml-auto md:hidden">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setIndex(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === index ? 'w-4 bg-[#C8A464]' : 'w-1.5 bg-white/35'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Photography Panel (46% mobile, 55% md+) */}
            <div className="w-[46%] md:w-[55%] relative h-full overflow-hidden bg-[#141A17]">
              <img
                src={active.image}
                alt={active.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
              />
              {/* Seamless left edge blend */}
              <div className="absolute inset-y-0 left-0 w-8 sm:w-16 md:w-24 bg-gradient-to-r from-[#1B2A23]/80 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />

              {/* Mobile Compact Arrows (bottom-right) */}
              {slides.length > 1 && (
                <div className="flex md:hidden items-center gap-1.5 absolute bottom-2.5 right-2.5 z-20">
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous hero slide"
                    className="w-6 h-6 rounded-full bg-white/90 text-[#121212] flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next hero slide"
                    className="w-6 h-6 rounded-full bg-white/90 text-[#121212] flex items-center justify-center shadow-sm cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Desktop Indicator Dots + Arrow Controls pinned at bottom-right */}
              {slides.length > 1 && (
                <div className="hidden md:flex items-center gap-3 absolute bottom-6 right-7 z-20">
                  <div className="flex items-center gap-1.5 mr-2 bg-black/35 backdrop-blur-sm px-3 py-1.5 rounded-full">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Go to slide ${idx + 1}`}
                        onClick={() => setIndex(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === index ? 'w-5 bg-[#EAD8C8]' : 'w-2 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous hero slide"
                    className="w-9 h-9 rounded-full bg-white/90 text-[#121212] hover:bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next hero slide"
                    className="w-9 h-9 rounded-full bg-white/90 text-[#121212] hover:bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
