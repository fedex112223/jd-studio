import React from 'react';

interface VampyreDarthOverlayProps {
  inStudio?: boolean;
}

const FLYING_BATS = [
  { id: 'bat-1', top: '12%', dir: 'right' as const, width: 42, duration: '18s', delay: '-2s', opacity: 0.9 },
  { id: 'bat-2', top: '23%', dir: 'left' as const, width: 32, duration: '22s', delay: '-9s', opacity: 0.78 },
  { id: 'bat-3', top: '34%', dir: 'right' as const, width: 26, duration: '26s', delay: '-14s', opacity: 0.68 },
  { id: 'bat-4', top: '18%', dir: 'left' as const, width: 36, duration: '20s', delay: '-4s', opacity: 0.82 },
  { id: 'bat-5', top: '44%', dir: 'right' as const, width: 24, duration: '30s', delay: '-18s', opacity: 0.56 },
];

export const VampyreDarthOverlay: React.FC<VampyreDarthOverlayProps> = ({
  inStudio = false,
}) => {
  const bats = inStudio ? FLYING_BATS.slice(0, 3) : FLYING_BATS;

  return (
    <div
      aria-hidden="true"
      data-testid="vampyre-darth-overlay"
      className="absolute inset-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Top wrought-iron gothic arch valance & hanging blood-wax drops */}
      {!inStudio && (
        <svg
          className="absolute inset-x-0 top-0 w-full h-16 opacity-85"
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="vampIronValance" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#12070c" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#1c0910" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#1c0910" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="vampTopBlood" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#4f040d" />
              <stop offset="55%" stopColor="#9b0f22" />
              <stop offset="100%" stopColor="#d11932" />
            </linearGradient>
          </defs>
          {/* Gothic scalloped arch band */}
          <path
            d="M0,0 H1440 V26 Q1380,4 1320,30 Q1260,4 1200,32 Q1140,4 1080,28 Q1020,2 960,34 Q900,4 840,28 Q780,2 720,40 Q660,2 600,28 Q540,4 480,34 Q420,2 360,28 Q300,4 240,32 Q180,4 120,30 Q60,4 0,26 Z"
            fill="url(#vampIronValance)"
            stroke="rgba(186,138,74,0.34)"
            strokeWidth="1.2"
          />
          {/* Subtle fake blood drips cascading down top valance */}
          <path
            d="M90,0 H108 V16 Q104,34 99,36 Q94,34 90,14 Z M234,0 H252 V12 Q248,46 243,48 Q238,46 234,12 Z M474,0 H492 V18 Q488,52 483,55 Q478,52 474,18 Z M712,0 H730 V20 Q726,48 721,50 Q716,48 712,20 Z M952,0 H970 V14 Q966,44 961,46 Q956,44 952,14 Z M1194,0 H1212 V16 Q1208,38 1203,40 Q1198,38 1194,16 Z M1314,0 H1332 V10 Q1328,34 1323,36 Q1318,34 1314,10 Z"
            fill="url(#vampTopBlood)"
            opacity="0.72"
          />
        </svg>
      )}

      {/* Animated soaring bats silhouetted against the blood moon */}
      {bats.map((bat) => (
        <div
          key={bat.id}
          className={bat.dir === 'right' ? 'vampyre-bat-fly-right' : 'vampyre-bat-fly-left'}
          style={{
            position: 'absolute',
            top: bat.top,
            left: 0,
            width: `${bat.width}px`,
            height: `${Math.round(bat.width * 0.56)}px`,
            opacity: inStudio ? bat.opacity * 0.55 : bat.opacity,
            animationDuration: bat.duration,
            animationDelay: bat.delay,
          }}
        >
          <svg
            viewBox="0 0 64 36"
            className="w-full h-full drop-shadow-[0_2px_6px_rgba(155,15,34,0.45)]"
            style={{ transform: bat.dir === 'left' ? 'scaleX(-1)' : undefined }}
          >
            {/* Left wing */}
            <path
              className="vampyre-wing-left"
              style={{ transformOrigin: '30px 18px' }}
              d="M30,17 Q20,6 4,11 Q10,16 11,22 Q16,18 20,23 Q24,18 29,21 Z"
              fill="#0a0508"
              stroke="rgba(185,20,40,0.42)"
              strokeWidth="0.7"
            />
            {/* Right wing */}
            <path
              className="vampyre-wing-right"
              style={{ transformOrigin: '34px 18px' }}
              d="M34,17 Q44,6 60,11 Q54,16 53,22 Q48,18 44,23 Q40,18 35,21 Z"
              fill="#0a0508"
              stroke="rgba(185,20,40,0.42)"
              strokeWidth="0.7"
            />
            {/* Body & pointed ears */}
            <path
              d="M28,17 L29,11 L31,14 L33,14 L35,11 L36,17 Q36,24 32,27 Q28,24 28,17 Z"
              fill="#0d050a"
            />
            <circle cx="30.8" cy="17" r="0.8" fill="#ef4444" />
            <circle cx="33.2" cy="17" r="0.8" fill="#ef4444" />
          </svg>
        </div>
      ))}

      {/* Bottom-left Gothic Grimoire Books + Medieval Wrought-Iron Candelabra */}
      <div
        className="absolute bottom-[-6px] left-[-4px] flex items-end scale-[0.68] sm:scale-95"
        style={{
          opacity: inStudio ? 0.42 : 0.88,
          transformOrigin: 'bottom left',
        }}
      >
        <svg width="200" height="170" viewBox="0 0 200 170" className="block">
          <defs>
            <radialGradient id="vampCandleHaloL" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.58" />
              <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#9b0f22" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="vampBookSpine1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1b0a10" />
              <stop offset="45%" stopColor="#4c0d1b" />
              <stop offset="100%" stopColor="#18080e" />
            </linearGradient>
            <linearGradient id="vampBookSpine2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#140c18" />
              <stop offset="50%" stopColor="#2e1826" />
              <stop offset="100%" stopColor="#110814" />
            </linearGradient>
            <linearGradient id="vampBrass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e7c27c" />
              <stop offset="50%" stopColor="#9b7034" />
              <stop offset="100%" stopColor="#4f3616" />
            </linearGradient>
            <linearGradient id="vampWax" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d4c0a1" />
              <stop offset="55%" stopColor="#f5ebd8" />
              <stop offset="100%" stopColor="#b09a7a" />
            </linearGradient>
          </defs>

          {/* Warm flickering candlelight halo */}
          <circle cx="48" cy="54" r="44" fill="url(#vampCandleHaloL)" className="vampyre-candle-halo" />
          <circle cx="24" cy="74" r="28" fill="url(#vampCandleHaloL)" className="vampyre-candle-halo" />
          <circle cx="72" cy="74" r="28" fill="url(#vampCandleHaloL)" className="vampyre-candle-halo" />

          {/* Stacked ancient leather-bound gothic grimoire books */}
          <g transform="translate(56, 112)">
            {/* Bottom heavy tome */}
            <rect x="0" y="34" width="112" height="24" rx="2" fill="url(#vampBookSpine1)" stroke="#a3773c" strokeWidth="1" />
            <rect x="12" y="36" width="88" height="20" fill="none" stroke="rgba(212,163,89,0.38)" strokeWidth="0.8" />
            {/* Gold page block */}
            <rect x="98" y="37" width="11" height="18" fill="#d8c39b" />
            <line x1="99" y1="42" x2="108" y2="42" stroke="#8a6c44" strokeWidth="0.6" />
            <line x1="99" y1="46" x2="108" y2="46" stroke="#8a6c44" strokeWidth="0.6" />
            <line x1="99" y1="50" x2="108" y2="50" stroke="#8a6c44" strokeWidth="0.6" />
            {/* Tarnished brass clasp */}
            <rect x="52" y="39" width="8" height="14" rx="1" fill="url(#vampBrass)" />
            <path d="M56,41 V51 M53,45 H59" stroke="#240810" strokeWidth="0.9" />

            {/* Middle dark plum grimoire */}
            <rect x="8" y="14" width="96" height="21" rx="2" fill="url(#vampBookSpine2)" stroke="#b98a4a" strokeWidth="1" />
            <rect x="20" y="14" width="3" height="21" fill="url(#vampBrass)" />
            <rect x="80" y="14" width="3" height="21" fill="url(#vampBrass)" />
            <circle cx="54" cy="24.5" r="5" fill="none" stroke="#d4a359" strokeWidth="0.9" />
            <path d="M54,20.5 V28.5 M50.5,24.5 H57.5" stroke="#d4a359" strokeWidth="0.9" />

            {/* Top angled crimson velvet spellbook with ribbon bookmark */}
            <g transform="rotate(-4 52 10)">
              <rect x="16" y="-4" width="76" height="18" rx="2" fill="#5e0916" stroke="#d4a359" strokeWidth="1" />
              <path d="M22,5 H84" stroke="rgba(232,192,120,0.45)" strokeWidth="0.8" strokeDasharray="4 4" />
              {/* Hanging crimson ribbon */}
              <path d="M74,12 L78,34 L73,30 L68,35 Z" fill="#b91c1c" />
            </g>
          </g>

          {/* Tall medieval wrought-iron candelabra */}
          <g>
            {/* Base & stem */}
            <path d="M30,170 L66,170 L56,158 L40,158 Z" fill="url(#vampBrass)" />
            <rect x="45" y="96" width="6" height="64" rx="2" fill="#181014" stroke="#9b7034" strokeWidth="0.8" />
            {/* Curved iron arms */}
            <path d="M48,118 Q24,122 24,100" fill="none" stroke="#181014" strokeWidth="4" />
            <path d="M48,118 Q24,122 24,100" fill="none" stroke="rgba(186,138,74,0.55)" strokeWidth="1" />
            <path d="M48,118 Q72,122 72,100" fill="none" stroke="#181014" strokeWidth="4" />
            <path d="M48,118 Q72,122 72,100" fill="none" stroke="rgba(186,138,74,0.55)" strokeWidth="1" />
            {/* Drip cups */}
            <path d="M16,98 Q24,104 32,98 Z" fill="url(#vampBrass)" />
            <path d="M40,94 Q48,100 56,94 Z" fill="url(#vampBrass)" />
            <path d="M64,98 Q72,104 80,98 Z" fill="url(#vampBrass)" />

            {/* Left candle */}
            <rect x="20" y="76" width="8" height="22" rx="1" fill="url(#vampWax)" />
            <path d="M21,76 Q22,86 24,80 Q26,88 27,76 Z" fill="#8b0a1a" opacity="0.82" />
            <g className="vampyre-candle-flicker" style={{ transformOrigin: '24px 75px' }}>
              <path d="M24,63 Q28,71 24,75 Q20,71 24,63 Z" fill="#f59e0b" />
              <path d="M24,67 Q26,72 24,74 Q22,72 24,67 Z" fill="#fef08a" />
            </g>

            {/* Center tall candle */}
            <rect x="43.5" y="56" width="9" height="38" rx="1" fill="url(#vampWax)" />
            <path d="M44,56 Q46,72 48,64 Q50,76 52,56 Z" fill="#9b0f22" opacity="0.88" />
            <g className="vampyre-candle-flicker" style={{ transformOrigin: '48px 55px', animationDelay: '-0.6s' }}>
              <path d="M48,40 Q53,50 48,55 Q43,50 48,40 Z" fill="#f59e0b" />
              <path d="M48,45 Q50.5,51 48,54 Q45.5,51 48,45 Z" fill="#fef9c3" />
            </g>

            {/* Right candle */}
            <rect x="68" y="78" width="8" height="20" rx="1" fill="url(#vampWax)" />
            <path d="M69,78 Q71,86 73,82 Q75,89 76,78 Z" fill="#8b0a1a" opacity="0.82" />
            <g className="vampyre-candle-flicker" style={{ transformOrigin: '72px 77px', animationDelay: '-1.1s' }}>
              <path d="M72,65 Q76,73 72,77 Q68,73 72,65 Z" fill="#f59e0b" />
              <path d="M72,69 Q74,73.5 72,75.5 Q70,73.5 72,69 Z" fill="#fef08a" />
            </g>
          </g>
        </svg>
      </div>

      {/* Bottom-right Open Gothic Grimoire & Melted Pillar Candles */}
      <div
        className="absolute bottom-[-6px] right-[-4px] flex items-end scale-[0.66] sm:scale-95"
        style={{
          opacity: inStudio ? 0.38 : 0.86,
          transformOrigin: 'bottom right',
        }}
      >
        <svg width="190" height="150" viewBox="0 0 190 150" className="block">
          <defs>
            <radialGradient id="vampCandleHaloR" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.54" />
              <stop offset="44%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#9b0f22" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="vampCrimsonWax" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#4c050f" />
              <stop offset="50%" stopColor="#9b0f22" />
              <stop offset="100%" stopColor="#3a030a" />
            </linearGradient>
          </defs>

          <circle cx="148" cy="56" r="42" fill="url(#vampCandleHaloR)" className="vampyre-candle-halo" />
          <circle cx="118" cy="86" r="28" fill="url(#vampCandleHaloR)" className="vampyre-candle-halo" />

          {/* Open ancient parchment book */}
          <g transform="translate(8, 108)">
            <path d="M0,26 Q42,10 56,22 Q70,10 112,26 L116,42 Q72,26 56,36 Q40,26 -4,42 Z" fill="#2b0c14" stroke="#b98a4a" strokeWidth="1" />
            <path d="M4,24 Q42,8 55,20 L55,34 Q40,22 2,36 Z" fill="#e6d6b8" />
            <path d="M108,24 Q70,8 57,20 L57,34 Q72,22 110,36 Z" fill="#decba8" />
            {/* Tiny arcane script lines & blood seal */}
            <path d="M14,26 L44,18 M14,31 L42,24" stroke="#4a2e25" strokeWidth="0.8" opacity="0.65" />
            <path d="M68,18 L98,26 M70,24 L96,31" stroke="#4a2e25" strokeWidth="0.8" opacity="0.65" />
            <circle cx="80" cy="24" r="3.4" fill="#9b0f22" opacity="0.85" />
          </g>

          {/* Tall crimson pillar candle */}
          <rect x="138" y="64" width="20" height="86" rx="2" fill="url(#vampCrimsonWax)" stroke="rgba(212,163,89,0.3)" strokeWidth="0.8" />
          <path d="M138,64 Q142,86 146,72 Q151,94 155,74 Q157,84 158,64 Z" fill="#c8102e" />
          <g className="vampyre-candle-flicker" style={{ transformOrigin: '148px 63px', animationDelay: '-0.3s' }}>
            <path d="M148,44 Q155,56 148,63 Q141,56 148,44 Z" fill="#f59e0b" />
            <path d="M148,50 Q152,58 148,61 Q144,58 148,50 Z" fill="#fef9c3" />
          </g>

          {/* Short ivory melted candle */}
          <rect x="110" y="92" width="16" height="58" rx="2" fill="#efe2c8" />
          <path d="M110,92 Q114,108 118,98 Q122,114 126,92 Z" fill="#d8c39b" />
          <g className="vampyre-candle-flicker" style={{ transformOrigin: '118px 91px', animationDelay: '-0.9s' }}>
            <path d="M118,76 Q123,86 118,91 Q113,86 118,76 Z" fill="#f59e0b" />
            <path d="M118,81 Q120.5,86.5 118,89 Q115.5,86.5 118,81 Z" fill="#fef08a" />
          </g>
        </svg>
      </div>
    </div>
  );
};
