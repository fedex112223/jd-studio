import express from 'express';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Prevent Node 22 Happy Eyeballs from stalling in environments where IPv4 is blocked and IPv6 is active,
// while preserving standard Happy Eyeballs on Render (where IPv4 is primary).
if (!process.env.RENDER && typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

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
  requestFactory: (model: string, useThinkingLow: boolean) => any
) {
  const skipHydrogen = Date.now() < hydrogenCooldownUntil;
  const attempts: { model: string; useThinkingLow: boolean; delayMs: number; timeoutMs: number }[] = skipHydrogen
    ? [
        { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayMs: 0, timeoutMs: 18000 },
        { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayMs: 500, timeoutMs: 18000 },
      ]
    : [
        { model: 'gemini-4-hydrogen', useThinkingLow: true, delayMs: 0, timeoutMs: 10000 },
        { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayMs: 0, timeoutMs: 18000 },
        { model: 'gemini-3.1-flash-lite', useThinkingLow: false, delayMs: 500, timeoutMs: 18000 },
      ];

  let lastError: any = null;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const params = requestFactory(attempt.model, attempt.useThinkingLow);
      return await withTimeout(ai.models.generateContent(params), attempt.timeoutMs, attempt.model);
    } catch (err: any) {
      lastError = err;
      const msg = String(err?.message || err || '');
      console.warn(`Gemini attempt failed (${attempt.model}):`, msg.slice(0, 180));
      if (attempt.model === 'gemini-4-hydrogen') {
        // Put gemini-4-hydrogen on a 3-minute cooldown when rate-limited/unavailable/slow
        hydrogenCooldownUntil = Date.now() + 180_000;
      }
      if (!isTransientGeminiError(err)) {
        throw err;
      }
    }
  }
  throw lastError || new Error('No se pudo obtener respuesta de Gemini.');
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

    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m: any) => `${m.role === 'user' ? 'Director Humano' : 'Gyx Ai'}: ${String(m.text || '').slice(0, 220)}`)
          .join('\n')
      : '';

    const systemInstruction = [
      'Eres Gyx Ai, una Inteligencia Artificial Directora y Productora Jefe de Animación 2D dentro del estudio JDstudio.',
      'Hablas en español natural, profesional, creativo y decisivo como directora de cine animado.',
      'Tu trabajo es dirigir la animación completa y EJECUTAR dibujos vectoriales reales dentro del lienzo.',
      `El lienzo actual mide ${w}x${h} px (x va de 0 a ${w}, y va de 0 a ${h}; centro en (${Math.round(w / 2)}, ${Math.round(h / 2)})), FPS actual=${fps}, fotogramas actuales=${frameCount}, fotograma activo=F${currentFrameIndex + 1} (índice 0-based=${currentFrameIndex}), capas existentes=[${layerNames.join(', ')}].`,
      'REGLAS ESTRICTAS PARA QUE EL LIENZO DIBUJE CORRECTAMENTE:',
      '- frameIndex en "frames" y "cameraKeyframes" es SIEMPRE base 0 (el primer fotograma es frameIndex: 0).',
      '- mergeMode DEBE ser exactamente uno de: "replace_active", "append" o "none". Usa "replace_active" en modo "produce" (a menos que pidan añadir), "append" en "continue"/"fx_color", y "none" solo en "critique".',
      '- En modo "produce" o "continue", DEBES generar elementos visibles en "frames" (entre 4 y 8 fotogramas con movimiento progresivo, o los que pida el usuario; cada fotograma con múltiples trazos/formas detalladas). Nunca devuelvas frames vacío cuando el usuario pide dibujar o animar.',
      '- Usa coordenadas reales bien proporcionadas y centradas dentro de [0..width] y [0..height].',
      '- Para "circle": define x, y (centro), radius (>= 8), fill (#rrggbb o "transparent"), stroke (#rrggbb o "transparent"), strokeWidth (>= 2 si hay contorno).',
      '- Para "rect": define x, y (esquina superior izquierda), width, height, fill, stroke, strokeWidth.',
      '- Para "line": define x, y, endX, endY, stroke (#rrggbb visible), strokeWidth (>= 3), fill="transparent".',
      '- Para "star": define x, y, radius, fill, stroke, strokeWidth.',
      '- Para "path" o "lasso-fill": incluye SIEMPRE "points" con al menos 4 puntos {x, y}. En "path" usa stroke visible (#rrggbb), strokeWidth >= 3 y fill="transparent". En "lasso-fill" usa fill visible (#rrggbb) y stroke="transparent".',
      '- Nunca uses "none" como color: usa "transparent" o un hexadecimal #rrggbb.',
      '- Distingue subLayer "color-art" (rellenos base/luces) y "line-art" (contornos/tinta).',
      '- En modo "camera_timing", enfócate en cameraKeyframes, compositorNodes, recommendedFps y enableCamera=true.',
      '- En modo "fx_color", añade compositorNodes (glow, bloom, tone, highlight) y capas de luz/atmósfera en color-art con mergeMode="append".',
      '- En modo "critique", analiza la imagen adjunta y da notas concretas en directorNotes con mergeMode="none".',
      'Responde SIEMPRE en JSON válido según el esquema indicado.',
    ].join('\n');

    const promptText = [
      `MODO SOLICITADO: ${mode}`,
      recentHistory ? `CONTEXTO RECIENTE:\n${recentHistory}` : '',
      `ORDEN DEL USUARIO PARA GYX AI:\n"${instruction.trim()}"`,
      'Produce el plan completo de dirección y los elementos ejecutables para dibujar inmediatamente en el estudio.',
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
    const requiresFx = mode === 'fx_color';
    const requiresCamera = mode === 'camera_timing';
    const requiredRootFields = ['sceneTitle', 'reply', 'directorNotes', 'mergeMode'];
    if (requiresFrames) requiredRootFields.push('frames');
    if (requiresFx) requiredRootFields.push('compositorNodes');
    if (requiresCamera) requiredRootFields.push('cameraKeyframes');

    const buildRequest = (
      extraReminder?: string
    ) => (model: string, useThinkingLow: boolean) => ({
      model,
      contents: {
        parts: extraReminder
          ? [...parts, { text: extraReminder }]
          : parts,
      },
      config: {
        systemInstruction,
        ...(useThinkingLow ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sceneTitle: { type: Type.STRING, description: 'Título corto de la producción.' },
            reply: { type: Type.STRING, description: 'Respuesta de Gyx Ai explicando lo que desarrolló y dirigió.' },
            directorNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista breve de 2 a 5 notas técnicas de dirección (ritmo, arcos, cámara, luz).',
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
        },
      },
    });

    const response = await generateWithRetryAndFallback(ai, buildRequest());
    let parsed = JSON.parse(cleanJsonResponse(response.text));

    const hasElements =
      Array.isArray(parsed?.frames) &&
      parsed.frames.some((f: any) => Array.isArray(f?.elements) && f.elements.length > 0);
    const hasNodes = Array.isArray(parsed?.compositorNodes) && parsed.compositorNodes.length > 0;
    const hasCamera = Array.isArray(parsed?.cameraKeyframes) && parsed.cameraKeyframes.length > 0;

    const missingRequiredAction =
      (requiresFrames && !hasElements) ||
      (requiresFx && !hasNodes && !hasElements) ||
      (requiresCamera && !hasCamera);

    if (missingRequiredAction) {
      console.warn(`Gyx Ai returned empty actionable fields for mode "${mode}"; retrying.`);
      const retryResp = await generateWithRetryAndFallback(
        ai,
        buildRequest(
          requiresFx
            ? 'IMPORTANTE: Debes incluir al menos 1 nodo en "compositorNodes" (glow, bloom, tone o highlight) y/o elementos visuales en "frames" para aplicar en el lienzo.'
            : requiresCamera
            ? 'IMPORTANTE: Debes incluir al menos 2 keyframes en "cameraKeyframes" (frameIndex, x, y, zoom, rotation, shake) y enableCamera=true.'
            : 'IMPORTANTE: En tu respuesta anterior el arreglo "frames" quedó vacío. DEBES incluir al menos 4 fotogramas (frameIndex 0, 1, 2, 3...) y cada fotograma DEBE contener varios objetos en "elements" (circle, rect, line, star, path con points, lasso-fill con points) con coordenadas dentro del lienzo para que se dibujen en el canvas.'
        )
      );
      const retryParsed = JSON.parse(cleanJsonResponse(retryResp.text));
      const retryOk =
        (Array.isArray(retryParsed?.frames) && retryParsed.frames.some((f: any) => Array.isArray(f?.elements) && f.elements.length > 0)) ||
        (Array.isArray(retryParsed?.compositorNodes) && retryParsed.compositorNodes.length > 0) ||
        (Array.isArray(retryParsed?.cameraKeyframes) && retryParsed.cameraKeyframes.length > 0);
      if (retryOk) {
        parsed = retryParsed;
      }
    }

    res.json(parsed);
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

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JDstudio running on port ${PORT}`);
  });
}

startServer();
