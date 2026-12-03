import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  MessageCircle,
  Play,
  Quote,
  ShieldCheck,
  Star,
  Truck,
  Wind,
  X,
} from 'lucide-react';
import type {
  CampaignConfig,
  CategoryCard,
  Language,
  ProductCategory,
  SiteSettings,
  Testimonial,
  TestimonialsConfig,
} from '../types/khushboo.ts';
import { COPY } from '../i18n.ts';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TESTIMONIALS_META,
} from '../data/catalog.ts';
import { KhushbooLogo } from './KhushbooLogo.tsx';

interface TestimonialsProps {
  testimonials: Testimonial[];
  testimonialsMeta?: TestimonialsConfig;
  lang: Language;
  onInspectProduct: (productId: string) => void;
}

export const TestimonialsSection: React.FC<TestimonialsProps> = ({
  testimonials,
  testimonialsMeta = DEFAULT_TESTIMONIALS_META,
  lang,
  onInspectProduct,
}) => {
  const t = COPY[lang];
  const [storyOpen, setStoryOpen] = useState(false);

  const visibleTestimonials = testimonials.filter(
    (item) => item.status !== 'pending' && item.status !== 'rejected'
  );
  const featured =
    visibleTestimonials.find((x) => x.featured) || visibleTestimonials[0];
  const secondary = visibleTestimonials
    .filter((x) => x.id !== featured?.id)
    .slice(0, 2);

  return (
    <section className="bg-[#F5EFE6] py-10 sm:py-14 md:py-16 px-4 sm:px-6 lg:px-10 border-t border-[#121212]/8">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3 mb-7 sm:mb-9 pb-4 sm:pb-5 border-b border-[#121212]/10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#121212]/55 font-semibold mb-1.5 sm:mb-2">
              {t.testimonialsKicker}
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl md:text-4xl font-semibold text-[#121212]">
              {t.testimonialsTitle}
            </h2>
          </div>
          <p className="text-xs text-[#121212]/60">{t.testimonialsSub}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left: Large Lifestyle Video/Photo Preview Card */}
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-[#181B1F] h-[280px] sm:h-[360px] lg:h-auto lg:min-h-[440px] group">
            <img
              src={testimonialsMeta.lifestyleImage}
              alt={testimonialsMeta.spotlightTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              aria-label="Preview scent story"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/90 text-[#121212] hover:bg-white hover:scale-105 flex items-center justify-center shadow-lg transition-transform cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </button>

            <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onInspectProduct(testimonialsMeta.lifestyleProductId || 'space')}
                className="px-3.5 py-2 rounded-full bg-white/95 hover:bg-white text-[#121212] text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>
                  {lang === 'en'
                    ? testimonialsMeta.lifestyleCtaLabel
                    : testimonialsMeta.lifestyleCtaLabelBn}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-[11px] text-[#EAD8C8] border border-white/15 whitespace-nowrap">
                {lang === 'en'
                  ? testimonialsMeta.lifestyleReelLabel
                  : testimonialsMeta.lifestyleReelLabelBn}
              </span>
            </div>
          </div>

          {/* Right: Top Dark Charcoal Featured Card + Two Clean White Review Cards Below */}
          <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5">
            {featured && (
              <div className="rounded-2xl bg-[#1A1A1A] text-white p-5 sm:p-8 flex flex-col justify-between relative overflow-hidden">
                <Quote className="w-8 h-8 sm:w-10 sm:h-10 text-white/10 absolute top-5 right-5" aria-hidden="true" />
                <p className="text-base sm:text-xl leading-relaxed text-white/95 max-w-2xl mb-5 sm:mb-6">
                  {lang === 'en' ? featured.quote : featured.quoteBn || featured.quote}
                </p>
                <div className="pt-4 sm:pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white">{featured.author}</p>
                      {featured.rating && (
                        <span className="inline-flex items-center gap-0.5 text-[#D49B35]">
                          {Array.from({ length: featured.rating }).map((_, sIdx) => (
                            <Star key={sIdx} className="w-3 h-3 fill-current" />
                          ))}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-white/55">
                      {lang === 'en' ? featured.city : featured.cityBn || featured.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectProduct(featured.productId)}
                    className="inline-flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer"
                  >
                    <img
                      src={featured.productImage}
                      alt={featured.productName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover"
                    />
                    <span className="text-xs font-medium text-[#EAD8C8]">
                      {lang === 'en' ? featured.productName : featured.productNameBn || featured.productName}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 flex-1">
              {secondary.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white p-5 sm:p-6 border border-[#121212]/8 flex flex-col justify-between shadow-[0_4px_20px_rgba(18,18,18,0.03)]"
                >
                  <p className="text-sm sm:text-[15px] leading-relaxed text-[#121212]/90 mb-4 sm:mb-5">
                    {lang === 'en' ? item.quote : item.quoteBn || item.quote}
                  </p>
                  <div className="pt-3.5 sm:pt-4 border-t border-[#121212]/8 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-[#121212] truncate">{item.author}</p>
                        {item.rating && (
                          <span className="inline-flex items-center gap-0.5 text-[#D49B35] shrink-0">
                            <Star className="w-2.5 h-2.5 fill-current" />
                            <span className="text-[10px] font-semibold tabular-nums">{item.rating}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#121212]/55">
                        {lang === 'en' ? item.city : item.cityBn || item.city}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectProduct(item.productId)}
                      className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-lg bg-[#F5EFE6] hover:bg-[#EAD8C8] transition-colors cursor-pointer shrink-0"
                    >
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded object-cover"
                      />
                      <span className="text-[11px] font-medium text-[#121212] truncate max-w-[110px]">
                        {lang === 'en' ? item.productName : item.productNameBn || item.productName}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Story Preview Modal */}
      {storyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setStoryOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl overflow-hidden bg-[#121212] text-white shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setStoryOpen(false)}
              aria-label="Close story"
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="aspect-[4/4.2] relative">
              <img
                src={testimonialsMeta.lifestyleImage}
                alt={testimonialsMeta.spotlightTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-transparent to-transparent" />
            </div>
            <div className="p-6">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A464] mb-1">
                {lang === 'en' ? 'Collector Spotlight' : 'কালেক্টর স্পটলাইট'}
              </p>
              <h3 className="font-editorial text-2xl font-semibold mb-2">
                {lang === 'en' ? testimonialsMeta.spotlightTitle : testimonialsMeta.spotlightTitleBn}
              </h3>
              <p className="text-xs text-white/75 leading-relaxed mb-5">
                {lang === 'en'
                  ? testimonialsMeta.spotlightDescription
                  : testimonialsMeta.spotlightDescriptionBn}
              </p>
              <button
                type="button"
                onClick={() => {
                  setStoryOpen(false);
                  onInspectProduct(testimonialsMeta.lifestyleProductId || 'space');
                }}
                className="w-full h-10 rounded-full bg-[#EAD8C8] text-[#121212] text-xs font-semibold cursor-pointer"
              >
                {lang === 'en' ? testimonialsMeta.lifestyleCtaLabel : testimonialsMeta.lifestyleCtaLabelBn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const TrustBadgesSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const t = COPY[lang];
  const badges = [
    { icon: ShieldCheck, title: t.trust1Title, sub: t.trust1Sub },
    { icon: Wind, title: t.trust2Title, sub: t.trust2Sub },
    { icon: Award, title: t.trust3Title, sub: t.trust3Sub },
    { icon: Truck, title: t.trust4Title, sub: t.trust4Sub },
  ];

  return (
    <section className="bg-white py-10 sm:py-12 px-4 sm:px-6 lg:px-10 border-t border-[#121212]/8">
      <div className="max-w-[1400px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
        {badges.map(({ icon: Icon, title, sub }) => (
          <div key={title} className="flex flex-col items-center text-center px-1 sm:px-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#F5EFE6] text-[#0D2B22] flex items-center justify-center mb-2.5 sm:mb-3.5">
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="font-sans text-xs sm:text-sm font-semibold text-[#121212] mb-1 leading-snug">{title}</h3>
            <p className="text-[11px] sm:text-xs text-[#121212]/60 leading-relaxed max-w-[230px]">{sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export const NewsletterSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const t = COPY[lang];
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setMsg('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { subscribed?: boolean; error?: string };
      if (!res.ok) {
        setStatus('error');
        setMsg(data.error || 'Could not subscribe.');
        return;
      }
      setStatus('done');
      setMsg(t.subscribeSuccess);
      setEmail('');
    } catch {
      setStatus('error');
      setMsg('Network error. Please try again.');
    }
  };

  return (
    <section className="bg-[#EAD8C8] py-12 sm:py-14 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#121212]/60 font-semibold mb-2">
            {t.newsletterKicker}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#121212] mb-2">
            {t.newsletterTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#121212]/70 max-w-md">{t.newsletterSub}</p>
        </div>

        <div className="lg:col-span-6">
          <form onSubmit={handleSubmit} className="max-w-lg lg:ml-auto">
            <div className="flex items-center border-b border-[#121212]/35 focus-within:border-[#121212] pb-2 gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                aria-label={t.emailPlaceholder}
                className="flex-1 bg-transparent text-sm text-[#121212] placeholder:text-[#121212]/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                aria-label="Subscribe"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121212] hover:text-[#0D2B22] cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <span>{lang === 'en' ? 'Subscribe' : 'সাবস্ক্রাইব'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {msg && (
              <p
                className={`text-xs mt-2.5 flex items-center gap-1.5 ${
                  status === 'error' ? 'text-[#8E2424]' : 'text-[#0D2B22] font-medium'
                }`}
              >
                {status === 'done' && <Check className="w-3.5 h-3.5" />}
                <span>{msg}</span>
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
};

interface FooterProps {
  lang: Language;
  siteSettings?: SiteSettings;
  categories?: CategoryCard[];
  campaign?: CampaignConfig;
  campaigns?: CampaignConfig[];
  onSelectCategory: (cat: 'all' | ProductCategory) => void;
  onNavigate?: (path: string) => void;
  onOpenTrackOrder: () => void;
  onOpenAuth: () => void;
}

function formatWaLink(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return 'https://wa.me/8801410040796';
  if (digits.startsWith('880')) return `https://wa.me/${digits}`;
  if (digits.startsWith('0')) return `https://wa.me/88${digits}`;
  return `https://wa.me/${digits}`;
}

export const Footer: React.FC<FooterProps> = ({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  categories = DEFAULT_CATEGORIES,
  campaign,
  campaigns,
  onSelectCategory,
  onNavigate,
  onOpenTrackOrder,
  onOpenAuth,
}) => {
  const t = COPY[lang];
  const [waOpen, setWaOpen] = useState(false);
  const activeCampaigns = (campaigns && campaigns.length ? campaigns : campaign ? [campaign] : []).filter(
    (c) => c.enabled
  );

  const jumpToCategory = (cat: 'all' | ProductCategory) => {
    onSelectCategory(cat);
    if (onNavigate) onNavigate('/');
    window.setTimeout(() => {
      document.getElementById('all-fragrances')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  const waHref = formatWaLink(siteSettings.whatsappNumber);

  return (
    <footer className="bg-[#121212] text-white pt-12 sm:pt-14 pb-20 sm:pb-8 px-4 sm:px-6 lg:px-10 relative">
      <div className="max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/10">
          {/* Brand & Contact Info */}
          <div className="md:col-span-5 space-y-4">
            <KhushbooLogo className="h-10 sm:h-12 w-auto text-white" label={t.brand} />
            <p className="text-xs uppercase tracking-[0.18em] text-[#EAD8C8]/85">
              {lang === 'en' ? siteSettings.slogan : siteSettings.sloganBn}
            </p>
            <p className="text-xs text-white/60 leading-relaxed max-w-sm">
              {lang === 'en'
                ? 'Crafted with rich, long-lasting perfume oils and pure royal attars designed for everyday wear and special presence across Bangladesh.'
                : 'প্রতিদিনের ব্যবহার ও বিশেষ আয়োজনের জন্য সমৃদ্ধ, দীর্ঘস্থায়ী পারফিউম অয়েল এবং বিশুদ্ধ রয়্যাল আতর।'}
            </p>
            <div className="pt-2 space-y-1 text-xs text-white/70">
              <p>{siteSettings.address}</p>
              <p>{siteSettings.email}</p>
              <p className="tabular-nums">WhatsApp: {siteSettings.whatsappNumber}</p>
            </div>
          </div>

          {/* 3 Navigation Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            <div>
              <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#C8A464] font-semibold mb-4">
                {t.footerShop}
              </h4>
              <ul className="space-y-2.5 text-white/70">
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCategory('all')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t.navAll}
                  </button>
                </li>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => jumpToCategory(cat.id)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {lang === 'en' ? cat.label : cat.labelBn || cat.label}
                    </button>
                  </li>
                ))}
                {onNavigate &&
                  activeCampaigns.map((camp) => (
                    <li key={camp.id || camp.slug}>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/campaign/${camp.slug}`)}
                        className="text-[#C8A464] hover:text-white transition-colors cursor-pointer"
                      >
                        {lang === 'en' ? camp.navLabel : camp.navLabelBn || camp.navLabel}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div>
              <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#C8A464] font-semibold mb-4">
                {t.footerCare}
              </h4>
              <ul className="space-y-2.5 text-white/70">
                <li>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t.account}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {t.trackOrder}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setWaOpen(true)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Fragrance Concierge' : 'সুবাস পরামর্শ'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Delivery & Returns' : 'ডেলিভারি ও রিটার্ন'}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-[11px] uppercase tracking-[0.16em] text-[#C8A464] font-semibold mb-4">
                {t.footerCompany}
              </h4>
              <ul className="space-y-2.5 text-white/70">
                <li>
                  <a
                    href="/refund-policy"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('/refund-policy');
                      }
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Refund policy' : 'রিফান্ড নীতি'}
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('/privacy-policy');
                      }
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Privacy policy' : 'গোপনীয়তা নীতি'}
                  </a>
                </li>
                <li>
                  <a
                    href="/terms-and-conditions"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('/terms-and-conditions');
                      }
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Terms & conditions' : 'শর্তাবলী'}
                  </a>
                </li>
                <li>
                  <a
                    href="/help-and-contact"
                    onClick={(e) => {
                      if (onNavigate) {
                        e.preventDefault();
                        onNavigate('/help-and-contact');
                      }
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {lang === 'en' ? 'Help & contact' : 'সহায়তা ও যোগাযোগ'}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 pr-16 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-[11px] text-white/45">
          <p>© 2026 Khushboo Perfumes. All rights reserved.</p>
          <p>{lang === 'en' ? siteSettings.slogan : siteSettings.sloganBn}</p>
        </div>
      </div>

      {/* Floating Green WhatsApp Concierge Button */}
      <div className="fixed bottom-4 right-4 z-40">
        {waOpen && (
          <div className="mb-3 w-72 rounded-2xl bg-white text-[#121212] shadow-2xl border border-[#121212]/10 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold">Khushboo Concierge</p>
                  <p className="text-[10px] text-[#121212]/55">Dhaka Fragrance Studio</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWaOpen(false)}
                aria-label="Close WhatsApp concierge"
                className="text-[#121212]/50 hover:text-[#121212] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#121212]/75 leading-relaxed mb-3">
              {lang === 'en'
                ? `Need help picking between our Royal Attars and Signature Perfumes? Reach us directly on WhatsApp: ${siteSettings.whatsappNumber}.`
                : `আতর বা পারফিউম বাছাইয়ে সাহায্য প্রয়োজন? সরাসরি হোয়াটসঅ্যাপ করুন: ${siteSettings.whatsappNumber}।`}
            </p>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-9 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Chat on WhatsApp' : 'হোয়াটসঅ্যাপে চ্যাট করুন'}</span>
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={() => setWaOpen((v) => !v)}
          aria-label="WhatsApp Concierge"
          className="w-12 h-12 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white shadow-[0_10px_25px_rgba(37,211,102,0.38)] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      </div>
    </footer>
  );
};
