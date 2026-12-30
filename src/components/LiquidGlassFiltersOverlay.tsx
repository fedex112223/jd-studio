import React, { useMemo } from 'react';
import {
  buildCapsuleLensNormalBmpDataUrl,
  computeLiquidGlassOptics,
} from '../utils/liquidGlassPure';
import { UiGlassMode } from '../utils/uiGlassTheme';

interface LiquidGlassFiltersOverlayProps {
  glassMode: UiGlassMode;
  blurPx: number;
}

/**
 * Global non-visual SVG filter definitions active exclusively when `frosted` ("Cristal Translúcido") is selected.
 * - `#jd-liquid-goo`: Clean aquatic metaball droplet fusion filter for expandable floating icons & drawers.
 * - `#jd-liquid-edge-warp`: Exact 3D SDF rounded-capsule meniscus lens + subtle RGB dispersion on curved edges.
 * - `#jd-liquid-orb-warp`: Exact 3D SDF spherical orb meniscus lens + subtle RGB dispersion on circular buttons.
 */
export const LiquidGlassFiltersOverlay: React.FC<LiquidGlassFiltersOverlayProps> = ({
  glassMode,
  blurPx,
}) => {
  const isActive = glassMode === 'frosted';
  const optics = useMemo(() => computeLiquidGlassOptics(blurPx), [blurPx]);
  const capsuleMapUrl = useMemo(
    () => buildCapsuleLensNormalBmpDataUrl(180, 64, 0.42),
    []
  );
  const orbMapUrl = useMemo(
    () => buildCapsuleLensNormalBmpDataUrl(96, 96, 0.5),
    []
  );

  if (!isActive) return null;

  const warpScale = Number(Math.max(18, Math.min(48, optics.refractScale * 1.48)).toFixed(1));
  const orbWarpScale = Number(Math.max(16, Math.min(42, optics.refractScale * 1.32)).toFixed(1));
  const chromaOffset = Number(Math.max(1.2, Math.min(3.8, optics.chromaSpreadPx * 1.6)).toFixed(2));

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{
        position: 'fixed',
        width: 0,
        height: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: -1,
      }}
    >
      <defs>
        {/* Aquatic Liquid Glass Gooey Fusion Filter (Crisp, smooth liquid meniscus) */}
        <filter
          id="jd-liquid-goo"
          x="-35%"
          y="-35%"
          width="170%"
          height="170%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            in="SourceGraphic"
            stdDeviation={optics.gooStdDev}
            result="gooBlur"
          />
          <feColorMatrix
            in="gooBlur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -12"
            result="gooMask"
          />
          <feComposite in="SourceGraphic" in2="gooMask" operator="atop" />
        </filter>

        {/* True 3D SDF Capsule / Stadium Lens with spectral dispersion along curved grazing rays */}
        <filter
          id="jd-liquid-edge-warp"
          x="-8%"
          y="-8%"
          width="116%"
          height="116%"
          filterUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={capsuleMapUrl}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="normalMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale={warpScale + chromaOffset * 2.4}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale={warpScale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="chG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="normalMap"
            scale={Math.max(6, warpScale - chromaOffset * 2.4)}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="chB"
          />
          <feBlend in="chR" in2="chG" mode="screen" result="rg" />
          <feBlend in="rg" in2="chB" mode="screen" />
        </filter>

        {/* True 3D SDF Spherical Orb Lens for circular liquid buttons */}
        <filter
          id="jd-liquid-orb-warp"
          x="-10%"
          y="-10%"
          width="120%"
          height="120%"
          filterUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={orbMapUrl}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="orbNormal"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="orbNormal"
            scale={orbWarpScale + chromaOffset * 2.0}
            xChannelSelector="R"
            yChannelSelector="G"
            result="oDispR"
          />
          <feColorMatrix
            in="oDispR"
            type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="oChR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="orbNormal"
            scale={orbWarpScale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="oDispG"
          />
          <feColorMatrix
            in="oDispG"
            type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
            result="oChG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="orbNormal"
            scale={Math.max(4, orbWarpScale - chromaOffset * 2.0)}
            xChannelSelector="R"
            yChannelSelector="G"
            result="oDispB"
          />
          <feColorMatrix
            in="oDispB"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
            result="oChB"
          />
          <feBlend in="oChR" in2="oChG" mode="screen" result="oRg" />
          <feBlend in="oRg" in2="oChB" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
};
