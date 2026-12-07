import React from 'react';

interface OvalAccentTitleProps {
  title: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
}

/**
 * Renders an editorial section heading with Khushboo's signature double-ring
 * gold (#C8A165) oval accent subtly layered behind the final word.
 */
export const OvalAccentTitle: React.FC<OvalAccentTitleProps> = ({
  title,
  className = 'text-3xl sm:text-4xl lg:text-[44px] leading-[1.08] text-[#1A1A1A]',
  as: Tag = 'h2',
}) => {
  const trimmed = title.trim();
  const lastSpaceIdx = trimmed.lastIndexOf(' ');
  const leading = lastSpaceIdx > 0 ? trimmed.slice(0, lastSpaceIdx + 1) : '';
  const lastWord = lastSpaceIdx > 0 ? trimmed.slice(lastSpaceIdx + 1) : trimmed;

  return (
    <Tag className={`font-editorial font-normal tracking-[-0.03em] ${className}`}>
      {leading}
      <span className="relative inline-block">
        <svg
          aria-hidden="true"
          viewBox="0 0 180 68"
          fill="none"
          className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 w-[calc(100%+1.5rem)] h-[calc(100%+0.75rem)] text-[#C8A165] overflow-visible"
          preserveAspectRatio="none"
        >
          <ellipse
            cx="90"
            cy="34"
            rx="84"
            ry="26"
            transform="rotate(-5 90 34)"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeOpacity="0.62"
          />
          <ellipse
            cx="91"
            cy="35"
            rx="79"
            ry="22"
            transform="rotate(-1.5 91 35)"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeOpacity="0.38"
          />
        </svg>
        <span className="relative z-10">{lastWord}</span>
      </span>
    </Tag>
  );
};
