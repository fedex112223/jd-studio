import React from 'react';
import type { UiGlassMode } from '../utils/uiGlassTheme';
import type { OrnamentSupportedThemeId } from '../utils/themeAmbientEffects';

interface ThemeMiscellaneousOrnamentsProps {
  glassMode: UiGlassMode;
  inStudio?: boolean;
}

export const SUPPORTED_ORNAMENT_THEME_IDS: readonly OrnamentSupportedThemeId[] = [
  'simpsons-springfield',
  'spongebob-bikinibottom',
  'adventuretime-ooo',
  'gravityfalls-mystery',
  'rickmorty-portal',
  'ben10-omnitrix',
  'avatar-elements',
  'evangelion-eva01',
  'bleach-bankai',
  'myhero-plusultra',
  'jojo-bizarre',
  'hunter-nen',
  'deathnote-shinigami',
  'fma-alchemist',
  'mob-psycho100',
  'cowboy-bebop',
  'mario-mushroom',
  'sonic-greenhill',
  'pokemon-pokeball',
  'undertale-soul',
  'fnaf-fazbear',
  'stardew-valley',
  'halo-spartan',
  'doom-slayer',
  'portal-aperture',
  'starwars-saber',
  'matrix-code',
  'backtothefuture-delorean',
  'jurassic-park',
  'ghostbusters-ectoplasm',
  'johnwick-continental',
  'lotr-onering',
  'tron-grid',
  'toy-story',
  'interstellar-gargantua',
  'breakingbad-crystal',
  'squidgame-arena',
  'mandalorian-beskar',
  'theboys-vought',
  'peakyblinders-garrison',
  'wednesday-nevermore',
  'fallout-vaulttec',
  'gta-vicecity',
  'rdr2-outlaw',
  'cuphead-inkwell',
  'kirby-dreamland',
  'resident-umbrella',
  'lastofus-fireflies',
  'pacman-arcade',
  'metroid-samus',
];

const DonutSvg: React.FC<{ size?: number; frosting?: string }> = ({
  size = 44,
  frosting = '#f472b6',
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" className="drop-shadow-[0_4px_12px_rgba(244,114,182,0.45)]">
    <circle cx="24" cy="24" r="20" fill="#f59e0b" stroke="#fde047" strokeWidth="1.2" />
    <path
      d="M8 22 C10 10, 38 10, 40 22 C41 28, 37 31, 35 28 C33 25, 30 33, 27 30 C24 27, 21 34, 18 29 C15 26, 10 31, 8 22 Z"
      fill={frosting}
    />
    <circle cx="24" cy="24" r="20" fill="none" stroke="#f472b6" strokeWidth="1.2" strokeOpacity="0.45" />
    <circle cx="24" cy="24" r="6.8" fill="#0e1830" stroke="#facc15" strokeWidth="1.4" />
    <rect x="14" y="14" width="5" height="2" rx="1" fill="#ffffff" transform="rotate(-24 16 15)" />
    <rect x="27" y="12" width="5" height="2" rx="1" fill="#38bdf8" transform="rotate(28 29 13)" />
    <rect x="31" y="21" width="5" height="2" rx="1" fill="#fef08a" transform="rotate(-18 33 22)" />
    <rect x="14" y="24" width="5" height="2" rx="1" fill="#4ade80" transform="rotate(34 16 25)" />
    <rect x="23" y="34" width="5" height="2" rx="1" fill="#ffffff" transform="rotate(-10 25 35)" />
  </svg>
);

const CloudSvg: React.FC<{ width?: number }> = ({ width = 84 }) => (
  <svg width={width} height={Math.round(width * 0.56)} viewBox="0 0 90 50" className="drop-shadow-[0_4px_14px_rgba(255,255,255,0.22)]">
    <path
      d="M22 42h48c9 0 15-6 15-14 0-7-5-12-12-13-2-8-10-13-19-12-5-4-13-3-18 2-8-2-17 3-19 11-7 1-12 7-12 14 0 7 6 12 17 12z"
      fill="#f8fafc"
      fillOpacity="0.88"
      stroke="#bae6fd"
      strokeWidth="1.4"
    />
  </svg>
);

const HibiscusSvg: React.FC<{ size?: number; color?: string }> = ({
  size = 38,
  color = '#f472b6',
}) => (
  <svg width={size} height={size} viewBox="0 0 48 48" className="drop-shadow-[0_3px_10px_rgba(45,212,191,0.4)]">
    <g transform="translate(24 24)">
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="0"
          cy="-11"
          rx="6.8"
          ry="10"
          fill={color}
          fillOpacity="0.88"
          stroke="#fef08a"
          strokeWidth="1"
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx="0" cy="0" r="4" fill="#fde047" />
      <line x1="0" y1="0" x2="7" y2="-9" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="7.5" cy="-9.5" r="1.8" fill="#ffffff" />
    </g>
  </svg>
);

const PokeballSvg: React.FC<{ size?: number; topColor?: string; accent?: string }> = ({
  size = 34,
  topColor = '#ef4444',
  accent = '#ffffff',
}) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className="drop-shadow-[0_4px_12px_rgba(239,68,68,0.45)]">
    <circle cx="20" cy="20" r="17" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
    <path d="M3 20a17 17 0 0 1 34 0Z" fill={topColor} />
    {accent !== '#ffffff' && (
      <path d="M8 10l5 4M32 10l-5 4" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
    )}
    <line x1="3" y1="20" x2="37" y2="20" stroke="#0f172a" strokeWidth="3" />
    <circle cx="20" cy="20" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="2.4" />
    <circle cx="20" cy="20" r="2.2" fill="#fde047" />
  </svg>
);

export const ThemeMiscellaneousOrnaments: React.FC<ThemeMiscellaneousOrnamentsProps> = ({
  glassMode,
  inStudio = false,
}) => {
  const topAnchorClass = inStudio
    ? 'hidden md:flex items-center gap-2.5 absolute top-3 left-3 opacity-35'
    : 'hidden sm:flex items-start gap-3 absolute top-[62px] left-4 opacity-90';
  const topRightClass = inStudio
    ? 'hidden md:flex items-center gap-2.5 absolute top-3 right-3 opacity-35'
    : 'hidden sm:flex items-start gap-3 absolute top-[62px] right-4 opacity-90';
  const bottomLeftClass = inStudio
    ? 'hidden md:flex items-center gap-2.5 absolute bottom-3 left-3 opacity-35'
    : 'hidden md:flex items-end gap-3 absolute bottom-3.5 left-4 opacity-85';
  const bottomRightClass = inStudio
    ? 'hidden md:flex items-center gap-2.5 absolute bottom-3 right-3 opacity-35'
    : 'hidden md:flex items-end gap-3 absolute bottom-3.5 right-4 opacity-85';

  switch (glassMode) {
    case 'simpsons-springfield':
      return (
        <>
          <div className={topAnchorClass}>
            <CloudSvg width={inStudio ? 62 : 84} />
            {!inStudio && (
              <div className="flex flex-col items-center -mt-1.5 motion-safe:animate-[pulse_3.8s_ease-in-out_infinite]">
                <div className="w-[1.5px] h-4 bg-amber-200/70" />
                <DonutSvg size={38} frosting="#f472b6" />
              </div>
            )}
          </div>
          <div className={topRightClass}>
            {!inStudio && (
              <div className="flex flex-col items-center -mt-1.5">
                <div className="w-[1.5px] h-6 bg-pink-200/70" />
                <DonutSvg size={34} frosting="#fb7185" />
              </div>
            )}
            <CloudSvg width={inStudio ? 58 : 76} />
          </div>
          <div className={bottomLeftClass}>
            <DonutSvg size={inStudio ? 32 : 42} frosting="#ec4899" />
            {!inStudio && (
              <svg width="46" height="44" viewBox="0 0 46 44" className="drop-shadow-[0_4px_10px_rgba(250,204,21,0.35)]">
                <path d="M16 4L23 12L30 4" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
                <rect x="6" y="12" width="34" height="26" rx="5" fill="#1e293b" stroke="#facc15" strokeWidth="2" />
                <rect x="10" y="16" width="21" height="18" rx="3" fill="#38bdf8" fillOpacity="0.35" stroke="#bae6fd" strokeWidth="1.2" />
                <circle cx="35.5" cy="20" r="2" fill="#f472b6" />
                <circle cx="35.5" cy="27" r="2" fill="#facc15" />
              </svg>
            )}
          </div>
          <div className={bottomRightClass}>
            {!inStudio && (
              <svg width="56" height="42" viewBox="0 0 56 42" className="drop-shadow-[0_4px_12px_rgba(250,204,21,0.4)]">
                <polygon
                  points="28,2 34,13 46,9 41,20 53,26 40,30 43,40 31,34 22,41 21,30 8,32 15,21 4,14 18,13"
                  fill="#facc15"
                  fillOpacity="0.22"
                  stroke="#fde047"
                  strokeWidth="1.5"
                />
                <circle cx="28" cy="22" r="7" fill="#f472b6" fillOpacity="0.85" stroke="#ffffff" strokeWidth="1.2" />
                <circle cx="28" cy="22" r="2.5" fill="#0f172a" />
              </svg>
            )}
          </div>
        </>
      );

    case 'spongebob-bikinibottom':
      return (
        <>
          <div className={topAnchorClass}>
            <HibiscusSvg size={inStudio ? 30 : 40} color="#2dd4bf" />
            {!inStudio && <HibiscusSvg size={30} color="#f472b6" />}
          </div>
          <div className={topRightClass}>
            {!inStudio && <HibiscusSvg size={30} color="#fde047" />}
            <HibiscusSvg size={inStudio ? 30 : 40} color="#38bdf8" />
          </div>
          <div className={bottomLeftClass}>
            {/* Jellyfish + Bubbles */}
            <svg width={inStudio ? 34 : 46} height={inStudio ? 38 : 52} viewBox="0 0 46 52" className="drop-shadow-[0_4px_12px_rgba(244,114,182,0.45)]">
              <path d="M10 22 C10 8, 36 8, 36 22 Z" fill="#f472b6" fillOpacity="0.72" stroke="#fbcfe8" strokeWidth="1.6" />
              <circle cx="18" cy="16" r="2.2" fill="#fdf2f8" fillOpacity="0.85" />
              <circle cx="27" cy="14" r="1.6" fill="#fdf2f8" fillOpacity="0.85" />
              <path d="M15 22 Q12 34 16 46 M23 22 Q26 35 22 48 M31 22 Q34 34 29 45" fill="none" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
            </svg>
            {!inStudio && (
              <svg width="36" height="44" viewBox="0 0 36 44">
                <circle cx="14" cy="30" r="8" fill="#bae6fd" fillOpacity="0.2" stroke="#bae6fd" strokeWidth="1.5" />
                <path d="M10 27a4 4 0 0 1 4-3" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="26" cy="14" r="5" fill="#2dd4bf" fillOpacity="0.24" stroke="#99f6e4" strokeWidth="1.3" />
              </svg>
            )}
          </div>
          <div className={bottomRightClass}>
            {/* Pineapple House Silhouette */}
            <svg width={inStudio ? 34 : 48} height={inStudio ? 42 : 58} viewBox="0 0 48 58" className="drop-shadow-[0_4px_14px_rgba(253,224,71,0.4)]">
              <path d="M24 2 L19 14 L12 7 L17 17 L24 14 L31 17 L36 7 L29 14 Z" fill="#22c55e" stroke="#4ade80" strokeWidth="1.2" />
              <ellipse cx="24" cy="34" rx="14" ry="18" fill="#f59e0b" fillOpacity="0.82" stroke="#fde047" strokeWidth="1.6" />
              <path d="M14 26L34 42M34 26L14 42" stroke="#b45309" strokeOpacity="0.48" strokeWidth="1.4" />
              <circle cx="24" cy="29" r="3.4" fill="#38bdf8" stroke="#94a3b8" strokeWidth="1.4" />
              <path d="M20 51v-9a4 4 0 0 1 8 0v9Z" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
            </svg>
          </div>
        </>
      );

    case 'adventuretime-ooo':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Rainbow Arc + Sword */}
            <svg width={inStudio ? 58 : 82} height={inStudio ? 34 : 46} viewBox="0 0 82 46" className="drop-shadow-[0_4px_12px_rgba(244,114,182,0.4)]">
              <path d="M6 42 Q41 6 76 42" fill="none" stroke="#f472b6" strokeWidth="4" strokeLinecap="round" />
              <path d="M11 42 Q41 12 71 42" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M16 42 Q41 18 66 42" fill="none" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M21 42 Q41 24 61 42" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Golden Sword + Crown */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M22 4 L26 26 L18 26 Z" fill="#e2e8f0" stroke="#ffffff" strokeWidth="1.2" />
              <rect x="13" y="25" width="18" height="4" rx="2" fill="#facc15" />
              <rect x="20" y="29" width="4" height="9" rx="1" fill="#92400e" />
              <circle cx="22" cy="39" r="3" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* BMO pixel console */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 38 : 48} viewBox="0 0 44 48" className="drop-shadow-[0_4px_12px_rgba(45,212,191,0.4)]">
              <rect x="6" y="4" width="32" height="40" rx="5" fill="#2dd4bf" fillOpacity="0.88" stroke="#99f6e4" strokeWidth="1.6" />
              <rect x="11" y="9" width="22" height="15" rx="3" fill="#bbf7d0" />
              <circle cx="17" cy="15" r="1.5" fill="#0f172a" />
              <circle cx="27" cy="15" r="1.5" fill="#0f172a" />
              <path d="M19 19 Q22 22 25 19" fill="none" stroke="#0f172a" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M14 31v6M11 34h6" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="29" cy="31" r="2.2" fill="#ef4444" />
              <circle cx="26" cy="37" r="2.2" fill="#38bdf8" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Ice Crown */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 30 : 38} viewBox="0 0 44 38">
              <path d="M6 30 L10 10 L17 20 L22 6 L27 20 L34 10 L38 30 Z" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
              <circle cx="22" cy="21" r="3" fill="#ef4444" />
              <circle cx="13" cy="24" r="2.2" fill="#38bdf8" />
              <circle cx="31" cy="24" r="2.2" fill="#38bdf8" />
            </svg>
          </div>
        </>
      );

    case 'gravityfalls-mystery':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Pine Tree Emblem */}
            <svg width={inStudio ? 32 : 42} height={inStudio ? 34 : 44} viewBox="0 0 42 44" className="drop-shadow-[0_4px_12px_rgba(74,222,128,0.4)]">
              <circle cx="21" cy="22" r="18" fill="#0d1b10" stroke="#4ade80" strokeWidth="1.6" />
              <polygon points="21,8 30,20 25,20 32,30 10,30 17,20 12,20" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1" />
              <rect x="19" y="30" width="4" height="5" fill="#92400e" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Bill Cipher */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 40 : 52} viewBox="0 0 46 52" className="drop-shadow-[0_4px_14px_rgba(234,179,8,0.5)]">
              <rect x="19" y="2" width="8" height="10" fill="#09090b" stroke="#facc15" strokeWidth="1" />
              <line x1="14" y1="12" x2="32" y2="12" stroke="#facc15" strokeWidth="2" />
              <polygon points="23,13 40,44 6,44" fill="#eab308" stroke="#fef08a" strokeWidth="1.6" />
              <ellipse cx="23" cy="31" rx="8" ry="4.5" fill="#ffffff" stroke="#09090b" strokeWidth="1.3" />
              <ellipse cx="23" cy="31" rx="1.6" ry="3.8" fill="#09090b" />
              <path d="M12 40h22M15 35h16" stroke="#a16207" strokeWidth="1" strokeOpacity="0.6" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Zodiac Cipher Wheel */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 40 : 54} viewBox="0 0 54 54" className="motion-safe:animate-[spin_28s_linear_infinite]">
              <circle cx="27" cy="27" r="23" fill="none" stroke="#eab308" strokeWidth="1.6" strokeDasharray="5 3" />
              <circle cx="27" cy="27" r="14" fill="none" stroke="#4ade80" strokeWidth="1.3" />
              {[0, 45, 90, 135].map((deg) => (
                <line
                  key={deg}
                  x1="27"
                  y1="4"
                  x2="27"
                  y2="50"
                  stroke="#eab308"
                  strokeOpacity="0.55"
                  strokeWidth="1"
                  transform={`rotate(${deg} 27 27)`}
                />
              ))}
              <polygon points="27,17 36,33 18,33" fill="none" stroke="#fef08a" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Journal 3 Hand */}
            <svg width={inStudio ? 32 : 42} height={inStudio ? 36 : 46} viewBox="0 0 42 46">
              <rect x="6" y="4" width="30" height="38" rx="4" fill="#7f1d1d" fillOpacity="0.88" stroke="#fbbf24" strokeWidth="1.6" />
              <polygon points="21,11 32,33 10,33" fill="#facc15" fillOpacity="0.85" />
              <circle cx="21" cy="26" r="4.5" fill="#7f1d1d" />
            </svg>
          </div>
        </>
      );

    case 'rickmorty-portal':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Swirling Green Portal Vortex */}
            <svg width={inStudio ? 42 : 56} height={inStudio ? 42 : 56} viewBox="0 0 56 56" className="drop-shadow-[0_0_14px_rgba(74,222,128,0.6)] motion-safe:animate-[spin_14s_linear_infinite]">
              <ellipse cx="28" cy="28" rx="23" ry="20" fill="#166534" fillOpacity="0.5" stroke="#4ade80" strokeWidth="2.4" />
              <ellipse cx="28" cy="28" rx="16" ry="13" fill="#22c55e" fillOpacity="0.55" stroke="#a3e635" strokeWidth="2" strokeDasharray="10 4" />
              <ellipse cx="28" cy="28" rx="8" ry="6.5" fill="#ecfccb" fillOpacity="0.85" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Science Flask + Atom */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M17 6h10M19 6v10l-9 18a3 3 0 0 0 2.7 4.4h18.6A3 3 0 0 0 34 34l-9-18V6" fill="none" stroke="#bae6fd" strokeWidth="2" strokeLinejoin="round" />
              <path d="M13 30l18 0 3 6H10Z" fill="#4ade80" fillOpacity="0.8" />
              <circle cx="21" cy="26" r="2" fill="#a3e635" />
              <circle cx="25" cy="22" r="1.5" fill="#ecfccb" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 46} height={inStudio ? 34 : 46} viewBox="0 0 46 46">
              <ellipse cx="23" cy="23" rx="18" ry="7" fill="none" stroke="#22d3ee" strokeWidth="1.6" transform="rotate(30 23 23)" />
              <ellipse cx="23" cy="23" rx="18" ry="7" fill="none" stroke="#4ade80" strokeWidth="1.6" transform="rotate(-30 23 23)" />
              <ellipse cx="23" cy="23" rx="18" ry="7" fill="none" stroke="#a3e635" strokeWidth="1.6" transform="rotate(90 23 23)" />
              <circle cx="23" cy="23" r="4" fill="#ecfccb" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 42 : 56} height={inStudio ? 42 : 56} viewBox="0 0 56 56" className="drop-shadow-[0_0_16px_rgba(163,230,53,0.58)]">
              <ellipse cx="28" cy="28" rx="22" ry="24" fill="#22c55e" fillOpacity="0.34" stroke="#a3e635" strokeWidth="2.4" />
              <path d="M28 10 C38 14, 42 28, 32 38 C22 44, 14 34, 18 22 C20 16, 26 16, 29 22" fill="none" stroke="#ecfccb" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'ben10-omnitrix':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Omnitrix Core Dial */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 38 : 50} viewBox="0 0 50 50" className="drop-shadow-[0_0_14px_rgba(34,197,94,0.55)]">
              <circle cx="25" cy="25" r="21" fill="#090d0b" stroke="#94a3b8" strokeWidth="2.6" />
              <circle cx="25" cy="25" r="16" fill="#052e16" stroke="#22c55e" strokeWidth="1.4" />
              <polygon points="13,13 37,13 25,25" fill="#4ade80" />
              <polygon points="13,37 37,37 25,25" fill="#4ade80" />
              <circle cx="25" cy="6" r="2.2" fill="#22c55e" />
              <circle cx="25" cy="44" r="2.2" fill="#22c55e" />
              <circle cx="6" cy="25" r="2.2" fill="#22c55e" />
              <circle cx="44" cy="25" r="2.2" fill="#22c55e" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Tech Circuit Bracket */}
            <svg width={inStudio ? 42 : 56} height={inStudio ? 28 : 36} viewBox="0 0 56 36">
              <path d="M4 10h24l8 8h16M16 26h26l8-8" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
              <circle cx="4" cy="10" r="3" fill="#bbf7d0" />
              <circle cx="16" cy="26" r="3" fill="#22c55e" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <polygon points="23,4 40,14 40,32 23,42 6,32 6,14" fill="#052e16" fillOpacity="0.8" stroke="#4ade80" strokeWidth="2" />
              <polygon points="16,15 30,15 23,23 30,31 16,31 23,23" fill="#4ade80" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="19" fill="none" stroke="#22c55e" strokeWidth="2" strokeDasharray="6 4" className="motion-safe:animate-[spin_18s_linear_infinite]" />
              <circle cx="24" cy="24" r="10" fill="#22c55e" fillOpacity="0.28" stroke="#bbf7d0" strokeWidth="1.5" />
            </svg>
          </div>
        </>
      );

    case 'avatar-elements':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Air + Water Medallions */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]">
              <circle cx="22" cy="22" r="18" fill="#0c2038" stroke="#38bdf8" strokeWidth="1.8" />
              <path d="M12 18 Q22 10 32 18 M10 24 Q22 17 34 24 M14 30 Q22 25 30 30" fill="none" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            {!inStudio && (
              <svg width="40" height="40" viewBox="0 0 40 40">
                <circle cx="20" cy="20" r="16" fill="#08283a" stroke="#7dd3fc" strokeWidth="1.6" />
                <path d="M20 9a7 7 0 1 1-7 7" fill="none" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
                <path d="M12 24a6 6 0 1 0 6-6" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <div className={topRightClass}>
            {/* Fire + Earth Medallions */}
            {!inStudio && (
              <svg width="40" height="40" viewBox="0 0 40 40">
                <circle cx="20" cy="20" r="16" fill="#122818" stroke="#4ade80" strokeWidth="1.6" />
                <path d="M12 28V12h16v12H16v-8h8v4" fill="none" stroke="#86efac" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_12px_rgba(251,146,60,0.5)]">
              <circle cx="22" cy="22" r="18" fill="#2c120a" stroke="#fb923c" strokeWidth="1.8" />
              <path d="M22 9 C15 16, 14 28, 22 34 C30 28, 29 16, 22 9 Z" fill="#fb923c" fillOpacity="0.82" />
              <path d="M22 17 C19 21, 19 27, 22 30 C25 27, 25 21, 22 17 Z" fill="#fde047" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* White Lotus Pai Sho Tile */}
            <svg width={inStudio ? 34 : 46} height={inStudio ? 34 : 46} viewBox="0 0 46 46">
              <circle cx="23" cy="23" r="19" fill="#0f233a" stroke="#e0f2fe" strokeWidth="1.8" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="23" cy="14" rx="3.4" ry="7" fill="#bae6fd" fillOpacity="0.72" transform={`rotate(${deg} 23 23)`} />
              ))}
              <circle cx="23" cy="23" r="4" fill="#fde047" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Avatar State Arrow Glow */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_14px_rgba(56,189,248,0.75)]">
              <path d="M22 6v24M12 22l10 12 10-12" fill="none" stroke="#e0f2fe" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M22 6v24M12 22l10 12 10-12" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      );

    case 'evangelion-eva01':
      return (
        <>
          {/* Caution Hazard Rim Strip on Home */}
          {!inStudio && (
            <div
              className="hidden sm:block absolute inset-x-0 bottom-0 h-2 opacity-75"
              style={{
                background:
                  'repeating-linear-gradient(-45deg, #f59e0b 0 12px, #12081c 12px 24px)',
              }}
            />
          )}
          <div className={topAnchorClass}>
            {/* NERV Leaf/Wing Geometric Emblem */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 34 : 44} viewBox="0 0 50 44" className="drop-shadow-[0_0_12px_rgba(168,85,247,0.55)]">
              <polygon points="25,4 46,38 4,38" fill="#581c87" fillOpacity="0.72" stroke="#4ade80" strokeWidth="1.8" />
              <polygon points="25,14 36,34 14,34" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
              <circle cx="25" cy="26" r="3.5" fill="#4ade80" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Octagonal AT-Field Crest */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(245,158,11,0.5)]">
              <polygon points="16,4 32,4 44,16 44,32 32,44 16,44 4,32 4,16" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
              <polygon points="19,10 29,10 38,19 38,29 29,38 19,38 10,29 10,19" fill="#f59e0b" fillOpacity="0.16" stroke="#fde047" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* EVA-01 Horn Crest Silhouette */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 38 : 50} viewBox="0 0 48 50">
              <path d="M12 42 L18 16 L24 4 L30 16 L36 42 L28 36 L24 42 L20 36 Z" fill="#7e22ce" fillOpacity="0.86" stroke="#4ade80" strokeWidth="1.6" />
              <path d="M19 28 L23 26 L21 31 Z M29 28 L25 26 L27 31 Z" fill="#4ade80" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Magi Honeycomb Hexagons */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 36 : 48} viewBox="0 0 54 48">
              <polygon points="16,4 28,4 34,14 28,24 16,24 10,14" fill="#a855f7" fillOpacity="0.25" stroke="#4ade80" strokeWidth="1.6" />
              <polygon points="32,18 44,18 50,28 44,38 32,38 26,28" fill="#4ade80" fillOpacity="0.22" stroke="#f59e0b" strokeWidth="1.6" />
            </svg>
          </div>
        </>
      );

    case 'bleach-bankai':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Hollow Mask Crescent */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_4px_12px_rgba(239,68,68,0.45)]">
              <path d="M10 10 C8 26, 14 38, 23 41 C32 38, 38 26, 36 10 C28 16, 18 16, 10 10 Z" fill="#f8fafc" fillOpacity="0.9" stroke="#ef4444" strokeWidth="1.5" />
              <path d="M14 22l7 4-6 3Z M32 22l-7 4 6 3Z" fill="#09090b" />
              <path d="M11 14 L18 20 M12 18 L17 22 M34 15 L29 20" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Getsuga Crescent Arc */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 34 : 44} viewBox="0 0 50 44" className="drop-shadow-[0_0_12px_rgba(239,68,68,0.65)]">
              <path d="M8 36 Q24 8 44 10 Q28 18 14 40 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="1.2" />
              <path d="M16 38 Q30 18 46 20" fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Zanpakuto Blade + Guard */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 36 : 46} viewBox="0 0 54 46">
              <path d="M8 38 L38 8 L44 10 L14 42 Z" fill="#18181b" stroke="#ef4444" strokeWidth="1.5" />
              <rect x="12" y="29" width="12" height="4" rx="1" fill="#f8fafc" transform="rotate(-45 18 31)" />
              <path d="M6 40 Q10 44 14 40" fill="none" stroke="#dc2626" strokeWidth="2.2" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <polygon points="23,4 28,18 42,23 28,28 23,42 18,28 4,23 18,18" fill="#ef4444" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="1.5" />
            </svg>
          </div>
        </>
      );

    case 'myhero-plusultra':
      return (
        <>
          <div className={topAnchorClass}>
            {/* One For All Full Cowling Bolt */}
            <svg width={inStudio ? 34 : 46} height={inStudio ? 34 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(45,212,191,0.6)]">
              <path d="M26 4 L12 24 H23 L17 42 L35 20 H24 Z" fill="#2dd4bf" stroke="#facc15" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Comic Action Starburst */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 34 : 46} viewBox="0 0 48 46">
              <polygon points="24,3 29,15 43,11 34,22 45,30 31,32 34,44 23,35 12,42 15,30 3,26 15,19 8,8 20,14" fill="#ef4444" fillOpacity="0.72" stroke="#facc15" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Twin Plume Hero Crest */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 32 : 42} viewBox="0 0 48 42">
              <path d="M24 36 L14 8 L22 22 L26 22 L34 8 Z" fill="#facc15" stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
              <circle cx="24" cy="30" r="5" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Comic Halftone Dots Badge */}
            <svg width={inStudio ? 38 : 48} height={inStudio ? 32 : 42} viewBox="0 0 48 42">
              {[8, 18, 28, 38].map((x, xi) =>
                [10, 20, 30].map((y, yi) => (
                  <circle key={`${xi}-${yi}`} cx={x} cy={y} r={3 - yi * 0.6} fill={xi % 2 === 0 ? '#2dd4bf' : '#facc15'} fillOpacity="0.82" />
                ))
              )}
            </svg>
          </div>
        </>
      );

    case 'jojo-bizarre':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Menacing ゴゴゴ Floating Glyphs */}
            <svg width={inStudio ? 48 : 66} height={inStudio ? 34 : 44} viewBox="0 0 66 44" className="drop-shadow-[0_0_12px_rgba(192,132,252,0.7)] motion-safe:animate-[pulse_3s_ease-in-out_infinite]">
              <path d="M6 12h16v14H8v-4h10v-6H6Z M23 6v6 M27 6v6" fill="none" stroke="#c084fc" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M36 18h14v12H38v-3h8v-6H36Z M51 12v5 M55 12v5" fill="none" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Joestar Birthmark Star */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_14px_rgba(250,204,21,0.6)]">
              <polygon points="22,4 27,16 40,16 30,24 34,37 22,29 10,37 14,24 4,16 17,16" fill="#ec4899" fillOpacity="0.85" stroke="#facc15" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Stand Brooch Heart Crest */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M22 37 C9 27 6 15 15 11 C19 9 22 14 22 14 C22 14 25 9 29 11 C38 15 35 27 22 37 Z" fill="#facc15" fillOpacity="0.85" stroke="#c084fc" strokeWidth="1.8" />
              <circle cx="22" cy="21" r="3.5" fill="#ec4899" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 44 : 58} height={inStudio ? 34 : 44} viewBox="0 0 58 44">
              <path d="M8 14h16v14H10v-4h10v-6H8Z M25 8v6 M29 8v6" fill="none" stroke="#facc15" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M36 22h14v12H38v-3h8v-6H36Z M51 16v5 M55 16v5" fill="none" stroke="#ec4899" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'hunter-nen':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Hunter Association Double-Diamond X Emblem */}
            <svg width={inStudio ? 38 : 48} height={inStudio ? 32 : 40} viewBox="0 0 48 40" className="drop-shadow-[0_0_12px_rgba(16,185,129,0.55)]">
              <polygon points="24,4 44,20 24,36 4,20" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
              <polygon points="24,10 34,20 24,30 14,20" fill="#ef4444" fillOpacity="0.82" stroke="#fde047" strokeWidth="1.2" />
              <circle cx="24" cy="20" r="3" fill="#ffffff" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Hisoka Playing Card Suits */}
            <svg width={inStudio ? 42 : 54} height={inStudio ? 30 : 38} viewBox="0 0 54 38">
              <polygon points="14,6 22,19 14,32 6,19" fill="#60a5fa" fillOpacity="0.85" />
              <path d="M38 30 C30 23 29 14 34 12 C37 11 38 14 38 14 C38 14 39 11 42 12 C47 14 46 23 38 30 Z" fill="#f43f5e" fillOpacity="0.85" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Nen Aura Ring */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <circle cx="23" cy="23" r="18" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="8 4" className="motion-safe:animate-[spin_16s_linear_infinite]" />
              <circle cx="23" cy="23" r="10" fill="#60a5fa" fillOpacity="0.28" stroke="#a7f3d0" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,4 36,22 22,40 8,22" fill="#10b981" fillOpacity="0.28" stroke="#60a5fa" strokeWidth="1.8" />
            </svg>
          </div>
        </>
      );

    case 'deathnote-shinigami':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Shinigami Crimson Apple */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_4px_12px_rgba(220,38,38,0.55)]">
              <path d="M22 13 C14 9, 8 17, 10 26 C12 35, 19 38, 22 36 C25 38, 32 35, 34 26 C36 17, 30 9, 22 13 Z" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.2" />
              <path d="M22 13 Q24 7 28 5" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
              <path d="M15 19 Q14 23 16 26" fill="none" stroke="#fecaca" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Gothic Cross + Feather Quill */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M22 6v32M13 15h18" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="22" cy="15" r="3" fill="#dc2626" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Ruled Notebook Page + Feather Quill */}
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 44} viewBox="0 0 48 44">
              <rect x="6" y="6" width="28" height="32" rx="3" fill="#09090b" stroke="#94a3b8" strokeWidth="1.4" />
              <path d="M11 14h18M11 21h18M11 28h14" stroke="#64748b" strokeWidth="1.2" />
              <path d="M26 34 L42 6 C35 12 30 22 26 34 Z" fill="#e2e8f0" stroke="#dc2626" strokeWidth="1.1" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Shinigami Wing Silhouette */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 32 : 42} viewBox="0 0 50 42">
              <path d="M44 8 C26 10, 14 20, 6 36 C16 30, 24 30, 32 34 C30 26, 36 20, 44 8 Z" fill="#1e293b" fillOpacity="0.85" stroke="#dc2626" strokeWidth="1.4" />
            </svg>
          </div>
        </>
      );

    case 'fma-alchemist':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Rotating Transmutation Circle */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 40 : 54} viewBox="0 0 54 54" className="drop-shadow-[0_0_14px_rgba(251,191,36,0.5)] motion-safe:animate-[spin_24s_linear_infinite]">
              <circle cx="27" cy="27" r="23" fill="none" stroke="#fbbf24" strokeWidth="1.8" />
              <circle cx="27" cy="27" r="18" fill="none" stroke="#ef4444" strokeWidth="1.2" strokeDasharray="4 3" />
              <polygon points="27,6 45,38 9,38" fill="none" stroke="#fde047" strokeWidth="1.5" />
              <polygon points="27,48 45,16 9,16" fill="none" stroke="#38bdf8" strokeWidth="1.3" />
              <circle cx="27" cy="27" r="5" fill="#ef4444" fillOpacity="0.7" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Flamel Winged Cross Serpent */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 36 : 46} viewBox="0 0 44 46">
              <path d="M22 10v30M13 18h18" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M12 18 C6 12, 8 6, 15 10 M32 18 C38 12, 36 6, 29 10" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="22" cy="7" r="3" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Philosopher's Stone Gem */}
            <svg width={inStudio ? 32 : 42} height={inStudio ? 32 : 42} viewBox="0 0 42 42">
              <polygon points="21,4 35,16 29,37 13,37 7,16" fill="#dc2626" fillOpacity="0.88" stroke="#fbbf24" strokeWidth="1.6" />
              <polygon points="21,10 28,18 24,30 18,30 14,18" fill="#fca5a5" fillOpacity="0.38" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 40 : 54} height={inStudio ? 40 : 54} viewBox="0 0 54 54" className="motion-safe:animate-[spin_30s_linear_infinite_reverse]">
              <circle cx="27" cy="27" r="22" fill="none" stroke="#38bdf8" strokeWidth="1.6" />
              <rect x="13" y="13" width="28" height="28" fill="none" stroke="#fbbf24" strokeWidth="1.4" transform="rotate(45 27 27)" />
              <rect x="13" y="13" width="28" height="28" fill="none" stroke="#ef4444" strokeWidth="1.4" />
            </svg>
          </div>
        </>
      );

    case 'mob-psycho100':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Concentric ESP Psychic Ripple */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 38 : 50} viewBox="0 0 50 50" className="drop-shadow-[0_0_14px_rgba(232,121,249,0.65)]">
              <circle cx="25" cy="25" r="21" fill="none" stroke="#e879f9" strokeWidth="2" />
              <circle cx="25" cy="25" r="14" fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="6 3" />
              <circle cx="25" cy="25" r="7" fill="#facc15" fillOpacity="0.72" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Bent Psychic Spoon */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <ellipse cx="14" cy="14" rx="7" ry="5" fill="#e2e8f0" stroke="#22d3ee" strokeWidth="1.6" transform="rotate(-30 14 14)" />
              <path d="M18 18 Q26 24 22 32 T36 38" fill="none" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M28 10l3 5M35 14l-5 2" stroke="#e879f9" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Dimple Spirit Silhouette */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(74,222,128,0.5)]">
              <path d="M12 28 C10 14, 36 14, 34 28 C34 36, 29 38, 25 36 C23 39, 19 39, 17 36 C13 38, 12 34, 12 28 Z" fill="#4ade80" fillOpacity="0.78" stroke="#bbf7d0" strokeWidth="1.4" />
              <circle cx="15" cy="26" r="3" fill="#ef4444" fillOpacity="0.82" />
              <circle cx="31" cy="26" r="3" fill="#ef4444" fillOpacity="0.82" />
              <circle cx="19" cy="21" r="1.5" fill="#09090b" />
              <circle cx="27" cy="21" r="1.5" fill="#09090b" />
              <path d="M19 29 Q23 32 27 29" fill="none" stroke="#09090b" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48">
              <path d="M24 4 L28 18 L44 24 L28 30 L24 44 L20 30 L4 24 L20 18 Z" fill="#22d3ee" fillOpacity="0.35" stroke="#e879f9" strokeWidth="1.6" />
            </svg>
          </div>
        </>
      );

    case 'cowboy-bebop':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Swordfish II Space Racer Silhouette */}
            <svg width={inStudio ? 52 : 70} height={inStudio ? 28 : 36} viewBox="0 0 70 36" className="drop-shadow-[0_4px_12px_rgba(239,68,68,0.5)]">
              <polygon points="8,24 58,12 42,26 64,28 24,30" fill="#ef4444" stroke="#fb923c" strokeWidth="1.4" />
              <ellipse cx="34" cy="20" rx="9" ry="4.5" fill="#38bdf8" fillOpacity="0.8" stroke="#fde68a" strokeWidth="1" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Spinning Vinyl Record */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="motion-safe:animate-[spin_10s_linear_infinite]">
              <circle cx="22" cy="22" r="19" fill="#09090b" stroke="#f97316" strokeWidth="1.8" />
              <circle cx="22" cy="22" r="13" fill="none" stroke="#94a3b8" strokeOpacity="0.4" strokeWidth="1" />
              <circle cx="22" cy="22" r="7" fill="#ef4444" />
              <circle cx="22" cy="22" r="2.2" fill="#09090b" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Jazz Eighth Notes + Sax Silhouette */}
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 44} viewBox="0 0 48 44">
              <path d="M16 32V10l18-4v22" fill="none" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="13" cy="33" rx="5" ry="3.5" fill="#f97316" />
              <ellipse cx="31" cy="29" rx="5" ry="3.5" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Film Noir Strip */}
            <svg width={inStudio ? 42 : 56} height={inStudio ? 28 : 36} viewBox="0 0 56 36">
              <rect x="4" y="6" width="48" height="24" rx="2" fill="#180a0b" stroke="#f97316" strokeWidth="1.5" />
              <rect x="10" y="12" width="14" height="12" fill="#f97316" fillOpacity="0.28" />
              <rect x="30" y="12" width="16" height="12" fill="#ef4444" fillOpacity="0.28" />
            </svg>
          </div>
        </>
      );

    case 'mario-mushroom':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Floating ? Mystery Block */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_4px_12px_rgba(250,204,21,0.5)]">
              <rect x="4" y="4" width="36" height="36" rx="5" fill="#facc15" stroke="#ffffff" strokeWidth="2" />
              <circle cx="9" cy="9" r="1.4" fill="#92400e" />
              <circle cx="35" cy="9" r="1.4" fill="#92400e" />
              <circle cx="9" cy="35" r="1.4" fill="#92400e" />
              <circle cx="35" cy="35" r="1.4" fill="#92400e" />
              <path d="M17 16a5 5 0 1 1 8 4.2c-2 1.2-3 2.2-3 4.8" fill="none" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx="22" cy="31" r="2.3" fill="#92400e" />
            </svg>
            {!inStudio && (
              <svg width="36" height="36" viewBox="0 0 36 36" className="mt-1">
                <ellipse cx="18" cy="18" rx="10" ry="14" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
                <rect x="16" y="10" width="4" height="16" rx="2" fill="#b45309" />
              </svg>
            )}
          </div>
          <div className={topRightClass}>
            {/* Super Starman */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_14px_rgba(250,204,21,0.65)]">
              <polygon points="23,4 28,16 42,17 31,26 35,40 23,32 11,40 15,26 4,17 18,16" fill="#facc15" stroke="#ffffff" strokeWidth="1.6" />
              <line x1="19" y1="20" x2="19" y2="25" stroke="#09090b" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="27" y1="20" x2="27" y2="25" stroke="#09090b" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Super Mushroom */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M6 24 C6 9, 40 9, 40 24 Z" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="15" cy="17" r="4" fill="#ffffff" />
              <circle cx="25" cy="13" r="4.2" fill="#ffffff" />
              <circle cx="33" cy="19" r="3.4" fill="#ffffff" />
              <rect x="14" y="24" width="18" height="15" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.4" />
              <line x1="19" y1="28" x2="19" y2="33" stroke="#09090b" strokeWidth="2" strokeLinecap="round" />
              <line x1="27" y1="28" x2="27" y2="33" stroke="#09090b" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Iconic Green Warp Pipe */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 38 : 50} viewBox="0 0 50 50" className="drop-shadow-[0_4px_12px_rgba(34,197,94,0.45)]">
              <rect x="8" y="10" width="34" height="10" rx="2" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.6" />
              <rect x="12" y="20" width="26" height="28" fill="#16a34a" stroke="#86efac" strokeWidth="1.5" />
              <rect x="15" y="12" width="5" height="6" fill="#bbf7d0" fillOpacity="0.65" />
              <rect x="16" y="21" width="4" height="25" fill="#86efac" fillOpacity="0.45" />
            </svg>
          </div>
        </>
      );

    case 'sonic-greenhill':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Spinning Gold Ring */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(250,204,21,0.65)]">
              <circle cx="24" cy="24" r="16" fill="none" stroke="#facc15" strokeWidth="5.5" />
              <circle cx="24" cy="24" r="16" fill="none" stroke="#fef08a" strokeWidth="1.6" strokeDasharray="10 18" />
            </svg>
            {!inStudio && (
              <svg width="36" height="36" viewBox="0 0 36 36" className="mt-1">
                <circle cx="18" cy="18" r="12" fill="none" stroke="#fde047" strokeWidth="4.2" />
              </svg>
            )}
          </div>
          <div className={topRightClass}>
            {/* Chaos Emerald (Cyan) */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_14px_rgba(34,211,238,0.6)]">
              <polygon points="12,10 32,10 40,20 22,38 4,20" fill="#22d3ee" fillOpacity="0.86" stroke="#ecfeff" strokeWidth="1.6" />
              <polygon points="16,12 28,12 31,20 22,32 13,20" fill="#a5f3fc" fillOpacity="0.48" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Green Hill Checkered Grass Strip */}
            <svg width={inStudio ? 46 : 64} height={inStudio ? 28 : 38} viewBox="0 0 64 38">
              <rect x="2" y="2" width="60" height="8" rx="3" fill="#22c55e" stroke="#86efac" strokeWidth="1.2" />
              <rect x="6" y="10" width="13" height="12" fill="#92400e" />
              <rect x="19" y="10" width="13" height="12" fill="#d97706" />
              <rect x="32" y="10" width="13" height="12" fill="#92400e" />
              <rect x="45" y="10" width="13" height="12" fill="#d97706" />
              <rect x="6" y="22" width="13" height="12" fill="#d97706" />
              <rect x="19" y="22" width="13" height="12" fill="#92400e" />
              <rect x="32" y="22" width="13" height="12" fill="#d97706" />
              <rect x="45" y="22" width="13" height="12" fill="#92400e" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Supersonic Speed Boost Chevrons */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 32 : 42} viewBox="0 0 54 42">
              <path d="M6 10l12 11-12 11M20 10l12 11-12 11M34 10l12 11-12 11" fill="none" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      );

    case 'pokemon-pokeball':
      return (
        <>
          <div className={topAnchorClass}>
            <PokeballSvg size={inStudio ? 32 : 40} topColor="#ef4444" />
            {!inStudio && <PokeballSvg size={32} topColor="#2563eb" accent="#ef4444" />}
          </div>
          <div className={topRightClass}>
            {/* Pikachu Electric Tail Bolt */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(250,204,21,0.6)]">
              <path d="M12 38 L18 28 L13 26 L22 15 L17 13 L36 6 L32 22 L25 19 L22 28 L16 32 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* League Gym Badge Octagon */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,4 36,12 36,32 22,40 8,32 8,12" fill="#1e293b" stroke="#facc15" strokeWidth="2" />
              <circle cx="22" cy="22" r="8" fill="#38bdf8" fillOpacity="0.82" stroke="#ffffff" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <PokeballSvg size={inStudio ? 34 : 44} topColor="#9333ea" accent="#f472b6" />
          </div>
        </>
      );

    case 'undertale-soul':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Determination Red Soul Heart */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_12px_rgba(239,68,68,0.65)]">
              <rect x="4" y="4" width="36" height="36" fill="none" stroke="#ffffff" strokeWidth="2" />
              <path d="M22 32 C12 24 10 15 16 13 C19 12 22 16 22 16 C22 16 25 12 28 13 C34 15 32 24 22 32 Z" fill="#ef4444" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Golden SAVE Star */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_14px_rgba(250,204,21,0.7)] motion-safe:animate-[pulse_2.6s_ease-in-out_infinite]">
              <path d="M22 4 L26 18 L40 22 L26 26 L22 40 L18 26 L4 22 L18 18 Z" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Golden Flower + RPG Corner */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M6 28v12h12" fill="none" stroke="#ffffff" strokeWidth="2.4" />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="26" cy="15" rx="3.4" ry="6" fill="#facc15" transform={`rotate(${deg} 26 22)`} />
              ))}
              <circle cx="26" cy="22" r="4" fill="#92400e" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Pixel Bone + RPG Bracket */}
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 44} viewBox="0 0 48 44">
              <path d="M42 26v12H30" fill="none" stroke="#ffffff" strokeWidth="2.4" />
              <path d="M10 18h20M10 14v8M8 16v4M30 14v8M32 16v4" stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'fnaf-fazbear':
      return (
        <>
          {/* Checkered Pizzeria Bottom Trim on Home */}
          {!inStudio && (
            <div
              className="hidden sm:block absolute inset-x-0 bottom-0 h-2 opacity-80"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #a855f7 0 14px, #090612 14px 28px)',
              }}
            />
          )}
          <div className={topAnchorClass}>
            {/* Freddy Top Hat & Bowtie */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(168,85,247,0.5)]">
              <rect x="14" y="6" width="18" height="14" rx="2" fill="#18181b" stroke="#a855f7" strokeWidth="1.5" />
              <line x1="8" y1="20" x2="38" y2="20" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
              <polygon points="10,27 23,33 10,39" fill="#ef4444" />
              <polygon points="36,27 23,33 36,39" fill="#ef4444" />
              <circle cx="23" cy="33" r="3" fill="#b91c1c" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Glowing Animatronic Eyes + Cam Frame */}
            <svg width={inStudio ? 40 : 52} height={inStudio ? 30 : 38} viewBox="0 0 52 38">
              <path d="M4 12V4h10M48 12V4H38M4 26v8h10M48 26v8H38" fill="none" stroke="#22d3ee" strokeWidth="1.8" />
              <circle cx="19" cy="19" r="5" fill="#a855f7" />
              <circle cx="33" cy="19" r="5" fill="#a855f7" />
              <circle cx="19" cy="19" r="2" fill="#ffffff" />
              <circle cx="33" cy="19" r="2" fill="#ffffff" />
              <circle cx="42" cy="10" r="2.5" fill="#ef4444" className="motion-safe:animate-pulse" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Security Reticle + Pizza Slice */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,6 38,36 6,36" fill="#facc15" fillOpacity="0.82" stroke="#f97316" strokeWidth="2" />
              <circle cx="20" cy="24" r="3" fill="#ef4444" />
              <circle cx="26" cy="29" r="2.6" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 42 : 56} height={inStudio ? 28 : 36} viewBox="0 0 56 36">
              <rect x="4" y="6" width="12" height="12" fill="#a855f7" fillOpacity="0.7" />
              <rect x="16" y="6" width="12" height="12" fill="#090612" stroke="#22d3ee" strokeOpacity="0.4" />
              <rect x="28" y="6" width="12" height="12" fill="#a855f7" fillOpacity="0.7" />
              <rect x="40" y="6" width="12" height="12" fill="#090612" stroke="#22d3ee" strokeOpacity="0.4" />
              <rect x="4" y="18" width="12" height="12" fill="#090612" stroke="#22d3ee" strokeOpacity="0.4" />
              <rect x="16" y="18" width="12" height="12" fill="#a855f7" fillOpacity="0.7" />
              <rect x="28" y="18" width="12" height="12" fill="#090612" stroke="#22d3ee" strokeOpacity="0.4" />
              <rect x="40" y="18" width="12" height="12" fill="#a855f7" fillOpacity="0.7" />
            </svg>
          </div>
        </>
      );

    case 'stardew-valley':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Cute Green Junimo Spirit */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_4px_12px_rgba(34,197,94,0.45)]">
              <line x1="22" y1="12" x2="22" y2="5" stroke="#4ade80" strokeWidth="2" />
              <ellipse cx="26" cy="6" rx="4" ry="2.2" fill="#4ade80" />
              <circle cx="22" cy="24" r="12" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.5" />
              <rect x="16" y="21" width="2.6" height="4" rx="1" fill="#052e16" />
              <rect x="25" y="21" width="2.6" height="4" rx="1" fill="#052e16" />
              <line x1="8" y1="22" x2="11" y2="25" stroke="#22c55e" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="36" y1="22" x2="33" y2="25" stroke="#22c55e" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Purple Stardrop Fruit */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44" className="drop-shadow-[0_0_12px_rgba(192,132,252,0.55)]">
              <path d="M22 7 L26 17 L37 19 L29 26 L31 37 L22 32 L13 37 L15 26 L7 19 L18 17 Z" fill="#a855f7" stroke="#f5d0fe" strokeWidth="1.6" />
              <circle cx="22" cy="22" r="3" fill="#fde047" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Sunflower Blossom */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <ellipse key={deg} cx="23" cy="10" rx="3.8" ry="8" fill="#facc15" transform={`rotate(${deg} 23 23)`} />
              ))}
              <circle cx="23" cy="23" r="8" fill="#78350f" stroke="#f59e0b" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Golden Junimo */}
            <svg width={inStudio ? 34 : 42} height={inStudio ? 34 : 42} viewBox="0 0 44 44">
              <line x1="22" y1="12" x2="22" y2="5" stroke="#fde047" strokeWidth="2" />
              <circle cx="22" cy="24" r="12" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.5" />
              <rect x="16" y="21" width="2.6" height="4" rx="1" fill="#451a03" />
              <rect x="25" y="21" width="2.6" height="4" rx="1" fill="#451a03" />
            </svg>
          </div>
        </>
      );

    case 'halo-spartan':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Mjolnir Spartan Helmet Visor Crest */}
            <svg width={inStudio ? 38 : 50} height={inStudio ? 34 : 44} viewBox="0 0 50 44" className="drop-shadow-[0_0_12px_rgba(56,189,248,0.5)]">
              <polygon points="14,6 36,6 44,20 38,38 12,38 6,20" fill="#1e2e20" stroke="#84cc16" strokeWidth="1.8" />
              <polygon points="13,15 37,15 33,28 17,28" fill="#eab308" stroke="#fde047" strokeWidth="1.4" />
              <path d="M18 32h14" stroke="#38bdf8" strokeWidth="2" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Orbital Halo Ring */}
            <svg width={inStudio ? 40 : 52} height={inStudio ? 34 : 44} viewBox="0 0 52 44">
              <ellipse cx="26" cy="22" rx="20" ry="11" fill="none" stroke="#38bdf8" strokeWidth="2.4" transform="rotate(-22 26 22)" />
              <ellipse cx="26" cy="22" rx="16" ry="8" fill="none" stroke="#bae6fd" strokeOpacity="0.6" strokeWidth="1.2" transform="rotate(-22 26 22)" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Energy Shield Honeycomb Hex Cluster */}
            <svg width={inStudio ? 40 : 54} height={inStudio ? 36 : 48} viewBox="0 0 54 48">
              <polygon points="15,6 27,6 33,16 27,26 15,26 9,16" fill="#38bdf8" fillOpacity="0.24" stroke="#38bdf8" strokeWidth="1.6" />
              <polygon points="31,18 43,18 49,28 43,38 31,38 25,28" fill="#84cc16" fillOpacity="0.22" stroke="#84cc16" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* UNSC Chevron Emblem */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 32 : 42} viewBox="0 0 46 42">
              <path d="M8 28 L23 12 L38 28 M14 34 L23 24 L32 34" fill="none" stroke="#84cc16" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      );

    case 'doom-slayer':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Slayer's Mark Crimson Rune */}
            <svg width={inStudio ? 36 : 46} height={inStudio ? 38 : 48} viewBox="0 0 46 48" className="drop-shadow-[0_0_14px_rgba(249,115,22,0.65)]">
              <path d="M23 4v40M13 18l10-12 10 12M10 30h26M16 40l7-8 7 8" fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="23" cy="23" r="4" fill="#dc2626" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Crucible Blade Crossguard */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(220,38,38,0.65)]">
              <path d="M12 36 L34 10 L38 14 L18 40 Z" fill="#ef4444" stroke="#fde047" strokeWidth="1.4" />
              <path d="M10 26l14 14" stroke="#f97316" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 50} height={inStudio ? 34 : 44} viewBox="0 0 50 44">
              <polygon points="8,36 16,12 25,22 34,8 42,36" fill="#dc2626" fillOpacity="0.34" stroke="#f97316" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="none" stroke="#dc2626" strokeWidth="2.2" />
              <path d="M22 9v26M13 18l9-9 9 9" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'portal-aperture':
      return (
        <>
          <div className={topAnchorClass}>
            {/* Blue Portal Oval */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 42 : 56} viewBox="0 0 44 56" className="drop-shadow-[0_0_16px_rgba(14,165,233,0.7)]">
              <ellipse cx="22" cy="28" rx="14" ry="22" fill="#0ea5e9" fillOpacity="0.26" stroke="#38bdf8" strokeWidth="3.4" />
              <ellipse cx="22" cy="28" rx="9" ry="15" fill="#bae6fd" fillOpacity="0.22" stroke="#e0f2fe" strokeWidth="1.2" strokeDasharray="5 3" />
            </svg>
          </div>
          <div className={topRightClass}>
            {/* Orange Portal Oval */}
            <svg width={inStudio ? 34 : 44} height={inStudio ? 42 : 56} viewBox="0 0 44 56" className="drop-shadow-[0_0_16px_rgba(249,115,22,0.7)]">
              <ellipse cx="22" cy="28" rx="14" ry="22" fill="#f97316" fillOpacity="0.26" stroke="#fb923c" strokeWidth="3.4" />
              <ellipse cx="22" cy="28" rx="9" ry="15" fill="#fed7aa" fillOpacity="0.22" stroke="#ffedd5" strokeWidth="1.2" strokeDasharray="5 3" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            {/* Weighted Companion Cube with Pink Heart */}
            <svg width={inStudio ? 34 : 46} height={inStudio ? 34 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_4px_12px_rgba(244,114,182,0.45)]">
              <rect x="6" y="6" width="34" height="34" rx="4" fill="#334155" stroke="#e2e8f0" strokeWidth="2" />
              <rect x="12" y="12" width="22" height="22" rx="2" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.4" />
              <circle cx="23" cy="23" r="8" fill="#f8fafc" />
              <path d="M23 27 C19 24 18 20 20.5 19 C22 18.5 23 20 23 20 C23 20 24 18.5 25.5 19 C28 20 27 24 23 27 Z" fill="#ec4899" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            {/* Aperture Science 8-Blade Shutter */}
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="motion-safe:animate-[spin_24s_linear_infinite]">
              <circle cx="24" cy="24" r="20" fill="none" stroke="#0ea5e9" strokeWidth="2" />
              <circle cx="24" cy="24" r="10" fill="none" stroke="#f97316" strokeWidth="1.6" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1="24"
                  y1="4"
                  x2="31"
                  y2="16"
                  stroke="#e2e8f0"
                  strokeWidth="1.6"
                  transform={`rotate(${deg} 24 24)`}
                />
              ))}
            </svg>
          </div>
        </>
      );

    case 'starwars-saber':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]">
              <line x1="8" y1="40" x2="36" y2="12" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
              <line x1="8" y1="40" x2="15" y2="33" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(239,68,68,0.65)]">
              <line x1="40" y1="40" x2="12" y2="12" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
              <line x1="40" y1="40" x2="33" y2="33" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.8" />
              <circle cx="17" cy="17" r="4" fill="none" stroke="#94a3b8" strokeWidth="1.6" />
              <line x1="6" y1="22" x2="38" y2="22" stroke="#38bdf8" strokeWidth="1.2" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5 3" />
              <polygon points="22,10 27,22 22,34 17,22" fill="#ef4444" fillOpacity="0.65" />
            </svg>
          </div>
        </>
      );

    case 'matrix-code':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 38 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_12px_rgba(34,197,94,0.6)]">
              <path d="M10 8v28M20 12v28M30 8v32M40 14v24" stroke="#22c55e" strokeWidth="2.4" strokeDasharray="4 4" strokeLinecap="round" />
              <circle cx="20" cy="40" r="2.6" fill="#bbf7d0" />
              <circle cx="30" cy="40" r="2.6" fill="#bbf7d0" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 30 : 38} viewBox="0 0 46 38">
              <rect x="4" y="10" width="16" height="10" rx="5" fill="#09090b" stroke="#22c55e" strokeWidth="1.8" />
              <rect x="26" y="10" width="16" height="10" rx="5" fill="#09090b" stroke="#22c55e" strokeWidth="1.8" />
              <line x1="20" y1="15" x2="26" y2="15" stroke="#4ade80" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 30 : 38} viewBox="0 0 44 38">
              <rect x="8" y="12" width="28" height="12" rx="6" fill="#ef4444" stroke="#fca5a5" strokeWidth="1.4" transform="rotate(-14 22 18)" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 30 : 38} viewBox="0 0 44 38">
              <rect x="8" y="12" width="28" height="12" rx="6" fill="#3b82f6" stroke="#93c5fd" strokeWidth="1.4" transform="rotate(14 22 18)" />
            </svg>
          </div>
        </>
      );

    case 'backtothefuture-delorean':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]">
              <rect x="8" y="6" width="30" height="34" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.8" />
              <path d="M23 24 L14 14 M23 24 L32 14 M23 24 V36" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
              <circle cx="23" cy="24" r="4" fill="#e0f2fe" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 40 : 52} height={inStudio ? 30 : 36} viewBox="0 0 52 36">
              <rect x="4" y="8" width="44" height="20" rx="3" fill="#0f172a" stroke="#f97316" strokeWidth="1.8" />
              <line x1="10" y1="15" x2="42" y2="15" stroke="#f97316" strokeWidth="2.4" strokeDasharray="6 3" />
              <line x1="10" y1="21" x2="42" y2="21" stroke="#22c55e" strokeWidth="2.4" strokeDasharray="8 3" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 44 : 56} height={inStudio ? 28 : 34} viewBox="0 0 56 34">
              <path d="M4 12h48M8 22h40" stroke="#f97316" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M12 17h32" stroke="#facc15" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="none" stroke="#38bdf8" strokeWidth="2" />
              <path d="M22 10v12l8 4" fill="none" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'jurassic-park':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(245,158,11,0.55)]">
              <circle cx="23" cy="23" r="18" fill="#dc2626" fillOpacity="0.82" stroke="#f59e0b" strokeWidth="2.4" />
              <ellipse cx="23" cy="23" rx="8" ry="11" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.2" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <ellipse cx="23" cy="23" rx="13" ry="17" fill="#f59e0b" fillOpacity="0.72" stroke="#fde68a" strokeWidth="1.8" />
              <path d="M18 22l10 2M23 16v14" stroke="#451a03" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 42} viewBox="0 0 48 42">
              <path d="M8 38 Q16 14 24 34 Q32 10 40 38" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M12 10l6 24M22 8l2 26M32 12l-4 22" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'ghostbusters-ectoplasm':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(74,222,128,0.55)]">
              <circle cx="23" cy="23" r="16" fill="#4ade80" fillOpacity="0.22" stroke="#ef4444" strokeWidth="3.2" />
              <circle cx="23" cy="23" r="7" fill="#f8fafc" fillOpacity="0.88" />
              <line x1="12" y1="12" x2="34" y2="34" stroke="#ef4444" strokeWidth="3.2" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 42} viewBox="0 0 48 42">
              <rect x="8" y="14" width="32" height="16" rx="3" fill="#1e293b" stroke="#fb923c" strokeWidth="1.8" />
              <polygon points="14,14 20,6 28,6 34,14" fill="#4ade80" fillOpacity="0.45" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 32 : 40} viewBox="0 0 48 40">
              <path d="M6 26 Q18 10 26 22 T42 14" fill="none" stroke="#fb923c" strokeWidth="3" strokeLinecap="round" />
              <path d="M6 30 Q20 18 30 26 T42 18" fill="none" stroke="#fde047" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M12 28 C12 14 32 14 32 28 C32 34 26 36 22 34 C18 36 12 34 12 28 Z" fill="#4ade80" fillOpacity="0.72" />
              <circle cx="18" cy="22" r="2" fill="#052e16" />
              <circle cx="26" cy="22" r="2" fill="#052e16" />
            </svg>
          </div>
        </>
      );

    case 'johnwick-continental':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(234,179,8,0.55)]">
              <circle cx="23" cy="23" r="16" fill="#eab308" fillOpacity="0.88" stroke="#fef08a" strokeWidth="2" />
              <circle cx="23" cy="23" r="11" fill="none" stroke="#713f12" strokeWidth="1.5" strokeDasharray="3 2" />
              <polygon points="23,15 28,23 23,31 18,23" fill="#713f12" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <circle cx="23" cy="23" r="15" fill="none" stroke="#c084fc" strokeWidth="2" />
              <path d="M23 6v34M6 23h34" stroke="#eab308" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 30 : 38} viewBox="0 0 48 38">
              <rect x="6" y="10" width="36" height="18" rx="3" fill="#18181b" stroke="#eab308" strokeWidth="1.8" />
              <circle cx="24" cy="19" r="5" fill="#dc2626" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 44} height={inStudio ? 32 : 40} viewBox="0 0 44 40">
              <rect x="8" y="12" width="28" height="16" rx="2" fill="none" stroke="#c084fc" strokeWidth="1.8" />
              <line x1="14" y1="20" x2="30" y2="20" stroke="#eab308" strokeWidth="2.2" />
            </svg>
          </div>
        </>
      );

    case 'lotr-onering':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(245,158,11,0.65)]">
              <circle cx="24" cy="24" r="16" fill="none" stroke="#f59e0b" strokeWidth="4.6" />
              <circle cx="24" cy="24" r="13" fill="none" stroke="#fef08a" strokeWidth="1.2" strokeDasharray="4 3" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M23 8 C14 16 14 30 23 38 C32 30 32 16 23 8 Z" fill="#10b981" fillOpacity="0.68" stroke="#6ee7b7" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 42} viewBox="0 0 48 42">
              <ellipse cx="24" cy="21" rx="18" ry="10" fill="#dc2626" fillOpacity="0.45" stroke="#f59e0b" strokeWidth="1.8" />
              <ellipse cx="24" cy="21" rx="3" ry="8" fill="#09090b" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 36 : 46} viewBox="0 0 44 46">
              <path d="M22 6v32M14 30h16" stroke="#cbd5e1" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'tron-grid':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(34,211,238,0.7)] motion-safe:animate-[spin_18s_linear_infinite]">
              <circle cx="24" cy="24" r="17" fill="none" stroke="#22d3ee" strokeWidth="3.6" />
              <circle cx="24" cy="24" r="10" fill="none" stroke="#bae6fd" strokeWidth="2" strokeDasharray="8 4" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(249,115,22,0.65)]">
              <circle cx="24" cy="24" r="17" fill="none" stroke="#f97316" strokeWidth="3.6" />
              <circle cx="24" cy="24" r="10" fill="none" stroke="#fed7aa" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 42 : 54} height={inStudio ? 30 : 38} viewBox="0 0 54 38">
              <path d="M4 32 L18 10 H50 M4 22 H46" fill="none" stroke="#22d3ee" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 42 : 54} height={inStudio ? 30 : 38} viewBox="0 0 54 38">
              <path d="M50 32 L36 10 H4 M50 22 H8" fill="none" stroke="#f97316" strokeWidth="2" />
            </svg>
          </div>
        </>
      );

    case 'toy-story':
      return (
        <>
          <div className={topAnchorClass}>
            <CloudSvg width={inStudio ? 60 : 80} />
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(168,85,247,0.55)]">
              <circle cx="23" cy="23" r="16" fill="#a855f7" fillOpacity="0.34" stroke="#84cc16" strokeWidth="2.4" />
              <polygon points="23,11 26,19 35,19 28,24 31,33 23,28 15,33 18,24 11,19 20,19" fill="#facc15" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="#facc15" stroke="#2563eb" strokeWidth="2" />
              <polygon points="22,11 26,19 34,20 28,25 29,33 22,29 15,33 16,25 10,20 18,19" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <CloudSvg width={inStudio ? 56 : 74} />
          </div>
        </>
      );

    case 'interstellar-gargantua':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 40 : 54} height={inStudio ? 32 : 42} viewBox="0 0 54 42" className="drop-shadow-[0_0_16px_rgba(251,191,36,0.65)]">
              <ellipse cx="27" cy="21" rx="23" ry="7" fill="none" stroke="#fbbf24" strokeWidth="2.6" />
              <circle cx="27" cy="21" r="9" fill="#05070e" stroke="#fde68a" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M10 6v32M22 6v32M34 6v32M6 16h32M6 28h32" stroke="#60a5fa" strokeOpacity="0.65" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="14" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 3" />
              <circle cx="22" cy="22" r="4" fill="#fef3c7" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 34 : 44} viewBox="0 0 46 44">
              <polygon points="23,6 38,36 8,36" fill="none" stroke="#60a5fa" strokeWidth="2" />
              <polygon points="23,14 31,32 15,32" fill="#fbbf24" fillOpacity="0.45" />
            </svg>
          </div>
        </>
      );

    case 'breakingbad-crystal':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 34 : 44} viewBox="0 0 48 44" className="drop-shadow-[0_0_12px_rgba(56,189,248,0.55)]">
              <rect x="6" y="8" width="22" height="22" rx="3" fill="#15803d" stroke="#86efac" strokeWidth="1.6" />
              <rect x="22" y="16" width="20" height="20" rx="3" fill="#166534" stroke="#fde047" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]">
              <polygon points="23,6 37,22 23,40 9,22" fill="#38bdf8" fillOpacity="0.82" stroke="#e0f2fe" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M17 8h10v8l8 16a3 3 0 0 1-3 4H12a3 3 0 0 1-3-4l8-16Z" fill="#38bdf8" fillOpacity="0.35" stroke="#bae6fd" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 30 : 38} viewBox="0 0 46 38">
              <ellipse cx="23" cy="24" rx="18" ry="5" fill="#09090b" stroke="#facc15" strokeWidth="1.4" />
              <path d="M13 24 L16 10 H30 L33 24 Z" fill="#09090b" stroke="#facc15" strokeWidth="1.4" />
            </svg>
          </div>
        </>
      );

    case 'squidgame-arena':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 42 : 56} height={inStudio ? 28 : 36} viewBox="0 0 56 36" className="drop-shadow-[0_0_12px_rgba(236,72,153,0.6)]">
              <circle cx="11" cy="18" r="7" fill="none" stroke="#ec4899" strokeWidth="2.4" />
              <polygon points="28,10 36,25 20,25" fill="none" stroke="#f8fafc" strokeWidth="2.2" />
              <rect x="40" y="11" width="13" height="13" fill="none" stroke="#14b8a6" strokeWidth="2.4" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="#ec4899" fillOpacity="0.22" stroke="#ec4899" strokeWidth="2.2" />
              <polygon points="22,12 31,29 13,29" fill="none" stroke="#f8fafc" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="#f59e0b" fillOpacity="0.26" stroke="#fde047" strokeWidth="2" />
              <polygon points="22,13 24,19 31,20 26,24 27,31 22,27 17,31 18,24 13,20 20,19" fill="#fde047" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <rect x="8" y="8" width="28" height="28" rx="4" fill="#14b8a6" fillOpacity="0.25" stroke="#14b8a6" strokeWidth="2.2" />
            </svg>
          </div>
        </>
      );

    case 'mandalorian-beskar':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(203,213,225,0.5)]">
              <path d="M11 10 Q23 5 35 10 L36 36 L26 40 L26 24 L20 24 L20 40 L10 36 Z" fill="#cbd5e1" fillOpacity="0.75" stroke="#f8fafc" strokeWidth="1.4" />
              <path d="M13 19 H33 L26 25 V38 H20 V25 Z" fill="#090d16" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="16" fill="none" stroke="#f59e0b" strokeWidth="2" />
              <path d="M14 28 C14 18 30 18 30 28" fill="none" stroke="#fde047" strokeWidth="2.2" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 32 : 40} viewBox="0 0 46 40">
              <polygon points="8,8 38,8 33,32 13,32" fill="#334155" stroke="#cbd5e1" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M12 34L32 10M24 34L36 20" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'theboys-vought':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 38 : 48} viewBox="0 0 44 48" className="drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]">
              <rect x="14" y="8" width="16" height="32" rx="6" fill="#38bdf8" fillOpacity="0.75" stroke="#bae6fd" strokeWidth="2" />
              <rect x="17" y="4" width="10" height="5" rx="1" fill="#cbd5e1" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 40 : 52} height={inStudio ? 30 : 38} viewBox="0 0 52 38">
              <line x1="6" y1="14" x2="46" y2="8" stroke="#ef4444" strokeWidth="3.4" strokeLinecap="round" />
              <line x1="6" y1="24" x2="46" y2="30" stroke="#ef4444" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,6 26,18 38,19 28,26 31,38 22,31 13,38 16,26 6,19 18,18" fill="#facc15" fillOpacity="0.86" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M12 10 L22 34 L32 10" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </>
      );

    case 'peakyblinders-garrison':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 30 : 38} viewBox="0 0 48 38" className="drop-shadow-[0_0_10px_rgba(217,119,6,0.5)]">
              <ellipse cx="26" cy="24" rx="18" ry="6" fill="#1c1917" stroke="#d97706" strokeWidth="1.6" />
              <path d="M8 22 C10 10 38 10 40 22 Z" fill="#292524" stroke="#f59e0b" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="none" stroke="#d97706" strokeWidth="2.2" />
              <path d="M22 10v12l7 4" fill="none" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <rect x="12" y="10" width="20" height="24" rx="3" fill="#d97706" fillOpacity="0.55" stroke="#fde68a" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="6" fill="#dc2626" fillOpacity="0.75" />
              <circle cx="22" cy="22" r="14" fill="none" stroke="#dc2626" strokeOpacity="0.5" strokeWidth="1.5" />
            </svg>
          </div>
        </>
      );

    case 'wednesday-nevermore':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_12px_rgba(139,92,246,0.55)]">
              <circle cx="24" cy="24" r="18" fill="#18122b" stroke="#e2e8f0" strokeWidth="1.8" />
              <line x1="24" y1="6" x2="24" y2="42" stroke="#8b5cf6" strokeWidth="1.6" />
              <line x1="6" y1="24" x2="42" y2="24" stroke="#8b5cf6" strokeWidth="1.6" />
              <circle cx="24" cy="24" r="9" fill="none" stroke="#e2e8f0" strokeOpacity="0.6" strokeWidth="1.2" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M26 8a14 14 0 1 0 10 22 11 11 0 1 1-10-22z" fill="#e2e8f0" fillOpacity="0.86" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M6 38 L22 18 M6 38 L34 38 M6 38 L10 12" stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="1.5" />
              <path d="M10 24 Q18 26 20 38" fill="none" stroke="#8b5cf6" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M12 30 Q22 10 34 22 Q24 26 12 30 Z" fill="#8b5cf6" fillOpacity="0.78" />
            </svg>
          </div>
        </>
      );

    case 'fallout-vaulttec':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_12px_rgba(34,197,94,0.55)]">
              <circle cx="24" cy="24" r="18" fill="#1e3a8a" fillOpacity="0.75" stroke="#facc15" strokeWidth="2.4" />
              <circle cx="24" cy="24" r="5" fill="#22c55e" />
              <path d="M24 24 L15 11 H33 Z M24 24 L10 32 L17 38 Z M24 24 L38 32 L31 38 Z" fill="#facc15" fillOpacity="0.82" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 32 : 40} viewBox="0 0 48 40">
              <rect x="6" y="8" width="36" height="24" rx="4" fill="#052e16" stroke="#22c55e" strokeWidth="2" />
              <path d="M12 20h6l3-6 4 12 3-6h8" fill="none" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 3" />
              <circle cx="22" cy="22" r="7" fill="#1e293b" stroke="#facc15" strokeWidth="1.5" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="13" fill="#b45309" stroke="#facc15" strokeWidth="2" />
              <circle cx="22" cy="22" r="6" fill="none" stroke="#fef08a" strokeWidth="1.5" />
            </svg>
          </div>
        </>
      );

    case 'gta-vicecity':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 38 : 50} height={inStudio ? 36 : 46} viewBox="0 0 50 46" className="drop-shadow-[0_0_14px_rgba(244,114,182,0.65)]">
              <circle cx="25" cy="23" r="16" fill="#f472b6" fillOpacity="0.86" />
              <line x1="8" y1="24" x2="42" y2="24" stroke="#180c24" strokeWidth="2.4" />
              <line x1="10" y1="30" x2="40" y2="30" stroke="#180c24" strokeWidth="2.6" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 38 : 48} viewBox="0 0 46 48">
              <path d="M23 44 V18 M23 18 Q12 10 6 18 M23 18 Q34 10 40 18 M23 18 Q14 22 10 30 M23 18 Q32 22 36 30" fill="none" stroke="#22d3ee" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 30 : 38} viewBox="0 0 48 38">
              <rect x="6" y="10" width="36" height="18" rx="4" fill="none" stroke="#f472b6" strokeWidth="2.2" />
              <line x1="12" y1="19" x2="36" y2="19" stroke="#22d3ee" strokeWidth="2" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,6 26,18 38,19 28,26 31,38 22,31 13,38 16,26 6,19 18,18" fill="#22d3ee" />
            </svg>
          </div>
        </>
      );

    case 'rdr2-outlaw':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 40 : 52} height={inStudio ? 32 : 42} viewBox="0 0 52 42" className="drop-shadow-[0_0_12px_rgba(220,38,38,0.6)]">
              <ellipse cx="26" cy="28" rx="22" ry="6" fill="#090707" stroke="#f59e0b" strokeWidth="1.5" />
              <path d="M14 28 L18 11 L26 15 L34 11 L38 28 Z" fill="#1c0c0a" stroke="#dc2626" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,6 26,17 38,18 29,25 31,37 22,30 13,37 15,25 6,18 18,17" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="none" stroke="#dc2626" strokeWidth="2.2" />
              <circle cx="22" cy="22" r="5" fill="#dc2626" />
              <line x1="22" y1="4" x2="22" y2="40" stroke="#f59e0b" strokeWidth="1.4" />
              <line x1="4" y1="22" x2="40" y2="22" stroke="#f59e0b" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M10 34 Q22 10 34 34" fill="none" stroke="#f59e0b" strokeWidth="2.4" />
              <circle cx="22" cy="18" r="4" fill="#dc2626" />
            </svg>
          </div>
        </>
      );

    case 'cuphead-inkwell':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(239,68,68,0.55)]">
              <path d="M10 18h20v12a10 10 0 0 1-20 0Z" fill="#f8fafc" stroke="#09090b" strokeWidth="2" />
              <path d="M30 21h5a3.5 3.5 0 0 1 0 7h-5" fill="none" stroke="#f8fafc" strokeWidth="2.4" />
              <path d="M18 18 L14 8 L22 6" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="14" fill="#f472b6" fillOpacity="0.28" stroke="#f472b6" strokeWidth="2.4" />
              <path d="M22 12v20M12 22h20" stroke="#f472b6" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 34 : 42} viewBox="0 0 46 42">
              <path d="M14 34 V12 L34 8 V30" fill="none" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="11" cy="34" r="4.5" fill="#fbbf24" />
              <circle cx="31" cy="30" r="4.5" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <rect x="8" y="8" width="28" height="28" rx="4" fill="#18181b" stroke="#fbbf24" strokeWidth="2" />
              <circle cx="16" cy="16" r="2.6" fill="#f8fafc" />
              <circle cx="28" cy="28" r="2.6" fill="#f8fafc" />
              <circle cx="22" cy="22" r="2.6" fill="#ef4444" />
            </svg>
          </div>
        </>
      );

    case 'kirby-dreamland':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 38 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(253,224,71,0.65)]">
              <polygon points="24,4 29,17 43,18 32,26 36,40 24,32 12,40 16,26 5,18 19,17" fill="#fde047" stroke="#f59e0b" strokeWidth="1.6" />
              <circle cx="24" cy="24" r="7.5" fill="#f472b6" />
              <circle cx="21.5" cy="22.5" r="1.2" fill="#0f172a" />
              <circle cx="26.5" cy="22.5" r="1.2" fill="#0f172a" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <path d="M22 36 C11 27 9 17 16 14 C19 13 22 17 22 17 C22 17 25 13 28 14 C35 17 33 27 22 36 Z" fill="#f472b6" stroke="#fbcfe8" strokeWidth="1.4" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <CloudSvg width={inStudio ? 54 : 72} />
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="14" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
              <path d="M10 18h24" stroke="#ffffff" strokeWidth="2.4" />
              <circle cx="22" cy="14" r="3" fill="#fde047" />
            </svg>
          </div>
        </>
      );

    case 'resident-umbrella':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(220,38,38,0.65)]">
              <polygon points="24,4 38,12 38,36 24,44 10,36 10,12" fill="#09090b" stroke="#e2e8f0" strokeWidth="1.8" />
              <polygon points="24,24 24,4 38,12" fill="#dc2626" />
              <polygon points="24,24 38,36 24,44" fill="#dc2626" />
              <polygon points="24,24 10,36 10,12" fill="#dc2626" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <rect x="14" y="8" width="16" height="28" rx="4" fill="#22c55e" fillOpacity="0.45" stroke="#4ade80" strokeWidth="1.8" />
              <path d="M16 18 C22 14 22 24 28 20 M16 26 C22 22 22 32 28 28" fill="none" stroke="#86efac" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="14" fill="none" stroke="#dc2626" strokeWidth="2.2" />
              <circle cx="22" cy="15" r="5" fill="none" stroke="#ef4444" strokeWidth="1.8" />
              <circle cx="16" cy="26" r="5" fill="none" stroke="#ef4444" strokeWidth="1.8" />
              <circle cx="28" cy="26" r="5" fill="none" stroke="#ef4444" strokeWidth="1.8" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 38 : 48} height={inStudio ? 30 : 38} viewBox="0 0 48 38">
              <rect x="6" y="8" width="36" height="22" rx="3" fill="#09090b" stroke="#22c55e" strokeWidth="1.6" />
              <path d="M10 19h8l3-5 4 10 3-5h10" fill="none" stroke="#22c55e" strokeWidth="2" />
            </svg>
          </div>
        </>
      );

    case 'lastofus-fireflies':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(250,204,21,0.55)]">
              <ellipse cx="23" cy="24" rx="5" ry="12" fill="#facc15" />
              <path d="M23 20 Q10 10 12 24 Q16 26 23 22 M23 20 Q36 10 34 24 Q30 26 23 22" fill="#bef264" fillOpacity="0.72" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M23 8 C13 18 13 32 23 38 C33 32 33 18 23 8 Z" fill="#84cc16" fillOpacity="0.78" stroke="#d9f99d" strokeWidth="1.6" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="14" cy="18" r="4" fill="#facc15" className="motion-safe:animate-pulse" />
              <circle cx="28" cy="28" r="3" fill="#fde047" />
              <circle cx="24" cy="12" r="2.5" fill="#bef264" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="none" stroke="#84cc16" strokeWidth="2" />
              <path d="M12 22h20M22 12v20" stroke="#facc15" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
        </>
      );

    case 'pacman-arcade':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_14px_rgba(250,204,21,0.65)]">
              <path d="M23 23 L37 13 A17 17 0 1 0 37 33 Z" fill="#facc15" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46" className="drop-shadow-[0_0_12px_rgba(244,114,182,0.55)]">
              <path d="M11 36 V20 A12 12 0 0 1 35 20 V36 L29 31 L23 36 L17 31 Z" fill="#f472b6" />
              <circle cx="19" cy="20" r="3" fill="#ffffff" />
              <circle cx="27" cy="20" r="3" fill="#ffffff" />
              <circle cx="20" cy="20" r="1.4" fill="#1d4ed8" />
              <circle cx="28" cy="20" r="1.4" fill="#1d4ed8" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M11 36 V20 A12 12 0 0 1 35 20 V36 L29 31 L23 36 L17 31 Z" fill="#22d3ee" />
              <circle cx="19" cy="20" r="3" fill="#ffffff" />
              <circle cx="27" cy="20" r="3" fill="#ffffff" />
              <circle cx="20" cy="20" r="1.4" fill="#1d4ed8" />
              <circle cx="28" cy="20" r="1.4" fill="#1d4ed8" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 42 : 52} height={inStudio ? 28 : 36} viewBox="0 0 52 36">
              <rect x="4" y="6" width="44" height="24" rx="4" fill="none" stroke="#3b82f6" strokeWidth="2.4" />
              <circle cx="16" cy="18" r="3" fill="#fef08a" />
              <circle cx="26" cy="18" r="3" fill="#fef08a" />
              <circle cx="36" cy="18" r="4.5" fill="#facc15" />
            </svg>
          </div>
        </>
      );

    case 'metroid-samus':
      return (
        <>
          <div className={topAnchorClass}>
            <svg width={inStudio ? 36 : 48} height={inStudio ? 36 : 48} viewBox="0 0 48 48" className="drop-shadow-[0_0_14px_rgba(249,115,22,0.65)]">
              <circle cx="24" cy="24" r="17" fill="none" stroke="#f97316" strokeWidth="3.2" />
              <path d="M12 18 L24 10 L36 18 L32 30 L24 35 L16 30 Z" fill="#22d3ee" fillOpacity="0.8" />
            </svg>
          </div>
          <div className={topRightClass}>
            <svg width={inStudio ? 36 : 46} height={inStudio ? 36 : 46} viewBox="0 0 46 46">
              <path d="M11 24 A12 12 0 0 1 35 24 C35 31 29 34 23 34 C17 34 11 31 11 24 Z" fill="#4ade80" fillOpacity="0.45" stroke="#22d3ee" strokeWidth="1.8" />
              <circle cx="19" cy="22" r="2.8" fill="#ef4444" />
              <circle cx="27" cy="22" r="2.8" fill="#ef4444" />
            </svg>
          </div>
          <div className={bottomLeftClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="15" fill="#f97316" fillOpacity="0.28" stroke="#facc15" strokeWidth="2" />
              <path d="M10 22h24" stroke="#ef4444" strokeWidth="2.4" />
            </svg>
          </div>
          <div className={bottomRightClass}>
            <svg width={inStudio ? 34 : 44} height={inStudio ? 34 : 44} viewBox="0 0 44 44">
              <polygon points="22,6 36,14 36,30 22,38 8,30 8,14" fill="none" stroke="#22d3ee" strokeWidth="2" />
              <circle cx="22" cy="22" r="5" fill="#f97316" />
            </svg>
          </div>
        </>
      );

    default:
      return null;
  }
};
