import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { HeroSlide, Language } from '../types/khushboo.ts';

interface HeroSliderProps {
  slides: HeroSlide[];
  lang: Language;
  onExploreProduct: (target: string, ctaLabel?: string) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ slides, lang, onExploreProduct }) => {
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (slides.length === 0) return;
    setIndex((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || !isPlaying) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPlaying]);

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
    <section className="bg-[#FAF9F6] pt-4 pb-8 sm:pt-6 sm:pb-12 px-3 sm:px-6 lg:px-8">
      <div className="max-w-[1536px] mx-auto">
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
          className={`relative w-full h-[260px] sm:h-[380px] md:h-[490px] lg:h-[560px] rounded-2xl overflow-hidden bg-[#211B17] text-white shadow-[0_18px_50px_rgba(33,27,23,0.12)] ${
            hideText ? 'cursor-pointer' : ''
          }`}
        >
          {/* Crossfading Landscape Hero Images */}
          {slides.map((slide, sIdx) => (
            <img
              key={slide.id}
              src={slide.image}
              alt={lang === 'en' ? slide.title : slide.titleBn}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ${
                sIdx === index ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}

          {/* Editorial Left Scrim for Legibility */}
          {!hideText && (
            <div
              className="absolute inset-y-0 left-0 w-[86%] sm:w-[64%] md:w-[54%] bg-gradient-to-r from-[#211B17]/88 via-[#211B17]/55 to-transparent pointer-events-none"
              aria-hidden="true"
            />
          )}

          {/* Subtle Bottom Bar Gradient */}
          <div
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none"
            aria-hidden="true"
          />

          {/* Overlay Copy + Bottom Controls Bar */}
          <div className="relative z-10 h-full w-full flex flex-col justify-between p-5 sm:p-8 md:p-12 lg:p-14">
            <div className="flex-1 flex flex-col justify-center min-h-0 max-w-[74%] sm:max-w-[54%] md:max-w-[46%]">
              {!hideText && (
                <>
                  <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#C8A165] font-semibold mb-1.5 sm:mb-3 truncate">
                    {lang === 'en' ? active.kicker || 'THE FRAGRANCE EDIT' : active.kickerBn}
                  </p>
                  <h1 className="font-editorial text-2xl sm:text-4xl md:text-5xl lg:text-[58px] leading-[1.04] font-normal tracking-[-0.03em] text-white mb-2 sm:mb-3.5 drop-shadow-xs">
                    {lang === 'en' ? active.title : active.titleBn}
                  </h1>
                  <p className="text-xs sm:text-sm md:text-[15px] leading-relaxed text-[#FAF9F6]/88 max-w-md mb-4 sm:mb-6 md:mb-7 line-clamp-2">
                    {lang === 'en' ? active.subtitle : active.subtitleBn}
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onExploreProduct(active.targetProductId, active.ctaLabel);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full bg-[#2B1B13] hover:bg-[#1A1A1A] border border-[#C8A165]/35 text-white text-xs sm:text-[13px] font-medium tracking-wide transition-colors duration-200 cursor-pointer whitespace-nowrap shadow-md"
                    >
                      <span>{lang === 'en' ? active.ctaLabel : active.ctaLabelBn}</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C8A165]" />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Bottom Controls Bar: Counter + Clickable Progress Segments + Play/Pause + Circular Arrows */}
            <div className="flex items-center justify-between gap-4 pt-2 shrink-0">
              <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-md">
                <span className="text-[11px] sm:text-xs font-medium tracking-[0.16em] text-[#FAF9F6]/90 tabular-nums whitespace-nowrap">
                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>

                {slides.length > 1 && (
                  <div className="flex items-center gap-1.5 flex-1">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Go to slide ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setIndex(idx);
                        }}
                        className="group/seg flex-1 py-2 cursor-pointer"
                      >
                        <span
                          className={`block h-[2px] rounded-full transition-all duration-300 ${
                            idx === index
                              ? 'bg-[#C8A165]'
                              : 'bg-white/30 group-hover/seg:bg-white/60'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {slides.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPlaying((p) => !p);
                    }}
                    aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/40 hover:bg-black/65 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous hero slide"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white text-[#1A1A1A] flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next hero slide"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/90 hover:bg-white text-[#1A1A1A] flex items-center justify-center shadow-sm transition-transform hover:scale-105 cursor-pointer"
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
