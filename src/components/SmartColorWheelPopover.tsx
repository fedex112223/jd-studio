import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Eraser,
  Flame,
  Layers,
  Link2,
  PaintBucket,
  Palette,
  Pipette,
  Plus,
  RotateCcw,
  Snowflake,
  Sparkles,
  SwatchBook,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  AnimatedColorConfig,
  AnimatedColorPattern,
  AnimationStyleId,
  DynamicColorSwatch,
} from '../types/animation';
import {
  ANIMATION_STYLE_PRESETS,
  COLOR_SWATCHES,
} from '../data/presets';
import {
  ColorHarmonyMode,
  computeColorHarmonySwatches,
} from '../utils/superProTools';
import {
  AnimatedColorPreset,
  BUILTIN_ANIMATED_COLOR_PRESETS,
  BUILTIN_GRADIENT_PRESETS,
  buildAnimatedPreviewGradient,
  buildCssGradient,
  buildTonalRamp,
  computeAnimatedDynamicScale,
  createWheelGeometry,
  describeColorTemperature,
  evaluateAnimatedColorAt,
  getContrastRatio,
  GradientPreset,
  hexToHsv,
  hexToRgb,
  hitTestColorWheel,
  HsvColor,
  hsvToHex,
  hsvToWheelPoints,
  normalizeHex,
  rgbToHex,
  rgbToHsv,
  shiftColorTemperature,
  StrokeGradientMode,
  svPointToSV,
  wheelPointToHue,
} from '../utils/smartColorEngine';

export type SmartColorTab = 'wheel' | 'memory' | 'gradient' | 'animated' | 'dynamic' | 'harmonies';

interface SmartColorWheelPopoverProps {
  brushColor: string;
  previousColor: string;
  paperColor: string;
  onChangeColor: (hex: string, commitToMemory?: boolean) => void;
  onActivateEyedropper: () => void;
  // Memory
  recentColors: string[];
  pinnedColors: string[];
  onTogglePinColor: (hex: string) => void;
  onClearRecentColors: () => void;
  extractedPalette: string[];
  onExtractCanvasPalette: () => void;
  // Gradients
  gradientBrushEnabled: boolean;
  onToggleGradientBrush: (enabled: boolean) => void;
  gradientStops: string[];
  gradientMode: StrokeGradientMode;
  gradientAngle: number;
  onChangeGradientStops: (stops: string[]) => void;
  onChangeGradientMode: (mode: StrokeGradientMode) => void;
  onChangeGradientAngle: (angle: number) => void;
  customGradients: GradientPreset[];
  onSaveCustomGradient: (name: string) => void;
  onDeleteCustomGradient: (id: string) => void;
  onOpenLayerGradientTool: () => void;
  // Animated Colors
  animatedColorBrushEnabled: boolean;
  onToggleAnimatedColorBrush: (enabled: boolean) => void;
  animatedColorConfig: AnimatedColorConfig;
  onChangeAnimatedColorConfig: (cfg: AnimatedColorConfig) => void;
  customAnimatedColors: AnimatedColorPreset[];
  onSaveCustomAnimatedColor: (name: string) => void;
  onDeleteCustomAnimatedColor: (id: string) => void;
  onApplyAnimatedColorToLayer: () => void;
  onClearAnimatedColorFromLayer: () => void;
  // Dynamic Swatches
  dynamicSwatches: DynamicColorSwatch[];
  activeSwatchId?: string;
  onSelectDynamicSwatch: (swatchId: string | undefined, color?: string) => void;
  onCreateDynamicSwatch: (name: string, color: string) => void;
  onUpdateDynamicSwatchColor: (swatchId: string, newColor: string) => void;
  onRenameDynamicSwatch: (swatchId: string, newName: string) => void;
  onDeleteDynamicSwatch: (swatchId: string) => void;
  onLinkLayerColorToSwatch: (swatchId: string) => void;
  // Harmonies & Palettes & Fill
  harmonyMode: ColorHarmonyMode;
  onChangeHarmonyMode: (mode: ColorHarmonyMode) => void;
  palettePresetFilter: 'default' | AnimationStyleId;
  onChangePalettePresetFilter: (filter: 'default' | AnimationStyleId) => void;
  fillTolerance: number;
  fillDilation: number;
  onChangeFillTolerance: (val: number) => void;
  onChangeFillDilation: (val: number) => void;
  onResetFillSettings: () => void;
  onPickSwatchAndClose?: (hex: string) => void;
}

const WHEEL_SIZE = 216;
const WHEEL_RING_THICKNESS = 23;

const HARMONY_LABELS: { id: ColorHarmonyMode; label: string }[] = [
  { id: 'complementary', label: 'Complementaria' },
  { id: 'triadic', label: 'Triádica' },
  { id: 'analogous', label: 'Análoga' },
  { id: 'split-comp', label: 'Dividida' },
  { id: 'monochromatic', label: 'Monocroma' },
];

const ANIMATED_PATTERN_LABELS: { id: AnimatedColorPattern; label: string }[] = [
  { id: 'flow', label: 'Flujo' },
  { id: 'pulse-wave', label: 'Onda' },
  { id: 'chase-bands', label: 'Bandas' },
  { id: 'ping-pong', label: 'Vaivén' },
  { id: 'rainbow-cycle', label: 'Prisma' },
  { id: 'neon-strobe', label: 'Destello' },
];

export const SmartColorWheelPopover: React.FC<SmartColorWheelPopoverProps> = ({
  brushColor,
  previousColor,
  paperColor,
  onChangeColor,
  onActivateEyedropper,
  recentColors,
  pinnedColors,
  onTogglePinColor,
  onClearRecentColors,
  extractedPalette,
  onExtractCanvasPalette,
  gradientBrushEnabled,
  onToggleGradientBrush,
  gradientStops,
  gradientMode,
  gradientAngle,
  onChangeGradientStops,
  onChangeGradientMode,
  onChangeGradientAngle,
  customGradients,
  onSaveCustomGradient,
  onDeleteCustomGradient,
  onOpenLayerGradientTool,
  animatedColorBrushEnabled,
  onToggleAnimatedColorBrush,
  animatedColorConfig,
  onChangeAnimatedColorConfig,
  customAnimatedColors,
  onSaveCustomAnimatedColor,
  onDeleteCustomAnimatedColor,
  onApplyAnimatedColorToLayer,
  onClearAnimatedColorFromLayer,
  dynamicSwatches,
  activeSwatchId,
  onSelectDynamicSwatch,
  onCreateDynamicSwatch,
  onUpdateDynamicSwatchColor,
  onRenameDynamicSwatch,
  onDeleteDynamicSwatch,
  onLinkLayerColorToSwatch,
  harmonyMode,
  onChangeHarmonyMode,
  palettePresetFilter,
  onChangePalettePresetFilter,
  fillTolerance,
  fillDilation,
  onChangeFillTolerance,
  onChangeFillDilation,
  onResetFillSettings,
  onPickSwatchAndClose,
}) => {
  const [activeTab, setActiveTab] = useState<SmartColorTab>('wheel');
  const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(brushColor));
  const [hexDraft, setHexDraft] = useState<string>(() => (normalizeHex(brushColor) || '#0f172a').toUpperCase());
  const [copiedHex, setCopiedHex] = useState(false);
  const [sliderSpace, setSliderSpace] = useState<'hsb' | 'rgb'>('hsb');
  const [showWheelHarmonies, setShowWheelHarmonies] = useState(true);
  const [selectedStopIdx, setSelectedStopIdx] = useState(0);
  const [newGradName, setNewGradName] = useState('');
  const [newAnimName, setNewAnimName] = useState('');
  const [newSwatchName, setNewSwatchName] = useState('');
  const [animPreviewPhase, setAnimPreviewPhase] = useState(0);

  const wheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragZoneRef = useRef<'hue' | 'sv' | null>(null);
  const lastLiveHexRef = useRef<string>(normalizeHex(brushColor) || '#0f172a');

  const wheelGeom = useMemo(() => createWheelGeometry(WHEEL_SIZE, WHEEL_RING_THICKNESS), []);

  // Keep internal HSV synced when brushColor changes externally (eyedropper, swatch click, dynamic update)
  useEffect(() => {
    const norm = normalizeHex(brushColor) || '#0f172a';
    setHexDraft(norm.toUpperCase());
    if (norm !== lastLiveHexRef.current) {
      lastLiveHexRef.current = norm;
      const nextHsv = hexToHsv(norm);
      setHsv((prev) => ({
        // Preserve hue if color is grayscale so wheel ring cursor doesn't jump to 0°
        h: nextHsv.s < 2 ? prev.h : nextHsv.h,
        s: nextHsv.s,
        v: nextHsv.v,
      }));
    }
  }, [brushColor]);

  const currentHex = useMemo(
    () => normalizeHex(brushColor) || hsvToHex(hsv.h, hsv.s, hsv.v),
    [brushColor, hsv]
  );
  const rgb = useMemo(() => hexToRgb(currentHex), [currentHex]);
  const isPinned = useMemo(
    () => pinnedColors.some((c) => normalizeHex(c) === normalizeHex(currentHex)),
    [pinnedColors, currentHex]
  );
  const tempLabel = useMemo(() => describeColorTemperature(hsv), [hsv]);
  const paperContrast = useMemo(
    () => getContrastRatio(currentHex, paperColor || '#ffffff'),
    [currentHex, paperColor]
  );
  const tonalRamp = useMemo(() => buildTonalRamp(currentHex, 9), [currentHex]);
  const harmonySwatches = useMemo(
    () => computeColorHarmonySwatches(currentHex, harmonyMode),
    [currentHex, harmonyMode]
  );

  // Draw crisp Color Wheel (Hue Ring + SV Square + Harmony Dots + Selector Thumbs)
  useEffect(() => {
    if (activeTab !== 'wheel') return;
    const canvas = wheelCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxSize = Math.round(WHEEL_SIZE * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

    const { center, outerRadius, innerRadius, svLeft, svTop, svSize } = wheelGeom;

    // 1. Hue ring rendered as smooth 360 segments
    const ringMid = (outerRadius + innerRadius) * 0.5;
    const ringWidth = outerRadius - innerRadius;
    ctx.lineWidth = ringWidth;
    for (let deg = 0; deg < 360; deg++) {
      const a0 = ((deg - 0.7) * Math.PI) / 180;
      const a1 = ((deg + 1.3) * Math.PI) / 180;
      ctx.beginPath();
      ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.arc(center, center, ringMid, a0, a1);
      ctx.stroke();
    }

    // Subtle crisp borders around Hue ring
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center, center, innerRadius, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Inner Saturation/Value Square
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(svLeft, svTop, svSize, svSize, 8);
    ctx.clip();

    // Base hue at full S & V
    const pureHue = hsvToHex(hsv.h, 100, 100);
    ctx.fillStyle = pureHue;
    ctx.fillRect(svLeft, svTop, svSize, svSize);

    // Horizontal white -> transparent (saturation)
    const satGrad = ctx.createLinearGradient(svLeft, svTop, svLeft + svSize, svTop);
    satGrad.addColorStop(0, '#ffffff');
    satGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = satGrad;
    ctx.fillRect(svLeft, svTop, svSize, svSize);

    // Vertical transparent -> black (value)
    const valGrad = ctx.createLinearGradient(svLeft, svTop, svLeft, svTop + svSize);
    valGrad.addColorStop(0, 'rgba(0,0,0,0)');
    valGrad.addColorStop(1, '#000000');
    ctx.fillStyle = valGrad;
    ctx.fillRect(svLeft, svTop, svSize, svSize);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(svLeft, svTop, svSize, svSize, 8);
    ctx.stroke();

    // 3. Optional Harmony Indicator Dots on Hue Ring
    if (showWheelHarmonies) {
      harmonySwatches.slice(1).forEach((hHex) => {
        const hHsv = hexToHsv(hHex);
        const hRad = (hHsv.h * Math.PI) / 180;
        const hx = center + Math.cos(hRad) * ringMid;
        const hy = center + Math.sin(hRad) * ringMid;
        ctx.beginPath();
        ctx.arc(hx, hy, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = hHex;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.stroke();
      });
    }

    // 4. Hue Ring Selector Thumb & SV Square Selector Thumb
    const { hueThumb, svThumb } = hsvToWheelPoints(hsv, wheelGeom);

    // Hue thumb
    ctx.beginPath();
    ctx.arc(hueThumb.x, hueThumb.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = hsvToHex(hsv.h, 100, 100);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hueThumb.x, hueThumb.y, 9.5, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.stroke();

    // SV thumb
    ctx.beginPath();
    ctx.arc(svThumb.x, svThumb.y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = currentHex;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(svThumb.x, svThumb.y, 9, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.stroke();

    ctx.restore();
  }, [activeTab, hsv, currentHex, wheelGeom, showWheelHarmonies, harmonySwatches]);

  const applyHsvUpdate = (nextHsv: HsvColor, commitToMemory: boolean) => {
    setHsv(nextHsv);
    const nextHex = hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v);
    lastLiveHexRef.current = nextHex;
    setHexDraft(nextHex.toUpperCase());
    onChangeColor(nextHex, commitToMemory);
  };

  const applyHexDirect = (hex: string, commitToMemory: boolean) => {
    const norm = normalizeHex(hex);
    if (!norm) return;
    lastLiveHexRef.current = norm;
    const nextHsv = hexToHsv(norm);
    setHsv((prev) => ({
      h: nextHsv.s < 2 ? prev.h : nextHsv.h,
      s: nextHsv.s,
      v: nextHsv.v,
    }));
    setHexDraft(norm.toUpperCase());
    onChangeColor(norm, commitToMemory);
  };

  const getLocalWheelPoint = (clientX: number, clientY: number) => {
    const rect = wheelCanvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const scaleX = WHEEL_SIZE / Math.max(1, rect.width);
    const scaleY = WHEEL_SIZE / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const pt = getLocalWheelPoint(e.clientX, e.clientY);
    const zone = hitTestColorWheel(pt.x, pt.y, wheelGeom);
    if (!zone) return;
    dragZoneRef.current = zone;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    if (zone === 'hue') {
      const h = wheelPointToHue(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, h }, false);
    } else {
      const { s, v } = svPointToSV(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, s, v }, false);
    }
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragZoneRef.current) return;
    e.stopPropagation();
    const pt = getLocalWheelPoint(e.clientX, e.clientY);
    if (dragZoneRef.current === 'hue') {
      const h = wheelPointToHue(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, h }, false);
    } else {
      const { s, v } = svPointToSV(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, s, v }, false);
    }
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragZoneRef.current) return;
    e.stopPropagation();
    const pt = getLocalWheelPoint(e.clientX, e.clientY);
    if (dragZoneRef.current === 'hue') {
      const h = wheelPointToHue(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, h }, true);
    } else {
      const { s, v } = svPointToSV(pt.x, pt.y, wheelGeom);
      applyHsvUpdate({ ...hsv, s, v }, true);
    }
    dragZoneRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const commitHexInput = () => {
    const norm = normalizeHex(hexDraft);
    if (norm) {
      applyHexDirect(norm, true);
    } else {
      setHexDraft(currentHex.toUpperCase());
    }
  };

  const handleCopyHex = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(currentHex.toUpperCase()).catch(() => {});
    }
    setCopiedHex(true);
    window.setTimeout(() => setCopiedHex(false), 1200);
  };

  const allGradientPresets = useMemo(
    () => [...customGradients, ...BUILTIN_GRADIENT_PRESETS],
    [customGradients]
  );

  // Live animated preview canvas + status swatch ticker inside popover
  useEffect(() => {
    if (activeTab !== 'animated' && !animatedColorBrushEnabled) return;
    let rafId = 0;
    const t0 = performance.now();
    let lastDraw = 0;

    const tick = (now: number) => {
      if (now - lastDraw >= 36) {
        lastDraw = now;
        const tSec = (now - t0) / 1000;
        if (animatedColorBrushEnabled) {
          setAnimPreviewPhase(tSec);
        }
        const cv = animPreviewCanvasRef.current;
        if (cv && activeTab === 'animated') {
          const ctx = cv.getContext('2d');
          if (ctx) {
            const w = cv.width;
            const h = cv.height;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, w, h);
            const steps = 40;
            const cy = h * 0.5;
            for (let i = 0; i < steps; i++) {
              const u0 = i / steps;
              const u1 = (i + 1) / steps;
              const x0 = 12 + u0 * (w - 24);
              const x1 = 12 + u1 * (w - 24);
              const y0 = cy + Math.sin(u0 * Math.PI * 2.2) * (h * 0.2);
              const y1 = cy + Math.sin(u1 * Math.PI * 2.2) * (h * 0.2);
              const scale = computeAnimatedDynamicScale(animatedColorConfig, (u0 + u1) * 0.5, tSec);
              ctx.lineWidth = Math.max(4, 11 * scale);
              ctx.lineCap = 'round';
              ctx.strokeStyle = evaluateAnimatedColorAt(animatedColorConfig, (u0 + u1) * 0.5, tSec);
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.lineTo(x1, y1);
              ctx.stroke();
            }
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, animatedColorBrushEnabled, animatedColorConfig]);

  const allAnimatedPresets = useMemo(
    () => [...customAnimatedColors, ...BUILTIN_ANIMATED_COLOR_PRESETS],
    [customAnimatedColors]
  );

  const safeStopIndex = Math.min(selectedStopIdx, Math.max(0, gradientStops.length - 1));
  const activeDynamicSwatch = useMemo(
    () => dynamicSwatches.find((s) => s.id === activeSwatchId),
    [dynamicSwatches, activeSwatchId]
  );

  return (
    <div className="space-y-3 text-neutral-100 select-none">
      {/* TOP COLOR COMPARISON + HEX + QUICK ACTIONS */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center rounded-xl overflow-hidden border border-white/15 shrink-0 shadow-inner">
          <button
            type="button"
            onClick={() => applyHexDirect(previousColor, false)}
            className="w-7 h-9 relative group"
            style={{ backgroundColor: previousColor }}
            title={`Anterior: ${previousColor.toUpperCase()} (toca para volver)`}
          >
            <span className="sr-only">Color anterior</span>
          </button>
          <div
            className="w-9 h-9 relative"
            style={{
              background: animatedColorBrushEnabled
                ? buildAnimatedPreviewGradient(animatedColorConfig, animPreviewPhase, 10)
                : gradientBrushEnabled
                ? buildCssGradient(gradientStops, gradientMode, gradientAngle)
                : currentHex,
            }}
            title={
              animatedColorBrushEnabled
                ? 'Pincel con color animado activo'
                : gradientBrushEnabled
                ? 'Pincel con degradado activo'
                : `Actual: ${currentHex.toUpperCase()}`
            }
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 bg-black/45 border border-white/10 rounded-lg px-2 py-1">
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => setHexDraft(e.target.value)}
              onBlur={commitHexInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitHexInput();
                  (e.target as HTMLInputElement).blur();
                }
              }}
              aria-label="Código HEX"
              className="w-full min-w-0 bg-transparent text-xs font-mono font-semibold text-white uppercase tabular-nums outline-none"
            />
            <button
              type="button"
              onClick={handleCopyHex}
              className="p-1 rounded hover:bg-white/10 text-neutral-400 hover:text-white"
              title="Copiar HEX"
            >
              {copiedHex ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-neutral-400 font-mono tabular-nums px-0.5">
            <span>{tempLabel}</span>
            <span>Contraste {paperContrast}:1</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onTogglePinColor(currentHex)}
            className={`w-8 h-9 rounded-lg border flex items-center justify-center transition-colors ${
              isPinned
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                : 'bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10'
            }`}
            title={isPinned ? 'Quitar de favoritos' : 'Fijar en memoria'}
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onActivateEyedropper}
            className="w-8 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-neutral-200"
            title="Gotero en lienzo"
          >
            <Pipette className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ACTIVE MODE STRIP (ANIMATED, GRADIENT OR DYNAMIC SWATCH INDICATOR) */}
      {(animatedColorBrushEnabled || gradientBrushEnabled || activeDynamicSwatch) && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px]">
          {animatedColorBrushEnabled ? (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-6 h-3.5 rounded border border-white/25 shrink-0"
                style={{
                  background: buildAnimatedPreviewGradient(animatedColorConfig, animPreviewPhase, 10),
                }}
              />
              <span className="truncate text-neutral-200 font-medium">
                Color Animado ({ANIMATED_PATTERN_LABELS.find((p) => p.id === animatedColorConfig.pattern)?.label || 'Flujo'})
              </span>
            </div>
          ) : gradientBrushEnabled ? (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-5 h-3.5 rounded border border-white/20 shrink-0"
                style={{ background: buildCssGradient(gradientStops, gradientMode, gradientAngle) }}
              />
              <span className="truncate text-neutral-200 font-medium">
                Pincel Degradado ({gradientStops.length} tonos)
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                style={{ backgroundColor: activeDynamicSwatch?.color }}
              />
              <span className="truncate text-neutral-200 font-medium">
                Dinámico: {activeDynamicSwatch?.name}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              if (animatedColorBrushEnabled) onToggleAnimatedColorBrush(false);
              else if (gradientBrushEnabled) onToggleGradientBrush(false);
              else onSelectDynamicSwatch(undefined);
            }}
            className="text-[10px] font-semibold text-neutral-300 hover:text-white px-1.5 py-0.5 rounded bg-white/10 shrink-0"
          >
            Desactivar
          </button>
        </div>
      )}

      {/* TAB BAR */}
      <div className="grid grid-cols-6 gap-1 bg-black/35 p-1 rounded-xl border border-white/10">
        {(
          [
            { id: 'wheel', label: 'Rueda', icon: Palette },
            { id: 'memory', label: 'Memoria', icon: Bookmark },
            { id: 'gradient', label: 'Degrad.', icon: Sparkles },
            { id: 'animated', label: 'Animado', icon: Zap },
            { id: 'dynamic', label: 'Dinám.', icon: Layers },
            { id: 'harmonies', label: 'Extras', icon: SwatchBook },
          ] as { id: SmartColorTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1.5 px-0.5 rounded-lg text-[10px] font-semibold flex flex-col items-center gap-0.5 transition-colors ${
                active
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: WHEEL + SELECTOR + HSB/RGB + TONAL RAMP */}
      {activeTab === 'wheel' && (
        <div className="space-y-3">
          <div className="relative flex flex-col items-center">
            <canvas
              ref={wheelCanvasRef}
              onPointerDown={handleWheelPointerDown}
              onPointerMove={handleWheelPointerMove}
              onPointerUp={handleWheelPointerUp}
              onPointerCancel={handleWheelPointerUp}
              style={{ width: WHEEL_SIZE, height: WHEEL_SIZE, touchAction: 'none' }}
              className="cursor-crosshair block"
              aria-label="Rueda cromática interactiva"
            />
            <div className="w-full flex items-center justify-between text-[10px] text-neutral-400 mt-1 px-1">
              <button
                type="button"
                onClick={() => setShowWheelHarmonies((v) => !v)}
                className={`px-2 py-0.5 rounded border ${
                  showWheelHarmonies
                    ? 'border-white/20 bg-white/10 text-neutral-200'
                    : 'border-white/10 text-neutral-400'
                }`}
              >
                {showWheelHarmonies ? 'Puntos de armonía: ON' : 'Puntos de armonía: OFF'}
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyHexDirect(shiftColorTemperature(currentHex, -0.35), true)}
                  className="px-1.5 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/25 text-sky-200 flex items-center gap-0.5"
                  title="Enfriar tono"
                >
                  <Snowflake className="w-2.5 h-2.5" /> Frío
                </button>
                <button
                  type="button"
                  onClick={() => applyHexDirect(shiftColorTemperature(currentHex, 0.35), true)}
                  className="px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/25 text-amber-200 flex items-center gap-0.5"
                  title="Calentar tono"
                >
                  <Flame className="w-2.5 h-2.5" /> Cálido
                </button>
              </div>
            </div>
          </div>

          {/* HSB / RGB PRECISION SLIDERS */}
          <div className="space-y-1.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                Ajuste fino
              </span>
              <div className="flex rounded-md overflow-hidden border border-white/10 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setSliderSpace('hsb')}
                  className={`px-2 py-0.5 ${
                    sliderSpace === 'hsb' ? 'bg-white/15 text-white' : 'text-neutral-400'
                  }`}
                >
                  HSB
                </button>
                <button
                  type="button"
                  onClick={() => setSliderSpace('rgb')}
                  className={`px-2 py-0.5 ${
                    sliderSpace === 'rgb' ? 'bg-white/15 text-white' : 'text-neutral-400'
                  }`}
                >
                  RGB
                </button>
              </div>
            </div>

            {sliderSpace === 'hsb' ? (
              <div className="space-y-1.5">
                {[
                  {
                    label: 'H',
                    val: Math.round(hsv.h),
                    max: 360,
                    unit: '°',
                    bg: 'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                    onChange: (v: number) => applyHsvUpdate({ ...hsv, h: v }, true),
                  },
                  {
                    label: 'S',
                    val: Math.round(hsv.s),
                    max: 100,
                    unit: '%',
                    bg: `linear-gradient(to right, ${hsvToHex(hsv.h, 0, hsv.v)}, ${hsvToHex(hsv.h, 100, hsv.v)})`,
                    onChange: (v: number) => applyHsvUpdate({ ...hsv, s: v }, true),
                  },
                  {
                    label: 'B',
                    val: Math.round(hsv.v),
                    max: 100,
                    unit: '%',
                    bg: `linear-gradient(to right, #000000, ${hsvToHex(hsv.h, hsv.s, 100)})`,
                    onChange: (v: number) => applyHsvUpdate({ ...hsv, v }, true),
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2">
                    <span className="w-3 text-[10px] font-mono text-neutral-400">{row.label}</span>
                    <div className="flex-1 relative h-3 rounded-full overflow-hidden border border-white/15" style={{ background: row.bg }}>
                      <input
                        type="range"
                        min={0}
                        max={row.max}
                        value={row.val}
                        onChange={(e) => row.onChange(Number(e.target.value))}
                        aria-label={row.label}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div
                        className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white shadow bg-transparent"
                        style={{ left: `calc(${(row.val / row.max) * 100}% - 6px)` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[10px] font-mono text-neutral-200 tabular-nums">
                      {row.val}{row.unit}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                {(
                  [
                    { label: 'R', val: rgb.r, color: '#ef4444', key: 'r' },
                    { label: 'G', val: rgb.g, color: '#22c55e', key: 'g' },
                    { label: 'B', val: rgb.b, color: '#3b82f6', key: 'b' },
                  ] as const
                ).map((ch) => (
                  <div key={ch.label} className="flex items-center gap-2">
                    <span className="w-3 text-[10px] font-mono text-neutral-400">{ch.label}</span>
                    <input
                      type="range"
                      min={0}
                      max={255}
                      value={ch.val}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const nextRgb = { ...rgb, [ch.key]: val };
                        const nextHex = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
                        const nextHsv = rgbToHsv(nextRgb.r, nextRgb.g, nextRgb.b);
                        setHsv(nextHsv);
                        applyHexDirect(nextHex, true);
                      }}
                      className="flex-1 studio-slider"
                    />
                    <span className="w-9 text-right text-[10px] font-mono text-neutral-200 tabular-nums">
                      {ch.val}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* CEL-SHADING TONAL RAMP */}
          <div className="space-y-1.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span>Rampa Cel-Shading (Sombra → Luz)</span>
              {recentColors.length > 0 && <span>Últimos usados ↓</span>}
            </div>
            <div className="grid grid-cols-9 gap-1">
              {tonalRamp.map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  onClick={() => applyHexDirect(hex, true)}
                  className={`h-6 rounded-md border transition-transform active:scale-95 ${
                    i === 4
                      ? 'border-white ring-1 ring-white/50'
                      : 'border-white/15 hover:border-white/50'
                  }`}
                  style={{ backgroundColor: hex }}
                  title={i < 4 ? `Sombra: ${hex.toUpperCase()}` : i > 4 ? `Luz: ${hex.toUpperCase()}` : `Base: ${hex.toUpperCase()}`}
                />
              ))}
            </div>

            {recentColors.length > 0 && (
              <div className="flex items-center gap-1 pt-0.5 overflow-x-auto">
                {recentColors.slice(0, 8).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyHexDirect(hex, true)}
                    className={`w-6 h-6 rounded-md border shrink-0 transition-transform active:scale-95 ${
                      normalizeHex(currentHex) === hex
                        ? 'border-white scale-105'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={`Reciente: ${hex.toUpperCase()}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MEMORY (RECENT + PINNED + EXTRACT FROM CANVAS) */}
      {activeTab === 'memory' && (
        <div className="space-y-3">
          {/* PINNED FAVORITES */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-amber-300" />
                Colores Fijados ({pinnedColors.length})
              </span>
              <button
                type="button"
                onClick={() => onTogglePinColor(currentHex)}
                className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-neutral-200"
              >
                {isPinned ? 'Quitar actual' : '+ Fijar actual'}
              </button>
            </div>
            {pinnedColors.length === 0 ? (
              <p className="text-[11px] text-neutral-400 bg-black/25 border border-white/10 rounded-xl px-2.5 py-2">
                Fija tus tonos favoritos de piel, línea o sombra para tenerlos siempre a mano.
              </p>
            ) : (
              <div className="grid grid-cols-6 gap-1.5">
                {pinnedColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyHexDirect(hex, true)}
                    className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                      normalizeHex(currentHex) === hex ? 'border-white ring-1 ring-white/50' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={`Favorito: ${hex.toUpperCase()}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* USED COLOR MEMORY */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-200">
                Memoria de Colores Usados ({recentColors.length})
              </span>
              {recentColors.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecentColors}
                  className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-rose-500/20 text-[10px] text-neutral-300 hover:text-rose-200 flex items-center gap-1"
                >
                  <Eraser className="w-3 h-3" /> Limpiar
                </button>
              )}
            </div>
            {recentColors.length === 0 ? (
              <p className="text-[11px] text-neutral-400 bg-black/25 border border-white/10 rounded-xl px-2.5 py-2">
                Cada color con el que dibujes o rellenes se guardará automáticamente aquí.
              </p>
            ) : (
              <div className="grid grid-cols-6 gap-1.5">
                {recentColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyHexDirect(hex, true)}
                    className={`h-8 rounded-lg border transition-transform active:scale-95 relative ${
                      normalizeHex(currentHex) === hex ? 'border-white scale-105' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={`${hex.toUpperCase()} · Toca para usar`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* EXTRACT PALETTE FROM CANVAS */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-sky-300" />
                Extraer del Lienzo Actual
              </span>
              <button
                type="button"
                onClick={onExtractCanvasPalette}
                className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-[10px] font-semibold text-sky-100"
              >
                Muestrear
              </button>
            </div>
            {extractedPalette.length > 0 && (
              <div className="grid grid-cols-8 gap-1">
                {extractedPalette.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => applyHexDirect(hex, true)}
                    className="h-7 rounded-md border border-white/20 hover:scale-105 transition-transform"
                    style={{ backgroundColor: hex }}
                    title={`Extraído: ${hex.toUpperCase()}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GRADIENT COLORS */}
      {activeTab === 'gradient' && (
        <div className="space-y-3">
          {/* GRADIENT BRUSH TOGGLE */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/30 border border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Pincel con Degradado</div>
              <div className="text-[10px] text-neutral-400">
                Pinta trazos y formas multicolor en vivo
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleGradientBrush(!gradientBrushEnabled)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors shrink-0 ${
                gradientBrushEnabled
                  ? 'bg-white text-black border-white'
                  : 'bg-white/10 text-neutral-200 border-white/15 hover:bg-white/15'
              }`}
            >
              {gradientBrushEnabled ? 'Activo' : 'Activar'}
            </button>
          </div>

          {/* LIVE GRADIENT BAR + STOPS */}
          <div className="space-y-2">
            <div
              className="h-8 w-full rounded-xl border border-white/20 shadow-inner"
              style={{ background: buildCssGradient(gradientStops, gradientMode, gradientAngle) }}
            />

            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {gradientStops.map((stopHex, idx) => (
                  <div
                    key={`${idx}-${stopHex}`}
                    className={`flex items-center gap-1 p-1 rounded-lg border ${
                      safeStopIndex === idx
                        ? 'bg-white/15 border-white/60'
                        : 'bg-black/35 border-white/10'
                    }`}
                  >
                    <input
                      type="color"
                      value={normalizeHex(stopHex) || '#38bdf8'}
                      onChange={(e) => {
                        const next = [...gradientStops];
                        next[idx] = e.target.value;
                        onChangeGradientStops(next);
                        setSelectedStopIdx(idx);
                      }}
                      onClick={() => setSelectedStopIdx(idx)}
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                      title={`Parada ${idx + 1}: ${stopHex.toUpperCase()}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStopIdx(idx);
                        applyHexDirect(stopHex, false);
                      }}
                      className="text-[10px] font-mono text-neutral-200"
                    >
                      #{idx + 1}
                    </button>
                    {gradientStops.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = gradientStops.filter((_, i) => i !== idx);
                          onChangeGradientStops(next);
                          setSelectedStopIdx(Math.max(0, idx - 1));
                        }}
                        className="text-neutral-400 hover:text-rose-300"
                        title="Quitar parada"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                {gradientStops.length < 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...gradientStops, currentHex];
                      onChangeGradientStops(next);
                      setSelectedStopIdx(next.length - 1);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-semibold text-neutral-200 flex items-center gap-1"
                    title="Añadir color actual como parada"
                  >
                    <Plus className="w-3 h-3" /> Parada
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onChangeGradientStops([...gradientStops].reverse())}
                className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-neutral-200 flex items-center gap-1"
                title="Invertir colores del degradado"
              >
                <RotateCcw className="w-3 h-3" /> Invertir
              </button>
            </div>

            {/* MODE & ANGLE */}
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'along-stroke', label: 'A lo largo' },
                  { id: 'linear', label: 'Lineal' },
                  { id: 'radial', label: 'Radial' },
                ] as { id: StrokeGradientMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeGradientMode(m.id)}
                  className={`py-1.5 rounded-lg text-[10px] font-semibold border ${
                    gradientMode === m.id
                      ? 'bg-white/15 border-white/50 text-white'
                      : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {gradientMode === 'linear' && (
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-neutral-400">Ángulo</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={gradientAngle}
                  onChange={(e) => onChangeGradientAngle(Number(e.target.value))}
                  className="flex-1 studio-slider"
                />
                <span className="w-9 text-right font-mono text-white tabular-nums">
                  {gradientAngle}°
                </span>
              </div>
            )}
          </div>

          {/* SAVE & PRESET GRADIENTS */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newGradName}
                onChange={(e) => setNewGradName(e.target.value)}
                placeholder="Guardar degradado..."
                className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveCustomGradient(newGradName);
                  setNewGradName('');
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white shrink-0"
              >
                Guardar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
              {allGradientPresets.map((preset) => {
                const isCustom = customGradients.some((c) => c.id === preset.id);
                return (
                  <div
                    key={preset.id}
                    className="group relative rounded-xl border border-white/10 bg-black/30 p-1.5 hover:border-white/30 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChangeGradientStops([...preset.stops]);
                        onChangeGradientMode(preset.mode);
                        onChangeGradientAngle(preset.angle);
                        onToggleGradientBrush(true);
                      }}
                      className="w-full text-left space-y-1"
                    >
                      <div
                        className="h-5 w-full rounded-md border border-white/15"
                        style={{
                          background: buildCssGradient(preset.stops, preset.mode, preset.angle),
                        }}
                      />
                      <div className="text-[10px] font-medium text-neutral-200 truncate">
                        {preset.name}
                      </div>
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomGradient(preset.id)}
                        className="absolute top-1 right-1 p-1 rounded bg-black/70 text-neutral-300 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Eliminar degradado guardado"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenLayerGradientTool}
              className="w-full py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-neutral-200"
            >
              Abrir Relleno Degradado de Capa
            </button>
          </div>
        </div>
      )}

      {/* TAB 3B: ANIMATED COLORS */}
      {activeTab === 'animated' && (
        <div className="space-y-2.5">
          {/* ANIMATED BRUSH TOGGLE */}
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/35 border border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                Pincel con Color Animado
              </div>
              <div className="text-[10px] text-neutral-400">
                Colores y patrones en movimiento dentro del trazo
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleAnimatedColorBrush(!animatedColorBrushEnabled)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors shrink-0 ${
                animatedColorBrushEnabled
                  ? 'bg-white text-black border-white'
                  : 'bg-white/10 text-neutral-200 border-white/15 hover:bg-white/15'
              }`}
            >
              {animatedColorBrushEnabled ? 'Activo' : 'Activar'}
            </button>
          </div>

          {/* LIVE ANIMATED WAVE STROKE PREVIEW */}
          <canvas
            ref={animPreviewCanvasRef}
            width={296}
            height={44}
            className="w-full h-11 rounded-xl border border-white/15 bg-neutral-950 block"
            aria-label="Vista previa del patrón de color animado"
          />

          {/* PATTERN SELECTOR */}
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
              Patrón de movimiento
            </span>
            <div className="grid grid-cols-3 gap-1">
              {ANIMATED_PATTERN_LABELS.map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() =>
                    onChangeAnimatedColorConfig({ ...animatedColorConfig, pattern: pat.id })
                  }
                  className={`py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                    animatedColorConfig.pattern === pat.id
                      ? 'bg-white/15 border-white/50 text-white'
                      : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
          </div>

          {/* STOPS EDITOR (2..5 COLORS) */}
          <div className="space-y-1.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <div className="flex items-center gap-1 flex-wrap">
                {animatedColorConfig.stops.map((stopHex, idx) => (
                  <div
                    key={`${idx}-${stopHex}`}
                    className="flex items-center gap-1 p-1 rounded-lg border bg-black/35 border-white/10"
                  >
                    <input
                      type="color"
                      value={normalizeHex(stopHex) || '#22d3ee'}
                      onChange={(e) => {
                        const next = [...animatedColorConfig.stops];
                        next[idx] = e.target.value;
                        onChangeAnimatedColorConfig({ ...animatedColorConfig, stops: next });
                      }}
                      className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      title={`Color ${idx + 1}: ${stopHex.toUpperCase()}`}
                    />
                    {animatedColorConfig.stops.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = animatedColorConfig.stops.filter((_, i) => i !== idx);
                          onChangeAnimatedColorConfig({ ...animatedColorConfig, stops: next });
                        }}
                        className="text-neutral-400 hover:text-rose-300"
                        title="Quitar color"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                {animatedColorConfig.stops.length < 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...animatedColorConfig.stops, currentHex];
                      onChangeAnimatedColorConfig({ ...animatedColorConfig, stops: next });
                    }}
                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-semibold text-neutral-200 flex items-center gap-1"
                    title="Añadir color actual"
                  >
                    <Plus className="w-3 h-3" /> Color
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onChangeAnimatedColorConfig({
                    ...animatedColorConfig,
                    stops: [...animatedColorConfig.stops].reverse(),
                  })
                }
                className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-semibold text-neutral-200 flex items-center gap-1"
                title="Invertir secuencia"
              >
                <RotateCcw className="w-3 h-3" /> Invertir
              </button>
            </div>
          </div>

          {/* SPEED, FREQUENCY, DIRECTION, BLEND, DYNAMIC PULSE */}
          <div className="space-y-1.5 pt-1 border-t border-white/10">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className="text-neutral-400">Velocidad</span>
                  <span className="font-mono text-white tabular-nums">
                    {animatedColorConfig.speed.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={5.0}
                  step={0.1}
                  value={animatedColorConfig.speed}
                  onChange={(e) =>
                    onChangeAnimatedColorConfig({
                      ...animatedColorConfig,
                      speed: Number(e.target.value),
                    })
                  }
                  aria-label="Velocidad del color animado"
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className="text-neutral-400">Ciclos / trazo</span>
                  <span className="font-mono text-white tabular-nums">
                    {animatedColorConfig.frequency.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={8.0}
                  step={0.5}
                  value={animatedColorConfig.frequency}
                  onChange={(e) =>
                    onChangeAnimatedColorConfig({
                      ...animatedColorConfig,
                      frequency: Number(e.target.value),
                    })
                  }
                  aria-label="Ciclos en el trazo"
                  className="w-full studio-slider"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() =>
                  onChangeAnimatedColorConfig({
                    ...animatedColorConfig,
                    direction: animatedColorConfig.direction === 1 ? -1 : 1,
                  })
                }
                className="py-1.5 px-1.5 rounded-lg bg-black/30 hover:bg-white/10 border border-white/15 text-[10px] font-semibold text-neutral-200"
                title="Invertir sentido del flujo"
              >
                {animatedColorConfig.direction === 1 ? '→ Adelante' : '← Atrás'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeAnimatedColorConfig({
                    ...animatedColorConfig,
                    blend: animatedColorConfig.blend === 'smooth' ? 'crisp' : 'smooth',
                  })
                }
                className="py-1.5 px-1.5 rounded-lg bg-black/30 hover:bg-white/10 border border-white/15 text-[10px] font-semibold text-neutral-200"
                title="Cambiar entre transición suave o bandas nítidas"
              >
                {animatedColorConfig.blend === 'smooth' ? 'Fluido' : 'Bandas'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeAnimatedColorConfig({
                    ...animatedColorConfig,
                    dynamicPulse: !animatedColorConfig.dynamicPulse,
                  })
                }
                className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-semibold transition-colors ${
                  animatedColorConfig.dynamicPulse
                    ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                    : 'bg-black/30 border-white/15 text-neutral-400 hover:text-neutral-200'
                }`}
                title="Pulso de grosor y energía vivo a lo largo del trazo"
              >
                {animatedColorConfig.dynamicPulse ? 'Pulso ON' : 'Pulso OFF'}
              </button>
            </div>
          </div>

          {/* SAVE & PRESETS & APPLY TO LAYER */}
          <div className="space-y-1.5 pt-1.5 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newAnimName}
                onChange={(e) => setNewAnimName(e.target.value)}
                placeholder="Guardar patrón animado..."
                className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveCustomAnimatedColor(newAnimName);
                  setNewAnimName('');
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white shrink-0"
              >
                Guardar
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto pr-0.5">
              {allAnimatedPresets.map((preset) => {
                const isCustom = customAnimatedColors.some((c) => c.id === preset.id);
                return (
                  <div
                    key={preset.id}
                    className="group relative rounded-xl border border-white/10 bg-black/30 p-1.5 hover:border-white/30 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChangeAnimatedColorConfig({
                          ...preset.config,
                          stops: [...preset.config.stops],
                        });
                        onToggleAnimatedColorBrush(true);
                      }}
                      className="w-full text-left space-y-1"
                    >
                      <div
                        className="h-4 w-full rounded-md border border-white/15"
                        style={{
                          background: buildCssGradient(preset.config.stops, 'along-stroke', 90),
                        }}
                      />
                      <div className="text-[10px] font-medium text-neutral-200 truncate">
                        {preset.name}
                      </div>
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomAnimatedColor(preset.id)}
                        className="absolute top-1 right-1 p-1 rounded bg-black/70 text-neutral-300 hover:text-rose-300 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Eliminar patrón guardado"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={onApplyAnimatedColorToLayer}
                className="py-1.5 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[10px] font-semibold text-white"
                title="Aplica este patrón animado a los trazos existentes de la capa actual"
              >
                Aplicar a capa actual
              </button>
              <button
                type="button"
                onClick={onClearAnimatedColorFromLayer}
                className="py-1.5 px-2 rounded-xl bg-black/35 hover:bg-white/10 border border-white/15 text-[10px] font-semibold text-neutral-300"
                title="Quita la animación de color en la capa actual"
              >
                Fijar / Quitar de capa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DYNAMIC COLORS */}
      {activeTab === 'dynamic' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-neutral-400 leading-snug">
            Los colores dinámicos actualizan automáticamente todos los trazos y rellenos vinculados en todos los fotogramas.
          </p>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newSwatchName}
              onChange={(e) => setNewSwatchName(e.target.value)}
              placeholder="Ej: Piel, Cabello, Sombra..."
              className="flex-1 min-w-0 bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={() => {
                onCreateDynamicSwatch(newSwatchName, currentHex);
                setNewSwatchName('');
              }}
              className="px-2.5 py-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 text-xs font-semibold flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Crear
            </button>
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
            {dynamicSwatches.length === 0 ? (
              <div className="text-center py-5 px-3 rounded-xl border border-dashed border-white/15 text-[11px] text-neutral-400">
                Aún no hay muestras dinámicas. Crea una arriba usando el color actual.
              </div>
            ) : (
              dynamicSwatches.map((sw) => {
                const isSelected = activeSwatchId === sw.id;
                return (
                  <div
                    key={sw.id}
                    className={`p-2 rounded-xl border flex items-center gap-2 transition-colors ${
                      isSelected
                        ? 'bg-white/12 border-white/50'
                        : 'bg-black/30 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <input
                      type="color"
                      value={normalizeHex(sw.color) || '#ffffff'}
                      onChange={(e) => onUpdateDynamicSwatchColor(sw.id, e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border border-white/20 p-0 shrink-0"
                      title="Cambiar color en todo el proyecto"
                    />
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={sw.name}
                        onChange={(e) => onRenameDynamicSwatch(sw.id, e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-white outline-none truncate"
                        aria-label={`Nombre de muestra ${sw.name}`}
                      />
                      <div className="text-[10px] font-mono text-neutral-400 uppercase tabular-nums">
                        {sw.color}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectDynamicSwatch(isSelected ? undefined : sw.id, sw.color)
                      }
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0 ${
                        isSelected
                          ? 'bg-white text-black'
                          : 'bg-white/10 hover:bg-white/20 text-neutral-200'
                      }`}
                    >
                      {isSelected ? 'En uso' : 'Usar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onLinkLayerColorToSwatch(sw.id)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-neutral-200 shrink-0"
                      title="Vincular trazos del color actual en esta capa"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDynamicSwatch(sw.id)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/25 text-neutral-400 hover:text-rose-200 shrink-0"
                      title="Eliminar muestra dinámica"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 5: HARMONIES + STYLE PALETTES + FILL SETTINGS */}
      {activeTab === 'harmonies' && (
        <div className="space-y-3">
          {/* HARMONY MODES */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-200">Armonía Cromática</span>
              <span className="text-[10px] text-neutral-400">Basada en {currentHex.toUpperCase()}</span>
            </div>
            <div className="flex items-center flex-wrap gap-1">
              {HARMONY_LABELS.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onChangeHarmonyMode(mode.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                    harmonyMode === mode.id
                      ? 'bg-white/15 border-white/50 text-white'
                      : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {harmonySwatches.map((hex, idx) => (
                <button
                  key={`${hex}-${idx}`}
                  type="button"
                  onClick={() => applyHexDirect(hex, true)}
                  className="h-9 rounded-lg border border-white/20 flex items-end justify-center pb-1 text-[9px] font-mono text-white/95 shadow-inner transition-transform active:scale-95"
                  style={{
                    backgroundColor: hex,
                    textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                  }}
                  title={hex.toUpperCase()}
                >
                  {hex.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* CURATED ANIMATION STYLE PALETTES */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <span className="text-[11px] font-semibold text-neutral-200 block">
              Paletas de Estudio
            </span>
            <div className="flex items-center flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onChangePalettePresetFilter('default')}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                  palettePresetFilter === 'default'
                    ? 'bg-white/15 border-white/50 text-white'
                    : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Clásica
              </button>
              {ANIMATION_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangePalettePresetFilter(preset.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap border ${
                    palettePresetFilter === preset.id
                      ? 'bg-white/15 border-white/50 text-white'
                      : 'bg-black/30 border-white/10 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {preset.id === 'simpsons'
                    ? 'TV 90s'
                    : preset.id === 'total-drama'
                    ? 'Cut-Out'
                    : preset.id === 'dragon-ball'
                    ? 'Acción'
                    : preset.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {(
                (palettePresetFilter !== 'default' &&
                  ANIMATION_STYLE_PRESETS.find((p) => p.id === palettePresetFilter)?.palette) ||
                COLOR_SWATCHES
              ).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    applyHexDirect(hex, true);
                    onPickSwatchAndClose?.(hex);
                  }}
                  style={{ backgroundColor: hex }}
                  className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                    normalizeHex(currentHex) === normalizeHex(hex)
                      ? 'border-white scale-105'
                      : 'border-white/20'
                  }`}
                  title={hex.toUpperCase()}
                />
              ))}
            </div>
          </div>

          {/* FILL SETTINGS (ColorDrop & Paint Bucket) */}
          <div className="pt-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-200 flex items-center gap-1.5">
                <PaintBucket className="w-3.5 h-3.5 text-sky-400" />
                Ajustes de Relleno (ColorDrop y Cubeta)
              </span>
              <button
                type="button"
                onClick={onResetFillSettings}
                className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-neutral-300"
              >
                Restablecer
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">Tolerancia</span>
                <span className="font-mono text-white tabular-nums">{fillTolerance}</span>
              </div>
              <input
                type="range"
                min={4}
                max={125}
                step={1}
                value={fillTolerance}
                onChange={(e) => onChangeFillTolerance(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">Dilatación (expansión de borde)</span>
                <span className="font-mono text-white tabular-nums">{fillDilation} px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={fillDilation}
                onChange={(e) => onChangeFillDilation(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
