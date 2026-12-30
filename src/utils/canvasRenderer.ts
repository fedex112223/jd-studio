import {
  AnimatedColorConfig,
  ArtSubLayer,
  BoneNode,
  BrushStyle,
  CanvasElement,
  ClipboardData,
  CompositorNode,
  DynamicBackgroundConfig,
  Frame,
  FramePegPose,
  GuideOverlayType,
  LayerEffectsConfig,
  LayerLiveTransform,
  LayerMeta,
  LayerPegTransform,
  MeshCutLine,
  MotionPathMode,
  MotionPathShape,
  MultiplaneCameraConfig,
  OnionSkinConfig,
  Point,
  Project,
  SelectionState,
  SymmetryMode,
} from '../types/animation';
import {
  applyAffine,
  AttachmentAffine2D,
  computeLayerAttachmentMatrix,
  computeLayerElementWorldRectCorners,
  computeLayerParentTransformMatrix,
  computeLayerRenderTransformMatrix,
  computeLayerScratchBounds,
  FrameTransformDeltaEntry,
  getEffectiveLayerElementsForFrame,
  getLayerVisibleElements,
  isAttachmentMatrixIdentity,
  LayerRigContext,
} from './layerAttachment';
import {
  computeSingleTapStrokeRadius,
  filterLayerElementsBySubLayerVisibility,
  isZeroLengthPathStroke,
  needsIsolatedSubLayerCompositing,
  resolveAlphaLockDrawParams,
  resolveElementEffectiveSubLayer,
} from './eraserHelpers';
import {
  computeLocalStrokeWidth,
  isWatercolorTextureBrush,
  sampleArcLengthStamps,
  smoothAndResamplePath,
} from './brushEngineHelpers';
import { Muxer, ArrayBufferTarget } from 'webm-muxer';
import { drawDynamicBackground, preloadCustomDynamicBgImage } from './dynamicBackgrounds';
import { evaluateCameraAtFrame } from './audioSync';
import { computeTimelineTiming, findFrameIndexAtTime } from './speedTiming';
import {
  computeAnimatedDynamicScale,
  evaluateAnimatedColorAt,
  interpolateGradientStops,
  normalizeAnimatedColorConfig,
  StrokeGradientMode,
} from './smartColorEngine';
import type { EllipseGuideSession } from './proBrushAndCanvasTools';
import {
  CelShadeSession,
  drawProGuideOverlay,
  drawSpeedlinesToContext,
  SpeedlinesSession,
} from './proAnimationTools';
import {
  buildPuppetMeshFromCanvas,
  drawBoneMeshOverlay,
  drawBoneOverlay,
  drawScissorCutOverlay,
  hasMovedBones,
  PuppetMeshData,
  renderDeformedPuppet,
} from './bonePuppet';
import {
  drawSmartLightOverlay,
  SmartLightSession,
} from './smartLighting';
import {
  EffectsSession,
  getFrameLayerLiveEffects,
  getLiveLayerEffectsOutput,
  hasAnyEnabledEffect,
} from './layerEffects';
import { AutoFillSession } from './autoFill';
import {
  drawMeshWarpOverlay,
  MeshWarpSession,
  renderMeshWarpPreview,
} from './meshWarp';
import {
  drawMotionPathOverlay,
  drawTransformOverlay,
  renderTransformPreview,
  TransformHandle,
  TransformSession,
} from './transformMesh';
import {
  drawTrajectoryTracerOverlay,
  evaluateCustomPathMotion,
  TrajectoryTracerSession,
} from './trajectoryTracer';
import {
  drawGradientOverlay,
  drawPerspectiveOverlay,
  drawTextElementOnCanvas,
  GradientSession,
  LiquifySession,
  PerspectiveSession,
  TextToolConfig,
} from './proTools';
import {
  CloneSession,
  ColorAdjustSession,
  CropSession,
  drawCropOverlay,
  drawMarqueeOverlay,
  drawPixelGridOverlay,
  drawPixelStrokePreview,
  drawPolygonOverlay,
  drawPolylineOverlay,
  drawRulerOverlay,
  MarqueePreview,
  PixelStrokePreview,
  PolygonPreview,
  PolylineOverlay,
  RulerSession,
  ScatterSession,
  SmudgeSession,
} from './essentialTools';
import {
  ArcTrackerSession,
  drawArcTrackerOverlay,
  drawShiftTraceOverlay,
  drawSquashStretchOverlay,
  ShiftTraceSession,
  SquashStretchSession,
} from './modernProTools';
import {
  CustomGhostSession,
  CutoutRectSession,
  drawCustomGhostOverlay,
  drawCutoutRectOverlay,
  drawLoopSeamGhost,
  drawMotionSmearOverlay,
  drawSfxStampToCtx,
  drawSplitWipeOverlay,
  LoopSeamConfig,
  MotionSmearSession,
  SfxStampConfig,
  SplitWipeSession,
} from './superProTools';
import {
  drawRotate3D2DOverlay,
  renderRotate3D2DPreview,
  Rotate3D2DSession,
} from './rotate3dTo2d';
import {
  applyCompositorNodesToLayerCanvas,
  computeMultiplaneLayerTransform,
  CurveDeformerSession,
  drawCurveDeformerOverlay,
  drawEnvelopeDeformerOverlay,
  drawPencilEditorOverlay,
  EnvelopeDeformerSession,
  renderCurveDeformerPreview,
  renderEnvelopeDeformerPreview,
} from './toonProTools';
import {
  BoundedLruCache,
  chunkArray,
  computeLayerContentSignature,
} from './renderCache';

export interface ViewportTransform {
  pan: { x: number; y: number };
  zoom: number;
  rotation: number;
  flipX: boolean;
  baseScale: number;
}

const bitmapCache = new Map<string, HTMLCanvasElement>();
const bitmapDownscaleCache = new Map<string, HTMLCanvasElement>();
const customBrushCache = new Map<string, HTMLCanvasElement>();
const loadingUrls = new Set<string>();
const softStampCache = new Map<string, HTMLCanvasElement>();
const tintedCustomBrushCache = new Map<string, HTMLCanvasElement>();

type GrainKind =
  | 'cold-press'
  | 'charcoal-tooth'
  | 'canvas-weave'
  | 'felt-grain'
  | 'watercolor-tooth'
  | 'wc-granulation'
  | 'wc-cotton-rough'
  | 'wc-salt-bloom';
type TexturedStampKind =
  | 'watercolor-wash'
  | 'wc-bloom-puddle'
  | 'wc-salt-rosette'
  | 'wc-mineral-fleck'
  | 'oil-bristle'
  | 'gouache-dab'
  | 'chalk-crumb'
  | 'charcoal-smudge'
  | 'smoke-cloud'
  | 'ink-splat';

const GRAIN_TILE_SIZE = 256;
const grainMaskCache = new Map<GrainKind, Uint8Array>();
const tintedGrainTileCache = new Map<string, HTMLCanvasElement>();
const ctxPatternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern>>();
const texturedStampCache = new Map<string, HTMLCanvasElement>();
const cssColorRgbCache = new Map<string, [number, number, number]>();
let colorParserCtx: CanvasRenderingContext2D | null = null;

const MAX_COMMITTED_LAYER_CACHE = 18;
const MAX_FRAME_RIG_MESH_CACHE = 12;
const MAX_BITMAP_CACHE_ENTRIES = 120;

function releaseCanvasBackingStore(c?: HTMLCanvasElement | null): void {
  if (!c) return;
  try {
    c.width = 0;
    c.height = 0;
  } catch {
    // ignore
  }
}

function setBoundedBitmapCache(url: string, canvas: HTMLCanvasElement): void {
  if (bitmapCache.has(url)) {
    bitmapCache.delete(url);
  }
  bitmapCache.set(url, canvas);
  while (bitmapCache.size > MAX_BITMAP_CACHE_ENTRIES) {
    const oldest = bitmapCache.keys().next().value;
    if (!oldest) break;
    bitmapCache.delete(oldest);
  }
}

interface CachedLayerBitmap {
  bitmapSig: number;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
}
const committedLayerCache = new BoundedLruCache<string, CachedLayerBitmap>(
  MAX_COMMITTED_LAYER_CACHE,
  (entry) => {
    releaseCanvasBackingStore(entry.canvas);
  }
);

interface CachedRigPuppetEntry {
  bitmapSig: number;
  width: number;
  height: number;
  mesh: PuppetMeshData;
}
const frameRigMeshCache = new BoundedLruCache<string, CachedRigPuppetEntry>(
  MAX_FRAME_RIG_MESH_CACHE,
  (entry) => {
    releaseCanvasBackingStore(entry.mesh.sourceCanvas);
    releaseCanvasBackingStore(entry.mesh.hiResCanvas);
  }
);

function getLayerBitmapReadinessSig(layerEls: CanvasElement[]): number | null {
  let count = 0;
  for (let i = 0; i < layerEls.length; i++) {
    const el = layerEls[i];
    if ((el.type === 'fill' || el.type === 'bitmap' || el.type === 'erase-mask') && el.dataUrl) {
      if (!bitmapCache.has(el.dataUrl)) return null;
      count++;
    }
  }
  return count;
}

function getCachedElementLayerPuppetMesh(
  _elements: CanvasElement[],
  layerId: string,
  cacheKey: string,
  layerEls: CanvasElement[],
  width: number,
  height: number,
  showInvisibleStrokes: boolean,
  cutLines?: MeshCutLine[]
): PuppetMeshData | null {
  const cutSig =
    cutLines && cutLines.length > 0
      ? `|cuts:${cutLines
          .map(
            (c) =>
              `${Math.round(c.a.x)},${Math.round(c.a.y)}-${Math.round(c.b.x)},${Math.round(c.b.y)}`
          )
          .join(';')}`
      : '';
  const fullKey = computeLayerContentSignature(
    cacheKey,
    layerEls,
    (url) => bitmapCache.has(url),
    cutSig
  );
  const bSig = getLayerBitmapReadinessSig(layerEls);
  const existing = frameRigMeshCache.get(fullKey);
  if (
    existing &&
    bSig !== null &&
    existing.bitmapSig === bSig &&
    existing.width === width &&
    existing.height === height
  ) {
    return existing.mesh;
  }

  const src = document.createElement('canvas');
  src.width = width;
  src.height = height;
  const sCtx = src.getContext('2d', { willReadFrequently: true });
  if (!sCtx) {
    releaseCanvasBackingStore(src);
    return null;
  }
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';
  renderOrderedLayerElements(
    sCtx,
    width,
    height,
    { id: layerId, lineArtVisible: true, colorArtVisible: true },
    layerEls,
    showInvisibleStrokes
  );

  const mesh = buildPuppetMeshFromCanvas(
    src,
    layerId,
    width,
    height,
    layerEls,
    showInvisibleStrokes,
    cutLines
  );
  if (!mesh) {
    releaseCanvasBackingStore(src);
    return null;
  }

  if (bSig !== null) {
    frameRigMeshCache.set(fullKey, { bitmapSig: bSig, width, height, mesh });
  }
  return mesh;
}

function getSoftBrushStamp(color: string, radius: number, softness = 0.85): HTMLCanvasElement {
  const r = Math.max(3, Math.round(radius));
  const quantR = r <= 24 ? r : Math.round(r / 2) * 2;
  const key = `${color}|${quantR}|${softness.toFixed(2)}`;
  const existing = softStampCache.get(key);
  if (existing) return existing;

  const size = quantR * 2 + 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const sCtx = c.getContext('2d');
  if (sCtx) {
    const cx = size / 2;
    const grad = sCtx.createRadialGradient(cx, cx, Math.max(0.5, quantR * (1 - softness) * 0.4), cx, cx, quantR);
    sCtx.fillStyle = color;
    sCtx.globalAlpha = 1;
    // Build alpha falloff using offscreen tint + radial mask so any hex/rgb string works safely
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.58)');
    grad.addColorStop(0.78, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, size, size);
    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = color;
    sCtx.fillRect(0, 0, size, size);
  }
  if (softStampCache.size > 160) {
    const first = softStampCache.keys().next().value;
    if (first) softStampCache.delete(first);
  }
  softStampCache.set(key, c);
  return c;
}

function parseCssColorRgb(color: string): [number, number, number] {
  const cached = cssColorRgbCache.get(color);
  if (cached) return cached;

  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    const full =
      hex.length === 3
        ? hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
        : hex.slice(0, 6);
    const num = parseInt(full, 16);
    if (!Number.isNaN(num)) {
      const rgb: [number, number, number] = [(num >> 16) & 255, (num >> 8) & 255, num & 255];
      cssColorRgbCache.set(color, rgb);
      return rgb;
    }
  }

  const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const rgb: [number, number, number] = [
      Math.min(255, parseInt(rgbMatch[1], 10) || 0),
      Math.min(255, parseInt(rgbMatch[2], 10) || 0),
      Math.min(255, parseInt(rgbMatch[3], 10) || 0),
    ];
    cssColorRgbCache.set(color, rgb);
    return rgb;
  }

  if (typeof document !== 'undefined') {
    if (!colorParserCtx) {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      colorParserCtx = c.getContext('2d', { willReadFrequently: true });
    }
    if (colorParserCtx) {
      colorParserCtx.clearRect(0, 0, 1, 1);
      colorParserCtx.fillStyle = trimmed;
      colorParserCtx.fillRect(0, 0, 1, 1);
      const d = colorParserCtx.getImageData(0, 0, 1, 1).data;
      const rgb: [number, number, number] = [d[0], d[1], d[2]];
      cssColorRgbCache.set(color, rgb);
      return rgb;
    }
  }

  return [15, 23, 42];
}

function hashGrid2D(ix: number, iy: number, period: number, seed: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  const n = Math.sin(wx * 127.1 + wy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicNoise(u: number, v: number, period: number, seed: number): number {
  const fx = u * period;
  const fy = v * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);

  const n00 = hashGrid2D(x0, y0, period, seed);
  const n10 = hashGrid2D(x0 + 1, y0, period, seed);
  const n01 = hashGrid2D(x0, y0 + 1, period, seed);
  const n11 = hashGrid2D(x0 + 1, y0 + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function periodicFbm(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += periodicNoise(u, v, p, seed + o * 17.3) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / (norm || 1);
}

function getGrainMaskData(kind: GrainKind): Uint8Array {
  const cached = grainMaskCache.get(kind);
  if (cached) return cached;

  const size = GRAIN_TILE_SIZE;
  const data = new Uint8Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Domain warp breaks up any regular grid periodicity so strokes look hand-painted
      const wu = u + (periodicNoise(u, v, 8, 2.3) - 0.5) * 0.085;
      const wv = v + (periodicNoise(u, v, 8, 9.1) - 0.5) * 0.085;
      let val = 0.5;

      if (kind === 'cold-press') {
        // Authentic 300gsm Arches cold-press paper: organic rounded dimples + micro cellulose tooth
        const hills = periodicFbm(wu, wv, 14, 4, 1.7);
        const dimples = 1 - Math.abs(periodicFbm(u + 0.17, v + 0.31, 22, 3, 7.9) * 2 - 1);
        const micro = hashGrid2D(x, y, size, 13.9);
        val = hills * 0.48 + dimples * 0.34 + micro * 0.18;
        val = Math.max(0, Math.min(1, (val - 0.46) * 1.85 + 0.52));
      } else if (kind === 'charcoal-tooth') {
        // Organic laid cotton paper: softly warped horizontal ribs + rough tooth valleys for carbon grip
        const warpPhase = periodicNoise(u, v, 10, 3.1) * 1.9;
        const rib = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 26 + warpPhase);
        const tooth = periodicFbm(wu, wv, 24, 3, 5.4);
        const grit = periodicNoise(u, v, 96, 11.2);
        const dust = hashGrid2D(x, y, size, 19.7);
        val = rib * 0.24 + tooth * 0.42 + grit * 0.19 + dust * 0.15;
        val = Math.max(0, Math.min(1, (val - 0.46) * 2.15 + 0.48));
      } else if (kind === 'canvas-weave') {
        // Natural linen canvas: irregular woven slubs with organic fiber jitter (no synthetic sine grid)
        const warpSlub = periodicNoise(u, v, 12, 4.5);
        const weftSlub = periodicNoise(u, v, 12, 8.2);
        const warp = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 28 + warpSlub * 1.35);
        const weft = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 28 + weftSlub * 1.35);
        const cross = warp * 0.52 + weft * 0.52 - Math.abs(warp - weft) * 0.22;
        const fiber = periodicFbm(wu, wv, 40, 2, 12.6);
        const micro = hashGrid2D(x, y, size, 27.3);
        val = cross * 0.56 + fiber * 0.28 + micro * 0.16;
        val = Math.max(0, Math.min(1, (val - 0.49) * 1.7 + 0.54));
      } else if (kind === 'felt-grain') {
        // Directional porous felt nib fibers with soft capillary density variation
        const fiberA = periodicFbm(wu * 1.5, wv * 0.75, 28, 3, 6.2);
        const fiberB = periodicFbm(u, v, 48, 2, 11.4);
        const fine = hashGrid2D(x, y, size, 23.1);
        val = fiberA * 0.46 + fiberB * 0.36 + fine * 0.18;
        val = Math.max(0, Math.min(1, (val - 0.44) * 1.48 + 0.6));
      } else if (kind === 'wc-granulation') {
        // Flocculating mineral pigment settling naturally into deep organic valleys (Voronoi-like ridge pooling)
        const macro = periodicFbm(wu, wv, 10, 3, 4.1);
        const cell = Math.abs(periodicFbm(wu + 0.25, wv + 0.11, 26, 3, 9.7) * 2 - 1);
        const floc = Math.pow(1 - cell, 1.4);
        const speck = hashGrid2D(x, y, size, 29.3);
        val = macro * 0.34 + floc * 0.46 + speck * 0.2;
        val = Math.max(0, Math.min(1, (val - 0.4) * 2.05 + 0.48));
      } else if (kind === 'wc-cotton-rough') {
        // Heavy rough cotton rag paper: pronounced organic pulp tufts and deep tooth pockets
        const warp = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 20 + periodicNoise(u, v, 10, 3.3) * 1.8);
        const weft = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 20 + periodicNoise(u, v, 10, 7.1) * 1.8);
        const pulp = periodicFbm(wu, wv, 22, 4, 11.2);
        const pocket = 1 - Math.abs(periodicNoise(u, v, 44, 19.4) * 2 - 1);
        val = (warp * 0.2 + weft * 0.2) + pulp * 0.4 + pocket * 0.2;
        val = Math.max(0, Math.min(1, (val - 0.45) * 1.9 + 0.5));
      } else if (kind === 'wc-salt-bloom') {
        // Mottled wet wash punctuated by organic lifted salt-crystal rings and feathering
        const base = periodicFbm(wu, wv, 12, 3, 5.1);
        const cField = periodicFbm(u + 0.09, v + 0.42, 18, 2, 21.9);
        const rim = Math.max(0, 1 - Math.abs(cField - 0.54) * 9.0);
        const lift = Math.max(0, 0.52 - cField) * 0.85;
        val = base * 0.55 + rim * 0.38 - lift * 0.28 + hashGrid2D(x, y, size, 31.1) * 0.14;
        val = Math.max(0, Math.min(1, (val - 0.4) * 1.82 + 0.52));
      } else {
        // watercolor-tooth: soft wet pools, natural pigment settling & organic cotton rag bumps
        const pool = periodicFbm(wu, wv, 9, 4, 2.8);
        const settle = Math.pow(periodicFbm(wu + 0.33, wv + 0.19, 20, 3, 6.9), 1.3);
        const tooth = periodicNoise(u, v, 84, 14.3);
        val = pool * 0.42 + settle * 0.36 + tooth * 0.22;
        val = Math.max(0, Math.min(1, (val - 0.45) * 1.7 + 0.52));
      }

      data[y * size + x] = Math.round(val * 255);
    }
  }

  grainMaskCache.set(kind, data);
  return data;
}

function getGrainPattern(
  ctx: CanvasRenderingContext2D,
  color: string,
  kind: GrainKind,
  floorAlpha = 35,
  contrast = 1.15
): CanvasPattern | string {
  const key = `${color}|${kind}|${floorAlpha}|${contrast.toFixed(2)}`;
  let patMap = ctxPatternCache.get(ctx);
  if (!patMap) {
    patMap = new Map<string, CanvasPattern>();
    ctxPatternCache.set(ctx, patMap);
  }
  const existingPat = patMap.get(key);
  if (existingPat) return existingPat;

  let tile = tintedGrainTileCache.get(key);
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = GRAIN_TILE_SIZE;
    tile.height = GRAIN_TILE_SIZE;
    const tCtx = tile.getContext('2d');
    if (tCtx) {
      const [r, g, b] = parseCssColorRgb(color);
      const mask = getGrainMaskData(kind);
      const img = tCtx.createImageData(GRAIN_TILE_SIZE, GRAIN_TILE_SIZE);
      const out = img.data;
      const span = 255 - floorAlpha;
      for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
        const norm = Math.pow(mask[i] / 255, contrast);
        out[p] = r;
        out[p + 1] = g;
        out[p + 2] = b;
        out[p + 3] = Math.max(0, Math.min(255, Math.round(floorAlpha + norm * span)));
      }
      tCtx.putImageData(img, 0, 0);
    }
    if (tintedGrainTileCache.size > 110) {
      const first = tintedGrainTileCache.keys().next().value;
      if (first) tintedGrainTileCache.delete(first);
    }
    tintedGrainTileCache.set(key, tile);
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    if (patMap.size > 110) {
      const first = patMap.keys().next().value;
      if (first) patMap.delete(first);
    }
    patMap.set(key, pattern);
    return pattern;
  }
  return color;
}

function getTexturedBrushStamp(
  kind: TexturedStampKind,
  color: string,
  radius: number,
  variant = 0
): HTMLCanvasElement {
  const r = Math.max(4, Math.round(radius));
  const quantR = r <= 20 ? r : r <= 48 ? Math.round(r / 2) * 2 : Math.round(r / 4) * 4;
  const vIdx = ((variant | 0) % 4 + 4) % 4;
  const vSeed = vIdx * 97.31;
  const key = `${kind}|${color}|${quantR}|v${vIdx}`;
  const existing = texturedStampCache.get(key);
  if (existing) return existing;

  const size = quantR * 2 + 12;
  const cx = size / 2;
  const cy = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const sCtx = c.getContext('2d');

  if (sCtx) {
    const [cr, cg, cb] = parseCssColorRgb(color);
    const darkRgb = `rgb(${Math.max(0, Math.round(cr * 0.62))},${Math.max(
      0,
      Math.round(cg * 0.62)
    )},${Math.max(0, Math.round(cb * 0.62))})`;
    const deeperRgb = `rgb(${Math.max(0, Math.round(cr * 0.46))},${Math.max(
      0,
      Math.round(cg * 0.46)
    )},${Math.max(0, Math.round(cb * 0.46))})`;
    const lightRgb = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.44))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.44)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.44))})`;

    const traceOrganicBlob = (scaleMul: number, lobes = 56, irregularity = 1) => {
      sCtx.beginPath();
      const ph1 = 0.5 + deterministicRand(vSeed + 1) * Math.PI * 2;
      const ph2 = 1.7 + deterministicRand(vSeed + 3) * Math.PI * 2;
      const ph3 = 2.4 + deterministicRand(vSeed + 5) * Math.PI * 2;
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const wob =
          0.8 +
          irregularity *
            (0.11 * Math.sin(a * 3 + ph1) +
              0.08 * Math.cos(a * 5 + ph2) +
              0.045 * Math.sin(a * 7 + ph3) +
              0.025 * Math.cos(a * 11 + vSeed));
        const rr = quantR * wob * scaleMul;
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) sCtx.moveTo(px, py);
        else sCtx.lineTo(px, py);
      }
      sCtx.closePath();
    };

    if (kind === 'watercolor-wash') {
      // Feathered wet outer diffusion halo
      sCtx.save();
      traceOrganicBlob(1.06, 56, 1.08);
      const outerGrad = sCtx.createRadialGradient(cx, cy, quantR * 0.25, cx, cy, quantR * 1.06);
      outerGrad.addColorStop(0, `rgba(${cr},${cg},${cb},0.26)`);
      outerGrad.addColorStop(0.68, `rgba(${cr},${cg},${cb},0.34)`);
      outerGrad.addColorStop(0.9, `rgba(${cr},${cg},${cb},0.16)`);
      outerGrad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      sCtx.fillStyle = outerGrad;
      sCtx.fill();

      // Main translucent pigment wash pushed gently toward drying edge (no hard sticker outline!)
      traceOrganicBlob(0.95, 56, 1.0);
      const bodyGrad = sCtx.createRadialGradient(
        cx + (deterministicRand(vSeed + 11) - 0.5) * quantR * 0.22,
        cy + (deterministicRand(vSeed + 13) - 0.5) * quantR * 0.22,
        quantR * 0.08,
        cx,
        cy,
        quantR * 0.96
      );
      bodyGrad.addColorStop(0, `rgba(${cr},${cg},${cb},0.18)`);
      bodyGrad.addColorStop(0.62, `rgba(${cr},${cg},${cb},0.32)`);
      bodyGrad.addColorStop(0.86, `rgba(${Math.round(cr * 0.7)},${Math.round(cg * 0.7)},${Math.round(cb * 0.7)},0.48)`);
      bodyGrad.addColorStop(1, `rgba(${Math.round(cr * 0.65)},${Math.round(cg * 0.65)},${Math.round(cb * 0.65)},0)`);
      sCtx.fillStyle = bodyGrad;
      sCtx.fill();

      // Clip interior granulation & subtle paper lift pits inside organic puddle
      traceOrganicBlob(0.95, 56, 1.0);
      sCtx.clip();

      sCtx.fillStyle = darkRgb;
      const granCount = Math.max(16, Math.min(54, Math.round(quantR * 1.6)));
      for (let i = 0; i < granCount; i++) {
        const ang = deterministicRand(vSeed + i * 19 + 3) * Math.PI * 2;
        const dist = Math.pow(deterministicRand(vSeed + i * 31 + 7), 0.68) * quantR * 0.86;
        const gx = cx + Math.cos(ang) * dist;
        const gy = cy + Math.sin(ang) * dist;
        const gr = Math.max(0.55, quantR * (0.035 + deterministicRand(vSeed + i * 41) * 0.085));
        sCtx.globalAlpha = 0.09 + deterministicRand(vSeed + i * 53) * 0.16;
        sCtx.beginPath();
        sCtx.arc(gx, gy, gr, 0, Math.PI * 2);
        sCtx.fill();
      }

      // Softly feathered capillary drying rim
      sCtx.strokeStyle = darkRgb;
      sCtx.globalAlpha = 0.24;
      sCtx.lineWidth = Math.max(1.2, quantR * 0.18);
      traceOrganicBlob(0.92, 56, 1.02);
      sCtx.stroke();
      sCtx.restore();

      // Carve tiny cotton paper tooth highlights so wash breathes naturally
      sCtx.save();
      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.fillStyle = '#000';
      const toothCount = Math.max(8, Math.min(28, Math.round(quantR * 0.85)));
      for (let i = 0; i < toothCount; i++) {
        const ang = deterministicRand(vSeed + i * 23 + 17) * Math.PI * 2;
        const dist = Math.sqrt(deterministicRand(vSeed + i * 29 + 19)) * quantR * 0.8;
        const tx = cx + Math.cos(ang) * dist;
        const ty = cy + Math.sin(ang) * dist;
        const tr = Math.max(0.55, quantR * (0.03 + deterministicRand(vSeed + i * 61) * 0.055));
        sCtx.globalAlpha = 0.14 + deterministicRand(vSeed + i * 71) * 0.16;
        sCtx.beginPath();
        sCtx.arc(tx, ty, tr, 0, Math.PI * 2);
        sCtx.fill();
      }
      sCtx.restore();
    } else if (kind === 'wc-bloom-puddle') {
      // Wet-on-wet capillary bloom: luminous lifted interior + feathered darker tide mark
      sCtx.save();
      traceOrganicBlob(1.02, 60, 1.15);
      sCtx.clip();

      const grad = sCtx.createRadialGradient(
        cx + (deterministicRand(vSeed + 9) - 0.5) * quantR * 0.2,
        cy + (deterministicRand(vSeed + 15) - 0.5) * quantR * 0.2,
        quantR * 0.05,
        cx,
        cy,
        quantR * 1.02
      );
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},0.06)`);
      grad.addColorStop(0.52, `rgba(${cr},${cg},${cb},0.18)`);
      grad.addColorStop(0.78, `rgba(${Math.round(cr * 0.68)},${Math.round(cg * 0.68)},${Math.round(cb * 0.68)},0.48)`);
      grad.addColorStop(0.9, `rgba(${Math.round(cr * 0.56)},${Math.round(cg * 0.56)},${Math.round(cb * 0.56)},0.64)`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, size, size);

      // Multi-ring soft backrun edges (never one flat hard ring)
      for (let ring = 0; ring < 2; ring++) {
        traceOrganicBlob(0.84 + ring * 0.08, 60, 1.12 + ring * 0.08);
        sCtx.strokeStyle = ring === 0 ? darkRgb : deeperRgb;
        sCtx.lineWidth = Math.max(0.9, quantR * (ring === 0 ? 0.14 : 0.07));
        sCtx.globalAlpha = ring === 0 ? 0.26 : 0.18;
        sCtx.stroke();
      }
      sCtx.restore();
    } else if (kind === 'wc-salt-rosette') {
      const haloGrad = sCtx.createRadialGradient(cx, cy, 0.5, cx, cy, quantR * 0.96);
      haloGrad.addColorStop(0, 'rgba(255,255,255,0.72)');
      haloGrad.addColorStop(0.38, lightRgb);
      haloGrad.addColorStop(0.72, color);
      haloGrad.addColorStop(0.88, darkRgb);
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = haloGrad;
      sCtx.globalAlpha = 0.44;
      sCtx.beginPath();
      sCtx.arc(cx, cy, quantR * 0.96, 0, Math.PI * 2);
      sCtx.fill();

      const rays = 14;
      sCtx.lineCap = 'round';
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + deterministicRand(vSeed + i * 17) * 0.4;
        const rIn = quantR * (0.12 + deterministicRand(vSeed + i * 11) * 0.12);
        const rOut = quantR * (0.52 + deterministicRand(vSeed + i * 29) * 0.34);
        const g = sCtx.createLinearGradient(
          cx + Math.cos(a) * rIn,
          cy + Math.sin(a) * rIn,
          cx + Math.cos(a) * rOut,
          cy + Math.sin(a) * rOut
        );
        if (i % 2 === 0) {
          g.addColorStop(0, 'rgba(255,255,255,0.6)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
        } else {
          g.addColorStop(0, `rgba(${Math.round(cr * 0.62)},${Math.round(cg * 0.62)},${Math.round(cb * 0.62)},0.3)`);
          g.addColorStop(1, `rgba(${Math.round(cr * 0.62)},${Math.round(cg * 0.62)},${Math.round(cb * 0.62)},0)`);
        }
        sCtx.strokeStyle = g;
        sCtx.lineWidth = Math.max(0.7, quantR * 0.085);
        sCtx.beginPath();
        sCtx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        sCtx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        sCtx.stroke();
      }
    } else if (kind === 'wc-mineral-fleck') {
      // Natural flocculated mineral sediment clusters settling into paper dimples
      const flecks = Math.max(18, Math.min(48, Math.round(quantR * 1.6)));
      for (let i = 0; i < flecks; i++) {
        const a = deterministicRand(vSeed + i * 23 + 5) * Math.PI * 2;
        const d = Math.pow(deterministicRand(vSeed + i * 37 + 11), 0.72) * quantR * 0.9;
        const fx = cx + Math.cos(a) * d;
        const fy = cy + Math.sin(a) * d;
        const fr = Math.max(0.5, quantR * (0.04 + deterministicRand(vSeed + i * 53) * 0.1));
        const rx = fr * (0.8 + deterministicRand(vSeed + i * 41) * 0.65);
        const ry = fr * (0.65 + deterministicRand(vSeed + i * 47) * 0.55);
        sCtx.fillStyle = i % 4 === 0 ? deeperRgb : i % 2 === 0 ? darkRgb : color;
        sCtx.globalAlpha = 0.22 + deterministicRand(vSeed + i * 61) * 0.46;
        sCtx.beginPath();
        sCtx.ellipse(fx, fy, rx, ry, a, 0, Math.PI * 2);
        sCtx.fill();
      }
    } else if (kind === 'oil-bristle') {
      // High-detail tapered flat hog-bristle impasto brush dab with 3D ridge highlights & valleys
      const rx = quantR * 1.06;
      const ry = Math.max(3.5, quantR * 0.72);
      const strands = 22;

      // Rich solid under-body so strokes never look gappy
      sCtx.fillStyle = color;
      sCtx.globalAlpha = 0.68;
      sCtx.beginPath();
      sCtx.ellipse(cx, cy, rx * 0.84, ry * 0.82, 0, 0, Math.PI * 2);
      sCtx.fill();

      sCtx.lineCap = 'round';
      for (let b = 0; b < strands; b++) {
        const t = b / (strands - 1);
        const yOff = (t - 0.5) * ry * 1.9;
        const env = Math.max(0.32, 1 - Math.pow((t - 0.5) * 1.85, 2) * 0.48);
        const lenL = rx * (0.68 + deterministicRand(vSeed + b * 17) * 0.36) * env;
        const lenR = rx * (0.62 + deterministicRand(vSeed + b * 29) * 0.42) * env;
        const bow = (deterministicRand(vSeed + b * 37) - 0.5) * ry * 0.24;
        const lw = Math.max(0.9, (ry * 1.95) / strands * (0.72 + deterministicRand(vSeed + b * 43) * 0.78));

        // Base bristle paint filament
        sCtx.strokeStyle = color;
        sCtx.globalAlpha = 0.52 + deterministicRand(vSeed + b * 53) * 0.44;
        sCtx.lineWidth = lw;
        sCtx.beginPath();
        sCtx.moveTo(cx - lenL, cy + yOff);
        sCtx.quadraticCurveTo(cx, cy + yOff + bow, cx + lenR, cy + yOff);
        sCtx.stroke();

        // Top specular impasto ridge or shadowed bristle groove
        if (b % 3 === 0) {
          sCtx.strokeStyle = lightRgb;
          sCtx.globalAlpha = 0.28 + deterministicRand(vSeed + b * 61) * 0.14;
          sCtx.lineWidth = Math.max(0.55, lw * 0.36);
          sCtx.beginPath();
          sCtx.moveTo(cx - lenL * 0.85, cy + yOff - lw * 0.28);
          sCtx.quadraticCurveTo(cx, cy + yOff + bow - lw * 0.28, cx + lenR * 0.8, cy + yOff - lw * 0.28);
          sCtx.stroke();
        } else if (b % 4 === 1) {
          sCtx.strokeStyle = darkRgb;
          sCtx.globalAlpha = 0.24;
          sCtx.lineWidth = Math.max(0.5, lw * 0.34);
          sCtx.beginPath();
          sCtx.moveTo(cx - lenL * 0.78, cy + yOff + lw * 0.3);
          sCtx.quadraticCurveTo(cx, cy + yOff + bow + lw * 0.3, cx + lenR * 0.74, cy + yOff + lw * 0.3);
          sCtx.stroke();
        }
      }
    } else if (kind === 'gouache-dab') {
      // Creamy opaque flat-sable gouache dab with organic curved hair-tuft ends & micro paper tooth
      const rx = quantR * 0.98;
      const ry = Math.max(3.5, quantR * 0.7);
      sCtx.fillStyle = color;
      sCtx.globalAlpha = 0.92;
      sCtx.beginPath();
      sCtx.ellipse(cx, cy, rx * 0.86, ry * 0.84, (deterministicRand(vSeed + 7) - 0.5) * 0.12, 0, Math.PI * 2);
      sCtx.fill();

      // Tapered buttery brush hair tufts instead of rectangular bars
      const hairs = 16;
      sCtx.lineCap = 'round';
      for (let h = 0; h < hairs; h++) {
        const t = h / (hairs - 1) - 0.5;
        const hy = cy + t * ry * 1.72;
        const halfLen = rx * (0.66 + deterministicRand(vSeed + h * 23) * 0.4) * (1 - Math.abs(t) * 0.35);
        const curve = (deterministicRand(vSeed + h * 31) - 0.5) * ry * 0.18;
        sCtx.strokeStyle = h % 5 === 0 ? lightRgb : color;
        sCtx.globalAlpha = h % 5 === 0 ? 0.34 : 0.65 + deterministicRand(vSeed + h * 37) * 0.3;
        sCtx.lineWidth = Math.max(1.0, (ry * 1.8) / hairs * (0.85 + deterministicRand(vSeed + h * 41) * 0.45));
        sCtx.beginPath();
        sCtx.moveTo(cx - halfLen, hy);
        sCtx.quadraticCurveTo(cx, hy + curve, cx + halfLen, hy);
        sCtx.stroke();
      }
      // Micro cold-press tooth break-up
      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.fillStyle = '#000';
      const pits = Math.max(14, Math.min(34, Math.round(quantR * 1.1)));
      for (let p = 0; p < pits; p++) {
        const px = cx + (deterministicRand(vSeed + p * 19 + 5) - 0.5) * rx * 1.7;
        const py = cy + (deterministicRand(vSeed + p * 31 + 11) - 0.5) * ry * 1.6;
        const pr = Math.max(0.45, quantR * (0.03 + deterministicRand(vSeed + p * 47) * 0.055));
        sCtx.globalAlpha = 0.22 + deterministicRand(vSeed + p * 59) * 0.36;
        sCtx.beginPath();
        sCtx.arc(px, py, pr, 0, Math.PI * 2);
        sCtx.fill();
      }
    } else if (kind === 'chalk-crumb' || kind === 'charcoal-smudge') {
      const isChalk = kind === 'chalk-crumb';
      // Soft under-smudge dust cloud for natural carbon/pastel adhesion
      const dustGrad = sCtx.createRadialGradient(cx, cy, quantR * 0.1, cx, cy, quantR * 0.94);
      dustGrad.addColorStop(0, `rgba(${cr},${cg},${cb},${isChalk ? 0.36 : 0.44})`);
      dustGrad.addColorStop(0.65, `rgba(${cr},${cg},${cb},${isChalk ? 0.22 : 0.26})`);
      dustGrad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      sCtx.fillStyle = dustGrad;
      sCtx.beginPath();
      sCtx.arc(cx, cy, quantR * 0.94, 0, Math.PI * 2);
      sCtx.fill();

      // Irregular faceted mineral/carbon shards (never sharp rectangles!)
      const numBits = Math.max(18, Math.min(44, Math.round(quantR * 1.65)));
      sCtx.fillStyle = color;
      for (let i = 0; i < numBits; i++) {
        const ang = deterministicRand(vSeed + i * 17 + 1) * Math.PI * 2;
        const maxDist = quantR * (isChalk ? 0.8 : 0.88);
        const dist = Math.pow(deterministicRand(vSeed + i * 29 + 3), 0.72) * maxDist;
        const bx = cx + Math.cos(ang) * dist;
        const by = cy + Math.sin(ang) * dist;
        const br = Math.max(0.7, quantR * (0.09 + deterministicRand(vSeed + i * 43) * 0.2));
        sCtx.globalAlpha = 0.24 + deterministicRand(vSeed + i * 59) * 0.62;
        sCtx.beginPath();
        const sides = isChalk ? 5 : 6;
        for (let k = 0; k < sides; k++) {
          const ka = (k / sides) * Math.PI * 2 + deterministicRand(vSeed + i * 7 + k * 13) * 0.6;
          const kr = br * (0.65 + deterministicRand(vSeed + i * 19 + k * 23) * 0.55);
          const vx = bx + Math.cos(ka) * kr;
          const vy = by + Math.sin(ka) * kr * (isChalk ? 0.82 : 1.0);
          if (k === 0) sCtx.moveTo(vx, vy);
          else sCtx.lineTo(vx, vy);
        }
        sCtx.closePath();
        sCtx.fill();
      }
      // Carve directional laid-paper tooth valleys straight through the crumb stamp
      sCtx.globalCompositeOperation = 'destination-out';
      sCtx.fillStyle = '#000';
      const pits = Math.max(16, Math.min(42, Math.round(quantR * 1.45)));
      for (let p = 0; p < pits; p++) {
        const px = cx + (deterministicRand(vSeed + p * 37 + 9) - 0.5) * quantR * 1.75;
        const py = cy + (deterministicRand(vSeed + p * 53 + 13) - 0.5) * quantR * 1.75;
        const prx = Math.max(0.6, quantR * (0.055 + deterministicRand(vSeed + p * 11) * 0.14));
        const pry = Math.max(0.4, prx * (isChalk ? 0.55 : 0.45));
        sCtx.globalAlpha = 0.48 + deterministicRand(vSeed + p * 29) * 0.42;
        sCtx.beginPath();
        sCtx.ellipse(px, py, prx, pry, (deterministicRand(vSeed + p * 71) - 0.5) * 0.35, 0, Math.PI * 2);
        sCtx.fill();
      }
    } else if (kind === 'smoke-cloud') {
      const lobes = 7;
      for (let l = 0; l < lobes; l++) {
        const ang = (l / lobes) * Math.PI * 2 + deterministicRand(vSeed + l * 13) * 0.6;
        const dist = quantR * (0.12 + deterministicRand(vSeed + l * 17) * 0.32);
        const lx = cx + Math.cos(ang) * dist;
        const ly = cy + Math.sin(ang) * dist;
        const lr = quantR * (0.34 + deterministicRand(vSeed + l * 31) * 0.28);
        const g = sCtx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},0.48)`);
        g.addColorStop(0.55, `rgba(${cr},${cg},${cb},0.18)`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        sCtx.fillStyle = g;
        sCtx.beginPath();
        sCtx.arc(lx, ly, lr, 0, Math.PI * 2);
        sCtx.fill();
      }
    } else {
      // ink-splat: organic high-energy teardrop spatter + variable satellite droplets & mist
      sCtx.fillStyle = color;
      traceOrganicBlob(0.76, 28, 1.85);
      sCtx.fill();

      const drops = 9;
      for (let m = 0; m < drops; m++) {
        const a = deterministicRand(vSeed + m * 29 + 7) * Math.PI * 2;
        const dist = quantR * (0.58 + deterministicRand(vSeed + m * 13) * 0.44);
        const mr = Math.max(0.6, quantR * (0.045 + deterministicRand(vSeed + m * 17) * 0.14));
        const mx = cx + Math.cos(a) * dist;
        const my = cy + Math.sin(a) * dist;
        sCtx.globalAlpha = 0.65 + deterministicRand(vSeed + m * 41) * 0.35;
        sCtx.beginPath();
        sCtx.ellipse(mx, my, mr * 1.35, mr * 0.85, a, 0, Math.PI * 2);
        sCtx.fill();
      }
    }
  }

  if (texturedStampCache.size > 360) {
    const first = texturedStampCache.keys().next().value;
    if (first) texturedStampCache.delete(first);
  }
  texturedStampCache.set(key, c);
  return c;
}

export function registerBitmapCanvas(key: string, canvas: HTMLCanvasElement) {
  bitmapCache.set(key, canvas);
  const prefix = `${key}::`;
  for (const cacheKey of Array.from(bitmapDownscaleCache.keys())) {
    if (cacheKey.startsWith(prefix)) {
      bitmapDownscaleCache.delete(cacheKey);
    }
  }
}

function getHighQualityScaledBitmap(
  sourceKey: string,
  source: HTMLCanvasElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const safeTargetW = Math.max(1, Math.round(targetW));
  const safeTargetH = Math.max(1, Math.round(targetH));
  if (source.width <= safeTargetW * 2 && source.height <= safeTargetH * 2) {
    return source;
  }

  const cacheKey = `${sourceKey}::${safeTargetW}x${safeTargetH}`;
  const hit = bitmapDownscaleCache.get(cacheKey);
  if (hit) return hit;

  let current = source;
  let curW = source.width;
  let curH = source.height;

  while (curW * 0.5 > safeTargetW || curH * 0.5 > safeTargetH) {
    const nextW = Math.max(safeTargetW, Math.round(curW * 0.5));
    const nextH = Math.max(safeTargetH, Math.round(curH * 0.5));
    if (nextW === curW && nextH === curH) break;
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sCtx = step.getContext('2d');
    if (!sCtx) return source;
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(current, 0, 0, nextW, nextH);
    current = step;
    curW = nextW;
    curH = nextH;
  }

  if (bitmapDownscaleCache.size >= 64) {
    const oldestKey = bitmapDownscaleCache.keys().next().value;
    if (oldestKey) bitmapDownscaleCache.delete(oldestKey);
  }
  bitmapDownscaleCache.set(cacheKey, current);
  return current;
}

export function registerCustomBrushCanvas(id: string, canvas: HTMLCanvasElement) {
  customBrushCache.set(id, canvas);
  tintedCustomBrushCache.clear();
}

export function getCachedBitmap(key?: string): HTMLCanvasElement | undefined {
  if (!key) return undefined;
  const existing = bitmapCache.get(key);
  if (existing) {
    bitmapCache.delete(key);
    bitmapCache.set(key, existing);
  }
  return existing;
}

export function hydrateBitmaps(urls: string[], onLoaded: () => void) {
  for (const url of urls) {
    if (!url || bitmapCache.has(url) || loadingUrls.has(url)) continue;
    loadingUrls.add(url);
    const img = new Image();
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 1;
      c.height = img.naturalHeight || 1;
      const ctx = c.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0);
      setBoundedBitmapCache(url, c);
      loadingUrls.delete(url);
      onLoaded();
    };
    img.onerror = () => {
      loadingUrls.delete(url);
    };
    img.src = url;
  }
}

async function preloadBitmapsAsync(urls: string[]): Promise<void> {
  const unique = Array.from(new Set(urls.filter((u) => Boolean(u) && !bitmapCache.has(u))));
  if (unique.length === 0) return;
  const batches = chunkArray(unique, 12);
  for (const batch of batches) {
    await Promise.all(
      batch.map(
        (url) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            if (/^https?:\/\//i.test(url)) {
              img.crossOrigin = 'anonymous';
            }
            img.onload = () => {
              const c = document.createElement('canvas');
              c.width = img.naturalWidth || 1;
              c.height = img.naturalHeight || 1;
              const ctx = c.getContext('2d');
              if (ctx) ctx.drawImage(img, 0, 0);
              setBoundedBitmapCache(url, c);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          })
      )
    );
  }
}

export function screenToCanvas(
  clientX: number,
  clientY: number,
  viewportRect: DOMRect,
  canvasWidth: number,
  canvasHeight: number,
  transform: ViewportTransform
): Point {
  const centerX = viewportRect.left + viewportRect.width / 2 + transform.pan.x;
  const centerY = viewportRect.top + viewportRect.height / 2 + transform.pan.y;

  const dx = clientX - centerX;
  const dy = clientY - centerY;

  const rad = (-transform.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;

  const totalScale = transform.baseScale * transform.zoom;
  const flipSign = transform.flipX ? -1 : 1;

  return {
    x: (rx / totalScale) * flipSign + canvasWidth / 2,
    y: ry / totalScale + canvasHeight / 2,
  };
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}

function deterministicRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function strokeChiselRibbon(
  ctx: CanvasRenderingContext2D,
  sampled: Point[],
  cumDist: number[],
  getW: (idx: number) => number,
  nibAngle: number,
  strokeWidth: number
) {
  const spacing = Math.max(1.2, Math.min(2.8, strokeWidth * 0.12));
  const stamps = sampleArcLengthStamps(sampled, cumDist, getW, spacing, true);
  const thickScale = Math.max(0.18, Math.min(0.45, 2.8 / Math.max(4, strokeWidth)));
  for (let i = 0; i < stamps.length; i++) {
    const st = stamps[i];
    const hw = Math.max(0.8, st.width * 0.62);
    const hh = Math.max(0.7, st.width * thickScale * 0.5);
    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.rotate(nibAngle);
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, hw * 2, hh * 2, Math.min(hh, 1.5));
    ctx.fill();
    ctx.restore();
  }
}

function strokeVariableWidth(
  ctx: CanvasRenderingContext2D,
  sampled: Point[],
  getW: (i: number) => number
) {
  const n = sampled.length;
  if (n < 2) return;
  if (n === 2) {
    ctx.lineWidth = Math.max(0.5, (getW(0) + getW(1)) * 0.5);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    ctx.lineTo(sampled[1].x, sampled[1].y);
    ctx.stroke();
    return;
  }

  // Smooth unit normals across neighbors so sharp corners never pinch or staircase
  const nxArr = new Float64Array(n);
  const nyArr = new Float64Array(n);
  const rArr = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const pPrev = sampled[Math.max(0, i - 1)];
    const pNext = sampled[Math.min(n - 1, i + 1)];
    let dx = pNext.x - pPrev.x;
    let dy = pNext.y - pPrev.y;
    let len = Math.hypot(dx, dy);
    if (len < 1e-4) {
      const altA = sampled[Math.max(0, i - 2)];
      const altB = sampled[Math.min(n - 1, i + 2)];
      dx = altB.x - altA.x;
      dy = altB.y - altA.y;
      len = Math.hypot(dx, dy) || 1;
    }
    nxArr[i] = -dy / len;
    nyArr[i] = dx / len;
    rArr[i] = Math.max(0.24, getW(i) * 0.5);
  }

  // Lightly smooth normals & radii for organic calligraphic ribbon flow
  const sNx = new Float64Array(n);
  const sNy = new Float64Array(n);
  const sR = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(n - 1, i + 1);
    const rx = nxArr[i0] + nxArr[i] * 2 + nxArr[i1];
    const ry = nyArr[i0] + nyArr[i] * 2 + nyArr[i1];
    const rLen = Math.hypot(rx, ry) || 1;
    sNx[i] = rx / rLen;
    sNy[i] = ry / rLen;
    sR[i] = (rArr[i0] + rArr[i] * 2 + rArr[i1]) * 0.25;
  }

  const leftX = new Float64Array(n);
  const leftY = new Float64Array(n);
  const rightX = new Float64Array(n);
  const rightY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    leftX[i] = sampled[i].x + sNx[i] * sR[i];
    leftY[i] = sampled[i].y + sNy[i] * sR[i];
    rightX[i] = sampled[i].x - sNx[i] * sR[i];
    rightY[i] = sampled[i].y - sNy[i] * sR[i];
  }

  ctx.beginPath();
  ctx.moveTo(leftX[0], leftY[0]);
  for (let i = 1; i < n - 1; i++) {
    const mx = (leftX[i] + leftX[i + 1]) * 0.5;
    const my = (leftY[i] + leftY[i + 1]) * 0.5;
    ctx.quadraticCurveTo(leftX[i], leftY[i], mx, my);
  }
  ctx.lineTo(leftX[n - 1], leftY[n - 1]);

  // Smooth rounded end cap (or clean razor point when heavily tapered)
  const endR = sR[n - 1];
  const endAng = Math.atan2(sNy[n - 1], sNx[n - 1]);
  if (endR > 0.65) {
    ctx.arc(sampled[n - 1].x, sampled[n - 1].y, endR, endAng, endAng - Math.PI, true);
  } else {
    ctx.lineTo(rightX[n - 1], rightY[n - 1]);
  }

  for (let i = n - 2; i > 0; i--) {
    const mx = (rightX[i] + rightX[i - 1]) * 0.5;
    const my = (rightY[i] + rightY[i - 1]) * 0.5;
    ctx.quadraticCurveTo(rightX[i], rightY[i], mx, my);
  }
  ctx.lineTo(rightX[0], rightY[0]);

  const startR = sR[0];
  const startAng = Math.atan2(-sNy[0], -sNx[0]);
  if (startR > 0.65) {
    ctx.arc(sampled[0].x, sampled[0].y, startR, startAng, startAng - Math.PI, true);
  } else {
    ctx.lineTo(leftX[0], leftY[0]);
  }
  ctx.closePath();

  const prevFill = ctx.fillStyle;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
  ctx.fillStyle = prevFill;
}

export function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  strokeColor: string,
  strokeWidth: number,
  opacity: number,
  brushStyle: BrushStyle = 'gpen',
  isEraser = false,
  taperStart = 1,
  taperEnd = 1,
  pointWidths?: number[],
  secondaryColor?: string,
  preserveComposite = false
) {
  if (points.length === 0) return;

  ctx.save();
  if (isEraser) {
    if (!preserveComposite) {
      ctx.globalCompositeOperation = 'destination-out';
    }
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.globalAlpha = 1;
  } else {
    if (!preserveComposite) {
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.globalAlpha = opacity;
  }

  const renderSingleTapPoint = (tapPt: Point) => {
    if (
      !isEraser &&
      (brushStyle.startsWith('custom-') || customBrushCache.has(brushStyle))
    ) {
      const customCanvas = customBrushCache.get(brushStyle) || getCachedBitmap(brushStyle);
      if (customCanvas) {
        stampCustomBrush(ctx, customCanvas, tapPt.x, tapPt.y, strokeWidth, strokeColor);
        return;
      }
    }
    const r = computeSingleTapStrokeRadius(strokeWidth, taperStart, isEraser);
    if (!isEraser) {
      let stampKind: TexturedStampKind | null = null;
      if (brushStyle === 'watercolor' || brushStyle === 'wet-wash' || brushStyle === 'wc-cold-press-wash' || brushStyle === 'wc-soft-glaze' || brushStyle === 'wc-bleed-feather' || brushStyle === 'wc-ink-wash-sumi') {
        stampKind = 'watercolor-wash';
      } else if (brushStyle === 'wc-pigment-bloom' || brushStyle === 'wc-wet-edge-pool') {
        stampKind = 'wc-bloom-puddle';
      } else if (brushStyle === 'wc-salt-crystal') {
        stampKind = 'wc-salt-rosette';
      } else if (brushStyle === 'wc-granulation-mineral' || brushStyle === 'wc-dry-paper-drag' || brushStyle === 'wc-rough-cotton') {
        stampKind = 'wc-mineral-fleck';
      } else if (brushStyle === 'oil-impasto') stampKind = 'oil-bristle';
      else if (brushStyle === 'gouache' || brushStyle === 'tempera' || brushStyle === 'acrylic-flat')
        stampKind = 'gouache-dab';
      else if (brushStyle === 'pastel-chalk' || brushStyle === 'conte-crayon') stampKind = 'chalk-crumb';
      else if (brushStyle === 'charcoal') stampKind = 'charcoal-smudge';
      else if (brushStyle === 'smoke-wisp') stampKind = 'smoke-cloud';
      else if (brushStyle === 'splatter') stampKind = 'ink-splat';

      if (stampKind) {
        const sr = Math.max(4, r * 1.35);
        if (isWatercolorTextureBrush(brushStyle)) {
          ctx.globalAlpha = opacity * 0.78;
        }
        const stamp = getTexturedBrushStamp(stampKind, strokeColor, sr);
        ctx.drawImage(stamp, tapPt.x - sr, tapPt.y - sr, sr * 2, sr * 2);
        return;
      }

      if (brushStyle === 'sakura-petals') {
        const px = tapPt.x;
        const py = tapPt.y;
        const ps = Math.max(5, strokeWidth * 0.72);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.4);
        ctx.beginPath();
        ctx.moveTo(0, ps * 0.65);
        ctx.bezierCurveTo(-ps * 0.8, ps * 0.1, -ps * 0.7, -ps * 0.75, -ps * 0.16, -ps * 0.78);
        ctx.lineTo(0, -ps * 0.5);
        ctx.lineTo(ps * 0.16, -ps * 0.78);
        ctx.bezierCurveTo(ps * 0.7, -ps * 0.75, ps * 0.8, ps * 0.1, 0, ps * 0.65);
        ctx.closePath();
        ctx.fillStyle = strokeColor;
        ctx.globalAlpha = opacity * 0.92;
        ctx.fill();
        ctx.restore();
        return;
      }

      if (brushStyle === 'glitter-shimmer') {
        const px = tapPt.x;
        const py = tapPt.y;
        const arm = Math.max(5, strokeWidth * 0.85);
        const thin = Math.max(1, arm * 0.18);
        const orb = getSoftBrushStamp(strokeColor, arm * 1.2, 0.9);
        ctx.globalAlpha = opacity * 0.55;
        ctx.drawImage(orb, px - arm * 1.2, py - arm * 1.2, arm * 2.4, arm * 2.4);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = opacity * 0.95;
        ctx.beginPath();
        ctx.moveTo(px, py - arm);
        ctx.quadraticCurveTo(px + thin, py - thin, px + arm, py);
        ctx.quadraticCurveTo(px + thin, py + thin, px, py + arm);
        ctx.quadraticCurveTo(px - thin, py + thin, px - arm, py);
        ctx.quadraticCurveTo(px - thin, py - thin, px, py - arm);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (brushStyle === 'neon-laser-double') {
        const orb = getSoftBrushStamp(strokeColor, r * 2.1, 0.92);
        ctx.globalAlpha = opacity * 0.65;
        ctx.drawImage(orb, tapPt.x - r * 2.1, tapPt.y - r * 2.1, r * 4.2, r * 4.2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(tapPt.x, tapPt.y, Math.max(1.2, r * 0.52), 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (brushStyle === 'filled-outline-tube') {
        const innerCol =
          secondaryColor && secondaryColor !== 'transparent'
            ? secondaryColor
            : '#f8fafc';
        ctx.fillStyle = strokeColor;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(tapPt.x, tapPt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.arc(tapPt.x, tapPt.y, Math.max(1, r * 0.62), 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (brushStyle === 'chrome-highlight') {
        const orb = getSoftBrushStamp(strokeColor, r * 1.9, 0.9);
        ctx.globalAlpha = opacity * 0.65;
        ctx.drawImage(orb, tapPt.x - r * 1.9, tapPt.y - r * 1.9, r * 3.8, r * 3.8);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = opacity * 0.96;
        ctx.beginPath();
        ctx.arc(tapPt.x, tapPt.y, Math.max(1.2, r * 0.5), 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (brushStyle.startsWith('airbrush-')) {
        const outerR = Math.max(4, r * 1.75);
        const orb = getSoftBrushStamp(strokeColor, outerR, brushStyle === 'airbrush-hard-edge' ? 0.55 : 0.92);
        ctx.globalAlpha = opacity * 0.72;
        ctx.drawImage(orb, tapPt.x - outerR, tapPt.y - outerR, outerR * 2, outerR * 2);
        if (brushStyle === 'airbrush-neon-bloom') {
          const core = getSoftBrushStamp('#ffffff', Math.max(2.5, r * 0.8), 0.7);
          ctx.globalAlpha = opacity * 0.92;
          ctx.drawImage(core, tapPt.x - r * 0.8, tapPt.y - r * 0.8, r * 1.6, r * 1.6);
        } else if (brushStyle === 'airbrush-dual-gradient') {
          const sec = secondaryColor && secondaryColor !== 'transparent' ? secondaryColor : '#38bdf8';
          const core = getSoftBrushStamp(sec, Math.max(3, r * 1.05), 0.85);
          ctx.globalAlpha = opacity * 0.75;
          ctx.drawImage(core, tapPt.x - r * 1.05, tapPt.y - r * 1.05, r * 2.1, r * 2.1);
        }
        return;
      }
    }
    ctx.beginPath();
    ctx.arc(tapPt.x, tapPt.y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  if (points.length === 1) {
    renderSingleTapPoint(points[0]);
    ctx.restore();
    return;
  }

  const baseStep = Math.max(1.4, Math.min(3.5, strokeWidth * 0.14));
  const resampled = smoothAndResamplePath(
    points,
    baseStep,
    !isEraser ? pointWidths : undefined
  );
  const sampled = resampled.points;
  const sampledWidths = resampled.widths;
  const cumDist = resampled.cumDist;
  const totalLen = resampled.totalLen;

  const hasCustomWidths = !isEraser && Boolean(sampledWidths && sampledWidths.length === sampled.length);

  const getWidthAt = (idx: number): number => {
    const baseW =
      hasCustomWidths && sampledWidths ? sampledWidths[idx] ?? strokeWidth : strokeWidth;
    return computeLocalStrokeWidth({
      baseWidth: baseW,
      strokeWidth,
      s: cumDist[idx] ?? 0,
      totalLen,
      taperStart,
      taperEnd,
    });
  };

  // Eraser or uniform crisp path
  if (isEraser) {
    if (totalLen < 0.5 || isZeroLengthPathStroke(points, 0.5)) {
      const r = computeSingleTapStrokeRadius(strokeWidth, taperStart, true);
      ctx.beginPath();
      ctx.arc(sampled[0].x, sampled[0].y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (totalLen < 0.5 || sampled.length <= 1) {
    renderSingleTapPoint(sampled[0] || points[0]);
    ctx.restore();
    return;
  }

  if (brushStyle.startsWith('custom-') || customBrushCache.has(brushStyle)) {
    const customCanvas = customBrushCache.get(brushStyle) || getCachedBitmap(brushStyle);
    if (customCanvas) {
      const stampSpacing = Math.max(1.2, strokeWidth * 0.12);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, stampSpacing, true);
      ctx.globalAlpha = opacity;
      for (const st of stamps) {
        stampCustomBrush(ctx, customCanvas, st.x, st.y, st.width, strokeColor);
      }
      ctx.restore();
      return;
    }
  }

  const getNormalAt = (idx: number): { nx: number; ny: number; ang: number } => {
    const p0 = sampled[Math.max(0, idx - 1)];
    const p1 = sampled[Math.min(sampled.length - 1, idx + 1)];
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return { nx: -dy / len, ny: dx / len, ang: Math.atan2(dy, dx) };
  };

  // --- MARCADORES Y CALIGRAFÍA ---
  if (brushStyle === 'marker' || brushStyle === 'highlighter' || brushStyle === 'brush-marker') {
    const isHl = brushStyle === 'highlighter';
    const isBm = brushStyle === 'brush-marker';
    const mult = isHl ? 1.45 : isBm ? 1.15 : 1;
    ctx.lineCap = isBm ? 'round' : 'square';
    ctx.lineJoin = isBm ? 'round' : 'miter';

    // Subtle alcohol-ink paper bleed border
    if (!isHl) {
      ctx.globalAlpha = opacity * (isBm ? 0.24 : 0.2);
      ctx.strokeStyle = strokeColor;
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * mult + 1.8);
    }

    // Core felt-tip texture biting into paper fiber
    ctx.globalAlpha = opacity * (isHl ? 0.36 : isBm ? 0.88 : 0.68);
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'felt-grain', isHl ? 210 : 165, 0.9);
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * mult);
    ctx.restore();
    return;
  }

  if (brushStyle === 'neon-marker') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Fast layered glow (zero shadowBlur inside loop)
    ctx.globalAlpha = opacity * 0.22;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 2.15);
    ctx.globalAlpha = opacity * 0.45;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.4);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.92;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * 0.46));
    ctx.restore();
    return;
  }

  if (
    brushStyle === 'calligraphy' ||
    brushStyle === 'chisel-marker' ||
    brushStyle === 'gothic-nib' ||
    brushStyle === 'italic-pen' ||
    brushStyle === 'copperplate'
  ) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (brushStyle === 'chisel-marker' || brushStyle === 'gothic-nib') {
      const nibAngle = brushStyle === 'gothic-nib' ? (35 * Math.PI) / 180 : (-30 * Math.PI) / 180;
      ctx.globalAlpha = opacity * (brushStyle === 'chisel-marker' ? 0.8 : 0.95);
      if (brushStyle === 'chisel-marker') {
        ctx.fillStyle = getGrainPattern(ctx, strokeColor, 'felt-grain', 170, 0.95);
      }
      strokeChiselRibbon(ctx, sampled, cumDist, getWidthAt, nibAngle, strokeWidth);
      ctx.restore();
      return;
    }

    const targetAngle = Math.PI / 4;
    strokeVariableWidth(ctx, sampled, (i) => {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(sampled.length - 1, i + 1);
      const dx = sampled[i1].x - sampled[i0].x;
      const dy = sampled[i1].y - sampled[i0].y;
      const angle = Math.atan2(dy, dx);
      let nibFactor = 0.35 + 0.85 * Math.abs(Math.sin(angle - targetAngle));
      if (brushStyle === 'copperplate') {
        nibFactor = dy >= 0 ? 0.45 + 0.85 * Math.min(1, Math.abs(dy) / (Math.hypot(dx, dy) || 1)) : 0.24;
      } else if (brushStyle === 'italic-pen') {
        nibFactor = 0.28 + 0.92 * Math.abs(Math.sin(angle - Math.PI / 3));
      }
      return Math.max(1, getWidthAt(i) * nibFactor);
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'flat-ribbon') {
    ctx.globalAlpha = opacity * 0.9;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * 1.1));
    ctx.restore();
    return;
  }

  // --- TEXTURAS Y EFECTOS (Optimized soft radial + misted overspray) ---
  if (brushStyle === 'airbrush' || brushStyle === 'blend-smear') {
    const isBlend = brushStyle === 'blend-smear';
    const spacing = Math.max(2.2, strokeWidth * 0.24);
    const radMult = isBlend ? 1.55 : 1.18;
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    ctx.globalAlpha = opacity * (isBlend ? 0.14 : 0.22);
    for (const st of stamps) {
      const r = Math.max(4, st.width * radMult);
      const stamp = getSoftBrushStamp(strokeColor, r, isBlend ? 0.94 : 0.88);
      ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
    }
    if (!isBlend) {
      const mistStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3, strokeWidth * 0.28), true);
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.28;
      ctx.beginPath();
      for (const st of mistStamps) {
        const w = st.width;
        for (let m = 0; m < 3; m++) {
          const ang = deterministicRand(st.stampIndex * 31 + m * 17) * Math.PI * 2;
          const dist = (0.35 + deterministicRand(st.stampIndex * 47 + m * 23) * 0.88) * w;
          const mx = st.x + Math.cos(ang) * dist;
          const my = st.y + Math.sin(ang) * dist;
          const mr = Math.max(0.45, Math.min(1.2, w * 0.07));
          ctx.moveTo(mx + mr, my);
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // --- AERÓGRAFOS PRO (11 distinct procedural airbrushes) ---
  if (brushStyle.startsWith('airbrush-')) {
    if (brushStyle === 'airbrush-soft-pro' || brushStyle === 'airbrush-velvet-shader') {
      const isVelvet = brushStyle === 'airbrush-velvet-shader';
      const spacing = Math.max(2, strokeWidth * (isVelvet ? 0.22 : 0.2));
      const radMult = isVelvet ? 1.85 : 1.45;
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * (isVelvet ? 0.11 : 0.16);
      for (const st of stamps) {
        const r = Math.max(5, st.width * radMult);
        const stamp = getSoftBrushStamp(strokeColor, r, isVelvet ? 0.96 : 0.93);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-hard-edge' || brushStyle === 'airbrush-stencil-crisp') {
      const isStencil = brushStyle === 'airbrush-stencil-crisp';
      const spacing = Math.max(2, strokeWidth * 0.22);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * (isStencil ? 0.24 : 0.28);
      for (const st of stamps) {
        const r = Math.max(3.5, st.width * (isStencil ? 1.1 : 1.0));
        const stamp = getSoftBrushStamp(strokeColor, r, isStencil ? 0.35 : 0.52);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      if (isStencil) {
        ctx.strokeStyle = strokeColor;
        ctx.globalAlpha = opacity * 0.42;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        strokeVariableWidth(ctx, sampled, (i) => Math.max(1.2, getWidthAt(i) * 0.58));
      }
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-stipple-noise' || brushStyle === 'airbrush-spatter-mist') {
      const isSpatter = brushStyle === 'airbrush-spatter-mist';
      const spacing = Math.max(2.5, strokeWidth * 0.26);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * (isSpatter ? 0.14 : 0.18);
      for (const st of stamps) {
        const r = Math.max(4, st.width * 1.25);
        const stamp = getSoftBrushStamp(strokeColor, r, 0.9);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = opacity * (isSpatter ? 0.46 : 0.36);
      ctx.beginPath();
      const countPerPt = isSpatter ? 6 : 4;
      for (const st of stamps) {
        const w = st.width;
        for (let m = 0; m < countPerPt; m++) {
          const ang = deterministicRand(st.stampIndex * 41 + m * 19) * Math.PI * 2;
          const dist = Math.pow(deterministicRand(st.stampIndex * 53 + m * 29), 0.72) * w * (isSpatter ? 1.55 : 1.15);
          const mx = st.x + Math.cos(ang) * dist;
          const my = st.y + Math.sin(ang) * dist;
          const mr = isSpatter
            ? Math.max(0.55, Math.min(2.2, w * (0.04 + deterministicRand(st.stampIndex * 11 + m) * 0.1)))
            : Math.max(0.45, Math.min(1.15, w * 0.065));
          ctx.moveTo(mx + mr, my);
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-neon-bloom') {
      const spacing = Math.max(2.5, strokeWidth * 0.24);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * 0.24;
      for (const st of stamps) {
        const r = Math.max(6, st.width * 1.95);
        const stamp = getSoftBrushStamp(strokeColor, r, 0.94);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.65;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      strokeVariableWidth(ctx, sampled, (i) => Math.max(2, getWidthAt(i) * 0.62));
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = opacity * 0.92;
      strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i) * 0.24));
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-dual-gradient') {
      const innerColor =
        secondaryColor && secondaryColor !== 'transparent' ? secondaryColor : '#38bdf8';
      const spacing = Math.max(2.4, strokeWidth * 0.24);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * 0.2;
      for (const st of stamps) {
        const rOut = Math.max(5, st.width * 1.55);
        const stampOut = getSoftBrushStamp(strokeColor, rOut, 0.92);
        ctx.drawImage(stampOut, st.x - rOut, st.y - rOut, rOut * 2, rOut * 2);
      }
      ctx.globalAlpha = opacity * 0.22;
      for (const st of stamps) {
        const rIn = Math.max(3, st.width * 0.85);
        const stampIn = getSoftBrushStamp(innerColor, rIn, 0.84);
        ctx.drawImage(stampIn, st.x - rIn, st.y - rIn, rIn * 2, rIn * 2);
      }
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-starlight-dust') {
      const spacing = Math.max(2.8, strokeWidth * 0.26);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * 0.16;
      for (const st of stamps) {
        const r = Math.max(5, st.width * 1.6);
        const stamp = getSoftBrushStamp(strokeColor, r, 0.94);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      const starStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(10, strokeWidth * 0.95), true);
      for (const st of starStamps) {
        const w = Math.max(4, st.width);
        for (let k = 0; k < 2; k++) {
          const h = st.stampIndex * 67 + k * 41;
          const sx = st.x + (deterministicRand(h) - 0.5) * w * 2.5;
          const sy = st.y + (deterministicRand(h + 3) - 0.5) * w * 2.5;
          const sz = Math.max(1, w * (0.08 + deterministicRand(h + 9) * 0.16));
          ctx.fillStyle = k === 0 ? '#ffffff' : strokeColor;
          ctx.globalAlpha = opacity * 0.88;
          ctx.beginPath();
          ctx.arc(sx, sy, sz, 0, Math.PI * 2);
          ctx.fill();
          if (k === 0 && sz > 1.3) {
            ctx.beginPath();
            ctx.moveTo(sx - sz * 2.4, sy);
            ctx.lineTo(sx + sz * 2.4, sy);
            ctx.moveTo(sx, sy - sz * 2.4);
            ctx.lineTo(sx, sy + sz * 2.4);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(0.6, sz * 0.45);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-graffiti-cap') {
      const spacing = Math.max(2.2, strokeWidth * 0.22);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * 0.26;
      for (const st of stamps) {
        const r = Math.max(4.5, st.width * 1.25);
        const stamp = getSoftBrushStamp(strokeColor, r, 0.75);
        ctx.drawImage(stamp, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.5;
      ctx.beginPath();
      for (const st of stamps) {
        const w = st.width;
        for (let m = 0; m < 4; m++) {
          const ang = deterministicRand(st.stampIndex * 37 + m * 13) * Math.PI * 2;
          const dist = (0.45 + deterministicRand(st.stampIndex * 61 + m * 23) * 1.15) * w;
          const mx = st.x + Math.cos(ang) * dist;
          const my = st.y + Math.sin(ang) * dist;
          const mr = Math.max(0.6, Math.min(1.8, w * 0.08));
          ctx.moveTo(mx + mr, my);
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
        }
        if (st.stampIndex % 11 === 4 && w >= 6) {
          const dripLen = w * (1.1 + deterministicRand(st.stampIndex * 17) * 1.8);
          const dx = st.x + (deterministicRand(st.stampIndex * 23) - 0.5) * w * 0.5;
          const dy = st.y + w * 0.4;
          const dr = Math.max(0.8, w * 0.09);
          ctx.moveTo(dx + dr, dy);
          ctx.ellipse(dx, dy + dripLen * 0.5, dr, dripLen * 0.5, 0, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      ctx.restore();
      return;
    }

    if (brushStyle === 'airbrush-directional-fan') {
      const spacing = Math.max(2.4, strokeWidth * 0.24);
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
      ctx.globalAlpha = opacity * 0.2;
      for (const st of stamps) {
        const r = Math.max(5, st.width * 1.35);
        const stamp = getSoftBrushStamp(strokeColor, r, 0.85);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.ang);
        ctx.scale(0.45, 1.45);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
  }

  if (brushStyle === 'watercolor' || brushStyle === 'wet-wash') {
    const isWet = brushStyle === 'wet-wash';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Continuous watercolor-tooth wash ribbon so stroke always follows the finger smoothly
    ctx.globalAlpha = opacity * (isWet ? 0.34 : 0.48);
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 26, 1.35);
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * (isWet ? 1.22 : 0.98));

    // Overlapping organic multi-variant watercolor-wash puddles along exact arc-length intervals
    const spacing = Math.max(2.6, strokeWidth * (isWet ? 0.3 : 0.34));
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    for (const st of stamps) {
      const rScale = 0.86 + deterministicRand(st.stampIndex * 31) * 0.28;
      const r = Math.max(5, st.width * (isWet ? 1.08 : 0.92) * rScale);
      const lat = (deterministicRand(st.stampIndex * 23) - 0.5) * st.width * 0.22;
      const twist = st.stampIndex * 2.39996 + (deterministicRand(st.stampIndex * 19) - 0.5) * 0.8;
      const stamp = getTexturedBrushStamp('watercolor-wash', strokeColor, r, st.stampIndex % 4);
      ctx.globalAlpha = opacity * (isWet ? 0.16 : 0.2) * (0.75 + deterministicRand(st.stampIndex * 41) * 0.5);
      ctx.save();
      ctx.translate(st.x + st.nx * lat, st.y + st.ny * lat);
      ctx.rotate(twist);
      ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
      ctx.restore();
    }

    // Organic capillary backrun rim on wet-wash
    if (isWet) {
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.26;
      ctx.lineWidth = Math.max(0.9, strokeWidth * 0.11);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i < sampled.length; i++) {
          const { nx, ny } = getNormalAt(i);
          const wob = 0.78 + 0.14 * Math.sin(cumDist[i] * 0.09 + (side > 0 ? 1.1 : 3.7));
          const r = getWidthAt(i) * wob;
          const px = sampled[i].x + nx * r * side;
          const py = sampled[i].y + ny * r * side;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // --- 10 PINCELES DE TEXTURA DE ACUARELA (Continuos y sin estiramiento) ---
  if (isWatercolorTextureBrush(brushStyle)) {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const darkPigment = `rgb(${Math.max(0, Math.round(cr * 0.66))},${Math.max(
      0,
      Math.round(cg * 0.66)
    )},${Math.max(0, Math.round(cb * 0.66))})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawCapillaryRims = (alphaMul: number, scaleBase: number, wobbleAmp: number, lineMul: number) => {
      ctx.strokeStyle = darkPigment;
      ctx.globalAlpha = opacity * alphaMul;
      ctx.lineWidth = Math.max(0.75, strokeWidth * lineMul);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i < sampled.length; i++) {
          const { nx, ny } = getNormalAt(i);
          const wob =
            scaleBase +
            wobbleAmp * Math.sin(cumDist[i] * 0.085 + (side > 0 ? 0.6 : 2.9)) +
            wobbleAmp * 0.45 * Math.cos(cumDist[i] * 0.19 + side);
          const r = getWidthAt(i) * 0.5 * wob;
          const px = sampled[i].x + nx * r * side;
          const py = sampled[i].y + ny * r * side;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    };

    if (brushStyle === 'wc-cold-press-wash') {
      ctx.globalAlpha = opacity * 0.52;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 36, 1.38);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.06);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.8, strokeWidth * 0.32), true);
      ctx.globalAlpha = opacity * 0.22;
      for (const st of stamps) {
        const r = Math.max(4.5, st.width * (0.8 + deterministicRand(st.stampIndex * 31) * 0.24));
        const stamp = getTexturedBrushStamp('watercolor-wash', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.stampIndex * 2.39996 + (deterministicRand(st.stampIndex * 13) - 0.5) * 0.7);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      drawCapillaryRims(0.2, 1.01, 0.1, 0.075);
    } else if (brushStyle === 'wc-pigment-bloom') {
      ctx.globalAlpha = opacity * 0.34;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 22, 1.32);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.12);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3.2, strokeWidth * 0.36), true);
      ctx.globalAlpha = opacity * 0.32;
      for (const st of stamps) {
        const r = Math.max(5, st.width * (0.88 + deterministicRand(st.stampIndex * 17) * 0.28));
        const lat = (deterministicRand(st.stampIndex * 43) - 0.5) * st.width * 0.18;
        const stamp = getTexturedBrushStamp('wc-bloom-puddle', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x + st.nx * lat, st.y + st.ny * lat);
        ctx.rotate(st.stampIndex * 2.39996 + deterministicRand(st.stampIndex * 29) * Math.PI);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      drawCapillaryRims(0.24, 1.05, 0.16, 0.08);
    } else if (brushStyle === 'wc-granulation-mineral') {
      ctx.globalAlpha = opacity * 0.52;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'wc-granulation', 20, 1.55);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.02);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.28), true);
      ctx.globalAlpha = opacity * 0.46;
      for (const st of stamps) {
        const r = Math.max(4, st.width * (0.62 + deterministicRand(st.stampIndex * 37) * 0.22));
        const stamp = getTexturedBrushStamp('wc-mineral-fleck', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.stampIndex * 2.39996 + deterministicRand(st.stampIndex * 19) * 1.4);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
    } else if (brushStyle === 'wc-dry-paper-drag') {
      ctx.globalAlpha = opacity * 0.68;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'wc-cotton-rough', 12, 1.85);
      strokeVariableWidth(ctx, sampled, (i) =>
        Math.max(1, getWidthAt(i) * (0.88 + 0.16 * Math.sin(cumDist[i] * 0.12)))
      );

      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 8, 1.9);
      ctx.lineWidth = Math.max(0.7, strokeWidth * 0.14);
      for (const off of [-0.36, 0, 0.36]) {
        ctx.globalAlpha = opacity * 0.42;
        ctx.beginPath();
        for (let i = 0; i < sampled.length; i++) {
          const w = getWidthAt(i);
          const { nx, ny } = getNormalAt(i);
          const px = sampled[i].x + nx * w * off;
          const py = sampled[i].y + ny * w * off;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (brushStyle === 'wc-soft-glaze') {
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.2, strokeWidth * 0.22), true);
      ctx.globalAlpha = opacity * 0.15;
      for (const st of stamps) {
        const r = Math.max(4.5, st.width * 1.16);
        const soft = getSoftBrushStamp(strokeColor, r, 0.92);
        ctx.drawImage(soft, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = opacity * 0.32;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 42, 1.18);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 0.94);
    } else if (brushStyle === 'wc-wet-edge-pool') {
      ctx.globalAlpha = opacity * 0.3;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 24, 1.25);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.08);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3, strokeWidth * 0.34), true);
      ctx.globalAlpha = opacity * 0.26;
      for (const st of stamps) {
        const r = Math.max(5, st.width * (0.86 + deterministicRand(st.stampIndex * 31) * 0.22));
        const stamp = getTexturedBrushStamp('wc-bloom-puddle', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.stampIndex * 2.39996 + deterministicRand(st.stampIndex * 23));
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      drawCapillaryRims(0.44, 1.04, 0.12, 0.1);
    } else if (brushStyle === 'wc-salt-crystal') {
      ctx.globalAlpha = opacity * 0.56;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'wc-salt-bloom', 28, 1.45);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.04);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(5, strokeWidth * 0.52), true);
      ctx.globalAlpha = opacity * 0.46;
      for (const st of stamps) {
        const r = Math.max(3.5, st.width * (0.36 + deterministicRand(st.stampIndex * 31) * 0.22));
        const ox = (deterministicRand(st.stampIndex * 17) - 0.5) * st.width * 0.34;
        const stamp = getTexturedBrushStamp('wc-salt-rosette', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x + st.nx * ox, st.y + st.ny * ox);
        ctx.rotate(st.stampIndex * 2.39996 + deterministicRand(st.stampIndex * 41) * Math.PI);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      drawCapillaryRims(0.2, 1.0, 0.11, 0.07);
    } else if (brushStyle === 'wc-rough-cotton') {
      ctx.globalAlpha = opacity * 0.62;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'wc-cotton-rough', 24, 1.6);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.1);

      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3, strokeWidth * 0.34), true);
      ctx.globalAlpha = opacity * 0.38;
      for (const st of stamps) {
        const r = Math.max(4, st.width * (0.68 + deterministicRand(st.stampIndex * 13) * 0.18));
        const stamp = getTexturedBrushStamp('wc-mineral-fleck', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.stampIndex * 2.39996);
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      drawCapillaryRims(0.2, 1.02, 0.13, 0.07);
    } else if (brushStyle === 'wc-bleed-feather') {
      const bleedStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.28), true);
      ctx.globalAlpha = opacity * 0.15;
      for (const st of bleedStamps) {
        const r = Math.max(5.5, st.width * 1.48);
        const soft = getSoftBrushStamp(strokeColor, r, 0.94);
        ctx.drawImage(soft, st.x - r, st.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = opacity * 0.42;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 26, 1.32);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 0.96);

      ctx.globalAlpha = opacity * 0.26;
      for (let i = 0; i < bleedStamps.length; i += 2) {
        const st = bleedStamps[i];
        const side = i % 4 === 0 ? 1 : -1;
        const reach = st.width * (0.42 + deterministicRand(st.stampIndex * 19) * 0.46) * side;
        const r = Math.max(4, st.width * (0.58 + deterministicRand(st.stampIndex * 29) * 0.22));
        const wash = getTexturedBrushStamp('watercolor-wash', strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x + st.nx * reach, st.y + st.ny * reach);
        ctx.rotate(st.stampIndex * 2.39996);
        ctx.drawImage(wash, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
    } else if (brushStyle === 'wc-ink-wash-sumi') {
      ctx.globalAlpha = opacity * 0.24;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 22, 1.3);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.34);

      ctx.globalAlpha = opacity * 0.78;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 92, 1.15);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 0.86);

      drawCapillaryRims(0.3, 0.94, 0.09, 0.08);
    }

    ctx.restore();
    return;
  }

  // --- PINTURA Y ACUARELA (cont.) ---
  if (brushStyle === 'gouache' || brushStyle === 'tempera') {
    const isTempera = brushStyle === 'tempera';
    ctx.lineCap = isTempera ? 'round' : 'square';
    ctx.lineJoin = 'round';

    ctx.globalAlpha = opacity * (isTempera ? 0.72 : 0.9);
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', isTempera ? 140 : 185, 0.95);
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * (isTempera ? 0.96 : 1.02));

    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.26), true);
    ctx.globalAlpha = opacity * (isTempera ? 0.46 : 0.68);
    for (const st of stamps) {
      const r = Math.max(4, st.width * (0.66 + deterministicRand(st.stampIndex * 23) * 0.16));
      const stamp = getTexturedBrushStamp('gouache-dab', strokeColor, r, st.stampIndex % 4);
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.ang + (deterministicRand(st.stampIndex * 13) - 0.5) * 0.2);
      ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
      ctx.restore();
    }

    if (isTempera) {
      const fleckStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3.5, strokeWidth * 0.25), true);
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.3;
      ctx.beginPath();
      for (const st of fleckStamps) {
        const w = st.width;
        const sx = st.x + (deterministicRand(st.stampIndex * 19) - 0.5) * w * 1.15;
        const sy = st.y + (deterministicRand(st.stampIndex * 29) - 0.5) * w * 1.15;
        const gr = Math.max(0.7, w * 0.13);
        ctx.moveTo(sx + gr, sy);
        ctx.arc(sx, sy, gr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'oil-impasto') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const hiCol = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.42))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.42)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.42))})`;
    const loCol = `rgb(${Math.max(0, Math.round(cr * 0.6))},${Math.max(
      0,
      Math.round(cg * 0.6)
    )},${Math.max(0, Math.round(cb * 0.6))})`;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.globalAlpha = opacity * 0.72;
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'canvas-weave', 140, 1.15);
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.04);

    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.4, strokeWidth * 0.24), true);
    ctx.globalAlpha = opacity * 0.78;
    for (const st of stamps) {
      const r = Math.max(4, st.width * (0.68 + deterministicRand(st.stampIndex * 17) * 0.16));
      const stamp = getTexturedBrushStamp('oil-bristle', strokeColor, r, st.stampIndex % 4);
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.ang + (deterministicRand(st.stampIndex * 29) - 0.5) * 0.12);
      ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
      ctx.restore();
    }

    // Organic undulating hog-bristle paint ridges (top impasto catchlight + subtle shadow valleys)
    const bristleTracks = [
      { off: -0.34, col: hiCol, alpha: 0.34, lw: 0.1, freq: 0.08, amp: 0.05 },
      { off: -0.15, col: strokeColor, alpha: 0.42, lw: 0.14, freq: 0.11, amp: 0.04 },
      { off: 0.04, col: hiCol, alpha: 0.22, lw: 0.08, freq: 0.09, amp: 0.045 },
      { off: 0.19, col: loCol, alpha: 0.2, lw: 0.09, freq: 0.12, amp: 0.05 },
      { off: 0.35, col: loCol, alpha: 0.24, lw: 0.1, freq: 0.07, amp: 0.04 },
    ];
    for (let bIdx = 0; bIdx < bristleTracks.length; bIdx++) {
      const tr = bristleTracks[bIdx];
      ctx.strokeStyle = tr.col;
      ctx.globalAlpha = opacity * tr.alpha;
      ctx.lineWidth = Math.max(0.65, strokeWidth * tr.lw);
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const n = getNormalAt(i);
        const w = getWidthAt(i);
        const drift = Math.sin(cumDist[i] * tr.freq + bIdx * 1.7) * tr.amp;
        const px = sampled[i].x + n.nx * w * (tr.off + drift);
        const py = sampled[i].y + n.ny * w * (tr.off + drift);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'acrylic-flat' || brushStyle === 'palette-knife') {
    const isKnife = brushStyle === 'palette-knife';
    ctx.lineCap = isKnife ? 'butt' : 'square';
    ctx.lineJoin = 'round';

    // Continuous textured ribbon so strokes never separate into disconnected blocks
    ctx.globalAlpha = opacity * (isKnife ? 0.88 : 0.86);
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'canvas-weave', isKnife ? 135 : 155, 1.15);
    strokeVariableWidth(ctx, sampled, (i) =>
      Math.max(1.5, getWidthAt(i) * (isKnife ? 1.18 : 1.06))
    );

    // Continuous bristle / knife edge highlights along the curve
    const ridgeOffsets = isKnife ? [-0.42, 0.42] : [-0.32, 0, 0.32];
    ctx.strokeStyle = isKnife ? '#ffffff' : strokeColor;
    ctx.globalAlpha = opacity * (isKnife ? 0.32 : 0.35);
    ctx.lineWidth = Math.max(0.8, strokeWidth * (isKnife ? 0.11 : 0.1));
    for (const off of ridgeOffsets) {
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const n = getNormalAt(i);
        const w = getWidthAt(i);
        const px = sampled[i].x + n.nx * w * off;
        const py = sampled[i].y + n.ny * w * off;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dry-brush' || brushStyle === 'fan-brush') {
    const isFan = brushStyle === 'fan-brush';
    const strands = isFan ? 11 : 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', isFan ? 38 : 22, 1.55);
    ctx.lineWidth = Math.max(0.75, strokeWidth * (isFan ? 0.13 : 0.18));

    for (let s = 0; s < strands; s++) {
      const normOff = (s / (strands - 1) - 0.5) * (isFan ? 1.9 : 1.18);
      ctx.globalAlpha = opacity * (isFan ? 0.55 + (s % 3) * 0.12 : 0.52 + (s % 2) * 0.25);
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const n = getNormalAt(i);
        const w = getWidthAt(i);
        const jitter = Math.sin(cumDist[i] * 0.14 + s * 2.1) * 0.08;
        const px = sampled[i].x + n.nx * w * (normOff + jitter);
        const py = sampled[i].y + n.ny * w * (normOff + jitter);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- LÁPICES Y CARBONCILLO (Paper-tooth Grain Pattern + Organic Crumb Stamps) ---
  if (
    brushStyle === 'pencil' ||
    brushStyle === 'charcoal' ||
    brushStyle === 'pencil-2b' ||
    brushStyle === 'pencil-6b' ||
    brushStyle === 'pencil-h' ||
    brushStyle === 'colored-pencil' ||
    brushStyle === 'pastel-chalk' ||
    brushStyle === 'conte-crayon'
  ) {
    const isCharcoal = brushStyle === 'charcoal';
    const is2B = brushStyle === 'pencil-2b';
    const is6B = brushStyle === 'pencil-6b';
    const isH = brushStyle === 'pencil-h';
    const isColored = brushStyle === 'colored-pencil';
    const isPastel = brushStyle === 'pastel-chalk';
    const isConte = brushStyle === 'conte-crayon';

    ctx.lineCap = isConte ? 'square' : 'round';
    ctx.lineJoin = 'round';

    const widthMult = isH
      ? 0.54
      : is2B
      ? 0.86
      : is6B
      ? 1.15
      : isPastel
      ? 1.25
      : isConte
      ? 1.08
      : isCharcoal
      ? 0.94
      : isColored
      ? 0.9
      : 0.78;

    if (isPastel || isConte || isCharcoal) {
      ctx.globalAlpha = opacity * (isCharcoal ? 0.34 : 0.38);
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'charcoal-tooth', 12, 1.55);
      strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * widthMult * 1.1));

      const stampKind: TexturedStampKind = isCharcoal ? 'charcoal-smudge' : 'chalk-crumb';
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.2, strokeWidth * 0.22), true);
      ctx.globalAlpha = opacity * (isConte ? 0.86 : isCharcoal ? 0.76 : 0.72);
      for (const st of stamps) {
        const w = st.width * widthMult;
        const r = Math.max(3.5, w * (0.58 + deterministicRand(st.stampIndex * 31) * 0.18));
        const stamp = getTexturedBrushStamp(stampKind, strokeColor, r, st.stampIndex % 4);
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(
          isConte
            ? st.ang + (deterministicRand(st.stampIndex * 11) - 0.5) * 0.18
            : st.stampIndex * 2.39996 + (deterministicRand(st.stampIndex * 17) - 0.5) * 0.9
        );
        ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (is6B) {
      ctx.globalAlpha = opacity * 0.24;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'charcoal-tooth', 18, 1.35);
      strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * widthMult * 1.28));
    }

    const grainFloor = isH ? 18 : isColored ? 48 : is2B ? 72 : is6B ? 115 : 46;
    const grainContrast = isH ? 1.65 : isColored ? 1.3 : is2B ? 1.12 : is6B ? 0.85 : 1.28;
    const coreAlpha = isH ? 0.72 : isColored ? 0.88 : is2B ? 0.9 : is6B ? 0.95 : 0.86;

    ctx.globalAlpha = opacity * coreAlpha;
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', grainFloor, grainContrast);
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i) * widthMult));

    ctx.globalAlpha = opacity * (isH ? 0.28 : isColored ? 0.42 : 0.36);
    ctx.fillStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 8, 1.7);
    ctx.beginPath();
    const grainStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.22), true);
    const grains = is6B || isColored ? 3 : 2;
    for (const st of grainStamps) {
      const w = st.width * widthMult;
      const gr = Math.max(0.45, w * 0.14);
      for (let g = 0; g < grains; g++) {
        const r1 = deterministicRand(st.stampIndex * 17 + g * 31) - 0.5;
        const r2 = deterministicRand(st.stampIndex * 23 + g * 47) - 0.5;
        const gx = st.x + r1 * w * 1.15;
        const gy = st.y + r2 * w * 1.15;
        ctx.moveTo(gx + gr, gy);
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'sketch-multi') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 55, 1.25);
    for (let pass = 0; pass < 4; pass++) {
      ctx.globalAlpha = opacity * (pass === 0 ? 0.65 : 0.36);
      ctx.lineWidth = Math.max(0.8, strokeWidth * (pass === 0 ? 0.64 : 0.36));
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const phase = cumDist[i] * 0.065 + pass * 1.9;
        const { nx, ny } = getNormalAt(i);
        const off = pass === 0 ? 0 : Math.sin(phase) * w * (0.24 + pass * 0.13);
        const px = sampled[i].x + nx * off;
        const py = sampled[i].y + ny * off;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // --- TEXTURAS Y EFECTOS (Organic Splatter + Stipple + Textured Spray) ---
  if (brushStyle === 'splatter') {
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(4.5, strokeWidth * 0.45), true);
    for (const st of stamps) {
      const w = st.width;
      const count = Math.max(2, Math.min(7, Math.round(w * 0.25)));
      for (let dIdx = 0; dIdx < count; dIdx++) {
        const ang = deterministicRand(st.stampIndex * 37 + dIdx * 13) * Math.PI * 2;
        const rad = deterministicRand(st.stampIndex * 53 + dIdx * 19) * w * 1.65;
        const sx = st.x + Math.cos(ang) * rad;
        const sy = st.y + Math.sin(ang) * rad;
        const sr = Math.max(3.5, deterministicRand(st.stampIndex * 11 + dIdx * 7) * Math.max(4, w * 0.62));
        const stamp = getTexturedBrushStamp('ink-splat', strokeColor, sr, (st.stampIndex + dIdx) % 4);
        ctx.globalAlpha = opacity * (0.52 + deterministicRand(st.stampIndex * 17 + dIdx * 23) * 0.45);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ang);
        ctx.drawImage(stamp, -sr, -sr, sr * 2, sr * 2);
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'spray' || brushStyle === 'stipple') {
    const isStipple = brushStyle === 'stipple';
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.2), true);
    if (!isStipple) {
      ctx.globalAlpha = opacity * 0.24;
      ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'charcoal-tooth', 10, 1.65);
      strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.35);
    }
    const buckets: [number[], number[], number[]] = [[], [], []];
    for (const st of stamps) {
      const w = st.width;
      const count = isStipple
        ? Math.max(3, Math.min(13, Math.round(w * 0.5)))
        : Math.max(4, Math.min(16, Math.round(w * 0.65)));
      for (let dIdx = 0; dIdx < count; dIdx++) {
        const ang = deterministicRand(st.stampIndex * 37 + dIdx * 13) * Math.PI * 2;
        const maxRad = isStipple ? w * 0.72 : w * 1.2;
        const rad = deterministicRand(st.stampIndex * 53 + dIdx * 19) * maxRad;
        const sx = st.x + Math.cos(ang) * rad;
        const sy = st.y + Math.sin(ang) * rad;
        const dotR = isStipple
          ? Math.max(0.55, w * 0.095)
          : Math.max(0.65, deterministicRand(st.stampIndex * 11 + dIdx * 7) * Math.max(1.5, w * 0.14));
        const bIdx = isStipple ? 2 : Math.min(2, Math.floor(deterministicRand(st.stampIndex + dIdx) * 3));
        buckets[bIdx].push(sx, sy, dotR);
      }
    }
    ctx.fillStyle = strokeColor;
    const alphas = isStipple ? [0.82, 0.82, 0.82] : [0.35, 0.6, 0.86];
    for (let b = 0; b < 3; b++) {
      const arr = buckets[b];
      if (arr.length === 0) continue;
      ctx.globalAlpha = opacity * alphas[b];
      ctx.beginPath();
      for (let k = 0; k < arr.length; k += 3) {
        const sx = arr[k];
        const sy = arr[k + 1];
        const dr = arr[k + 2];
        ctx.moveTo(sx + dr, sy);
        ctx.arc(sx, sy, dr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'halftone-dots') {
    const cell = Math.max(5, Math.round(strokeWidth * 0.55));
    const seen = new Set<number>();
    ctx.globalAlpha = opacity * 0.9;
    ctx.beginPath();
    for (let i = 0; i < sampled.length; i++) {
      const r = getWidthAt(i) * 0.85;
      const gx0 = Math.floor((sampled[i].x - r) / cell);
      const gx1 = Math.ceil((sampled[i].x + r) / cell);
      const gy0 = Math.floor((sampled[i].y - r) / cell);
      const gy1 = Math.ceil((sampled[i].y + r) / cell);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const cx = gx * cell + (gy % 2 === 0 ? 0 : cell * 0.5);
          const cy = gy * cell;
          const dist = Math.hypot(cx - sampled[i].x, cy - sampled[i].y);
          if (dist <= r) {
            const key = (gx + 32768) * 65536 + (gy + 32768);
            if (seen.has(key)) continue;
            seen.add(key);
            const falloff = 1 - (dist / Math.max(1, r)) * 0.55;
            const dr = Math.max(0.9, cell * 0.32 * falloff);
            ctx.moveTo(cx + dr, cy);
            ctx.arc(cx, cy, dr, 0, Math.PI * 2);
          }
        }
      }
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'crosshatch') {
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(4, strokeWidth * 0.45), true);
    ctx.lineCap = 'round';
    ctx.globalAlpha = opacity * 0.72;
    ctx.lineWidth = Math.max(0.9, strokeWidth * 0.14);
    ctx.beginPath();
    for (const st of stamps) {
      const r = st.width * 0.68;
      ctx.moveTo(st.x - r * 0.7, st.y - r * 0.7);
      ctx.lineTo(st.x + r * 0.7, st.y + r * 0.7);
      ctx.moveTo(st.x - r * 0.7, st.y + r * 0.7);
      ctx.lineTo(st.x + r * 0.7, st.y - r * 0.7);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'dashed-stitch') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dashLen = Math.max(6, strokeWidth * 1.45);
    const gapLen = Math.max(4, strokeWidth * 0.9);
    const cycle = dashLen + gapLen;
    ctx.lineWidth = Math.max(1, strokeWidth * 0.75);
    ctx.beginPath();
    for (let i = 1; i < sampled.length; i++) {
      const pos = cumDist[i] % cycle;
      if (pos > dashLen) continue;
      ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      ctx.lineTo(sampled[i].x, sampled[i].y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'sparkle-trail') {
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(7, strokeWidth * 0.9), true);
    for (const st of stamps) {
      const w = st.width;
      const ox = (deterministicRand(st.stampIndex * 19) - 0.5) * w * 1.3;
      const oy = (deterministicRand(st.stampIndex * 31) - 0.5) * w * 1.3;
      const sx = st.x + ox;
      const sy = st.y + oy;
      const sr = Math.max(3, w * (0.42 + deterministicRand(st.stampIndex * 43) * 0.55));
      const baseAlpha = opacity * (0.65 + deterministicRand(st.stampIndex * 11) * 0.35);

      ctx.globalAlpha = baseAlpha * 0.28;
      drawStarPath(ctx, sx, sy, 4, sr * 1.45, sr * 0.34);
      ctx.fill();

      ctx.globalAlpha = baseAlpha;
      drawStarPath(ctx, sx, sy, 4, sr, sr * 0.22);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(st.x - ox * 0.7, st.y - oy * 0.7, Math.max(1, sr * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'smoke-wisp') {
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3.5, strokeWidth * 0.38), true);
    ctx.globalAlpha = opacity * 0.24;
    for (const st of stamps) {
      const driftX = (deterministicRand(st.stampIndex * 29) - 0.5) * st.width * 0.75;
      const driftY = (deterministicRand(st.stampIndex * 37) - 0.5) * st.width * 0.75;
      const r = Math.max(5, st.width * 1.25);
      const stamp = getTexturedBrushStamp('smoke-cloud', strokeColor, r, st.stampIndex % 4);
      ctx.save();
      ctx.translate(st.x + driftX, st.y + driftY);
      ctx.rotate(st.stampIndex * 2.39996 + deterministicRand(st.stampIndex * 43) * Math.PI);
      ctx.drawImage(stamp, -r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'rainbow-prism') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let segHue = Math.round((cumDist[0] * 1.35) % 360 / 12) * 12;
    ctx.strokeStyle = `hsl(${segHue}, 88%, 54%)`;
    ctx.lineWidth = strokeWidth;
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) {
      const nextHue = Math.round(((cumDist[i] * 1.35) % 360) / 12) * 12;
      if (nextHue !== segHue) {
        ctx.stroke();
        segHue = nextHue;
        ctx.strokeStyle = `hsl(${segHue}, 88%, 54%)`;
        ctx.lineWidth = getWidthAt(i);
        ctx.beginPath();
        ctx.moveTo(sampled[i - 1].x, sampled[i - 1].y);
      }
      ctx.lineTo(sampled[i].x, sampled[i].y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // --- ANIME Y CARICATURA (16 PINCELES ESPECIALIZADOS) ---
  if (brushStyle === 'anime-lineart') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.7, getWidthAt(i) * 0.92));
    ctx.restore();
    return;
  }

  if (brushStyle === 'sakuga-genga') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.84;
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 58, 1.25);
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.8, getWidthAt(i) * 0.88));

    ctx.fillStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 18, 1.55);
    ctx.globalAlpha = opacity * 0.36;
    ctx.beginPath();
    const gengaStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.8, strokeWidth * 0.25), true);
    for (const st of gengaStamps) {
      const w = st.width;
      const gr = Math.max(0.6, w * 0.14);
      for (let g = 0; g < 2; g++) {
        const rx = (deterministicRand(st.stampIndex * 19 + g * 7) - 0.5) * w * 0.8;
        const ry = (deterministicRand(st.stampIndex * 31 + g * 11) - 0.5) * w * 0.8;
        const gx = st.x + rx;
        const gy = st.y + ry;
        ctx.moveTo(gx + gr, gy);
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'anime-hair-shine') {
    const ang = -Math.PI / 5;
    const cxA = Math.cos(ang);
    const syA = Math.sin(ang);
    ctx.globalAlpha = opacity * 0.92;
    strokeChiselRibbon(ctx, sampled, cumDist, getWidthAt, ang, strokeWidth);

    const specStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(12, strokeWidth * 1.1), false);
    if (!preserveComposite) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 0.85;
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = opacity * 0.55;
    }
    ctx.beginPath();
    for (const st of specStamps) {
      const w1 = st.width * 0.65;
      const gx = st.x + cxA * w1 * 0.35;
      const gy = st.y + syA * w1 * 0.35;
      const gr = Math.max(1.2, w1 * 0.24);
      ctx.moveTo(gx + gr, gy);
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'sakuga-smear') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const offsets = [-0.75, -0.38, 0, 0.38, 0.75];
    offsets.forEach((off, idx) => {
      const alphaMul = idx === 2 ? 0.78 : idx === 1 || idx === 3 ? 0.45 : 0.24;
      const widthMul = idx === 2 ? 0.62 : 0.22;
      ctx.globalAlpha = opacity * alphaMul;
      ctx.lineWidth = Math.max(0.8, strokeWidth * widthMul);
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const n = getNormalAt(i);
        const w = getWidthAt(i);
        const shift = w * off * 1.15;
        const px = sampled[i].x + n.nx * shift;
        const py = sampled[i].y + n.ny * shift;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'manga-screentone') {
    const cell = Math.max(4, strokeWidth * 0.42);
    const dotR = cell * 0.28;
    const seen = new Set<number>();
    ctx.globalAlpha = opacity * 0.85;
    ctx.beginPath();
    for (let i = 0; i < sampled.length; i++) {
      const r = getWidthAt(i) * 0.65;
      const minGx = Math.floor((sampled[i].x - r) / cell);
      const maxGx = Math.ceil((sampled[i].x + r) / cell);
      const minGy = Math.floor((sampled[i].y - r) / cell);
      const maxGy = Math.ceil((sampled[i].y + r) / cell);
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const px = gx * cell + (gy % 2 === 0 ? 0 : cell * 0.5);
          const py = gy * cell;
          if (Math.hypot(px - sampled[i].x, py - sampled[i].y) <= r) {
            const key = (gx + 32768) * 65536 + (gy + 32768);
            if (!seen.has(key)) {
              seen.add(key);
              ctx.moveTo(px + dotR, py);
              ctx.arc(px, py, dotR, 0, Math.PI * 2);
            }
          }
        }
      }
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-hair-spike') {
    const n = sampled.length;
    if (n >= 2 && totalLen >= 1.5) {
      const normals: { nx: number; ny: number }[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const a = getNormalAt(Math.max(0, i - 1));
        const b = getNormalAt(i);
        const c = getNormalAt(Math.min(n - 1, i + 1));
        const sx = a.nx + b.nx * 2 + c.nx;
        const sy = a.ny + b.ny * 2 + c.ny;
        const len = Math.hypot(sx, sy) || 1;
        normals[i] = { nx: sx / len, ny: sy / len };
      }

      const rootMult = 0.72 + 0.4 * Math.max(0.2, taperStart);
      const baseHalf = Math.max(2.2, strokeWidth * rootMult);
      const halfWidths: number[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const s = cumDist[i] ?? 0;
        const localW = computeLocalStrokeWidth({
          baseWidth: baseHalf,
          strokeWidth: baseHalf,
          s,
          totalLen,
          taperStart: 1,
          taperEnd: Math.min(taperEnd, 0.04),
          isHairSpike: true,
        });
        const rootZone = Math.min(totalLen * 0.25, Math.max(8, baseHalf * 1.4));
        const bulge = s < rootZone ? 1 + 0.08 * Math.sin((s / Math.max(1, rootZone)) * Math.PI) : 1;
        halfWidths[i] = localW * bulge;
      }

      const last = sampled[n - 1];
      const prevEnd = sampled[Math.max(0, n - 2)];
      const edx = last.x - prevEnd.x;
      const edy = last.y - prevEnd.y;
      const eLen = Math.hypot(edx, edy) || 1;
      const tipExt = Math.min(totalLen * 0.16, Math.max(1.8, strokeWidth * 0.24));
      const tip: Point = {
        x: last.x + (edx / eLen) * tipExt,
        y: last.y + (edy / eLen) * tipExt,
      };

      const leftPts: Point[] = new Array(n);
      const rightPts: Point[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const hw = halfWidths[i];
        leftPts[i] = {
          x: sampled[i].x + normals[i].nx * hw,
          y: sampled[i].y + normals[i].ny * hw,
        };
        rightPts[i] = {
          x: sampled[i].x - normals[i].nx * hw,
          y: sampled[i].y - normals[i].ny * hw,
        };
      }

      const p0 = sampled[0];
      const p1 = sampled[1];
      const bdx = p1.x - p0.x;
      const bdy = p1.y - p0.y;
      const bLen = Math.hypot(bdx, bdy) || 1;
      const rootBulge = Math.min(baseHalf * 0.28, bLen * 0.5);
      const rootCtrl: Point = {
        x: p0.x - (bdx / bLen) * rootBulge,
        y: p0.y - (bdy / bLen) * rootBulge,
      };

      const traceSpikeClosed = () => {
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < n - 1; i++) {
          ctx.lineTo(leftPts[i].x, leftPts[i].y);
        }
        ctx.lineTo(tip.x, tip.y);
        for (let i = n - 2; i >= 0; i--) {
          ctx.lineTo(rightPts[i].x, rightPts[i].y);
        }
        ctx.quadraticCurveTo(rootCtrl.x, rootCtrl.y, leftPts[0].x, leftPts[0].y);
        ctx.closePath();
      };

      let lum = 0.6;
      const trimmed = strokeColor.trim();
      if (trimmed.startsWith('#')) {
        const [r, g, b] = hexToRgb(trimmed);
        lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      } else {
        const m = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) {
          lum = (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
        }
      }

      traceSpikeClosed();
      ctx.fillStyle = strokeColor;
      ctx.fill();

      if (lum >= 0.16) {
        ctx.save();
        traceSpikeClosed();
        ctx.clip();

        ctx.beginPath();
        for (let i = 0; i < n - 1; i++) {
          const off = halfWidths[i] * -0.14;
          const px = sampled[i].x + normals[i].nx * off;
          const py = sampled[i].y + normals[i].ny * off;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineTo(tip.x, tip.y);
        for (let i = n - 2; i >= 0; i--) {
          ctx.lineTo(
            rightPts[i].x - normals[i].nx * 2,
            rightPts[i].y - normals[i].ny * 2
          );
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(28, 14, 4, 0.24)';
        ctx.fill();

        if (n >= 4 && baseHalf >= 4) {
          const hiStart = Math.min(totalLen * 0.12, Math.max(4, strokeWidth * 0.35));
          const hiEnd = totalLen - Math.min(totalLen * 0.2, Math.max(8, strokeWidth * 0.9));
          const hiPts: Point[] = [];
          const loPts: Point[] = [];
          for (let i = 0; i < n - 1; i++) {
            const s = cumDist[i];
            if (s < hiStart || s > hiEnd) continue;
            const hw = halfWidths[i];
            const outer = hw * 0.86;
            const inner = hw * 0.62;
            hiPts.push({ x: sampled[i].x + normals[i].nx * outer, y: sampled[i].y + normals[i].ny * outer });
            loPts.push({ x: sampled[i].x + normals[i].nx * inner, y: sampled[i].y + normals[i].ny * inner });
          }
          if (hiPts.length >= 2) {
            ctx.beginPath();
            ctx.moveTo(hiPts[0].x, hiPts[0].y);
            for (let i = 1; i < hiPts.length; i++) ctx.lineTo(hiPts[i].x, hiPts[i].y);
            for (let i = loPts.length - 1; i >= 0; i--) ctx.lineTo(loPts[i].x, loPts[i].y);
            ctx.closePath();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.fill();
          }
        }

        if (totalLen > 16 && baseHalf >= 6) {
          const drawCrease = (latRatio: number, sStart: number, sEnd: number) => {
            const cPts: Point[] = [];
            for (let i = 0; i < n - 1; i++) {
              const s = cumDist[i];
              if (s >= sStart && s <= sEnd) {
                const off = halfWidths[i] * latRatio;
                cPts.push({
                  x: sampled[i].x + normals[i].nx * off,
                  y: sampled[i].y + normals[i].ny * off,
                });
              }
            }
            if (cPts.length < 2) return;
            ctx.strokeStyle = 'rgba(24, 14, 6, 0.78)';
            ctx.lineCap = 'round';
            for (let i = 1; i < cPts.length; i++) {
              const u = i / (cPts.length - 1);
              ctx.lineWidth = Math.max(0.7, baseHalf * 0.1 * (1 - u * 0.82));
              ctx.beginPath();
              ctx.moveTo(cPts[i - 1].x, cPts[i - 1].y);
              ctx.lineTo(cPts[i].x, cPts[i].y);
              ctx.stroke();
            }
          };
          drawCrease(0.18, 4, Math.min(totalLen * 0.65, Math.max(26, baseHalf * 3.8)));
          if (baseHalf >= 12) {
            drawCrease(-0.24, 3, Math.min(totalLen * 0.48, Math.max(20, baseHalf * 2.8)));
          }
        }
        ctx.restore();

        ctx.strokeStyle = '#1c1208';
        ctx.lineWidth = Math.max(1.1, Math.min(4.2, strokeWidth * 0.11));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'miter';
        ctx.miterLimit = 6;
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < n - 1; i++) {
          ctx.lineTo(leftPts[i].x, leftPts[i].y);
        }
        ctx.lineTo(tip.x, tip.y);
        for (let i = n - 2; i >= 0; i--) {
          ctx.lineTo(rightPts[i].x, rightPts[i].y);
        }
        ctx.stroke();
      } else {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        ctx.lineJoin = 'miter';
        ctx.miterLimit = 6;
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let i = 1; i < n - 1; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
        ctx.lineTo(tip.x, tip.y);
        for (let i = n - 2; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'aura-kaioken-mist') {
    const outerHex = strokeColor;
    let innerViolet = '#8b5cf6';
    let innerMagenta = '#e879f9';
    if (strokeColor.trim().startsWith('#')) {
      const [r, g, b] = hexToRgb(strokeColor);
      if (b > r + 40 && r < 140) {
        innerViolet = '#e879f9';
        innerMagenta = '#ffffff';
      } else if (g > r + 40 && g > b + 30) {
        innerViolet = '#22d3ee';
        innerMagenta = '#a7f3d0';
      }
    }

    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.8, strokeWidth * 0.28), true);
    for (const st of stamps) {
      const w = Math.max(4, st.width);
      const outerR = Math.max(7, w * 1.95);
      const outerStamp = getSoftBrushStamp(outerHex, outerR, 0.94);
      ctx.globalAlpha = opacity * 0.42;
      ctx.drawImage(outerStamp, st.x - outerR, st.y - outerR, outerR * 2, outerR * 2);

      for (const side of [-1, 1]) {
        const jSeed = st.stampIndex * 31 + (side > 0 ? 7 : 19);
        const reach = w * (0.62 + deterministicRand(jSeed) * 0.72) * side;
        const flareR = Math.max(4, w * (0.7 + deterministicRand(jSeed + 5) * 0.55));
        const flareStamp = getSoftBrushStamp(outerHex, flareR, 0.82);
        ctx.globalAlpha = opacity * 0.34;
        ctx.drawImage(
          flareStamp,
          st.x + st.nx * reach - flareR,
          st.y + st.ny * reach - flareR,
          flareR * 2,
          flareR * 2
        );
      }
    }

    for (const st of stamps) {
      const w = Math.max(3.5, st.width);
      const vR = Math.max(5, w * 1.28);
      const vStamp = getSoftBrushStamp(innerViolet, vR, 0.9);
      ctx.globalAlpha = opacity * 0.5;
      ctx.drawImage(vStamp, st.x - vR, st.y - vR, vR * 2, vR * 2);

      const mR = Math.max(3.5, w * 0.78);
      const mStamp = getSoftBrushStamp(innerMagenta, mR, 0.86);
      ctx.globalAlpha = opacity * 0.36;
      ctx.drawImage(mStamp, st.x - mR, st.y - mR, mR * 2, mR * 2);
    }

    const dustStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(9, strokeWidth * 0.9), true);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.88;
    ctx.beginPath();
    for (const st of dustStamps) {
      const w = Math.max(4, st.width);
      for (let k = 0; k < 2; k++) {
        const h = st.stampIndex * 47 + k * 19;
        const dx = (deterministicRand(h) - 0.5) * w * 2.1;
        const dy = (deterministicRand(h + 3) - 0.5) * w * 2.1;
        const dr = Math.max(0.65, Math.min(2.1, w * (0.04 + deterministicRand(h + 11) * 0.06)));
        const px = st.x + dx;
        const py = st.y + dy;
        ctx.moveTo(px + dr, py);
        ctx.arc(px, py, dr, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'aura-rose-flame') {
    const n = sampled.length;
    if (n >= 2) {
      const haloStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3.2, strokeWidth * 0.38), true);
      for (const st of haloStamps) {
        const r = Math.max(6, st.width * 1.95);
        const halo = getSoftBrushStamp('#23162d', r, 0.92);
        ctx.globalAlpha = opacity * 0.32;
        ctx.drawImage(halo, st.x - r, st.y - r, r * 2, r * 2);
      }

      const tongueStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(16, strokeWidth * 1.35), false);
      const traceFlameEnvelope = () => {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const { nx, ny } = getNormalAt(i);
          const w = getWidthAt(i);
          const wave = Math.sin(cumDist[i] * 0.085) * 0.24 + 0.86;
          const px = sampled[i].x + nx * w * wave;
          const py = sampled[i].y + ny * w * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let i = n - 1; i >= 0; i--) {
          const { nx, ny } = getNormalAt(i);
          const w = getWidthAt(i);
          const wave = Math.cos(cumDist[i] * 0.085) * 0.24 + 0.86;
          ctx.lineTo(sampled[i].x - nx * w * wave, sampled[i].y - ny * w * wave);
        }
        ctx.closePath();

        for (const st of tongueStamps) {
          if (st.dist < 4) continue;
          const tx = -st.ny;
          const ty = st.nx;
          const w = Math.max(4, st.width);
          const side = st.stampIndex % 2 === 0 ? 1 : -1;
          const reach = w * (1.25 + deterministicRand(st.stampIndex * 23) * 1.15) * side;
          const curl = w * (0.55 + deterministicRand(st.stampIndex * 37) * 0.75);
          const baseHalf = w * 0.65;

          const bx1 = st.x - tx * baseHalf;
          const by1 = st.y - ty * baseHalf;
          const bx2 = st.x + tx * baseHalf;
          const by2 = st.y + ty * baseHalf;
          const tipX = st.x + st.nx * reach + tx * curl;
          const tipY = st.y + st.ny * reach + ty * curl;
          const midCtrlX = st.x + st.nx * (reach * 0.68) - tx * curl * 0.25;
          const midCtrlY = st.y + st.ny * (reach * 0.68) - ty * curl * 0.25;

          ctx.moveTo(bx1, by1);
          ctx.quadraticCurveTo(midCtrlX, midCtrlY, tipX, tipY);
          ctx.quadraticCurveTo(
            st.x + st.nx * (reach * 0.42) + tx * curl * 0.85,
            st.y + st.ny * (reach * 0.42) + ty * curl * 0.85,
            bx2,
            by2
          );
          ctx.closePath();
        }
      };

      traceFlameEnvelope();
      ctx.fillStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.92;
      ctx.fill();

      ctx.save();
      traceFlameEnvelope();
      ctx.clip();

      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(107, 33, 168, 0.34)';
      for (const offset of [-0.42, 0.08, 0.44]) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const { nx, ny } = getNormalAt(i);
          const w = getWidthAt(i);
          const wobble = Math.sin(cumDist[i] * 0.11 + offset * 7) * w * 0.18;
          const px = sampled[i].x + nx * (w * offset + wobble);
          const py = sampled[i].y + ny * (w * offset + wobble);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineWidth = Math.max(1.2, strokeWidth * 0.22);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(253, 244, 255, 0.42)';
      for (const offset of [-0.18, 0.26]) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const { nx, ny } = getNormalAt(i);
          const w = getWidthAt(i);
          const wobble = Math.cos(cumDist[i] * 0.1 + offset * 5) * w * 0.14;
          const px = sampled[i].x + nx * (w * offset + wobble);
          const py = sampled[i].y + ny * (w * offset + wobble);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineWidth = Math.max(0.9, strokeWidth * 0.15);
        ctx.stroke();
      }
      ctx.restore();

      const dropStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(24, strokeWidth * 2.1), false);
      for (const st of dropStamps) {
        if (st.dist < 8) continue;
        const w = Math.max(4, st.width);
        const side = st.stampIndex % 2 === 0 ? 1 : -1;
        const dist = w * (1.45 + deterministicRand(st.stampIndex * 53) * 0.75) * side;
        const dx = st.x + st.nx * dist;
        const dy = st.y + st.ny * dist;
        const dr = Math.max(1.4, w * 0.18);
        ctx.beginPath();
        ctx.arc(dx, dy, dr + 0.8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(35, 22, 45, 0.65)';
        ctx.globalAlpha = opacity * 0.85;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fillStyle = strokeColor;
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'aura-ultra-instinct') {
    const n = sampled.length;
    if (n >= 2) {
      const energyColor =
        strokeColor === '#0f172a' || strokeColor === '#000000' ? '#38bdf8' : strokeColor;
      const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(2.6, strokeWidth * 0.26), true);

      for (const st of stamps) {
        const w = Math.max(4, st.width);
        const outerR = Math.max(8, w * 2.5);
        const outerStamp = getSoftBrushStamp('#6d28d9', outerR, 0.96);
        ctx.globalAlpha = opacity * 0.34;
        ctx.drawImage(outerStamp, st.x - outerR, st.y - outerR, outerR * 2, outerR * 2);

        const nebColor = st.stampIndex % 2 === 0 ? '#c026d3' : '#2563eb';
        const nebR = Math.max(6, w * 1.85);
        const nebStamp = getSoftBrushStamp(nebColor, nebR, 0.92);
        const shift = (deterministicRand(st.stampIndex * 19) - 0.5) * w * 0.6;
        ctx.globalAlpha = opacity * 0.28;
        ctx.drawImage(
          nebStamp,
          st.x + shift - nebR,
          st.y - w * 0.25 - nebR,
          nebR * 2,
          nebR * 2
        );
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const st of stamps) {
        const w = Math.max(3.5, st.width);
        const cR = Math.max(5, w * 1.42);
        const cStamp = getSoftBrushStamp(energyColor, cR, 0.88);
        ctx.globalAlpha = opacity * 0.44;
        ctx.drawImage(cStamp, st.x - cR, st.y - cR, cR * 2, cR * 2);
      }

      const wispStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(14, strokeWidth * 1.15), false);
      for (const st of wispStamps) {
        if (st.dist < 4) continue;
        const tx = -st.ny;
        const ty = st.nx;
        const w = Math.max(4, st.width);
        const side = st.stampIndex % 2 === 0 ? 1 : -1;
        const reach = w * (1.35 + deterministicRand(st.stampIndex * 37) * 1.35) * side;
        const curl = w * (0.45 + deterministicRand(st.stampIndex * 53) * 0.65);
        const baseHalf = w * 0.42;

        ctx.fillStyle = st.stampIndex % 3 === 0 ? '#7dd3fc' : energyColor;
        ctx.globalAlpha = opacity * 0.56;
        ctx.beginPath();
        ctx.moveTo(st.x - tx * baseHalf, st.y - ty * baseHalf);
        ctx.quadraticCurveTo(
          st.x + st.nx * (reach * 0.55) - tx * curl * 0.35,
          st.y + st.ny * (reach * 0.55) - ty * curl * 0.35 - w * 0.25,
          st.x + st.nx * reach + tx * curl * 0.6,
          st.y + st.ny * reach + ty * curl * 0.6 - w * 0.55
        );
        ctx.quadraticCurveTo(
          st.x + st.nx * (reach * 0.38) + tx * curl * 0.65,
          st.y + st.ny * (reach * 0.38) + ty * curl * 0.65,
          st.x + tx * baseHalf,
          st.y + ty * baseHalf
        );
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = opacity * 0.72;
      strokeVariableWidth(ctx, sampled, (i) => Math.max(2.0, getWidthAt(i) * 0.76));

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = opacity * 0.96;
      strokeVariableWidth(ctx, sampled, (i) => Math.max(1.2, getWidthAt(i) * 0.42));
      ctx.restore();

      ctx.strokeStyle = '#09090b';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'miter';
      ctx.lineWidth = Math.max(0.85, strokeWidth * 0.13);
      ctx.globalAlpha = opacity * 0.8;
      ctx.beginPath();
      const darkStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(28, strokeWidth * 2.6), false);
      for (const st of darkStamps) {
        if (st.dist < 6) continue;
        const tx = -st.ny;
        const ty = st.nx;
        const w = Math.max(4, st.width);
        const side = st.stampIndex % 2 === 0 ? 1 : -1;
        const sx = st.x + st.nx * w * 0.75 * side;
        const sy = st.y + st.ny * w * 0.75 * side;
        const midX = sx + st.nx * w * 0.48 * side + tx * w * 0.28;
        const midY = sy + st.ny * w * 0.48 * side + ty * w * 0.28;
        const endX = midX + st.nx * w * 0.55 * side - tx * w * 0.24;
        const endY = midY + st.ny * w * 0.55 * side - ty * w * 0.24;
        ctx.moveTo(sx, sy);
        ctx.lineTo(midX, midY);
        ctx.lineTo(endX, endY);
        ctx.moveTo(midX, midY);
        ctx.lineTo(midX + st.nx * w * 0.34 * side + tx * w * 0.34, midY + st.ny * w * 0.34 * side + ty * w * 0.34);
      }
      ctx.stroke();

      const moteStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(12, strokeWidth * 1.05), true);
      for (const st of moteStamps) {
        const w = Math.max(4, st.width);
        for (let k = 0; k < 2; k++) {
          const h = st.stampIndex * 61 + k * 29;
          const px = st.x + (deterministicRand(h) - 0.5) * w * 3.4;
          const py = st.y + (deterministicRand(h + 5) - 0.5) * w * 3.4;
          const kind = deterministicRand(h + 11);

          if (kind > 0.86) {
            const arm = Math.max(2.4, w * 0.52);
            const thin = Math.max(0.65, arm * 0.16);
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = opacity * 0.95;
            ctx.beginPath();
            ctx.moveTo(px, py - arm);
            ctx.quadraticCurveTo(px + thin, py - thin, px + arm, py);
            ctx.quadraticCurveTo(px + thin, py + thin, px, py + arm);
            ctx.quadraticCurveTo(px - thin, py + thin, px - arm, py);
            ctx.quadraticCurveTo(px - thin, py - thin, px, py - arm);
            ctx.closePath();
            ctx.fill();
          } else if (kind > 0.72) {
            const rr = Math.max(1.2, w * 0.14);
            ctx.strokeStyle = '#bae6fd';
            ctx.lineWidth = Math.max(0.7, rr * 0.38);
            ctx.globalAlpha = opacity * 0.7;
            ctx.beginPath();
            ctx.arc(px, py, rr, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            const pr = Math.max(0.65, Math.min(2.3, w * (0.05 + deterministicRand(h + 17) * 0.1)));
            ctx.fillStyle = kind > 0.45 ? '#ffffff' : k % 2 === 0 ? '#f0abfc' : '#7dd3fc';
            ctx.globalAlpha = opacity * 0.9;
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'aura-cosmic-particles') {
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(10, strokeWidth * 0.9), true);
    for (const st of stamps) {
      const w = Math.max(4, st.width);
      for (let k = 0; k < 2; k++) {
        const h = st.stampIndex * 67 + k * 29;
        const px = st.x + (deterministicRand(h) - 0.5) * w * 2.8;
        const py = st.y + (deterministicRand(h + 5) - 0.5) * w * 2.8;
        const mode = deterministicRand(h + 11);
        const sz = Math.max(1.2, w * (0.12 + deterministicRand(h + 17) * 0.34));

        const orbR = Math.max(3, sz * 2.2);
        const orb = getSoftBrushStamp(strokeColor, orbR, 0.9);
        ctx.globalAlpha = opacity * (0.28 + deterministicRand(h + 23) * 0.35);
        ctx.drawImage(orb, px - orbR, py - orbR, orbR * 2, orbR * 2);

        if (mode > 0.72) {
          const arm = sz * 1.4;
          const thin = Math.max(0.7, arm * 0.16);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = opacity * 0.95;
          ctx.beginPath();
          ctx.moveTo(px, py - arm);
          ctx.quadraticCurveTo(px + thin, py - thin, px + arm, py);
          ctx.quadraticCurveTo(px + thin, py + thin, px, py + arm);
          ctx.quadraticCurveTo(px - thin, py + thin, px - arm, py);
          ctx.quadraticCurveTo(px - thin, py - thin, px, py - arm);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = opacity * 0.9;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.7, sz * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-ink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i)));
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-ki-aura') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.2;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * (2.1 + 0.4 * Math.sin(cumDist[i] * 0.14)));
    ctx.globalAlpha = opacity * 0.42;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * (1.4 + 0.28 * Math.sin(cumDist[i] * 0.14)));

    const flameStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(8, strokeWidth * 0.72), false);
    ctx.globalAlpha = opacity * 0.72;
    ctx.beginPath();
    for (let k = 1; k < flameStamps.length; k++) {
      const prev = flameStamps[k - 1];
      const cur = flameStamps[k];
      const side = k % 2 === 0 ? 1 : -1;
      const spike = cur.width * (0.9 + deterministicRand(cur.stampIndex * 19) * 1.15);
      const midX = (prev.x + cur.x) * 0.5 + cur.nx * spike * side;
      const midY = (prev.y + cur.y) * 0.5 + cur.ny * spike * side;
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(midX, midY);
      ctx.lineTo(cur.x, cur.y);
      ctx.closePath();
    }
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.92;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1.2, getWidthAt(i) * 0.44));
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-spark-lightning') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    const boltStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(5, strokeWidth * 0.55), true);
    const boltPts: Point[] = [sampled[0]];
    for (let k = 1; k < boltStamps.length - 1; k++) {
      const st = boltStamps[k];
      const jag = (deterministicRand(st.stampIndex * 41) - 0.5) * st.width * 1.85;
      boltPts.push({ x: st.x + st.nx * jag, y: st.y + st.ny * jag });
    }
    boltPts.push(sampled[sampled.length - 1]);

    ctx.globalAlpha = opacity * 0.28;
    ctx.lineWidth = Math.max(2.4, strokeWidth * 0.95);
    ctx.beginPath();
    ctx.moveTo(boltPts[0].x, boltPts[0].y);
    for (let i = 1; i < boltPts.length; i++) ctx.lineTo(boltPts[i].x, boltPts[i].y);
    ctx.stroke();

    ctx.globalAlpha = opacity * 0.85;
    ctx.lineWidth = Math.max(1.2, strokeWidth * 0.42);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.92;
    ctx.lineWidth = Math.max(0.8, strokeWidth * 0.16);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'dbz-impact-cross') {
    ctx.lineCap = 'round';
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3.5, strokeWidth * 0.42), true);
    ctx.globalAlpha = opacity * 0.85;
    ctx.lineWidth = Math.max(0.8, strokeWidth * 0.16);
    ctx.beginPath();
    for (const st of stamps) {
      const w = st.width;
      const half = w * (0.6 + deterministicRand(st.stampIndex * 23) * 0.65);
      const slant = Math.cos(st.ang + 0.4) * w * 0.25;
      ctx.moveTo(st.x - st.nx * half - slant, st.y - st.ny * half);
      ctx.lineTo(st.x + st.nx * half + slant, st.y + st.ny * half);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'simpsons-monoline') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.2, strokeWidth);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'cartoon-cel-wobble') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeVariableWidth(ctx, sampled, (i) => {
      const wobble = 0.9 + 0.18 * Math.sin(cumDist[i] * 0.16);
      return Math.max(1, getWidthAt(i) * wobble);
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'cartoon-squash-line') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeVariableWidth(ctx, sampled, (i) => {
      const iPrev = Math.max(0, i - 1);
      const iNext = Math.min(sampled.length - 1, i + 1);
      const dx = sampled[iNext].x - sampled[iPrev].x;
      const dy = sampled[iNext].y - sampled[iPrev].y;
      const curveBias = Math.abs(dx) / (Math.hypot(dx, dy) || 1);
      return Math.max(1, getWidthAt(i) * (0.86 + 0.24 * curveBias));
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'totaldrama-vector') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * 1.12));
    ctx.restore();
    return;
  }

  if (brushStyle === 'totaldrama-bold-rim') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.globalAlpha = opacity;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(2, getWidthAt(i) * 1.38));
    ctx.restore();
    return;
  }

  if (brushStyle === 'cel-shadow-hard') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = Math.min(0.65, opacity * 0.45);
    ctx.lineWidth = Math.max(2, strokeWidth * 1.35);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'rim-light-edge') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.24;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.85);
    ctx.globalAlpha = opacity * 0.55;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.25);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.95;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.8, getWidthAt(i) * 0.52));
    ctx.restore();
    return;
  }

  // --- TINTA Y CÓMIC (cont.) ---
  if (brushStyle === 'doubleink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, strokeWidth * 0.28);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const n = getNormalAt(i);
        const w = getWidthAt(i);
        const px = sampled[i].x + n.nx * w * 0.35 * side;
        const py = sampled[i].y + n.ny * w * 0.35 * side;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'outlineglow') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.28;
    strokeVariableWidth(ctx, sampled, (i) => getWidthAt(i) * 1.5);
    ctx.globalAlpha = opacity;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * 0.58));
    ctx.restore();
    return;
  }

  if (brushStyle === 'sumibrush') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.94;
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'felt-grain', 175, 0.95);
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1, getWidthAt(i) * 0.86));

    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 42, 1.48);
    ctx.lineWidth = Math.max(0.75, strokeWidth * 0.14);
    const hairOffsets = [-0.46, -0.32, 0.32, 0.46];
    hairOffsets.forEach((off, hIdx) => {
      ctx.globalAlpha = opacity * (0.42 - (hIdx % 2) * 0.12);
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const { nx, ny } = getNormalAt(i);
        const jitter = Math.sin(cumDist[i] * 0.12 + hIdx * 1.7) * 0.06;
        const px = sampled[i].x + nx * w * (off + jitter);
        const py = sampled[i].y + ny * w * (off + jitter);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'roughink') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacity * 0.94;
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'felt-grain', 155, 1.1);
    strokeVariableWidth(ctx, sampled, (i) =>
      Math.max(1, getWidthAt(i) * (0.9 + 0.16 * Math.sin(cumDist[i] * 0.22)))
    );
    ctx.globalAlpha = opacity * 0.34;
    ctx.fillStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 24, 1.5);
    ctx.beginPath();
    const bleedStamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, Math.max(3, strokeWidth * 0.28), true);
    for (const st of bleedStamps) {
      const w = st.width;
      const side = st.stampIndex % 2 === 0 ? 1 : -1;
      const dist = w * (0.42 + deterministicRand(st.stampIndex * 19) * 0.24) * side;
      const gr = Math.max(0.7, w * 0.16);
      const bx = st.x + st.nx * dist;
      const by = st.y + st.ny * dist;
      ctx.moveTo(bx + gr, by);
      ctx.arc(bx, by, gr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  // --- 10 NEW DETAILED PRO BRUSHES ---
  if (brushStyle === 'manga-speed-brush') {
    // Bold tapered manga core + flying speed-streak needles on both flanks
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = strokeColor;
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.95;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i) * 0.72));

    const offsets = [-0.95, -0.58, 0.58, 0.95];
    offsets.forEach((off, idx) => {
      ctx.globalAlpha = opacity * (idx === 1 || idx === 2 ? 0.72 : 0.45);
      ctx.lineWidth = Math.max(0.7, strokeWidth * (idx === 1 || idx === 2 ? 0.14 : 0.09));
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const { nx, ny } = getNormalAt(i);
        const wave = Math.sin(cumDist[i] * 0.065 + idx * 1.9);
        if (wave > -0.22) {
          const px = sampled[i].x + nx * w * off;
          const py = sampled[i].y + ny * w * off;
          if (!drawing) {
            ctx.moveTo(px, py);
            drawing = true;
          } else {
            ctx.lineTo(px, py);
          }
        } else {
          drawing = false;
        }
      }
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (brushStyle === 'anime-cloud-puff') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const shadowCol = `rgb(${Math.max(0, Math.round(cr * 0.68))},${Math.max(
      0,
      Math.round(cg * 0.74)
    )},${Math.max(0, Math.round(cb * 0.86))})`;
    const highlightCol = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.55))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.55)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.55))})`;

    const spacing = Math.max(5.5, strokeWidth * 0.56);
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    const puffs = stamps.map((st) => {
      const w = Math.max(4, st.width);
      const jit = (deterministicRand(st.stampIndex * 29) - 0.5) * w * 0.5;
      return {
        x: st.x + st.nx * jit,
        y: st.y + st.ny * jit,
        r: w * (0.65 + deterministicRand(st.stampIndex * 41) * 0.48),
      };
    });

    // Pass 1: Cool cel underside shadow puffs
    ctx.fillStyle = shadowCol;
    ctx.globalAlpha = opacity * 0.82;
    ctx.beginPath();
    for (const p of puffs) {
      ctx.moveTo(p.x + p.r, p.y + p.r * 0.24);
      ctx.arc(p.x, p.y + p.r * 0.24, p.r, 0, Math.PI * 2);
    }
    ctx.fill();

    // Pass 2: Main volume puff
    ctx.fillStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.94;
    ctx.beginPath();
    for (const p of puffs) {
      ctx.moveTo(p.x + p.r * 0.95, p.y);
      ctx.arc(p.x, p.y, p.r * 0.95, 0, Math.PI * 2);
    }
    ctx.fill();

    // Pass 3: Sunlit anime top crest
    ctx.fillStyle = highlightCol;
    ctx.globalAlpha = opacity * 0.85;
    ctx.beginPath();
    for (const p of puffs) {
      const hr = p.r * 0.56;
      const hx = p.x - p.r * 0.14;
      const hy = p.y - p.r * 0.22;
      ctx.moveTo(hx + hr, hy);
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  if (brushStyle === 'neon-laser-double') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.18;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(4, getWidthAt(i) * 2.25));
    ctx.globalAlpha = opacity * 0.38;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(3, getWidthAt(i) * 1.45));

    const drawRail = (side: number) => {
      ctx.beginPath();
      for (let i = 0; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const { nx, ny } = getNormalAt(i);
        const px = sampled[i].x + nx * w * 0.42 * side;
        const py = sampled[i].y + ny * w * 0.42 * side;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.5, strokeWidth * 0.24);
    ctx.globalAlpha = opacity * 0.95;
    drawRail(-1);
    drawRail(1);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(0.8, strokeWidth * 0.1);
    ctx.globalAlpha = opacity * 0.96;
    drawRail(-1);
    drawRail(1);

    ctx.globalAlpha = opacity * 0.88;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1.1, getWidthAt(i) * 0.22));
    ctx.restore();
    return;
  }

  if (brushStyle === 'stipple-engraving') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.92;
    ctx.lineWidth = Math.max(0.8, strokeWidth * 0.16);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length; i++) ctx.lineTo(sampled[i].x, sampled[i].y);
    ctx.stroke();

    const spacing = Math.max(3.2, strokeWidth * 0.28);
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    ctx.globalAlpha = opacity * 0.82;
    ctx.lineWidth = Math.max(0.75, strokeWidth * 0.1);
    ctx.beginPath();
    for (const st of stamps) {
      const tx = Math.cos(st.ang + 0.35);
      const ty = Math.sin(st.ang + 0.35);
      const half = st.width * (0.48 + deterministicRand(st.stampIndex * 17) * 0.28);
      ctx.moveTo(st.x - st.nx * half - tx * st.width * 0.12, st.y - st.ny * half - ty * st.width * 0.12);
      ctx.lineTo(st.x + st.nx * half + tx * st.width * 0.12, st.y + st.ny * half + ty * st.width * 0.12);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (brushStyle === 'wet-ink-bleed') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'watercolor-tooth', 24, 1.35);
    ctx.globalAlpha = opacity * 0.26;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(2, getWidthAt(i) * 1.55));

    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.96;
    strokeVariableWidth(ctx, sampled, (i) =>
      Math.max(1.2, getWidthAt(i) * (0.85 + 0.22 * Math.sin(cumDist[i] * 0.14)))
    );

    const bleedStamps = sampleArcLengthStamps(
      sampled,
      cumDist,
      getWidthAt,
      Math.max(9, strokeWidth * 0.78),
      false
    );
    ctx.globalAlpha = opacity * 0.55;
    for (const st of bleedStamps) {
      const w = st.width;
      const side = deterministicRand(st.stampIndex * 31) > 0.5 ? 1 : -1;
      const reach = w * (0.55 + deterministicRand(st.stampIndex * 47) * 0.55);
      const bx = st.x + st.nx * reach * side;
      const by = st.y + st.ny * reach * side;
      const splat = getTexturedBrushStamp('ink-splat', strokeColor, Math.max(3, w * 0.38), st.stampIndex % 4);
      const sz = Math.max(6, w * 0.76);
      ctx.drawImage(splat, bx - sz / 2, by - sz / 2, sz, sz);
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'oil-pastel-textured') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const richLight = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.26))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.26)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.26))})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'charcoal-tooth', 148, 1.35);
    ctx.globalAlpha = opacity * 0.92;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1.8, getWidthAt(i) * 1.06));

    ctx.strokeStyle = getGrainPattern(ctx, richLight, 'cold-press', 85, 1.5);
    ctx.globalAlpha = opacity * 0.5;
    ctx.lineWidth = Math.max(1.2, strokeWidth * 0.34);
    ctx.beginPath();
    for (let i = 0; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const { nx, ny } = getNormalAt(i);
      const px = sampled[i].x - nx * w * 0.16;
      const py = sampled[i].y - ny * w * 0.16;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const crumbStamps = sampleArcLengthStamps(
      sampled,
      cumDist,
      getWidthAt,
      Math.max(7, strokeWidth * 0.62),
      true
    );
    ctx.globalAlpha = opacity * 0.42;
    for (const st of crumbStamps) {
      const w = Math.max(4, st.width);
      const off = (deterministicRand(st.stampIndex * 53) - 0.5) * w * 1.05;
      const crR = Math.max(3, w * 0.26);
      const dab = getTexturedBrushStamp('chalk-crumb', strokeColor, crR, st.stampIndex % 4);
      ctx.drawImage(dab, st.x + st.nx * off - crR, st.y + st.ny * off - crR, crR * 2, crR * 2);
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'ribbon-fold-brush') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const backCol = `rgb(${Math.max(0, Math.round(cr * 0.55))},${Math.max(
      0,
      Math.round(cg * 0.55)
    )},${Math.max(0, Math.round(cb * 0.55))})`;
    const edgeCol = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.45))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.45)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.45))})`;

    const getSmoothNormal = (idx: number) => {
      const pA = sampled[Math.max(0, idx - 2)];
      const pB = sampled[Math.min(sampled.length - 1, idx + 2)];
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const len = Math.hypot(dx, dy) || 1;
      return { nx: -dy / len, ny: dx / len };
    };

    const twistPeriod = Math.max(42, strokeWidth * 5.2);
    for (let i = 1; i < sampled.length; i++) {
      const p0 = sampled[i - 1];
      const p1 = sampled[i];
      const n0 = getSmoothNormal(i - 1);
      const n1 = getSmoothNormal(i);
      const twist0 = Math.cos((cumDist[i - 1] / twistPeriod) * Math.PI * 2);
      const twist1 = Math.cos((cumDist[i] / twistPeriod) * Math.PI * 2);
      const hw0 = Math.max(1.5, getWidthAt(i - 1) * 0.68 * Math.abs(twist0));
      const hw1 = Math.max(1.5, getWidthAt(i) * 0.68 * Math.abs(twist1));
      const frontSide = twist0 + twist1 >= 0;

      ctx.fillStyle = frontSide ? strokeColor : backCol;
      ctx.globalAlpha = opacity * 0.94;
      ctx.beginPath();
      ctx.moveTo(p0.x - n0.nx * hw0, p0.y - n0.ny * hw0);
      ctx.lineTo(p1.x - n1.nx * hw1, p1.y - n1.ny * hw1);
      ctx.lineTo(p1.x + n1.nx * hw1, p1.y + n1.ny * hw1);
      ctx.lineTo(p0.x + n0.nx * hw0, p0.y + n0.ny * hw0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = frontSide ? edgeCol : strokeColor;
      ctx.lineWidth = Math.max(0.8, strokeWidth * 0.1);
      ctx.beginPath();
      ctx.moveTo(p0.x - n0.nx * hw0, p0.y - n0.ny * hw0);
      ctx.lineTo(p1.x - n1.nx * hw1, p1.y - n1.ny * hw1);
      ctx.moveTo(p0.x + n0.nx * hw0, p0.y + n0.ny * hw0);
      ctx.lineTo(p1.x + n1.nx * hw1, p1.y + n1.ny * hw1);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'filled-outline-tube') {
    const innerCol =
      secondaryColor && secondaryColor !== 'transparent'
        ? secondaryColor
        : '#f8fafc';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.globalAlpha = opacity;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(2.2, getWidthAt(i)));

    const borderRatio = Math.max(0.56, Math.min(0.76, 1 - 3.2 / Math.max(8, strokeWidth)));
    ctx.strokeStyle = innerCol;
    ctx.fillStyle = innerCol;
    ctx.globalAlpha = opacity;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i) * borderRatio));
    ctx.restore();
    return;
  }

  if (brushStyle === 'multi-strand-fur') {
    const strandCount = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let s = 0; s < strandCount; s++) {
      const normOffset = ((s / (strandCount - 1)) - 0.5) * 1.15;
      const isCenter = s === 3;
      const strandPts: Point[] = [];
      for (let i = 0; i < sampled.length; i++) {
        const w = getWidthAt(i);
        const { nx, ny } = getNormalAt(i);
        const wave = Math.sin(cumDist[i] * 0.085 + s * 1.37) * w * 0.09;
        const jit = (deterministicRand(i * 19 + s * 41) - 0.5) * w * 0.06;
        const off = normOffset * w * 0.85 + wave + jit;
        strandPts.push({
          x: sampled[i].x + nx * off,
          y: sampled[i].y + ny * off,
        });
      }
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = opacity * (isCenter ? 0.96 : 0.48 + (1 - Math.abs(normOffset)) * 0.34);
      strokeVariableWidth(
        ctx,
        strandPts,
        (i) => Math.max(0.55, getWidthAt(i) * (isCenter ? 0.24 : 0.14 + deterministicRand(s * 13 + i) * 0.06))
      );
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'foliage-cluster') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const darkLeaf = `rgb(${Math.max(0, Math.round(cr * 0.52))},${Math.max(
      0,
      Math.round(cg * 0.58)
    )},${Math.max(0, Math.round(cb * 0.52))})`;
    const lightLeaf = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.42))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.42)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.28))})`;

    const spacing = Math.max(5.5, strokeWidth * 0.45);
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    const leaves: { x: number; y: number; rx: number; ry: number; rot: number; tone: number }[] = [];
    for (const st of stamps) {
      const w = Math.max(4, st.width);
      for (let k = 0; k < 3; k++) {
        const h = st.stampIndex * 53 + k * 37;
        const spread = (deterministicRand(h) - 0.5) * w * 1.45;
        const fwd = (deterministicRand(h + 5) - 0.5) * w * 0.55;
        const lx = st.x + st.nx * spread + Math.cos(st.ang) * fwd;
        const ly = st.y + st.ny * spread + Math.sin(st.ang) * fwd;
        const lr = Math.max(2.2, w * (0.28 + deterministicRand(h + 9) * 0.24));
        const rot = st.ang + (deterministicRand(h + 13) - 0.5) * 2.1;
        const tone = st.ny * spread < -w * 0.15 ? 2 : st.ny * spread > w * 0.15 ? 0 : 1;
        leaves.push({ x: lx, y: ly, rx: lr * 1.28, ry: lr * 0.72, rot, tone });
      }
    }

    const tones = [
      { idx: 0, col: darkLeaf, alpha: 0.88 },
      { idx: 1, col: strokeColor, alpha: 0.92 },
      { idx: 2, col: lightLeaf, alpha: 0.9 },
    ];
    for (const t of tones) {
      ctx.fillStyle = t.col;
      ctx.globalAlpha = opacity * t.alpha;
      for (const l of leaves) {
        if (l.tone !== t.idx) continue;
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, l.rx, l.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'fractal-crack-bolt') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const jagged: Point[] = [];
    for (let i = 0; i < sampled.length; i++) {
      const w = getWidthAt(i);
      const { nx, ny } = getNormalAt(i);
      const edgeFade = Math.min(1, cumDist[i] / 8, Math.max(0, totalLen - cumDist[i]) / 8);
      const j = (deterministicRand(i * 71) - 0.5) * w * 0.75 * edgeFade;
      jagged.push({ x: sampled[i].x + nx * j, y: sampled[i].y + ny * j });
    }
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.26;
    strokeVariableWidth(ctx, jagged, (i) => Math.max(2, getWidthAt(i) * 1.45));
    ctx.globalAlpha = opacity * 0.96;
    strokeVariableWidth(ctx, jagged, (i) => Math.max(1.1, getWidthAt(i) * 0.42));

    const forkStamps = sampleArcLengthStamps(
      sampled,
      cumDist,
      getWidthAt,
      Math.max(22, strokeWidth * 2.0),
      false
    );
    for (const st of forkStamps) {
      const w = st.width;
      const side = deterministicRand(st.stampIndex * 29) > 0.5 ? 1 : -1;
      const forkAng = st.ang + side * (0.55 + deterministicRand(st.stampIndex * 37) * 0.65);
      const len = Math.max(10, w * (1.8 + deterministicRand(st.stampIndex * 43) * 1.9));
      const p0 = { x: st.x, y: st.y };
      const p1 = {
        x: p0.x + Math.cos(forkAng) * len * 0.48,
        y: p0.y + Math.sin(forkAng) * len * 0.48,
      };
      const ang2 = forkAng + (deterministicRand(st.stampIndex * 59) - 0.5) * 0.65;
      const p2 = {
        x: p1.x + Math.cos(ang2) * len * 0.52,
        y: p1.y + Math.sin(ang2) * len * 0.52,
      };
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = opacity * 0.85;
      ctx.lineWidth = Math.max(0.8, w * 0.22);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const subAng = ang2 - side * 0.55;
      ctx.lineWidth = Math.max(0.6, w * 0.12);
      ctx.globalAlpha = opacity * 0.62;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p1.x + Math.cos(subAng) * len * 0.38, p1.y + Math.sin(subAng) * len * 0.38);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'chrome-highlight') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const darkRim = `rgb(${Math.max(0, Math.round(cr * 0.25))},${Math.max(
      0,
      Math.round(cg * 0.28)
    )},${Math.max(0, Math.round(cb * 0.35))})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.28;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(3, getWidthAt(i) * 1.7));
    ctx.strokeStyle = darkRim;
    ctx.globalAlpha = opacity * 0.92;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(2, getWidthAt(i) * 0.95));
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.96;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1.4, getWidthAt(i) * 0.66));
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = opacity * 0.98;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(0.9, getWidthAt(i) * 0.28));

    const glintStamps = sampleArcLengthStamps(
      sampled,
      cumDist,
      getWidthAt,
      Math.max(40, strokeWidth * 3.8),
      false
    );
    for (const st of glintStamps) {
      const gx = st.x;
      const gy = st.y;
      const gs = Math.max(5, st.width * 0.9);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = opacity * 0.92;
      ctx.beginPath();
      ctx.moveTo(gx, gy - gs);
      ctx.quadraticCurveTo(gx + gs * 0.14, gy - gs * 0.14, gx + gs, gy);
      ctx.quadraticCurveTo(gx + gs * 0.14, gy + gs * 0.14, gx, gy + gs);
      ctx.quadraticCurveTo(gx - gs * 0.14, gy + gs * 0.14, gx - gs, gy);
      ctx.quadraticCurveTo(gx - gs * 0.14, gy - gs * 0.14, gx, gy - gs);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'wet-mixer-brush') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const mixCol = `rgb(${Math.min(255, Math.round((cr + 56) * 0.72))},${Math.min(
      255,
      Math.round((cg + 189) * 0.68)
    )},${Math.min(255, Math.round((cb + 248) * 0.68))})`;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.52;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(2.5, getWidthAt(i) * 1.18));
    const offsetPts = sampled.map((p, i) => {
      const { nx, ny } = getNormalAt(i);
      const w = getWidthAt(i);
      return { x: p.x + nx * w * 0.18, y: p.y + ny * w * 0.18 };
    });
    ctx.strokeStyle = mixCol;
    ctx.globalAlpha = opacity * 0.68;
    strokeVariableWidth(ctx, offsetPts, (i) => Math.max(1.5, getWidthAt(i) * 0.68));
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = opacity * 0.42;
    strokeVariableWidth(ctx, sampled, (i) => Math.max(1.2, getWidthAt(i) * 0.45));
    ctx.restore();
    return;
  }

  if (brushStyle === 'sakura-petals') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const petalLight = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.68))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.68)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.68))})`;
    const spacing = Math.max(10, strokeWidth * 0.95);
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, spacing, true);
    for (const st of stamps) {
      const w = Math.max(5, st.width);
      const count = deterministicRand(st.stampIndex * 17) > 0.45 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const h = st.stampIndex * 43 + k * 23;
        const spread = (deterministicRand(h) - 0.5) * w * 1.9;
        const px = st.x + st.nx * spread;
        const py = st.y + st.ny * spread;
        const ps = Math.max(3.5, w * (0.34 + deterministicRand(h + 3) * 0.34));
        const rot = st.ang + (deterministicRand(h + 7) - 0.5) * 2.4;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, ps * 0.65);
        ctx.bezierCurveTo(-ps * 0.8, ps * 0.12, -ps * 0.7, -ps * 0.78, -ps * 0.16, -ps * 0.78);
        ctx.lineTo(0, -ps * 0.52);
        ctx.lineTo(ps * 0.16, -ps * 0.78);
        ctx.bezierCurveTo(ps * 0.7, -ps * 0.78, ps * 0.8, ps * 0.12, 0, ps * 0.65);
        ctx.closePath();
        ctx.fillStyle = k % 2 === 0 ? strokeColor : petalLight;
        ctx.globalAlpha = opacity * (0.78 + deterministicRand(h + 11) * 0.2);
        ctx.fill();
        ctx.strokeStyle = petalLight;
        ctx.lineWidth = Math.max(0.6, ps * 0.09);
        ctx.beginPath();
        ctx.moveTo(0, ps * 0.42);
        ctx.lineTo(0, -ps * 0.25);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'chain-links') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const darkMetal = `rgb(${Math.max(0, Math.round(cr * 0.38))},${Math.max(
      0,
      Math.round(cg * 0.38)
    )},${Math.max(0, Math.round(cb * 0.38))})`;
    const specMetal = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.72))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.72)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.72))})`;

    const linkLen = Math.max(10, strokeWidth * 1.15);
    const step = linkLen * 0.74;
    const stamps = sampleArcLengthStamps(sampled, cumDist, getWidthAt, step, true);

    for (const st of stamps) {
      const idx = st.stampIndex;
      const w = Math.max(6, st.width);
      const rx = w * 0.56;
      const ry = idx % 2 === 0 ? w * 0.32 : w * 0.13;

      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.ang);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (idx % 2 === 0) {
        ctx.strokeStyle = darkMetal;
        ctx.lineWidth = Math.max(2.4, w * 0.26);
        ctx.globalAlpha = opacity * 0.95;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = Math.max(1.5, w * 0.16);
        ctx.stroke();

        ctx.strokeStyle = specMetal;
        ctx.lineWidth = Math.max(0.8, w * 0.06);
        ctx.beginPath();
        ctx.ellipse(0, -ry * 0.12, rx * 0.78, Math.max(0.6, ry * 0.65), 0, Math.PI, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.strokeStyle = darkMetal;
        ctx.lineWidth = Math.max(2.6, w * 0.28);
        ctx.beginPath();
        ctx.moveTo(-rx * 0.85, 0);
        ctx.lineTo(rx * 0.85, 0);
        ctx.stroke();

        ctx.strokeStyle = specMetal;
        ctx.lineWidth = Math.max(1.1, w * 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (brushStyle === 'glitter-shimmer') {
    const [cr, cg, cb] = parseCssColorRgb(strokeColor);
    const pastelAlt = `rgb(${Math.min(255, Math.round(cr + (255 - cr) * 0.55))},${Math.min(
      255,
      Math.round(cg + (255 - cg) * 0.55)
    )},${Math.min(255, Math.round(cb + (255 - cb) * 0.55))})`;

    const stamps = sampleArcLengthStamps(
      sampled,
      cumDist,
      getWidthAt,
      Math.max(9, strokeWidth * 0.85),
      true
    );
    for (const st of stamps) {
      const w = Math.max(4, st.width);
      for (let k = 0; k < 2; k++) {
        const h = st.stampIndex * 59 + k * 31;
        const px = st.x + (deterministicRand(h) - 0.5) * w * 2.4;
        const py = st.y + (deterministicRand(h + 5) - 0.5) * w * 2.4;
        const mode = deterministicRand(h + 13);
        const sz = Math.max(1.8, w * (0.16 + deterministicRand(h + 19) * 0.36));

        const orbR = Math.max(3, sz * 1.8);
        const orb = getSoftBrushStamp(k === 0 ? strokeColor : pastelAlt, orbR, 0.9);
        ctx.globalAlpha = opacity * 0.35;
        ctx.drawImage(orb, px - orbR, py - orbR, orbR * 2, orbR * 2);

        if (mode > 0.62) {
          const arm = sz * 1.55;
          const thin = Math.max(0.7, arm * 0.17);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = opacity * 0.95;
          ctx.beginPath();
          ctx.moveTo(px, py - arm);
          ctx.quadraticCurveTo(px + thin, py - thin, px + arm, py);
          ctx.quadraticCurveTo(px + thin, py + thin, px, py + arm);
          ctx.quadraticCurveTo(px - thin, py + thin, px - arm, py);
          ctx.quadraticCurveTo(px - thin, py - thin, px, py - arm);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = k === 0 ? '#ffffff' : pastelAlt;
          ctx.globalAlpha = opacity * 0.88;
          ctx.beginPath();
          ctx.moveTo(px, py - sz * 0.7);
          ctx.lineTo(px + sz * 0.55, py);
          ctx.lineTo(px, py + sz * 0.7);
          ctx.lineTo(px - sz * 0.55, py);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  // 'gpen' | 'mechanical' | 'ink' | 'marupen' | 'kaburapen' | 'fudepen' | 'technicalpen'
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (brushStyle === 'mechanical') {
    ctx.strokeStyle = getGrainPattern(ctx, strokeColor, 'cold-press', 96, 1.24);
  }
  if (brushStyle === 'technicalpen' && !hasCustomWidths && taperStart >= 0.99 && taperEnd >= 0.99) {
    ctx.lineWidth = Math.max(0.85, strokeWidth * 0.48);
    ctx.beginPath();
    ctx.moveTo(sampled[0].x, sampled[0].y);
    for (let i = 1; i < sampled.length - 1; i++) {
      const mx = (sampled[i].x + sampled[i + 1].x) * 0.5;
      const my = (sampled[i].y + sampled[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(sampled[i].x, sampled[i].y, mx, my);
    }
    ctx.lineTo(sampled[sampled.length - 1].x, sampled[sampled.length - 1].y);
    ctx.stroke();
  } else {
    strokeVariableWidth(ctx, sampled, (i) => {
      let w = getWidthAt(i);
      const iPrev = Math.max(0, i - 1);
      const iNext = Math.min(sampled.length - 1, i + 1);
      const dx = sampled[iNext].x - sampled[iPrev].x;
      const dy = sampled[iNext].y - sampled[iPrev].y;
      const segLen = Math.hypot(dx, dy) || 1;
      const downBias = Math.abs(dy) / segLen;
      if (brushStyle === 'mechanical') {
        w = Math.max(0.85, w * 0.65);
      } else if (brushStyle === 'technicalpen') {
        w = Math.max(0.85, strokeWidth * 0.48 * (hasCustomWidths ? w / Math.max(1, strokeWidth) : 1));
      } else if (brushStyle === 'marupen') {
        w = Math.max(0.65, w * 0.48);
      } else if (brushStyle === 'kaburapen') {
        w = Math.max(0.9, w * 0.88);
      } else if (brushStyle === 'gpen') {
        w = Math.max(0.75, w * (0.94 + 0.1 * downBias));
      } else if (brushStyle === 'ink') {
        w *= 0.94 + 0.16 * downBias;
      } else if (brushStyle === 'fudepen') {
        w *= 0.5 + 0.85 * Math.pow(downBias, 0.85);
      }
      return w;
    });
  }

  ctx.restore();
}

export function drawElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  showInvisibleStrokes = false,
  preserveComposite = false,
  timeSec = 0
) {
  if (el.isInvisibleStroke) {
    if (!showInvisibleStrokes) return;
    if (el.type === 'path' && el.points && el.points.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.moveTo(el.points[0].x, el.points[0].y);
      for (let i = 1; i < el.points.length; i++) {
        ctx.lineTo(el.points[i].x, el.points[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#38bdf8';
      const first = el.points[0];
      const last = el.points[el.points.length - 1];
      ctx.beginPath();
      ctx.arc(first.x, first.y, 3, 0, Math.PI * 2);
      ctx.arc(last.x, last.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  if (el.type === 'path' && el.points) {
    if (!el.isEraser && el.animatedColor && el.points.length > 0) {
      drawAnimatedColorStroke(ctx, el, timeSec);
      return;
    }
    if (!el.isEraser && el.gradientStops && el.gradientStops.length >= 2 && el.points.length > 0) {
      drawGradientSmoothStroke(ctx, el);
      return;
    }
    drawSmoothStroke(
      ctx,
      el.points,
      el.stroke,
      el.strokeWidth,
      el.opacity,
      el.brushStyle || 'gpen',
      Boolean(el.isEraser),
      el.taperStart ?? 1,
      el.taperEnd ?? 1,
      el.pointWidths,
      el.fill,
      preserveComposite
    );
    return;
  }

  if (el.type === 'lasso-fill' && el.points && el.points.length > 2) {
    ctx.save();
    ctx.globalAlpha = el.opacity;
    if (el.animatedColor) {
      let lx0 = Infinity;
      let ly0 = Infinity;
      let lx1 = -Infinity;
      let ly1 = -Infinity;
      for (const p of el.points) {
        if (p.x < lx0) lx0 = p.x;
        if (p.y < ly0) ly0 = p.y;
        if (p.x > lx1) lx1 = p.x;
        if (p.y > ly1) ly1 = p.y;
      }
      ctx.fillStyle = createAnimatedBoxGradient(
        ctx,
        lx0,
        ly0,
        Math.max(4, lx1 - lx0),
        Math.max(4, ly1 - ly0),
        el.animatedColor,
        timeSec
      );
    } else {
      ctx.fillStyle = el.fill;
    }
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i++) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (el.type === 'fill' || el.type === 'bitmap') {
    const cached = el.dataUrl ? bitmapCache.get(el.dataUrl) : undefined;
    if (cached && el.dataUrl) {
      const drawW = el.width ?? cached.width;
      const drawH = el.height ?? cached.height;
      const renderSrc = getHighQualityScaledBitmap(el.dataUrl, cached, drawW, drawH);
      ctx.save();
      ctx.globalAlpha = el.opacity;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(renderSrc, el.x, el.y, drawW, drawH);
      ctx.restore();
    }
    return;
  }

  if (el.type === 'erase-mask') {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    if (el.points && el.points.length > 2) {
      ctx.beginPath();
      ctx.moveTo(el.points[0].x, el.points[0].y);
      for (let i = 1; i < el.points.length; i++) {
        ctx.lineTo(el.points[i].x, el.points[i].y);
      }
      ctx.closePath();
      ctx.fill();
    } else if (el.dataUrl) {
      const cached = bitmapCache.get(el.dataUrl);
      if (cached) {
        ctx.drawImage(cached, el.x, el.y, el.width ?? cached.width, el.height ?? cached.height);
      }
    }
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalAlpha = el.opacity;
  const applyShapeGradient = (bx: number, by: number, bw: number, bh: number): string | CanvasGradient | null => {
    const stops = el.gradientStops;
    if (!stops || stops.length < 2) return null;
    const mode = el.gradientMode || 'linear';
    const wSafe = Math.max(2, bw);
    const hSafe = Math.max(2, bh);
    let grad: CanvasGradient;
    if (mode === 'radial') {
      grad = ctx.createRadialGradient(
        bx + wSafe * 0.5,
        by + hSafe * 0.5,
        0,
        bx + wSafe * 0.5,
        by + hSafe * 0.5,
        Math.max(wSafe, hSafe) * 0.6
      );
    } else {
      const ang = ((el.gradientAngle ?? 45) * Math.PI) / 180;
      const cx = bx + wSafe * 0.5;
      const cy = by + hSafe * 0.5;
      const half = Math.hypot(wSafe, hSafe) * 0.5;
      grad = ctx.createLinearGradient(
        cx - Math.cos(ang) * half,
        cy - Math.sin(ang) * half,
        cx + Math.cos(ang) * half,
        cy + Math.sin(ang) * half
      );
    }
    stops.forEach((col, i) => {
      grad.addColorStop(i / Math.max(1, stops.length - 1), col);
    });
    return grad;
  };
  let shapeGrad: string | CanvasGradient | null = null;
  if (el.animatedColor) {
    if (el.type === 'line') {
      const ex = el.endX ?? el.x;
      const ey = el.endY ?? el.y;
      const grad = ctx.createLinearGradient(el.x, el.y, Math.abs(ex - el.x) < 1 && Math.abs(ey - el.y) < 1 ? el.x + 2 : ex, ey);
      const samples = 10;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        grad.addColorStop(u, evaluateAnimatedColorAt(el.animatedColor, u, timeSec));
      }
      shapeGrad = grad;
    } else if (el.type === 'circle' || el.type === 'star') {
      const r = el.radius || (el.type === 'circle' ? 30 : 40);
      shapeGrad = createAnimatedBoxGradient(ctx, el.x - r, el.y - r, r * 2, r * 2, el.animatedColor, timeSec);
    } else if (el.type === 'rect') {
      shapeGrad = createAnimatedBoxGradient(ctx, el.x, el.y, el.width || 50, el.height || 50, el.animatedColor, timeSec);
    }
  } else {
    if (el.type === 'circle' || el.type === 'star') {
      const r = el.radius || (el.type === 'circle' ? 30 : 40);
      shapeGrad = applyShapeGradient(el.x - r, el.y - r, r * 2, r * 2);
    } else if (el.type === 'rect') {
      shapeGrad = applyShapeGradient(el.x, el.y, el.width || 50, el.height || 50);
    } else if (el.type === 'line') {
      const ex = el.endX ?? el.x;
      const ey = el.endY ?? el.y;
      shapeGrad = applyShapeGradient(Math.min(el.x, ex), Math.min(el.y, ey), Math.abs(ex - el.x), Math.abs(ey - el.y));
    }
  }
  ctx.fillStyle = el.fill !== 'transparent' && shapeGrad ? shapeGrad : el.fill;
  ctx.strokeStyle = shapeGrad || el.stroke;
  const animWidthScale = el.animatedColor
    ? computeAnimatedDynamicScale(el.animatedColor, 0.5, timeSec)
    : 1;
  ctx.lineWidth = el.strokeWidth * animWidthScale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.type === 'circle') {
    ctx.beginPath();
    ctx.arc(el.x, el.y, el.radius || 30, 0, Math.PI * 2);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  } else if (el.type === 'rect') {
    ctx.beginPath();
    ctx.rect(el.x, el.y, el.width || 50, el.height || 50);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  } else if (el.type === 'line') {
    ctx.beginPath();
    ctx.moveTo(el.x, el.y);
    ctx.lineTo(el.endX ?? el.x, el.endY ?? el.y);
    ctx.stroke();
  } else if (el.type === 'star') {
    const r = el.radius || 40;
    drawStarPath(ctx, el.x, el.y, 5, r, r * 0.45);
    if (el.fill !== 'transparent') ctx.fill();
    if (el.strokeWidth > 0) ctx.stroke();
  }

  ctx.restore();
}

let gradientStrokeScratchCanvas: HTMLCanvasElement | null = null;

function createAnimatedBoxGradient(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  animCfg: AnimatedColorConfig,
  timeSec: number
): CanvasGradient {
  const cfg = normalizeAnimatedColorConfig(animCfg);
  const wSafe = Math.max(4, bw);
  const hSafe = Math.max(4, bh);
  const grad = ctx.createLinearGradient(bx, by, bx + wSafe, by + hSafe);
  const samples = 10;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    grad.addColorStop(u, evaluateAnimatedColorAt(cfg, u, timeSec));
  }
  return grad;
}

function drawAnimatedColorStroke(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  timeSec: number
) {
  const pts = el.points;
  const rawAnim = el.animatedColor;
  if (!pts || pts.length === 0 || !rawAnim) return;
  const cfg = normalizeAnimatedColorConfig(rawAnim);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const cum: number[] = new Array(pts.length);
  cum[0] = 0;
  for (let i = 1; i < pts.length; i++) {
    cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const total = cum[pts.length - 1];

  const baseWidths =
    el.pointWidths && el.pointWidths.length === pts.length
      ? el.pointWidths
      : pts.map(() => el.strokeWidth);

  const effectiveWidths = cfg.dynamicPulse
    ? baseWidths.map((w, i) => {
        const u = total > 0.5 ? cum[i] / total : 0.5;
        return Math.max(1, w * computeAnimatedDynamicScale(cfg, u, timeSec));
      })
    : el.pointWidths;

  const maxPW =
    effectiveWidths && effectiveWidths.length > 0
      ? Math.max(...effectiveWidths)
      : el.strokeWidth * 1.25;
  const pad = Math.ceil(Math.max(16, maxPW * 2.5));
  const rx0 = Math.floor(minX - pad);
  const ry0 = Math.floor(minY - pad);
  const bw = Math.max(8, Math.min(2600, Math.ceil(maxX + pad) - rx0));
  const bh = Math.max(8, Math.min(2600, Math.ceil(maxY + pad) - ry0));

  if (!gradientStrokeScratchCanvas) {
    gradientStrokeScratchCanvas = document.createElement('canvas');
  }
  if (gradientStrokeScratchCanvas.width < bw || gradientStrokeScratchCanvas.height < bh) {
    gradientStrokeScratchCanvas.width = Math.max(gradientStrokeScratchCanvas.width, bw);
    gradientStrokeScratchCanvas.height = Math.max(gradientStrokeScratchCanvas.height, bh);
  }
  const offCtx = gradientStrokeScratchCanvas.getContext('2d');
  if (!offCtx) return;

  offCtx.save();
  offCtx.clearRect(0, 0, bw, bh);
  offCtx.beginPath();
  offCtx.rect(0, 0, bw, bh);
  offCtx.clip();

  offCtx.save();
  offCtx.translate(-rx0, -ry0);
  drawSmoothStroke(
    offCtx,
    pts,
    '#ffffff',
    cfg.dynamicPulse
      ? el.strokeWidth * computeAnimatedDynamicScale(cfg, 0.5, timeSec)
      : el.strokeWidth,
    1,
    el.brushStyle || 'gpen',
    false,
    el.taperStart ?? 1,
    el.taperEnd ?? 1,
    effectiveWidths,
    el.fill,
    true
  );
  offCtx.restore();

  offCtx.globalCompositeOperation = 'source-atop';
  if (total < 1 || pts.length < 2) {
    offCtx.fillStyle = evaluateAnimatedColorAt(cfg, 0.5, timeSec);
    offCtx.fillRect(0, 0, bw, bh);
  } else {
    offCtx.lineCap = 'round';
    offCtx.lineJoin = 'round';
    offCtx.lineWidth = Math.max(14, maxPW * 3.8);
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      if (segLen < 0.05) continue;
      const uStart = cum[i - 1] / total;
      const uEnd = cum[i] / total;
      const subSteps = Math.max(1, Math.min(28, Math.ceil(segLen / 12)));
      for (let s = 0; s < subSteps; s++) {
        const f0 = s / subSteps;
        const f1 = (s + 1) / subSteps;
        const sx0 = p0.x + (p1.x - p0.x) * f0 - rx0;
        const sy0 = p0.y + (p1.y - p0.y) * f0 - ry0;
        const sx1 = p0.x + (p1.x - p0.x) * f1 - rx0;
        const sy1 = p0.y + (p1.y - p0.y) * f1 - ry0;
        const u0 = uStart + (uEnd - uStart) * f0;
        const u1 = uStart + (uEnd - uStart) * f1;
        if (cfg.blend === 'crisp') {
          offCtx.strokeStyle = evaluateAnimatedColorAt(cfg, (u0 + u1) * 0.5, timeSec);
        } else {
          const c0 = evaluateAnimatedColorAt(cfg, u0, timeSec);
          const c1 = evaluateAnimatedColorAt(cfg, u1, timeSec);
          const segGrad = offCtx.createLinearGradient(sx0, sy0, sx1, sy1);
          segGrad.addColorStop(0, c0);
          segGrad.addColorStop(1, c1);
          offCtx.strokeStyle = segGrad;
        }
        offCtx.beginPath();
        offCtx.moveTo(sx0, sy0);
        offCtx.lineTo(sx1, sy1);
        offCtx.stroke();
      }
    }
  }
  offCtx.restore();

  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.drawImage(gradientStrokeScratchCanvas, 0, 0, bw, bh, rx0, ry0, bw, bh);
  ctx.restore();
}

function drawGradientSmoothStroke(ctx: CanvasRenderingContext2D, el: CanvasElement) {
  const pts = el.points;
  const stops = el.gradientStops;
  if (!pts || pts.length === 0 || !stops || stops.length < 2) return;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const maxPW = el.pointWidths && el.pointWidths.length > 0 ? Math.max(...el.pointWidths) : el.strokeWidth;
  const pad = Math.ceil(Math.max(14, maxPW * 2.4));
  const rx0 = Math.floor(minX - pad);
  const ry0 = Math.floor(minY - pad);
  const bw = Math.max(8, Math.min(2600, Math.ceil(maxX + pad) - rx0));
  const bh = Math.max(8, Math.min(2600, Math.ceil(maxY + pad) - ry0));

  if (!gradientStrokeScratchCanvas) {
    gradientStrokeScratchCanvas = document.createElement('canvas');
  }
  if (gradientStrokeScratchCanvas.width < bw || gradientStrokeScratchCanvas.height < bh) {
    gradientStrokeScratchCanvas.width = Math.max(gradientStrokeScratchCanvas.width, bw);
    gradientStrokeScratchCanvas.height = Math.max(gradientStrokeScratchCanvas.height, bh);
  }
  const offCtx = gradientStrokeScratchCanvas.getContext('2d');
  if (!offCtx) return;

  offCtx.save();
  offCtx.clearRect(0, 0, bw, bh);
  offCtx.beginPath();
  offCtx.rect(0, 0, bw, bh);
  offCtx.clip();

  offCtx.save();
  offCtx.translate(-rx0, -ry0);
  drawSmoothStroke(
    offCtx,
    pts,
    '#ffffff',
    el.strokeWidth,
    1,
    el.brushStyle || 'gpen',
    false,
    el.taperStart ?? 1,
    el.taperEnd ?? 1,
    el.pointWidths,
    el.fill,
    true
  );
  offCtx.restore();

  const mode = el.gradientMode || 'along-stroke';
  if (mode === 'along-stroke' && pts.length >= 2) {
    offCtx.globalCompositeOperation = 'source-atop';
    const cum: number[] = new Array(pts.length);
    cum[0] = 0;
    for (let i = 1; i < pts.length; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    const total = cum[pts.length - 1];
    if (total < 1) {
      offCtx.fillStyle = stops[0];
      offCtx.fillRect(0, 0, bw, bh);
    } else {
      offCtx.lineCap = 'round';
      offCtx.lineJoin = 'round';
      offCtx.lineWidth = Math.max(12, maxPW * 3.4);
      for (let i = 1; i < pts.length; i++) {
        const x0 = pts[i - 1].x - rx0;
        const y0 = pts[i - 1].y - ry0;
        const x1 = pts[i].x - rx0;
        const y1 = pts[i].y - ry0;
        if (Math.hypot(x1 - x0, y1 - y0) < 0.05) continue;
        const c0 = interpolateGradientStops(stops, cum[i - 1] / total);
        const c1 = interpolateGradientStops(stops, cum[i] / total);
        const segGrad = offCtx.createLinearGradient(x0, y0, x1, y1);
        segGrad.addColorStop(0, c0);
        segGrad.addColorStop(1, c1);
        offCtx.strokeStyle = segGrad;
        offCtx.beginPath();
        offCtx.moveTo(x0, y0);
        offCtx.lineTo(x1, y1);
        offCtx.stroke();
      }
    }
  } else if (mode === 'radial') {
    offCtx.globalCompositeOperation = 'source-in';
    const grad = offCtx.createRadialGradient(
      bw * 0.5,
      bh * 0.5,
      0,
      bw * 0.5,
      bh * 0.5,
      Math.max(bw, bh) * 0.58
    );
    stops.forEach((col, i) => grad.addColorStop(i / Math.max(1, stops.length - 1), col));
    offCtx.fillStyle = grad;
    offCtx.fillRect(0, 0, bw, bh);
  } else {
    offCtx.globalCompositeOperation = 'source-in';
    const ang = ((el.gradientAngle ?? 45) * Math.PI) / 180;
    const cx = bw * 0.5;
    const cy = bh * 0.5;
    const half = Math.hypot(bw, bh) * 0.5;
    const grad = offCtx.createLinearGradient(
      cx - Math.cos(ang) * half,
      cy - Math.sin(ang) * half,
      cx + Math.cos(ang) * half,
      cy + Math.sin(ang) * half
    );
    stops.forEach((col, i) => grad.addColorStop(i / Math.max(1, stops.length - 1), col));
    offCtx.fillStyle = grad;
    offCtx.fillRect(0, 0, bw, bh);
  }
  offCtx.restore();

  ctx.save();
  ctx.globalAlpha = el.opacity;
  ctx.drawImage(gradientStrokeScratchCanvas, 0, 0, bw, bh, rx0, ry0, bw, bh);
  ctx.restore();
}

let subLayerColorScratch: HTMLCanvasElement | null = null;
let subLayerLineScratch: HTMLCanvasElement | null = null;
let subLayerScratchBusy = false;

function getSubLayerScratchCanvas(
  kind: 'color' | 'line',
  width: number,
  height: number,
  isolated: boolean
): HTMLCanvasElement {
  if (isolated) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }
  let c = kind === 'color' ? subLayerColorScratch : subLayerLineScratch;
  if (!c) {
    c = document.createElement('canvas');
    if (kind === 'color') subLayerColorScratch = c;
    else subLayerLineScratch = c;
  }
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
  }
  return c;
}

export function renderOrderedLayerElements(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layer: Pick<LayerMeta, 'id' | 'lineArtVisible' | 'colorArtVisible'>,
  layerElements: CanvasElement[],
  showInvisibleStrokes = false,
  timeSec = 0,
  originX = 0,
  originY = 0
) {
  const showLine = layer.lineArtVisible !== false;
  const showColor = layer.colorArtVisible !== false;
  if (!showLine && !showColor) return;

  const filtered = filterLayerElementsBySubLayerVisibility(layer, layerElements);
  if (filtered.length === 0) return;

  if (!needsIsolatedSubLayerCompositing(filtered)) {
    for (let i = 0; i < filtered.length; i++) {
      drawElement(targetCtx, filtered[i], showInvisibleStrokes, false, timeSec);
    }
    return;
  }

  const useIsolated = subLayerScratchBusy;
  if (!useIsolated) subLayerScratchBusy = true;
  const colorCanvas = getSubLayerScratchCanvas('color', width, height, useIsolated);
  const lineCanvas = getSubLayerScratchCanvas('line', width, height, useIsolated);

  try {
    const colorCtx = colorCanvas.getContext('2d');
    const lineCtx = lineCanvas.getContext('2d');

    if (!colorCtx || !lineCtx) {
      for (const el of filtered) {
        drawElement(targetCtx, el, showInvisibleStrokes, false, timeSec);
      }
      return;
    }

    colorCtx.setTransform(1, 0, 0, 1, 0, 0);
    colorCtx.clearRect(0, 0, width, height);
    lineCtx.setTransform(1, 0, 0, 1, 0, 0);
    lineCtx.clearRect(0, 0, width, height);

    colorCtx.imageSmoothingEnabled = true;
    colorCtx.imageSmoothingQuality = 'high';
    lineCtx.imageSmoothingEnabled = true;
    lineCtx.imageSmoothingQuality = 'high';
    if (originX !== 0 || originY !== 0) {
      colorCtx.translate(-originX, -originY);
      lineCtx.translate(-originX, -originY);
    }

    for (let i = 0; i < filtered.length; i++) {
      const el = filtered[i];
      const effSub = resolveElementEffectiveSubLayer(el);
      if (effSub === 'all') {
        if (el.isEraser || el.type === 'erase-mask') {
          if (showColor) drawElement(colorCtx, el, showInvisibleStrokes, false, timeSec);
          if (showLine) drawElement(lineCtx, el, showInvisibleStrokes, false, timeSec);
        } else {
          if (showLine) drawElement(lineCtx, el, showInvisibleStrokes, false, timeSec);
        }
      } else if (effSub === 'color-art') {
        if (showColor) drawElement(colorCtx, el, showInvisibleStrokes, false, timeSec);
      } else {
        if (showLine) drawElement(lineCtx, el, showInvisibleStrokes, false, timeSec);
      }
    }

    if (showColor) targetCtx.drawImage(colorCanvas, originX, originY);
    if (showLine) targetCtx.drawImage(lineCanvas, originX, originY);
  } finally {
    if (useIsolated) {
      releaseCanvasBackingStore(colorCanvas);
      releaseCanvasBackingStore(lineCanvas);
    } else {
      subLayerScratchBusy = false;
    }
  }
}

let layerScratchCanvas: HTMLCanvasElement | null = null;
let expandedLayerScratchCanvas: HTMLCanvasElement | null = null;

function getScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!layerScratchCanvas) {
    layerScratchCanvas = document.createElement('canvas');
  }
  if (layerScratchCanvas.width !== width || layerScratchCanvas.height !== height) {
    layerScratchCanvas.width = width;
    layerScratchCanvas.height = height;
  }
  return layerScratchCanvas;
}

function getExpandedScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!expandedLayerScratchCanvas) {
    expandedLayerScratchCanvas = document.createElement('canvas');
  }
  if (expandedLayerScratchCanvas.width !== width || expandedLayerScratchCanvas.height !== height) {
    expandedLayerScratchCanvas.width = width;
    expandedLayerScratchCanvas.height = height;
  }
  return expandedLayerScratchCanvas;
}

export type MoveObjectHandle =
  | 'move'
  | 'rotate'
  | 'corner:0'
  | 'corner:1'
  | 'corner:2'
  | 'corner:3'
  | 'edge:0'
  | 'edge:1'
  | 'edge:2'
  | 'edge:3'
  | null;

export interface MoveObjectWorldGeometry {
  corners: [Point, Point, Point, Point];
  edgeMidpoints: [Point, Point, Point, Point];
  boxCenter: Point;
  pivot: Point;
  rotateHandle: Point;
}

export function getMoveObjectWorldGeometry(
  bounds: { x: number; y: number; width: number; height: number },
  canvasWidth: number,
  canvasHeight: number,
  evalTransform: { offsetX: number; offsetY: number; rotation: number; scale: number; scaleX?: number; scaleY?: number },
  customPivot?: Point,
  parentMatrix?: AttachmentAffine2D | null
): MoveObjectWorldGeometry {
  const cx = customPivot ? customPivot.x : canvasWidth / 2;
  const cy = customPivot ? customPivot.y : canvasHeight / 2;
  const sx = (evalTransform.scale || 1) * (evalTransform.scaleX ?? 1);
  const sy = (evalTransform.scale || 1) * (evalTransform.scaleY ?? 1);
  const rad = ((evalTransform.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const useParent = Boolean(parentMatrix && !isAttachmentMatrixIdentity(parentMatrix));

  const mapPt = (px: number, py: number): Point => {
    const lx = (px - cx) * sx;
    const ly = (py - cy) * sy;
    const localPt = {
      x: cx + evalTransform.offsetX + lx * cos - ly * sin,
      y: cy + evalTransform.offsetY + lx * sin + ly * cos,
    };
    return useParent && parentMatrix ? applyAffine(parentMatrix, localPt.x, localPt.y) : localPt;
  };

  const corners: [Point, Point, Point, Point] = [
    mapPt(bounds.x, bounds.y),
    mapPt(bounds.x + bounds.width, bounds.y),
    mapPt(bounds.x + bounds.width, bounds.y + bounds.height),
    mapPt(bounds.x, bounds.y + bounds.height),
  ];

  const edgeMidpoints: [Point, Point, Point, Point] = [
    { x: (corners[0].x + corners[1].x) / 2, y: (corners[0].y + corners[1].y) / 2 },
    { x: (corners[1].x + corners[2].x) / 2, y: (corners[1].y + corners[2].y) / 2 },
    { x: (corners[2].x + corners[3].x) / 2, y: (corners[2].y + corners[3].y) / 2 },
    { x: (corners[3].x + corners[0].x) / 2, y: (corners[3].y + corners[0].y) / 2 },
  ];

  const boxCenter = {
    x: (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4,
    y: (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4,
  };
  const localPivot = { x: cx + evalTransform.offsetX, y: cy + evalTransform.offsetY };
  const pivot =
    useParent && parentMatrix
      ? applyAffine(parentMatrix, localPivot.x, localPivot.y)
      : localPivot;

  const topMid = edgeMidpoints[0];
  const botMid = edgeMidpoints[2];
  const vx = topMid.x - botMid.x;
  const vy = topMid.y - botMid.y;
  const len = Math.hypot(vx, vy);
  const ux = len > 1e-3 ? vx / len : sin;
  const uy = len > 1e-3 ? vy / len : -cos;
  const stalk = Math.max(32, canvasWidth * 0.045);
  const rotateHandle = {
    x: topMid.x + ux * stalk,
    y: topMid.y + uy * stalk,
  };

  return { corners, edgeMidpoints, boxCenter, pivot, rotateHandle };
}

export function hasAnyActiveLayerTransform(lt?: LayerLiveTransform | null): boolean {
  if (!lt) return false;
  return (
    Math.abs(lt.offsetX) > 0.01 ||
    Math.abs(lt.offsetY) > 0.01 ||
    Math.abs(lt.rotation) > 0.01 ||
    Math.abs((lt.scale || 1) - 1) > 0.005 ||
    Math.abs((lt.scaleX ?? 1) - 1) > 0.005 ||
    Math.abs((lt.scaleY ?? 1) - 1) > 0.005 ||
    (Boolean(lt.motionLoop?.enabled) && lt.motionLoop.mode !== 'none')
  );
}

export function evaluateLayerLiveTransform(
  lt: LayerLiveTransform | undefined | null,
  timeSec: number
): { offsetX: number; offsetY: number; rotation: number; scale: number; scaleX: number; scaleY: number } {
  if (!lt) {
    return { offsetX: 0, offsetY: 0, rotation: 0, scale: 1, scaleX: 1, scaleY: 1 };
  }
  let offsetX = lt.offsetX || 0;
  let offsetY = lt.offsetY || 0;
  let rotation = lt.rotation || 0;
  const scale = Math.max(0.08, lt.scale || 1);
  const scaleX = Math.max(0.08, lt.scaleX ?? 1);
  const scaleY = Math.max(0.08, lt.scaleY ?? 1);

  if (lt.motionLoop?.enabled && lt.motionLoop.mode !== 'none') {
    const spd = Math.max(0.15, lt.motionLoop.speed || 1);
    const t = timeSec * spd * 2.6;
    const ax = lt.motionLoop.amplitudeX ?? 32;
    const ay = lt.motionLoop.amplitudeY ?? 36;
    const rotAmt = lt.motionLoop.rotateAngle ?? 18;
    switch (lt.motionLoop.mode) {
      case 'vertical':
        offsetY += Math.sin(t) * ay;
        break;
      case 'horizontal':
        offsetX += Math.sin(t) * ax;
        break;
      case 'circle':
        offsetX += Math.cos(t) * ax;
        offsetY += Math.sin(t) * ay;
        break;
      case 'figure8':
        offsetX += Math.sin(t) * ax;
        offsetY += Math.sin(t * 2) * (ay * 0.68);
        break;
      case 'rotate':
        rotation += (timeSec * spd * 110) % 360;
        break;
      case 'swing':
        rotation += Math.sin(t) * rotAmt;
        break;
      case 'custom-path': {
        const res = evaluateCustomPathMotion(
          lt.motionLoop.customPath,
          timeSec,
          spd,
          lt.motionLoop.pingPong,
          lt.motionLoop.autoRotate
        );
        offsetX += res.offsetX;
        offsetY += res.offsetY;
        rotation += res.rotationDeg;
        break;
      }
    }
  }

  return { offsetX, offsetY, rotation, scale, scaleX, scaleY };
}

export function computeLayerElementsBounds(
  width: number,
  height: number,
  layerEls: CanvasElement[]
): { x: number; y: number; width: number; height: number } | null {
  if (layerEls.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of layerEls) {
    if (el.isEraser || el.type === 'erase-mask') continue;
    const pad = Math.max(4, (el.strokeWidth || 4) * 0.6);
    if (el.points && el.points.length > 0) {
      for (const p of el.points) {
        if (p.x - pad < minX) minX = p.x - pad;
        if (p.x + pad > maxX) maxX = p.x + pad;
        if (p.y - pad < minY) minY = p.y - pad;
        if (p.y + pad > maxY) maxY = p.y + pad;
      }
    } else if (el.type === 'circle' || el.type === 'star') {
      const r = (el.radius || 30) + pad;
      minX = Math.min(minX, el.x - r);
      maxX = Math.max(maxX, el.x + r);
      minY = Math.min(minY, el.y - r);
      maxY = Math.max(maxY, el.y + r);
    } else if (el.type === 'line') {
      const ex = el.endX ?? el.x;
      const ey = el.endY ?? el.y;
      minX = Math.min(minX, el.x - pad, ex - pad);
      maxX = Math.max(maxX, el.x + pad, ex + pad);
      minY = Math.min(minY, el.y - pad, ey - pad);
      maxY = Math.max(maxY, el.y + pad, ey + pad);
    } else {
      const w = el.width || 60;
      const h = el.height || 60;
      minX = Math.min(minX, el.x - pad);
      maxX = Math.max(maxX, el.x + w + pad);
      minY = Math.min(minY, el.y - pad);
      maxY = Math.max(maxY, el.y + h + pad);
    }
  }

  if (!isFinite(minX) || !isFinite(minY)) {
    return { x: width * 0.25, y: height * 0.25, width: width * 0.5, height: height * 0.5 };
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(16, maxX - minX),
    height: Math.max(16, maxY - minY),
  };
}

export type Affine2D = [number, number, number, number, number, number];

export function mulAffine2D(m1: Affine2D, m2: Affine2D): Affine2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

export function applyAffine2DPoint(m: Affine2D, x: number, y: number): Point {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

export function invertAffine2D(m: Affine2D): Affine2D {
  const det = m[0] * m[3] - m[1] * m[2];
  if (Math.abs(det) < 1e-8) return [1, 0, 0, 1, 0, 0];
  const inv = 1 / det;
  return [
    m[3] * inv,
    -m[1] * inv,
    -m[2] * inv,
    m[0] * inv,
    (m[2] * m[5] - m[3] * m[4]) * inv,
    (m[1] * m[4] - m[0] * m[5]) * inv,
  ];
}

export function getEffectiveLayerPeg(
  layer: LayerMeta,
  framePegPoses?: Record<string, FramePegPose> | null
): LayerPegTransform {
  const base = layer.peg;
  const pose = framePegPoses?.[layer.id];
  return {
    parentLayerId: base?.parentLayerId ?? null,
    pivotX: base?.pivotX,
    pivotY: base?.pivotY,
    offsetX: pose ? pose.offsetX : (base?.offsetX ?? 0),
    offsetY: pose ? pose.offsetY : (base?.offsetY ?? 0),
    rotation: pose ? pose.rotation : (base?.rotation ?? 0),
    scaleX: pose ? pose.scaleX : (base?.scaleX ?? 1),
    scaleY: pose ? pose.scaleY : (base?.scaleY ?? 1),
  };
}

export function getLayerPegChain(layerId: string, layers: LayerMeta[]): LayerMeta[] {
  const map = new Map<string, LayerMeta>();
  for (const l of layers) map.set(l.id, l);
  const chainRev: LayerMeta[] = [];
  const visited = new Set<string>();
  let curr = map.get(layerId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chainRev.push(curr);
    const parentId = curr.peg?.parentLayerId;
    curr = parentId ? map.get(parentId) : undefined;
  }
  return chainRev.reverse();
}

export function getLayerDefaultPivot(
  width: number,
  height: number,
  _elements?: CanvasElement[],
  _layerId?: string
): Point {
  return { x: width / 2, y: height / 2 };
}

export function makeLocalPegMatrix(peg: LayerPegTransform, pivot: Point): Affine2D {
  const rad = (peg.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const sx = peg.scaleX || 1;
  const sy = peg.scaleY || 1;
  const a = cos * sx;
  const b = sin * sx;
  const c = -sin * sy;
  const d = cos * sy;
  const tx = pivot.x + peg.offsetX;
  const ty = pivot.y + peg.offsetY;
  return [
    a,
    b,
    c,
    d,
    tx - (a * pivot.x + c * pivot.y),
    ty - (b * pivot.x + d * pivot.y),
  ];
}

export function getLayerWorldPegInfo(
  layerId: string,
  layers: LayerMeta[],
  elements: CanvasElement[],
  width: number,
  height: number,
  framePegPoses?: Record<string, FramePegPose> | null
): {
  matrix: Affine2D;
  parentMatrix: Affine2D;
  localPivot: Point;
  worldPivot: Point;
  rotHandleWorld: Point;
  hasTransform: boolean;
} {
  const chain = getLayerPegChain(layerId, layers);
  let parentMatrix: Affine2D = [1, 0, 0, 1, 0, 0];
  let matrix: Affine2D = [1, 0, 0, 1, 0, 0];
  let hasTransform = false;
  let localPivot: Point = getLayerDefaultPivot(width, height, elements, layerId);

  for (let i = 0; i < chain.length; i++) {
    const l = chain[i];
    const eff = getEffectiveLayerPeg(l, framePegPoses);
    const defPivot = getLayerDefaultPivot(width, height, elements, l.id);
    const piv: Point = {
      x: eff.pivotX ?? defPivot.x,
      y: eff.pivotY ?? defPivot.y,
    };
    if (i === chain.length - 1) {
      localPivot = piv;
      parentMatrix = matrix;
    }
    const isNonIdentity =
      Math.abs(eff.offsetX) > 0.01 ||
      Math.abs(eff.offsetY) > 0.01 ||
      Math.abs(eff.rotation) > 0.01 ||
      Math.abs(eff.scaleX - 1) > 0.002 ||
      Math.abs(eff.scaleY - 1) > 0.002;
    if (isNonIdentity) {
      hasTransform = true;
      matrix = mulAffine2D(matrix, makeLocalPegMatrix(eff, piv));
    }
  }

  const worldPivot = applyAffine2DPoint(matrix, localPivot.x, localPivot.y);
  const handleDist = Math.max(54, width / 14);
  // Rotate stem point above pivot in local layer space so handle rotates with the peg
  const rotHandleWorld = applyAffine2DPoint(matrix, localPivot.x, localPivot.y - handleDist);

  return {
    matrix,
    parentMatrix,
    localPivot,
    worldPivot,
    rotHandleWorld,
    hasTransform,
  };
}

export function renderSingleFrameLayers(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: LayerMeta[],
  elements: CanvasElement[],
  tintColor?: string,
  extraAlpha = 1,
  puppetOverride?: {
    mesh?: PuppetMeshData | null;
    meshes?: PuppetMeshData[] | null;
    bones: BoneNode[];
    falloffPad?: number;
    falloffPower?: number;
  } | null,
  transformOverride?: TransformSession | null,
  smartLightOverride?: SmartLightSession | null,
  effectsOverride?: EffectsSession | null,
  autoFillOverride?: AutoFillSession | null,
  meshWarpOverride?: MeshWarpSession | null,
  liquifyOverride?: LiquifySession | null,
  smudgeOverride?: SmudgeSession | null,
  cloneOverride?: CloneSession | null,
  colorAdjustOverride?: ColorAdjustSession | null,
  celShadeOverride?: CelShadeSession | null,
  liveTimeSec = 0,
  liveFast = true,
  ephemeralElements?: CanvasElement[],
  modernLayerOverride?: { layerId: string; canvas: HTMLCanvasElement } | null,
  rotate3D2DOverride?: Rotate3D2DSession | null,
  curveDeformerOverride?: CurveDeformerSession | null,
  envelopeDeformerOverride?: EnvelopeDeformerSession | null,
  compositorNodes?: CompositorNode[],
  multiplaneCamera?: MultiplaneCameraConfig | null,
  showInvisibleStrokes = false,
  framePegPoses?: Record<string, FramePegPose> | null,
  frameRigBones?: BoneNode[] | null,
  frameRigLayerIds?: string[] | null,
  frameLiveEffectsByLayer?: Record<string, LayerEffectsConfig | null> | null,
  frameRigCutLinesByLayer?: Record<string, MeshCutLine[]> | null,
  allFrames?: Frame[] | null,
  currentFrameIndex?: number,
  frameTransformDeltas?: Record<string, FrameTransformDeltaEntry> | null
) {
  const scratch = getScratchCanvas(width, height);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) return;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';

  const activeFrameRigLayerIds =
    frameRigBones && frameRigBones.length > 0 && hasMovedBones(frameRigBones)
      ? new Set<string>([
          ...(frameRigLayerIds || []),
          ...frameRigBones.map((b) => b.layerId).filter((id): id is string => Boolean(id)),
        ])
      : null;

  const activeRigContext: LayerRigContext | null = (() => {
    if (puppetOverride && puppetOverride.bones && hasMovedBones(puppetOverride.bones)) {
      const ids = new Set<string>();
      if (puppetOverride.meshes) {
        for (const m of puppetOverride.meshes) ids.add(m.layerId);
      }
      if (puppetOverride.mesh) ids.add(puppetOverride.mesh.layerId);
      if (ids.size > 0) {
        const cuts: Record<string, MeshCutLine[]> = { ...(frameRigCutLinesByLayer || {}) };
        if (puppetOverride.meshes) {
          for (const m of puppetOverride.meshes) {
            if (m.cutLines && m.cutLines.length > 0) cuts[m.layerId] = m.cutLines;
          }
        }
        if (puppetOverride.mesh?.cutLines && puppetOverride.mesh.cutLines.length > 0) {
          cuts[puppetOverride.mesh.layerId] = puppetOverride.mesh.cutLines;
        }
        return {
          bones: puppetOverride.bones,
          deformedLayerIds: ids,
          cutLinesByLayer: cuts,
          falloffPad: puppetOverride.falloffPad ?? 12,
          falloffPower: puppetOverride.falloffPower ?? 2.8,
        };
      }
    }
    if (
      frameRigBones &&
      frameRigBones.length > 0 &&
      hasMovedBones(frameRigBones) &&
      activeFrameRigLayerIds
    ) {
      return {
        bones: frameRigBones,
        deformedLayerIds: activeFrameRigLayerIds,
        cutLinesByLayer: frameRigCutLinesByLayer ?? null,
        falloffPad: 12,
        falloffPower: 2.8,
      };
    }
    return null;
  })();

  const filterLayerElements = (layer: LayerMeta, list: CanvasElement[]) =>
    filterLayerElementsBySubLayerVisibility(layer, list);

  for (const layer of layers) {
    if (!layer.visible) continue;

    let layerElsForBounds: CanvasElement[] | null = null;
    let isDeformModal = false;

    const matchedPuppetMesh =
      puppetOverride
        ? (puppetOverride.meshes?.find((m) => m.layerId === layer.id) ??
            (puppetOverride.mesh && puppetOverride.mesh.layerId === layer.id
              ? puppetOverride.mesh
              : null))
        : null;

    if (matchedPuppetMesh && puppetOverride) {
      isDeformModal = true;
      sCtx.clearRect(0, 0, width, height);
      renderDeformedPuppet(
        sCtx,
        matchedPuppetMesh,
        puppetOverride.bones,
        puppetOverride.falloffPad,
        puppetOverride.falloffPower
      );
    } else if (meshWarpOverride && meshWarpOverride.layerId === layer.id) {
      isDeformModal = true;
      sCtx.clearRect(0, 0, width, height);
      if (meshWarpOverride.hadSelection && meshWarpOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el, showInvisibleStrokes);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, meshWarpOverride.selection));
      }
      renderMeshWarpPreview(sCtx, meshWarpOverride);
    } else if (curveDeformerOverride && curveDeformerOverride.layerId === layer.id) {
      isDeformModal = true;
      sCtx.clearRect(0, 0, width, height);
      if (curveDeformerOverride.hadSelection && curveDeformerOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) drawElement(sCtx, el, showInvisibleStrokes);
        drawElement(sCtx, createEraseMaskElement(layer.id, curveDeformerOverride.selection));
      }
      renderCurveDeformerPreview(sCtx, curveDeformerOverride);
    } else if (envelopeDeformerOverride && envelopeDeformerOverride.layerId === layer.id) {
      isDeformModal = true;
      sCtx.clearRect(0, 0, width, height);
      if (envelopeDeformerOverride.hadSelection && envelopeDeformerOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) drawElement(sCtx, el, showInvisibleStrokes);
        drawElement(sCtx, createEraseMaskElement(layer.id, envelopeDeformerOverride.selection));
      }
      renderEnvelopeDeformerPreview(sCtx, envelopeDeformerOverride);
    } else if (transformOverride && transformOverride.layerId === layer.id) {
      isDeformModal = true;
      if (!transformOverride.hadSelection && !tintColor && (!compositorNodes || compositorNodes.length === 0)) {
        const mpPrefix =
          multiplaneCamera && multiplaneCamera.enabled
            ? computeMultiplaneLayerTransform(layer.zDepth ?? 0, multiplaneCamera)
            : null;
        const parentMat = computeLayerParentTransformMatrix({
          layerId: layer.id,
          layers,
          elements,
          width,
          height,
          framePegPoses,
          liveTimeSec,
          allFrames,
          currentFrameIndex,
          evaluateLiveTransform: evaluateLayerLiveTransform,
          transformOverride,
          frameTransformDeltas,
          multiplanePrefix: mpPrefix,
          rigContext: activeRigContext,
        });
        targetCtx.save();
        targetCtx.globalAlpha = layer.opacity * extraAlpha;
        if (layer.blendMode && layer.blendMode !== 'source-over') {
          targetCtx.globalCompositeOperation = layer.blendMode;
        }
        if (!isAttachmentMatrixIdentity(parentMat)) {
          targetCtx.transform(
            parentMat[0],
            parentMat[1],
            parentMat[2],
            parentMat[3],
            parentMat[4],
            parentMat[5]
          );
        }
        renderTransformPreview(targetCtx, transformOverride);
        targetCtx.restore();
        continue;
      }
      sCtx.clearRect(0, 0, width, height);
      if (transformOverride.hadSelection && transformOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el, showInvisibleStrokes);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, transformOverride.selection));
      }
      renderTransformPreview(sCtx, transformOverride);
    } else if (rotate3D2DOverride && rotate3D2DOverride.layerId === layer.id) {
      isDeformModal = true;
      sCtx.clearRect(0, 0, width, height);
      if (rotate3D2DOverride.hadSelection && rotate3D2DOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el, showInvisibleStrokes);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, rotate3D2DOverride.selection));
      }
      renderRotate3D2DPreview(sCtx, rotate3D2DOverride);
    } else if (smartLightOverride && smartLightOverride.analysis.layerId === layer.id) {
      const a = smartLightOverride.analysis;
      sCtx.clearRect(0, 0, width, height);
      if (a.hadSelection && a.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el, showInvisibleStrokes);
        }
        drawElement(sCtx, createEraseMaskElement(layer.id, a.selection));
      }
      sCtx.drawImage(a.outputCanvas, a.bounds.x, a.bounds.y);
    } else if (effectsOverride && effectsOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      if (effectsOverride.hadSelection && effectsOverride.selection) {
        const layerEls = elements.filter((el) => el.layerId === layer.id);
        for (const el of layerEls) {
          drawElement(sCtx, el, showInvisibleStrokes);
        }
        drawElement(
          sCtx,
          createEraseMaskElement(layer.id, effectsOverride.selection)
        );
      }
      sCtx.drawImage(
        effectsOverride.outputCanvas,
        effectsOverride.paddedBounds.x,
        effectsOverride.paddedBounds.y
      );
      layerElsForBounds = elements.filter((el) => el.layerId === layer.id);
    } else if (autoFillOverride && autoFillOverride.layerId === layer.id) {
      const layerEls = elements.filter((el) => el.layerId === layer.id);
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(autoFillOverride.previewCanvas, 0, 0);
      for (const el of layerEls) {
        drawElement(sCtx, el, showInvisibleStrokes);
      }
    } else if (liquifyOverride && liquifyOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(liquifyOverride.workCanvas, 0, 0);
    } else if (smudgeOverride && smudgeOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(smudgeOverride.workCanvas, 0, 0);
    } else if (cloneOverride && cloneOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(cloneOverride.workCanvas, 0, 0);
    } else if (colorAdjustOverride && colorAdjustOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(colorAdjustOverride.outputCanvas, 0, 0);
    } else if (celShadeOverride && celShadeOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(celShadeOverride.outputCanvas, 0, 0);
    } else if (modernLayerOverride && modernLayerOverride.layerId === layer.id) {
      sCtx.clearRect(0, 0, width, height);
      sCtx.drawImage(modernLayerOverride.canvas, 0, 0);
    } else {
      const effectiveLayerRes = getEffectiveLayerElementsForFrame(
        layer,
        elements,
        allFrames,
        currentFrameIndex
      );
      const sourceElementsForLayer = effectiveLayerRes.elements;
      const isHeldFromOtherFrame = effectiveLayerRes.isHeldFromOtherFrame;
      const layerEls = filterLayerElements(layer, sourceElementsForLayer);
      const ephemEls = ephemeralElements
        ? filterLayerElements(layer, ephemeralElements)
        : [];
      if (layerEls.length === 0 && ephemEls.length === 0) continue;
      layerElsForBounds = ephemEls.length > 0 ? [...layerEls, ...ephemEls] : layerEls;

      sCtx.clearRect(0, 0, width, height);
      const effectiveLiveEffects = getFrameLayerLiveEffects(layer, frameLiveEffectsByLayer);
      if (effectiveLiveEffects && hasAnyEnabledEffect(effectiveLiveEffects)) {
        const liveOut = getLiveLayerEffectsOutput(
          width,
          height,
          layer.id,
          layerElsForBounds,
          effectiveLiveEffects,
          liveTimeSec,
          liveFast
        );
        if (liveOut) {
          sCtx.drawImage(liveOut.canvas, liveOut.paddedBounds.x, liveOut.paddedBounds.y);
        } else {
          renderOrderedLayerElements(
            sCtx,
            width,
            height,
            layer,
            layerElsForBounds,
            showInvisibleStrokes,
            liveTimeSec
          );
        }
      } else {
        const cacheKey = `${layer.id}:${width}x${height}:${showInvisibleStrokes ? 1 : 0}:${
          layer.lineArtVisible === false ? 0 : 1
        }:${layer.colorArtVisible === false ? 0 : 1}`;
        const shouldRenderFrameRig =
          Boolean(
            activeFrameRigLayerIds &&
              frameRigBones &&
              activeFrameRigLayerIds.has(layer.id) &&
              layerEls.length > 0
          );

        const hasAnyTransformForExpand =
          !isDeformModal &&
          !shouldRenderFrameRig &&
          !tintColor &&
          (!compositorNodes || compositorNodes.length === 0) &&
          (Boolean(layer.attachment?.enabled && layer.attachment.targetLayerId) ||
            Boolean(multiplaneCamera?.enabled) ||
            hasAnyActiveLayerTransform(layer.liveTransform) ||
            getLayerWorldPegInfo(layer.id, layers, elements, width, height, framePegPoses)
              .hasTransform);

        if (hasAnyTransformForExpand) {
          const mpPrefix =
            multiplaneCamera && multiplaneCamera.enabled
              ? computeMultiplaneLayerTransform(layer.zDepth ?? 0, multiplaneCamera)
              : null;
          const layerRenderMat = computeLayerRenderTransformMatrix({
            layerId: layer.id,
            layers,
            elements,
            width,
            height,
            framePegPoses,
            liveTimeSec,
            allFrames,
            currentFrameIndex,
            evaluateLiveTransform: evaluateLayerLiveTransform,
            transformOverride,
            frameTransformDeltas,
            multiplanePrefix: mpPrefix,
            rigContext: activeRigContext,
          });
          const sb = computeLayerScratchBounds(width, height, layerRenderMat);
          if (sb.isExpanded) {
            const expCanvas = getExpandedScratchCanvas(sb.width, sb.height);
            const expCtx = expCanvas.getContext('2d');
            if (expCtx) {
              expCtx.setTransform(1, 0, 0, 1, 0, 0);
              expCtx.clearRect(0, 0, sb.width, sb.height);
              expCtx.imageSmoothingEnabled = true;
              expCtx.imageSmoothingQuality = 'high';
              expCtx.save();
              expCtx.translate(-sb.x, -sb.y);
              const combineSub =
                !layer.alphaLock &&
                ephemEls.length > 0 &&
                (needsIsolatedSubLayerCompositing(layerEls) ||
                  needsIsolatedSubLayerCompositing(ephemEls));
              if (combineSub) {
                renderOrderedLayerElements(
                  expCtx,
                  sb.width,
                  sb.height,
                  layer,
                  [...layerEls, ...ephemEls],
                  showInvisibleStrokes,
                  liveTimeSec,
                  sb.x,
                  sb.y
                );
              } else {
                renderOrderedLayerElements(
                  expCtx,
                  sb.width,
                  sb.height,
                  layer,
                  layerEls,
                  showInvisibleStrokes,
                  liveTimeSec,
                  sb.x,
                  sb.y
                );
                for (const el of ephemEls) {
                  if (layer.alphaLock && layerEls.length > 0 && !el.isInvisibleStroke) {
                    const { compositeOperation, preserveComposite } = resolveAlphaLockDrawParams(
                      el,
                      true
                    );
                    expCtx.save();
                    expCtx.globalCompositeOperation = compositeOperation;
                    drawElement(expCtx, el, showInvisibleStrokes, preserveComposite, liveTimeSec);
                    expCtx.restore();
                  } else {
                    drawElement(expCtx, el, showInvisibleStrokes, false, liveTimeSec);
                  }
                }
              }
              expCtx.restore();

              targetCtx.save();
              targetCtx.globalAlpha = layer.opacity * extraAlpha;
              if (layer.blendMode && layer.blendMode !== 'source-over') {
                targetCtx.globalCompositeOperation = layer.blendMode;
              }
              if (multiplaneCamera && multiplaneCamera.enabled) {
                const mp = computeMultiplaneLayerTransform(layer.zDepth ?? 0, multiplaneCamera);
                if (mp.dofBlurPx > 0.4 && liveFast !== true) {
                  targetCtx.filter = `blur(${mp.dofBlurPx.toFixed(1)}px)`;
                } else if (mp.dofBlurPx > 0.6) {
                  targetCtx.filter = `blur(${Math.min(8, mp.dofBlurPx).toFixed(1)}px)`;
                }
              }
              targetCtx.transform(
                layerRenderMat[0],
                layerRenderMat[1],
                layerRenderMat[2],
                layerRenderMat[3],
                layerRenderMat[4],
                layerRenderMat[5]
              );
              targetCtx.drawImage(expCanvas, sb.x, sb.y);
              targetCtx.filter = 'none';
              targetCtx.restore();
              continue;
            }
          }
        }

        const canRenderCombinedSubLayers =
          !shouldRenderFrameRig &&
          !layer.alphaLock &&
          ephemEls.length > 0 &&
          (needsIsolatedSubLayerCompositing(layerEls) ||
            needsIsolatedSubLayerCompositing(ephemEls));

        if (canRenderCombinedSubLayers) {
          renderOrderedLayerElements(
            sCtx,
            width,
            height,
            layer,
            [...layerEls, ...ephemEls],
            showInvisibleStrokes,
            liveTimeSec
          );
        } else {
          if (shouldRenderFrameRig && frameRigBones) {
            const rigMesh = getCachedElementLayerPuppetMesh(
              elements,
              layer.id,
              cacheKey,
              layerEls,
              width,
              height,
              showInvisibleStrokes,
              frameRigCutLinesByLayer?.[layer.id]
            );
            if (rigMesh) {
              renderDeformedPuppet(sCtx, rigMesh, frameRigBones);
            } else {
              renderOrderedLayerElements(
                sCtx,
                width,
                height,
                layer,
                layerEls,
                showInvisibleStrokes,
                liveTimeSec
              );
            }
          } else {
            const hasAnimatedEls = layerEls.some((el) => Boolean(el.animatedColor));
            const skipLayerCache = hasAnimatedEls || isHeldFromOtherFrame;
            const bSig = skipLayerCache ? null : getLayerBitmapReadinessSig(layerEls);
            const layerContentKey =
              !skipLayerCache && bSig !== null
                ? computeLayerContentSignature(cacheKey, layerEls, (u) => bitmapCache.has(u))
                : '';
            const cached =
              !skipLayerCache && bSig !== null ? committedLayerCache.get(layerContentKey) : undefined;
            if (
              !skipLayerCache &&
              cached &&
              bSig !== null &&
              cached.bitmapSig === bSig &&
              cached.width === width &&
              cached.height === height
            ) {
              sCtx.drawImage(cached.canvas, 0, 0);
            } else {
              renderOrderedLayerElements(
                sCtx,
                width,
                height,
                layer,
                layerEls,
                showInvisibleStrokes,
                liveTimeSec
              );
              if (!skipLayerCache && bSig !== null && layerEls.length > 0) {
                const cCanvas = document.createElement('canvas');
                cCanvas.width = width;
                cCanvas.height = height;
                const cCtx = cCanvas.getContext('2d');
                if (cCtx) {
                  cCtx.drawImage(scratch, 0, 0);
                  committedLayerCache.set(layerContentKey, {
                    bitmapSig: bSig,
                    width,
                    height,
                    canvas: cCanvas,
                  });
                } else {
                  releaseCanvasBackingStore(cCanvas);
                }
              }
            }
          }
          for (const el of ephemEls) {
            if (layer.alphaLock && layerEls.length > 0 && !el.isInvisibleStroke) {
              const { compositeOperation, preserveComposite } = resolveAlphaLockDrawParams(el, true);
              sCtx.save();
              sCtx.globalCompositeOperation = compositeOperation;
              drawElement(sCtx, el, showInvisibleStrokes, preserveComposite, liveTimeSec);
              sCtx.restore();
            } else {
              drawElement(sCtx, el, showInvisibleStrokes, false, liveTimeSec);
            }
          }
        }
      }
    }

    if (!tintColor && compositorNodes && compositorNodes.length > 0) {
      applyCompositorNodesToLayerCanvas(
        scratch,
        layer.id,
        width,
        height,
        layers,
        elements,
        compositorNodes
      );
    }

    if (tintColor) {
      sCtx.save();
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = tintColor;
      sCtx.fillRect(0, 0, width, height);
      sCtx.restore();
    }

    targetCtx.save();
    targetCtx.globalAlpha = layer.opacity * extraAlpha;
    if (!tintColor && layer.blendMode && layer.blendMode !== 'source-over') {
      targetCtx.globalCompositeOperation = layer.blendMode;
    }

    if (!tintColor && multiplaneCamera && multiplaneCamera.enabled) {
      const mp = computeMultiplaneLayerTransform(layer.zDepth ?? 0, multiplaneCamera);
      targetCtx.translate(width / 2 + mp.offsetX, height / 2 + mp.offsetY);
      targetCtx.scale(mp.scale, mp.scale);
      targetCtx.translate(-width / 2, -height / 2);
      if (mp.dofBlurPx > 0.4 && liveFast !== true) {
        targetCtx.filter = `blur(${mp.dofBlurPx.toFixed(1)}px)`;
      } else if (mp.dofBlurPx > 0.6) {
        targetCtx.filter = `blur(${Math.min(8, mp.dofBlurPx).toFixed(1)}px)`;
      }
    }

    if (layer.attachment?.enabled && layer.attachment.targetLayerId) {
      const resolvedFrameDeltas =
        frameTransformDeltas ??
        (allFrames && typeof currentFrameIndex === 'number'
          ? allFrames[currentFrameIndex]?.frameTransformDeltaByLayer
          : null);
      const attachInfo = computeLayerAttachmentMatrix(
        layer,
        layers,
        elements,
        width,
        height,
        framePegPoses,
        liveTimeSec,
        allFrames,
        currentFrameIndex ?? 0,
        evaluateLayerLiveTransform,
        transformOverride,
        resolvedFrameDeltas,
        activeRigContext
      );
      if (attachInfo.hasTransform) {
        const am = attachInfo.matrix;
        targetCtx.transform(am[0], am[1], am[2], am[3], am[4], am[5]);
      }
    }

    {
      const pegInfo = getLayerWorldPegInfo(
        layer.id,
        layers,
        elements,
        width,
        height,
        framePegPoses
      );
      if (pegInfo.hasTransform) {
        const m = pegInfo.matrix;
        targetCtx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      }
    }

    if (!isDeformModal && hasAnyActiveLayerTransform(layer.liveTransform)) {
      const customPivot =
        layer.liveTransform?.motionLoop?.mode === 'custom-path'
          ? layer.liveTransform.motionLoop.customPathPivot
          : undefined;
      const cx = customPivot ? customPivot.x : width / 2;
      const cy = customPivot ? customPivot.y : height / 2;
      const evalT = evaluateLayerLiveTransform(layer.liveTransform, liveTimeSec);
      targetCtx.translate(cx + evalT.offsetX, cy + evalT.offsetY);
      targetCtx.rotate((evalT.rotation * Math.PI) / 180);
      targetCtx.scale(evalT.scale * evalT.scaleX, evalT.scale * evalT.scaleY);
      targetCtx.translate(-cx, -cy);
    }
    targetCtx.drawImage(scratch, 0, 0);
    targetCtx.filter = 'none';
    targetCtx.restore();
  }
}

export interface RenderOptions {
  paperColor: string;
  layers: LayerMeta[];
  frames: Frame[];
  currentFrameIndex: number;
  onionSkin: boolean;
  showGrid: boolean;
  activeStroke?: {
    points: Point[];
    pointWidths?: number[];
    color: string;
    secondaryColor?: string;
    width: number;
    opacity: number;
    brushStyle: BrushStyle;
    taperStart: number;
    taperEnd: number;
    isEraser: boolean;
    layerId: string;
    subLayer?: ArtSubLayer | 'all';
    gradientStops?: string[];
    gradientMode?: StrokeGradientMode;
    gradientAngle?: number;
    animatedColor?: AnimatedColorConfig | null;
  } | null;
  previewShape?: CanvasElement | null;
  lassoPreviewPoints?: Point[] | null;
  lassoFillPreview?: {
    points: Point[];
    color: string;
    opacity: number;
    layerId: string;
  } | null;
  selection?: SelectionState | null;
  floatingPasteId?: string | null;
  marchingAntsOffset?: number;
  puppetMesh?: PuppetMeshData | null;
  puppetMeshes?: PuppetMeshData[] | null;
  puppetBones?: BoneNode[];
  puppetFalloff?: { pad: number; power: number };
  selectedBoneId?: string | null;
  showBonesOverlay?: boolean;
  showBoneMesh?: boolean;
  scissorCutPreview?: { start: Point; end: Point } | null;
  ikMode?: boolean;
  chainMode?: boolean;
  pegOverlay?: {
    activeLayerId: string;
    mode: 'transform' | 'pivot';
    activeHandle?: 'move' | 'rotate' | 'pivot' | null;
  } | null;
  pinOverlay?: {
    activeLayerId: string;
  } | null;
  meshWarpSession?: MeshWarpSession | null;
  activeMeshVertex?: number | null;
  meshPushCursor?: Point | null;
  transformSession?: TransformSession | null;
  activeTransformHandle?: TransformHandle;
  motionPathOverlay?: {
    motionMode: MotionPathMode;
    shape: MotionPathShape;
    start: Point;
    end: Point;
    controlPoints: Point[];
    steps: number;
    easing: 'linear' | 'smooth';
    frameOverrides: Record<number, Point>;
    selectedFrameSlot: number | null;
    previewArtwork: {
      canvas: HTMLCanvasElement;
      center: Point;
      bounds: { x: number; y: number; width: number; height: number };
    } | null;
    activeHandle: string | null;
  } | null;
  trajectoryTracerOverlay?: {
    session: TrajectoryTracerSession;
    activeStroke: Point[] | null;
  } | null;
  smartLightSession?: SmartLightSession | null;
  activeLightHandle?: string | null;
  effectsSession?: EffectsSession | null;
  autoFillSession?: AutoFillSession | null;
  extraActiveStrokes?: {
    points: Point[];
    pointWidths?: number[];
    color: string;
    secondaryColor?: string;
    width: number;
    opacity: number;
    brushStyle: BrushStyle;
    taperStart: number;
    taperEnd: number;
    isEraser: boolean;
    layerId: string;
    subLayer?: ArtSubLayer | 'all';
    gradientStops?: string[];
    gradientMode?: StrokeGradientMode;
    gradientAngle?: number;
    animatedColor?: AnimatedColorConfig | null;
  }[];
  symmetryOverlay?: {
    mode: SymmetryMode;
    axisX: number;
    axisY: number;
    radialCount: number;
    kaleidoscope?: boolean;
  } | null;
  wetMixerPreview?: {
    layerId: string;
    canvas: HTMLCanvasElement;
    opacity: number;
  } | null;
  ellipseGuideOverlay?: {
    guide: EllipseGuideSession;
    showHandles: boolean;
  } | null;
  bezierOverlay?: {
    anchors: Point[];
    curvePoints: Point[];
    closed: boolean;
    fillClosed: boolean;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    opacity: number;
    activeIdx: number | null;
  } | null;
  cameraTransform?: {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
  } | null;
  cameraOverlay?: {
    x: number;
    y: number;
    zoom: number;
    rotation: number;
    hasKeyframeHere: boolean;
  } | null;
  perspectiveOverlay?: PerspectiveSession | null;
  liquifySession?: LiquifySession | null;
  liquifyCursor?: Point | null;
  gradientSession?: GradientSession | null;
  activeGradientHandle?: 'start' | 'end' | null;
  inbetweenPreviewFrames?: Frame[] | null;
  textOverlay?: TextToolConfig | null;
  marqueePreview?: MarqueePreview | null;
  smudgeSession?: SmudgeSession | null;
  smudgeCursor?: Point | null;
  cloneSession?: CloneSession | null;
  cloneCursor?: Point | null;
  cropSession?: CropSession | null;
  rulerSession?: RulerSession | null;
  polygonPreview?: PolygonPreview | null;
  polylineOverlay?: PolylineOverlay | null;
  pixelGridSize?: number | null;
  pixelStrokePreview?: PixelStrokePreview | null;
  scatterSession?: ScatterSession | null;
  scatterCursor?: Point | null;
  colorAdjustSession?: ColorAdjustSession | null;
  onionSkinConfig?: OnionSkinConfig | null;
  guideOverlay?: GuideOverlayType;
  speedlinesSession?: SpeedlinesSession | null;
  celShadeSession?: CelShadeSession | null;
  celShadeCursor?: Point | null;
  liveTimeSec?: number;
  liveFast?: boolean;
  moveObjectOverlay?: {
    bounds: { x: number; y: number; width: number; height: number };
    evalTransform: {
      offsetX: number;
      offsetY: number;
      rotation: number;
      scale: number;
      scaleX?: number;
      scaleY?: number;
    };
    customPivot?: Point;
    loopEnabled: boolean;
    loopMode: string;
    amplitudeX: number;
    amplitudeY: number;
    activeHandle?: MoveObjectHandle;
    parentMatrix?: AttachmentAffine2D | null;
  } | null;
  modernLayerOverride?: { layerId: string; canvas: HTMLCanvasElement } | null;
  shiftTraceSession?: ShiftTraceSession | null;
  shiftTraceActive?: boolean;
  arcTrackerSession?: ArcTrackerSession | null;
  squashStretchSession?: SquashStretchSession | null;
  halftoneCursor?: Point | null;
  halftoneBrushRadius?: number;
  vectorCleanCursor?: Point | null;
  vectorCleanRadius?: number;
  customGhostSession?: CustomGhostSession | null;
  splitWipeSession?: SplitWipeSession | null;
  cutoutRectSession?: CutoutRectSession | null;
  motionSmearSession?: MotionSmearSession | null;
  sfxStampOverlay?: { cursor: Point; config: SfxStampConfig } | null;
  loopSeamConfig?: LoopSeamConfig | null;
  rotate3D2DSession?: Rotate3D2DSession | null;
  gridSize?: number;
  gridOpacity?: number;
  paperCheckerboard?: boolean;
  curveDeformerSession?: CurveDeformerSession | null;
  activeCurveHandle?: number | null;
  envelopeDeformerSession?: EnvelopeDeformerSession | null;
  activeEnvelopeHandle?: number | null;
  pencilEditorTarget?: { element: CanvasElement; selectedNodeIdx: number | null } | null;
  compositorNodes?: CompositorNode[];
  multiplaneCamera?: MultiplaneCameraConfig | null;
  showInvisibleStrokes?: boolean;
  morphPreviewElements?: CanvasElement[] | null;
  activeSubLayer?: 'line-art' | 'color-art';
  isInvisibleStrokeActive?: boolean;
  activeSwatchId?: string;
  dynamicBackground?: DynamicBackgroundConfig | null;
}

export function renderCompositeCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: RenderOptions
) {
  if (opts.cameraTransform) {
    ctx.save();
    ctx.fillStyle = '#0c0c0e';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(opts.cameraTransform.zoom, opts.cameraTransform.zoom);
    ctx.rotate((opts.cameraTransform.rotation * Math.PI) / 180);
    ctx.translate(-width / 2 - opts.cameraTransform.x, -height / 2 - opts.cameraTransform.y);
  }

  ctx.save();
  if (opts.paperCheckerboard) {
    const tile = 24;
    ctx.fillStyle = '#e4e4e7';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#d4d4d8';
    for (let y = 0; y < height; y += tile) {
      for (let x = 0; x < width; x += tile) {
        if (((x / tile + y / tile) | 0) % 2 === 1) {
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
  } else if (opts.paperColor !== 'transparent') {
    ctx.fillStyle = opts.paperColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  if (opts.dynamicBackground?.enabled) {
    drawDynamicBackground(ctx, width, height, opts.dynamicBackground, opts.liveTimeSec ?? 0);
  }

  if (opts.showGrid) {
    ctx.save();
    const gOp = Math.max(0.06, Math.min(0.8, opts.gridOpacity ?? 0.24));
    ctx.strokeStyle = `rgba(161, 161, 170, ${gOp})`;
    ctx.lineWidth = 1;
    const step = Math.max(
      16,
      Math.round(opts.gridSize ?? Math.max(40, Math.round(Math.min(width, height) / 14)))
    );
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (opts.onionSkin) {
    const osc = opts.onionSkinConfig;
    const prevCount = osc?.prevCount ?? 1;
    const nextCount = osc?.nextCount ?? 1;
    const prevColor = osc?.colorMode === 'original' ? undefined : osc?.prevColor ?? '#3b82f6';
    const nextColor = osc?.colorMode === 'original' ? undefined : osc?.nextColor ?? '#ec4899';
    const baseOpacity = osc?.opacity ?? 0.24;
    const falloff = osc?.falloff ?? 0.58;

    for (let step = prevCount; step >= 1; step--) {
      const idx = opts.currentFrameIndex - step;
      if (idx >= 0) {
        const prevFrame = opts.frames[idx];
        if (prevFrame) {
          const alpha = baseOpacity * Math.pow(falloff, step - 1);
          renderSingleFrameLayers(
            ctx,
            width,
            height,
            opts.layers,
            prevFrame.elements,
            prevColor,
            alpha,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            opts.liveTimeSec ?? 0,
            opts.liveFast ?? true,
            undefined,
            null,
            null,
            null,
            null,
            undefined,
            null,
            false,
            prevFrame.pegPoses,
            prevFrame.rigBones,
            prevFrame.rigLayerIds,
            prevFrame.liveEffectsByLayer,
            prevFrame.rigCutLinesByLayer,
            opts.frames,
            idx,
            prevFrame.frameTransformDeltaByLayer
          );
        }
      }
    }
    for (let step = nextCount; step >= 1; step--) {
      const idx = opts.currentFrameIndex + step;
      if (idx < opts.frames.length) {
        const nextFrame = opts.frames[idx];
        if (nextFrame) {
          const alpha = baseOpacity * 0.72 * Math.pow(falloff, step - 1);
          renderSingleFrameLayers(
            ctx,
            width,
            height,
            opts.layers,
            nextFrame.elements,
            nextColor,
            alpha,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            opts.liveTimeSec ?? 0,
            opts.liveFast ?? true,
            undefined,
            null,
            null,
            null,
            null,
            undefined,
            null,
            false,
            nextFrame.pegPoses,
            nextFrame.rigBones,
            nextFrame.rigLayerIds,
            nextFrame.liveEffectsByLayer,
            nextFrame.rigCutLinesByLayer,
            opts.frames,
            idx,
            nextFrame.frameTransformDeltaByLayer
          );
        }
      }
    }
  }

  if (opts.shiftTraceSession) {
    drawShiftTraceOverlay(
      ctx,
      width,
      height,
      opts.layers,
      opts.frames,
      opts.shiftTraceSession,
      !!opts.shiftTraceActive
    );
  }

  if (opts.customGhostSession) {
    drawCustomGhostOverlay(
      ctx,
      width,
      height,
      opts.layers,
      opts.frames,
      opts.customGhostSession
    );
  }

  if (opts.loopSeamConfig && opts.loopSeamConfig.showFirstFrameGhost) {
    drawLoopSeamGhost(
      ctx,
      width,
      height,
      opts.layers,
      opts.frames,
      opts.loopSeamConfig
    );
  }

  const currentFrame = opts.frames[opts.currentFrameIndex];
  const currentElements = currentFrame ? currentFrame.elements : [];
  const ephemeralElements: CanvasElement[] = [];

  if (opts.activeStroke && opts.activeStroke.points.length > 0) {
    ephemeralElements.push({
      id: '__active_stroke__',
      layerId: opts.activeStroke.layerId,
      type: 'path',
      x: 0,
      y: 0,
      points: opts.activeStroke.points,
      pointWidths: opts.activeStroke.pointWidths,
      fill: opts.activeStroke.secondaryColor || 'transparent',
      stroke: opts.activeStroke.color,
      strokeWidth: opts.activeStroke.width,
      opacity: opts.activeStroke.opacity,
      brushStyle: opts.activeStroke.brushStyle,
      taperStart: opts.activeStroke.taperStart,
      taperEnd: opts.activeStroke.taperEnd,
      isEraser: opts.activeStroke.isEraser,
      subLayer:
        opts.activeStroke.subLayer ||
        (opts.activeStroke.isEraser ? 'all' : opts.activeSubLayer),
      isInvisibleStroke: opts.isInvisibleStrokeActive,
      swatchId: opts.activeSwatchId,
      gradientStops: opts.activeStroke.gradientStops,
      gradientMode: opts.activeStroke.gradientMode,
      gradientAngle: opts.activeStroke.gradientAngle,
      animatedColor: opts.activeStroke.animatedColor,
    });
  }

  if (opts.extraActiveStrokes && opts.extraActiveStrokes.length > 0) {
    opts.extraActiveStrokes.forEach((st, i) => {
      if (st.points.length > 0) {
        ephemeralElements.push({
          id: `__extra_active_stroke_${i}__`,
          layerId: st.layerId,
          type: 'path',
          x: 0,
          y: 0,
          points: st.points,
          pointWidths: st.pointWidths,
          fill: st.secondaryColor || 'transparent',
          stroke: st.color,
          strokeWidth: st.width,
          opacity: st.opacity,
          brushStyle: st.brushStyle,
          taperStart: st.taperStart,
          taperEnd: st.taperEnd,
          isEraser: st.isEraser,
          subLayer: st.subLayer || (st.isEraser ? 'all' : opts.activeSubLayer),
          gradientStops: st.gradientStops,
          gradientMode: st.gradientMode,
          gradientAngle: st.gradientAngle,
          animatedColor: st.animatedColor,
        });
      }
    });
  }

  if (opts.previewShape) {
    ephemeralElements.push(opts.previewShape);
  }

  if (opts.lassoFillPreview && opts.lassoFillPreview.points.length > 2) {
    ephemeralElements.push({
      id: '__active_lasso_fill__',
      layerId: opts.lassoFillPreview.layerId,
      type: 'lasso-fill',
      x: 0,
      y: 0,
      points: opts.lassoFillPreview.points,
      fill: opts.lassoFillPreview.color,
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: opts.lassoFillPreview.opacity,
    });
  }

  const puppetOverride =
    (opts.puppetMesh || (opts.puppetMeshes && opts.puppetMeshes.length > 0)) && opts.puppetBones
      ? {
          mesh: opts.puppetMesh,
          meshes: opts.puppetMeshes,
          bones: opts.puppetBones,
          falloffPad: opts.puppetFalloff?.pad,
          falloffPower: opts.puppetFalloff?.power,
        }
      : null;

  const compositeRigContext: LayerRigContext | null = (() => {
    if (puppetOverride && puppetOverride.bones && hasMovedBones(puppetOverride.bones)) {
      const ids = new Set<string>();
      if (puppetOverride.meshes) {
        for (const m of puppetOverride.meshes) ids.add(m.layerId);
      }
      if (puppetOverride.mesh) ids.add(puppetOverride.mesh.layerId);
      if (ids.size > 0) {
        const cuts: Record<string, MeshCutLine[]> = {
          ...(currentFrame?.rigCutLinesByLayer || {}),
        };
        if (puppetOverride.meshes) {
          for (const m of puppetOverride.meshes) {
            if (m.cutLines && m.cutLines.length > 0) cuts[m.layerId] = m.cutLines;
          }
        }
        if (puppetOverride.mesh?.cutLines && puppetOverride.mesh.cutLines.length > 0) {
          cuts[puppetOverride.mesh.layerId] = puppetOverride.mesh.cutLines;
        }
        return {
          bones: puppetOverride.bones,
          deformedLayerIds: ids,
          cutLinesByLayer: cuts,
          falloffPad: puppetOverride.falloffPad ?? 12,
          falloffPower: puppetOverride.falloffPower ?? 2.8,
        };
      }
    }
    if (currentFrame?.rigBones && currentFrame.rigBones.length > 0 && hasMovedBones(currentFrame.rigBones)) {
      const ids = new Set<string>([
        ...(currentFrame.rigLayerIds || []),
        ...currentFrame.rigBones.map((b) => b.layerId).filter((id): id is string => Boolean(id)),
      ]);
      if (ids.size > 0) {
        return {
          bones: currentFrame.rigBones,
          deformedLayerIds: ids,
          cutLinesByLayer: currentFrame.rigCutLinesByLayer ?? null,
          falloffPad: 12,
          falloffPower: 2.8,
        };
      }
    }
    return null;
  })();

  renderSingleFrameLayers(
    ctx,
    width,
    height,
    opts.layers,
    currentElements,
    undefined,
    1,
    puppetOverride,
    opts.transformSession,
    opts.smartLightSession,
    opts.effectsSession,
    opts.autoFillSession,
    opts.meshWarpSession,
    opts.liquifySession,
    opts.smudgeSession,
    opts.cloneSession,
    opts.colorAdjustSession,
    opts.celShadeSession,
    opts.liveTimeSec ?? 0,
    opts.liveFast ?? true,
    ephemeralElements.length > 0 ? ephemeralElements : undefined,
    opts.modernLayerOverride,
    opts.rotate3D2DSession,
    opts.curveDeformerSession,
    opts.envelopeDeformerSession,
    opts.compositorNodes,
    opts.multiplaneCamera,
    opts.showInvisibleStrokes ?? false,
    currentFrame?.pegPoses,
    currentFrame?.rigBones,
    currentFrame?.rigLayerIds,
    currentFrame?.liveEffectsByLayer,
    currentFrame?.rigCutLinesByLayer,
    opts.frames,
    opts.currentFrameIndex,
    currentFrame?.frameTransformDeltaByLayer
  );

  if (opts.morphPreviewElements && opts.morphPreviewElements.length > 0) {
    renderSingleFrameLayers(
      ctx,
      width,
      height,
      opts.layers,
      opts.morphPreviewElements,
      '#38bdf8',
      0.45
    );
  }

  // Move Object Overlay (ibisPaint-style manual corner/edge/rotate/move handles)
  if (opts.moveObjectOverlay) {
    const mo = opts.moveObjectOverlay;
    const b = mo.bounds;
    const cx = width / 2;
    const cy = height / 2;
    const lw = Math.max(2, width / 420);
    const hr = Math.max(8, width / 92);
    const geom = getMoveObjectWorldGeometry(
      b,
      width,
      height,
      mo.evalTransform,
      mo.customPivot,
      mo.parentMatrix
    );

    ctx.save();
    // Optional loop trajectory hint around rest center
    if (mo.loopEnabled && mo.loopMode !== 'none') {
      ctx.save();
      if (mo.parentMatrix && !isAttachmentMatrixIdentity(mo.parentMatrix)) {
        const pm = mo.parentMatrix;
        ctx.transform(pm[0], pm[1], pm[2], pm[3], pm[4], pm[5]);
      }
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = lw * 0.85;
      ctx.setLineDash([6, 6]);
      if (mo.loopMode === 'vertical') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - mo.amplitudeY);
        ctx.lineTo(cx, cy + mo.amplitudeY);
        ctx.stroke();
      } else if (mo.loopMode === 'horizontal') {
        ctx.beginPath();
        ctx.moveTo(cx - mo.amplitudeX, cy);
        ctx.lineTo(cx + mo.amplitudeX, cy);
        ctx.stroke();
      } else if (mo.loopMode === 'circle' || mo.loopMode === 'figure8') {
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(6, mo.amplitudeX), Math.max(6, mo.amplitudeY), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const [c0, c1, c2, c3] = geom.corners;

    // Subtle 3x3 internal reference mesh
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath();
    for (let i = 1; i <= 2; i++) {
      const f = i / 3;
      const top = { x: c0.x + (c1.x - c0.x) * f, y: c0.y + (c1.y - c0.y) * f };
      const bot = { x: c3.x + (c2.x - c3.x) * f, y: c3.y + (c2.y - c3.y) * f };
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);

      const left = { x: c0.x + (c3.x - c0.x) * f, y: c0.y + (c3.y - c0.y) * f };
      const right = { x: c1.x + (c2.x - c1.x) * f, y: c1.y + (c2.y - c1.y) * f };
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
    }
    ctx.stroke();

    // Crisp outer bounding quad
    ctx.strokeStyle = mo.activeHandle === 'move' ? '#22d3ee' : '#38bdf8';
    ctx.lineWidth = lw * 1.15;
    ctx.beginPath();
    ctx.moveTo(c0.x, c0.y);
    ctx.lineTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.closePath();
    ctx.stroke();

    // Center crosshair inside object box
    const ch = Math.max(9, hr * 1.05);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = lw * 1.05;
    ctx.beginPath();
    ctx.moveTo(geom.boxCenter.x - ch, geom.boxCenter.y);
    ctx.lineTo(geom.boxCenter.x + ch, geom.boxCenter.y);
    ctx.moveTo(geom.boxCenter.x, geom.boxCenter.y - ch);
    ctx.lineTo(geom.boxCenter.x, geom.boxCenter.y + ch);
    ctx.stroke();

    // Top rotation handle stalk + green circle
    const topMid = geom.edgeMidpoints[0];
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(topMid.x, topMid.y);
    ctx.lineTo(geom.rotateHandle.x, geom.rotateHandle.y);
    ctx.stroke();

    ctx.fillStyle = mo.activeHandle === 'rotate' ? '#34d399' : '#10b981';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(geom.rotateHandle.x, geom.rotateHandle.y, hr * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 square edge midpoint handles (stretch/scale width or height manually)
    const sqSize = hr * 1.25;
    geom.edgeMidpoints.forEach((m, idx) => {
      const isAct = mo.activeHandle === `edge:${idx}`;
      ctx.fillStyle = isAct ? '#fbbf24' : '#ffffff';
      ctx.strokeStyle = isAct ? '#b45309' : '#0284c7';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.rect(m.x - sqSize / 2, m.y - sqSize / 2, sqSize, sqSize);
      ctx.fill();
      ctx.stroke();
    });

    // 4 circular corner handles (manual scale around opposite corner)
    geom.corners.forEach((c, idx) => {
      const isAct = mo.activeHandle === `corner:${idx}`;
      ctx.fillStyle = isAct ? '#38bdf8' : '#ffffff';
      ctx.strokeStyle = isAct ? '#ffffff' : '#0284c7';
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.arc(c.x, c.y, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    ctx.restore();
  }

  const drawWithParentMat = (layerId: string, fn: () => void) => {
    const lObj = opts.layers.find((l) => l.id === layerId);
    const mpPrefix =
      lObj && opts.multiplaneCamera?.enabled
        ? computeMultiplaneLayerTransform(lObj.zDepth ?? 0, opts.multiplaneCamera)
        : null;
    const parentMat = computeLayerParentTransformMatrix({
      layerId,
      layers: opts.layers,
      elements: currentElements,
      width,
      height,
      framePegPoses: currentFrame?.pegPoses,
      liveTimeSec: opts.liveTimeSec ?? 0,
      allFrames: opts.frames,
      currentFrameIndex: opts.currentFrameIndex,
      evaluateLiveTransform: evaluateLayerLiveTransform,
      transformOverride: opts.transformSession,
      frameTransformDeltas: currentFrame?.frameTransformDeltaByLayer,
      multiplanePrefix: mpPrefix,
      rigContext: compositeRigContext,
    });
    if (isAttachmentMatrixIdentity(parentMat)) {
      fn();
      return;
    }
    ctx.save();
    ctx.transform(parentMat[0], parentMat[1], parentMat[2], parentMat[3], parentMat[4], parentMat[5]);
    fn();
    ctx.restore();
  };

  // Mesh Warp Overlay (N×N deformable grid)
  if (opts.meshWarpSession) {
    drawWithParentMat(opts.meshWarpSession.layerId, () => {
      drawMeshWarpOverlay(
        ctx,
        opts.meshWarpSession!,
        width,
        opts.activeMeshVertex ?? null,
        opts.meshPushCursor ?? null
      );
    });
  }

  // Transform Overlay (Free / Perspective / Warp)
  if (opts.transformSession) {
    drawWithParentMat(opts.transformSession.layerId, () => {
      drawTransformOverlay(
        ctx,
        opts.transformSession!,
        width,
        opts.activeTransformHandle ?? null
      );
    });
  }

  // 3D Rotation Interpreted to 2D Overlay
  if (opts.rotate3D2DSession) {
    drawWithParentMat(opts.rotate3D2DSession.layerId, () => {
      drawRotate3D2DOverlay(ctx, opts.rotate3D2DSession!, width);
    });
  }

  if (opts.curveDeformerSession) {
    drawWithParentMat(opts.curveDeformerSession.layerId, () => {
      drawCurveDeformerOverlay(
        ctx,
        opts.curveDeformerSession!,
        width,
        opts.activeCurveHandle ?? null
      );
    });
  }

  if (opts.envelopeDeformerSession) {
    drawWithParentMat(opts.envelopeDeformerSession.layerId, () => {
      drawEnvelopeDeformerOverlay(
        ctx,
        opts.envelopeDeformerSession!,
        width,
        opts.activeEnvelopeHandle ?? null
      );
    });
  }

  if (opts.pencilEditorTarget) {
    drawPencilEditorOverlay(
      ctx,
      opts.pencilEditorTarget.element,
      opts.pencilEditorTarget.selectedNodeIdx,
      width
    );
  }

  // Motion Path Overlay (Line, Curve, Circle, Square + Position Frames / Cloth Wave)
  if (opts.motionPathOverlay) {
    drawMotionPathOverlay(
      ctx,
      opts.motionPathOverlay.motionMode,
      opts.motionPathOverlay.shape,
      opts.motionPathOverlay.start,
      opts.motionPathOverlay.end,
      opts.motionPathOverlay.controlPoints,
      opts.motionPathOverlay.steps,
      opts.motionPathOverlay.easing,
      opts.motionPathOverlay.frameOverrides,
      opts.motionPathOverlay.selectedFrameSlot,
      width,
      opts.motionPathOverlay.previewArtwork,
      opts.motionPathOverlay.activeHandle
    );
  }

  // Trajectory Tracer Overlay (Herramienta de trazador de trayectorias)
  if (opts.trajectoryTracerOverlay) {
    drawTrajectoryTracerOverlay(
      ctx,
      opts.trajectoryTracerOverlay.session,
      opts.trajectoryTracerOverlay.activeStroke,
      opts.liveTimeSec ?? 0,
      width
    );
  }

  // Smart Lighting Overlay (Draggable Foquito)
  if (opts.smartLightSession) {
    drawSmartLightOverlay(
      ctx,
      opts.smartLightSession.lights,
      opts.smartLightSession.selectedLightId,
      width,
      opts.activeLightHandle ?? null
    );
  }

  // Object-Adapted Deformable Bone Mesh Overlay (triangulated silhouette + cut seams)
  if (opts.showBoneMesh) {
    const activeMeshes =
      opts.puppetMeshes && opts.puppetMeshes.length > 0
        ? opts.puppetMeshes
        : opts.puppetMesh
        ? [opts.puppetMesh]
        : [];
    drawBoneMeshOverlay(ctx, activeMeshes, opts.puppetBones || [], width);
  }

  // Interactive Scissor Cut-Line Preview Overlay
  if (opts.scissorCutPreview) {
    const activeMeshes =
      opts.puppetMeshes && opts.puppetMeshes.length > 0
        ? opts.puppetMeshes
        : opts.puppetMesh
        ? [opts.puppetMesh]
        : [];
    drawScissorCutOverlay(
      ctx,
      opts.scissorCutPreview.start,
      opts.scissorCutPreview.end,
      width,
      activeMeshes,
      opts.puppetBones || []
    );
  }

  // Bone Puppet / IK / Chain Inertia overlay
  if (opts.showBonesOverlay && opts.puppetBones && opts.puppetBones.length > 0) {
    drawBoneOverlay(
      ctx,
      opts.puppetBones,
      opts.selectedBoneId || null,
      width,
      Boolean(opts.ikMode),
      Boolean(opts.chainMode)
    );
  }

  // Hierarchical Layer Pegs Overlay
  if (opts.pegOverlay) {
    const activeLayer = opts.layers.find((l) => l.id === opts.pegOverlay!.activeLayerId);
    const framePegPoses = currentFrame?.pegPoses;
    const lw = Math.max(2, width / 420);
    const hr = Math.max(9, width / 85);

    ctx.save();
    // 1. Draw parent -> child hierarchy links across all visible layers
    for (const layer of opts.layers) {
      if (!layer.visible) continue;
      const parentId = layer.peg?.parentLayerId;
      if (!parentId) continue;
      const childInfo = getLayerWorldPegInfo(layer.id, opts.layers, currentElements, width, height, framePegPoses);
      const parentInfo = getLayerWorldPegInfo(parentId, opts.layers, currentElements, width, height, framePegPoses);

      ctx.save();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
      ctx.lineWidth = lw;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(parentInfo.worldPivot.x, parentInfo.worldPivot.y);
      ctx.lineTo(childInfo.worldPivot.x, childInfo.worldPivot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small arrow / node dot at child
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(childInfo.worldPivot.x, childInfo.worldPivot.y, hr * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Draw clickable pivot pins for non-active visible layers
    for (const layer of opts.layers) {
      if (!layer.visible || layer.id === opts.pegOverlay.activeLayerId) continue;
      const info = getLayerWorldPegInfo(layer.id, opts.layers, currentElements, width, height, framePegPoses);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.arc(info.worldPivot.x, info.worldPivot.y, hr * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Draw active layer Peg gizmo (bounding box, pivot crosshair & rotation handle)
    if (activeLayer) {
      const info = getLayerWorldPegInfo(activeLayer.id, opts.layers, currentElements, width, height, framePegPoses);
      const layerEls = currentElements.filter((el) => el.layerId === activeLayer.id);
      const bounds = computeLayerElementsBounds(width, height, layerEls);
      if (bounds) {
        const corners = [
          applyAffine2DPoint(info.matrix, bounds.x, bounds.y),
          applyAffine2DPoint(info.matrix, bounds.x + bounds.width, bounds.y),
          applyAffine2DPoint(info.matrix, bounds.x + bounds.width, bounds.y + bounds.height),
          applyAffine2DPoint(info.matrix, bounds.x, bounds.y + bounds.height),
        ];
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = lw;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        ctx.lineTo(corners[1].x, corners[1].y);
        ctx.lineTo(corners[2].x, corners[2].y);
        ctx.lineTo(corners[3].x, corners[3].y);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Rotation stem + handle
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(info.worldPivot.x, info.worldPivot.y);
      ctx.lineTo(info.rotHandleWorld.x, info.rotHandleWorld.y);
      ctx.stroke();

      ctx.fillStyle = opts.pegOverlay.activeHandle === 'rotate' ? '#f59e0b' : '#0ea5e9';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(info.rotHandleWorld.x, info.rotHandleWorld.y, hr * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pivot crosshair circle
      const isPivotMode = opts.pegOverlay.mode === 'pivot' || opts.pegOverlay.activeHandle === 'pivot';
      ctx.fillStyle = isPivotMode ? '#f59e0b' : '#10b981';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.arc(info.worldPivot.x, info.worldPivot.y, hr * 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw * 0.8;
      ctx.beginPath();
      ctx.moveTo(info.worldPivot.x - hr * 0.55, info.worldPivot.y);
      ctx.lineTo(info.worldPivot.x + hr * 0.55, info.worldPivot.y);
      ctx.moveTo(info.worldPivot.x, info.worldPivot.y - hr * 0.55);
      ctx.lineTo(info.worldPivot.x, info.worldPivot.y + hr * 0.55);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  if (opts.pinOverlay && currentFrame) {
    const activeLayer = opts.layers.find((l) => l.id === opts.pinOverlay!.activeLayerId);
    if (activeLayer?.attachment?.enabled && activeLayer.attachment.targetLayerId) {
      const targetLayer = opts.layers.find((l) => l.id === activeLayer.attachment!.targetLayerId);
      const attachInfo = computeLayerAttachmentMatrix(
        activeLayer,
        opts.layers,
        currentFrame.elements,
        width,
        height,
        currentFrame.pegPoses,
        opts.liveTimeSec ?? 0,
        opts.frames,
        opts.currentFrameIndex,
        evaluateLayerLiveTransform,
        opts.transformSession,
        currentFrame.frameTransformDeltaByLayer,
        compositeRigContext
      );
      const effChild = getEffectiveLayerElementsForFrame(
        activeLayer,
        currentFrame.elements,
        opts.frames,
        opts.currentFrameIndex
      );
      const childEls = getLayerVisibleElements(effChild.elements, activeLayer.id);
      const childBounds = computeLayerElementsBounds(width, height, childEls);
      const childCenterLocal = childBounds
        ? { x: childBounds.x + childBounds.width / 2, y: childBounds.y + childBounds.height / 2 }
        : attachInfo.childAnchorRef;
      const childCenterWorld = applyAffine2DPoint(
        attachInfo.matrix,
        childCenterLocal.x,
        childCenterLocal.y
      );
      const targetPt = attachInfo.targetAnchorWorld;
      const lw = Math.max(2, width / 420);
      const hr = Math.max(8, width / 96);

      ctx.save();
      // Dashed link line between target anchor and pinned layer center
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.9)';
      ctx.lineWidth = lw;
      ctx.setLineDash([lw * 3.5, lw * 2.5]);
      ctx.beginPath();
      ctx.moveTo(targetPt.x, targetPt.y);
      ctx.lineTo(childCenterWorld.x, childCenterWorld.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target anchor crosshair
      ctx.fillStyle = '#06b6d4';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, hr * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(targetPt.x - hr * 1.45, targetPt.y);
      ctx.lineTo(targetPt.x + hr * 1.45, targetPt.y);
      ctx.moveTo(targetPt.x, targetPt.y - hr * 1.45);
      ctx.lineTo(targetPt.x, targetPt.y + hr * 1.45);
      ctx.stroke();

      // Pinned child center ring
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = lw * 1.05;
      ctx.beginPath();
      ctx.arc(childCenterWorld.x, childCenterWorld.y, hr * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      // Compact label near target anchor
      const label = targetLayer ? `Fijada → ${targetLayer.name}` : 'Fijada';
      const fontSize = Math.max(12, Math.round(width / 72));
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      const tw = ctx.measureText(label).width;
      const lx = Math.min(width - tw - 16, Math.max(8, targetPt.x + hr * 1.3));
      const ly = Math.max(fontSize + 10, targetPt.y - hr * 1.2);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
      ctx.fillRect(lx - 6, ly - fontSize - 2, tw + 12, fontSize + 10);
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(label, lx, ly + 1);

      ctx.restore();
    }
  }

  if (opts.floatingPasteId && currentFrame) {
    const pasted = currentFrame.elements.find((e) => e.id === opts.floatingPasteId);
    if (pasted) {
      const pastedLayer = opts.layers.find((l) => l.id === pasted.layerId);
      const mpPrefix =
        pastedLayer && opts.multiplaneCamera?.enabled
          ? computeMultiplaneLayerTransform(pastedLayer.zDepth ?? 0, opts.multiplaneCamera)
          : null;
      const layerM = computeLayerRenderTransformMatrix({
        layerId: pasted.layerId,
        layers: opts.layers,
        elements: currentElements,
        width,
        height,
        framePegPoses: currentFrame.pegPoses,
        liveTimeSec: opts.liveTimeSec ?? 0,
        allFrames: opts.frames,
        currentFrameIndex: opts.currentFrameIndex,
        evaluateLiveTransform: evaluateLayerLiveTransform,
        frameTransformDeltas: currentFrame.frameTransformDeltaByLayer,
        multiplanePrefix: mpPrefix,
        rigContext: compositeRigContext,
      });
      const corners = computeLayerElementWorldRectCorners(
        {
          x: pasted.x,
          y: pasted.y,
          width: pasted.width || 100,
          height: pasted.height || 100,
        },
        layerM
      );
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = Math.max(2, Math.round(width / 350));
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      ctx.lineTo(corners[1].x, corners[1].y);
      ctx.lineTo(corners[2].x, corners[2].y);
      ctx.lineTo(corners[3].x, corners[3].y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (opts.lassoPreviewPoints && opts.lassoPreviewPoints.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = Math.max(2, Math.round(width / 360));
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(opts.lassoPreviewPoints[0].x, opts.lassoPreviewPoints[0].y);
    for (let i = 1; i < opts.lassoPreviewPoints.length; i++) {
      ctx.lineTo(opts.lassoPreviewPoints[i].x, opts.lassoPreviewPoints[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (opts.lassoFillPreview && opts.lassoFillPreview.points.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, Math.round(width / 420));
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(opts.lassoFillPreview.points[0].x, opts.lassoFillPreview.points[0].y);
    for (let i = 1; i < opts.lassoFillPreview.points.length; i++) {
      ctx.lineTo(opts.lassoFillPreview.points[i].x, opts.lassoFillPreview.points[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  if (opts.selection) {
    const dashOffset = opts.marchingAntsOffset || 0;
    const lw = Math.max(2, Math.round(width / 380));

    if (opts.selection.type === 'lasso' && opts.selection.polygon && opts.selection.polygon.length > 2) {
      const poly = opts.selection.polygon;
      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = lw;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -dashOffset;
      ctx.stroke();
      ctx.restore();
    } else if (opts.selection.type === 'wand' && opts.selection.maskDataUrl) {
      const maskCanvas = bitmapCache.get(opts.selection.maskDataUrl);
      if (maskCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.drawImage(
          maskCanvas,
          opts.selection.bounds.x,
          opts.selection.bounds.y,
          opts.selection.bounds.width,
          opts.selection.bounds.height
        );
        ctx.restore();
      }
      const b = opts.selection.bounds;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = lw;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = lw;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -dashOffset;
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.restore();
    }
  }

  // Wet Mixer Live Brush Preview
  if (opts.wetMixerPreview) {
    ctx.save();
    ctx.globalAlpha = opts.wetMixerPreview.opacity;
    ctx.drawImage(opts.wetMixerPreview.canvas, 0, 0);
    ctx.restore();
  }

  // Symmetry Axis Overlay
  if (opts.symmetryOverlay) {
    const { mode, axisX, axisY, radialCount, kaleidoscope } = opts.symmetryOverlay;
    const lw = Math.max(1.5, width / 480);
    ctx.save();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.72)';
    ctx.lineWidth = lw;
    ctx.setLineDash([10, 7]);
    if (mode === 'vertical' || mode === 'quad') {
      ctx.beginPath();
      ctx.moveTo(axisX, 0);
      ctx.lineTo(axisX, height);
      ctx.stroke();
    }
    if (mode === 'horizontal' || mode === 'quad') {
      ctx.beginPath();
      ctx.moveTo(0, axisY);
      ctx.lineTo(width, axisY);
      ctx.stroke();
    }
    if (mode === 'radial') {
      const count = Math.max(3, Math.min(16, radialCount));
      const radius = Math.hypot(width, height);
      for (let i = 0; i < count; i++) {
        const ang = (i * 2 * Math.PI) / count - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(axisX, axisY);
        ctx.lineTo(axisX + Math.cos(ang) * radius, axisY + Math.sin(ang) * radius);
        ctx.stroke();
      }
      if (kaleidoscope) {
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
        ctx.setLineDash([4, 6]);
        for (let i = 0; i < count; i++) {
          const ang = ((i + 0.5) * 2 * Math.PI) / count - Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(axisX, axisY);
          ctx.lineTo(axisX + Math.cos(ang) * radius, axisY + Math.sin(ang) * radius);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    const hr = Math.max(7, width / 110);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = kaleidoscope && mode === 'radial' ? '#f472b6' : '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 380);
    ctx.beginPath();
    ctx.arc(axisX, axisY, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Bezier Vector Curve Overlay
  if (opts.bezierOverlay) {
    const { anchors, curvePoints, closed, fillClosed, fillColor, strokeColor, strokeWidth, opacity, activeIdx } =
      opts.bezierOverlay;
    ctx.save();
    if (curvePoints.length > 1) {
      if (closed && fillClosed && curvePoints.length > 2) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, opacity * 0.65);
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(curvePoints[0].x, curvePoints[0].y);
        for (let i = 1; i < curvePoints.length; i++) ctx.lineTo(curvePoints[i].x, curvePoints[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(1.5, strokeWidth);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(curvePoints[0].x, curvePoints[0].y);
      for (let i = 1; i < curvePoints.length; i++) ctx.lineTo(curvePoints[i].x, curvePoints[i].y);
      if (closed) ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    if (anchors.length > 1) {
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.5)';
      ctx.lineWidth = Math.max(1.2, width / 520);
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(anchors[0].x, anchors[0].y);
      for (let i = 1; i < anchors.length; i++) ctx.lineTo(anchors[i].x, anchors[i].y);
      if (closed) ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const r = Math.max(6, width / 115);
    anchors.forEach((pt, idx) => {
      ctx.fillStyle =
        idx === activeIdx ? '#f59e0b' : idx === 0 ? '#10b981' : '#3b82f6';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, width / 380);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  // 2D Camera Viewfinder Overlay (when editing camera)
  if (opts.cameraOverlay) {
    const cam = opts.cameraOverlay;
    const invZ = 1 / Math.max(0.25, cam.zoom);
    const boxW = width * invZ;
    const boxH = height * invZ;
    ctx.save();
    ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
    ctx.rotate((cam.rotation * Math.PI) / 180);

    // Subtle viewfinder border
    const borderW = Math.max(2.5, width / 300);
    ctx.strokeStyle = cam.hasKeyframeHere ? '#38bdf8' : '#f59e0b';
    ctx.lineWidth = borderW;
    ctx.setLineDash([12, 6]);
    ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
    ctx.setLineDash([]);

    // Rule of thirds + center crosshair
    ctx.strokeStyle = cam.hasKeyframeHere
      ? 'rgba(56, 189, 248, 0.28)'
      : 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = Math.max(1, width / 650);
    ctx.beginPath();
    ctx.moveTo(-boxW / 6, -boxH / 2);
    ctx.lineTo(-boxW / 6, boxH / 2);
    ctx.moveTo(boxW / 6, -boxH / 2);
    ctx.lineTo(boxW / 6, boxH / 2);
    ctx.moveTo(-boxW / 2, -boxH / 6);
    ctx.lineTo(boxW / 2, -boxH / 6);
    ctx.moveTo(-boxW / 2, boxH / 6);
    ctx.lineTo(boxW / 2, boxH / 6);
    ctx.stroke();

    // Center reticle
    const cross = Math.max(12, Math.min(boxW, boxH) * 0.04);
    ctx.strokeStyle = cam.hasKeyframeHere ? '#38bdf8' : '#f59e0b';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.beginPath();
    ctx.moveTo(-cross, 0);
    ctx.lineTo(cross, 0);
    ctx.moveTo(0, -cross);
    ctx.lineTo(0, cross);
    ctx.stroke();

    ctx.restore();
  }

  // Auto-Inbetween Ghost Preview Frames
  if (opts.inbetweenPreviewFrames && opts.inbetweenPreviewFrames.length > 0) {
    opts.inbetweenPreviewFrames.forEach((pf) => {
      renderSingleFrameLayers(
        ctx,
        width,
        height,
        opts.layers,
        pf.elements,
        '#06b6d4',
        0.24
      );
    });
  }

  // Interactive Gradient Overlay
  if (opts.gradientSession) {
    drawGradientOverlay(
      ctx,
      width,
      opts.gradientSession,
      opts.activeGradientHandle ?? null
    );
  }

  // Liquify Brush Ring Cursor
  if (opts.liquifySession && opts.liquifyCursor) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(
      opts.liquifyCursor.x,
      opts.liquifyCursor.y,
      opts.liquifySession.radius,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Assisted Perspective Grid Overlay
  if (opts.perspectiveOverlay) {
    drawPerspectiveOverlay(ctx, width, height, opts.perspectiveOverlay);
  }

  // Text & Comic Speech Bubble Live Overlay
  if (opts.textOverlay) {
    drawTextElementOnCanvas(ctx, opts.textOverlay);
    if (
      opts.textOverlay.bubbleStyle === 'speech' ||
      opts.textOverlay.bubbleStyle === 'thought'
    ) {
      const kr = Math.max(7, width / 110);
      ctx.save();
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, width / 400);
      ctx.beginPath();
      ctx.arc(opts.textOverlay.tailX, opts.textOverlay.tailY, kr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pixel Art Grid + Live Stroke Preview
  if (opts.pixelGridSize) {
    drawPixelGridOverlay(ctx, width, height, opts.pixelGridSize);
  }
  if (opts.pixelStrokePreview) {
    drawPixelStrokePreview(ctx, opts.pixelStrokePreview);
  }

  // Scatter Particles Live Preview + Cursor
  if (opts.scatterSession) {
    ctx.save();
    ctx.drawImage(opts.scatterSession.previewCanvas, 0, 0);
    ctx.restore();
  }
  if (opts.scatterCursor && opts.scatterSession) {
    ctx.save();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = Math.max(1.8, width / 420);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(opts.scatterCursor.x, opts.scatterCursor.y, opts.scatterSession.spread, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Regular Polygon Preview
  if (opts.polygonPreview) {
    drawPolygonOverlay(ctx, opts.polygonPreview);
  }

  // Polyline Preview
  if (opts.polylineOverlay) {
    drawPolylineOverlay(ctx, width, opts.polylineOverlay);
  }

  // Marquee Selection Preview
  if (opts.marqueePreview) {
    drawMarqueeOverlay(ctx, width, opts.marqueePreview);
  }

  // Smudge Brush Ring Cursor
  if (opts.smudgeSession && opts.smudgeCursor) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(opts.smudgeCursor.x, opts.smudgeCursor.y, opts.smudgeSession.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Clone Stamp Reticles (Source Origin + Live Target + Brush Ring)
  if (opts.cloneSession) {
    if (opts.cloneSession.sourceOrigin) {
      const orig =
        opts.cloneCursor && opts.cloneSession.strokeOffset
          ? {
              x: opts.cloneCursor.x + opts.cloneSession.strokeOffset.x,
              y: opts.cloneCursor.y + opts.cloneSession.strokeOffset.y,
            }
          : opts.cloneSession.sourceOrigin;
      const cr = Math.max(10, width / 85);
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = Math.max(2, width / 380);
      ctx.beginPath();
      ctx.arc(orig.x, orig.y, cr, 0, Math.PI * 2);
      ctx.moveTo(orig.x - cr * 1.4, orig.y);
      ctx.lineTo(orig.x + cr * 1.4, orig.y);
      ctx.moveTo(orig.x, orig.y - cr * 1.4);
      ctx.lineTo(orig.x, orig.y + cr * 1.4);
      ctx.stroke();
      ctx.restore();
    }
    if (opts.cloneCursor) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = Math.max(2, width / 400);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(opts.cloneCursor.x, opts.cloneCursor.y, opts.cloneSession.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Precision Ruler Overlay
  if (opts.rulerSession) {
    drawRulerOverlay(ctx, width, opts.rulerSession);
  }

  // Magnetic Ellipse & French Curve Guide Overlay
  if (opts.ellipseGuideOverlay && opts.ellipseGuideOverlay.guide.enabled) {
    const g = opts.ellipseGuideOverlay.guide;
    const rad = (g.rotationDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const lw = Math.max(1.5, width / 520);
    ctx.save();
    ctx.translate(g.cx, g.cy);
    ctx.rotate(rad);
    ctx.strokeStyle = g.snapEnabled
      ? 'rgba(56, 189, 248, 0.86)'
      : 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = lw * 1.3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(12, g.rx), Math.max(12, g.ry), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = lw * 0.8;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(-g.rx, 0);
    ctx.lineTo(g.rx, 0);
    ctx.moveTo(0, -g.ry);
    ctx.lineTo(0, g.ry);
    ctx.stroke();
    ctx.restore();

    if (opts.ellipseGuideOverlay.showHandles) {
      const rotOff = Math.max(44, g.ry + 36);
      const handles = {
        move: { x: g.cx, y: g.cy },
        rx: { x: g.cx + g.rx * cos, y: g.cy + g.rx * sin },
        ry: { x: g.cx - g.ry * sin, y: g.cy + g.ry * cos },
        rotate: { x: g.cx + rotOff * sin, y: g.cy - rotOff * cos },
      };
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(g.cx, g.cy);
      ctx.lineTo(handles.rotate.x, handles.rotate.y);
      ctx.stroke();
      const hr = Math.max(7, width / 115);
      const drawKnob = (pt: Point, fill: string, label: string) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(2, lw);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `700 ${Math.max(10, Math.round(hr * 1.15))}px sans-serif`;
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(label, pt.x + hr + 4, pt.y + 4);
      };
      drawKnob(handles.move, '#38bdf8', 'Centro');
      drawKnob(handles.rx, '#fbbf24', 'Rx');
      drawKnob(handles.ry, '#34d399', 'Ry');
      drawKnob(handles.rotate, '#f472b6', 'Rotar');
      ctx.restore();
    }
  }

  // Interactive Canvas Crop Overlay
  if (opts.cropSession) {
    drawCropOverlay(ctx, width, height, opts.cropSession);
  }

  // Speedlines & Impact Frame Live Preview
  if (opts.speedlinesSession) {
    drawSpeedlinesToContext(ctx, width, height, opts.speedlinesSession, 0, true);
  }

  // Cel-Shade Brush Ring Cursor
  if (opts.celShadeSession && opts.celShadeCursor) {
    ctx.save();
    ctx.strokeStyle = opts.celShadeSession.mode === 'rim' ? '#fef08a' : '#818cf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(
      opts.celShadeCursor.x,
      opts.celShadeCursor.y,
      opts.celShadeSession.brushRadius,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Modern Pro Tool Overlays (Arc Tracker, Squash & Stretch Cage, Halftone Ring, Vector Clean Ring)
  if (opts.arcTrackerSession) {
    drawArcTrackerOverlay(ctx, width, height, opts.arcTrackerSession, opts.currentFrameIndex);
  }
  if (opts.squashStretchSession) {
    drawSquashStretchOverlay(ctx, width, height, opts.squashStretchSession);
  }
  if (opts.halftoneCursor && opts.halftoneBrushRadius) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(opts.halftoneCursor.x, opts.halftoneCursor.y, opts.halftoneBrushRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (opts.vectorCleanCursor && opts.vectorCleanRadius) {
    ctx.save();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = Math.max(2, width / 400);
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(opts.vectorCleanCursor.x, opts.vectorCleanCursor.y, opts.vectorCleanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Super Pro Tool Overlays (Split Wipe, Cutout Rect, Motion Smear, SFX Stamp Preview)
  if (opts.cutoutRectSession) {
    drawCutoutRectOverlay(ctx, width, height, opts.cutoutRectSession);
  }
  if (opts.motionSmearSession) {
    drawMotionSmearOverlay(ctx, width, height, opts.motionSmearSession);
  }
  if (opts.sfxStampOverlay) {
    drawSfxStampToCtx(
      ctx,
      opts.sfxStampOverlay.cursor.x,
      opts.sfxStampOverlay.cursor.y,
      opts.sfxStampOverlay.config
    );
  }
  if (opts.splitWipeSession) {
    drawSplitWipeOverlay(
      ctx,
      width,
      height,
      opts.paperColor,
      opts.layers,
      opts.frames,
      opts.currentFrameIndex,
      opts.splitWipeSession
    );
  }

  // Professional Composition Guides (TV Safe / Thirds / Turnaround)
  if (opts.guideOverlay && opts.guideOverlay !== 'none') {
    drawProGuideOverlay(ctx, width, height, opts.guideOverlay);
  }

  if (opts.cameraTransform) {
    ctx.restore();
  }
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function applyFloodDilation(
  visited: Uint8Array,
  outData: Uint8ClampedArray,
  w: number,
  h: number,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  fillR: number,
  fillG: number,
  fillB: number,
  dilation: number
): { minX: number; minY: number; maxX: number; maxY: number } {
  const dilate = Math.max(0, Math.min(20, Math.round(dilation)));
  if (dilate <= 0) {
    return { minX, minY, maxX, maxY };
  }

  const padMinX = Math.max(0, minX - dilate);
  const padMinY = Math.max(0, minY - dilate);
  const padMaxX = Math.min(w - 1, maxX + dilate);
  const padMaxY = Math.min(h - 1, maxY + dilate);
  const bw = padMaxX - padMinX + 1;
  const bh = padMaxY - padMinY + 1;

  const INF = 32000;
  const dist = new Int16Array(bw * bh);
  for (let ly = 0; ly < bh; ly++) {
    const gy = padMinY + ly;
    const rowOff = ly * bw;
    const gRowOff = gy * w + padMinX;
    for (let lx = 0; lx < bw; lx++) {
      dist[rowOff + lx] = visited[gRowOff + lx] ? 0 : INF;
    }
  }

  for (let ly = 0; ly < bh; ly++) {
    const rowOff = ly * bw;
    for (let lx = 0; lx < bw; lx++) {
      const idx = rowOff + lx;
      let d = dist[idx];
      if (d === 0) continue;
      if (lx > 0) d = Math.min(d, dist[idx - 1] + 3);
      if (ly > 0) {
        const up = idx - bw;
        d = Math.min(d, dist[up] + 3);
        if (lx > 0) d = Math.min(d, dist[up - 1] + 4);
        if (lx < bw - 1) d = Math.min(d, dist[up + 1] + 4);
      }
      dist[idx] = d;
    }
  }

  for (let ly = bh - 1; ly >= 0; ly--) {
    const rowOff = ly * bw;
    for (let lx = bw - 1; lx >= 0; lx--) {
      const idx = rowOff + lx;
      let d = dist[idx];
      if (d === 0) continue;
      if (lx < bw - 1) d = Math.min(d, dist[idx + 1] + 3);
      if (ly < bh - 1) {
        const down = idx + bw;
        d = Math.min(d, dist[down] + 3);
        if (lx > 0) d = Math.min(d, dist[down - 1] + 4);
        if (lx < bw - 1) d = Math.min(d, dist[down + 1] + 4);
      }
      dist[idx] = d;
    }
  }

  const limit = dilate * 3;
  let outMinX = minX;
  let outMinY = minY;
  let outMaxX = maxX;
  let outMaxY = maxY;

  for (let ly = 0; ly < bh; ly++) {
    const gy = padMinY + ly;
    const rowOff = ly * bw;
    for (let lx = 0; lx < bw; lx++) {
      const d = dist[rowOff + lx];
      if (d === 0 || d > limit) continue;
      const gx = padMinX + lx;
      const o = (gy * w + gx) * 4;
      outData[o] = fillR;
      outData[o + 1] = fillG;
      outData[o + 2] = fillB;
      outData[o + 3] = d > limit - 2 ? 205 : 255;
      if (gx < outMinX) outMinX = gx;
      if (gx > outMaxX) outMaxX = gx;
      if (gy < outMinY) outMinY = gy;
      if (gy > outMaxY) outMaxY = gy;
    }
  }

  return { minX: outMinX, minY: outMinY, maxX: outMaxX, maxY: outMaxY };
}

export function performFloodFill(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  startX: number,
  startY: number,
  fillHex: string,
  opacity: number,
  tolerance: number = 38,
  dilation: number = 1
): CanvasElement | null {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return null;

  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const refCtx = refCanvas.getContext('2d');
  if (!refCtx) return null;

  renderCompositeCanvas(refCtx, w, h, {
    paperColor: project.paperColor,
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: frameIndex,
    onionSkin: false,
    showGrid: false,
    showInvisibleStrokes: true,
  });

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const startOffset = (sy * w + sx) * 4;
  const targetR = srcData[startOffset];
  const targetG = srcData[startOffset + 1];
  const targetB = srcData[startOffset + 2];
  const targetA = srcData[startOffset + 3];

  const [fillR, fillG, fillB] = hexToRgb(fillHex);

  const tol = Math.max(4, Math.min(125, Math.round(tolerance)));
  const matchesTarget = (idx: number) => {
    const dr = Math.abs(srcData[idx] - targetR);
    const dg = Math.abs(srcData[idx + 1] - targetG);
    const db = Math.abs(srcData[idx + 2] - targetB);
    const da = Math.abs(srcData[idx + 3] - targetA);
    return dr <= tol && dg <= tol && db <= tol && da <= tol;
  };

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  const outImg = outCtx.createImageData(w, h);
  const outData = outImg.data;
  const visited = new Uint8Array(w * h);

  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  while (sp > 0) {
    const pos = stack[--sp];
    if (visited[pos]) continue;
    const x = pos % w;
    const y = (pos / w) | 0;
    if (!matchesTarget(pos * 4)) continue;

    let lx = x;
    while (lx > 0 && !visited[y * w + (lx - 1)] && matchesTarget((y * w + (lx - 1)) * 4)) {
      lx--;
    }
    let rx = x;
    while (rx < w - 1 && !visited[y * w + (rx + 1)] && matchesTarget((y * w + (rx + 1)) * 4)) {
      rx++;
    }

    if (lx < minX) minX = lx;
    if (rx > maxX) maxX = rx;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    let spanAbove = false;
    let spanBelow = false;

    for (let cx = lx; cx <= rx; cx++) {
      const p = y * w + cx;
      visited[p] = 1;
      const o = p * 4;
      outData[o] = fillR;
      outData[o + 1] = fillG;
      outData[o + 2] = fillB;
      outData[o + 3] = 255;

      if (y > 0) {
        const up = p - w;
        const upMatch = !visited[up] && matchesTarget(up * 4);
        if (!spanAbove && upMatch) {
          stack[sp++] = up;
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }

      if (y < h - 1) {
        const down = p + w;
        const downMatch = !visited[down] && matchesTarget(down * 4);
        if (!spanBelow && downMatch) {
          stack[sp++] = down;
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const dilatedBounds = applyFloodDilation(
    visited,
    outData,
    w,
    h,
    minX,
    minY,
    maxX,
    maxY,
    fillR,
    fillG,
    fillB,
    dilation
  );
  minX = dilatedBounds.minX;
  minY = dilatedBounds.minY;
  maxX = dilatedBounds.maxX;
  maxY = dilatedBounds.maxY;

  outCtx.putImageData(outImg, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const cropCtx = cropCanvas.getContext('2d');
  if (!cropCtx) return null;
  cropCtx.drawImage(outCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  const dataUrl = cropCanvas.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, cropCanvas);

  return {
    id: `fill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: activeLayerId,
    type: 'fill',
    x: minX,
    y: minY,
    width: cropW,
    height: cropH,
    dataUrl,
    fill: fillHex,
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}

export function performMagicWand(
  project: Project,
  frameIndex: number,
  startX: number,
  startY: number
): SelectionState | null {
  const w = project.width;
  const h = project.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return null;

  const refCanvas = document.createElement('canvas');
  refCanvas.width = w;
  refCanvas.height = h;
  const refCtx = refCanvas.getContext('2d');
  if (!refCtx) return null;

  renderCompositeCanvas(refCtx, w, h, {
    paperColor: project.paperColor,
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: frameIndex,
    onionSkin: false,
    showGrid: false,
  });

  const srcData = refCtx.getImageData(0, 0, w, h).data;
  const startOffset = (sy * w + sx) * 4;
  const targetR = srcData[startOffset];
  const targetG = srcData[startOffset + 1];
  const targetB = srcData[startOffset + 2];
  const targetA = srcData[startOffset + 3];

  const tolerance = 36;
  const matchesTarget = (idx: number) => {
    const dr = Math.abs(srcData[idx] - targetR);
    const dg = Math.abs(srcData[idx + 1] - targetG);
    const db = Math.abs(srcData[idx + 2] - targetB);
    const da = Math.abs(srcData[idx + 3] - targetA);
    return dr <= tolerance && dg <= tolerance && db <= tolerance && da <= tolerance;
  };

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return null;
  const maskImg = mCtx.createImageData(w, h);
  const maskData = maskImg.data;
  const visited = new Uint8Array(w * h);

  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  while (sp > 0) {
    const pos = stack[--sp];
    if (visited[pos]) continue;
    const x = pos % w;
    const y = (pos / w) | 0;
    if (!matchesTarget(pos * 4)) continue;

    let lx = x;
    while (lx > 0 && !visited[y * w + (lx - 1)] && matchesTarget((y * w + (lx - 1)) * 4)) {
      lx--;
    }
    let rx = x;
    while (rx < w - 1 && !visited[y * w + (rx + 1)] && matchesTarget((y * w + (rx + 1)) * 4)) {
      rx++;
    }

    if (lx < minX) minX = lx;
    if (rx > maxX) maxX = rx;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    let spanAbove = false;
    let spanBelow = false;

    for (let cx = lx; cx <= rx; cx++) {
      const p = y * w + cx;
      visited[p] = 1;
      const o = p * 4;
      maskData[o] = 59;
      maskData[o + 1] = 130;
      maskData[o + 2] = 246;
      maskData[o + 3] = 255;

      if (y > 0) {
        const up = p - w;
        const upMatch = !visited[up] && matchesTarget(up * 4);
        if (!spanAbove && upMatch) {
          stack[sp++] = up;
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }

      if (y < h - 1) {
        const down = p + w;
        const downMatch = !visited[down] && matchesTarget(down * 4);
        if (!spanBelow && downMatch) {
          stack[sp++] = down;
          spanBelow = true;
        } else if (spanBelow && !downMatch) {
          spanBelow = false;
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  mCtx.putImageData(maskImg, 0, 0);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropMask = document.createElement('canvas');
  cropMask.width = cropW;
  cropMask.height = cropH;
  const cCtx = cropMask.getContext('2d');
  if (!cCtx) return null;
  cCtx.drawImage(maskCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  const maskDataUrl = cropMask.toDataURL('image/png');
  registerBitmapCanvas(maskDataUrl, cropMask);

  return {
    type: 'wand',
    bounds: { x: minX, y: minY, width: cropW, height: cropH },
    maskDataUrl,
  };
}

export interface CopyLayerOptions {
  sourceScope?: 'active' | 'visible';
  fallbackToVisible?: boolean;
  trimAlpha?: boolean;
}

export function copyFromActiveLayer(
  project: Project,
  frameIndex: number,
  activeLayerId: string,
  selection: SelectionState | null,
  options?: CopyLayerOptions
): ClipboardData | null {
  const w = project.width;
  const h = project.height;
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  const trimAlpha = options?.trimAlpha !== false;
  const requestedScope = options?.sourceScope || 'active';

  const renderScopeToCanvas = (scope: 'active' | 'visible'): HTMLCanvasElement | null => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (scope === 'visible') {
      const visibleLayers = project.layers.filter((l) => l.visible);
      if (visibleLayers.length === 0) return null;
      renderSingleFrameLayers(ctx, w, h, visibleLayers, frame.elements);
      return canvas;
    }

    const activeLayer = project.layers.find((l) => l.id === activeLayerId);
    const layerEls = frame.elements.filter((el) => el.layerId === activeLayerId);
    if (layerEls.length === 0) return null;

    const showLine = activeLayer?.lineArtVisible !== false;
    const showColor = activeLayer?.colorArtVisible !== false;
    const filtered = layerEls.filter((el) => {
      if (el.subLayer === 'color-art') return showColor;
      if (el.subLayer === 'line-art') return showLine;
      return true;
    });
    if (filtered.length === 0) return null;

    const ordered = filtered.some((el) => el.subLayer === 'color-art')
      ? [
          ...filtered.filter((el) => el.subLayer === 'color-art'),
          ...filtered.filter((el) => el.subLayer !== 'color-art'),
        ]
      : filtered;

    for (const el of ordered) {
      drawElement(ctx, el);
    }
    return canvas;
  };

  const extractFromCanvas = (layerCanvas: HTMLCanvasElement): ClipboardData | null => {
    if (selection) {
      const b = selection.bounds;
      const bx = Math.max(0, Math.floor(b.x));
      const by = Math.max(0, Math.floor(b.y));
      const bw = Math.max(1, Math.min(w - bx, Math.ceil(b.width)));
      const bh = Math.max(1, Math.min(h - by, Math.ceil(b.height)));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = bw;
      outCanvas.height = bh;
      const oCtx = outCanvas.getContext('2d');
      if (!oCtx) return null;

      if (selection.type === 'lasso' && selection.polygon && selection.polygon.length > 2) {
        oCtx.save();
        oCtx.beginPath();
        oCtx.moveTo(selection.polygon[0].x - bx, selection.polygon[0].y - by);
        for (let i = 1; i < selection.polygon.length; i++) {
          oCtx.lineTo(selection.polygon[i].x - bx, selection.polygon[i].y - by);
        }
        oCtx.closePath();
        oCtx.clip();
        oCtx.drawImage(layerCanvas, bx, by, bw, bh, 0, 0, bw, bh);
        oCtx.restore();
      } else if (selection.type === 'wand' && selection.maskDataUrl) {
        const maskCanvas = bitmapCache.get(selection.maskDataUrl);
        if (!maskCanvas) return null;
        oCtx.drawImage(layerCanvas, bx, by, bw, bh, 0, 0, bw, bh);
        oCtx.globalCompositeOperation = 'destination-in';
        oCtx.drawImage(maskCanvas, 0, 0, bw, bh);
      } else {
        oCtx.drawImage(layerCanvas, bx, by, bw, bh, 0, 0, bw, bh);
      }

      const data = oCtx.getImageData(0, 0, bw, bh).data;
      let minX = bw;
      let minY = bh;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < bw; x++) {
          if (data[(y * bw + x) * 4 + 3] > 0) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < minX || maxY < minY) return null;

      if (trimAlpha && (minX > 0 || minY > 0 || maxX < bw - 1 || maxY < bh - 1)) {
        const tw = maxX - minX + 1;
        const th = maxY - minY + 1;
        const trimCanvas = document.createElement('canvas');
        trimCanvas.width = tw;
        trimCanvas.height = th;
        const tCtx = trimCanvas.getContext('2d');
        if (!tCtx) return null;
        tCtx.drawImage(outCanvas, minX, minY, tw, th, 0, 0, tw, th);
        const dataUrl = trimCanvas.toDataURL('image/png');
        registerBitmapCanvas(dataUrl, trimCanvas);
        return { dataUrl, x: bx + minX, y: by + minY, width: tw, height: th };
      }

      const dataUrl = outCanvas.toDataURL('image/png');
      registerBitmapCanvas(dataUrl, outCanvas);
      return { dataUrl, x: bx, y: by, width: bw, height: bh };
    }

    const lCtx = layerCanvas.getContext('2d');
    if (!lCtx) return null;
    const data = lCtx.getImageData(0, 0, w, h).data;
    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = bw;
    cropCanvas.height = bh;
    const cCtx = cropCanvas.getContext('2d');
    if (!cCtx) return null;
    cCtx.drawImage(layerCanvas, minX, minY, bw, bh, 0, 0, bw, bh);

    const dataUrl = cropCanvas.toDataURL('image/png');
    registerBitmapCanvas(dataUrl, cropCanvas);
    return { dataUrl, x: minX, y: minY, width: bw, height: bh };
  };

  const primaryCanvas = renderScopeToCanvas(requestedScope);
  if (primaryCanvas) {
    const result = extractFromCanvas(primaryCanvas);
    if (result) return result;
  }

  if (requestedScope === 'active' && options?.fallbackToVisible) {
    const visibleCanvas = renderScopeToCanvas('visible');
    if (visibleCanvas) {
      return extractFromCanvas(visibleCanvas);
    }
  }

  return null;
}

export function createEraseMaskElement(
  activeLayerId: string,
  selection: SelectionState
): CanvasElement {
  return {
    id: `erase-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    layerId: activeLayerId,
    type: 'erase-mask',
    x: selection.bounds.x,
    y: selection.bounds.y,
    width: selection.bounds.width,
    height: selection.bounds.height,
    points: selection.type === 'lasso' ? selection.polygon : undefined,
    dataUrl: selection.type === 'wand' ? selection.maskDataUrl : undefined,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

export function renderProjectThumbnail(project: Project): string {
  const thumbW = 240;
  const thumbH = Math.max(120, Math.round((project.height / project.width) * thumbW));
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  renderCompositeCanvas(ctx, project.width, project.height, {
    paperColor: project.paperColor,
    paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: 0,
    onionSkin: false,
    showGrid: false,
    dynamicBackground: project.dynamicBackground,
    liveTimeSec: 0.35,
  });

  const out = document.createElement('canvas');
  out.width = thumbW;
  out.height = thumbH;
  const oCtx = out.getContext('2d');
  if (!oCtx) return '';
  oCtx.drawImage(canvas, 0, 0, thumbW, thumbH);
  return out.toDataURL('image/png');
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function exportFramePng(project: Project, frameIndex: number) {
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderCompositeCanvas(ctx, project.width, project.height, {
    paperColor: project.paperColor,
    paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
    layers: project.layers,
    frames: project.frames,
    currentFrameIndex: frameIndex,
    onionSkin: false,
    showGrid: false,
    compositorNodes: project.compositorNodes,
    multiplaneCamera: project.multiplaneCamera,
    dynamicBackground: project.dynamicBackground,
    liveTimeSec: frameIndex / Math.max(1, project.fps),
    liveFast: false,
  });

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  triggerDownload(canvas.toDataURL('image/png'), `${safeName}_frame_${frameIndex + 1}.png`);
}

export function exportSpriteSheetPng(project: Project) {
  const count = Math.max(1, project.frames.length);
  const maxTotalWidth = 8192;
  const scale = project.width * count > maxTotalWidth ? maxTotalWidth / (project.width * count) : 1;
  const cellW = Math.round(project.width * scale);
  const cellH = Math.round(project.height * scale);

  const sheet = document.createElement('canvas');
  sheet.width = cellW * count;
  sheet.height = cellH;
  const sCtx = sheet.getContext('2d');
  if (!sCtx) return;

  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = project.width;
  frameCanvas.height = project.height;
  const fCtx = frameCanvas.getContext('2d');
  if (!fCtx) return;

  for (let i = 0; i < count; i++) {
    fCtx.clearRect(0, 0, project.width, project.height);
    renderCompositeCanvas(fCtx, project.width, project.height, {
      paperColor: project.paperColor,
      paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex: i,
      onionSkin: false,
      showGrid: false,
      compositorNodes: project.compositorNodes,
      multiplaneCamera: project.multiplaneCamera,
      dynamicBackground: project.dynamicBackground,
      liveTimeSec: i / Math.max(1, project.fps),
      liveFast: false,
    });
    sCtx.drawImage(frameCanvas, i * cellW, 0, cellW, cellH);
  }

  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  triggerDownload(sheet.toDataURL('image/png'), `${safeName}_spritesheet_${count}f.png`);
}

export type VideoResolutionPreset = '1080p' | '720p' | 'original';
export type VideoFpsPreset = 60 | 30 | 'project';

export interface VideoExportProgress {
  percent: number;
  renderedFrames: number;
  totalFrames: number;
  etaSeconds: number | null;
  stage: 'preparing' | 'rendering' | 'audio' | 'finalizing';
  resolutionLabel: string;
  fps: number;
}

export interface VideoExportOptions {
  resolution?: VideoResolutionPreset;
  fps?: VideoFpsPreset;
  loops?: number;
  onProgress?: (progress: VideoExportProgress) => void;
  signal?: AbortSignal;
}

function makeEvenDim(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

export function computeVideoExportDimensions(
  projectWidth: number,
  projectHeight: number,
  preset: VideoResolutionPreset = '1080p'
): { width: number; height: number; label: string } {
  const safeW = Math.max(2, projectWidth || 1280);
  const safeH = Math.max(2, projectHeight || 720);

  if (preset === 'original') {
    const w = makeEvenDim(safeW);
    const h = makeEvenDim(safeH);
    return { width: w, height: h, label: `${w}×${h}` };
  }

  const targetShort = preset === '1080p' ? 1080 : 720;
  if (safeW >= safeH) {
    const h = makeEvenDim(targetShort);
    const w = makeEvenDim(targetShort * (safeW / safeH));
    return { width: w, height: h, label: `${w}×${h} (${preset})` };
  }
  const w = makeEvenDim(targetShort);
  const h = makeEvenDim(targetShort * (safeH / safeW));
  return { width: w, height: h, label: `${w}×${h} (${preset})` };
}

function resolveVideoBitrate(width: number, height: number, fps: number): number {
  const pixels = width * height;
  if (pixels >= 1920 * 1080) {
    return fps >= 50 ? 12_000_000 : 8_000_000;
  }
  if (pixels >= 1280 * 720) {
    return fps >= 50 ? 7_500_000 : 4_800_000;
  }
  return fps >= 50 ? 5_000_000 : 3_200_000;
}

function yieldFrameLoop(stepIdx = 0): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, stepIdx % 8 === 0 ? 4 : 0);
  });
}

async function probeSupportedVideoEncoderConfig(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<{ codec: string; muxerCodec: string; config: VideoEncoderConfig } | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }
  const candidates: Array<{ codec: string; muxerCodec: string }> = [
    { codec: 'vp09.00.41.08', muxerCodec: 'V_VP9' },
    { codec: 'vp09.00.10.08', muxerCodec: 'V_VP9' },
    { codec: 'vp8', muxerCodec: 'V_VP8' },
  ];

  for (const cand of candidates) {
    const withQuality: VideoEncoderConfig = {
      codec: cand.codec,
      width,
      height,
      bitrate,
      framerate: fps,
      latencyMode: 'quality',
    };
    try {
      const sup = await VideoEncoder.isConfigSupported(withQuality);
      if (sup.supported) {
        return { codec: cand.codec, muxerCodec: cand.muxerCodec, config: sup.config ?? withQuality };
      }
    } catch {
      // Retry without latencyMode below
    }

    const basicConfig: VideoEncoderConfig = {
      codec: cand.codec,
      width,
      height,
      bitrate,
      framerate: fps,
    };
    try {
      const sup = await VideoEncoder.isConfigSupported(basicConfig);
      if (sup.supported) {
        return { codec: cand.codec, muxerCodec: cand.muxerCodec, config: sup.config ?? basicConfig };
      }
    } catch {
      // Try next codec
    }
  }
  return null;
}

async function renderProjectAudioToBuffer(
  audioUrl: string,
  durationSec: number,
  offsetSeconds: number,
  volume: number
): Promise<AudioBuffer | null> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const OfflineCtx =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;
    if (!AudioCtx || !OfflineCtx) return null;

    const resp = await fetch(audioUrl);
    const arrayBuf = await resp.arrayBuffer();
    const tempCtx = new AudioCtx();
    const decoded = await tempCtx.decodeAudioData(arrayBuf.slice(0));
    await tempCtx.close().catch(() => {});

    const sampleRate = 48000;
    const totalSamples = Math.max(960, Math.ceil(durationSec * sampleRate));
    const offline = new OfflineCtx(2, totalSamples, sampleRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    const gain = offline.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));
    src.connect(gain);
    gain.connect(offline.destination);
    const safeOffset = Math.max(0, Math.min(decoded.duration, offsetSeconds || 0));
    src.start(0, safeOffset, durationSec);
    return await offline.startRendering();
  } catch {
    return null;
  }
}

export async function exportAnimationWebM(
  project: Project,
  options?: VideoExportOptions
): Promise<boolean> {
  const resolutionPreset: VideoResolutionPreset = options?.resolution ?? '1080p';
  const fpsPreset: VideoFpsPreset = options?.fps ?? 60;
  const { width: outW, height: outH, label: resolutionLabel } = computeVideoExportDimensions(
    project.width,
    project.height,
    resolutionPreset
  );
  const projectFps = Math.max(1, project.fps || 12);
  const exportFps =
    fpsPreset === 60 ? 60 : fpsPreset === 30 ? 30 : Math.max(1, Math.min(60, projectFps));

  const timing = computeTimelineTiming(
    project.frames,
    projectFps,
    project.playbackSpeedMultiplier ?? 1
  );
  const loopDurationSec = Math.max(0.05, timing.totalDurationSec);

  const totalLoops =
    options?.loops ??
    (project.audio?.dataUrl && project.audio.syncToAudio
      ? 1
      : project.frames.length <= 24
      ? 2
      : 1);
  const durationSec = Math.max(0.15, loopDurationSec * totalLoops);
  const totalSteps = Math.max(1, Math.round(durationSec * exportFps));
  const bitrate = resolveVideoBitrate(outW, outH, exportFps);

  const report = (
    percent: number,
    renderedFrames: number,
    etaSeconds: number | null,
    stage: VideoExportProgress['stage']
  ) => {
    options?.onProgress?.({
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      renderedFrames,
      totalFrames: totalSteps,
      etaSeconds,
      stage,
      resolutionLabel,
      fps: exportFps,
    });
  };

  report(0, 0, null, 'preparing');

  // Preload project bitmaps in bounded chunks; if >96 unique bitmaps exist, preload first batch and stream ahead during export
  const uniqueAssetUrls = Array.from(
    new Set(
      project.frames.flatMap((frame) =>
        frame.elements.map((el) => el.dataUrl).filter((u): u is string => Boolean(u))
      )
    )
  );
  if (uniqueAssetUrls.length <= 96) {
    await preloadBitmapsAsync(uniqueAssetUrls);
  } else {
    const initialSlice = project.frames
      .slice(0, 24)
      .flatMap((f) => f.elements.map((el) => el.dataUrl).filter((u): u is string => Boolean(u)));
    await preloadBitmapsAsync(initialSlice);
  }

  if (
    project.dynamicBackground?.enabled &&
    project.dynamicBackground.presetId === 'custom-image' &&
    project.dynamicBackground.customMeta?.imageDataUrl
  ) {
    await preloadCustomDynamicBgImage(project.dynamicBackground.customMeta.imageDataUrl);
  }

  if (options?.signal?.aborted) return false;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    releaseCanvasBackingStore(canvas);
    return false;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const useCamera = Boolean(
    project.cameraEnabled && project.cameraKeyframes && project.cameraKeyframes.length > 0
  );
  const scaleX = outW / Math.max(1, project.width);
  const scaleY = outH / Math.max(1, project.height);

  const drawExportStep = (stepIdx: number) => {
    const tSec = stepIdx / exportFps;
    const loopedTime = tSec % loopDurationSec;
    const frameIdx = findFrameIndexAtTime(timing, loopedTime);
    const cam = useCamera ? evaluateCameraAtFrame(project, frameIdx) : null;

    ctx.save();
    ctx.fillStyle =
      project.paperColor && project.paperColor !== 'transparent' ? project.paperColor : '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.scale(scaleX, scaleY);
    renderCompositeCanvas(ctx, project.width, project.height, {
      paperColor: project.paperColor,
      paperCheckerboard: project.paperCheckerboard || project.paperColor === 'transparent',
      layers: project.layers,
      frames: project.frames,
      currentFrameIndex: frameIdx,
      onionSkin: false,
      showGrid: false,
      cameraTransform: cam,
      compositorNodes: project.compositorNodes,
      multiplaneCamera: project.multiplaneCamera,
      dynamicBackground: project.dynamicBackground,
      liveTimeSec: tSec,
      liveFast: false,
    });
    ctx.restore();
  };

  // PRIMARY ENGINE: Offline WebCodecs (VideoEncoder + optional Opus AudioEncoder + webm-muxer)
  // Guarantees exact 60fps/30fps timestamps with 0 dropped frames regardless of device speed.
  const encoderChoice = await probeSupportedVideoEncoderConfig(outW, outH, exportFps, bitrate);
  if (encoderChoice) {
    let audioBuffer: AudioBuffer | null = null;
    let opusSupported = false;
    if (project.audio?.dataUrl && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
      try {
        const audioSup = await AudioEncoder.isConfigSupported({
          codec: 'opus',
          sampleRate: 48000,
          numberOfChannels: 2,
          bitrate: 128_000,
        });
        if (audioSup.supported) {
          audioBuffer = await renderProjectAudioToBuffer(
            project.audio.dataUrl,
            durationSec,
            project.audio.offsetSeconds || 0,
            project.audio.volume ?? 1
          );
          opusSupported = audioBuffer !== null;
        }
      } catch {
        audioBuffer = null;
        opusSupported = false;
      }
    }

    if (options?.signal?.aborted) return false;

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: encoderChoice.muxerCodec,
        width: outW,
        height: outH,
        frameRate: exportFps,
      },
      ...(opusSupported
        ? {
            audio: {
              codec: 'A_OPUS',
              numberOfChannels: 2,
              sampleRate: 48000,
            },
          }
        : {}),
      firstTimestampBehavior: 'offset',
    });

    let encoderFatalError: Error | null = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        encoderFatalError = err instanceof Error ? err : new Error(String(err));
      },
    });
    videoEncoder.configure(encoderChoice.config);

    let audioEncoder: AudioEncoder | null = null;
    if (opusSupported) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: () => {
          // Non-fatal: continue video muxing if audio encoder fails
        },
      });
      audioEncoder.configure({
        codec: 'opus',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 128_000,
      });
    }

    const startWall = performance.now();
    const frameDurationUs = Math.round(1_000_000 / exportFps);
    const keyInterval = Math.max(15, exportFps);

    try {
      let lastPreloadedChunkIdx = -1;
      for (let k = 0; k < totalSteps; k++) {
        if (options?.signal?.aborted || encoderFatalError) {
          try {
            videoEncoder.close();
            audioEncoder?.close();
          } catch {
            // ignore
          }
          if (options?.signal?.aborted) {
            releaseCanvasBackingStore(canvas);
            return false;
          }
          throw encoderFatalError || new Error('Video encoder error');
        }

        if (uniqueAssetUrls.length > 96) {
          const tSec = k / exportFps;
          const frameIdx = findFrameIndexAtTime(timing, tSec % loopDurationSec);
          const chunkIdx = Math.floor(frameIdx / 16);
          if (chunkIdx !== lastPreloadedChunkIdx) {
            lastPreloadedChunkIdx = chunkIdx;
            const startF = chunkIdx * 16;
            const batchUrls = project.frames
              .slice(startF, startF + 24)
              .flatMap((f) =>
                f.elements.map((el) => el.dataUrl).filter((u): u is string => Boolean(u))
              );
            if (batchUrls.length > 0) {
              await preloadBitmapsAsync(batchUrls);
            }
          }
        }

        // Prevent encoder queue buildup on 1080p 60fps exports with fatal-error & timeout guard
        const queueWaitStart = performance.now();
        while (videoEncoder.encodeQueueSize > 6) {
          if (encoderFatalError) throw encoderFatalError;
          if (performance.now() - queueWaitStart > 12000) {
            throw new Error('Video encoder queue stalled');
          }
          await new Promise((r) => setTimeout(r, 8));
          if (options?.signal?.aborted) {
            try {
              videoEncoder.close();
              audioEncoder?.close();
            } catch {
              // ignore
            }
            releaseCanvasBackingStore(canvas);
            return false;
          }
        }

        drawExportStep(k);
        const timestampUs = Math.round((k * 1_000_000) / exportFps);
        const vf = new VideoFrame(canvas, {
          timestamp: timestampUs,
          duration: frameDurationUs,
        });
        videoEncoder.encode(vf, { keyFrame: k % keyInterval === 0 });
        vf.close();

        const done = k + 1;
        const elapsedMs = performance.now() - startWall;
        const eta =
          done >= 3
            ? Math.max(1, Math.ceil(((totalSteps - done) * elapsedMs) / (done * 1000)))
            : null;
        report((done / totalSteps) * (opusSupported ? 90 : 95), done, eta, 'rendering');

        // Yield cleanly so spinner, progress bar, GC, and cancel remain responsive
        await yieldFrameLoop(k);
      }

      if (audioEncoder && audioBuffer) {
        report(92, totalSteps, 1, 'audio');
        const ch0 = audioBuffer.getChannelData(0);
        const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
        const totalSamples = audioBuffer.length;
        const chunkFrames = 960; // 20ms @ 48kHz
        for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
          const count = Math.min(chunkFrames, totalSamples - offset);
          const planar = new Float32Array(count * 2);
          planar.set(ch0.subarray(offset, offset + count), 0);
          planar.set(ch1.subarray(offset, offset + count), count);
          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate: 48000,
            numberOfFrames: count,
            numberOfChannels: 2,
            timestamp: Math.round((offset / 48000) * 1_000_000),
            data: planar,
          });
          audioEncoder.encode(audioData);
          audioData.close();
        }
        await audioEncoder.flush();
        audioEncoder.close();
      }

      report(97, totalSteps, 1, 'finalizing');
      await videoEncoder.flush();
      videoEncoder.close();
      muxer.finalize();

      report(100, totalSteps, 0, 'finalizing');
      const blob = new Blob([target.buffer], { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
      triggerDownload(url, `${safeName}_${resolutionPreset}_${exportFps}fps.webm`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      releaseCanvasBackingStore(canvas);
      return true;
    } catch {
      try {
        if (videoEncoder.state !== 'closed') videoEncoder.close();
        if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
      } catch {
        // ignore
      }
      // Fall through to high-bitrate MediaRecorder fallback if WebCodecs fails at runtime
    }
  }

  // FALLBACK ENGINE: High-Bitrate Drift-Compensated MediaRecorder
  if (typeof MediaRecorder === 'undefined') {
    releaseCanvasBackingStore(canvas);
    return false;
  }

  const supportsManualStream =
    typeof (canvas as unknown as { captureStream: (fps?: number) => MediaStream }).captureStream ===
    'function';
  if (!supportsManualStream) {
    releaseCanvasBackingStore(canvas);
    return false;
  }

  const videoStream = canvas.captureStream(0);
  const videoTrack = videoStream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const useManualTrackFrame = typeof videoTrack?.requestFrame === 'function';
  const activeStream = useManualTrackFrame ? videoStream : canvas.captureStream(exportFps);

  let audioEl: HTMLAudioElement | null = null;
  let audioCtx: AudioContext | null = null;
  let combinedStream: MediaStream = activeStream;

  if (project.audio?.dataUrl) {
    try {
      audioEl = new Audio(project.audio.dataUrl);
      audioEl.crossOrigin = 'anonymous';
      audioEl.volume = Math.max(0, Math.min(1, project.audio.volume ?? 1));
      await new Promise<void>((res) => {
        if (!audioEl) return res();
        const timer = setTimeout(res, 1500);
        audioEl.onloadeddata = () => {
          clearTimeout(timer);
          res();
        };
        audioEl.onerror = () => {
          clearTimeout(timer);
          res();
        };
      });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && audioEl) {
        audioCtx = new AudioCtx();
        const src = audioCtx.createMediaElementSource(audioEl);
        const dest = audioCtx.createMediaStreamDestination();
        src.connect(dest);
        src.connect(audioCtx.destination);
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          combinedStream = new MediaStream([
            ...activeStream.getVideoTracks(),
            ...audioTracks,
          ]);
        }
      }
    } catch {
      // Fallback to video-only stream
    }
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: bitrate,
  });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    let aborted = false;
    const onAbort = () => {
      aborted = true;
      if (recorder.state !== 'inactive') recorder.stop();
    };
    options?.signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onstop = () => {
      options?.signal?.removeEventListener('abort', onAbort);
      if (audioEl) {
        audioEl.pause();
        audioEl.src = '';
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      releaseCanvasBackingStore(canvas);
      if (aborted) {
        resolve(false);
        return;
      }
      report(100, totalSteps, 0, 'finalizing');
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
      triggerDownload(url, `${safeName}_${resolutionPreset}_${exportFps}fps.webm`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      resolve(true);
    };

    recorder.start(250);
    if (audioEl && project.audio) {
      audioEl.currentTime = Math.max(0, project.audio.offsetSeconds || 0);
      audioEl.play().catch(() => {});
    }

    let idx = 0;
    const frameIntervalMs = 1000 / exportFps;
    const startWall = performance.now();

    const drawNext = () => {
      if (aborted) return;
      drawExportStep(idx);
      if (useManualTrackFrame) {
        videoTrack.requestFrame?.();
      }
      idx++;
      const elapsedMs = performance.now() - startWall;
      const eta =
        idx >= 3
          ? Math.max(1, Math.ceil(((totalSteps - idx) * elapsedMs) / (idx * 1000)))
          : null;
      report((idx / totalSteps) * 96, idx, eta, 'rendering');

      if (idx < totalSteps) {
        const nextDeadlineMs = startWall + idx * frameIntervalMs;
        const waitMs = Math.max(4, Math.round(nextDeadlineMs - performance.now()));
        setTimeout(drawNext, waitMs);
      } else {
        report(98, totalSteps, 1, 'finalizing');
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, Math.max(40, Math.round(frameIntervalMs)));
      }
    };

    drawNext();
  });
}

function stampCustomBrush(
  ctx: CanvasRenderingContext2D,
  brushCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  _tintColor: string
) {
  const w = Math.max(6, Math.ceil(size * 2));
  const h = Math.max(6, Math.ceil(size * 2));
  ctx.drawImage(brushCanvas, x - w / 2, y - h / 2, w, h);
}

export function clearAllBitmapCaches(): number {
  const total =
    bitmapCache.size +
    bitmapDownscaleCache.size +
    softStampCache.size +
    tintedCustomBrushCache.size +
    tintedGrainTileCache.size +
    texturedStampCache.size +
    committedLayerCache.size +
    frameRigMeshCache.size;
  bitmapCache.clear();
  bitmapDownscaleCache.clear();
  softStampCache.clear();
  tintedCustomBrushCache.clear();
  tintedGrainTileCache.clear();
  texturedStampCache.clear();
  committedLayerCache.clear();
  frameRigMeshCache.clear();
  return total;
}

function escapeXmlAttr(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function exportFrameSvg(project: Project, frameIndex: number): boolean {
  const frame = project.frames[frameIndex];
  if (!frame) return false;
  const w = project.width;
  const h = project.height;
  const layerMap = new Map<string, LayerMeta>(project.layers.map((l) => [l.id, l]));

  const parts: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
  ];
  if (project.paperColor && project.paperColor !== 'transparent') {
    parts.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="${escapeXmlAttr(project.paperColor)}" />`);
  }

  for (const layer of project.layers) {
    if (!layer.visible) continue;
    const layerEls = frame.elements.filter((el) => el.layerId === layer.id);
    if (layerEls.length === 0) continue;

    parts.push(`<g id="${escapeXmlAttr(layer.name)}" opacity="${layer.opacity ?? 1}">`);
    for (const el of layerEls) {
      if (el.subLayer === 'color-art' && layer.colorArtVisible === false) continue;
      if (el.subLayer !== 'color-art' && layer.lineArtVisible === false) continue;
      const op = el.opacity ?? 1;
      const fill = el.fill && el.fill !== 'transparent' ? escapeXmlAttr(el.fill) : 'none';
      const stroke = el.stroke && el.stroke !== 'transparent' ? escapeXmlAttr(el.stroke) : 'none';
      const sw = el.strokeWidth ?? 0;

      if (el.type === 'circle') {
        const r = Math.max(1, el.radius ?? 20);
        parts.push(
          `<circle cx="${el.x}" cy="${el.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${op}" />`
        );
      } else if (el.type === 'rect') {
        parts.push(
          `<rect x="${el.x}" y="${el.y}" width="${el.width ?? 40}" height="${el.height ?? 40}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" opacity="${op}" />`
        );
      } else if (el.type === 'line') {
        parts.push(
          `<line x1="${el.x}" y1="${el.y}" x2="${el.endX ?? el.x}" y2="${el.endY ?? el.y}" stroke="${stroke}" stroke-width="${Math.max(1, sw)}" stroke-linecap="round" opacity="${op}" />`
        );
      } else if (el.type === 'star') {
        const outerR = Math.max(4, el.radius ?? 24);
        const innerR = outerR * 0.45;
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          pts.push(`${(el.x + Math.cos(a) * r).toFixed(1)},${(el.y + Math.sin(a) * r).toFixed(1)}`);
        }
        parts.push(
          `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" opacity="${op}" />`
        );
      } else if ((el.type === 'path' || el.type === 'lasso-fill') && Array.isArray(el.points) && el.points.length >= 2) {
        const d = el.points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ') + (el.type === 'lasso-fill' ? ' Z' : '');
        parts.push(
          `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}" />`
        );
      } else if ((el.type === 'bitmap' || el.type === 'fill') && el.dataUrl) {
        const bw = el.width ?? w;
        const bh = el.height ?? h;
        parts.push(
          `<image href="${escapeXmlAttr(el.dataUrl)}" x="${el.x}" y="${el.y}" width="${bw}" height="${bh}" opacity="${op}" />`
        );
      }
    }
    parts.push(`</g>`);
  }

  void layerMap;
  parts.push(`</svg>`);

  const blob = new Blob([parts.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeName = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '_');
  triggerDownload(url, `${safeName}_frame_${frameIndex + 1}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

