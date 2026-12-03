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
import { DEFAULT_SITE_SETTINGS } from '../data/catalog.ts';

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
  const address = siteSettings.address || 'House-39 Natun Bharalia, Keraniganj, Dhaka - 1312';
  const email = siteSettings.email || 'khushboo001perfume@gmail.com';
  const phoneDisplay = siteSettings.phoneDisplay || siteSettings.whatsappNumber || '01410040796';
  const waHref = formatWaLink(siteSettings.whatsappNumber || phoneDisplay);

  const insideFee = siteSettings.insideDhakaDeliveryFee ?? 60;
  const outsideFee = siteSettings.outsideDhakaDeliveryFee ?? 120;
  const freeThreshold = siteSettings.freeDeliveryThreshold ?? 2500;

  // Inquiry form state (used on /help-and-contact)
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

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
      kickerEn: 'Customer Care & Assurance',
      kickerBn: 'কাস্টমার কেয়ার ও নিশ্চয়তা',
      titleEn: 'Refund & Exchange Policy',
      titleBn: 'রিফান্ড ও এক্সচেঞ্জ নীতি',
      subtitleEn:
        'Transparent protection for transit damage, leaking flacons, or incorrect deliveries across Bangladesh.',
      subtitleBn:
        'সারা বাংলাদেশে ডেলিভারির সময় বোতল ক্ষতিগ্রস্ত হলে, লিক হলে বা ভুল পণ্য গেলে স্বচ্ছ সমাধান।',
    },
    '/privacy-policy': {
      kickerEn: 'Trust & Data Stewardship',
      kickerBn: 'তথ্যের সুরক্ষা ও গোপনীয়তা',
      titleEn: 'Privacy Policy',
      titleBn: 'গোপনীয়তা নীতি',
      subtitleEn:
        'How Khushboo safeguards your contact and delivery details strictly for order fulfillment and official invoicing.',
      subtitleBn:
        'অর্ডার প্রসেসিং এবং অফিসিয়াল ইনভয়েসের জন্য আপনার তথ্য কীভাবে নিরাপদে সংরক্ষণ করা হয়।',
    },
    '/terms-and-conditions': {
      kickerEn: 'Storefront Guidelines',
      kickerBn: 'স্টোরফ্রন্ট নির্দেশিকা',
      titleEn: 'Terms & Conditions',
      titleBn: 'শর্তাবলী',
      subtitleEn:
        'Cash on Delivery verification, nationwide courier timelines, pure oil authenticity, and pricing in BDT (৳).',
      subtitleBn:
        'ক্যাশ অন ডেলিভারি যাচাই, ডেলিভারি সময়সীমা, খাঁটি সুবাসের নিশ্চয়তা এবং টাকা (৳) মূল্য নির্ধারণ।',
    },
    '/help-and-contact': {
      kickerEn: 'Fragrance Concierge & Studio',
      kickerBn: 'কাস্টমার সাপোর্ট ও স্টুডিও',
      titleEn: 'Help & Contact',
      titleBn: 'সহায়তা ও যোগাযোগ',
      subtitleEn:
        'Reach our Dhaka fragrance studio directly for scent recommendations, order assistance, or batch inquiries.',
      subtitleBn:
        'সুবাস পরামর্শ, অর্ডার সহায়তা বা যেকোনো প্রশ্নের জন্য সরাসরি আমাদের ঢাকা স্টুডিওতে যোগাযোগ করুন।',
    },
  };

  const meta = metaByPage[page];

  return (
    <div className="bg-white min-h-[75vh]">
      {/* Warm Editorial Cream Header Band */}
      <section className="bg-[#F5EFE6] border-b border-[#121212]/10 py-10 sm:py-14 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1100px] mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#121212]/75 hover:text-[#121212] cursor-pointer"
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
                        ? 'bg-[#0D2B22] text-[#EAD8C8]'
                        : 'bg-white/80 text-[#121212]/75 hover:bg-white hover:text-[#121212] border border-[#121212]/10'
                    }`}
                  >
                    {lang === 'en' ? item.labelEn : item.labelBn}
                  </a>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] uppercase tracking-[0.22em] text-[#0D2B22] font-semibold mb-2">
            {lang === 'en' ? meta.kickerEn : meta.kickerBn}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-[#121212] mb-3">
            {lang === 'en' ? meta.titleEn : meta.titleBn}
          </h1>
          <p className="text-sm sm:text-base text-[#121212]/70 max-w-2xl leading-relaxed">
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
                <div className="p-6 sm:p-7 rounded-2xl bg-[#0D2B22] text-white space-y-3">
                  <div className="w-10 h-10 rounded-full bg-white/10 text-[#C8A464] flex items-center justify-center">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-white">
                    {lang === 'en'
                      ? '24–48 Hour Damage & Wrong-Item Replacement'
                      : '২৪–৪৮ ঘণ্টার মধ্যে ফ্রি রিপ্লেসমেন্ট বা রিফান্ড'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#EAD8C8]/90 leading-relaxed">
                    {lang === 'en'
                      ? 'If your Khushboo parcel arrives with a broken or leaking bottle, defective atomizer, or an incorrect fragrance/volume, notify us within 24–48 hours of delivery with a clear unboxing photo or short video. You will receive a complimentary replacement or a 100% full refund.'
                      : 'ডেলিভারির পর বোতল ভেঙে গেলে, লিক করলে, স্প্রে কাজ না করলে কিংবা ভুল সুবাস বা পরিমাপ পেলে ডেলিভারির ২৪–৪৮ ঘণ্টার মধ্যে আনবক্সিং ছবি বা ভিডিওসহ আমাদের জানান। কোনো অতিরিক্ত চার্জ ছাড়াই ফ্রি রিপ্লেসমেন্ট অথবা সম্পূর্ণ টাকা ফেরত দেওয়া হবে।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 rounded-2xl bg-[#F5EFE6] border border-[#121212]/10 space-y-3">
                  <div className="w-10 h-10 rounded-full bg-[#121212]/8 text-[#0D2B22] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#121212]">
                    {lang === 'en'
                      ? 'Hygiene & Seal Integrity Standard'
                      : 'হাইজিন ও সিল সুরক্ষা নীতি'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'For strict hygiene and purity assurance, perfume and attar bottles whose outer seal has been opened, sprayed, or used cannot be returned or exchanged for a change of mind.'
                      : 'হাইজিন ও সুবাসের বিশুদ্ধতা রক্ষার স্বার্থে যেসব পারফিউম বা আতরের সিল খোলা হয়েছে, স্প্রে করা হয়েছে বা ব্যবহৃত হয়েছে—সেগুলো কেবল পছন্দের পরিবর্তনের কারণে ফেরত বা পরিবর্তনযোগ্য নয়।'}
                  </p>
                </div>
              </div>

              {/* Detailed Guidelines */}
              <div className="rounded-2xl border border-[#121212]/10 bg-white divide-y divide-[#121212]/10">
                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '1. Required Proof for Damage or Leakage' : '১. ক্ষতিগ্রস্ত বা লিক হওয়া পণ্যের প্রমাণ'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Please capture a clear photo or uninterrupted unboxing video immediately upon receiving your package showing the shipping label and the bottle condition. Send this along with your Order Number (e.g., #KHB-1042) via WhatsApp or email within 48 hours.'
                      : 'পার্সেল হাতে পাওয়ার পরপরই শিপিং লেবেল ও বোতলের অবস্থা স্পষ্ট দেখা যায় এমন ছবি বা আনবক্সিং ভিডিও ধারণ করুন। ডেলিভারির ৪৮ ঘণ্টার মধ্যে আপনার অর্ডার নম্বরসহ (যেমন #KHB-1042) হোয়াটসঅ্যাপ বা ইমেইলে পাঠিয়ে দিন।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '2. Refund Processing Timeline' : '২. রিফান্ড প্রসেসিং সময়সীমা'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Approved replacements are dispatched within 1 business day at zero extra delivery cost. If you opt for a refund instead, the full invoice amount (in BDT ৳) is transferred via bKash, Nagad, or bank transfer within 2–3 business days after verification.'
                      : 'রিপ্লেসমেন্ট অনুমোদিত হলে ১ কার্যদিবসের মধ্যে কোনো ডেলিভারি চার্জ ছাড়াই নতুন পণ্য পাঠানো হয়। আর টাকা ফেরত নিতে চাইলে যাচাই শেষে ২–৩ কার্যদিবসের মধ্যে বিকাশ, নগদ বা ব্যাংক ট্রান্সফারের মাধ্যমে সম্পূর্ণ মূল্য (৳) পরিশোধ করা হয়।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F5EFE6]/45 rounded-b-2xl">
                  <div>
                    <p className="text-sm font-semibold text-[#121212]">
                      {lang === 'en' ? 'Need to submit a return or exchange claim?' : 'রিফান্ড বা রিপ্লেসমেন্টের জন্য আবেদন করতে চান?'}
                    </p>
                    <p className="text-xs text-[#121212]/65">
                      {lang === 'en'
                        ? `Message WhatsApp ${phoneDisplay} or email ${email} with your Order ID.`
                        : `আপনার অর্ডার আইডিসহ হোয়াটসঅ্যাপ (${phoneDisplay}) অথবা ইমেইলে (${email}) যোগাযোগ করুন।`}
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
                <div className="p-6 rounded-2xl bg-[#F5EFE6] border border-[#121212]/10 space-y-2.5">
                  <Lock className="w-5 h-5 text-[#0D2B22]" />
                  <h2 className="font-editorial text-xl font-semibold text-[#121212]">
                    {lang === 'en' ? 'Purpose-Limited Data' : 'শুধুমাত্র অর্ডারের জন্য তথ্য'}
                  </h2>
                  <p className="text-xs text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'We collect only your Name, Phone Number, Delivery Address, and optional Email to process Cash on Delivery orders, issue invoices, and coordinate delivery.'
                      : 'ক্যাশ অন ডেলিভারি অর্ডার নিশ্চিত করা, অফিসিয়াল ইনভয়েস তৈরি ও ডেলিভারি সমন্বয়ের জন্য কেবল আপনার নাম, মোবাইল নম্বর, ঠিকানা ও ঐচ্ছিক ইমেইল সংগ্রহ করা হয়।'}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-[#0D2B22] text-white space-y-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#C8A464]" />
                  <h2 className="font-editorial text-xl font-semibold text-white">
                    {lang === 'en' ? 'Zero Third-Party Selling' : 'তৃতীয় পক্ষের কাছে বিক্রি নয়'}
                  </h2>
                  <p className="text-xs text-[#EAD8C8]/90 leading-relaxed">
                    {lang === 'en'
                      ? 'Khushboo never sells, rents, or trades customer contact details or order histories to external marketing agencies or data brokers.'
                      : 'খুশবু কখনোই কোনো মার্কেটিং সংস্থা বা তৃতীয় পক্ষের কাছে গ্রাহকের ব্যক্তিগত তথ্য বিক্রি, ভাড়া বা বিনিময় করে না।'}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-[#F5EFE6] border border-[#121212]/10 space-y-2.5">
                  <FileText className="w-5 h-5 text-[#0D2B22]" />
                  <h2 className="font-editorial text-xl font-semibold text-[#121212]">
                    {lang === 'en' ? 'Order & Invoice Access' : 'অর্ডার ও ইনভয়েস সংরক্ষণ'}
                  </h2>
                  <p className="text-xs text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Signed-in customers can view their past orders, saved delivery addresses, and downloadable invoices anytime from their Profile.'
                      : 'লগইন করা গ্রাহকরা তাদের প্রোফাইল থেকে যেকোনো সময় পূর্ববর্তী অর্ডার, সংরক্ষিত ঠিকানা ও অফিসিয়াল ইনভয়েস দেখতে পারবেন।'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#121212]/10 bg-white divide-y divide-[#121212]/10">
                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '1. Information We Collect' : '১. আমরা যে তথ্যগুলো সংগ্রহ করি'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'When you place an order, create a Khushboo account, or submit a support message, we collect your Full Name, Phone Number, Delivery Street Address & City/District, and Email Address. Passwords are stored using cryptographic salted hashing and are never stored in plain text.'
                      : 'অর্ডার করার সময়, অ্যাকাউন্ট তৈরি করলে বা সাপোর্ট মেসেজ পাঠালে আপনার নাম, ফোন নম্বর, ডেলিভারি ঠিকানা ও জেলা এবং ইমেইল সংগ্রহ করা হয়। অ্যাকাউন্টের পাসওয়ার্ড শক্তিশালী এনক্রিপশনের মাধ্যমে সুরক্ষিত থাকে।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '2. How Your Information Is Used' : '২. তথ্যের ব্যবহার'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Your details are used strictly to verify Cash on Delivery (COD) orders, generate your official Khushboo tax/retail invoice (#INV-KHB-...), share essential parcel handoff information with our delivery riders or nationwide courier partner, and send order status updates.'
                      : 'আপনার তথ্য শুধুমাত্র ক্যাশ অন ডেলিভারি (COD) অর্ডার যাচাই, অফিসিয়াল ইনভয়েস তৈরি, কুরিয়ারের মাধ্যমে আপনার ঠিকানায় পার্সেল পৌঁছানো এবং ডেলিভারি আপডেট জানানোর কাজে ব্যবহৃত হয়।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '3. Data Removal & Privacy Inquiries' : '৩. তথ্য সংশোধন বা মুছে ফেলার অনুরোধ'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? `You may request updates or deletion of your saved account information anytime by emailing ${email} or reaching us on WhatsApp at ${phoneDisplay}.`
                      : `আপনার সংরক্ষিত তথ্য সংশোধন বা মুছে ফেলার জন্য যেকোনো সময় ${email} ইমেইলে অথবা ${phoneDisplay} নম্বরে যোগাযোগ করতে পারেন।`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {page === '/terms-and-conditions' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-6 rounded-2xl bg-[#0D2B22] text-white space-y-2.5">
                  <Truck className="w-5 h-5 text-[#C8A464]" />
                  <h2 className="font-editorial text-xl font-semibold text-white">
                    {lang === 'en' ? 'Nationwide Delivery Window' : 'সারাদেশে ডেলিভারি সময়সীমা'}
                  </h2>
                  <p className="text-xs text-[#EAD8C8]/90 leading-relaxed">
                    {lang === 'en'
                      ? `1–2 business days inside Dhaka (৳${insideFee}) and 2–4 business days outside Dhaka (৳${outsideFee}). Complimentary delivery on orders ৳${freeThreshold.toLocaleString('en-US')}+ or qualifying items.`
                      : `ঢাকার ভেতরে ১–২ কার্যদিবস (৳${insideFee}) এবং ঢাকার বাইরে ২–৪ কার্যদিবস (৳${outsideFee})। ৳${freeThreshold.toLocaleString('en-US')}+ অর্ডারে ফ্রি ডেলিভারি।`}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-[#F5EFE6] border border-[#121212]/10 space-y-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#0D2B22]" />
                  <h2 className="font-editorial text-xl font-semibold text-[#121212]">
                    {lang === 'en' ? '100% Pure Oils & Authenticity' : '১০০% খাঁটি সুবাসের নিশ্চয়তা'}
                  </h2>
                  <p className="text-xs text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Every Eau de Parfum, concentrated perfume oil, and royal attar is guaranteed 100% authentic, alcohol-free where specified, and sourced from trusted houses.'
                      : 'খুশবুর প্রতিটি পারফিউম ও রয়্যাল আতর ১০০% খাঁটি ও প্রিমিয়াম মানের; আতর কালেকশন সম্পূর্ণ অ্যালকোহল-মুক্ত।'}
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-[#F5EFE6] border border-[#121212]/10 space-y-2.5">
                  <Clock className="w-5 h-5 text-[#0D2B22]" />
                  <h2 className="font-editorial text-xl font-semibold text-[#121212]">
                    {lang === 'en' ? 'Transparent BDT (৳) Pricing' : 'টাকা (৳) মূল্য ও ক্যাশ অন ডেলিভারি'}
                  </h2>
                  <p className="text-xs text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'All bottle variant prices are listed clearly in Bangladeshi Taka (BDT ৳) with no hidden charges at doorstep delivery.'
                      : 'প্রতিটি ভ্যারিয়েন্টের মূল্য বাংলাদেশী টাকা (BDT ৳)-এ স্পষ্টভাবে উল্লেখ থাকে; কোনো গোপন চার্জ নেই।'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#121212]/10 bg-white divide-y divide-[#121212]/10">
                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '1. Cash on Delivery (COD) Verification' : '১. ক্যাশ অন ডেলিভারি (COD) অর্ডার যাচাই'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Khushboo offers nationwide Cash on Delivery (as well as bKash and Nagad options). To avoid failed deliveries, our support team may place a brief confirmation call or SMS/WhatsApp check to verify your phone number and address before dispatching high-value or outside-Dhaka parcels.'
                      : 'খুশবু সারাদেশে ক্যাশ অন ডেলিভারি (এবং বিকাশ/নগদ) সুবিধা প্রদান করে। সঠিক ডেলিভারি নিশ্চিত করতে ঢাকার বাইরের বা বড় অর্ডারের ক্ষেত্রে ডিসপ্যাচের আগে ফোনে বা হোয়াটসঅ্যাপে সংক্ষিপ্ত যাচাই করা হতে পারে।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '2. Delivery Timelines Across Bangladesh' : '২. ডেলিভারি সময়সীমা'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'Confirmed orders are typically dispatched the same day or next morning. Estimated arrival is 1–2 working days within Dhaka Metropolitan areas and 2–4 working days across all other districts of Bangladesh. National holidays or severe weather may slightly extend courier transit.'
                      : 'নিশ্চিতকৃত অর্ডার সাধারণত একই দিন বা পরদিন সকালে ডিসপ্যাচ করা হয়। ঢাকার মধ্যে ১–২ কর্মদিবস এবং সারাদেশের অন্যান্য জেলায় ২–৪ কর্মদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়।'}
                  </p>
                </div>

                <div className="p-6 sm:p-7 space-y-2">
                  <h3 className="text-base font-semibold text-[#121212]">
                    {lang === 'en' ? '3. Authenticity & Product Representation' : '৩. পণ্যের গুণগত মান ও মূল্য'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#121212]/75 leading-relaxed">
                    {lang === 'en'
                      ? 'All Khushboo creations and attars are crafted from pure fragrance oils and audited batches. Prices displayed in BDT (৳) reflect current bottle stock and active promotional discounts, which are locked cleanly at the moment your order is confirmed.'
                      : 'খুশবুর সব সুবাস আসল পারফিউম অয়েল ও নির্ধারিত মানদণ্ড অনুযায়ী প্রস্তুতকৃত। অর্ডার কনফার্ম করার মুহূর্তের মূল্য (BDT ৳) ও অফার আপনার ইনভয়েসে স্থায়ীভাবে প্রযোজ্য থাকে।'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {page === '/help-and-contact' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
              {/* Left: Official Support Details */}
              <div className="lg:col-span-5 rounded-3xl bg-[#0D2B22] text-white p-6 sm:p-8 space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8A464] font-semibold mb-1.5">
                    {lang === 'en' ? 'Official Customer Support' : 'অফিসিয়াল কাস্টমার সাপোর্ট'}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                    {lang === 'en' ? 'Khushboo Fragrance Studio' : 'খুশবু ফ্র্যাগ্রেন্স স্টুডিও'}
                  </h2>
                  <p className="text-xs text-[#EAD8C8]/80 mt-2 leading-relaxed">
                    {lang === 'en'
                      ? 'Need help selecting a signature attar, tracking your parcel, or resolving a delivery concern? Reach us directly below.'
                      : 'সঠিক আতর বা পারফিউম বাছাই, অর্ডার ট্র্যাকিং বা ডেলিভারি সংক্রান্ত যেকোনো সহায়তার জন্য সরাসরি যোগাযোগ করুন।'}
                  </p>
                </div>

                <div className="space-y-4 pt-2 border-t border-white/12 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A464] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                        {lang === 'en' ? 'Studio Address' : 'ঠিকানা'}
                      </p>
                      <p className="text-[#EAD8C8] leading-relaxed mt-0.5">{address}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A464] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                        {lang === 'en' ? 'Official Email' : 'অফিসিয়াল ইমেইল'}
                      </p>
                      <a
                        href={`mailto:${email}`}
                        className="text-[#EAD8C8] hover:text-white underline-offset-4 hover:underline break-all mt-0.5 inline-block"
                      >
                        {email}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/10 text-[#C8A464] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-white/55 font-semibold">
                        {lang === 'en' ? 'WhatsApp & Phone' : 'হোয়াটসঅ্যাপ ও ফোন'}
                      </p>
                      <a
                        href={`tel:${phoneDisplay}`}
                        className="text-[#EAD8C8] hover:text-white tabular-nums mt-0.5 inline-block font-semibold"
                      >
                        {phoneDisplay}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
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
                </div>
              </div>

              {/* Right: Customer Inquiry / Message Form */}
              <div className="lg:col-span-7 rounded-3xl bg-[#F5EFE6]/70 border border-[#121212]/10 p-6 sm:p-8">
                <div className="mb-6">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#0D2B22] font-semibold mb-1">
                    {lang === 'en' ? 'Send a Direct Message' : 'সরাসরি বার্তা পাঠান'}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#121212]">
                    {lang === 'en' ? 'Customer Inquiry Form' : 'কাস্টমার সাপোর্ট ফর্ম'}
                  </h2>
                  <p className="text-xs text-[#121212]/65 mt-1">
                    {lang === 'en'
                      ? 'Your message goes directly to our Khushboo team for prompt follow-up.'
                      : 'আপনার বার্তা সরাসরি খুশবু টিমের কাছে পৌঁছাবে এবং দ্রুত উত্তর দেওয়া হবে।'}
                  </p>
                </div>

                {submittedRef ? (
                  <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#0D2B22]/20 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-[#0D2B22] text-[#EAD8C8] mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#121212]">
                      {lang === 'en' ? 'Message Received!' : 'বার্তা সফলভাবে পাঠানো হয়েছে!'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#121212]/70 max-w-md mx-auto leading-relaxed">
                      {lang === 'en'
                        ? `Thank you for contacting Khushboo. Your inquiry reference is ${submittedRef}. Our team will get back to you shortly via phone or WhatsApp.`
                        : `খুশবুর সাথে যোগাযোগ করার জন্য ধন্যবাদ। আপনার রেফারেন্স নম্বর ${submittedRef}। আমাদের টিম শীঘ্রই ফোন বা হোয়াটসঅ্যাপের মাধ্যমে যোগাযোগ করবে।`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="mt-2 h-9 px-5 rounded-full bg-[#121212] text-white text-xs font-semibold hover:bg-[#0D2B22] transition-colors cursor-pointer"
                    >
                      {lang === 'en' ? 'Send Another Inquiry' : 'আরেকটি বার্তা পাঠান'}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/75 mb-1.5">
                          {lang === 'en' ? 'Full Name *' : 'আপনার নাম *'}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={lang === 'en' ? 'e.g. Tariqul Islam' : 'যেমন: তারিকুল ইসলাম'}
                          className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#121212]/15 text-sm text-[#121212] focus:outline-none focus:border-[#0D2B22]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/75 mb-1.5">
                          {lang === 'en' ? 'Phone / WhatsApp *' : 'ফোন / হোয়াটসঅ্যাপ *'}
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#121212]/15 text-sm text-[#121212] focus:outline-none focus:border-[#0D2B22] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/75 mb-1.5">
                          {lang === 'en' ? 'Email (Optional)' : 'ইমেইল (ঐচ্ছিক)'}
                        </label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#121212]/15 text-sm text-[#121212] focus:outline-none focus:border-[#0D2B22]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#121212]/75 mb-1.5">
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
                          className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#121212]/15 text-sm text-[#121212] focus:outline-none focus:border-[#0D2B22]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#121212]/75 mb-1.5">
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
                        className="w-full p-3.5 rounded-xl bg-white border border-[#121212]/15 text-sm text-[#121212] focus:outline-none focus:border-[#0D2B22] resize-y"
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
                      className="h-11 px-6 rounded-full bg-[#121212] hover:bg-[#0D2B22] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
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
          )}
        </div>
      </section>
    </div>
  );
};
