import React from 'react';
import { UiGlassMode, useCustomThemeBackground } from '../utils/uiGlassTheme';

interface CustomThemeBackgroundLayerProps {
  glassMode: UiGlassMode;
  inStudio?: boolean;
}

export const CustomThemeBackgroundLayer: React.FC<CustomThemeBackgroundLayerProps> = ({
  glassMode,
  inStudio = false,
}) => {
  const [customBg] = useCustomThemeBackground();

  if (glassMode === 'frutiger-aero') {
    return (
      <div
        aria-hidden="true"
        data-testid="frutiger-aero-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
      >
        <img
          src="/assets/aistudio/seedream-4_1__1d5e79e6.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            opacity: inStudio ? 0.72 : 0.94,
            filter: inStudio ? 'saturate(1.08) brightness(0.84)' : 'saturate(1.12) brightness(0.95)',
          }}
        />
        {/* Dynamic caustic underwater light shimmer */}
        <div
          className="absolute inset-0 aero-caustic-layer"
          style={{
            background:
              'radial-gradient(ellipse 68% 42% at 24% 18%, rgba(165, 243, 252, 0.24) 0%, transparent 65%), radial-gradient(ellipse 56% 38% at 78% 26%, rgba(110, 231, 183, 0.2) 0%, transparent 62%)',
          }}
        />
        {/* Oceanic readability scrim so white UI typography remains crisp */}
        <div
          className="absolute inset-0"
          style={{
            background: inStudio
              ? 'linear-gradient(180deg, rgba(4, 24, 38, 0.56) 0%, rgba(5, 32, 48, 0.48) 52%, rgba(3, 22, 36, 0.66) 100%)'
              : 'linear-gradient(180deg, rgba(3, 24, 38, 0.36) 0%, rgba(4, 32, 46, 0.3) 50%, rgba(2, 22, 34, 0.52) 100%)',
          }}
        />
      </div>
    );
  }

  if (glassMode === 'win7-aero') {
    return (
      <div
        aria-hidden="true"
        data-testid="win7-aero-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
        style={{
          background:
            'radial-gradient(ellipse 68% 54% at 14% 8%, #47e4ff 0%, #149be0 32%, #064196 72%, #021c54 100%)',
        }}
      >
        {/* Aurora emerald & turquoise atmosphere glow matching Windows 7 Aurora */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 64% 58% at 88% 56%, rgba(31, 217, 154, 0.58) 0%, rgba(16, 178, 162, 0.28) 44%, transparent 74%), radial-gradient(ellipse 52% 42% at 62% 14%, rgba(56, 216, 255, 0.45) 0%, transparent 68%), radial-gradient(ellipse 56% 42% at 82% 94%, rgba(12, 168, 128, 0.55) 0%, transparent 72%)',
          }}
        />

        {/* Sweeping translucent Aurora waves & bright cyan ribbons */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="win7AuroraWave1" x1="0%" y1="0%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#8bf2ff" stopOpacity="0.4" />
              <stop offset="48%" stopColor="#1bd8be" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#04378a" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="win7AuroraWave2" x1="100%" y1="10%" x2="0%" y2="90%">
              <stop offset="0%" stopColor="#52f2c8" stopOpacity="0.34" />
              <stop offset="52%" stopColor="#26b8f2" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#032668" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="win7AuroraWave3" x1="0%" y1="50%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#38d9ff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#1ee2a8" stopOpacity="0.14" />
            </linearGradient>
          </defs>
          {/* Upper left sweeping arc */}
          <path
            d="M-120,-40 L1520,-40 L1520,280 C1140,340 720,300 320,160 C80,75 -60,20 -120,-40 Z"
            fill="url(#win7AuroraWave1)"
          />
          {/* Deep sweeping central aurora sweep */}
          <path
            d="M-120,240 C260,120 680,180 1120,420 C1280,505 1420,560 1560,570 L1560,820 C1180,820 820,660 440,560 C160,485 -40,520 -120,580 Z"
            fill="url(#win7AuroraWave2)"
          />
          {/* Glossy translucent arc from lower left to upper right */}
          <path
            d="M-100,660 C260,440 740,260 1540,40 L1540,260 C1020,420 560,640 -100,790 Z"
            fill="url(#win7AuroraWave3)"
          />
          {/* Crisp luminous aurora crest edges */}
          <path
            d="M-80,185 C320,310 820,310 1520,65"
            fill="none"
            stroke="rgba(204, 249, 255, 0.34)"
            strokeWidth="2.5"
          />
          <path
            d="M-60,315 C420,360 880,470 1480,695"
            fill="none"
            stroke="rgba(165, 243, 252, 0.28)"
            strokeWidth="2"
          />
        </svg>

        {/* Signature bright horizontal Aurora horizon light beam */}
        <div
          className="absolute inset-x-0"
          style={{
            top: '77%',
            height: '26px',
            transform: 'translateY(-50%)',
            background:
              'linear-gradient(180deg, rgba(56,225,255,0) 0%, rgba(165,243,252,0.52) 45%, rgba(255,255,255,0.78) 50%, rgba(110,231,183,0.45) 56%, rgba(14,165,233,0) 100%)',
            opacity: inStudio ? 0.32 : 0.78,
          }}
        />

        {/* Subtle Studio/Desktop contrast scrim */}
        <div
          className="absolute inset-0"
          style={{
            background: inStudio
              ? 'linear-gradient(180deg, rgba(4, 22, 54, 0.44) 0%, rgba(5, 28, 66, 0.36) 55%, rgba(2, 16, 42, 0.56) 100%)'
              : 'linear-gradient(180deg, rgba(4, 20, 48, 0.14) 0%, rgba(4, 22, 52, 0.1) 55%, rgba(2, 14, 38, 0.26) 100%)',
          }}
        />
      </div>
    );
  }

  if (glassMode === 'frosted') {
    return (
      <div
        aria-hidden="true"
        data-testid="frosted-liquid-glass-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
        style={{
          background: inStudio
            ? 'linear-gradient(180deg, #1b2d45 0%, #101b2c 52%, #0a1220 100%)'
            : 'linear-gradient(180deg, #4b6d8f 0%, #314b6a 44%, #1a2840 100%)',
        }}
      >
        {/* Serene luminous blush-rose & sky-blue caustic glow behind the floating liquid glass UI */}
        <div
          className="absolute inset-0 frosted-liquid-ambient-waves"
          style={{
            opacity: inStudio ? 0.6 : 0.94,
            background: [
              'radial-gradient(ellipse 46% 36% at 50% 42%, rgba(244, 178, 198, 0.36) 0%, rgba(167, 139, 250, 0.16) 44%, transparent 74%)',
              'radial-gradient(ellipse 52% 40% at 16% 18%, rgba(186, 220, 252, 0.3) 0%, transparent 70%)',
              'radial-gradient(ellipse 50% 38% at 86% 24%, rgba(125, 190, 245, 0.28) 0%, transparent 70%)',
              'radial-gradient(ellipse 62% 36% at 50% 96%, rgba(56, 128, 210, 0.34) 0%, transparent 72%)',
            ].join(', '),
          }}
        />
        {/* Sculpted soft ceramic spheres matching the Liquid Glass Recorder video */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          style={{ opacity: inStudio ? 0.42 : 0.9 }}
        >
          <defs>
            <radialGradient id="jdLgBlueBall" cx="38%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#a7c4e6" />
              <stop offset="46%" stopColor="#587eab" />
              <stop offset="82%" stopColor="#274064" />
              <stop offset="100%" stopColor="#14223a" />
            </radialGradient>
            <radialGradient id="jdLgPinkBall" cx="44%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#f5c6d6" />
              <stop offset="42%" stopColor="#c58ca8" />
              <stop offset="78%" stopColor="#6c4d7a" />
              <stop offset="100%" stopColor="#2a2346" />
            </radialGradient>
            <radialGradient id="jdLgDeepBall" cx="36%" cy="24%" r="76%">
              <stop offset="0%" stopColor="#7fa3cb" />
              <stop offset="52%" stopColor="#355580" />
              <stop offset="100%" stopColor="#111d32" />
            </radialGradient>
          </defs>
          {/* Distant soft blush center sphere */}
          <circle cx="720" cy="490" r="245" fill="url(#jdLgPinkBall)" />
          {/* Left & right mid spheres */}
          <circle cx="370" cy="560" r="220" fill="url(#jdLgBlueBall)" />
          <circle cx="1090" cy="545" r="225" fill="url(#jdLgBlueBall)" />
          {/* Foreground horizon mound spheres */}
          <circle cx="145" cy="765" r="230" fill="url(#jdLgDeepBall)" />
          <circle cx="485" cy="835" r="240" fill="url(#jdLgBlueBall)" />
          <circle cx="945" cy="840" r="250" fill="url(#jdLgBlueBall)" />
          <circle cx="1310" cy="760" r="240" fill="url(#jdLgDeepBall)" />
          <circle cx="720" cy="910" r="215" fill="url(#jdLgDeepBall)" opacity="0.92" />
        </svg>
        {/* Ultra-lightweight static dot micro-grain evoking tactile ceramic spheres at zero CPU cost */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: inStudio ? 0.06 : 0.1,
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.42) 0.75px, transparent 0.75px), radial-gradient(rgba(12,24,48,0.42) 0.75px, transparent 0.75px)',
            backgroundSize: '6px 6px',
            backgroundPosition: '0 0, 3px 3px',
          }}
        />
        {/* Subtle readability scrim on Studio canvas perimeter so white UI remains effortlessly legible */}
        {inStudio && (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(10, 18, 32, 0.34) 0%, rgba(8, 14, 26, 0.24) 55%, rgba(8, 14, 28, 0.42) 100%)',
            }}
          />
        )}
      </div>
    );
  }

  if (glassMode === 'aqua-gloss-nature') {
    return (
      <div
        aria-hidden="true"
        data-testid="aqua-gloss-nature-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
        style={{
          background:
            'linear-gradient(168deg, #284c28 0%, #5c803b 46%, #40662c 68%, #afc43b 100%)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            opacity: inStudio ? 0.68 : 0.96,
            background: [
              'radial-gradient(ellipse 46% 36% at 52% 16%, rgba(208, 232, 146, 0.56) 0%, transparent 72%)',
              'radial-gradient(ellipse 48% 38% at 14% 14%, rgba(44, 88, 66, 0.62) 0%, transparent 74%)',
              'radial-gradient(ellipse 52% 40% at 88% 52%, rgba(162, 198, 68, 0.48) 0%, transparent 72%)',
              'radial-gradient(ellipse 58% 42% at 76% 90%, rgba(226, 236, 92, 0.64) 0%, transparent 70%)',
              'radial-gradient(ellipse 48% 40% at 18% 76%, rgba(56, 102, 42, 0.58) 0%, transparent 74%)',
              'radial-gradient(circle at 46% 38%, rgba(248, 252, 224, 0.24) 0%, transparent 28%)',
              'radial-gradient(circle at 68% 30%, rgba(186, 232, 222, 0.26) 0%, transparent 22%)',
            ].join(', '),
          }}
        />
        {inStudio && (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 36, 18, 0.30) 0%, rgba(12, 28, 14, 0.18) 55%, rgba(10, 26, 12, 0.36) 100%)',
            }}
          />
        )}
      </div>
    );
  }

  if (glassMode === 'vampyre-darth') {
    return (
      <div
        aria-hidden="true"
        data-testid="vampyre-darth-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
        style={{
          background:
            'radial-gradient(ellipse 68% 52% at 50% 18%, #3c0a18 0%, #170610 46%, #070408 88%, #040205 100%)',
        }}
      >
        {/* Nocturnal crimson blood-moon glow & violet cathedral mist */}
        <div
          className="absolute inset-0"
          style={{
            opacity: inStudio ? 0.62 : 0.94,
            background: [
              'radial-gradient(circle at 50% 20%, rgba(200, 16, 46, 0.34) 0%, rgba(139, 10, 26, 0.18) 24%, transparent 54%)',
              'radial-gradient(ellipse 58% 40% at 14% 88%, rgba(245, 158, 11, 0.16) 0%, rgba(120, 12, 24, 0.12) 44%, transparent 72%)',
              'radial-gradient(ellipse 54% 38% at 86% 86%, rgba(217, 119, 6, 0.16) 0%, rgba(102, 8, 28, 0.14) 44%, transparent 72%)',
              'radial-gradient(ellipse 72% 46% at 50% 62%, rgba(76, 20, 56, 0.24) 0%, transparent 72%)',
            ].join(', '),
          }}
        />

        {/* Blood Moon, Gothic Cathedral Spires & Medieval Castle Silhouette */}
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMax slice"
          style={{ opacity: inStudio ? 0.48 : 0.92 }}
        >
          <defs>
            <radialGradient id="vampBloodMoon" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#ff9b8f" stopOpacity="0.88" />
              <stop offset="34%" stopColor="#c8102e" stopOpacity="0.92" />
              <stop offset="76%" stopColor="#650614" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#260309" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="vampSpireGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#12060c" />
              <stop offset="60%" stopColor="#090307" />
              <stop offset="100%" stopColor="#040204" />
            </linearGradient>
          </defs>

          {/* Subtle nocturnal stars */}
          <g fill="#f6e7d4" opacity="0.45">
            <circle cx="140" cy="95" r="1.4" />
            <circle cx="290" cy="160" r="1" />
            <circle cx="430" cy="70" r="1.5" />
            <circle cx="980" cy="82" r="1.3" />
            <circle cx="1150" cy="145" r="1.6" />
            <circle cx="1310" cy="92" r="1.2" />
            <circle cx="210" cy="260" r="1.1" />
            <circle cx="1250" cy="240" r="1.2" />
          </g>

          {/* Luminous Crimson Blood Moon */}
          <circle cx="720" cy="195" r="145" fill="rgba(185,20,40,0.16)" />
          <circle cx="720" cy="195" r="108" fill="url(#vampBloodMoon)" />
          <circle cx="700" cy="175" r="24" fill="rgba(68,4,14,0.2)" />
          <circle cx="748" cy="218" r="18" fill="rgba(68,4,14,0.18)" />

          {/* Distant dark gothic cathedral arches & spires */}
          <path
            d="M0,900 V640 H60 V560 L82,470 L104,560 V615 H160 V510 L185,410 L210,510 V600 H265 V650 H340 V540 L370,455 L400,540 V630 H480 V660 H560 V575 L590,485 L620,575 V665 H680 V520 L720,380 L760,520 V665 H820 V575 L850,485 L880,575 V660 H960 V630 H1040 V540 L1070,455 L1100,540 V650 H1175 V600 H1230 V510 L1255,410 L1280,510 V615 H1336 V560 L1358,470 L1380,560 V640 H1440 V900 Z"
            fill="url(#vampSpireGrad)"
            stroke="rgba(186,138,74,0.18)"
            strokeWidth="1.2"
          />

          {/* Glowing Gothic Cathedral Rose Window & Lancet Windows */}
          <g opacity="0.62">
            <circle cx="720" cy="560" r="24" fill="#5e0916" stroke="#c89a56" strokeWidth="1.4" />
            <circle cx="720" cy="560" r="12" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.7" />
            <path d="M720,536 V584 M696,560 H744 M703,543 L737,577 M737,543 L703,577" stroke="#18050b" strokeWidth="1.2" />
            {/* Tiny warm amber lancet windows */}
            <path d="M181,548 Q185,532 189,548 V570 H181 Z" fill="#f59e0b" opacity="0.52" />
            <path d="M366,574 Q370,560 374,574 V592 H366 Z" fill="#dc2626" opacity="0.48" />
            <path d="M1066,574 Q1070,560 1074,574 V592 H1066 Z" fill="#dc2626" opacity="0.48" />
            <path d="M1251,548 Q1255,532 1259,548 V570 H1251 Z" fill="#f59e0b" opacity="0.52" />
          </g>
        </svg>

        {/* Drifting low gothic midnight fog */}
        <div
          className="absolute inset-x-0 bottom-0 h-44 vampyre-fog-drift"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,8,16,0) 0%, rgba(44,14,28,0.34) 48%, rgba(12,4,10,0.72) 100%)',
          }}
        />

        {inStudio && (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8, 4, 10, 0.34) 0%, rgba(6, 3, 8, 0.24) 55%, rgba(8, 4, 10, 0.44) 100%)',
            }}
          />
        )}
      </div>
    );
  }

  if (glassMode === 'cinema') {
    return (
      <div
        aria-hidden="true"
        data-testid="cinema-bg"
        className={`${
          inStudio ? 'absolute' : 'fixed'
        } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
        style={{
          background:
            'radial-gradient(ellipse 72% 54% at 50% 24%, #440c16 0%, #20050a 48%, #0c0306 88%, #070204 100%)',
        }}
      >
        {/* Warm golden projector spotlight & velvet theater haze */}
        <div
          className="absolute inset-0"
          style={{
            opacity: inStudio ? 0.56 : 0.9,
            background: [
              'radial-gradient(ellipse 52% 40% at 50% 28%, rgba(254, 240, 138, 0.22) 0%, rgba(246, 196, 83, 0.14) 36%, transparent 72%)',
              'radial-gradient(ellipse 46% 36% at 14% 12%, rgba(246, 196, 83, 0.26) 0%, transparent 66%)',
              'radial-gradient(ellipse 48% 36% at 86% 18%, rgba(220, 38, 38, 0.24) 0%, transparent 68%)',
              'radial-gradient(ellipse 78% 34% at 50% 100%, rgba(153, 27, 27, 0.42) 0%, transparent 74%)',
            ].join(', '),
          }}
        />

        {/* Subtle tiered crimson cinema auditorium seats along bottom horizon */}
        <svg
          className="absolute inset-x-0 bottom-0 w-full h-36 opacity-55"
          viewBox="0 0 1440 160"
          preserveAspectRatio="xMidYMax slice"
        >
          <path
            d="M0,160 V106 C20,86 76,86 96,106 V114 C116,92 172,92 192,114 V108 C212,86 268,86 288,108 V116 C308,94 364,94 384,116 V108 C404,88 460,88 480,108 V116 C500,92 556,92 576,116 V106 C596,86 652,86 672,106 V116 C692,94 748,94 768,116 V106 C788,86 844,86 864,106 V116 C884,94 940,94 960,116 V108 C980,88 1036,88 1056,108 V116 C1076,94 1132,94 1152,116 V108 C1172,88 1228,88 1248,108 V116 C1268,94 1324,94 1344,116 V106 C1364,86 1420,86 1440,106 V160 Z"
            fill="#1f050a"
            stroke="rgba(246,196,83,0.16)"
            strokeWidth="1.2"
          />
        </svg>

        {inStudio && (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(14, 4, 7, 0.34) 0%, rgba(10, 3, 6, 0.24) 55%, rgba(12, 4, 6, 0.44) 100%)',
            }}
          />
        )}
      </div>
    );
  }

  if (glassMode !== 'custom-image') return null;

  return (
    <div
      aria-hidden="true"
      className={`${
        inStudio ? 'absolute' : 'fixed'
      } inset-0 pointer-events-none overflow-hidden z-0 select-none`}
    >
      {customBg.dataUrl ? (
        <>
          {/* Blurred ambient fill when using 'contain' fit so no harsh black bars appear */}
          {customBg.fit === 'contain' && (
            <img
              src={customBg.dataUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover scale-110"
              style={{
                opacity: Math.max(0.18, customBg.opacity * 0.45),
                filter: `blur(${Math.max(18, customBg.blurPx + 14)}px) saturate(1.2)`,
              }}
            />
          )}
          <img
            src={customBg.dataUrl}
            alt=""
            className={`absolute inset-0 w-full h-full ${
              customBg.fit === 'contain' ? 'object-contain' : 'object-cover'
            }`}
            style={{
              opacity: inStudio ? Math.min(0.92, customBg.opacity * 0.88) : customBg.opacity,
              filter: customBg.blurPx > 0 ? `blur(${customBg.blurPx}px)` : 'none',
              transform: customBg.blurPx > 0 && customBg.fit === 'cover' ? 'scale(1.04)' : undefined,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(5, 8, 16, ${Math.min(
                0.92,
                customBg.dim + (inStudio ? 0.14 : 0)
              )}) 0%, rgba(7, 11, 22, ${Math.min(
                0.92,
                customBg.dim + 0.08 + (inStudio ? 0.12 : 0)
              )}) 100%)`,
            }}
          />
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.18) 0%, transparent 48%), radial-gradient(circle at 80% 78%, rgba(192, 132, 252, 0.18) 0%, transparent 50%)',
          }}
        />
      )}
    </div>
  );
};
