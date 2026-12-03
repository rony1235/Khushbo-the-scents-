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

  const prevSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };
  const nextSlide = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((prev) => (prev + 1) % slides.length);
  };

  const hideText = Boolean(active.hideTextOverlay);

  return (
    <section id="top" className="bg-[#F5EFE6] py-3.5 sm:py-6 md:py-8 px-3 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto">
        <div
          style={active.bgColor ? { background: active.bgColor } : undefined}
          onClick={hideText ? () => onExploreProduct(active.targetProductId) : undefined}
          role={hideText ? 'button' : undefined}
          tabIndex={hideText ? 0 : undefined}
          onKeyDown={
            hideText
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onExploreProduct(active.targetProductId);
                  }
                }
              : undefined
          }
          className={`relative w-full h-[200px] sm:h-[320px] md:h-[460px] lg:h-[540px] rounded-2xl md:rounded-3xl overflow-hidden bg-[#141A17] text-white shadow-[0_14px_40px_rgba(13,43,34,0.14)] ${
            hideText ? 'cursor-pointer' : ''
          }`}
        >
          {/* Full-width landscape banner image spanning 100% of the card */}
          <img
            src={active.image}
            alt={active.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
          />

          {/* Soft feathered left-edge readability scrim (only when text overlay is enabled) */}
          {!hideText && (
            <div
              className="absolute inset-y-0 left-0 w-[82%] sm:w-[64%] md:w-[54%] bg-gradient-to-r from-[#101815]/85 via-[#101815]/50 to-transparent pointer-events-none"
              aria-hidden="true"
            />
          )}

          {/* Subtle bottom edge gradient so counter, dots, and arrows stay legible */}
          <div
            className="absolute inset-x-0 bottom-0 h-20 sm:h-24 bg-gradient-to-t from-black/50 via-black/15 to-transparent pointer-events-none"
            aria-hidden="true"
          />

          {/* Overlay Editorial Text & Consistent Anchored Bottom Controls */}
          <div className="relative z-10 h-full w-full flex flex-col justify-between p-4 sm:p-7 md:p-10 lg:p-12">
            {/* Editorial Copy (anchored left, compact width so banner visuals shine across the card) */}
            <div className="flex-1 flex flex-col justify-center min-h-0 max-w-[66%] sm:max-w-[52%] md:max-w-[44%]">
              {!hideText && (
                <>
                  <p className="text-[9px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#EAD8C8]/90 font-medium mb-1 sm:mb-2.5 truncate drop-shadow-sm">
                    {lang === 'en' ? active.kicker : active.kickerBn}
                  </p>
                  <h1 className="font-editorial text-xl sm:text-3xl md:text-5xl lg:text-[54px] leading-[1.08] font-semibold text-white mb-1.5 sm:mb-3 md:mb-4 drop-shadow-sm">
                    {lang === 'en' ? active.title : active.titleBn}
                  </h1>
                  <p className="text-[11px] sm:text-sm md:text-[15px] leading-snug sm:leading-relaxed text-[#F5EFE6]/90 max-w-md mb-2.5 sm:mb-5 md:mb-7 line-clamp-2 drop-shadow-sm">
                    {lang === 'en' ? active.subtitle : active.subtitleBn}
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onExploreProduct(active.targetProductId);
                      }}
                      className="inline-flex items-center gap-1.5 sm:gap-2.5 px-3.5 py-1.5 sm:px-5 sm:py-2.5 md:px-6 md:py-3 rounded-full bg-[#121212] hover:bg-[#C8A464] hover:text-[#121212] text-white text-[11px] sm:text-xs md:text-[13px] font-semibold tracking-wide transition-colors duration-200 cursor-pointer whitespace-nowrap shadow-md"
                    >
                      <span>{lang === 'en' ? active.ctaLabel : active.ctaLabelBn}</span>
                      <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Bottom Controls Row: Counter + Progress Line (left) & Dots + Arrows (right) */}
            <div className="flex items-center justify-between gap-3 pt-2 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-4">
                <span className="text-[10px] sm:text-xs font-medium tracking-widest text-[#EAD8C8]/95 tabular-nums whitespace-nowrap drop-shadow-sm">
                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
                <div className="hidden sm:block h-[1px] w-20 md:w-28 bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-[#C8A464] transition-all duration-300"
                    style={{ width: `${((index + 1) / slides.length) * 100}%` }}
                  />
                </div>
              </div>

              {slides.length > 1 && (
                <div className="flex items-center gap-2 sm:gap-3">
                  {/* Dots */}
                  <div className="flex items-center gap-1 sm:gap-1.5 bg-black/35 backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Go to slide ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIndex(idx);
                        }}
                        className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                          idx === index
                            ? 'w-4 sm:w-5 bg-[#EAD8C8]'
                            : 'w-1.5 sm:w-2 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Prev / Next Arrow Buttons */}
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous hero slide"
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/90 text-[#121212] hover:bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next hero slide"
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/90 text-[#121212] hover:bg-white flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
