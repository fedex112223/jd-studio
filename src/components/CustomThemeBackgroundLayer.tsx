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
