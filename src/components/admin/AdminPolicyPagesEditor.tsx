import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FileText,
  HelpCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  CategoryCard,
  Language,
  PolicyClause,
  PolicyFaqItem,
  PolicyHighlightCard,
  PolicyPagesConfig,
  SiteSettings,
} from '../../types/khushboo.ts';
import { DEFAULT_POLICY_PAGES } from '../../data/catalog.ts';

type PolicyTabKey = 'refundPolicy' | 'privacyPolicy' | 'termsConditions' | 'helpContact';

interface AdminPolicyPagesEditorProps {
  categories: CategoryCard[];
  settings: SiteSettings;
  adminToken: string;
  onUpdatedSettings: (nextSettings: SiteSettings) => void;
  onSaved: () => void;
}

function clonePolicyDefaults(): PolicyPagesConfig {
  return JSON.parse(JSON.stringify(DEFAULT_POLICY_PAGES)) as PolicyPagesConfig;
}

function hydratePolicyPages(raw?: PolicyPagesConfig): PolicyPagesConfig {
  const def = clonePolicyDefaults();
  if (!raw) return def;
  return {
    refundPolicy: {
      ...def.refundPolicy,
      ...raw.refundPolicy,
      leftCard: { ...def.refundPolicy.leftCard, ...raw.refundPolicy?.leftCard },
      rightCard: { ...def.refundPolicy.rightCard, ...raw.refundPolicy?.rightCard },
      clauses: Array.isArray(raw.refundPolicy?.clauses)
        ? raw.refundPolicy.clauses
        : def.refundPolicy.clauses,
    },
    privacyPolicy: {
      ...def.privacyPolicy,
      ...raw.privacyPolicy,
      cards:
        Array.isArray(raw.privacyPolicy?.cards) && raw.privacyPolicy.cards.length === 3
          ? raw.privacyPolicy.cards
          : def.privacyPolicy.cards,
      clauses: Array.isArray(raw.privacyPolicy?.clauses)
        ? raw.privacyPolicy.clauses
        : def.privacyPolicy.clauses,
    },
    termsConditions: {
      ...def.termsConditions,
      ...raw.termsConditions,
      cards:
        Array.isArray(raw.termsConditions?.cards) && raw.termsConditions.cards.length === 3
          ? raw.termsConditions.cards
          : def.termsConditions.cards,
      clauses: Array.isArray(raw.termsConditions?.clauses)
        ? raw.termsConditions.clauses
        : def.termsConditions.clauses,
    },
    helpContact: {
      ...def.helpContact,
      ...raw.helpContact,
      faqs: Array.isArray(raw.helpContact?.faqs)
        ? raw.helpContact.faqs
        : def.helpContact.faqs,
    },
  };
}

export const AdminPolicyPagesEditor: React.FC<AdminPolicyPagesEditorProps> = ({
  categories,
  settings,
  adminToken,
  onUpdatedSettings,
  onSaved,
}) => {
  const [activePage, setActivePage] = useState<PolicyTabKey>('refundPolicy');
  const [editorLang, setEditorLang] = useState<Language>('en');
  const [policyPages, setPolicyPages] = useState<PolicyPagesConfig>(() =>
    hydratePolicyPages(settings.policyPages)
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const pageTabs: { key: PolicyTabKey; label: string }[] = [
    { key: 'refundPolicy', label: 'Refund Policy' },
    { key: 'privacyPolicy', label: 'Privacy Policy' },
    { key: 'termsConditions', label: 'Terms & Conditions' },
    { key: 'helpContact', label: 'Help & Contact' },
  ];

  const handleSave = async () => {
    setSaving(true);
    setNotice('');
    setErrorMsg('');
    const nextSettings: SiteSettings = {
      ...settings,
      policyPages,
    };
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          categories,
          siteSettings: nextSettings,
        }),
      });
      const data = (await res.json()) as { siteSettings?: SiteSettings; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save policy page content.');
        return;
      }
      if (data.siteSettings) {
        onUpdatedSettings(data.siteSettings);
        setPolicyPages(hydratePolicyPages(data.siteSettings.policyPages));
      } else {
        onUpdatedSettings(nextSettings);
      }
      setNotice('Page content saved and synced to the storefront.');
      onSaved();
    } catch {
      setErrorMsg('Network error while saving page content.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetActiveTab = () => {
    const fresh = clonePolicyDefaults();
    setPolicyPages((prev) => ({
      ...prev,
      [activePage]: fresh[activePage],
    }));
    const label = pageTabs.find((t) => t.key === activePage)?.label || 'Page';
    setNotice(`Restored defaults for ${label}. Click "Save Page Content" to publish.`);
    setErrorMsg('');
  };

  const updateClauses = (
    pageKey: 'refundPolicy' | 'privacyPolicy' | 'termsConditions',
    nextClauses: PolicyClause[]
  ) => {
    setPolicyPages((prev) => ({
      ...prev,
      [pageKey]: {
        ...prev[pageKey],
        clauses: nextClauses,
      },
    }));
  };

  const renderClauseList = (
    pageKey: 'refundPolicy' | 'privacyPolicy' | 'termsConditions',
    clauses: PolicyClause[]
  ) => {
    const moveClause = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= clauses.length) return;
      const copy = [...clauses];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      updateClauses(pageKey, copy);
    };

    const addClause = () => {
      updateClauses(pageKey, [
        ...clauses,
        {
          id: `${pageKey}-clause-${Date.now()}`,
          title: `${clauses.length + 1}. New Section Title`,
          titleBn: `${clauses.length + 1}. নতুন ধারা`,
          body: 'Write the detailed policy terms here...',
          bodyBn: 'বিস্তারিত নীতিমালা এখানে লিখুন...',
        },
      ]);
    };

    return (
      <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Detailed Body Clauses ({clauses.length}) ·{' '}
              {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <p className="text-[11px] text-slate-400">
              Each clause renders as a clean bordered section below the highlight cards.
            </p>
          </div>
          <button
            type="button"
            onClick={addClause}
            className="h-8 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add Clause</span>
          </button>
        </div>

        <div className="space-y-3">
          {clauses.map((clause, idx) => (
            <div
              key={clause.id}
              className="p-3.5 rounded-xl bg-[#13171D] border border-white/10 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                  Clause #{idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveClause(idx, -1)}
                    aria-label="Move clause up"
                    className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === clauses.length - 1}
                    onClick={() => moveClause(idx, 1)}
                    aria-label="Move clause down"
                    className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateClauses(
                        pageKey,
                        clauses.filter((c) => c.id !== clause.id)
                      )
                    }
                    aria-label="Delete clause"
                    className="w-7 h-7 rounded hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Clause Heading ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={editorLang === 'en' ? clause.title : clause.titleBn}
                  onChange={(e) => {
                    const next = [...clauses];
                    next[idx] =
                      editorLang === 'en'
                        ? { ...clause, title: e.target.value }
                        : { ...clause, titleBn: e.target.value };
                    updateClauses(pageKey, next);
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Clause Body Text ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <textarea
                  rows={3}
                  value={editorLang === 'en' ? clause.body : clause.bodyBn}
                  onChange={(e) => {
                    const next = [...clauses];
                    next[idx] =
                      editorLang === 'en'
                        ? { ...clause, body: e.target.value }
                        : { ...clause, bodyBn: e.target.value };
                    updateClauses(pageKey, next);
                  }}
                  className="w-full p-2.5 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464] resize-y"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCardEditor = (
    label: string,
    card: PolicyHighlightCard,
    onChangeCard: (patch: Partial<PolicyHighlightCard>) => void,
    tone: 'dark' | 'cream'
  ) => (
    <div className="p-3.5 rounded-xl bg-[#13171D] border border-white/10 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-white">{label}</span>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
            tone === 'dark'
              ? 'bg-[#211B17] text-[#C8A165] border border-white/15'
              : 'bg-[#F7F1E8] text-[#211B17]'
          }`}
        >
          {tone === 'dark' ? 'Dark Card' : 'Ivory Card'}
        </span>
      </div>
      <div>
        <label className="block text-[10px] text-slate-400 mb-1">
          Card Title ({editorLang === 'en' ? 'EN' : 'BN'})
        </label>
        <input
          type="text"
          value={editorLang === 'en' ? card.title : card.titleBn}
          onChange={(e) =>
            onChangeCard(
              editorLang === 'en'
                ? { title: e.target.value }
                : { titleBn: e.target.value }
            )
          }
          className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464]"
        />
      </div>
      <div>
        <label className="block text-[10px] text-slate-400 mb-1">
          Card Description ({editorLang === 'en' ? 'EN' : 'BN'})
        </label>
        <textarea
          rows={3}
          value={editorLang === 'en' ? card.description : card.descriptionBn}
          onChange={(e) =>
            onChangeCard(
              editorLang === 'en'
                ? { description: e.target.value }
                : { descriptionBn: e.target.value }
            )
          }
          className="w-full p-2.5 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C8A464] resize-y"
        />
      </div>
    </div>
  );

  return (
    <div className="p-5 rounded-2xl bg-[#13171D] border border-white/10 space-y-5">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#C8A464]" />
            <span>Policy &amp; Contact Pages CMS</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Edit all copy across Refund Policy, Privacy Policy, Terms &amp; Conditions, and Help &amp; Contact in both English and Bangla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* EN / বাংলা Toggle */}
          <div className="inline-flex rounded-xl bg-[#0B0E11] border border-white/10 p-0.5">
            <button
              type="button"
              onClick={() => setEditorLang('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                editorLang === 'en'
                  ? 'bg-[#C8A464] text-[#121212]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setEditorLang('bn')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                editorLang === 'bn'
                  ? 'bg-[#C8A464] text-[#121212]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetActiveTab}
            disabled={saving}
            className="h-9 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="h-9 px-5 rounded-xl bg-[#C8A464] hover:bg-[#d8b678] text-[#121212] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Page Content'}</span>
          </button>
        </div>
      </div>

      {/* 4-Pill Page Switcher + Status Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#0B0E11] border border-white/10">
          {pageTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActivePage(tab.key);
                setNotice('');
                setErrorMsg('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activePage === tab.key
                  ? 'bg-[#0D2B22] text-[#EAD8C8] border border-[#C8A464]/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs">
          {errorMsg && <span className="text-red-400">{errorMsg}</span>}
          {notice && (
            <span className="text-emerald-300 inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              {notice}
            </span>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* TAB 1: REFUND POLICY                                               */}
      {/* ================================================================== */}
      {activePage === 'refundPolicy' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Hero Banner · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Eyebrow ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.refundPolicy.eyebrow
                      : policyPages.refundPolicy.eyebrowBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      refundPolicy: {
                        ...prev.refundPolicy,
                        [editorLang === 'en' ? 'eyebrow' : 'eyebrowBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Title ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.refundPolicy.title
                      : policyPages.refundPolicy.titleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      refundPolicy: {
                        ...prev.refundPolicy,
                        [editorLang === 'en' ? 'title' : 'titleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Hero Subtitle ({editorLang === 'en' ? 'EN' : 'BN'})
              </label>
              <textarea
                rows={2}
                value={
                  editorLang === 'en'
                    ? policyPages.refundPolicy.subtitle
                    : policyPages.refundPolicy.subtitleBn
                }
                onChange={(e) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    refundPolicy: {
                      ...prev.refundPolicy,
                      [editorLang === 'en' ? 'subtitle' : 'subtitleBn']: e.target.value,
                    },
                  }))
                }
                className="w-full p-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Highlight Cards · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {renderCardEditor(
                'Left Highlight Card',
                policyPages.refundPolicy.leftCard,
                (patch) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    refundPolicy: {
                      ...prev.refundPolicy,
                      leftCard: { ...prev.refundPolicy.leftCard, ...patch },
                    },
                  })),
                'dark'
              )}
              {renderCardEditor(
                'Right Highlight Card',
                policyPages.refundPolicy.rightCard,
                (patch) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    refundPolicy: {
                      ...prev.refundPolicy,
                      rightCard: { ...prev.refundPolicy.rightCard, ...patch },
                    },
                  })),
                'cream'
              )}
            </div>
          </div>

          {renderClauseList('refundPolicy', policyPages.refundPolicy.clauses)}

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Bottom WhatsApp Callout · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  CTA Heading ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.refundPolicy.ctaTitle
                      : policyPages.refundPolicy.ctaTitleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      refundPolicy: {
                        ...prev.refundPolicy,
                        [editorLang === 'en' ? 'ctaTitle' : 'ctaTitleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  CTA Subtext ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.refundPolicy.ctaSubtitle
                      : policyPages.refundPolicy.ctaSubtitleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      refundPolicy: {
                        ...prev.refundPolicy,
                        [editorLang === 'en' ? 'ctaSubtitle' : 'ctaSubtitleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: PRIVACY POLICY                                              */}
      {/* ================================================================== */}
      {activePage === 'privacyPolicy' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Hero Banner · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Eyebrow ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.privacyPolicy.eyebrow
                      : policyPages.privacyPolicy.eyebrowBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      privacyPolicy: {
                        ...prev.privacyPolicy,
                        [editorLang === 'en' ? 'eyebrow' : 'eyebrowBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Title ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.privacyPolicy.title
                      : policyPages.privacyPolicy.titleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      privacyPolicy: {
                        ...prev.privacyPolicy,
                        [editorLang === 'en' ? 'title' : 'titleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Hero Subtitle ({editorLang === 'en' ? 'EN' : 'BN'})
              </label>
              <textarea
                rows={2}
                value={
                  editorLang === 'en'
                    ? policyPages.privacyPolicy.subtitle
                    : policyPages.privacyPolicy.subtitleBn
                }
                onChange={(e) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    privacyPolicy: {
                      ...prev.privacyPolicy,
                      [editorLang === 'en' ? 'subtitle' : 'subtitleBn']: e.target.value,
                    },
                  }))
                }
                className="w-full p-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Top Summary Cards (3 Columns) · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {policyPages.privacyPolicy.cards.map((card, idx) => (
                <React.Fragment key={`priv-card-${idx}`}>
                  {renderCardEditor(
                    `Card #${idx + 1}`,
                    card,
                    (patch) =>
                      setPolicyPages((prev) => {
                        const nextCards = [...prev.privacyPolicy.cards];
                        nextCards[idx] = { ...nextCards[idx], ...patch };
                        return {
                          ...prev,
                          privacyPolicy: { ...prev.privacyPolicy, cards: nextCards },
                        };
                      }),
                    idx === 1 ? 'dark' : 'cream'
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {renderClauseList('privacyPolicy', policyPages.privacyPolicy.clauses)}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 3: TERMS & CONDITIONS                                          */}
      {/* ================================================================== */}
      {activePage === 'termsConditions' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Hero Banner · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Eyebrow ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.termsConditions.eyebrow
                      : policyPages.termsConditions.eyebrowBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      termsConditions: {
                        ...prev.termsConditions,
                        [editorLang === 'en' ? 'eyebrow' : 'eyebrowBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Title ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.termsConditions.title
                      : policyPages.termsConditions.titleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      termsConditions: {
                        ...prev.termsConditions,
                        [editorLang === 'en' ? 'title' : 'titleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Hero Subtitle ({editorLang === 'en' ? 'EN' : 'BN'})
              </label>
              <textarea
                rows={2}
                value={
                  editorLang === 'en'
                    ? policyPages.termsConditions.subtitle
                    : policyPages.termsConditions.subtitleBn
                }
                onChange={(e) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    termsConditions: {
                      ...prev.termsConditions,
                      [editorLang === 'en' ? 'subtitle' : 'subtitleBn']: e.target.value,
                    },
                  }))
                }
                className="w-full p-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Top Summary Cards (3 Columns) · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {policyPages.termsConditions.cards.map((card, idx) => (
                <React.Fragment key={`terms-card-${idx}`}>
                  {renderCardEditor(
                    `Card #${idx + 1}`,
                    card,
                    (patch) =>
                      setPolicyPages((prev) => {
                        const nextCards = [...prev.termsConditions.cards];
                        nextCards[idx] = { ...nextCards[idx], ...patch };
                        return {
                          ...prev,
                          termsConditions: { ...prev.termsConditions, cards: nextCards },
                        };
                      }),
                    idx === 0 ? 'dark' : 'cream'
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {renderClauseList('termsConditions', policyPages.termsConditions.clauses)}
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 4: HELP & CONTACT + FAQS                                       */}
      {/* ================================================================== */}
      {activePage === 'helpContact' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Hero Banner · {editorLang === 'en' ? 'English' : 'বাংলা'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Eyebrow ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.helpContact.eyebrow
                      : policyPages.helpContact.eyebrowBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: {
                        ...prev.helpContact,
                        [editorLang === 'en' ? 'eyebrow' : 'eyebrowBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Hero Title ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.helpContact.title
                      : policyPages.helpContact.titleBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: {
                        ...prev.helpContact,
                        [editorLang === 'en' ? 'title' : 'titleBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Hero Subtitle ({editorLang === 'en' ? 'EN' : 'BN'})
              </label>
              <textarea
                rows={2}
                value={
                  editorLang === 'en'
                    ? policyPages.helpContact.subtitle
                    : policyPages.helpContact.subtitleBn
                }
                onChange={(e) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    helpContact: {
                      ...prev.helpContact,
                      [editorLang === 'en' ? 'subtitle' : 'subtitleBn']: e.target.value,
                    },
                  }))
                }
                className="w-full p-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464]">
              Studio Card Copy &amp; Storefront Contact Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Studio Card Kicker ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.helpContact.studioKicker
                      : policyPages.helpContact.studioKickerBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: {
                        ...prev.helpContact,
                        [editorLang === 'en' ? 'studioKicker' : 'studioKickerBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Studio Card Heading ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.helpContact.studioHeading
                      : policyPages.helpContact.studioHeadingBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: {
                        ...prev.helpContact,
                        [editorLang === 'en' ? 'studioHeading' : 'studioHeadingBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Studio Card Intro ({editorLang === 'en' ? 'EN' : 'BN'})
              </label>
              <textarea
                rows={2}
                value={
                  editorLang === 'en'
                    ? policyPages.helpContact.studioIntro
                    : policyPages.helpContact.studioIntroBn
                }
                onChange={(e) =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    helpContact: {
                      ...prev.helpContact,
                      [editorLang === 'en' ? 'studioIntro' : 'studioIntroBn']: e.target.value,
                    },
                  }))
                }
                className="w-full p-2.5 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Physical Address</label>
                <input
                  type="text"
                  value={policyPages.helpContact.address}
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: { ...prev.helpContact, address: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Support Email</label>
                <input
                  type="email"
                  value={policyPages.helpContact.email}
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: { ...prev.helpContact, email: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Phone / WhatsApp Number
                </label>
                <input
                  type="text"
                  value={policyPages.helpContact.phone}
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: { ...prev.helpContact, phone: e.target.value },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Business Hours ({editorLang === 'en' ? 'EN' : 'BN'})
                </label>
                <input
                  type="text"
                  value={
                    editorLang === 'en'
                      ? policyPages.helpContact.businessHours
                      : policyPages.helpContact.businessHoursBn
                  }
                  onChange={(e) =>
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: {
                        ...prev.helpContact,
                        [editorLang === 'en' ? 'businessHours' : 'businessHoursBn']: e.target.value,
                      },
                    }))
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#13171D] border border-white/10 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* FAQs Builder */}
          <div className="p-4 rounded-xl bg-[#0B0E11] border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#C8A464] flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>
                    Frequently Asked Questions ({policyPages.helpContact.faqs.length}) ·{' '}
                    {editorLang === 'en' ? 'English' : 'বাংলা'}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  Displayed cleanly below the studio support &amp; inquiry section on Help &amp; Contact.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPolicyPages((prev) => ({
                    ...prev,
                    helpContact: {
                      ...prev.helpContact,
                      faqs: [
                        ...prev.helpContact.faqs,
                        {
                          id: `faq-${Date.now()}`,
                          question: 'New customer question?',
                          questionBn: 'নতুন প্রশ্ন?',
                          answer: 'Helpful answer for your customers.',
                          answerBn: 'গ্রাহকদের জন্য সহায়ক উত্তর লিখুন।',
                        },
                      ],
                    },
                  }))
                }
                className="h-8 px-3 rounded-lg bg-[#0D2B22] hover:bg-[#143d31] text-[#EAD8C8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add FAQ</span>
              </button>
            </div>

            {policyPages.helpContact.faqs.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                No FAQs added yet. Click &ldquo;+ Add FAQ&rdquo; to create one.
              </p>
            ) : (
              <div className="space-y-3">
                {policyPages.helpContact.faqs.map((faq: PolicyFaqItem, idx) => {
                  const moveFaq = (dir: -1 | 1) => {
                    const target = idx + dir;
                    if (target < 0 || target >= policyPages.helpContact.faqs.length) return;
                    const copy = [...policyPages.helpContact.faqs];
                    const [picked] = copy.splice(idx, 1);
                    copy.splice(target, 0, picked);
                    setPolicyPages((prev) => ({
                      ...prev,
                      helpContact: { ...prev.helpContact, faqs: copy },
                    }));
                  };

                  return (
                    <div
                      key={faq.id}
                      className="p-3.5 rounded-xl bg-[#13171D] border border-white/10 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                          FAQ #{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveFaq(-1)}
                            aria-label="Move FAQ up"
                            className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === policyPages.helpContact.faqs.length - 1}
                            onClick={() => moveFaq(1)}
                            aria-label="Move FAQ down"
                            className="w-7 h-7 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPolicyPages((prev) => ({
                                ...prev,
                                helpContact: {
                                  ...prev.helpContact,
                                  faqs: prev.helpContact.faqs.filter((item) => item.id !== faq.id),
                                },
                              }))
                            }
                            aria-label="Delete FAQ"
                            className="w-7 h-7 rounded hover:bg-red-500/15 text-slate-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Question ({editorLang === 'en' ? 'EN' : 'BN'})
                        </label>
                        <input
                          type="text"
                          value={editorLang === 'en' ? faq.question : faq.questionBn}
                          onChange={(e) => {
                            const next = [...policyPages.helpContact.faqs];
                            next[idx] =
                              editorLang === 'en'
                                ? { ...faq, question: e.target.value }
                                : { ...faq, questionBn: e.target.value };
                            setPolicyPages((prev) => ({
                              ...prev,
                              helpContact: { ...prev.helpContact, faqs: next },
                            }));
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">
                          Answer ({editorLang === 'en' ? 'EN' : 'BN'})
                        </label>
                        <textarea
                          rows={2}
                          value={editorLang === 'en' ? faq.answer : faq.answerBn}
                          onChange={(e) => {
                            const next = [...policyPages.helpContact.faqs];
                            next[idx] =
                              editorLang === 'en'
                                ? { ...faq, answer: e.target.value }
                                : { ...faq, answerBn: e.target.value };
                            setPolicyPages((prev) => ({
                              ...prev,
                              helpContact: { ...prev.helpContact, faqs: next },
                            }));
                          }}
                          className="w-full p-2.5 rounded-lg bg-[#0B0E11] border border-white/10 text-xs text-white resize-y"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
