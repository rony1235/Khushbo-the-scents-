import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type {
  AuthUser,
  Language,
  PolicyPageSlug,
  SiteSettings,
} from '../types/khushboo.ts';
import { DEFAULT_POLICY_PAGES, DEFAULT_SITE_SETTINGS } from '../data/catalog.ts';
import { SocialLinks } from './SocialLinks.tsx';

interface PolicyPagesProps {
  page: PolicyPageSlug;
  lang: Language;
  siteSettings?: SiteSettings;
  user?: AuthUser | null;
  onNavigate: (path: string) => void;
}

function formatWaLink(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return 'https://wa.me/8801410040796';
  if (digits.startsWith('880')) return `https://wa.me/${digits}`;
  if (digits.startsWith('0')) return `https://wa.me/88${digits}`;
  return `https://wa.me/${digits}`;
}

export const PolicyAndContactPage: React.FC<PolicyPagesProps> = ({
  page,
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  user,
  onNavigate,
}) => {
  const cms = siteSettings.policyPages || DEFAULT_POLICY_PAGES;
  const refund = cms.refundPolicy || DEFAULT_POLICY_PAGES.refundPolicy;
  const privacy = cms.privacyPolicy || DEFAULT_POLICY_PAGES.privacyPolicy;
  const terms = cms.termsConditions || DEFAULT_POLICY_PAGES.termsConditions;
  const help = cms.helpContact || DEFAULT_POLICY_PAGES.helpContact;

  const address =
    help.address || siteSettings.address || 'House-39 Natun Bharalia, Keraniganj, Dhaka - 1312';
  const email = help.email || siteSettings.email || 'khushboo001perfume@gmail.com';
  const phoneDisplay =
    help.phone || siteSettings.phoneDisplay || siteSettings.whatsappNumber || '01410040796';
  const businessHours =
    lang === 'en'
      ? help.businessHours || DEFAULT_POLICY_PAGES.helpContact.businessHours
      : help.businessHoursBn || help.businessHours || DEFAULT_POLICY_PAGES.helpContact.businessHoursBn;
  const waHref = formatWaLink(help.phone || siteSettings.whatsappNumber || phoneDisplay);

  // Inquiry form state (used on /help-and-contact)
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    () => help.faqs[0]?.id || null
  );

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || '');
      setPhone((prev) => prev || user.phone || '');
      setContactEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          email: contactEmail,
          subject,
          message,
        }),
      });
      const data = (await res.json()) as { inquiry?: { id: string }; error?: string };
      if (!res.ok || !data.inquiry) {
        setSubmitError(
          data.error ||
            (lang === 'en'
              ? 'Could not send your message. Please check all fields.'
              : 'বার্তা পাঠানো যায়নি। অনুগ্রহ করে তথ্যগুলো যাচাই করুন।')
        );
        return;
      }
      setSubmittedRef(data.inquiry.id);
      setSubject('');
      setMessage('');
    } catch {
      setSubmitError(
        lang === 'en'
          ? 'Network error. Please try again or reach us via WhatsApp.'
          : 'নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন অথবা হোয়াটসঅ্যাপে যোগাযোগ করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const navTabs: { slug: PolicyPageSlug; labelEn: string; labelBn: string }[] = [
    { slug: '/refund-policy', labelEn: 'Refund Policy', labelBn: 'রিফান্ড নীতি' },
    { slug: '/privacy-policy', labelEn: 'Privacy Policy', labelBn: 'গোপনীয়তা নীতি' },
    { slug: '/terms-and-conditions', labelEn: 'Terms & Conditions', labelBn: 'শর্তাবলী' },
    { slug: '/help-and-contact', labelEn: 'Help & Contact', labelBn: 'সহায়তা ও যোগাযোগ' },
  ];

  const metaByPage: Record<
    PolicyPageSlug,
    {
      kickerEn: string;
      kickerBn: string;
      titleEn: string;
      titleBn: string;
      subtitleEn: string;
      subtitleBn: string;
    }
  > = {
    '/refund-policy': {
      kickerEn: refund.eyebrow,
      kickerBn: refund.eyebrowBn || refund.eyebrow,
      titleEn: refund.title,
      titleBn: refund.titleBn || refund.title,
      subtitleEn: refund.subtitle,
      subtitleBn: refund.subtitleBn || refund.subtitle,
    },
    '/privacy-policy': {
      kickerEn: privacy.eyebrow,
      kickerBn: privacy.eyebrowBn || privacy.eyebrow,
      titleEn: privacy.title,
      titleBn: privacy.titleBn || privacy.title,
      subtitleEn: privacy.subtitle,
      subtitleBn: privacy.subtitleBn || privacy.subtitle,
    },
    '/terms-and-conditions': {
      kickerEn: terms.eyebrow,
      kickerBn: terms.eyebrowBn || terms.eyebrow,
      titleEn: terms.title,
      titleBn: terms.titleBn || terms.title,
      subtitleEn: terms.subtitle,
      subtitleBn: terms.subtitleBn || terms.subtitle,
    },
    '/help-and-contact': {
      kickerEn: help.eyebrow,
      kickerBn: help.eyebrowBn || help.eyebrow,
      titleEn: help.title,
      titleBn: help.titleBn || help.title,
      subtitleEn: help.subtitle,
      subtitleBn: help.subtitleBn || help.subtitle,
    },
  };

  const meta = metaByPage[page];

  const privacyCards =
    privacy.cards.length === 3 ? privacy.cards : DEFAULT_POLICY_PAGES.privacyPolicy.cards;
  const termsCards =
    terms.cards.length === 3 ? terms.cards : DEFAULT_POLICY_PAGES.termsConditions.cards;

  return (
    <div className="bg-white min-h-[75vh]">
      {/* Warm Editorial Cream Header Band */}
      <section className="bg-[#F7F1E8] border-b border-[#1A1A1A]/10 py-10 sm:py-14 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1100px] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#1A1A1A]/75 hover:text-[#1A1A1A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Back to Storefront' : 'স্টোরফ্রন্টে ফিরে যান'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {navTabs.map((item) => {
                const active = item.slug === page;
                return (
                  <a
                    key={item.slug}
                    href={item.slug}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.slug);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#211B17] text-[#FFF5E8]'
                        : 'bg-white/80 text-[#1A1A1A]/75 hover:bg-white hover:text-[#1A1A1A] border border-[#1A1A1A]/10'
                    }`}
                  >
                    {lang === 'en' ? item.labelEn : item.labelBn}
                  </a>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-[0.22em] text-[#211B17] font-semibold mb-2">
            {lang === 'en' ? meta.kickerEn : meta.kickerBn}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-[#1A1A1A] mb-3">
            {lang === 'en' ? meta.titleEn : meta.titleBn}
          </h1>
          <p className="text-sm sm:text-base text-[#1A1A1A]/70 max-w-2xl leading-relaxed">
            {lang === 'en' ? meta.subtitleEn : meta.subtitleBn}
          </p>
        </div>
      </section>

      {/* Main Content Body */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1100px] mx-auto">
          {page === '/refund-policy' && (
            <div className="space-y-6">
              {/* Highlight Callout Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-6 sm:p-7 rounded-2xl bg-[#211B17] text-white space-y-3">
                  <div className="w-10 h-10 rounded-full bg-white/10 text-[#C8A165] flex items-center justify-center">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-white">
                    {lang === 'en'
                      ? refund.leftCard.title
                      : refund.leftCard.titleBn || refund.leftCard.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#FFF5E8]/90 leading-relaxed whitespace-pre-line">
                    {lang === 'en'
                      ? refund.leftCard.description
                      : refund.leftCard.descriptionBn || refund.leftCard.description}
                  </p>
                </div>

                <div className="p-6 sm:p-7 rounded-2xl bg-[#F7F1E8] border border-[#1A1A1A]/10 space-y-3">
                  <div className="w-10 h-10 rounded-full bg-[#1A1A1A]/8 text-[#211B17] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#1A1A1A]">
                    {lang === 'en'
                      ? refund.rightCard.title
                      : refund.rightCard.titleBn || refund.rightCard.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#1A1A1A]/75 leading-relaxed whitespace-pre-line">
                    {lang === 'en'
                      ? refund.rightCard.description
                      : refund.rightCard.descriptionBn || refund.rightCard.description}
                  </p>
                </div>
              </div>

              {/* Detailed Guidelines */}
              <div className="rounded-2xl border border-[#1A1A1A]/10 bg-white divide-y divide-[#1A1A1A]/10">
                {refund.clauses.map((clause) => (
                  <div key={clause.id} className="p-6 sm:p-7 space-y-2">
                    <h3 className="text-base font-semibold text-[#1A1A1A]">
                      {lang === 'en' ? clause.title : clause.titleBn || clause.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1A1A1A]/75 leading-relaxed whitespace-pre-line">
                      {lang === 'en' ? clause.body : clause.bodyBn || clause.body}
                    </p>
                  </div>
                ))}

                <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F7F1E8]/45 rounded-b-2xl">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1A1A]">
                      {lang === 'en'
                        ? refund.ctaTitle
                        : refund.ctaTitleBn || refund.ctaTitle}
                    </p>
                    <p className="text-xs text-[#1A1A1A]/65 mt-0.5">
                      {lang === 'en'
                        ? refund.ctaSubtitle
                        : refund.ctaSubtitleBn || refund.ctaSubtitle}{' '}
                      <span className="tabular-nums font-medium text-[#1A1A1A]">
                        ({phoneDisplay} · {email})
                      </span>
                    </p>
                  </div>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-5 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{lang === 'en' ? 'Chat on WhatsApp' : 'হোয়াটসঅ্যাপে চ্যাট করুন'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {page === '/privacy-policy' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {privacyCards.map((card, idx) => {
                  const isDark = idx === 1;
                  const Icon = idx === 0 ? Lock : idx === 1 ? ShieldCheck : FileText;
                  return (
                    <div
                      key={`privacy-card-${idx}`}
                      className={`p-6 rounded-2xl space-y-2.5 ${
                        isDark
                          ? 'bg-[#211B17] text-white'
                          : 'bg-[#F7F1E8] border border-[#1A1A1A]/10'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 ${isDark ? 'text-[#C8A165]' : 'text-[#211B17]'}`}
                      />
                      <h2
                        className={`font-editorial text-xl font-semibold ${
                          isDark ? 'text-white' : 'text-[#1A1A1A]'
                        }`}
                      >
                        {lang === 'en' ? card.title : card.titleBn || card.title}
                      </h2>
                      <p
                        className={`text-xs leading-relaxed whitespace-pre-line ${
                          isDark ? 'text-[#FFF5E8]/90' : 'text-[#1A1A1A]/75'
                        }`}
                      >
                        {lang === 'en'
                          ? card.description
                          : card.descriptionBn || card.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#1A1A1A]/10 bg-white divide-y divide-[#1A1A1A]/10">
                {privacy.clauses.map((clause) => (
                  <div key={clause.id} className="p-6 sm:p-7 space-y-2">
                    <h3 className="text-base font-semibold text-[#1A1A1A]">
                      {lang === 'en' ? clause.title : clause.titleBn || clause.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1A1A1A]/75 leading-relaxed whitespace-pre-line">
                      {lang === 'en' ? clause.body : clause.bodyBn || clause.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {page === '/terms-and-conditions' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {termsCards.map((card, idx) => {
                  const isDark = idx === 0;
                  const Icon = idx === 0 ? Truck : idx === 1 ? ShieldCheck : Clock;
                  return (
                    <div
                      key={`terms-card-${idx}`}
                      className={`p-6 rounded-2xl space-y-2.5 ${
                        isDark
                          ? 'bg-[#211B17] text-white'
                          : 'bg-[#F7F1E8] border border-[#1A1A1A]/10'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 ${isDark ? 'text-[#C8A165]' : 'text-[#211B17]'}`}
                      />
                      <h2
                        className={`font-editorial text-xl font-semibold ${
                          isDark ? 'text-white' : 'text-[#1A1A1A]'
                        }`}
                      >
                        {lang === 'en' ? card.title : card.titleBn || card.title}
                      </h2>
                      <p
                        className={`text-xs leading-relaxed whitespace-pre-line ${
                          isDark ? 'text-[#FFF5E8]/90' : 'text-[#1A1A1A]/75'
                        }`}
                      >
                        {lang === 'en'
                          ? card.description
                          : card.descriptionBn || card.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#1A1A1A]/10 bg-white divide-y divide-[#1A1A1A]/10">
                {terms.clauses.map((clause) => (
                  <div key={clause.id} className="p-6 sm:p-7 space-y-2">
                    <h3 className="text-base font-semibold text-[#1A1A1A]">
                      {lang === 'en' ? clause.title : clause.titleBn || clause.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1A1A1A]/75 leading-relaxed whitespace-pre-line">
                      {lang === 'en' ? clause.body : clause.bodyBn || clause.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {page === '/help-and-contact' && (
            <div className="space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                {/* Left: Official Support Details */}
                <div className="lg:col-span-5 rounded-3xl bg-[#211B17] text-white p-6 sm:p-8 space-y-6">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-1.5">
                      {lang === 'en'
                        ? help.studioKicker
                        : help.studioKickerBn || help.studioKicker}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                      {lang === 'en'
                        ? help.studioHeading
                        : help.studioHeadingBn || help.studioHeading}
                    </h2>
                    <p className="text-xs text-[#FFF5E8]/80 mt-2 leading-relaxed whitespace-pre-line">
                      {lang === 'en'
                        ? help.studioIntro
                        : help.studioIntroBn || help.studioIntro}
                    </p>
                  </div>

                  <div className="space-y-4 pt-2 border-t border-white/12 text-xs sm:text-sm">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A165] flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                          {lang === 'en' ? 'Studio Address' : 'ঠিকানা'}
                        </p>
                        <p className="text-[#FFF5E8] leading-relaxed mt-0.5">{address}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A165] flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                          {lang === 'en' ? 'Official Email' : 'অফিসিয়াল ইমেইল'}
                        </p>
                        <a
                          href={`mailto:${email}`}
                          className="text-[#FFF5E8] hover:text-white underline-offset-4 hover:underline break-all mt-0.5 inline-block"
                        >
                          {email}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A165] flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                          {lang === 'en' ? 'WhatsApp & Phone' : 'হোয়াটসঅ্যাপ ও ফোন'}
                        </p>
                        <a
                          href={`tel:${phoneDisplay}`}
                          className="text-[#FFF5E8] hover:text-white tabular-nums mt-0.5 inline-block font-semibold"
                        >
                          {phoneDisplay}
                        </a>
                      </div>
                    </div>

                    {businessHours && (
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A165] flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                            {lang === 'en' ? 'Business Hours' : 'সার্ভিস সময়'}
                          </p>
                          <p className="text-[#FFF5E8] leading-relaxed mt-0.5">
                            {businessHours}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 space-y-5">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Chat on WhatsApp' : 'হোয়াটসঅ্যাপে চ্যাট করুন'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>

                    <div className="pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-[#C8A165] font-semibold">
                        {lang === 'en' ? 'Follow Khushboo' : 'সোশ্যাল মিডিয়া'}
                      </span>
                      <SocialLinks siteSettings={siteSettings} />
                    </div>
                  </div>
                </div>

                {/* Right: Customer Inquiry / Message Form */}
                <div className="lg:col-span-7 rounded-3xl bg-[#F7F1E8]/70 border border-[#1A1A1A]/10 p-6 sm:p-8">
                  <div className="mb-6">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#211B17] font-semibold mb-1">
                      {lang === 'en' ? 'Send a Direct Message' : 'সরাসরি বার্তা পাঠান'}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
                      {lang === 'en' ? 'Customer Inquiry Form' : 'কাস্টমার সাপোর্ট ফর্ম'}
                    </h2>
                    <p className="text-xs text-[#1A1A1A]/65 mt-1">
                      {lang === 'en'
                        ? 'Your message goes directly to our Khushboo team for prompt follow-up.'
                        : 'আপনার বার্তা সরাসরি খুশবু টিমের কাছে পৌঁছাবে এবং দ্রুত উত্তর দেওয়া হবে।'}
                    </p>
                  </div>

                  {submittedRef ? (
                    <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#211B17]/20 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-[#211B17] text-[#FFF5E8] mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h3 className="font-editorial text-2xl font-semibold text-[#1A1A1A]">
                        {lang === 'en' ? 'Message Received!' : 'বার্তা সফলভাবে পাঠানো হয়েছে!'}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#1A1A1A]/70 max-w-md mx-auto leading-relaxed">
                        {lang === 'en'
                          ? `Thank you for contacting Khushboo. Your inquiry reference is ${submittedRef}. Our team will get back to you shortly via phone or WhatsApp.`
                          : `খুশবুর সাথে যোগাযোগ করার জন্য ধন্যবাদ। আপনার রেফারেন্স নম্বর ${submittedRef}। আমাদের টিম শীঘ্রই ফোন বা হোয়াটসঅ্যাপের মাধ্যমে যোগাযোগ করবে।`}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSubmittedRef(null)}
                        className="mt-2 h-9 px-5 rounded-full bg-[#1A1A1A] text-white text-xs font-semibold hover:bg-[#211B17] transition-colors cursor-pointer"
                      >
                        {lang === 'en' ? 'Send Another Inquiry' : 'আরেকটি বার্তা পাঠান'}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleInquirySubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#1A1A1A]/75 mb-1.5">
                            {lang === 'en' ? 'Full Name *' : 'আপনার নাম *'}
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder={lang === 'en' ? 'e.g. Tariqul Islam' : 'যেমন: তারিকুল ইসলাম'}
                            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#1A1A1A]/15 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#211B17]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#1A1A1A]/75 mb-1.5">
                            {lang === 'en' ? 'Phone / WhatsApp *' : 'ফোন / হোয়াটসঅ্যাপ *'}
                          </label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="01XXXXXXXXX"
                            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#1A1A1A]/15 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#211B17] tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#1A1A1A]/75 mb-1.5">
                            {lang === 'en' ? 'Email (Optional)' : 'ইমেইল (ঐচ্ছিক)'}
                          </label>
                          <input
                            type="email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#1A1A1A]/15 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#211B17]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-[#1A1A1A]/75 mb-1.5">
                            {lang === 'en' ? 'Subject *' : 'বিষয় *'}
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder={
                              lang === 'en'
                                ? 'Order help, scent advice, return...'
                                : 'অর্ডার তথ্য, সুবাস পরামর্শ, রিটার্ন...'
                            }
                            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#1A1A1A]/15 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#211B17]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#1A1A1A]/75 mb-1.5">
                          {lang === 'en' ? 'Message *' : 'বিস্তারিত বার্তা *'}
                        </label>
                        <textarea
                          required
                          rows={4}
                          minLength={5}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder={
                            lang === 'en'
                              ? 'Share your question, Order Number (#KHB-...), or fragrance preference...'
                              : 'আপনার প্রশ্ন, অর্ডার নম্বর (#KHB-...) অথবা পছন্দের সুবাস সম্পর্কে লিখুন...'
                          }
                          className="w-full p-3.5 rounded-xl bg-white border border-[#1A1A1A]/15 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#211B17] resize-y"
                        />
                      </div>

                      {submitError && (
                        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700">
                          {submitError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="h-11 px-6 rounded-full bg-[#1A1A1A] hover:bg-[#211B17] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {submitting
                            ? lang === 'en'
                              ? 'Sending...'
                              : 'পাঠানো হচ্ছে...'
                            : lang === 'en'
                            ? 'Submit Message'
                            : 'বার্তা পাঠান'}
                        </span>
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Dynamic FAQ Section */}
              {help.faqs.length > 0 && (
                <div className="rounded-3xl border border-[#1A1A1A]/10 bg-white p-6 sm:p-8 space-y-5">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A165] font-semibold mb-1">
                      {lang === 'en' ? 'Quick Answers' : 'সচরাচর জিজ্ঞাসা'}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
                      {lang === 'en' ? 'Frequently Asked Questions' : 'সাধারণ প্রশ্নোত্তর'}
                    </h2>
                  </div>

                  <div className="divide-y divide-[#1A1A1A]/10 border-t border-[#1A1A1A]/10">
                    {help.faqs.map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div key={faq.id} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                            aria-expanded={isOpen}
                            className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                          >
                            <span className="text-sm sm:text-base font-semibold text-[#1A1A1A]">
                              {lang === 'en' ? faq.question : faq.questionBn || faq.question}
                            </span>
                            <span className="text-xs font-semibold text-[#C8A165] shrink-0">
                              {isOpen ? '−' : '+'}
                            </span>
                          </button>
                          {isOpen && (
                            <p className="mt-2.5 text-xs sm:text-sm text-[#1A1A1A]/75 leading-relaxed whitespace-pre-line">
                              {lang === 'en' ? faq.answer : faq.answerBn || faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
