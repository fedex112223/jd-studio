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
