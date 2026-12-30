import React from 'react';

interface CinemaOverlayProps {
  inStudio?: boolean;
}

export const CinemaOverlay: React.FC<CinemaOverlayProps> = ({ inStudio = false }) => {
  return (
    <div
      aria-hidden="true"
      data-testid="cinema-overlay"
      className="absolute inset-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Left & Right Pleated Crimson Velvet Theater Curtains (Telón) */}
      <div
        className={`absolute inset-y-0 left-0 ${inStudio ? 'w-[12px] sm:w-[22px]' : 'w-[14px] sm:w-[30px]'}`}
        style={{
          opacity: inStudio ? 0.54 : 0.9,
          background:
            'repeating-linear-gradient(90deg, #3c060b 0px, #7f121e 5px, #a31c2a 9px, #4e0911 14px, #2c0408 18px)',
          boxShadow: 'inset -4px 0 10px rgba(0, 0, 0, 0.72), 4px 0 14px rgba(0, 0, 0, 0.6)',
          borderRight: '1.5px solid rgba(246, 196, 83, 0.48)',
        }}
      >
        {/* Golden braided tieback rope */}
        <div
          className="absolute left-0 right-0"
          style={{
            top: '56%',
            height: '5px',
            background: 'linear-gradient(90deg, #8a5a18 0%, #fde68a 48%, #b47b22 100%)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.75)',
          }}
        />
      </div>

      <div
        className={`absolute inset-y-0 right-0 ${inStudio ? 'w-[12px] sm:w-[22px]' : 'w-[14px] sm:w-[30px]'}`}
        style={{
          opacity: inStudio ? 0.54 : 0.9,
          background:
            'repeating-linear-gradient(90deg, #2c0408 0px, #4e0911 4px, #a31c2a 9px, #7f121e 13px, #3c060b 18px)',
          boxShadow: 'inset 4px 0 10px rgba(0, 0, 0, 0.72), -4px 0 14px rgba(0, 0, 0, 0.6)',
          borderLeft: '1.5px solid rgba(246, 196, 83, 0.48)',
        }}
      >
        <div
          className="absolute left-0 right-0"
          style={{
            top: '56%',
            height: '5px',
            background: 'linear-gradient(90deg, #b47b22 0%, #fde68a 52%, #8a5a18 100%)',
            boxShadow: '0 2px 6px rgba(0,0,0,0.75)',
          }}
        />
      </div>

      {/* Top Scalloped Velvet Pelmet Valance with Gold Fringe */}
      {!inStudio && (
        <svg
          className="absolute inset-x-0 top-0 w-full h-11 opacity-88"
          viewBox="0 0 1440 56"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="cinemaValanceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3c060b" stopOpacity="0.96" />
              <stop offset="68%" stopColor="#8c1522" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#580b14" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 H1440 V26 Q1350,52 1260,26 Q1170,52 1080,26 Q990,52 900,26 Q810,52 720,26 Q630,52 540,26 Q450,52 360,26 Q270,52 180,26 Q90,52 0,26 Z"
            fill="url(#cinemaValanceGrad)"
            stroke="#f6c453"
            strokeWidth="2.4"
          />
          <path
            d="M0,0 H1440 V20 Q1350,44 1260,20 Q1170,44 1080,20 Q990,44 900,20 Q810,44 720,20 Q630,44 540,20 Q450,44 360,20 Q270,44 180,20 Q90,44 0,20 Z"
            fill="none"
            stroke="rgba(254,240,138,0.45)"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
        </svg>
      )}

      {/* Top-Left Vintage 35mm Film Projector Casting Light Beam */}
      <div
        className={`absolute ${inStudio ? 'top-12 left-0' : 'top-[54px] left-12 sm:left-4'} scale-[0.58] sm:scale-[0.82]`}
        style={{
          opacity: inStudio ? 0.42 : 0.78,
          transformOrigin: 'top left',
        }}
      >
        <svg width="210" height="120" viewBox="0 0 210 120" className="block overflow-visible">
          <defs>
            <linearGradient id="cinemaBeamLeft" x1="0%" y1="30%" x2="100%" y2="70%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.46" />
              <stop offset="45%" stopColor="#f6c453" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#f6c453" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Sweeping projector light cone */}
          <polygon
            points="72,62 245,8 245,148 72,72"
            fill="url(#cinemaBeamLeft)"
            className="cinema-beam-flicker"
          />
          {/* Projector body */}
          <rect x="18" y="48" width="48" height="32" rx="4" fill="#1c1114" stroke="#d49b38" strokeWidth="1.4" />
          <polygon points="66,54 78,48 78,80 66,74" fill="#2d1d22" stroke="#f6c453" strokeWidth="1.2" />
          <ellipse cx="78" cy="64" rx="3" ry="11" fill="#fef08a" opacity="0.88" />
          {/* Spinning film reel 1 */}
          <g className="cinema-reel-spin" style={{ transformOrigin: '30px 30px' }}>
            <circle cx="30" cy="30" r="18" fill="#180e12" stroke="#f6c453" strokeWidth="2" />
            <circle cx="30" cy="20" r="3.4" fill="#5e121e" />
            <circle cx="38" cy="34" r="3.4" fill="#5e121e" />
            <circle cx="22" cy="34" r="3.4" fill="#5e121e" />
            <circle cx="30" cy="30" r="2.8" fill="#f6c453" />
          </g>
          {/* Spinning film reel 2 */}
          <g className="cinema-reel-spin" style={{ transformOrigin: '60px 34px', animationDuration: '5.5s' }}>
            <circle cx="60" cy="34" r="14" fill="#180e12" stroke="#f6c453" strokeWidth="1.8" />
            <circle cx="60" cy="26" r="2.6" fill="#5e121e" />
            <circle cx="66" cy="37" r="2.6" fill="#5e121e" />
            <circle cx="54" cy="37" r="2.6" fill="#5e121e" />
            <circle cx="60" cy="34" r="2.2" fill="#f6c453" />
          </g>
        </svg>
      </div>

      {/* Decorative Diagonal 35mm Film Strip (Top Right) */}
      {!inStudio && (
        <div
          className="absolute top-6 right-[-26px] rotate-[24deg] opacity-65"
          style={{ width: '190px', height: '40px' }}
        >
          <svg viewBox="0 0 190 40" className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]">
            <rect x="0" y="0" width="190" height="40" rx="2" fill="#12090d" stroke="rgba(246,196,83,0.48)" strokeWidth="1.2" />
            {/* Film cells */}
            <rect x="10" y="9" width="38" height="22" rx="1" fill="#4f161f" stroke="#f6c453" strokeWidth="0.6" />
            <rect x="54" y="9" width="38" height="22" rx="1" fill="#702418" stroke="#f6c453" strokeWidth="0.6" />
            <rect x="98" y="9" width="38" height="22" rx="1" fill="#4f161f" stroke="#f6c453" strokeWidth="0.6" />
            <rect x="142" y="9" width="38" height="22" rx="1" fill="#6b2e10" stroke="#f6c453" strokeWidth="0.6" />
            {/* Top sprocket holes */}
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={`t-${i}`} x={6 + i * 15} y={2.5} width={7} height={4} rx={1} fill="#fde68a" opacity="0.62" />
            ))}
            {/* Bottom sprocket holes */}
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={`b-${i}`} x={6 + i * 15} y={33.5} width={7} height={4} rx={1} fill="#fde68a" opacity="0.62" />
            ))}
          </svg>
        </div>
      )}

      {/* Bottom-Left Classic Striped Popcorn Box Overflowing with Buttered Popcorn */}
      <div
        className="absolute bottom-[-10px] left-[-4px] scale-[0.58] sm:scale-[0.92]"
        style={{
          opacity: inStudio ? 0.44 : 0.94,
          transformOrigin: 'bottom left',
        }}
      >
        <svg width="136" height="150" viewBox="0 0 136 150" className="block drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id="cinemaPopGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7d6" />
              <stop offset="52%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <clipPath id="cinemaPopBoxClip">
              <polygon points="24,62 112,62 98,148 38,148" />
            </clipPath>
          </defs>

          {/* Overflowing puffy buttered popcorn kernels */}
          <g>
            <circle cx="42" cy="56" r="14" fill="url(#cinemaPopGold)" />
            <circle cx="58" cy="46" r="16" fill="#fffbeb" />
            <circle cx="76" cy="48" r="15" fill="url(#cinemaPopGold)" />
            <circle cx="94" cy="56" r="13" fill="#fef08a" />
            <circle cx="48" cy="40" r="11" fill="#fde047" />
            <circle cx="70" cy="36" r="12" fill="#fff7d6" />
            <circle cx="88" cy="42" r="10" fill="#fde047" />
            <circle cx="62" cy="58" r="14" fill="#fef9c3" />
            <circle cx="82" cy="58" r="12" fill="#fde047" />
          </g>

          {/* Classic Red & Cream Striped Popcorn Carton */}
          <g clipPath="url(#cinemaPopBoxClip)">
            <rect x="20" y="60" width="96" height="90" fill="#b91c2c" />
            <rect x="33" y="60" width="12" height="90" fill="#fff7ed" />
            <rect x="57" y="60" width="12" height="90" fill="#fff7ed" />
            <rect x="81" y="60" width="12" height="90" fill="#fff7ed" />
            <rect x="103" y="60" width="12" height="90" fill="#fff7ed" />
          </g>
          {/* Scalloped gold-trimmed top rim */}
          <polygon points="24,62 112,62 98,148 38,148" fill="none" stroke="#f6c453" strokeWidth="1.8" />
          {/* Vintage oval badge */}
          <ellipse cx="68" cy="106" rx="22" ry="13" fill="#2c0b12" stroke="#f6c453" strokeWidth="1.6" />
          <text
            x="68"
            y="109.5"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="#fde68a"
            fontFamily="Georgia, serif"
            letterSpacing="0.8"
          >
            POP
          </text>
        </svg>
      </div>

      {/* Bottom-Right Classic Cinema Soda Cup with Dome Lid & Striped Straw */}
      <div
        className="absolute bottom-[-10px] right-[-4px] scale-[0.56] sm:scale-[0.9]"
        style={{
          opacity: inStudio ? 0.42 : 0.94,
          transformOrigin: 'bottom right',
        }}
      >
        <svg width="136" height="164" viewBox="0 0 136 164" className="block drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]">
          <defs>
            <clipPath id="cinemaCupClip">
              <polygon points="30,66 106,66 94,158 42,158" />
            </clipPath>
            <linearGradient id="cinemaLidGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d6d3d1" />
              <stop offset="45%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#a8a29e" />
            </linearGradient>
          </defs>

          {/* Bent Red & White Striped Straw */}
          <g>
            <path d="M72,56 L78,18 L104,10" fill="none" stroke="#fff7ed" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M72,56 L78,18 L104,10" fill="none" stroke="#dc2626" strokeWidth="7" strokeDasharray="6 6" strokeLinecap="round" strokeLinejoin="round" />
          </g>

          {/* Glossy Clear/White Cinema Dome Lid */}
          <path d="M26,64 Q68,36 110,64 Z" fill="url(#cinemaLidGrad)" opacity="0.92" stroke="#f6c453" strokeWidth="1.2" />
          <rect x="24" y="60" width="88" height="9" rx="4" fill="#fff7ed" stroke="#d49b38" strokeWidth="1.2" />

          {/* Cup Body with Diagonal Classic Theater Stripes */}
          <g clipPath="url(#cinemaCupClip)">
            <rect x="24" y="66" width="88" height="94" fill="#991b1b" />
            <rect x="38" y="66" width="11" height="94" fill="#fff7ed" />
            <rect x="61" y="66" width="11" height="94" fill="#fff7ed" />
            <rect x="84" y="66" width="11" height="94" fill="#fff7ed" />
            {/* Side specular highlight */}
            <rect x="32" y="66" width="12" height="94" fill="rgba(255,255,255,0.16)" />
          </g>
          <polygon points="30,66 106,66 94,158 42,158" fill="none" stroke="#f6c453" strokeWidth="1.8" />
          {/* Golden star medallion */}
          <circle cx="68" cy="112" r="15" fill="#2c0b12" stroke="#f6c453" strokeWidth="1.5" />
          <path d="M68,101 L71,108.5 L79,109 L73,114 L74.8,121.5 L68,117.5 L61.2,121.5 L63,114 L57,109 L65,108.5 Z" fill="#fde047" />
        </svg>
      </div>
    </div>
  );
};
