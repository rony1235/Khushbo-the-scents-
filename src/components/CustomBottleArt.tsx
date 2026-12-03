import React from 'react';

interface CustomBottleArtProps {
  variant: 'mind' | 'white-oudh';
  scale?: number;
  className?: string;
}

export const CustomBottleArt: React.FC<CustomBottleArtProps> = ({
  variant,
  scale = 1,
  className = '',
}) => {
  if (variant === 'white-oudh') {
    return (
      <div
        className={`relative flex items-center justify-center w-full h-full bg-gradient-to-br from-[#0E2E24] via-[#133A2E] to-[#081C15] overflow-hidden ${className}`}
      >
        {/* Soft studio halo */}
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(236, 224, 198, 0.28) 0%, rgba(200, 164, 100, 0.12) 38%, transparent 72%)',
          }}
        />
        <svg
          viewBox="0 0 240 280"
          className="relative z-10 w-[76%] h-[82%] drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)] transition-transform duration-300"
          style={{ transform: `scale(${scale})` }}
          aria-label="Khushboo White Oudh Flacon"
        >
          <defs>
            <linearGradient id="goldCap" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F4E2B8" />
              <stop offset="45%" stopColor="#C8A464" />
              <stop offset="100%" stopColor="#7B5D2B" />
            </linearGradient>
            <linearGradient id="pearlGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FAF6EE" />
              <stop offset="50%" stopColor="#E6DCCB" />
              <stop offset="100%" stopColor="#B8A98E" />
            </linearGradient>
            <linearGradient id="pearlLiquid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#D7C39B" stopOpacity="0.96" />
            </linearGradient>
          </defs>
          {/* Crown Finial */}
          <circle cx="120" cy="30" r="8" fill="url(#goldCap)" />
          <path d="M98 44 Q120 26 142 44 L138 72 L102 72 Z" fill="url(#goldCap)" />
          <rect x="100" y="72" width="40" height="12" rx="2" fill="url(#goldCap)" />
          {/* Neck */}
          <rect x="106" y="84" width="28" height="14" fill="#D8C8AA" />
          {/* Octagonal Crystal Body */}
          <path
            d="M72 104 L168 104 L182 124 L182 232 L166 248 L74 248 L58 232 L58 124 Z"
            fill="url(#pearlGlass)"
            stroke="#F5ECD8"
            strokeWidth="1.5"
          />
          <path
            d="M78 112 L162 112 L173 128 L173 226 L160 239 L80 239 L67 226 L67 128 Z"
            fill="url(#pearlLiquid)"
          />
          {/* Gold Framed Label */}
          <rect
            x="84"
            y="142"
            width="72"
            height="68"
            rx="6"
            fill="#113026"
            stroke="#D6B574"
            strokeWidth="2"
          />
          <rect
            x="88"
            y="146"
            width="64"
            height="60"
            rx="4"
            fill="none"
            stroke="#D6B574"
            strokeOpacity="0.45"
            strokeWidth="0.8"
          />
          <text
            x="120"
            y="167"
            textAnchor="middle"
            fill="#E7CFA0"
            fontSize="8"
            letterSpacing="2"
            fontFamily="sans-serif"
          >
            KHUSHBOO
          </text>
          <text
            x="120"
            y="184"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12"
            fontFamily="Georgia, serif"
          >
            White Oudh
          </text>
          <text
            x="120"
            y="198"
            textAnchor="middle"
            fill="#C8A464"
            fontSize="7"
            letterSpacing="1.2"
            fontFamily="sans-serif"
          >
            ROYAL ATTAR
          </text>
          {/* Pedestal Reflection */}
          <ellipse cx="120" cy="256" rx="58" ry="6" fill="#000000" fillOpacity="0.45" />
        </svg>
      </div>
    );
  }

  // 'mind' — Office for Men architectural bottle
  return (
    <div
      className={`relative flex items-center justify-center w-full h-full bg-gradient-to-b from-[#1A2029] via-[#13171D] to-[#0B0D11] overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(148, 178, 214, 0.24) 0%, rgba(72, 92, 120, 0.1) 42%, transparent 74%)',
        }}
      />
      <svg
        viewBox="0 0 240 290"
        className="relative z-10 w-[78%] h-[86%] drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)] transition-transform duration-300"
        style={{ transform: `scale(${scale})` }}
        aria-label="Khushboo Mind Inspired by Office for Men"
      >
        <defs>
          <linearGradient id="silverCap" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4B5563" />
            <stop offset="35%" stopColor="#E5E7EB" />
            <stop offset="65%" stopColor="#9CA3AF" />
            <stop offset="100%" stopColor="#374151" />
          </linearGradient>
          <linearGradient id="mindGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCE4EE" stopOpacity="0.32" />
            <stop offset="50%" stopColor="#93A8C4" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#1F2937" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="mindLiquid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D6E4F5" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#5D7491" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* Brushed Steel Cylindrical Cap */}
        <rect x="96" y="30" width="48" height="46" rx="4" fill="url(#silverCap)" />
        <rect x="102" y="76" width="36" height="10" fill="#1F2937" />
        {/* Sharp Architectural Glass Bottle */}
        <rect
          x="64"
          y="86"
          width="112"
          height="164"
          rx="10"
          fill="url(#mindGlass)"
          stroke="#CBD5E1"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <rect x="71" y="96" width="98" height="142" rx="6" fill="url(#mindLiquid)" />
        {/* Specular vertical edge highlights */}
        <rect x="74" y="94" width="6" height="144" rx="3" fill="#FFFFFF" fillOpacity="0.16" />
        {/* Plaque Label */}
        <rect
          x="84"
          y="134"
          width="72"
          height="64"
          rx="3"
          fill="#0F141B"
          stroke="#CBD5E1"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <text
          x="120"
          y="153"
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="7"
          letterSpacing="2"
          fontFamily="sans-serif"
        >
          KHUSHBOO
        </text>
        <text
          x="120"
          y="172"
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize="16"
          fontWeight="600"
          letterSpacing="1.5"
          fontFamily="Georgia, serif"
        >
          MIND
        </text>
        <text
          x="120"
          y="187"
          textAnchor="middle"
          fill="#CBD5E1"
          fontSize="7.2"
          letterSpacing="1.1"
          fontFamily="sans-serif"
        >
          OFFICE FOR MEN
        </text>
        {/* Stone plinth reflection */}
        <ellipse cx="120" cy="260" rx="64" ry="7" fill="#000000" fillOpacity="0.55" />
      </svg>
    </div>
  );
};
