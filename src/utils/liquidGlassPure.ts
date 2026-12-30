export interface LiquidGlassOptics {
  blurPx: number;
  edgeBlurPx: number;
  refractScale: number;
  gooStdDev: number;
  saturationPct: number;
  contrastPct: number;
  chromaSpreadPx: number;
  chromaOpacity: number;
  specularAlpha: number;
  innerBounceAlpha: number;
  centerFillAlpha: number;
  subtleFillAlpha: number;
  chipFillAlpha: number;
  activeFillAlpha: number;
}

export interface LiquidGlassTokenSet {
  bg: string;
  subtleBg: string;
  chipBg: string;
  activeBg: string;
  border: string;
  optics: LiquidGlassOptics;
}

export interface AquaticBeadTiming {
  transitionDelayMs: number;
  collapseTranslateX: number;
  collapseTranslateY: number;
  collapseScale: number;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function clampByte(val: number): number {
  return Math.round(clamp(val, 0, 255));
}

export function normalizeLiquidBlurPx(blurPx: unknown): number {
  const num = Number(blurPx);
  if (!Number.isFinite(num)) return 24;
  return Math.round(clamp(num, 0, 48));
}

export function parseHexRgb(hex: unknown): { r: number; g: number; b: number } {
  if (typeof hex !== 'string') return { r: 24, g: 24, b: 28 };
  const clean = hex.trim().toLowerCase();
  let full = '#18181c';
  if (/^#[0-9a-f]{6}$/.test(clean)) {
    full = clean;
  } else if (/^#[0-9a-f]{3}$/.test(clean)) {
    full = `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  const num = parseInt(full.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Computes optical Liquid Glass parameters dynamically scaled by the user's adjustable blur slider (0..48px).
 * Low blur yields crystal-clear magnification & crisp edge lensing; high blur thickens frosting while keeping
 * chromatic dispersion & bevel highlights sharp.
 */
export function computeLiquidGlassOptics(blurPx: number): LiquidGlassOptics {
  const b = normalizeLiquidBlurPx(blurPx);
  const t = b / 48;

  const edgeBlurPx = b === 0 ? 0 : Math.max(1, Math.round(b * 0.16));
  const refractScale = Number((10 + t * 22).toFixed(1));
  const gooStdDev = Number((6.6 + t * 2.4).toFixed(2));
  const saturationPct = Math.round(145 + t * 55);
  const contrastPct = Math.round(104 + t * 6);
  const chromaSpreadPx = Number((0.8 + t * 1.4).toFixed(2));
  const chromaOpacity = Number((0.09 + t * 0.08).toFixed(3));
  const specularAlpha = Number((0.36 + t * 0.18).toFixed(3));
  const innerBounceAlpha = Number((0.14 + t * 0.1).toFixed(3));
  const centerFillAlpha = Number((0.18 + t * 0.2).toFixed(3));
  const subtleFillAlpha = Number((0.12 + t * 0.16).toFixed(3));
  const chipFillAlpha = Number((0.26 + t * 0.2).toFixed(3));
  const activeFillAlpha = Number((0.52 + t * 0.2).toFixed(3));

  return {
    blurPx: b,
    edgeBlurPx,
    refractScale,
    gooStdDev,
    saturationPct,
    contrastPct,
    chromaSpreadPx,
    chromaOpacity,
    specularAlpha,
    innerBounceAlpha,
    centerFillAlpha,
    subtleFillAlpha,
    chipFillAlpha,
    activeFillAlpha,
  };
}

/**
 * Computes CSS colors & optical properties exclusively for the `frosted` ("Cristal Translúcido") theme.
 */
export function computeFrostedLiquidTokens(
  colorHex: string,
  blurPx: number
): LiquidGlassTokenSet {
  const { r: rawR, g: rawG, b: rawB } = parseHexRgb(colorHex);
  const lum = (0.299 * rawR + 0.587 * rawG + 0.114 * rawB) / 255;
  const scale = lum > 0.55 ? 0.36 : lum > 0.35 ? 0.58 : 0.9;
  const fr = clampByte(rawR * scale);
  const fg = clampByte(rawG * scale);
  const fb = clampByte(rawB * scale);

  const optics = computeLiquidGlassOptics(blurPx);
  const borderR = clampByte(rawR * 0.2 + 204);
  const borderG = clampByte(rawG * 0.2 + 204);
  const borderB = clampByte(rawB * 0.2 + 210);

  return {
    bg: `rgba(${fr}, ${fg}, ${fb}, ${optics.centerFillAlpha})`,
    subtleBg: `rgba(${clampByte(fr * 0.85)}, ${clampByte(fg * 0.85)}, ${clampByte(fb * 0.85)}, ${optics.subtleFillAlpha})`,
    chipBg: `rgba(${clampByte(fr + 28)}, ${clampByte(fg + 30)}, ${clampByte(fb + 36)}, ${optics.chipFillAlpha})`,
    activeBg: `rgba(${clampByte(fr + 64)}, ${clampByte(fg + 66)}, ${clampByte(fb + 72)}, ${optics.activeFillAlpha})`,
    border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.14)`,
    optics,
  };
}

/**
 * Computes backdrop-filter string and CSS custom properties for `[data-ui-glass="frosted"]`.
 */
export function buildFrostedLiquidCssVars(
  colorHex: string,
  blurPx: number
): Record<string, string> {
  const tokens = computeFrostedLiquidTokens(colorHex, blurPx);
  const { optics } = tokens;
  const subBlur = Math.max(0, Math.round(optics.blurPx * 0.72));

  return {
    '--glass-blur-px': `${optics.blurPx}px`,
    '--glass-blur': `blur(${optics.blurPx}px) saturate(${optics.saturationPct}%) contrast(${(
      optics.contrastPct / 100
    ).toFixed(2)}) brightness(1.06)`,
    '--glass-subtle-blur': `blur(${subBlur}px) saturate(${Math.max(
      125,
      optics.saturationPct - 18
    )}%) brightness(1.04)`,
    '--liquid-edge-blur': `${optics.edgeBlurPx}px`,
    '--liquid-refract-scale': String(optics.refractScale),
    '--liquid-goo-std': String(optics.gooStdDev),
    '--liquid-chroma-spread': `${optics.chromaSpreadPx}px`,
    '--liquid-chroma-opacity': String(optics.chromaOpacity),
    '--liquid-specular-alpha': String(optics.specularAlpha),
    '--liquid-inner-bounce-alpha': String(optics.innerBounceAlpha),
    '--liquid-backdrop-filter': `blur(${optics.blurPx}px) saturate(${optics.saturationPct}%) contrast(${(
      optics.contrastPct / 100
    ).toFixed(2)}) brightness(1.06)`,
    '--glass-frosted-bg': tokens.bg,
    '--glass-frosted-subtle-bg': tokens.subtleBg,
    '--glass-frosted-chip-bg': tokens.chipBg,
    '--glass-frosted-active-bg': tokens.activeBg,
    '--glass-frosted-border': tokens.border,
  };
}

/**
 * Generates an inline SVG displacement normal map representing a smooth pill/capsule glass lens.
 * Interior remains neutral #808080 while the curved edges carry smooth Snell-style radial slopes.
 * Separate pure-axis SVG gradients are provided as well for browser-safe arithmetic composition.
 */
export function buildLiquidEdgeDisplacementDataUrl(
  width: number = 240,
  height: number = 96,
  cornerRadius: number = 48
): string {
  const w = Math.max(64, Math.min(600, Math.round(width)));
  const h = Math.max(40, Math.min(400, Math.round(height)));
  const rx = Math.max(8, Math.min(Math.floor(Math.min(w, h) / 2), Math.round(cornerRadius)));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="lx" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ff8080"/>
      <stop offset="6%" stop-color="#d48080"/>
      <stop offset="16%" stop-color="#968080"/>
      <stop offset="28%" stop-color="#808080"/>
      <stop offset="72%" stop-color="#808080"/>
      <stop offset="84%" stop-color="#6a8080"/>
      <stop offset="94%" stop-color="#2c8080"/>
      <stop offset="100%" stop-color="#008080"/>
    </linearGradient>
    <linearGradient id="ly" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#80ff80"/>
      <stop offset="10%" stop-color="#80d480"/>
      <stop offset="24%" stop-color="#809480"/>
      <stop offset="36%" stop-color="#808080"/>
      <stop offset="64%" stop-color="#808080"/>
      <stop offset="76%" stop-color="#806c80"/>
      <stop offset="90%" stop-color="#802c80"/>
      <stop offset="100%" stop-color="#800080"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="${rx}" fill="#808080"/>
  <rect width="${w}" height="${h}" rx="${rx}" fill="url(#lx)"/>
  <rect width="${w}" height="${h}" rx="${rx}" fill="url(#ly)" opacity="0.5"/>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Generates pure single-channel X (Red) or Y (Green) capsule normal gradient SVG data URLs
 * for exact arithmetic composition inside SVG `<feComposite>` without CSS mix-blend-mode quirks.
 */
export function buildLiquidAxisNormalDataUrl(
  axis: 'x' | 'y',
  width: number = 240,
  height: number = 96,
  cornerRadius: number = 48
): string {
  const w = Math.max(64, Math.min(600, Math.round(width)));
  const h = Math.max(40, Math.min(400, Math.round(height)));
  const rx = Math.max(8, Math.min(Math.floor(Math.min(w, h) / 2), Math.round(cornerRadius)));

  const svg =
    axis === 'x'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="gx" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ff0000"/>
      <stop offset="5%" stop-color="#dc0000"/>
      <stop offset="13%" stop-color="#a20000"/>
      <stop offset="26%" stop-color="#800000"/>
      <stop offset="74%" stop-color="#800000"/>
      <stop offset="87%" stop-color="#5e0000"/>
      <stop offset="95%" stop-color="#240000"/>
      <stop offset="100%" stop-color="#000000"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="${rx}" fill="url(#gx)"/>
</svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="gy" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#00ff00"/>
      <stop offset="9%" stop-color="#00da00"/>
      <stop offset="22%" stop-color="#00a000"/>
      <stop offset="36%" stop-color="#008000"/>
      <stop offset="64%" stop-color="#008000"/>
      <stop offset="78%" stop-color="#006000"/>
      <stop offset="91%" stop-color="#002600"/>
      <stop offset="100%" stop-color="#000000"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="${rx}" fill="url(#gy)"/>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function encodeBase64Pure(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triple >> 18) & 63];
    out += B64_CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triple & 63] : '=';
  }
  return out;
}

/**
 * Computes an exact 3D rounded-capsule (stadium / circle) Signed Distance Field (SDF) normal map
 * encoded as an uncompressed 24-bit BMP data URL. Works identically in Node tests and browsers
 * inside SVG `<feImage>` + `<feDisplacementMap>` for genuine 360-degree curved glass edge lensing.
 *
 * - Red channel = horizontal lens normal X (`128` flat center, `255` left rim, `0` right rim)
 * - Green channel = vertical lens normal Y (`128` flat center, `255` top rim, `0` bottom rim)
 * - Blue channel = flat `128`
 */
export function buildCapsuleLensNormalBmpDataUrl(
  width: number = 160,
  height: number = 64,
  bezelFrac: number = 0.36
): string {
  const w = Math.max(24, Math.min(256, Math.round(width)));
  const h = Math.max(24, Math.min(256, Math.round(height)));
  const rowStride = Math.ceil((w * 3) / 4) * 4;
  const pixelBytes = rowStride * h;
  const headerSize = 54;
  const buf = new Uint8Array(headerSize + pixelBytes);
  const view = new DataView(buf.buffer);

  // BMP file header
  buf[0] = 0x42; // 'B'
  buf[1] = 0x4d; // 'M'
  view.setUint32(2, buf.length, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER
  view.setUint32(14, 40, true);
  view.setInt32(18, w, true);
  view.setInt32(22, h, true); // bottom-up rows
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true); // 24-bit BGR
  view.setUint32(34, pixelBytes, true);

  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const radius = Math.min(halfW, halfH);
  const segHalf = Math.max(0, halfW - radius); // 0 => pure circle/orb
  const bezel = Math.max(3, radius * clamp(bezelFrac, 0.14, 0.92));

  for (let y = 0; y < h; y++) {
    // Convert bottom-up BMP row index to top-down screen coordinate
    const sy = h - 1 - y + 0.5;
    const py = sy - halfH;
    const rowOffset = headerSize + y * rowStride;

    for (let x = 0; x < w; x++) {
      const sx = x + 0.5;
      const px = sx - halfW;

      // Closest point on capsule centerline segment
      const cx = clamp(px, -segHalf, segHalf);
      const dx = px - cx;
      const dy = py;
      const dist = Math.hypot(dx, dy);

      let nx = 0;
      let ny = 0;

      if (dist > 0.0001) {
        const edgeDist = radius - dist; // >0 inside capsule, <=0 outside
        if (edgeDist >= 0 && edgeDist < bezel) {
          // Smooth quarter-circle convex meniscus slope (steepest right at the outer glass lip)
          const u = 1 - edgeDist / bezel; // 0 at flat interior edge -> 1 at outer lip
          const slope = Math.pow(u, 1.55) / Math.sqrt(Math.max(0.08, 1 - Math.min(0.92, u * u * 0.9)));
          const mag = clamp(slope * 0.68, 0, 1);
          // Outward unit normal negated pulls pixels INWARD near the lip (convex lens magnification/wrap)
          nx = -(dx / dist) * mag;
          ny = -(dy / dist) * mag;
        } else if (edgeDist < 0) {
          // Clamp outside smoothly so displacement never samples garbage edges
          const mag = 0.85;
          nx = -(dx / dist) * mag;
          ny = -(dy / dist) * mag;
        }
      }

      const rByte = clampByte(128 + nx * 127);
      const gByte = clampByte(128 + ny * 127);
      const idx = rowOffset + x * 3;
      // BMP stores BGR
      buf[idx] = 128;
      buf[idx + 1] = gByte;
      buf[idx + 2] = rByte;
    }
  }

  return `data:image/bmp;base64,${encodeBase64Pure(buf)}`;
}

/**
 * Staggered spring kinematics for aquatic gooey expandable icon beads.
 */
export function computeAquaticBeadTiming(
  index: number,
  total: number,
  isOpen: boolean,
  direction: 'left' | 'right' | 'down' | 'up' = 'left'
): AquaticBeadTiming {
  const safeTotal = Math.max(1, Math.round(total));
  const safeIdx = Math.max(0, Math.min(safeTotal - 1, Math.round(index)));
  const delayMs = isOpen ? safeIdx * 32 : (safeTotal - 1 - safeIdx) * 20;
  const dist = (safeIdx + 1) * 14;

  let tx = 0;
  let ty = 0;
  if (!isOpen) {
    if (direction === 'left') tx = dist;
    else if (direction === 'right') tx = -dist;
    else if (direction === 'up') ty = dist;
    else ty = -dist;
  }

  return {
    transitionDelayMs: delayMs,
    collapseTranslateX: tx,
    collapseTranslateY: ty,
    collapseScale: isOpen ? 1 : 0.42,
  };
}
