import React, { useEffect, useMemo, useRef } from 'react';
import { BrushStyle, Point } from '../types/animation';
import { drawSmoothStroke } from '../utils/canvasRenderer';

const DARK_BG_BRUSHES = new Set<string>([
  'neon-marker',
  'neon-laser-double',
  'glitter-shimmer',
  'dbz-ki-aura',
  'dbz-spark-lightning',
  'aura-kaioken-mist',
  'aura-ultra-instinct',
  'aura-cosmic-particles',
  'rim-light-edge',
  'sparkle-trail',
  'smoke-wisp',
  'chrome-highlight',
  'fractal-crack-bolt',
  'airbrush-neon-bloom',
  'airbrush-starlight-dust',
]);

const PRESET_PREVIEW_COLORS: Record<string, string> = {
  'neon-marker': '#38bdf8',
  'neon-laser-double': '#22d3ee',
  'glitter-shimmer': '#f472b6',
  'sakura-petals': '#f472b6',
  'chain-links': '#64748b',
  'manga-speed-brush': '#0f172a',
  'anime-cloud-puff': '#38bdf8',
  'oil-pastel-textured': '#ea580c',
  'stipple-engraving': '#1e293b',
  'wet-ink-bleed': '#0f172a',
  'ribbon-fold-brush': '#7c3aed',
  'dbz-hair-spike': '#facc15',
  'dbz-ki-aura': '#f59e0b',
  'dbz-spark-lightning': '#22d3ee',
  'aura-kaioken-mist': '#ef0022',
  'aura-rose-flame': '#e879f9',
  'aura-ultra-instinct': '#38bdf8',
  'aura-cosmic-particles': '#c084fc',
  'rim-light-edge': '#60a5fa',
  'sparkle-trail': '#fbbf24',
  'smoke-wisp': '#e2e8f0',
  highlighter: '#fde047',
  watercolor: '#2563eb',
  'wet-wash': '#0284c7',
  'colored-pencil': '#e11d48',
  'pastel-chalk': '#db2777',
  gouache: '#059669',
  'oil-impasto': '#ea580c',
  'acrylic-flat': '#7c3aed',
  'palette-knife': '#0891b2',
  airbrush: '#2563eb',
  'blend-smear': '#4f46e5',
  splatter: '#dc2626',
  'pencil-h': '#475569',
  'pencil-2b': '#1e293b',
  'sakuga-genga': '#334155',
  'cel-shadow-hard': '#475569',
  'anime-hair-shine': '#2563eb',
  'filled-outline-tube': '#0f172a',
  'wet-mixer-brush': '#ec4899',
  'multi-strand-fur': '#0f172a',
  'foliage-cluster': '#16a34a',
  'fractal-crack-bolt': '#38bdf8',
  'chrome-highlight': '#06b6d4',
  'airbrush-soft-pro': '#3b82f6',
  'airbrush-hard-edge': '#0284c7',
  'airbrush-stipple-noise': '#334155',
  'airbrush-spatter-mist': '#6366f1',
  'airbrush-neon-bloom': '#22d3ee',
  'airbrush-dual-gradient': '#ec4899',
  'airbrush-velvet-shader': '#7c3aed',
  'airbrush-stencil-crisp': '#0f172a',
  'airbrush-starlight-dust': '#a855f7',
  'airbrush-graffiti-cap': '#ef4444',
  'airbrush-directional-fan': '#059669',
  'wc-cold-press-wash': '#2563eb',
  'wc-pigment-bloom': '#db2777',
  'wc-granulation-mineral': '#0d9488',
  'wc-dry-paper-drag': '#ea580c',
  'wc-soft-glaze': '#0284c7',
  'wc-wet-edge-pool': '#7c3aed',
  'wc-salt-crystal': '#0891b2',
  'wc-rough-cotton': '#059669',
  'wc-bleed-feather': '#e11d48',
  'wc-ink-wash-sumi': '#1e293b',
};

const previewUrlCache = new Map<string, string>();

function buildSampleCurve(w: number, h: number): Point[] {
  const padX = Math.max(9, w * 0.075);
  const usableW = Math.max(20, w - padX * 2);
  const midY = h / 2;
  const amp = Math.max(4, h * 0.27);
  const pts: Point[] = [];
  const count = 42;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    pts.push({
      x: padX + usableW * t,
      y: midY - Math.sin(t * Math.PI * 2) * amp,
    });
  }
  return pts;
}

function buildSampleWidths(count: number, baseWidth: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    // Expressive calligraphic S-curve profile: crisp entry, weighted arch, delicate lift, rich final downstroke
    const arch = Math.sin(t * Math.PI);
    const inflection = 0.84 + 0.34 * arch + 0.16 * Math.sin(t * Math.PI * 2.2);
    out.push(Math.max(0.8, baseWidth * inflection));
  }
  return out;
}

function renderBrushPreviewDataUrl(
  brushStyle: BrushStyle,
  taperStart: number,
  taperEnd: number,
  w: number,
  h: number
): string {
  const key = `v3|${brushStyle}|${taperStart.toFixed(2)}|${taperEnd.toFixed(2)}|${w}x${h}`;
  const cached = previewUrlCache.get(key);
  if (cached) return cached;

  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(dpr, dpr);
  const isDark = DARK_BG_BRUSHES.has(brushStyle);
  ctx.fillStyle = isDark ? '#090d16' : '#f8fafc';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper/desk grid hairline for pro studio contrast
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  const color = PRESET_PREVIEW_COLORS[brushStyle] || '#0f172a';
  const secondaryColor =
    brushStyle === 'filled-outline-tube' || brushStyle === 'airbrush-dual-gradient'
      ? '#38bdf8'
      : undefined;
  const baseWidth = Math.max(5.5, Math.min(12.5, h * 0.34));
  const pts = buildSampleCurve(w, h);
  const widths = buildSampleWidths(pts.length, baseWidth);

  drawSmoothStroke(
    ctx,
    pts,
    color,
    baseWidth,
    1,
    brushStyle,
    false,
    taperStart,
    taperEnd,
    widths,
    secondaryColor
  );

  const url = canvas.toDataURL('image/png');
  if (previewUrlCache.size > 160) {
    const first = previewUrlCache.keys().next().value;
    if (first) previewUrlCache.delete(first);
  }
  previewUrlCache.set(key, url);
  return url;
}

interface BrushStrokePreviewProps {
  brushStyle: BrushStyle;
  taperStart?: number;
  taperEnd?: number;
  color?: string;
  secondaryColor?: string;
  strokeWidth?: number;
  opacity?: number;
  isEraser?: boolean;
  width?: number;
  height?: number;
  live?: boolean;
  className?: string;
}

export const BrushStrokePreview: React.FC<BrushStrokePreviewProps> = ({
  brushStyle,
  taperStart = 0.5,
  taperEnd = 0.5,
  color = '#0f172a',
  secondaryColor = '#38bdf8',
  strokeWidth = 7,
  opacity = 1,
  isEraser = false,
  width = 140,
  height = 30,
  live = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cachedDataUrl = useMemo(() => {
    if (live) return '';
    return renderBrushPreviewDataUrl(brushStyle, taperStart, taperEnd, width, height);
  }, [live, brushStyle, taperStart, taperEnd, width, height]);

  useEffect(() => {
    if (!live || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width * dpr, height * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);

    const isWhiteOrDarkGlow =
      DARK_BG_BRUSHES.has(brushStyle) ||
      color.toLowerCase() === '#ffffff' ||
      color.toLowerCase() === '#fff';

    if (isEraser) {
      // Checkerboard background so eraser sweep is clearly visible
      const sq = 6;
      for (let y = 0; y < height; y += sq) {
        for (let x = 0; x < width; x += sq) {
          ctx.fillStyle = ((x / sq + y / sq) | 0) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
          ctx.fillRect(x, y, sq, sq);
        }
      }
      ctx.fillStyle = 'rgba(37, 99, 235, 0.25)';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = isWhiteOrDarkGlow ? '#090d16' : '#f8fafc';
      ctx.fillRect(0, 0, width, height);
    }

    const pts = buildSampleCurve(width, height);
    const previewSize = Math.max(2, Math.min(height * 0.52, strokeWidth * 0.72));
    const widths = buildSampleWidths(pts.length, previewSize);
    drawSmoothStroke(
      ctx,
      pts,
      color,
      previewSize,
      opacity,
      brushStyle,
      isEraser,
      taperStart,
      taperEnd,
      widths,
      secondaryColor
    );
    ctx.restore();
  }, [live, brushStyle, taperStart, taperEnd, color, secondaryColor, strokeWidth, opacity, isEraser, width, height]);

  if (live) {
    return (
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        className={`rounded-lg border border-neutral-700/80 block shrink-0 ${className}`}
      />
    );
  }

  return (
    <img
      src={cachedDataUrl}
      alt={brushStyle}
      width={width}
      height={height}
      loading="lazy"
      className={`rounded-lg border border-neutral-800/90 object-cover block ${className}`}
    />
  );
};
