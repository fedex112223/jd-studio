import express from 'express';
import crypto from 'crypto';
import fs from 'fs/promises';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import {
  DEFAULT_JD_ARTWORK_BASE_URL,
  normalizeJdArtworkApiBaseUrl,
  parseJdArtworkMaterialsPayload,
  parseRedeemAccessTokenResponse,
  parseVerifyAccessTokenResponse,
} from './src/utils/jdArtworkPure.ts';

dotenv.config();

// Prevent Node 22 Happy Eyeballs from stalling in environments where IPv4 is blocked and IPv6 is active,
// while preserving standard Happy Eyeballs on Render (where IPv4 is primary).
if (!process.env.RENDER && typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '60mb' }));

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Firebase-Id-Token, X-Owner-Device-Secret, X-JD-Creator-Token'
  );
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

function getCleanApiKey(): string {
  const raw =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '');
}

function getAiClient(): GoogleGenAI {
  const apiKey = getCleanApiKey();
  if (!apiKey) {
    throw new Error(
      'Falta configurar GEMINI_API_KEY en el servidor. En AI Studio agrégala en Settings > Secrets; en Render agrégala en Environment > Environment Variables (sin comillas) y vuelve a desplegar.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanJsonResponse(raw: string | undefined): string {
  const trimmed = (raw || '{}').trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim() || '{}';
  }
  return trimmed;
}

function isTransientGeminiError(err: any): boolean {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET') ||
    msg.includes('fetch failed') ||
    msg.includes('Timeout')
  );
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms (${label})`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let hydrogenCooldownUntil = 0;

async function generateWithRetryAndFallback(
  ai: GoogleGenAI,
  requestFactory: (model: string, thinkingLevel: 'low' | 'high' | 'none') => any,
  preferredThinking: 'low' | 'high' = 'low'
) {
  const skipHydrogen = Date.now() < hydrogenCooldownUntil;
  const hydrogenTimeout = preferredThinking === 'high' ? 20000 : 11000;
  const attempts: {
    model: string;
    thinkingLevel: 'low' | 'high' | 'none';
    delayMs: number;
    timeoutMs: number;
  }[] = skipHydrogen
    ? [
        { model: 'gemini-3.1-flash-lite', thinkingLevel: 'none', delayMs: 0, timeoutMs: 20000 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: 'none', delayMs: 500, timeoutMs: 20000 },
      ]
    : [
        {
          model: 'gemini-4-hydrogen',
          thinkingLevel: preferredThinking,
          delayMs: 0,
          timeoutMs: hydrogenTimeout,
        },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: 'none', delayMs: 0, timeoutMs: 20000 },
        { model: 'gemini-3.1-flash-lite', thinkingLevel: 'none', delayMs: 500, timeoutMs: 20000 },
      ];

  let lastError: any = null;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const params = requestFactory(attempt.model, attempt.thinkingLevel);
      return await withTimeout(ai.models.generateContent(params), attempt.timeoutMs, attempt.model);
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      console.warn(`Gemini attempt failed (${attempt.model}):`, msg.slice(0, 180));
      if (attempt.model === 'gemini-4-hydrogen') {
        hydrogenCooldownUntil = Date.now() + 180_000;
      }
      if (!isTransientGeminiError(err)) {
        throw err;
      }
    }
  }
  throw lastError || new Error('No se pudo obtener respuesta de Gemini.');
}

function serverClamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function serverCurveProgress(t: number, curve: string): number {
  const u = serverClamp(t, 0, 1);
  if (curve === 'linear') return u;
  if (curve === 'anticipate_snap') {
    if (u < 0.22) return -0.14 * Math.sin((u / 0.22) * Math.PI);
    const s = (u - 0.22) / 0.78;
    return 1 - Math.pow(1 - s, 3);
  }
  if (curve === 'elastic_bounce') {
    if (u === 0 || u === 1) return u;
    return Math.pow(2, -8 * u) * Math.sin(((u - 0.1) * (2 * Math.PI)) / 0.4) + 1;
  }
  if (curve === 'float_wave') return 0.5 - 0.5 * Math.cos(u * Math.PI);
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
}

function repairServerPlanGeometry(
  parsed: any,
  opts: {
    w: number;
    h: number;
    targetFrameCount: number | 'auto';
    motionCurve: string;
    autoRepairGeometry: boolean;
    mode: string;
  }
) {
  if (!parsed || typeof parsed !== 'object') return parsed;
  const { w, h, targetFrameCount, motionCurve, autoRepairGeometry, mode } = opts;

  if (!parsed.cognitiveAnalysis || typeof parsed.cognitiveAnalysis !== 'object') {
    parsed.cognitiveAnalysis = {
      sceneIntent: String(parsed.sceneTitle || 'Producción animada dirigida'),
      silhouetteCheck: 'Silueta separada con lectura clara entre contornos y rellenos.',
      motionPhysicsArc: `Curva de movimiento ${motionCurve} aplicada con continuidad entre poses.`,
      timingBreakdown: Array.isArray(parsed.frames)
        ? `${parsed.frames.length} fotogramas secuenciales con espaciado progresivo.`
        : 'Planificación temporal de escena.',
      spatialAnchorSummary: `Escenario calibrado para lienzo ${w}x${h} px.`,
      lightingMood: 'Contraste legible entre tinta principal y color base.',
    };
  } else {
    parsed.cognitiveAnalysis = {
      sceneIntent: String(parsed.cognitiveAnalysis.sceneIntent || parsed.sceneTitle || 'Escena animada'),
      silhouetteCheck: String(parsed.cognitiveAnalysis.silhouetteCheck || 'Silueta clara y balanceada.'),
      motionPhysicsArc: String(parsed.cognitiveAnalysis.motionPhysicsArc || `Arco de movimiento ${motionCurve}.`),
      timingBreakdown: String(parsed.cognitiveAnalysis.timingBreakdown || 'Timing progresivo por poses.'),
      spatialAnchorSummary: String(parsed.cognitiveAnalysis.spatialAnchorSummary || `Lienzo ${w}x${h} px.`),
      lightingMood: String(parsed.cognitiveAnalysis.lightingMood || 'Iluminación de estudio equilibrada.'),
    };
  }

  if (!autoRepairGeometry || mode === 'critique' || !Array.isArray(parsed.frames)) {
    return parsed;
  }

  const minStroke = Math.max(2, Math.round(Math.min(w, h) * 0.0025));
  const rawFrames = parsed.frames as any[];
  const indices = rawFrames.map((f) => Math.round(Number(f?.frameIndex) || 0));
  const hasZero = indices.some((i) => i === 0);
  const minIdx = indices.length > 0 ? Math.min(...indices) : 0;
  const shift = rawFrames.length > 0 && !hasZero && minIdx >= 1 ? 1 : 0;

  const byIdx = new Map<number, any>();
  for (let i = 0; i < rawFrames.length; i++) {
    const f = rawFrames[i];
    if (!f || !Array.isArray(f.elements)) continue;
    const fIdx = Math.max(0, Math.round(Number(f.frameIndex ?? i) - shift));
    const repairedEls = f.elements.map((el: any) => {
      const type = ['path', 'lasso-fill', 'circle', 'rect', 'line', 'star'].includes(String(el?.type))
        ? String(el.type)
        : 'path';
      const x = serverClamp(Number(el?.x ?? w / 2), -w * 0.25, w * 1.25);
      const y = serverClamp(Number(el?.y ?? h / 2), -h * 0.25, h * 1.25);
      let fill = typeof el?.fill === 'string' && el.fill.trim().toLowerCase() !== 'none' ? el.fill.trim() : 'transparent';
      let stroke = typeof el?.stroke === 'string' && el.stroke.trim().toLowerCase() !== 'none' ? el.stroke.trim() : '#111827';
      let strokeWidth = Number(el?.strokeWidth) || 0;
      if (type === 'path' || type === 'line') {
        if (stroke === 'transparent') stroke = fill !== 'transparent' ? fill : '#111827';
        if (strokeWidth < minStroke) strokeWidth = Math.max(4, minStroke);
        if (type === 'path') fill = 'transparent';
      } else if (type === 'lasso-fill') {
        if (fill === 'transparent') fill = stroke !== 'transparent' ? stroke : '#cbd5e1';
      }

      let points = Array.isArray(el?.points)
        ? el.points
            .filter((p: any) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)))
            .map((p: any) => ({
              x: serverClamp(Number(p.x), -w * 0.25, w * 1.25),
              y: serverClamp(Number(p.y), -h * 0.25, h * 1.25),
            }))
        : undefined;

      if ((type === 'path' || type === 'lasso-fill') && (!points || points.length < 2)) {
        const rx = serverClamp(Number(el?.radius || 28), 8, w * 0.4);
        points = Array.from({ length: 9 }, (_, step) => {
          const a = (step / 8) * Math.PI * 2;
          return { x: Math.round(x + Math.cos(a) * rx), y: Math.round(y + Math.sin(a) * rx) };
        });
      }

      return {
        ...el,
        type,
        x,
        y,
        fill,
        stroke,
        strokeWidth,
        ...(points ? { points } : {}),
      };
    });
    byIdx.set(fIdx, { ...f, frameIndex: fIdx, elements: repairedEls });
  }

  const expectedCount =
    typeof targetFrameCount === 'number'
      ? targetFrameCount
      : Math.max(byIdx.size, Number(parsed.recommendedFrameCount) || 0);

  if (expectedCount > 0 && byIdx.size > 0) {
    const keys = Array.from(byIdx.keys()).sort((a, b) => a - b);
    const completed: any[] = [];
    for (let k = 0; k < expectedCount; k++) {
      if (byIdx.has(k)) {
        completed.push(byIdx.get(k));
        continue;
      }
      let prevK = keys[0];
      let nextK = keys[keys.length - 1];
      for (const existingK of keys) {
        if (existingK < k) prevK = existingK;
        if (existingK > k) {
          nextK = existingK;
          break;
        }
      }
      const prevF = byIdx.get(prevK);
      const nextF = byIdx.get(nextK) || prevF;
      const rawT = nextK > prevK ? (k - prevK) / (nextK - prevK) : 0;
      const t = serverCurveProgress(rawT, motionCurve);
      const interpEls = (prevF?.elements || []).map((ea: any, idxEl: number) => {
        const eb = nextF?.elements?.[idxEl];
        if (!eb || ea.type !== eb.type) return { ...ea };
        const lerp = (a: number, b: number) => Math.round((a + (b - a) * t) * 10) / 10;
        const nextEl: any = {
          ...ea,
          x: lerp(Number(ea.x) || 0, Number(eb.x) || 0),
          y: lerp(Number(ea.y) || 0, Number(eb.y) || 0),
        };
        if (ea.endX !== undefined && eb.endX !== undefined) nextEl.endX = lerp(ea.endX, eb.endX);
        if (ea.endY !== undefined && eb.endY !== undefined) nextEl.endY = lerp(ea.endY, eb.endY);
        if (ea.radius !== undefined && eb.radius !== undefined) nextEl.radius = lerp(ea.radius, eb.radius);
        if (ea.width !== undefined && eb.width !== undefined) nextEl.width = lerp(ea.width, eb.width);
        if (ea.height !== undefined && eb.height !== undefined) nextEl.height = lerp(ea.height, eb.height);
        if (Array.isArray(ea.points) && Array.isArray(eb.points) && ea.points.length > 0 && eb.points.length > 0) {
          const cnt = Math.max(ea.points.length, eb.points.length);
          nextEl.points = Array.from({ length: cnt }, (_, pi) => {
            const pa = ea.points[Math.min(ea.points.length - 1, Math.round((pi / Math.max(1, cnt - 1)) * (ea.points.length - 1)))];
            const pb = eb.points[Math.min(eb.points.length - 1, Math.round((pi / Math.max(1, cnt - 1)) * (eb.points.length - 1)))];
            return { x: lerp(pa.x, pb.x), y: lerp(pa.y, pb.y) };
          });
        }
        return nextEl;
      });
      completed.push({
        frameIndex: k,
        actionLabel: `Inbetween F${k + 1}`,
        elements: interpEls,
      });
    }
    parsed.frames = completed;
    if (typeof targetFrameCount === 'number') {
      parsed.recommendedFrameCount = targetFrameCount;
    }
  } else {
    parsed.frames = Array.from(byIdx.values()).sort((a, b) => a.frameIndex - b.frameIndex);
  }

  return parsed;
}

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'jdstudio',
    aiConfigured: Boolean(getCleanApiKey()),
    timestamp: Date.now(),
  });
});

app.post('/api/gemini/storyboard', async (req, res) => {
  try {
    const { prompt, style } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Se requiere una descripción de la escena.' });
    }

    const ai = getAiClient();
    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents: `Eres Gyx Ai, directora profesional de animación 2D. Crea un guion gráfico (storyboard) de 4 fotogramas clave en español para la idea: "${prompt}" en estilo "${style || 'Animación 2D Sencilla'}".`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            timingTips: { type: Type.STRING },
            frames: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  frameNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  actionNotes: { type: Type.STRING },
                  suggestedColor: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    }));

    const data = JSON.parse(cleanJsonResponse(response.text));
    res.json(data);
  } catch (error: any) {
    console.error('Gemini storyboard error:', error);
    res.status(500).json({ error: error.message || 'No se pudo generar el storyboard.' });
  }
});

app.post('/api/gemini/animate-tips', async (req, res) => {
  try {
    const { elementDescription } = req.body;
    const ai = getAiClient();
    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents: `Eres Gyx Ai. Dame 3 consejos breves y prácticos en español sobre ritmo, anticipación y estirar/encoger (squash & stretch) para animar en 2D: "${elementDescription || 'personaje saltando'}".`,
    }));

    res.json({ tips: response.text });
  } catch (error: any) {
    console.error('Gemini tips error:', error);
    res.status(500).json({ error: error.message || 'No se pudieron obtener consejos.' });
  }
});

app.post('/api/gyx/direct', async (req, res) => {
  try {
    const {
      instruction,
      mode = 'produce',
      projectSummary,
      directorSettings = {},
      spatialDigest = null,
      activeLayerName = '',
      paletteHints = [],
      canvasPreviewBase64,
      history = [],
    } = req.body || {};

    if (!instruction || typeof instruction !== 'string' || !instruction.trim()) {
      return res.status(400).json({ error: 'Escribe una orden o idea para Gyx Ai.' });
    }

    const ai = getAiClient();
    const w = Number(projectSummary?.width) || 1280;
    const h = Number(projectSummary?.height) || 720;
    const fps = Number(projectSummary?.fps) || 12;
    const frameCount = Math.max(1, Number(projectSummary?.frameCount) || 4);
    const currentFrameIndex = Math.max(0, Number(projectSummary?.currentFrameIndex) || 0);
    const layerNames: string[] = Array.isArray(projectSummary?.layers)
      ? projectSummary.layers.map((l: any) => String(l.name || 'Capa'))
      : ['Boceto', 'Tinta'];

    const targetFrameCount =
      typeof directorSettings?.targetFrameCount === 'number'
        ? Math.max(1, Math.min(24, Math.round(directorSettings.targetFrameCount)))
        : 'auto';
    const targetFps =
      typeof directorSettings?.targetFps === 'number'
        ? Math.max(4, Math.min(60, Math.round(directorSettings.targetFps)))
        : 'auto';
    const applyScope = String(directorSettings?.applyScope || 'auto');
    const layerTarget = String(directorSettings?.layerTarget || 'auto');
    const artStyle = String(directorSettings?.artStyle || 'balanced');
    const detailLevel = String(directorSettings?.detailLevel || 'medium');
    const focusRegion = String(directorSettings?.focusRegion || 'full');
    const includeCamera = String(directorSettings?.includeCamera || 'no');
    const includeFx = String(directorSettings?.includeFx || 'auto');
    const preservePalette = Boolean(directorSettings?.preservePalette);
    const cognitionDepth = String(directorSettings?.cognitionDepth || 'deep');
    const motionCurve = String(directorSettings?.motionCurve || 'auto');
    const animationPrinciple = String(directorSettings?.animationPrinciple || 'auto');
    const autoRepairGeometry = directorSettings?.autoRepairGeometry !== false;

    const cleanPalette: string[] = Array.isArray(paletteHints)
      ? paletteHints.filter((c: unknown) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.trim())).slice(0, 12)
      : [];

    const regionBounds =
      focusRegion === 'center'
        ? `zona CENTRAL estricta: x entre ${Math.round(w * 0.24)} y ${Math.round(w * 0.76)}, y entre ${Math.round(h * 0.24)} y ${Math.round(h * 0.76)}`
        : focusRegion === 'closeup'
        ? `PRIMER PLANO grande centrado: x entre ${Math.round(w * 0.16)} y ${Math.round(w * 0.84)}, y entre ${Math.round(h * 0.1)} y ${Math.round(h * 0.9)} (el sujeto debe ocupar ~70% del alto)`
        : focusRegion === 'background'
        ? `ESCENARIO/FONDO amplio de borde a borde: x entre 0 y ${w}, y entre 0 y ${h}, priorizando capas con zDepth negativo (-120 a 0)`
        : focusRegion === 'ground_stage'
        ? `ESCENARIO CON SUELO FIRME: sitúa línea de horizonte/suelo alrededor de y=${Math.round(h * 0.76)} y apoya sombras de contacto sobre ese plano`
        : `encuadre completo equilibrado: x entre ${Math.round(w * 0.08)} y ${Math.round(w * 0.92)}, y entre ${Math.round(h * 0.08)} y ${Math.round(h * 0.92)}`;

    const detailSpec =
      detailLevel === 'simple'
        ? 'SIMPLE (4 a 6 elementos limpios, sombra de contacto y silueta clara)'
        : detailLevel === 'detailed'
        ? 'ALTA PRECISIÓN ANATÓMICA Y DE ESTUDIO (12 a 20 elementos por fotograma: silueta base en color-art, sombras cel-shading, brillos/rim-light, articulaciones claras y trazos secundarios de pelo/ropa/partículas en line-art)'
        : 'EQUILIBRADO DE PRODUCCIÓN (8 a 13 elementos por fotograma con sombra, cuerpo articulado y volumen en color-art + line-art)';

    const styleSpec =
      artStyle === 'sketch'
        ? 'BOCETO GESTUAL: usa brushStyle="pencil" o "rough-pencil", líneas de acción y construcción en azul/grafito (#334155 o #475569).'
        : artStyle === 'ink_sakuga'
        ? 'TINTA SAKUGA ANIME: usa brushStyle="gpen" en subLayer="line-art" con grosores expresivos y rellenos cel-shading en subLayer="color-art".'
        : artStyle === 'vector_geo'
        ? 'GEOMÉTRICO VECTORIAL LIMPIO: usa brushStyle="monoline", formas rect/circle/star/line muy nítidas y proporciones exactas.'
        : 'EQUILIBRADO DE ESTUDIO: combina brushStyle="gpen" para contornos y lasso-fill/circle para color y sombras.';

    const curveSpec =
      motionCurve === 'linear'
        ? 'LINEAL CONSTANTE: desplazamiento uniforme entre fotogramas (ideal para rotaciones o paneos mecánicos).'
        : motionCurve === 'anticipate_snap'
        ? 'ANTICIPACIÓN + IMPACTO RÁPIDO: en el primer 25% retrocede/comprime en dirección opuesta (anticipation), en el 50% dispara con velocidad/smear y asienta con overshoot.'
        : motionCurve === 'elastic_bounce'
        ? 'REBOTE ELÁSTICO: incluye compresión al impacto y un pequeño rebote/oscilación secundaria antes de estabilizarse.'
        : motionCurve === 'float_wave'
        ? 'ONDULACIÓN FLUIDA: movimiento sinusoidal suave con desfase en extremidades, capas o partículas.'
        : 'EASE-IN / EASE-OUT NATURAL: desacelera en poses extremas y acelera en los inbetweens centrales.';

    const principleSpec =
      animationPrinciple === 'squash_stretch'
        ? 'SQUASH & STRETCH CON CONSERVACIÓN DE VOLUMEN: cuando se estira en altura, reduce anchura proporcionalmente; al comprimir en impacto, ensancha horizontalmente manteniendo área constante.'
        : animationPrinciple === 'arcs_followthrough'
        ? 'ARCOS ORGÁNICOS Y ACCIÓN SECUNDARIA (FOLLOW-THROUGH): ninguna trayectoria en línea recta rígida; añade arrastre en cola, capa, cabello o brazos con 1-2 fotogramas de retraso.'
        : animationPrinciple === 'smear_impact'
        ? 'FRAMES DE IMPACTO Y SMEAR FX: en los fotogramas de máxima velocidad usa líneas de velocidad, estelas en color-art y alargamiento direccional.'
        : animationPrinciple === 'silhouette_pose'
        ? 'SILUETA EXPRESIVA LEGIBLE: separa extremidades del torso para que la silueta se entienda al 100% incluso en negro sólido.'
        : 'PRINCIPIOS INTEGRALES DE DISNEY/SAKUGA: aplica arcos naturales, squash & stretch sutil, sombra de contacto al suelo y separación figura-fondo.';

    const spatialSummaryText = spatialDigest
      ? [
          `ANÁLISIS ESPACIAL REAL DEL LIENZO EN FOTOGRAMA ACTIVO (F${(spatialDigest.activeFrameIndex ?? 0) + 1}):`,
          `- Elementos existentes: ${spatialDigest.totalElementsInActiveFrame ?? 0} (F anterior: ${spatialDigest.adjacentFramesPopulated?.prev ?? 0}, F siguiente: ${spatialDigest.adjacentFramesPopulated?.next ?? 0})`,
          spatialDigest.bbox
            ? `- Caja delimitadora (BBox) del dibujo actual: x=[${spatialDigest.bbox.minX}..${spatialDigest.bbox.maxX}], y=[${spatialDigest.bbox.minY}..${spatialDigest.bbox.maxY}], centro=(${spatialDigest.bbox.cx}, ${spatialDigest.bbox.cy}), tamaño=${spatialDigest.bbox.width}x${spatialDigest.bbox.height}px (${spatialDigest.bbox.coveragePercent}% del lienzo).`
            : `- El fotograma activo está vacío (0 trazos previos).`,
          Array.isArray(spatialDigest.dominantColors) && spatialDigest.dominantColors.length > 0
            ? `- Colores presentes en el dibujo actual: [${spatialDigest.dominantColors.join(', ')}]`
            : '',
          Array.isArray(spatialDigest.layerBreakdown)
            ? `- Desglose por capas: ${spatialDigest.layerBreakdown.map((l: any) => `${l.name}:${l.elementCount}el(L${l.lineArtCount}/C${l.colorArtCount},z=${l.zDepth})`).join(' | ')}`
            : '',
          `- Cámara actual: ${spatialDigest.cameraKeyframesCount ?? 0} keyframes | Nodos FX: ${spatialDigest.compositorNodesCount ?? 0}.`,
        ]
          .filter(Boolean)
          .join('\n')
      : '';

    const precisionDirectives: string[] = [
      `AJUSTES DE PRECISIÓN Y COGNICIÓN DEL DIRECTOR HUMANO:`,
      targetFrameCount !== 'auto'
        ? `- CANTIDAD EXACTA DE FOTOGRAMAS: Genera exactamente ${targetFrameCount} fotogramas numerados frameIndex: 0, 1, ..., ${targetFrameCount - 1}, y fija recommendedFrameCount=${targetFrameCount}. NO omitas ningún frameIndex.`
        : `- Cantidad de fotogramas: libre según la acción (4 a 8 fotogramas en produce/continue).`,
      targetFps !== 'auto'
        ? `- FPS EXACTO: Fija recommendedFps=${targetFps} y calibra los incrementos de posición por fotograma para ${targetFps} FPS.`
        : `- FPS recomendado: acorde al ritmo de la escena.`,
      applyScope === 'replace_active'
        ? `- ALCANCE: Usa mergeMode="replace_active".`
        : applyScope === 'append' || applyScope === 'from_current'
        ? `- ALCANCE: Usa mergeMode="append" (genera frameIndex empezando en 0).`
        : `- Alcance automático según el modo.`,
      layerTarget === 'active_only'
        ? `- CAPA DESTINO ESTRICTA: Dibuja TODOS los elementos en layerName="${activeLayerName || layerNames[0] || 'Capa 1'}" y deja layersToEnsure=[].`
        : layerTarget === 'separate_line_color'
        ? `- CAPAS SEPARADAS: Separa rellenos/luces/sombras en subLayer="color-art" y contornos/tinta en subLayer="line-art" (y separa Fondo vs Personaje/FX en layersToEnsure si conviene).`
        : `- Organización de capas clara (ej. Fondo con zDepth -80, Personaje zDepth 0, FX zDepth 60).`,
      `- ESTILO VISUAL: ${styleSpec}`,
      `- NIVEL DE DETALLE: ${detailSpec}`,
      `- REGIÓN Y COMPOSICIÓN EN LIENZO: ${regionBounds}.`,
      `- CURVA FÍSICA DE MOVIMIENTO: ${curveSpec}`,
      `- PRINCIPIO DE ANIMACIÓN PRIORITARIO: ${principleSpec}`,
      includeCamera === 'yes'
        ? `- CÁMARA OBLIGATORIA: Incluye al menos 2 keyframes en "cameraKeyframes" y enableCamera=true.`
        : includeCamera === 'no'
        ? `- SIN CÁMARA: Deja cameraKeyframes=[] y enableCamera=false. Todo debe permanecer fijo en el recuadro del lienzo sin paneos.`
        : `- Mantén la cámara fija neutral (x=0, y=0, zoom=1, rot=0) para no desplazar el recuadro del lienzo salvo que se pida expresamente paneo.`,
      includeFx === 'yes'
        ? `- EFECTOS FX OBLIGATORIOS: Incluye 1 a 3 nodos en "compositorNodes" (glow/bloom/tone/highlight) apuntando a capas existentes o creadas.`
        : includeFx === 'no'
        ? `- SIN NODOS FX: Deja compositorNodes=[].`
        : `- Nodos FX según convenga al modo.`,
      preservePalette && cleanPalette.length > 0
        ? `- PALETA ESTRICTA DEL PROYECTO: Usa principalmente estos colores hex [${cleanPalette.join(', ')}] (más tinta oscura/blanca para contorno y brillos).`
        : '',
    ].filter(Boolean);

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m: any) => `${m.role === 'user' ? 'Director Humano' : 'Gyx Ai'}: ${String(m.text || '').slice(0, 240)}`)
          .join('\n')
      : '';

    const systemInstruction = [
      'Eres Gyx Ai, Directora Cognitiva Suprema y Productora Jefe de Animación 2D dentro de JDstudio.',
      'Piensas como animadora senior de estudio (anatomía en construcción por masas, arcos parabólicos, conservación de volumen, perspectiva, jerarquía de silueta, iluminación y compositor).',
      'Hablas en español claro, preciso y profesional.',
      `Lienzo: ${w}x${h} px (centro exacto=${Math.round(w / 2)},${Math.round(h / 2)}), FPS=${fps}, fotogramas=${frameCount}, activo=F${currentFrameIndex + 1}, capa activa="${activeLayerName || layerNames[0] || 'Capa'}", capas=[${layerNames.join(', ')}].`,
      spatialSummaryText,
      'PROTOCOLO DE RAZONAMIENTO COGNITIVO ANTES DE DIBUJAR:',
      '1) Completa "cognitiveAnalysis" analizando intención escénica, silueta, arco físico, desglose temporal, anclaje espacial (usando el BBox real si existe) y atmósfera de luz.',
      '2) Construye los sujetos combinando subLayer="color-art" (volúmenes base, sombra de contacto bajo el sujeto, cel-shading, brillos) ANTES o JUNTO con subLayer="line-art" (contornos limpios, articulaciones, ojos/rasgos y líneas de acción).',
      '3) Mantén coherencia anatómica y proporcional entre TODOS los fotogramas: cabeza, torso, extremidades o piezas deben permanecer conectadas y moverse en arcos creíbles.',
      '4) CENTRADO Y PIVOTE ESTRICTO EN EL LIENZO:',
      `   - El centro de masa, pivote y centro del personaje o acción debe coincidir con el centro del lienzo (${Math.round(w / 2)}, ${Math.round(h / 2)}).`,
      `   - NUNCA sitúes los dibujos en los bordes ni fuera del recuadro del lienzo; mantén un margen seguro dentro de [${Math.round(w * 0.1)}..${Math.round(w * 0.9)}] y [${Math.round(h * 0.1)}..${Math.round(h * 0.9)}].`,
      '   - En ciclos o animaciones en bucle, el punto medio de movimiento debe permanecer en el centro del lienzo para que no se descoloque ni se corra de lugar al reproducir.',
      'REGLAS TÉCNICAS ESTRICTAS DE VECTORIZACIÓN:',
      '- frameIndex en "frames" y "cameraKeyframes" es SIEMPRE base 0 (0, 1, 2...).',
      '- mergeMode: "replace_active", "append" o "none".',
      '- En modo "produce" o "continue", cada fotograma debe tener elementos reales y diferenciados que produzcan movimiento claro.',
      '- "circle": x, y (centro), radius (>= 6), fill, stroke, strokeWidth.',
      '- "rect": x, y (sup-izq), width, height, fill, stroke, strokeWidth.',
      '- "line": x, y, endX, endY, stroke (#rrggbb), strokeWidth (>= 3), fill="transparent".',
      '- "star": x, y, radius, fill, stroke, strokeWidth.',
      '- "path" / "lasso-fill": SIEMPRE "points" con >= 4 puntos {x, y}. En "path" fill="transparent" y stroke visible; en "lasso-fill" fill visible y stroke="transparent".',
      '- Nunca uses "none" como color; usa "transparent" o #rrggbb.',
      ...precisionDirectives,
      'Responde SIEMPRE en JSON válido según el esquema.',
    ]
      .filter(Boolean)
      .join('\n');

    const promptText = [
      `MODO SOLICITADO: ${mode} | NIVEL COGNITIVO: ${cognitionDepth}`,
      spatialSummaryText,
      precisionDirectives.join('\n'),
      recentHistory ? `HISTORIAL RECIENTE:\n${recentHistory}` : '',
      `ORDEN DEL USUARIO PARA GYX AI:\n"${instruction.trim()}"`,
      'Ejecuta tu razonamiento cognitivo en "cognitiveAnalysis" y genera la animación/dirección completa con máxima coherencia geométrica y física.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const parts: any[] = [];
    if (typeof canvasPreviewBase64 === 'string' && canvasPreviewBase64.startsWith('data:image/')) {
      const match = canvasPreviewBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        });
      }
    }
    parts.push({ text: promptText });

    const requiresFrames = mode === 'produce' || mode === 'continue';
    const requiresFx = mode === 'fx_color' || (mode !== 'critique' && includeFx === 'yes');
    const requiresCamera = mode === 'camera_timing' || (mode !== 'critique' && includeCamera === 'yes');
    const requiredRootFields = ['sceneTitle', 'reply', 'directorNotes', 'cognitiveAnalysis', 'mergeMode'];
    if (requiresFrames) requiredRootFields.push('frames');
    if (requiresFx) requiredRootFields.push('compositorNodes');
    if (requiresCamera) requiredRootFields.push('cameraKeyframes');

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        sceneTitle: { type: Type.STRING, description: 'Título corto de la producción.' },
        reply: { type: Type.STRING, description: 'Respuesta de Gyx Ai explicando lo que desarrolló y dirigió.' },
        directorNotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Lista de 3 a 5 notas técnicas de dirección (ritmo, arcos, cámara, luz).',
        },
        cognitiveAnalysis: {
          type: Type.OBJECT,
          description: 'Razonamiento cognitivo estructurado antes de renderizar la escena.',
          properties: {
            sceneIntent: { type: Type.STRING, description: 'Objetivo narrativo y visual de la escena.' },
            silhouetteCheck: { type: Type.STRING, description: 'Lectura de silueta y separación figura-fondo.' },
            motionPhysicsArc: { type: Type.STRING, description: 'Trayectoria física, inercia, squash & stretch y arrastre.' },
            timingBreakdown: { type: Type.STRING, description: 'Distribución de anticipación, clímax e inbetweens por fotograma.' },
            spatialAnchorSummary: { type: Type.STRING, description: 'Anclaje respecto al lienzo y arte existente.' },
            lightingMood: { type: Type.STRING, description: 'Paleta de contraste, sombra de contacto y atmósfera.' },
          },
          required: [
            'sceneIntent',
            'silhouetteCheck',
            'motionPhysicsArc',
            'timingBreakdown',
            'spatialAnchorSummary',
            'lightingMood',
          ],
        },
        mergeMode: {
          type: Type.STRING,
          description: '"replace_active" para crear/reemplazar escena, "append" para añadir sobre lo existente, "none" si es solo análisis.',
        },
        recommendedFps: { type: Type.INTEGER },
        recommendedPaperColor: { type: Type.STRING },
        recommendedFrameCount: { type: Type.INTEGER },
        enableCamera: { type: Type.BOOLEAN },
        layersToEnsure: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              zDepth: { type: Type.NUMBER },
              blendMode: { type: Type.STRING },
            },
            required: ['name'],
          },
        },
        cameraKeyframes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              frameIndex: { type: Type.INTEGER },
              x: { type: Type.NUMBER },
              y: { type: Type.NUMBER },
              zoom: { type: Type.NUMBER },
              rotation: { type: Type.NUMBER },
              shake: { type: Type.NUMBER },
            },
            required: ['frameIndex', 'x', 'y', 'zoom', 'rotation', 'shake'],
          },
        },
        compositorNodes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kind: { type: Type.STRING, description: 'glow | bloom | tone | highlight' },
              name: { type: Type.STRING },
              targetLayerName: { type: Type.STRING },
              color: { type: Type.STRING },
              radius: { type: Type.NUMBER },
              intensity: { type: Type.NUMBER },
            },
            required: ['kind', 'name', 'targetLayerName'],
          },
        },
        frames: {
          type: Type.ARRAY,
          description: 'Lista obligatoria de fotogramas con los elementos vectoriales dibujados en el lienzo.',
          items: {
            type: Type.OBJECT,
            properties: {
              frameIndex: { type: Type.INTEGER },
              actionLabel: { type: Type.STRING },
              elements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    layerName: { type: Type.STRING },
                    subLayer: { type: Type.STRING, description: 'line-art o color-art' },
                    type: { type: Type.STRING, description: 'path | lasso-fill | circle | rect | line | star' },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                    endX: { type: Type.NUMBER },
                    endY: { type: Type.NUMBER },
                    radius: { type: Type.NUMBER },
                    points: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          x: { type: Type.NUMBER },
                          y: { type: Type.NUMBER },
                        },
                        required: ['x', 'y'],
                      },
                    },
                    fill: { type: Type.STRING },
                    stroke: { type: Type.STRING },
                    strokeWidth: { type: Type.NUMBER },
                    opacity: { type: Type.NUMBER },
                    brushStyle: { type: Type.STRING },
                  },
                  required: ['type', 'x', 'y', 'fill', 'stroke', 'strokeWidth'],
                },
              },
            },
            required: ['frameIndex', 'elements'],
          },
        },
      },
      required: requiredRootFields,
    };

    const preferredThinking: 'low' | 'high' =
      cognitionDepth === 'fast' ? 'low' : 'high';

    const buildRequest = (
      extraParts?: any[]
    ) => (model: string, thinkingLevel: 'low' | 'high' | 'none') => ({
      model,
      contents: {
        parts: extraParts && extraParts.length > 0 ? [...parts, ...extraParts] : parts,
      },
      config: {
        systemInstruction,
        ...(thinkingLevel === 'low'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : thinkingLevel === 'high'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
          : {}),
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

    const response = await generateWithRetryAndFallback(ai, buildRequest(), preferredThinking);
    let parsed = JSON.parse(cleanJsonResponse(response.text));

    const hasElements =
      Array.isArray(parsed?.frames) &&
      parsed.frames.some((f: any) => Array.isArray(f?.elements) && f.elements.length > 0);
    const hasNodes = Array.isArray(parsed?.compositorNodes) && parsed.compositorNodes.length > 0;
    const hasCamera = Array.isArray(parsed?.cameraKeyframes) && parsed.cameraKeyframes.length > 0;

    const missingRequiredAction =
      (requiresFrames && !hasElements) ||
      (requiresFx && !hasNodes && (mode === 'fx_color' ? !hasElements : true)) ||
      (requiresCamera && !hasCamera);

    if (missingRequiredAction) {
      const reminders: string[] = [];
      if (requiresFrames && !hasElements) {
        const expectedFramesText =
          targetFrameCount !== 'auto'
            ? `exactamente ${targetFrameCount} fotogramas (frameIndex 0..${targetFrameCount - 1})`
            : 'al menos 4 fotogramas (frameIndex 0, 1, 2, 3...)';
        reminders.push(
          `DEBES incluir ${expectedFramesText} en "frames" y cada fotograma DEBE contener varios objetos visibles en "elements" dentro de ${regionBounds}.`
        );
      }
      if (requiresCamera && !hasCamera) {
        reminders.push(
          'DEBES incluir al menos 2 keyframes en "cameraKeyframes" (frameIndex, x, y, zoom, rotation, shake) y enableCamera=true.'
        );
      }
      if (requiresFx && !hasNodes) {
        reminders.push(
          'DEBES incluir al menos 1 nodo en "compositorNodes" (glow, bloom, tone o highlight) apuntando a una capa existente.'
        );
      }
      console.warn(`Gyx Ai missing actionable fields for mode "${mode}"; retrying.`);
      const retryResp = await generateWithRetryAndFallback(
        ai,
        buildRequest([{ text: `IMPORTANTE: ${reminders.join(' ')}` }]),
        preferredThinking
      );
      const retryParsed = JSON.parse(cleanJsonResponse(retryResp.text));
      const retryHasEls =
        Array.isArray(retryParsed?.frames) &&
        retryParsed.frames.some((f: any) => Array.isArray(f?.elements) && f.elements.length > 0);
      const retryHasNodes =
        Array.isArray(retryParsed?.compositorNodes) && retryParsed.compositorNodes.length > 0;
      const retryHasCam =
        Array.isArray(retryParsed?.cameraKeyframes) && retryParsed.cameraKeyframes.length > 0;
      if (
        (requiresFrames && retryHasEls) ||
        (!requiresFrames && (retryHasNodes || retryHasCam || retryHasEls))
      ) {
        parsed = retryParsed;
      }
    }

    // Dual-pass Cognitive Refinement for Director Pro mode
    if (
      cognitionDepth === 'director_pro' &&
      mode !== 'critique' &&
      Array.isArray(parsed?.frames) &&
      parsed.frames.length > 0
    ) {
      try {
        const minTargetPerFrame = detailLevel === 'simple' ? 5 : detailLevel === 'detailed' ? 12 : 8;
        const avgEls =
          parsed.frames.reduce(
            (sum: number, f: any) => sum + (Array.isArray(f?.elements) ? f.elements.length : 0),
            0
          ) / Math.max(1, parsed.frames.length);

        const refinementNote = [
          'PASADA 2 — REFINAMIENTO COGNITIVO CINE PRO:',
          `Revisa críticamente tu borrador JSON anterior (promedio actual: ${avgEls.toFixed(1)} elementos/fotograma):`,
          JSON.stringify(parsed).slice(0, 12000),
          `MEJORA OBLIGATORIA EN ESTA PASADA 2:`,
          `1. Asegura al menos ${minTargetPerFrame} elementos bien articulados por fotograma (sombra de contacto en suelo, volumen base en color-art, cel-shading/luz de borde, contorno limpio en line-art y detalles secundarios con follow-through).`,
          `2. Verifica continuidad física entre fotogramas según la curva "${motionCurve}" y principio "${animationPrinciple}" (sin saltos bruscos ni extremidades desconectadas).`,
          `3. Devuelve el plan JSON completo mejorado manteniendo exactitud de coordenadas dentro de ${w}x${h}.`,
        ].join('\n');

        const refineResp = await generateWithRetryAndFallback(
          ai,
          buildRequest([{ text: refinementNote }]),
          'high'
        );
        const refinedParsed = JSON.parse(cleanJsonResponse(refineResp.text));
        const refinedHasEls =
          Array.isArray(refinedParsed?.frames) &&
          refinedParsed.frames.some((f: any) => Array.isArray(f?.elements) && f.elements.length > 0);
        if (refinedHasEls || (mode === 'camera_timing' && Array.isArray(refinedParsed?.cameraKeyframes))) {
          parsed = refinedParsed;
        }
      } catch (refineErr: any) {
        console.warn('Director Pro Pass 2 skipped safely:', String(refineErr?.message || refineErr).slice(0, 140));
      }
    }

    const finalPlan = repairServerPlanGeometry(parsed, {
      w,
      h,
      targetFrameCount,
      motionCurve,
      autoRepairGeometry,
      mode,
    });

    res.json(finalPlan);
  } catch (error: any) {
    console.error('Gyx Ai director error:', error);
    const rawMsg = String(error?.message || 'No se pudo completar la dirección de Gyx Ai.');
    if (rawMsg.includes('API_KEY') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
      return res.status(500).json({
        error:
          'Clave GEMINI_API_KEY no configurada o inválida en este servidor. En AI Studio revísala en Settings > Secrets; si estás en Render, agrégala en Environment > Environment Variables como GEMINI_API_KEY y haz Manual Deploy.',
      });
    }
    if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
      return res.status(503).json({
        error: 'El servicio de IA está saturado temporalmente. Intenta de nuevo en unos segundos.',
      });
    }
    res.status(500).json({ error: rawMsg });
  }
});

// ============================================================
// Encrypted Private Project Vaults API (Zero-Knowledge Server)
// ============================================================
const VAULT_STORAGE_DIR = path.resolve(__dirname, 'data', 'private-vaults');
const SAFE_VAULT_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;
const UNLOCK_RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const UNLOCK_MAX_FAILS = 10;
const unlockFailTracker = new Map<string, { count: number; resetAt: number }>();

const CREATOR_EMAIL = 'jonascapo283@gmail.com';
let cachedFirebaseProjectId: string | null = null;
let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getFirebaseProjectIdServer(): Promise<string> {
  if (cachedFirebaseProjectId) return cachedFirebaseProjectId;
  try {
    const raw = await fs.readFile(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed?.projectId === 'string' && parsed.projectId) {
      const projectId: string = parsed.projectId;
      cachedFirebaseProjectId = projectId;
      return projectId;
    }
  } catch {
    // ignore
  }
  return '';
}

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('No se pudieron obtener certificados de Firebase Auth.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = String(resp.headers.get('cache-control') || '');
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  cachedGoogleCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

async function verifyFirebaseIdTokenHeader(req: express.Request): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
} | null> {
  const token = String(req.headers['x-firebase-id-token'] || '').trim();
  if (!token || token.split('.').length !== 3) return null;
  try {
    const projectId = await getFirebaseProjectIdServer();
    if (!projectId) return null;
    const [headerB64, payloadB64, sigB64] = token.split('.');
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (header?.alg !== 'RS256' || typeof header?.kid !== 'string') return null;

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const sigOk = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
    if (!sigOk) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload?.aud !== projectId ||
      payload?.iss !== `https://securetoken.google.com/${projectId}` ||
      typeof payload?.sub !== 'string' ||
      !payload.sub ||
      typeof payload?.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload?.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return null;
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      emailVerified: payload.email_verified === true,
    };
  } catch {
    return null;
  }
}

function verifyOwnerDeviceSecret(req: express.Request, expectedHash?: string): boolean {
  if (!expectedHash) return false;
  const secret = String(req.headers['x-owner-device-secret'] || '').trim();
  if (!secret || secret.length < 16 || secret.length > 256) return false;
  try {
    const computed = crypto
      .createHash('sha256')
      .update(`owner-device:${secret}`)
      .digest('base64');
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(expectedHash, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

async function resolvePrivilegedVaultRole(
  req: express.Request,
  record: StoredServerVault
): Promise<'creator' | 'owner' | null> {
  const fbUser = await verifyFirebaseIdTokenHeader(req);
  if (fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL) {
    return 'creator';
  }
  if (fbUser && fbUser.emailVerified && record.ownerUid && fbUser.uid === record.ownerUid) {
    return 'owner';
  }
  if (verifyOwnerDeviceSecret(req, record.ownerDeviceHash)) {
    return 'owner';
  }
  return null;
}

interface StoredServerVault {
  id: string;
  publicName: string;
  ownerAlias?: string;
  ownerUid?: string;
  ownerDeviceHash?: string;
  mode: 'animation' | 'drawing';
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  layerCount: number;
  authSalt: string;
  serverAuthSalt: string;
  serverAuthHash: string;
  creatorDekBase64?: string;
  createdAt: number;
  updatedAt: number;
  crypto: {
    algorithm: 'AES-GCM';
    kdf: 'PBKDF2-SHA256';
    iterations: number;
    saltBase64: string;
    ivBase64: string;
    ciphertextBase64: string;
    wrappedDek?: string;
    keyVersion?: number;
  };
}

function resolveVaultFilePath(vaultId: string): string | null {
  if (typeof vaultId !== 'string' || !SAFE_VAULT_ID_RE.test(vaultId)) {
    return null;
  }
  const candidate = path.resolve(VAULT_STORAGE_DIR, `${vaultId}.json`);
  if (!candidate.startsWith(VAULT_STORAGE_DIR + path.sep)) {
    return null;
  }
  return candidate;
}

function toPublicSummary(v: StoredServerVault) {
  return {
    id: v.id,
    publicName: v.publicName,
    ownerAlias: v.ownerAlias,
    ownerUid: v.ownerUid,
    mode: v.mode,
    width: v.width,
    height: v.height,
    fps: v.fps,
    frameCount: v.frameCount,
    layerCount: v.layerCount,
    authSalt: v.authSalt,
    algorithm: v.crypto?.algorithm,
    kdf: v.crypto?.kdf,
    iterations: v.crypto?.iterations,
    saltBase64: v.crypto?.saltBase64,
    ivBase64: v.crypto?.ivBase64,
    wrappedDek: v.crypto?.wrappedDek,
    keyVersion: v.crypto?.keyVersion,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt,
  };
}

function extractBearerAuthProof(req: express.Request): string {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.body?.authProof === 'string') {
    return req.body.authProof.trim();
  }
  return '';
}

function hashServerAuthProof(authProof: string, salt: string): string {
  return crypto.scryptSync(authProof, salt, 32).toString('hex');
}

function verifyServerAuthProof(
  authProof: string,
  salt: string,
  expectedHex: string
): boolean {
  if (!authProof || authProof.length < 16 || authProof.length > 512) return false;
  try {
    const derived = crypto.scryptSync(authProof, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function validateCryptoPayload(raw: any): StoredServerVault['crypto'] | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.algorithm !== 'AES-GCM' || raw.kdf !== 'PBKDF2-SHA256') return null;
  const iterations = Math.round(Number(raw.iterations) || 0);
  if (iterations < 10000 || iterations > 2000000) return null;
  if (
    typeof raw.saltBase64 !== 'string' ||
    raw.saltBase64.length < 8 ||
    raw.saltBase64.length > 256 ||
    typeof raw.ivBase64 !== 'string' ||
    raw.ivBase64.length < 8 ||
    raw.ivBase64.length > 256 ||
    typeof raw.ciphertextBase64 !== 'string' ||
    raw.ciphertextBase64.length < 16
  ) {
    return null;
  }
  const wrappedDek =
    typeof raw.wrappedDek === 'string' && raw.wrappedDek.length >= 16 && raw.wrappedDek.length <= 512
      ? raw.wrappedDek
      : undefined;
  const keyVersion =
    raw.keyVersion === 2 ? 2 : raw.keyVersion === 1 ? 1 : undefined;
  return {
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    saltBase64: raw.saltBase64,
    ivBase64: raw.ivBase64,
    ciphertextBase64: raw.ciphertextBase64,
    ...(wrappedDek ? { wrappedDek } : {}),
    ...(keyVersion ? { keyVersion } : {}),
  };
}

function checkUnlockRateLimit(req: express.Request, vaultId: string): { allowed: boolean } {
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  const key = `${ip}:${vaultId}`;
  const now = Date.now();
  const entry = unlockFailTracker.get(key);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  return { allowed: entry.count < UNLOCK_MAX_FAILS };
}

function recordUnlockFailure(req: express.Request, vaultId: string): void {
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  const key = `${ip}:${vaultId}`;
  const now = Date.now();
  const entry = unlockFailTracker.get(key);
  if (!entry || now > entry.resetAt) {
    unlockFailTracker.set(key, { count: 1, resetAt: now + UNLOCK_RATE_LIMIT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearUnlockFailure(req: express.Request, vaultId: string): void {
  const ip = String(req.ip || req.socket?.remoteAddress || 'unknown');
  unlockFailTracker.delete(`${ip}:${vaultId}`);
}

async function ensureVaultStorageDir(): Promise<void> {
  await fs.mkdir(VAULT_STORAGE_DIR, { recursive: true });
}

async function readVaultRecord(vaultId: string): Promise<StoredServerVault | null> {
  const filePath = resolveVaultFilePath(vaultId);
  if (!filePath) return null;
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as StoredServerVault;
  } catch {
    return null;
  }
}

async function writeVaultRecord(vault: StoredServerVault): Promise<void> {
  await ensureVaultStorageDir();
  const filePath = resolveVaultFilePath(vault.id);
  if (!filePath) {
    throw new Error('Identificador de proyecto remoto cifrado inválido.');
  }
  const tmpPath = `${filePath}.tmp-${crypto.randomBytes(4).toString('hex')}`;
  await fs.writeFile(tmpPath, JSON.stringify(vault), 'utf8');
  await fs.rename(tmpPath, filePath);
}

function normalizeSearchableText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

app.get('/api/private-vaults', async (req, res) => {
  try {
    await ensureVaultStorageDir();
    const rawQ = typeof req.query?.q === 'string' ? req.query.q : '';
    const q = normalizeSearchableText(rawQ).slice(0, 100);
    const queryWords = q ? q.split(' ').filter(Boolean) : [];
    const entries = await fs.readdir(VAULT_STORAGE_DIR);
    const summaries = [];

    for (const file of entries) {
      if (!file.endsWith('.json')) continue;
      const id = file.slice(0, -5);
      const record = await readVaultRecord(id);
      if (!record) continue;

      if (queryWords.length > 0) {
        const haystack = normalizeSearchableText(
          `${record.publicName || ''} ${record.ownerAlias || ''} ${record.id || ''}`
        );
        const matchesAll = queryWords.every((word) => haystack.includes(word));
        if (!matchesAll) {
          continue;
        }
      }
      summaries.push(toPublicSummary(record));
    }

    summaries.sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({ vaults: summaries });
  } catch (err) {
    console.error('Error listing private vaults:', err);
    res.status(500).json({ error: 'No se pudo consultar la lista de proyectos remotos cifrados.' });
  }
});

app.post('/api/private-vaults', async (req, res) => {
  try {
    const body = req.body || {};
    const publicName =
      typeof body.publicName === 'string' ? body.publicName.trim().slice(0, 80) : '';
    const ownerAlias =
      typeof body.ownerAlias === 'string' ? body.ownerAlias.trim().slice(0, 50) : undefined;
    const ownerDeviceHash =
      typeof body.ownerDeviceHash === 'string' && body.ownerDeviceHash.length <= 128
        ? body.ownerDeviceHash.trim()
        : undefined;
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const ownerUid =
      fbUser && fbUser.emailVerified
        ? fbUser.uid
        : typeof body.ownerUid === 'string' && body.ownerUid.length <= 128
        ? body.ownerUid.trim()
        : undefined;
    const creatorDekBase64 =
      typeof body.creatorDekBase64 === 'string' &&
      body.creatorDekBase64.length >= 16 &&
      body.creatorDekBase64.length <= 256
        ? body.creatorDekBase64.trim()
        : undefined;
    const mode = body.mode === 'drawing' ? 'drawing' : 'animation';
    const width = Math.max(128, Math.min(4096, Math.round(Number(body.width) || 1080)));
    const height = Math.max(128, Math.min(4096, Math.round(Number(body.height) || 1920)));
    const fps = Math.max(1, Math.min(60, Math.round(Number(body.fps) || 12)));
    const frameCount = Math.max(1, Math.min(5000, Math.round(Number(body.frameCount) || 1)));
    const layerCount = Math.max(1, Math.min(200, Math.round(Number(body.layerCount) || 1)));
    const authSalt = typeof body.authSalt === 'string' ? body.authSalt.trim().slice(0, 128) : '';
    const authProof = typeof body.authProof === 'string' ? body.authProof.trim() : '';
    const cryptoPayload = validateCryptoPayload(body.crypto);

    if (!publicName) {
      return res.status(400).json({ error: 'El nombre público del proyecto es obligatorio.' });
    }
    if (!authSalt || !authProof || authProof.length < 16 || authProof.length > 512) {
      return res.status(400).json({ error: 'Falta verificación de contraseña válida.' });
    }
    if (!cryptoPayload) {
      return res.status(400).json({ error: 'Falta el paquete cifrado AES-GCM válido.' });
    }

    const requestedId =
      typeof body.id === 'string' && SAFE_VAULT_ID_RE.test(body.id) ? body.id : '';
    const vaultId =
      requestedId && !(await readVaultRecord(requestedId))
        ? requestedId
        : `pv-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const now = Date.now();
    const serverAuthSalt = crypto.randomBytes(16).toString('base64');
    const serverAuthHash = hashServerAuthProof(authProof, serverAuthSalt);

    const record: StoredServerVault = {
      id: vaultId,
      publicName,
      ownerAlias: ownerAlias || undefined,
      ownerUid: ownerUid || undefined,
      ownerDeviceHash: ownerDeviceHash || undefined,
      mode,
      width,
      height,
      fps,
      frameCount,
      layerCount,
      authSalt,
      serverAuthSalt,
      serverAuthHash,
      ...(creatorDekBase64 ? { creatorDekBase64 } : {}),
      createdAt: now,
      updatedAt: now,
      crypto: cryptoPayload,
    };

    await writeVaultRecord(record);
    res.status(201).json({ summary: toPublicSummary(record) });
  } catch (err) {
    console.error('Error creating private vault:', err);
    res.status(500).json({ error: 'No se pudo guardar el proyecto remoto cifrado.' });
  }
});

app.get('/api/private-vaults/:id', async (req, res) => {
  try {
    const vaultId = String(req.params.id || '');
    if (!SAFE_VAULT_ID_RE.test(vaultId)) {
      return res.status(400).json({ error: 'Identificador de proyecto inválido.' });
    }
    const record = await readVaultRecord(vaultId);
    if (!record) {
      return res.status(404).json({ error: 'Proyecto remoto cifrado no encontrado.' });
    }
    res.json({ summary: toPublicSummary(record) });
  } catch (err) {
    console.error('Error reading private vault summary:', err);
    res.status(500).json({ error: 'No se pudo consultar el resumen del proyecto remoto.' });
  }
});

app.post('/api/private-vaults/:id/unlock', async (req, res) => {
  try {
    const vaultId = String(req.params.id || '');
    if (!SAFE_VAULT_ID_RE.test(vaultId)) {
      return res.status(400).json({ error: 'Identificador de proyecto inválido.' });
    }

    const rateCheck = checkUnlockRateLimit(req, vaultId);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: 'Demasiados intentos fallidos. Espera unos minutos antes de intentar de nuevo.',
      });
    }

    const record = await readVaultRecord(vaultId);
    if (!record) {
      return res.status(404).json({ error: 'Proyecto remoto cifrado no encontrado.' });
    }

    const authProof = extractBearerAuthProof(req);
    const valid = verifyServerAuthProof(
      authProof,
      record.serverAuthSalt,
      record.serverAuthHash
    );
    if (!valid) {
      recordUnlockFailure(req, vaultId);
      return res.status(401).json({
        error: 'Contraseña incorrecta. Acceso denegado al proyecto remoto cifrado.',
      });
    }

    clearUnlockFailure(req, vaultId);
    res.json({
      summary: toPublicSummary(record),
      crypto: record.crypto,
    });
  } catch (err) {
    console.error('Error unlocking private vault:', err);
    res.status(500).json({ error: 'Error al verificar el acceso al proyecto remoto cifrado.' });
  }
});

app.post('/api/private-vaults/:id/privileged-unlock', async (req, res) => {
  try {
    const vaultId = String(req.params.id || '');
    if (!SAFE_VAULT_ID_RE.test(vaultId)) {
      return res.status(400).json({ error: 'Identificador de proyecto inválido.' });
    }

    const record = await readVaultRecord(vaultId);
    if (!record) {
      return res.status(404).json({ error: 'Proyecto remoto cifrado no encontrado.' });
    }

    const role = await resolvePrivilegedVaultRole(req, record);
    if (!role) {
      return res.status(403).json({
        error: 'Solo el creador de JD studio o el dueño del proyecto pueden acceder sin contraseña.',
      });
    }

    res.json({
      role,
      summary: toPublicSummary(record),
      crypto: record.crypto,
      dekBase64: record.creatorDekBase64 || null,
    });
  } catch (err) {
    console.error('Error in privileged vault unlock:', err);
    res.status(500).json({ error: 'No se pudo obtener el acceso privilegiado.' });
  }
});

app.put('/api/private-vaults/:id', async (req, res) => {
  try {
    const vaultId = String(req.params.id || '');
    if (!SAFE_VAULT_ID_RE.test(vaultId)) {
      return res.status(400).json({ error: 'Identificador de proyecto inválido.' });
    }

    const record = await readVaultRecord(vaultId);
    if (!record) {
      return res.status(404).json({ error: 'Proyecto remoto cifrado no encontrado.' });
    }

    const authProof = extractBearerAuthProof(req);
    const validProof = authProof
      ? verifyServerAuthProof(authProof, record.serverAuthSalt, record.serverAuthHash)
      : false;
    const role = validProof ? null : await resolvePrivilegedVaultRole(req, record);

    if (!validProof && !role) {
      return res.status(401).json({
        error: 'No autorizado para modificar este proyecto remoto cifrado.',
      });
    }

    const body = req.body || {};
    const nextCrypto = body.crypto ? validateCryptoPayload(body.crypto) : record.crypto;
    if (!nextCrypto) {
      return res.status(400).json({ error: 'Paquete cifrado AES-GCM inválido.' });
    }

    let nextAuthSalt = record.authSalt;
    let nextServerAuthSalt = record.serverAuthSalt;
    let nextServerAuthHash = record.serverAuthHash;

    if (
      typeof body.newAuthSalt === 'string' &&
      body.newAuthSalt.trim().length >= 8 &&
      typeof body.newAuthProof === 'string' &&
      body.newAuthProof.trim().length >= 16
    ) {
      nextAuthSalt = body.newAuthSalt.trim().slice(0, 128);
      nextServerAuthSalt = crypto.randomBytes(16).toString('base64');
      nextServerAuthHash = hashServerAuthProof(body.newAuthProof.trim(), nextServerAuthSalt);
    }

    const nextWrappedDek =
      typeof body.wrappedDek === 'string' &&
      body.wrappedDek.length >= 16 &&
      body.wrappedDek.length <= 512
        ? body.wrappedDek
        : nextCrypto.wrappedDek;
    const nextKeyVersion =
      body.keyVersion === 2 ? 2 : body.keyVersion === 1 ? 1 : nextCrypto.keyVersion;
    const bodyIterations = Math.round(Number(body.iterations) || 0);
    const nextIterations =
      bodyIterations >= 10000 && bodyIterations <= 2000000
        ? bodyIterations
        : nextCrypto.iterations;
    const mergedCrypto: StoredServerVault['crypto'] = {
      ...nextCrypto,
      iterations: nextIterations,
      ...(typeof body.saltBase64 === 'string' &&
      body.saltBase64.length >= 8 &&
      body.saltBase64.length <= 256
        ? { saltBase64: body.saltBase64 }
        : {}),
      ...(nextWrappedDek ? { wrappedDek: nextWrappedDek } : {}),
      ...(nextKeyVersion ? { keyVersion: nextKeyVersion } : {}),
    };

    const nextCreatorDek =
      typeof body.creatorDekBase64 === 'string' &&
      body.creatorDekBase64.length >= 16 &&
      body.creatorDekBase64.length <= 256
        ? body.creatorDekBase64.trim()
        : record.creatorDekBase64;

    const updated: StoredServerVault = {
      ...record,
      publicName:
        typeof body.publicName === 'string' && body.publicName.trim()
          ? body.publicName.trim().slice(0, 80)
          : record.publicName,
      ownerAlias:
        typeof body.ownerAlias === 'string'
          ? body.ownerAlias.trim().slice(0, 50) || undefined
          : record.ownerAlias,
      mode: body.mode === 'drawing' ? 'drawing' : body.mode === 'animation' ? 'animation' : record.mode,
      width:
        body.width !== undefined
          ? Math.max(128, Math.min(4096, Math.round(Number(body.width) || record.width)))
          : record.width,
      height:
        body.height !== undefined
          ? Math.max(128, Math.min(4096, Math.round(Number(body.height) || record.height)))
          : record.height,
      fps:
        body.fps !== undefined
          ? Math.max(1, Math.min(60, Math.round(Number(body.fps) || record.fps)))
          : record.fps,
      frameCount:
        body.frameCount !== undefined
          ? Math.max(1, Math.min(5000, Math.round(Number(body.frameCount) || record.frameCount)))
          : record.frameCount,
      layerCount:
        body.layerCount !== undefined
          ? Math.max(1, Math.min(200, Math.round(Number(body.layerCount) || record.layerCount)))
          : record.layerCount,
      authSalt: nextAuthSalt,
      serverAuthSalt: nextServerAuthSalt,
      serverAuthHash: nextServerAuthHash,
      ...(nextCreatorDek ? { creatorDekBase64: nextCreatorDek } : {}),
      updatedAt: Date.now(),
      crypto: mergedCrypto,
    };

    await writeVaultRecord(updated);
    res.json({ summary: toPublicSummary(updated) });
  } catch (err) {
    console.error('Error updating private vault:', err);
    res.status(500).json({ error: 'No se pudo actualizar el proyecto remoto cifrado.' });
  }
});

app.delete('/api/private-vaults/:id', async (req, res) => {
  try {
    const vaultId = String(req.params.id || '');
    const filePath = resolveVaultFilePath(vaultId);
    if (!filePath) {
      return res.status(400).json({ error: 'Identificador de proyecto inválido.' });
    }

    const record = await readVaultRecord(vaultId);
    if (!record) {
      return res.status(404).json({ error: 'Proyecto remoto cifrado no encontrado.' });
    }

    const hasOwnershipLock = Boolean(record.ownerUid || record.ownerDeviceHash);
    const role = await resolvePrivilegedVaultRole(req, record);
    const authProof = extractBearerAuthProof(req);
    const validProof = authProof
      ? verifyServerAuthProof(authProof, record.serverAuthSalt, record.serverAuthHash)
      : false;

    if (hasOwnershipLock && !role && !validProof) {
      return res.status(403).json({
        error: 'Solo el creador de JD studio o el dueño del proyecto pueden eliminarlo.',
      });
    }

    await fs.unlink(filePath);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error deleting private vault:', err);
    res.status(500).json({ error: 'No se pudo eliminar el proyecto remoto cifrado.' });
  }
});

app.post('/api/gemini/assemble-scattered-parts', async (req, res) => {
  try {
    const { imageBase64, projectWidth = 1280, projectHeight = 720 } = req.body || {};
    const ai = getAiClient();

    const parts: any[] = [];
    if (typeof imageBase64 === 'string' && imageBase64.startsWith('data:image/')) {
      const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        });
      }
    }
    parts.push({
      text: `Analiza esta imagen con partes de un personaje dispersas. Identifica la cabeza, torso, brazos, piernas, manos, pies y rostro. Devuelve un plan de ensamblaje en formato JSON para organizar estas piezas en una Pose de Estrella (brazos abiertos en cruz, piernas abiertas, torso al centro y cabeza arriba) para un lienzo de ${projectWidth}x${projectHeight} px.`,
    });

    const response = await generateWithRetryAndFallback(ai, (model) => ({
      model,
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            partsDetected: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  partName: { type: Type.STRING },
                  targetX: { type: Type.NUMBER },
                  targetY: { type: Type.NUMBER },
                },
                required: ['partName', 'targetX', 'targetY'],
              },
            },
          },
          required: ['summary', 'partsDetected'],
        },
      },
    }));

    const result = JSON.parse(cleanJsonResponse(response.text));
    res.json(result);
  } catch (error: any) {
    console.error('Assemble scattered parts error:', error);
    res.status(500).json({ error: error.message || 'No se pudieron ensamblar las partes con IA.' });
  }
});

// ============================================================
// JD Artwork External Materials API Integration (/api/jd-artwork/*)
// ============================================================
const JD_ARTWORK_CONFIG_PATH = path.resolve(__dirname, 'data', 'jd-artwork-config.json');

interface StoredJdArtworkConfig {
  apiUrl: string;
  apiToken?: string;
  updatedAt: number;
}

async function readStoredJdArtworkConfig(): Promise<StoredJdArtworkConfig | null> {
  try {
    const raw = await fs.readFile(JD_ARTWORK_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const urlCheck = normalizeJdArtworkApiBaseUrl(String(parsed.apiUrl || ''));
    return {
      apiUrl: urlCheck.valid ? urlCheck.normalized : '',
      apiToken: typeof parsed.apiToken === 'string' ? parsed.apiToken.trim().slice(0, 256) : undefined,
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

async function writeStoredJdArtworkConfig(next: StoredJdArtworkConfig): Promise<void> {
  const dir = path.dirname(JD_ARTWORK_CONFIG_PATH);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${JD_ARTWORK_CONFIG_PATH}.tmp-${crypto.randomBytes(4).toString('hex')}`;
  await fs.writeFile(tmpPath, JSON.stringify(next, null, 2), 'utf8');
  await fs.rename(tmpPath, JD_ARTWORK_CONFIG_PATH);
}

async function getEffectiveJdArtworkConfig(): Promise<{
  apiUrl: string;
  apiToken: string;
  source: 'runtime' | 'env' | 'default' | 'none';
  updatedAt: number | null;
}> {
  const runtime = await readStoredJdArtworkConfig();
  const envUrlCheck = normalizeJdArtworkApiBaseUrl(
    process.env.JD_ARTWORK_API_URL || process.env.VITE_JD_ARTWORK_API_URL || ''
  );
  const envUrl = envUrlCheck.valid ? envUrlCheck.normalized : '';
  const envToken = String(process.env.JD_ARTWORK_API_TOKEN || '').trim();

  if (runtime && runtime.apiUrl) {
    return {
      apiUrl: runtime.apiUrl,
      apiToken: runtime.apiToken || envToken,
      source: 'runtime',
      updatedAt: runtime.updatedAt || null,
    };
  }
  if (envUrl) {
    return {
      apiUrl: envUrl,
      apiToken: (runtime?.apiToken || envToken).trim(),
      source: 'env',
      updatedAt: runtime?.updatedAt || null,
    };
  }
  return {
    apiUrl: DEFAULT_JD_ARTWORK_BASE_URL,
    apiToken: (runtime?.apiToken || envToken).trim(),
    source: 'default',
    updatedAt: runtime?.updatedAt || null,
  };
}

function maskEmail(email: string): string | null {
  const clean = email.trim();
  if (!clean.includes('@')) return null;
  const [userPart, domain] = clean.split('@');
  if (!userPart || !domain) return null;
  const prefix = userPart.slice(0, 2);
  return `${prefix}***@${domain}`;
}

function extractCallerArtworkToken(req: express.Request): string {
  const headerToken = String(req.headers['x-jd-creator-token'] || '').trim();
  if (headerToken) return headerToken.slice(0, 256);
  const auth = String(req.headers.authorization || '').trim();
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim().slice(0, 256);
  }
  if (typeof req.query?.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim().slice(0, 256);
  }
  return '';
}

app.get('/api/jd-artwork/status', async (req, res) => {
  try {
    const config = await getEffectiveJdArtworkConfig();
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const creatorActive = Boolean(fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL);

    res.json({
      configured: Boolean(config.apiUrl),
      apiUrl: creatorActive ? config.apiUrl : '',
      source: creatorActive ? config.source : 'none',
      hasApiToken: creatorActive ? Boolean(config.apiToken) : false,
      updatedAt: creatorActive ? config.updatedAt : null,
      creatorSession: {
        active: creatorActive,
        verified: Boolean(fbUser?.emailVerified),
        uid: fbUser?.uid || null,
        emailMasked: fbUser?.email ? maskEmail(fbUser.email) : null,
      },
    });
  } catch (err) {
    console.error('Error checking JD Artwork status:', err);
    res.status(500).json({ error: 'No se pudo consultar el estado de JD Artwork API.' });
  }
});

app.post('/api/jd-artwork/config', async (req, res) => {
  try {
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const isCreatorCaller = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    if (!isCreatorCaller) {
      return res.status(403).json({
        error: 'Solo la cuenta creadora verificada puede guardar la URL global de JD Artwork API en el servidor.',
      });
    }

    const body = req.body || {};
    const urlCheck = normalizeJdArtworkApiBaseUrl(String(body.apiUrl || ''));
    if (!urlCheck.valid) {
      return res.status(400).json({ error: urlCheck.error || 'URL de API inválida.' });
    }

    const existing = await readStoredJdArtworkConfig();
    let nextToken = existing?.apiToken;
    if (body.clearApiToken === true) {
      nextToken = undefined;
    } else if (typeof body.apiToken === 'string' && body.apiToken.trim()) {
      nextToken = body.apiToken.trim().slice(0, 256);
    }

    const nextConfig: StoredJdArtworkConfig = {
      apiUrl: urlCheck.normalized,
      ...(nextToken ? { apiToken: nextToken } : {}),
      updatedAt: Date.now(),
    };
    await writeStoredJdArtworkConfig(nextConfig);

    res.json({
      ok: true,
      configured: Boolean(nextConfig.apiUrl),
      apiUrl: nextConfig.apiUrl,
      hasApiToken: Boolean(nextConfig.apiToken),
      updatedAt: nextConfig.updatedAt,
    });
  } catch (err) {
    console.error('Error saving JD Artwork config:', err);
    res.status(500).json({ error: 'No se pudo guardar la configuración de JD Artwork API.' });
  }
});

app.get('/api/jd-artwork/health', async (req, res) => {
  try {
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const isCreatorCaller = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    if (!isCreatorCaller) {
      return res.status(403).json({
        ok: false,
        configured: false,
        reachable: false,
        error: 'Solo la sesión de creador puede probar la conexión técnica.',
      });
    }

    const config = await getEffectiveJdArtworkConfig();
    const overrideRaw = typeof req.query?.endpoint === 'string' ? req.query.endpoint.trim() : '';
    const overrideCheck = normalizeJdArtworkApiBaseUrl(overrideRaw);
    if (overrideRaw && !overrideCheck.valid) {
      return res.status(400).json({ ok: false, error: overrideCheck.error || 'URL inválida.' });
    }

    const targetBase = overrideCheck.normalized || config.apiUrl;
    if (!targetBase) {
      return res.json({
        ok: false,
        configured: false,
        reachable: false,
        message: 'La API de JD Artwork aún no está configurada.',
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    try {
      const upstream = await fetch(`${targetBase}/api/health`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'X-JD-Source-App': 'jd-studio' },
        signal: controller.signal,
      });
      const text = await upstream.text();
      let payload: any = null;
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { raw: text.slice(0, 200) };
      }
      res.json({
        ok: upstream.ok,
        configured: true,
        reachable: upstream.ok,
        status: upstream.status,
        targetBase,
        upstream: payload,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err: any) {
    res.status(502).json({
      ok: false,
      configured: true,
      reachable: false,
      error:
        err?.name === 'AbortError'
          ? 'Tiempo de espera agotado al conectar con JD Artwork API.'
          : 'No se pudo establecer conexión con la API de JD Artwork.',
    });
  }
});

app.post('/api/jd-artwork/access-tokens/redeem', async (req, res) => {
  try {
    const config = await getEffectiveJdArtworkConfig();
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const creatorSessionActive = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim().slice(0, 256) : '';
    if (!rawToken) {
      return res.status(400).json({ ok: false, error: 'Ingresa un token de acceso válido.' });
    }

    const overrideRaw =
      creatorSessionActive && typeof req.body?.endpoint === 'string'
        ? req.body.endpoint.trim()
        : '';
    const overrideCheck = normalizeJdArtworkApiBaseUrl(overrideRaw);
    if (overrideRaw && !overrideCheck.valid) {
      return res.status(400).json({ ok: false, error: overrideCheck.error || 'URL inválida.' });
    }
    const targetBase = overrideCheck.normalized || config.apiUrl;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    let upstreamResp: Response;
    let rawJson: unknown = null;
    try {
      upstreamResp = await fetch(`${targetBase}/api/access-tokens/redeem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-JD-Source-App': 'jd-studio',
        },
        body: JSON.stringify({
          token: rawToken,
          sourceApp: 'jd-studio',
        }),
        signal: controller.signal,
      });
      const text = await upstreamResp.text();
      try {
        rawJson = JSON.parse(text);
      } catch {
        rawJson = null;
      }
    } finally {
      clearTimeout(timer);
    }

    const parsed = parseRedeemAccessTokenResponse(upstreamResp.status, rawJson);
    if (parsed.ok) {
      return res.status(200).json({
        ok: true,
        sessionToken: parsed.sessionToken,
        expiresAt: parsed.expiresAt ?? null,
      });
    }

    if (upstreamResp.status === 401 || upstreamResp.status === 403 || upstreamResp.status === 400 || upstreamResp.status === 409) {
      return res.status(upstreamResp.status).json({
        ok: false,
        error: parsed.error,
      });
    }

    return res.status(502).json({
      ok: false,
      reason: 'upstream_unreachable',
      upstreamStatus: upstreamResp.status,
      error: parsed.error,
    });
  } catch (err: any) {
    console.error('Error redeeming JD Artwork access token:', err?.message || 'unknown');
    return res.status(502).json({
      ok: false,
      reason: 'upstream_unreachable',
      error:
        err?.name === 'AbortError'
          ? 'El servidor de JD Artwork tardó demasiado en validar el token.'
          : 'No se pudo conectar con JD Artwork para validar el token.',
    });
  }
});

app.post('/api/jd-artwork/access-tokens/verify', async (req, res) => {
  try {
    const config = await getEffectiveJdArtworkConfig();
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const creatorSessionActive = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    const sessionToken =
      typeof req.body?.token === 'string' ? req.body.token.trim().slice(0, 512) : '';
    if (!sessionToken) {
      return res.status(401).json({
        valid: false,
        unauthorized: true,
        error: 'Sesión vacía. Ingresa un código JD-XXXX-XXXX.',
      });
    }

    const overrideRaw =
      creatorSessionActive && typeof req.body?.endpoint === 'string'
        ? req.body.endpoint.trim()
        : '';
    const overrideCheck = normalizeJdArtworkApiBaseUrl(overrideRaw);
    if (overrideRaw && !overrideCheck.valid) {
      return res.status(400).json({ valid: false, error: overrideCheck.error || 'URL inválida.' });
    }
    const targetBase = overrideCheck.normalized || config.apiUrl;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let upstreamResp: Response;
    let rawJson: unknown = null;
    try {
      upstreamResp = await fetch(`${targetBase}/api/access-tokens/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-JD-Source-App': 'jd-studio',
        },
        body: JSON.stringify({ token: sessionToken }),
        signal: controller.signal,
      });
      const text = await upstreamResp.text();
      try {
        rawJson = JSON.parse(text);
      } catch {
        rawJson = null;
      }
    } finally {
      clearTimeout(timer);
    }

    const parsed = parseVerifyAccessTokenResponse(upstreamResp.status, rawJson);
    if (parsed.valid) {
      return res.status(200).json({
        valid: true,
        expiresAt: parsed.expiresAt ?? null,
      });
    }
    if (parsed.unauthorized) {
      return res.status(upstreamResp.status === 401 || upstreamResp.status === 403 ? upstreamResp.status : 401).json({
        valid: false,
        unauthorized: true,
        error: parsed.error,
      });
    }
    return res.status(502).json({
      valid: false,
      unauthorized: false,
      upstreamStatus: upstreamResp.status,
      error: parsed.error,
    });
  } catch (err: any) {
    console.error('Error verifying JD Artwork session token:', err?.message || 'unknown');
    return res.status(502).json({
      valid: false,
      unauthorized: false,
      error: 'No se pudo verificar la vigencia de la sesión con JD Artwork.',
    });
  }
});

app.get('/api/jd-artwork/materials', async (req, res) => {
  try {
    const config = await getEffectiveJdArtworkConfig();
    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const creatorSessionActive = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    const overrideRaw =
      creatorSessionActive && typeof req.query?.endpoint === 'string'
        ? req.query.endpoint.trim()
        : '';
    const overrideCheck = normalizeJdArtworkApiBaseUrl(overrideRaw);
    if (overrideRaw && !overrideCheck.valid) {
      return res.status(400).json({
        ok: false,
        configured: false,
        reason: 'upstream_error',
        error: overrideCheck.error || 'URL de API inválida.',
        items: [],
        categories: [],
        page: 1,
        limit: 24,
        total: 0,
        hasMore: false,
        sourceApp: 'jd-artwork',
        checkedAt: Date.now(),
      });
    }

    const targetBase = overrideCheck.normalized || config.apiUrl;
    const callerToken = extractCallerArtworkToken(req);
    const effectiveToken = callerToken || config.apiToken;

    if (!targetBase) {
      return res.json({
        ok: false,
        configured: false,
        reason: 'not_configured',
        sourceApp: 'jd-artwork',
        page: 1,
        limit: 24,
        total: 0,
        hasMore: false,
        categories: [],
        items: [],
        checkedAt: Date.now(),
      });
    }

    const upstreamUrl = new URL(`${targetBase}/api/materials`);
    const category = typeof req.query?.category === 'string' ? req.query.category.trim() : '';
    const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
    const page = Math.max(1, Math.round(Number(req.query?.page) || 1));
    const limit = Math.max(1, Math.min(60, Math.round(Number(req.query?.limit) || 24)));

    if (category && category.toLowerCase() !== 'todos') {
      upstreamUrl.searchParams.set('category', category);
    }
    if (q) {
      upstreamUrl.searchParams.set('q', q.slice(0, 100));
    }
    upstreamUrl.searchParams.set('page', String(page));
    upstreamUrl.searchParams.set('limit', String(limit));

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-JD-Source-App': 'jd-studio',
      'X-JD-Creator-Session': creatorSessionActive ? 'active' : 'none',
      'X-JD-Creator-Verified': creatorSessionActive ? 'true' : 'false',
    };
    if (effectiveToken) {
      headers['Authorization'] = `Bearer ${effectiveToken}`;
      headers['X-JD-Creator-Token'] = effectiveToken;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    let upstreamResp: Response;
    let rawJson: unknown = null;
    try {
      upstreamResp = await fetch(upstreamUrl.toString(), {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      const text = await upstreamResp.text();
      try {
        rawJson = JSON.parse(text);
      } catch {
        rawJson = null;
      }
    } finally {
      clearTimeout(timer);
    }

    if (!upstreamResp.ok || !rawJson) {
      return res.status(upstreamResp.status === 401 || upstreamResp.status === 403 ? upstreamResp.status : 502).json({
        ok: false,
        configured: true,
        reason:
          upstreamResp.status === 401 || upstreamResp.status === 403
            ? 'unauthorized'
            : 'upstream_error',
        error:
          (rawJson && typeof (rawJson as any).error === 'string' && (rawJson as any).error) ||
          `JD Artwork respondió con estado ${upstreamResp.status}.`,
        upstreamStatus: upstreamResp.status,
        sourceApp: 'jd-artwork',
        page,
        limit,
        total: 0,
        hasMore: false,
        categories: [],
        items: [],
        checkedAt: Date.now(),
      });
    }

    const parsed = parseJdArtworkMaterialsPayload(rawJson, targetBase);
    res.json({
      ok: true,
      configured: true,
      ...parsed,
      upstreamStatus: upstreamResp.status,
      checkedAt: Date.now(),
    });
  } catch (err: any) {
    console.error('Error fetching JD Artwork materials:', err);
    res.status(502).json({
      ok: false,
      configured: true,
      reason: 'upstream_unreachable',
      error:
        err?.name === 'AbortError'
          ? 'La API de JD Artwork tardó demasiado en responder.'
          : 'No se pudo conectar con la API de JD Artwork. Verifica que el servidor esté encendido.',
      sourceApp: 'jd-artwork',
      page: 1,
      limit: 24,
      total: 0,
      hasMore: false,
      categories: [],
      items: [],
      checkedAt: Date.now(),
    });
  }
});

app.get('/api/jd-artwork/asset-proxy', async (req, res) => {
  try {
    const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    const urlCheck = normalizeJdArtworkApiBaseUrl(rawUrl);
    if (!rawUrl || !urlCheck.valid || !urlCheck.normalized) {
      return res.status(400).json({ error: 'URL de material inválida.' });
    }

    const fbUser = await verifyFirebaseIdTokenHeader(req);
    const creatorSessionActive = Boolean(
      fbUser && fbUser.emailVerified && fbUser.email === CREATOR_EMAIL
    );
    const config = await getEffectiveJdArtworkConfig();
    const overrideRaw =
      creatorSessionActive && typeof req.query?.endpoint === 'string'
        ? req.query.endpoint.trim()
        : '';
    const overrideCheck = normalizeJdArtworkApiBaseUrl(overrideRaw);
    const allowedOriginBase = overrideCheck.normalized || config.apiUrl;

    const targetParsed = new URL(rawUrl);
    if (allowedOriginBase) {
      const baseParsed = new URL(allowedOriginBase);
      if (targetParsed.origin !== baseParsed.origin && targetParsed.protocol !== 'https:') {
        return res.status(403).json({ error: 'El origen del recurso no coincide con JD Artwork.' });
      }
    } else if (targetParsed.protocol !== 'https:') {
      return res.status(403).json({ error: 'Solo se permiten recursos HTTPS.' });
    }

    const callerToken = extractCallerArtworkToken(req);
    const fetchHeaders: Record<string, string> = {};
    if (callerToken) {
      fetchHeaders['X-JD-Creator-Token'] = callerToken;
      fetchHeaders['Authorization'] = `Bearer ${callerToken}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(rawUrl, { headers: fetchHeaders, signal: controller.signal });
      if (!upstream.ok) {
        return res.status(502).json({ error: `No se pudo descargar el recurso (${upstream.status}).` });
      }
      const contentType = String(upstream.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/') && !contentType.includes('svg')) {
        return res.status(415).json({ error: 'El recurso remoto no es una imagen válida.' });
      }
      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength > 10 * 1024 * 1024) {
        return res.status(413).json({ error: 'El material supera el límite de 10 MB.' });
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(Buffer.from(arrayBuf));
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.error('Error proxying JD Artwork asset:', err);
    res.status(502).json({ error: 'No se pudo obtener el archivo de imagen de JD Artwork.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JDstudio running on port ${PORT}`);
  });
}

startServer();
