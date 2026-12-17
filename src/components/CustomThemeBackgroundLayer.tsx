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
