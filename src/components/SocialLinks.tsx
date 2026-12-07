import React from 'react';
import type { SiteSettings } from '../types/khushboo.ts';
import { DEFAULT_SITE_SETTINGS } from '../data/catalog.ts';

function normalizeExternalSocialUrl(raw?: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : !trimmed.includes(':') && trimmed.includes('.')
    ? `https://${trimmed}`
    : trimmed;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

interface SocialLinksProps {
  siteSettings?: SiteSettings;
  className?: string;
}

export const SocialLinks: React.FC<SocialLinksProps> = ({
  siteSettings = DEFAULT_SITE_SETTINGS,
  className = '',
}) => {
  const facebookRaw =
    siteSettings.facebookUrl !== undefined
      ? siteSettings.facebookUrl
      : DEFAULT_SITE_SETTINGS.facebookUrl || '';
  const instagramRaw =
    siteSettings.instagramUrl !== undefined
      ? siteSettings.instagramUrl
      : DEFAULT_SITE_SETTINGS.instagramUrl || '';
  const tiktokRaw =
    siteSettings.tiktokUrl !== undefined
      ? siteSettings.tiktokUrl
      : DEFAULT_SITE_SETTINGS.tiktokUrl || '';

  const facebookHref = normalizeExternalSocialUrl(facebookRaw);
  const instagramHref = normalizeExternalSocialUrl(instagramRaw);
  const tiktokHref = normalizeExternalSocialUrl(tiktokRaw);

  if (!facebookHref && !instagramHref && !tiktokHref) {
    return null;
  }

  const btnClass =
    'flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-white/85 transition-all hover:border-[#C8A165] hover:bg-[#C8A165] hover:text-[#1A1A1A]';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {facebookHref && (
        <a
          href={facebookHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Khushboo on Facebook"
          title="Facebook"
          className={btnClass}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 fill-current"
            aria-hidden="true"
          >
            <path d="M13.5 21v-8.1h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.4v3.2h2.7V21h3.4z" />
          </svg>
        </a>
      )}

      {instagramHref && (
        <a
          href={instagramHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Khushboo on Instagram"
          title="Instagram"
          className={btnClass}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
        </a>
      )}

      {tiktokHref && (
        <a
          href={tiktokHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Khushboo on TikTok"
          title="TikTok"
          className={btnClass}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 fill-current"
            aria-hidden="true"
          >
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.04.86.12V9a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3.15 15.3 6.34 6.34 0 0 0 9.49 21.6a6.34 6.34 0 0 0 6.34-6.34V8.77a8.16 8.16 0 0 0 4.76 1.52V6.86a4.8 4.8 0 0 1-1-.17z" />
          </svg>
        </a>
      )}
    </div>
  );
};
