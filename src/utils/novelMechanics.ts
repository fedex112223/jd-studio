import {
  CameraKeyframe,
  CanvasElement,
  Frame,
  LayerMeta,
  Point,
  Project,
} from '../types/animation';
import {
  computeLayerElementsBounds,
  drawElement,
  registerBitmapCanvas,
} from './canvasRenderer';

export type NovelMechanicCategory =
  | 'fisica'
  | 'temporal'
  | 'geometria'
  | 'optica'
  | 'color'
  | 'coreografia';

export type NovelMechanicId =
  | 'ink-drip-gravity'
  | 'flutter-wind-field'
  | 'seismic-shockwave'
  | 'prismatic-velocity-trail'
  | 'soft-body-jelly'
  | 'chrono-stroboscope'
  | 'temporal-interlace'
  | 'reversible-entropy'
  | 'time-fold-kaleidoscope'
  | 'boil-harmonics'
  | 'cellular-mitosis'
  | 'origami-fold-25d'
  | 'constellation-wireframe'
  | 'fibonacci-vortex'
  | 'voronoi-crystallize'
  | 'lens-breathing-sync'
  | 'sundial-shadow'
  | 'droste-tunnel'
  | 'kinetic-vector-streak'
  | 'caustic-water-refract'
  | 'circadian-palette'
  | 'magnetic-ink-snap'
  | 'thermal-velocity-ink'
  | 'woodcut-engraving'
  | 'plasma-electro-stroke'
  | 'polyrhythm-stagger'
  | 'orbital-satellite-rig'
  | 'silhouette-symbiotic-bg'
  | 'calligraphy-growth'
  | 'glitch-beat-stitch';

export interface NovelMechanicParams {
  intensity: number; // 0.2 .. 2.0 (default 1.0)
  frameSpan: number; // 3 .. 16
  accentColor: string;
  seed: number;
}

export interface NovelMechanicDef {
  id: NovelMechanicId;
  number: number;
  name: string;
  category: NovelMechanicCategory;
  categoryLabel: string;
  summary: string;
  effectScope: 'Secuencia' | 'Capa Nueva' | 'Fotograma' | 'Cámara';
  defaultIntensity: number;
  defaultFrameSpan: number;
  needsSequence: boolean;
}

export interface NovelMechanicResult {
  nextProject: Project;
  nextFrameIndex?: number;
  nextActiveLayerId?: string;
  toast: string;
}

export const NOVEL_CATEGORY_META: {
  id: 'all' | NovelMechanicCategory;
  label: string;
}[] = [
  { id: 'all', label: 'Todas (30)' },
  { id: 'fisica', label: 'Física Viva' },
  { id: 'temporal', label: 'Temporal' },
  { id: 'geometria', label: 'Geometría' },
  { id: 'optica', label: 'Óptica' },
  { id: 'color', label: 'Color y Tinta' },
  { id: 'coreografia', label: 'Coreografía' },
];

export const NOVEL_MECHANICS: NovelMechanicDef[] = [
  // 1-5: Física Viva
  {
    id: 'ink-drip-gravity',
    number: 1,
    name: 'Gravedad de Tinta Viva',
    category: 'fisica',
    categoryLabel: 'Física Viva',
    summary: 'Extrae gotas viscosas desde los bordes inferiores del dibujo que caen y estiran cuello capilar entre fotogramas.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'flutter-wind-field',
    number: 2,
    name: 'Campo de Viento Fractal',
    category: 'fisica',
    categoryLabel: 'Física Viva',
    summary: 'Aplica ráfagas sinusoidales viajeras ancladas en la parte superior para animar cabello, capas, fuego o telas.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'seismic-shockwave',
    number: 3,
    name: 'Eco Sísmico de Impacto',
    category: 'fisica',
    categoryLabel: 'Física Viva',
    summary: 'Propaga una onda radial de compresión desde el centro de la pose junto con anillos cinéticos de polvo.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.1,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'prismatic-velocity-trail',
    number: 4,
    name: 'Estela Fantasma Cromática',
    category: 'fisica',
    categoryLabel: 'Física Viva',
    summary: 'Mide el vector real de velocidad entre fotogramas y pinta fantasmas RGB cónicos detrás de cada movimiento rápido.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'soft-body-jelly',
    number: 5,
    name: 'Rebote Gelatina Orgánico',
    category: 'fisica',
    categoryLabel: 'Física Viva',
    summary: 'Simula oscilación armónica amortiguada conservando el área exacta (sx·sy=1) para un squash & stretch físico.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 7,
    needsSequence: true,
  },

  // 6-10: Temporal
  {
    id: 'chrono-stroboscope',
    number: 6,
    name: 'Crono-Estroboscopio Selectivo',
    category: 'temporal',
    categoryLabel: 'Temporal',
    summary: 'Atenúa a grafito suave las poses estáticas y refuerza grosor y contraste exclusivamente en los fotogramas de acción.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'temporal-interlace',
    number: 7,
    name: 'Entrelazado Dimensional',
    category: 'temporal',
    categoryLabel: 'Temporal',
    summary: 'Teje franjas alternas entre F(n) y F(n+1) generando un corte estroboscópico tipo Spider-Verse entre poses.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'reversible-entropy',
    number: 8,
    name: 'Bucle de Entropía Reversible',
    category: 'temporal',
    categoryLabel: 'Temporal',
    summary: 'Fragmenta el arte en triángulos/bloques rotando al espacio y revierte sus trayectorias para reensamblarse exacto.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'time-fold-kaleidoscope',
    number: 9,
    name: 'Simetría Temporal Espejo',
    category: 'temporal',
    categoryLabel: 'Temporal',
    summary: 'Cruza cada fotograma F(i) con un eco espejado del futuro F(N-1-i) creando colisiones temporales simétricas.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 0.9,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'boil-harmonics',
    number: 10,
    name: 'Respiración de Línea (Boil)',
    category: 'temporal',
    categoryLabel: 'Temporal',
    summary: 'Genera vibración orgánica estilo animación clásica dibujada a mano perturbando vértices vectoriales con armónicos.',
    effectScope: 'Secuencia',
    defaultIntensity: 0.9,
    defaultFrameSpan: 6,
    needsSequence: true,
  },

  // 11-15: Geometría
  {
    id: 'cellular-mitosis',
    number: 11,
    name: 'Mitosis Celular Animada',
    category: 'geometria',
    categoryLabel: 'Geometría',
    summary: 'Divide el dibujo por el centro con un puente elástico orgánico hasta separarlo en dos entidades independientes.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'origami-fold-25d',
    number: 12,
    name: 'Plegado Origami 2.5D',
    category: 'geometria',
    categoryLabel: 'Geometría',
    summary: 'Dobla el fotograma sobre un pliegue diagonal con escorzo trapezoidal y sombra de doblez progresiva.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'constellation-wireframe',
    number: 13,
    name: 'Tejido Hilo Conductor',
    category: 'geometria',
    categoryLabel: 'Geometría',
    summary: 'Extrae nodos estructurales del contorno y teje mallas trianguladas luminosas que laten entre fotogramas.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'fibonacci-vortex',
    number: 14,
    name: 'Espiral Áurea Cinética',
    category: 'geometria',
    categoryLabel: 'Geometría',
    summary: 'Deforma la geometría a lo largo de una espiral logarítmica áurea con succión angular controlada.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'voronoi-crystallize',
    number: 15,
    name: 'Metamorfosis Cristalográfica',
    category: 'geometria',
    categoryLabel: 'Geometría',
    summary: 'Facetado poligonal tipo vitral vivo cuyo tamaño de cristal muta progresivamente a lo largo de la secuencia.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },

  // 16-20: Óptica y Cámara
  {
    id: 'lens-breathing-sync',
    number: 16,
    name: 'Respiración Óptica de Lente',
    category: 'optica',
    categoryLabel: 'Óptica',
    summary: 'Detecta picos de movimiento por fotograma y genera keyframes de cámara con micro-zoom, inclinación y pulso.',
    effectScope: 'Cámara',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: false,
  },
  {
    id: 'sundial-shadow',
    number: 17,
    name: 'Sombra Solar Ambulante',
    category: 'optica',
    categoryLabel: 'Óptica',
    summary: 'Barre el ángulo solar de -65° a +65° estirando la sombra proyectada realista detrás del personaje en una nueva capa.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'droste-tunnel',
    number: 18,
    name: 'Efecto Túnel Infinito',
    category: 'optica',
    categoryLabel: 'Óptica',
    summary: 'Anida copias recursivas en espiral exponencial que hacen zoom continuo para lograr un bucle hipnótico infinito.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },
  {
    id: 'kinetic-vector-streak',
    number: 19,
    name: 'Desenfoque Direccional Real',
    category: 'optica',
    categoryLabel: 'Óptica',
    summary: 'Calcula la dirección exacta del desplazamiento frame a frame y traza estelas aerodinámicas alineadas al vector.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.1,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'caustic-water-refract',
    number: 20,
    name: 'Refracción de Agua Viva',
    category: 'optica',
    categoryLabel: 'Óptica',
    summary: 'Onda doble cáustica sinusoidal con filamentos especulares acuáticos en ciclo perfecto sobre el dibujo.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },

  // 21-25: Color y Tinta
  {
    id: 'circadian-palette',
    number: 21,
    name: 'Pulso Circadiano de Paleta',
    category: 'color',
    categoryLabel: 'Color y Tinta',
    summary: 'Transiciona temperatura e iluminación del arte desde Amanecer dorado hasta Noche índigo a lo largo de la escena.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'magnetic-ink-snap',
    number: 22,
    name: 'Tinta Magnética Auto-Cerrante',
    category: 'color',
    categoryLabel: 'Color y Tinta',
    summary: 'Atrae y sella extremos abiertos cercanos en trazos vectoriales para cerrar huecos de entintado automáticamente.',
    effectScope: 'Fotograma',
    defaultIntensity: 1.0,
    defaultFrameSpan: 4,
    needsSequence: false,
  },
  {
    id: 'thermal-velocity-ink',
    number: 23,
    name: 'Tinta Térmica de Velocidad',
    category: 'color',
    categoryLabel: 'Color y Tinta',
    summary: 'Recolorea dinámicamente el entintado según velocidad: azul pizarra en reposo y carmesí incandescente en acción.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'woodcut-engraving',
    number: 24,
    name: 'Grabado Xilográfico Vivo',
    category: 'color',
    categoryLabel: 'Color y Tinta',
    summary: 'Traduce la luminancia del dibujo en achurados paralelos de cobre cuya inclinación vibra levemente por fotograma.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 4,
    needsSequence: true,
  },
  {
    id: 'plasma-electro-stroke',
    number: 25,
    name: 'Neón de Plasma Vivo',
    category: 'color',
    categoryLabel: 'Color y Tinta',
    summary: 'Envuelve la columna vertebral de cada trazo con bifurcaciones eléctricas vivas y halo luminoso en capa dedicada.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: true,
  },

  // 26-30: Coreografía
  {
    id: 'polyrhythm-stagger',
    number: 26,
    name: 'Eco Polirrítmico en Capas',
    category: 'coreografia',
    categoryLabel: 'Coreografía',
    summary: 'Desfasa temporalmente cada capa visible (+1, +2, +3 frames) logrando superposición y follow-through instantáneo.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'orbital-satellite-rig',
    number: 27,
    name: 'Auto-Coreografía Orbital',
    category: 'coreografia',
    categoryLabel: 'Coreografía',
    summary: 'Crea una esfera energética satélite que orbita en perspectiva 2.5D alrededor del centroide vivo del personaje.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'silhouette-symbiotic-bg',
    number: 28,
    name: 'Simbiosis de Fondo Reactivo',
    category: 'coreografia',
    categoryLabel: 'Coreografía',
    summary: 'Analiza silueta y altura en cada pose para pintar halos reactivos, suelo de contacto y destellos tras la figura.',
    effectScope: 'Capa Nueva',
    defaultIntensity: 1.0,
    defaultFrameSpan: 6,
    needsSequence: false,
  },
  {
    id: 'calligraphy-growth',
    number: 29,
    name: 'Caligrafía Evolutiva',
    category: 'coreografia',
    categoryLabel: 'Coreografía',
    summary: 'Convierte cualquier dibujo vectorial terminado en una animación progresiva de 0% a 100% con chispa de punta activa.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: true,
  },
  {
    id: 'glitch-beat-stitch',
    number: 30,
    name: 'Sincronía Caótica Rítmica',
    category: 'coreografia',
    categoryLabel: 'Coreografía',
    summary: 'Inyecta cortes de desplazamiento horizontal, bloques RGB y acentos rítmicos deterministas cada pulso de beat.',
    effectScope: 'Secuencia',
    defaultIntensity: 1.0,
    defaultFrameSpan: 8,
    needsSequence: false,
  },
];

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function seededRandom(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s = 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function cloneElementsForLayer(
  elements: CanvasElement[],
  fromLayerId: string,
  toLayerId = fromLayerId
): CanvasElement[] {
  return elements
    .filter((el) => el.layerId === fromLayerId)
    .map((el) => ({
      ...el,
      id: makeUid('nm'),
      layerId: toLayerId,
      points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
      pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
    }));
}

function renderLayerToCanvas(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, width);
  c.height = Math.max(1, height);
  const ctx = c.getContext('2d');
  if (ctx) {
    for (const el of elements) {
      if (el.layerId === layerId) {
        drawElement(ctx, el);
      }
    }
  }
  return c;
}

function makeBitmapElement(
  layerId: string,
  prefix: string,
  canvas: HTMLCanvasElement,
  opacity = 1
): CanvasElement {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  const ctx = copy.getContext('2d');
  if (ctx) ctx.drawImage(canvas, 0, 0);
  const dataUrl = copy.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, copy);
  return {
    id: makeUid(prefix),
    layerId,
    type: 'bitmap',
    x: 0,
    y: 0,
    width: copy.width,
    height: copy.height,
    dataUrl,
    fill: 'transparent',
    stroke: 'transparent',
    strokeWidth: 0,
    opacity,
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [56, 189, 248];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function blendHexColors(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function getLayerCentroidAndBounds(
  width: number,
  height: number,
  layerId: string,
  elements: CanvasElement[]
): { cx: number; cy: number; x: number; y: number; w: number; h: number; empty: boolean } {
  const layerEls = elements.filter((el) => el.layerId === layerId && !el.isEraser);
  if (layerEls.length === 0) {
    return {
      cx: width / 2,
      cy: height / 2,
      x: width * 0.3,
      y: height * 0.3,
      w: width * 0.4,
      h: height * 0.4,
      empty: true,
    };
  }
  const b = computeLayerElementsBounds(width, height, layerEls);
  if (!b || b.width <= 0 || b.height <= 0) {
    return {
      cx: width / 2,
      cy: height / 2,
      x: width * 0.3,
      y: height * 0.3,
      w: width * 0.4,
      h: height * 0.4,
      empty: true,
    };
  }
  return {
    cx: b.x + b.width / 2,
    cy: b.y + b.height / 2,
    x: b.x,
    y: b.y,
    w: b.width,
    h: b.height,
    empty: false,
  };
}

function transformElementPoints(
  el: CanvasElement,
  mapPt: (pt: Point, idx: number, total: number) => Point
): CanvasElement {
  if (el.points && el.points.length > 0) {
    const n = el.points.length;
    return {
      ...el,
      id: makeUid('nm'),
      points: el.points.map((p, i) => mapPt(p, i, n)),
      pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
    };
  }
  const topLeft = mapPt({ x: el.x, y: el.y }, 0, 2);
  if (el.endX !== undefined && el.endY !== undefined) {
    const endPt = mapPt({ x: el.endX, y: el.endY }, 1, 2);
    return {
      ...el,
      id: makeUid('nm'),
      x: topLeft.x,
      y: topLeft.y,
      endX: endPt.x,
      endY: endPt.y,
    };
  }
  return {
    ...el,
    id: makeUid('nm'),
    x: topLeft.x,
    y: topLeft.y,
  };
}

function ensureSequenceFrames(
  project: Project,
  startIdx: number,
  span: number,
  activeLayerId: string
): { frames: Frame[]; indices: number[] } {
  const isDrawingOnly = project.mode === 'drawing';
  if (isDrawingOnly) {
    return {
      frames: project.frames.map((f) => ({ ...f, elements: [...f.elements] })),
      indices: [Math.max(0, Math.min(project.frames.length - 1, startIdx))],
    };
  }
  const safeSpan = Math.max(2, Math.min(20, Math.round(span)));
  const frames = project.frames.map((f) => ({ ...f, elements: [...f.elements] }));
  const sourceFrame = frames[startIdx] || frames[0];
  const needEnd = startIdx + safeSpan - 1;
  while (frames.length <= needEnd) {
    frames.push({
      id: makeUid('frame'),
      elements: cloneElementsForLayer(sourceFrame.elements, activeLayerId, activeLayerId).concat(
        sourceFrame.elements
          .filter((el) => el.layerId !== activeLayerId)
          .map((el) => ({
            ...el,
            id: makeUid('nm'),
            points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
            pointWidths: el.pointWidths ? [...el.pointWidths] : undefined,
          }))
      ),
    });
  }
  const indices: number[] = [];
  for (let i = 0; i < safeSpan; i++) {
    const fi = startIdx + i;
    indices.push(fi);
    // If a subsequent frame has nothing on activeLayerId, seed it from sourceFrame so the mechanic acts coherently
    const hasArt = frames[fi].elements.some((el) => el.layerId === activeLayerId && !el.isEraser);
    if (!hasArt && i > 0) {
      frames[fi] = {
        ...frames[fi],
        elements: [
          ...frames[fi].elements,
          ...cloneElementsForLayer(sourceFrame.elements, activeLayerId, activeLayerId),
        ],
      };
    }
  }
  return { frames, indices };
}

function getAllTargetIndices(project: Project, startIdx: number): number[] {
  if (project.mode === 'drawing' || project.frames.length <= 1) {
    return [Math.max(0, Math.min(project.frames.length - 1, startIdx))];
  }
  return project.frames.map((_, idx) => idx);
}

function insertLayerRelative(
  layers: LayerMeta[],
  referenceLayerId: string,
  newLayer: LayerMeta,
  position: 'above' | 'below'
): LayerMeta[] {
  const idx = layers.findIndex((l) => l.id === referenceLayerId);
  const next = [...layers];
  if (idx < 0) {
    next.push(newLayer);
    return next;
  }
  next.splice(position === 'below' ? idx : idx + 1, 0, newLayer);
  return next;
}

function replaceLayerElementsInFrame(
  frame: Frame,
  layerId: string,
  newLayerElements: CanvasElement[]
): Frame {
  return {
    ...frame,
    elements: [
      ...frame.elements.filter((el) => el.layerId !== layerId),
      ...newLayerElements,
    ],
  };
}

function createSilhouetteAlphaMask(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.drawImage(src, 0, 0);
  return out;
}

// Resample polyline to evenly spaced points for clean organic vector fx
function resampleStrokePoints(points: Point[], stepPx = 10, maxPts = 140): Point[] {
  if (points.length < 2) return points.map((p) => ({ ...p }));
  const out: Point[] = [{ ...points[0] }];
  let accum = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    if (dist < 0.01) continue;
    let cursor = stepPx - accum;
    while (cursor <= dist && out.length < maxPts) {
      const t = cursor / dist;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      cursor += stepPx;
    }
    accum = (accum + dist) % stepPx;
  }
  const last = points[points.length - 1];
  if (out.length < maxPts && Math.hypot(last.x - out[out.length - 1].x, last.y - out[out.length - 1].y) > 2) {
    out.push({ ...last });
  }
  return out;
}

// ============================================================================
// 30 MECHANICS EXECUTION ENGINE
// ============================================================================

export function applyNovelMechanic(
  project: Project,
  mechanicId: NovelMechanicId,
  currentFrameIndex: number,
  activeLayerId: string,
  params: NovelMechanicParams
): NovelMechanicResult {
  const safeFrameIdx = Math.max(0, Math.min(project.frames.length - 1, currentFrameIndex));
  const activeLayer = project.layers.find((l) => l.id === activeLayerId) || project.layers[0];
  const resolvedLayerId = activeLayer?.id || activeLayerId;
  const intensity = Math.max(0.2, Math.min(2.0, params.intensity || 1.0));
  const frameSpan = Math.max(3, Math.min(16, Math.round(params.frameSpan || 6)));
  const accentColor = params.accentColor || '#38bdf8';
  const rand = seededRandom(params.seed || 42);
  const w = project.width;
  const h = project.height;

  const curFrame = project.frames[safeFrameIdx];
  if (!curFrame) {
    return { nextProject: project, toast: 'No hay fotograma activo' };
  }

  const def = NOVEL_MECHANICS.find((m) => m.id === mechanicId);
  if (!def) {
    return { nextProject: project, toast: 'Mecánica no reconocida' };
  }

  if (activeLayer?.locked && def.effectScope !== 'Capa Nueva' && def.effectScope !== 'Cámara') {
    return {
      nextProject: project,
      toast: `Desbloquea la capa "${activeLayer.name}" para aplicar ${def.name}`,
    };
  }

  const hasCurrentArt = curFrame.elements.some((el) => el.layerId === resolvedLayerId && !el.isEraser);
  const hasAnyFrameArt = project.frames.some((f) =>
    f.elements.some((el) => el.layerId === resolvedLayerId && !el.isEraser)
  );
  if (!hasCurrentArt && !hasAnyFrameArt && mechanicId !== 'polyrhythm-stagger') {
    return {
      nextProject: project,
      toast: `Dibuja algo en la capa "${activeLayer?.name || 'actual'}" antes de aplicar ${def.name}`,
    };
  }

  // --------------------------------------------------------------------------
  // 1. GRAVEDAD DE TINTA VIVA (ink-drip-gravity)
  // --------------------------------------------------------------------------
  if (mechanicId === 'ink-drip-gravity') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseFrame = frames[safeFrameIdx];
    const anchors: { x: number; y: number; color: string; size: number }[] = [];

    for (const el of baseFrame.elements) {
      if (el.layerId !== resolvedLayerId || el.isEraser) continue;
      if (el.points && el.points.length > 0) {
        let best = el.points[0];
        for (const p of el.points) {
          if (p.y > best.y) best = p;
        }
        anchors.push({
          x: best.x,
          y: best.y,
          color: el.stroke && el.stroke !== 'transparent' ? el.stroke : accentColor,
          size: Math.max(3, Math.min(16, (el.strokeWidth || 6) * 0.8)),
        });
      }
    }

    if (anchors.length === 0) {
      const layerCanvas = renderLayerToCanvas(w, h, resolvedLayerId, baseFrame.elements);
      const lCtx = layerCanvas.getContext('2d');
      if (lCtx) {
        const img = lCtx.getImageData(0, 0, w, h).data;
        const step = Math.max(10, Math.round(w / 28));
        for (let x = 0; x < w; x += step) {
          for (let y = h - 1; y >= 0; y -= 2) {
            const idx = (y * w + x) * 4;
            if (img[idx + 3] > 120) {
              anchors.push({
                x,
                y,
                color: rgbToHex(img[idx], img[idx + 1], img[idx + 2]),
                size: 6,
              });
              break;
            }
          }
        }
      }
    }

    const picked = anchors
      .sort((a, b) => b.y - a.y)
      .slice(0, Math.max(3, Math.min(10, Math.round(6 * intensity))));

    indices.forEach((fi, stepIdx) => {
      const progress = indices.length > 1 ? stepIdx / (indices.length - 1) : 1;
      const extraEls: CanvasElement[] = [];
      picked.forEach((anc, idx) => {
        const delay = (idx % 3) * 0.14;
        const localT = Math.max(0, Math.min(1, (progress - delay) / Math.max(0.25, 1 - delay)));
        if (localT <= 0.02) return;
        const dropDist = localT * localT * 120 * intensity;
        const r = anc.size * (0.65 + 0.35 * Math.sin(localT * Math.PI));
        // Neck thread
        if (localT < 0.72) {
          extraEls.push({
            id: makeUid('drip'),
            layerId: resolvedLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: [
              { x: anc.x, y: anc.y },
              { x: anc.x, y: anc.y + dropDist * 0.5 },
              { x: anc.x, y: anc.y + dropDist },
            ],
            pointWidths: [anc.size * 0.75, Math.max(1.5, anc.size * 0.25 * (1 - localT)), r * 1.15],
            fill: 'transparent',
            stroke: anc.color,
            strokeWidth: anc.size * 0.65,
            opacity: 0.94,
            brushStyle: 'ink',
          });
        }
        // Falling bead
        extraEls.push({
          id: makeUid('bead'),
          layerId: resolvedLayerId,
          type: 'circle',
          x: anc.x,
          y: anc.y + dropDist,
          radius: r,
          fill: anc.color,
          stroke: anc.color,
          strokeWidth: 1,
          opacity: 1 - localT * 0.15,
        });
      });

      frames[fi] = {
        ...frames[fi],
        elements: [...frames[fi].elements, ...extraEls],
      };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Gravedad de Tinta Viva aplicada (${picked.length} gotas en ${indices.length} fot.)`,
    };
  }

  // --------------------------------------------------------------------------
  // 2. CAMPO DE VIENTO FRACTAL (flutter-wind-field)
  // --------------------------------------------------------------------------
  if (mechanicId === 'flutter-wind-field') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const bounds = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const minY = bounds.y;
    const spanY = Math.max(40, bounds.h);

    indices.forEach((fi, stepIdx) => {
      const phase = (stepIdx / Math.max(1, indices.length)) * Math.PI * 2;
      const nextEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const dCtx = dst.getContext('2d');
          if (dCtx) {
            const sliceH = 4;
            for (let y = 0; y < h; y += sliceH) {
              const normY = Math.max(0, Math.min(1, (y - minY) / spanY));
              const gust =
                (Math.sin(normY * 4.5 - phase) * 14 + Math.cos(normY * 8.2 - phase * 2) * 5) *
                normY *
                intensity;
              dCtx.drawImage(src, 0, y, w, sliceH, gust, y, w, sliceH);
            }
          }
          return makeBitmapElement(resolvedLayerId, 'wind', dst, el.opacity);
        }
        return transformElementPoints(el, (pt) => {
          const normY = Math.max(0, Math.min(1.2, (pt.y - minY) / spanY));
          const gustX =
            (Math.sin(normY * 4.2 - phase + pt.x * 0.008) * 16 +
              Math.cos(normY * 7.5 - phase * 2) * 5) *
            normY *
            intensity;
          const liftY = Math.sin(normY * 3.1 - phase) * -4 * normY * intensity;
          return { x: pt.x + gustX, y: pt.y + liftY };
        });
      });
      frames[fi] = { ...frames[fi], elements: nextEls };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Campo de Viento Fractal animado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 3. ECO SÍSMICO DE IMPACTO (seismic-shockwave)
  // --------------------------------------------------------------------------
  if (mechanicId === 'seismic-shockwave') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const bounds = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const maxR = Math.max(bounds.w, bounds.h, Math.min(w, h) * 0.45) * 0.9;

    indices.forEach((fi, stepIdx) => {
      const t = stepIdx / Math.max(1, indices.length - 1);
      const waveR = 16 + t * maxR;
      const bandWidth = Math.max(36, maxR * 0.25);

      const warpedEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const dCtx = dst.getContext('2d');
          if (dCtx) {
            const pulse = 1 + Math.sin(t * Math.PI) * 0.08 * intensity;
            dCtx.translate(bounds.cx, bounds.cy);
            dCtx.scale(pulse, 2 - pulse);
            dCtx.translate(-bounds.cx, -bounds.cy);
            dCtx.drawImage(src, 0, 0);
          }
          return makeBitmapElement(resolvedLayerId, 'seismic', dst, el.opacity);
        }
        return transformElementPoints(el, (pt) => {
          const dx = pt.x - bounds.cx;
          const dy = pt.y - bounds.cy;
          const d = Math.hypot(dx, dy) || 1;
          const ringDist = Math.abs(d - waveR);
          if (ringDist < bandWidth) {
            const k = Math.cos((ringDist / bandWidth) * (Math.PI / 2)) * 18 * intensity * (1 - t * 0.35);
            return { x: pt.x + (dx / d) * k, y: pt.y + (dy / d) * k };
          }
          return pt;
        });
      });

      const shockRings: CanvasElement[] = [
        {
          id: makeUid('ring'),
          layerId: resolvedLayerId,
          type: 'circle',
          x: bounds.cx,
          y: bounds.cy,
          radius: waveR,
          fill: 'transparent',
          stroke: accentColor,
          strokeWidth: Math.max(1.5, 6 * (1 - t) * intensity),
          opacity: Math.max(0.08, 0.72 * (1 - t)),
        },
      ];
      if (t > 0.18 && t < 0.88) {
        shockRings.push({
          id: makeUid('ring2'),
          layerId: resolvedLayerId,
          type: 'circle',
          x: bounds.cx,
          y: bounds.cy,
          radius: waveR * 0.68,
          fill: 'transparent',
          stroke: '#ffffff',
          strokeWidth: Math.max(1, 3 * (1 - t)),
          opacity: 0.42 * (1 - t),
        });
      }

      frames[fi] = { ...frames[fi], elements: [...warpedEls, ...shockRings] };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Eco Sísmico propagado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 4. ESTELA FANTASMA CROMÁTICA (prismatic-velocity-trail)
  // --------------------------------------------------------------------------
  if (mechanicId === 'prismatic-velocity-trail') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const trailLayerId = makeUid('trail');
    const newLayer: LayerMeta = {
      id: trailLayerId,
      name: 'Estela Cromática',
      visible: true,
      opacity: 0.85,
      blendMode: 'screen',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'below');
    const centroids = project.frames.map((f) =>
      getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements)
    );

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const curB = centroids[fi];
      if (curB.empty) return f;
      const prevB = fi > 0 ? centroids[fi - 1] : curB;
      let vx = curB.cx - prevB.cx;
      let vy = curB.cy - prevB.cy;
      if (Math.hypot(vx, vy) < 3) {
        vx = 28 * intensity;
        vy = -6 * intensity;
      }
      const srcCanvas = renderLayerToCanvas(w, h, resolvedLayerId, f.elements);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        const echoes = [
          { scale: 1, dx: -vx * 0.65, dy: -vy * 0.65, color: '#22d3ee', alpha: 0.5 },
          { scale: 1, dx: -vx * 1.25, dy: -vy * 1.25, color: accentColor, alpha: 0.35 },
          { scale: 1, dx: -vx * 1.9, dy: -vy * 1.9, color: '#f43f5e', alpha: 0.22 },
        ];
        for (const echo of echoes) {
          const tint = document.createElement('canvas');
          tint.width = w;
          tint.height = h;
          const tCtx = tint.getContext('2d');
          if (tCtx) {
            tCtx.drawImage(srcCanvas, echo.dx, echo.dy);
            tCtx.globalCompositeOperation = 'source-in';
            tCtx.fillStyle = echo.color;
            tCtx.fillRect(0, 0, w, h);
            ctx.save();
            ctx.globalAlpha = echo.alpha * Math.min(1.4, intensity);
            ctx.drawImage(tint, 0, 0);
            ctx.restore();
          }
        }
      }
      return {
        ...f,
        elements: [...f.elements, makeBitmapElement(trailLayerId, 'prism', dst, 0.9)],
      };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Estela Fantasma Cromática generada detrás del arte',
    };
  }

  // --------------------------------------------------------------------------
  // 5. REBOTE GELATINA ORGÁNICO (soft-body-jelly)
  // --------------------------------------------------------------------------
  if (mechanicId === 'soft-body-jelly') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const bounds = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const pivotY = bounds.y + bounds.h;
    const pivotX = bounds.cx;

    indices.forEach((fi, stepIdx) => {
      const t = stepIdx / Math.max(1, indices.length - 1);
      const damp = Math.exp(-t * 2.2);
      const squash = Math.sin(t * Math.PI * 2.5) * 0.28 * intensity * damp;
      const sy = Math.max(0.62, Math.min(1.48, 1 - squash));
      const sx = 1 / sy; // strict area conservation

      const nextEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const dCtx = dst.getContext('2d');
          if (dCtx) {
            dCtx.translate(pivotX, pivotY);
            dCtx.scale(sx, sy);
            dCtx.translate(-pivotX, -pivotY);
            dCtx.drawImage(src, 0, 0);
          }
          return makeBitmapElement(resolvedLayerId, 'jelly', dst, el.opacity);
        }
        return transformElementPoints(el, (pt) => ({
          x: pivotX + (pt.x - pivotX) * sx,
          y: pivotY + (pt.y - pivotY) * sy,
        }));
      });
      frames[fi] = { ...frames[fi], elements: nextEls };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Rebote Gelatina Orgánico aplicado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 6. CRONO-ESTROBOSCOPIO SELECTIVO (chrono-stroboscope)
  // --------------------------------------------------------------------------
  if (mechanicId === 'chrono-stroboscope') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const centroids = project.frames.map((f) =>
      getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements)
    );
    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const cur = centroids[fi];
      const prev = fi > 0 ? centroids[fi - 1] : cur;
      const dist = Math.hypot(cur.cx - prev.cx, cur.cy - prev.cy);
      const isAction = dist > 12 || fi % 2 === 1;
      const nextEls = f.elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (isAction) {
          return {
            ...el,
            strokeWidth: Math.min(48, (el.strokeWidth || 4) * (1 + 0.32 * intensity)),
            opacity: Math.min(1, (el.opacity ?? 1) + 0.15),
          };
        }
        return {
          ...el,
          stroke: el.stroke && el.stroke !== 'transparent' ? '#64748b' : el.stroke,
          strokeWidth: Math.max(1, (el.strokeWidth || 4) * 0.78),
          opacity: Math.max(0.45, (el.opacity ?? 1) * 0.72),
        };
      });
      return { ...f, elements: nextEls };
    });

    return {
      nextProject: { ...project, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Crono-Estroboscopio calibró contraste y grosor por velocidad',
    };
  }

  // --------------------------------------------------------------------------
  // 7. ENTRELAZADO DIMENSIONAL (temporal-interlace)
  // --------------------------------------------------------------------------
  if (mechanicId === 'temporal-interlace') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, Math.min(frameSpan, Math.max(2, project.frames.length)), resolvedLayerId);
    const snapshots = frames.map((f) => renderLayerToCanvas(w, h, resolvedLayerId, f.elements));
    const sliceH = Math.max(6, Math.round(18 / Math.max(0.5, intensity)));

    indices.forEach((fi) => {
      const nextIdx = (fi + 1) % frames.length;
      const aCanvas = snapshots[fi];
      const bCanvas = snapshots[nextIdx];
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        let strip = 0;
        for (let y = 0; y < h; y += sliceH) {
          const src = strip % 2 === 0 ? aCanvas : bCanvas;
          const jitter = strip % 2 === 1 ? (strip % 4 === 1 ? 6 : -6) * intensity : 0;
          ctx.drawImage(src, 0, y, w, sliceH, jitter, y, w, sliceH);
          strip++;
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'interlace', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Entrelazado Dimensional aplicado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 8. BUCLE DE ENTROPÍA REVERSIBLE (reversible-entropy)
  // --------------------------------------------------------------------------
  if (mechanicId === 'reversible-entropy') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseCanvas = renderLayerToCanvas(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const cols = 6;
    const rows = 6;
    const tileW = Math.max(12, Math.ceil(b.w / cols));
    const tileH = Math.max(12, Math.ceil(b.h / rows));

    const tiles: {
      sx: number;
      sy: number;
      vx: number;
      vy: number;
      vr: number;
    }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const sx = b.x + c * tileW;
        const sy = b.y + r * tileH;
        const angle = Math.atan2(sy + tileH / 2 - b.cy, sx + tileW / 2 - b.cx);
        const speed = (40 + rand() * 90) * intensity;
        tiles.push({
          sx,
          sy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          vr: (rand() - 0.5) * Math.PI * 1.4 * intensity,
        });
      }
    }

    indices.forEach((fi, stepIdx) => {
      const u = indices.length > 1 ? stepIdx / (indices.length - 1) : 0.5;
      // Smooth bell curve: 0 at start, 1 at middle, 0 at end
      const scatter = Math.sin(u * Math.PI);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        for (const tile of tiles) {
          const cx = tile.sx + tileW / 2 + tile.vx * scatter;
          const cy = tile.sy + tileH / 2 + tile.vy * scatter;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(tile.vr * scatter);
          ctx.drawImage(
            baseCanvas,
            tile.sx,
            tile.sy,
            tileW,
            tileH,
            -tileW / 2,
            -tileH / 2,
            tileW,
            tileH
          );
          ctx.restore();
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'entropy', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Bucle de Entropía Reversible creado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 9. SIMETRÍA TEMPORAL ESPEJO (time-fold-kaleidoscope)
  // --------------------------------------------------------------------------
  if (mechanicId === 'time-fold-kaleidoscope') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const echoLayerId = makeUid('timefold');
    const newLayer: LayerMeta = {
      id: echoLayerId,
      name: 'Espejo Temporal',
      visible: true,
      opacity: 0.65,
      blendMode: 'screen',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'below');
    const total = project.frames.length;

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const mirrorIdx = Math.max(0, total - 1 - fi);
      const mirrorSource = renderLayerToCanvas(w, h, resolvedLayerId, project.frames[mirrorIdx].elements);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.globalAlpha = Math.min(1, 0.7 * intensity);
        ctx.drawImage(mirrorSource, 0, 0);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = accentColor;
        ctx.fillRect(0, 0, w, h);
      }
      return {
        ...f,
        elements: [...f.elements, makeBitmapElement(echoLayerId, 'tfold', dst, 0.72)],
      };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Simetría Temporal Espejo vinculó pasado y futuro',
    };
  }

  // --------------------------------------------------------------------------
  // 10. RESPIRACIÓN DE LÍNEA — BOIL HARMONICS (boil-harmonics)
  // --------------------------------------------------------------------------
  if (mechanicId === 'boil-harmonics') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const amp = 2.8 * intensity;

    indices.forEach((fi, stepIdx) => {
      const fSeed = (params.seed || 7) + stepIdx * 97;
      const nextEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const ctx = dst.getContext('2d');
          if (ctx) {
            const ox = Math.sin(fSeed) * amp;
            const oy = Math.cos(fSeed * 1.3) * amp;
            ctx.drawImage(src, ox, oy);
          }
          return makeBitmapElement(resolvedLayerId, 'boil', dst, el.opacity);
        }
        if (el.points && el.points.length >= 2) {
          const dense = resampleStrokePoints(el.points, 12, 160);
          return {
            ...el,
            id: makeUid('boil'),
            points: dense.map((p, idx) => ({
              x: p.x + Math.sin(idx * 1.7 + fSeed) * amp,
              y: p.y + Math.cos(idx * 2.1 + fSeed * 1.3) * amp,
            })),
            pointWidths: undefined,
          };
        }
        return transformElementPoints(el, (p, idx) => ({
          x: p.x + Math.sin(idx + fSeed) * amp,
          y: p.y + Math.cos(idx + fSeed) * amp,
        }));
      });
      frames[fi] = { ...frames[fi], elements: nextEls };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Respiración de Línea (Boil) aplicada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 11. MITOSIS CELULAR ANIMADA (cellular-mitosis)
  // --------------------------------------------------------------------------
  if (mechanicId === 'cellular-mitosis') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseCanvas = renderLayerToCanvas(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);

    indices.forEach((fi, stepIdx) => {
      const t = indices.length > 1 ? stepIdx / (indices.length - 1) : 1;
      const sep = t * Math.min(w * 0.24, Math.max(40, b.w * 0.52)) * intensity;
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        // Left daughter
        ctx.save();
        ctx.translate(b.cx - sep, b.cy);
        ctx.scale(1 - t * 0.14, 1 + Math.sin(t * Math.PI) * 0.12);
        ctx.translate(-b.cx, -b.cy);
        ctx.drawImage(baseCanvas, 0, 0);
        ctx.restore();
        // Right daughter
        ctx.save();
        ctx.translate(b.cx + sep, b.cy);
        ctx.scale(1 - t * 0.14, 1 + Math.sin(t * Math.PI) * 0.12);
        ctx.translate(-b.cx, -b.cy);
        ctx.drawImage(baseCanvas, 0, 0);
        ctx.restore();
        // Organic membrane bridge while pinching
        if (t > 0.08 && t < 0.78) {
          ctx.save();
          ctx.strokeStyle = accentColor;
          ctx.lineWidth = Math.max(2, (1 - t) * 18 * intensity);
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.75 * (1 - t);
          ctx.beginPath();
          ctx.moveTo(b.cx - sep * 0.6, b.cy);
          ctx.quadraticCurveTo(b.cx, b.cy - 10 * (1 - t), b.cx + sep * 0.6, b.cy);
          ctx.stroke();
          ctx.restore();
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'mitosis', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Mitosis Celular Animada creada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 12. PLEGADO ORIGAMI 2.5D (origami-fold-25d)
  // --------------------------------------------------------------------------
  if (mechanicId === 'origami-fold-25d') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseCanvas = renderLayerToCanvas(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);

    indices.forEach((fi, stepIdx) => {
      const t = indices.length > 1 ? stepIdx / (indices.length - 1) : 0.5;
      const fold = Math.sin(t * Math.PI);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        // Left fixed half
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, b.cx, h);
        ctx.clip();
        ctx.drawImage(baseCanvas, 0, 0);
        ctx.restore();

        // Right folding flap with perspective skew & cast crease shadow
        const flapScaleX = Math.cos(fold * Math.PI * 0.85 * Math.min(1, intensity));
        const skewY = fold * 0.22 * intensity;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.clip();
        ctx.translate(b.cx, b.cy);
        ctx.transform(flapScaleX, skewY, 0, 1, 0, 0);
        ctx.translate(-b.cx, -b.cy);
        ctx.globalAlpha = flapScaleX < 0 ? 0.65 : 1;
        ctx.drawImage(baseCanvas, b.cx, 0, w - b.cx, h, b.cx, 0, w - b.cx, h);
        ctx.restore();

        // Crease line shadow
        if (fold > 0.05) {
          const grad = ctx.createLinearGradient(b.cx - 24, 0, b.cx + 12, 0);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${0.32 * fold})`);
          ctx.fillStyle = grad;
          ctx.fillRect(b.cx - 24, b.y, 24, b.h);
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'origami', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Plegado Origami 2.5D animado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 13. TEJIDO HILO CONDUCTOR (constellation-wireframe)
  // --------------------------------------------------------------------------
  if (mechanicId === 'constellation-wireframe') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const wireLayerId = makeUid('constellation');
    const newLayer: LayerMeta = {
      id: wireLayerId,
      name: 'Hilo Conductor',
      visible: true,
      opacity: 0.9,
      blendMode: 'screen',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'above');

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const nodes: Point[] = [];
      for (const el of f.elements) {
        if (el.layerId !== resolvedLayerId || el.isEraser) continue;
        if (el.points && el.points.length > 0) {
          const step = Math.max(1, Math.floor(el.points.length / 4));
          for (let i = 0; i < el.points.length; i += step) {
            nodes.push(el.points[i]);
          }
        } else {
          nodes.push({ x: el.x, y: el.y });
        }
      }
      if (nodes.length < 3) {
        const c = renderLayerToCanvas(w, h, resolvedLayerId, f.elements);
        const ctx = c.getContext('2d');
        if (ctx) {
          const data = ctx.getImageData(0, 0, w, h).data;
          const stride = Math.max(18, Math.round(w / 18));
          for (let y = stride; y < h; y += stride) {
            for (let x = stride; x < w; x += stride) {
              if (data[(y * w + x) * 4 + 3] > 140) nodes.push({ x, y });
            }
          }
        }
      }
      const picked = nodes.slice(0, 26);
      const wireEls: CanvasElement[] = [];
      const maxLink = Math.max(70, Math.min(w, h) * 0.24 * intensity);
      for (let i = 0; i < picked.length; i++) {
        const a = picked[i];
        wireEls.push({
          id: makeUid('node'),
          layerId: wireLayerId,
          type: 'circle',
          x: a.x,
          y: a.y,
          radius: 2.5 + ((i + fi) % 3) * 0.8,
          fill: '#ffffff',
          stroke: accentColor,
          strokeWidth: 1.5,
          opacity: 0.9,
        });
        for (let j = i + 1; j < picked.length; j++) {
          const b = picked[j];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          if (d > 14 && d < maxLink) {
            wireEls.push({
              id: makeUid('edge'),
              layerId: wireLayerId,
              type: 'line',
              x: a.x,
              y: a.y,
              endX: b.x,
              endY: b.y,
              fill: 'transparent',
              stroke: accentColor,
              strokeWidth: 1.2,
              opacity: Math.max(0.15, 1 - d / maxLink) * 0.75,
            });
          }
        }
      }
      return { ...f, elements: [...f.elements, ...wireEls] };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Tejido Hilo Conductor enlazado sobre los nodos del dibujo',
    };
  }

  // --------------------------------------------------------------------------
  // 14. ESPIRAL ÁUREA CINÉTICA (fibonacci-vortex)
  // --------------------------------------------------------------------------
  if (mechanicId === 'fibonacci-vortex') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const bounds = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const maxR = Math.max(60, Math.hypot(bounds.w, bounds.h) * 0.65);

    indices.forEach((fi, stepIdx) => {
      const t = indices.length > 1 ? stepIdx / (indices.length - 1) : 1;
      const swirlPeak = Math.sin(t * Math.PI) * 1.65 * intensity;
      const nextEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const ctx = dst.getContext('2d');
          if (ctx) {
            ctx.translate(bounds.cx, bounds.cy);
            ctx.rotate(swirlPeak * 0.45);
            const s = 1 - Math.abs(Math.sin(t * Math.PI)) * 0.18 * intensity;
            ctx.scale(s, s);
            ctx.translate(-bounds.cx, -bounds.cy);
            ctx.drawImage(src, 0, 0);
          }
          return makeBitmapElement(resolvedLayerId, 'vortex', dst, el.opacity);
        }
        return transformElementPoints(el, (pt) => {
          const dx = pt.x - bounds.cx;
          const dy = pt.y - bounds.cy;
          const r = Math.hypot(dx, dy);
          const theta = Math.atan2(dy, dx);
          const falloff = Math.exp(-r / maxR);
          const newTheta = theta + swirlPeak * (0.4 + 1.2 * falloff);
          const newR = r * (1 - 0.14 * Math.sin(t * Math.PI) * falloff);
          return {
            x: bounds.cx + Math.cos(newTheta) * newR,
            y: bounds.cy + Math.sin(newTheta) * newR,
          };
        });
      });
      frames[fi] = { ...frames[fi], elements: nextEls };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Espiral Áurea Cinética aplicada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 15. METAMORFOSIS CRISTALOGRÁFICA (voronoi-crystallize)
  // --------------------------------------------------------------------------
  if (mechanicId === 'voronoi-crystallize') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);

    indices.forEach((fi, stepIdx) => {
      const t = indices.length > 1 ? stepIdx / (indices.length - 1) : 0.5;
      const facetSize = Math.max(8, Math.round((12 + Math.sin(t * Math.PI) * 26) * intensity));
      const src = renderLayerToCanvas(w, h, resolvedLayerId, frames[fi].elements);
      const sCtx = src.getContext('2d');
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const dCtx = dst.getContext('2d');
      if (sCtx && dCtx) {
        const img = sCtx.getImageData(0, 0, w, h).data;
        for (let y = 0; y < h; y += facetSize) {
          for (let x = 0; x < w; x += facetSize) {
            const sx = Math.min(w - 1, x + Math.floor(facetSize / 2));
            const sy = Math.min(h - 1, y + Math.floor(facetSize / 2));
            const idx = (sy * w + sx) * 4;
            const a = img[idx + 3];
            if (a < 28) continue;
            const color = `rgba(${img[idx]},${img[idx + 1]},${img[idx + 2]},${(a / 255).toFixed(2)})`;
            const jx = (Math.sin(x * 0.13 + y * 0.07) * 0.25 + 0.5) * facetSize;
            const jy = (Math.cos(y * 0.11 - x * 0.09) * 0.25 + 0.5) * facetSize;
            // Upper-left & lower-right crystal triangles
            dCtx.fillStyle = color;
            dCtx.beginPath();
            dCtx.moveTo(x, y);
            dCtx.lineTo(x + facetSize, y);
            dCtx.lineTo(x + jx, y + jy);
            dCtx.closePath();
            dCtx.fill();

            dCtx.beginPath();
            dCtx.moveTo(x + facetSize, y);
            dCtx.lineTo(x + facetSize, y + facetSize);
            dCtx.lineTo(x + jx, y + jy);
            dCtx.closePath();
            dCtx.fill();

            dCtx.beginPath();
            dCtx.moveTo(x, y);
            dCtx.lineTo(x + jx, y + jy);
            dCtx.lineTo(x, y + facetSize);
            dCtx.lineTo(x + facetSize, y + facetSize);
            dCtx.closePath();
            dCtx.fill();

            dCtx.strokeStyle = 'rgba(255,255,255,0.16)';
            dCtx.lineWidth = 0.7;
            dCtx.stroke();
          }
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'crystal', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Metamorfosis Cristalográfica aplicada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 16. RESPIRACIÓN ÓPTICA DE LENTE (lens-breathing-sync)
  // --------------------------------------------------------------------------
  if (mechanicId === 'lens-breathing-sync') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const centroids = project.frames.map((f) =>
      getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements)
    );
    const existing = [...(project.cameraKeyframes || [])];
    const mapByFrame = new Map<number, CameraKeyframe>(existing.map((k) => [k.frameIndex, k]));

    indices.forEach((fi, stepIdx) => {
      const cur = centroids[fi];
      const prev = fi > 0 ? centroids[fi - 1] : cur;
      const speed = Math.hypot(cur.cx - prev.cx, cur.cy - prev.cy);
      const breathe = Math.sin((stepIdx / Math.max(1, indices.length)) * Math.PI * 2) * 0.08 * intensity;
      const impactZoom = Math.min(0.45, (speed / 90) * 0.22 * intensity);
      mapByFrame.set(fi, {
        frameIndex: fi,
        x: Math.round((cur.cx - w / 2) * 0.16 * intensity),
        y: Math.round((cur.cy - h / 2) * 0.16 * intensity),
        zoom: Number((1 + breathe + impactZoom).toFixed(2)),
        rotation: Number((Math.sin(stepIdx * 0.9) * 3.2 * intensity).toFixed(1)),
        shake: speed > 22 ? Math.min(18, Math.round((speed / 12) * intensity)) : 0,
      });
    });

    const nextKeys = Array.from(mapByFrame.values()).sort((a, b) => a.frameIndex - b.frameIndex);
    return {
      nextProject: {
        ...project,
        cameraEnabled: true,
        cameraKeyframes: nextKeys,
        updatedAt: Date.now(),
      },
      nextFrameIndex: safeFrameIdx,
      toast: `Respiración Óptica generó ${indices.length} keyframes de cámara`,
    };
  }

  // --------------------------------------------------------------------------
  // 17. SOMBRA SOLAR AMBULANTE (sundial-shadow)
  // --------------------------------------------------------------------------
  if (mechanicId === 'sundial-shadow') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const shadowLayerId = makeUid('sundial');
    const newLayer: LayerMeta = {
      id: shadowLayerId,
      name: 'Sombra Solar',
      visible: true,
      opacity: 0.45,
      blendMode: 'multiply',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'below');

    indices.forEach((fi, stepIdx) => {
      const t = indices.length > 1 ? stepIdx / (indices.length - 1) : 0.5;
      const angleDeg = -65 + t * 130;
      const skew = Math.tan((angleDeg * Math.PI) / 180) * 0.55 * intensity;
      const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[fi].elements);
      if (b.empty) return;
      const src = renderLayerToCanvas(w, h, resolvedLayerId, frames[fi].elements);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        const footY = b.y + b.h;
        ctx.save();
        ctx.translate(b.cx, footY);
        ctx.transform(1, 0, skew, -0.45 * intensity, 0, 0);
        ctx.translate(-b.cx, -footY);
        ctx.drawImage(src, 0, 0);
        ctx.restore();
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
      }
      frames[fi] = {
        ...frames[fi],
        elements: [...frames[fi].elements, makeBitmapElement(shadowLayerId, 'sun', dst, 0.55)],
      };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Sombra Solar Ambulante proyectada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 18. EFECTO TÚNEL INFINITO DROSTE (droste-tunnel)
  // --------------------------------------------------------------------------
  if (mechanicId === 'droste-tunnel') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseCanvas = renderLayerToCanvas(w, h, resolvedLayerId, frames[safeFrameIdx].elements);
    const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[safeFrameIdx].elements);

    indices.forEach((fi, stepIdx) => {
      const phase = stepIdx / Math.max(1, indices.length);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        const rings = 5;
        for (let r = rings - 1; r >= 0; r--) {
          const depth = r - phase;
          const scale = Math.pow(0.68, depth) * (0.92 + 0.08 * intensity);
          if (scale < 0.06 || scale > 2.4) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0.16, Math.min(1, 1 - Math.abs(depth) * 0.18));
          ctx.translate(b.cx, b.cy);
          ctx.rotate(depth * 0.16 * intensity);
          ctx.scale(scale, scale);
          ctx.translate(-b.cx, -b.cy);
          ctx.drawImage(baseCanvas, 0, 0);
          ctx.restore();
        }
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'droste', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Túnel Infinito Droste generado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 19. DESENFOQUE DIRECCIONAL VECTORIAL (kinetic-vector-streak)
  // --------------------------------------------------------------------------
  if (mechanicId === 'kinetic-vector-streak') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const streakLayerId = makeUid('kstreak');
    const newLayer: LayerMeta = {
      id: streakLayerId,
      name: 'Ráfagas Cinéticas',
      visible: true,
      opacity: 0.8,
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'below');
    const centroids = project.frames.map((f) =>
      getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements)
    );

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const cur = centroids[fi];
      if (cur.empty) return f;
      const prev = fi > 0 ? centroids[fi - 1] : cur;
      let vx = cur.cx - prev.cx;
      let vy = cur.cy - prev.cy;
      if (Math.hypot(vx, vy) < 4) {
        vx = 45 * intensity;
        vy = -8;
      }
      const len = Math.hypot(vx, vy);
      const ux = -vx / len;
      const uy = -vy / len;
      const px = -uy;
      const py = ux;

      const streaks: CanvasElement[] = [];
      const count = 9;
      for (let i = 0; i < count; i++) {
        const spread = ((i / (count - 1)) - 0.5) * Math.max(cur.w, cur.h) * 0.9;
        const startDist = (12 + (i % 3) * 18);
        const lineLen = (48 + len * 1.4) * intensity;
        const sx = cur.cx + px * spread + ux * startDist;
        const sy = cur.cy + py * spread + uy * startDist;
        streaks.push({
          id: makeUid('kline'),
          layerId: streakLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: [
            { x: sx, y: sy },
            { x: sx + ux * lineLen, y: sy + uy * lineLen },
          ],
          pointWidths: [3.2 * intensity, 0.5],
          fill: 'transparent',
          stroke: i % 2 === 0 ? accentColor : '#ffffff',
          strokeWidth: 3 * intensity,
          opacity: 0.72,
          brushStyle: 'manga-speed-brush',
        });
      }
      return { ...f, elements: [...f.elements, ...streaks] };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Ráfagas direccionales alineadas al vector real de movimiento',
    };
  }

  // --------------------------------------------------------------------------
  // 20. REFRACCIÓN DE AGUA VIVA (caustic-water-refract)
  // --------------------------------------------------------------------------
  if (mechanicId === 'caustic-water-refract') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseCanvas = renderLayerToCanvas(w, h, resolvedLayerId, frames[safeFrameIdx].elements);

    indices.forEach((fi, stepIdx) => {
      const phase = (stepIdx / Math.max(1, indices.length)) * Math.PI * 2;
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        const strip = 4;
        for (let y = 0; y < h; y += strip) {
          const dx = Math.sin(y * 0.045 + phase) * Math.cos(y * 0.02 - phase) * 8 * intensity;
          ctx.drawImage(baseCanvas, 0, y, w, strip, dx, y, w, strip);
        }
        // Specular caustic shimmer clipped to artwork
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.28 * intensity;
        for (let row = 20; row < h; row += 42) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 24) {
            const wy = row + Math.sin(x * 0.03 + phase) * 14 + Math.cos(x * 0.05 - phase) * 8;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'caustic', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Refracción de Agua Viva generada en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 21. PULSO CIRCADIANO DE PALETA (circadian-palette)
  // --------------------------------------------------------------------------
  if (mechanicId === 'circadian-palette') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const stops = ['#f59e0b', '#fef3c7', '#fb7185', '#312e81'];

    indices.forEach((fi, stepIdx) => {
      const u = indices.length > 1 ? stepIdx / (indices.length - 1) : 0.5;
      const scaled = u * (stops.length - 1);
      const s0 = Math.floor(scaled);
      const s1 = Math.min(stops.length - 1, s0 + 1);
      const tint = blendHexColors(stops[s0], stops[s1], scaled - s0);
      const nextEls = frames[fi].elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const ctx = dst.getContext('2d');
          if (ctx) {
            ctx.drawImage(src, 0, 0);
            ctx.globalCompositeOperation = 'source-atop';
            ctx.globalAlpha = Math.min(0.75, 0.45 * intensity);
            ctx.fillStyle = tint;
            ctx.fillRect(0, 0, w, h);
          }
          return makeBitmapElement(resolvedLayerId, 'circadian', dst, el.opacity);
        }
        return {
          ...el,
          stroke:
            el.stroke && el.stroke !== 'transparent'
              ? blendHexColors(el.stroke, tint, Math.min(0.85, 0.55 * intensity))
              : el.stroke,
          fill:
            el.fill && el.fill !== 'transparent'
              ? blendHexColors(el.fill, tint, Math.min(0.85, 0.45 * intensity))
              : el.fill,
        };
      });
      frames[fi] = { ...frames[fi], elements: nextEls };
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Pulso Circadiano (Amanecer → Noche) aplicado en ${indices.length} fot.`,
    };
  }

  // --------------------------------------------------------------------------
  // 22. TINTA MAGNÉTICA AUTO-CERRANTE (magnetic-ink-snap)
  // --------------------------------------------------------------------------
  if (mechanicId === 'magnetic-ink-snap') {
    const threshold = 32 * intensity;
    const indices = [safeFrameIdx];
    let snappedCount = 0;

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const cloned = f.elements.map((el) => ({
        ...el,
        points: el.points ? el.points.map((p) => ({ ...p })) : undefined,
      }));
      const pathEls = cloned.filter(
        (el) => el.layerId === resolvedLayerId && !el.isEraser && el.points && el.points.length >= 2
      );
      const endpoints: { el: CanvasElement; isStart: boolean; pt: Point }[] = [];
      for (const el of pathEls) {
        if (!el.points) continue;
        endpoints.push({ el, isStart: true, pt: el.points[0] });
        endpoints.push({ el, isStart: false, pt: el.points[el.points.length - 1] });
      }
      for (let i = 0; i < endpoints.length; i++) {
        for (let j = i + 1; j < endpoints.length; j++) {
          const a = endpoints[i];
          const b = endpoints[j];
          const d = Math.hypot(b.pt.x - a.pt.x, b.pt.y - a.pt.y);
          if (d > 0.5 && d <= threshold) {
            const mx = (a.pt.x + b.pt.x) / 2;
            const my = (a.pt.y + b.pt.y) / 2;
            a.pt.x = mx;
            a.pt.y = my;
            b.pt.x = mx;
            b.pt.y = my;
            snappedCount++;
          }
        }
      }
      return { ...f, elements: cloned };
    });

    return {
      nextProject: { ...project, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast:
        snappedCount > 0
          ? `Tinta Magnética cerró ${snappedCount} uniones abiertas (radio ${Math.round(threshold)}px)`
          : `Sin extremos sueltos dentro de ${Math.round(threshold)}px; aumenta Intensidad para mayor imán`,
    };
  }

  // --------------------------------------------------------------------------
  // 23. TINTA TÉRMICA DE VELOCIDAD (thermal-velocity-ink)
  // --------------------------------------------------------------------------
  if (mechanicId === 'thermal-velocity-ink') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const centroids = project.frames.map((f) =>
      getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements)
    );
    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const cur = centroids[fi];
      const prev = fi > 0 ? centroids[fi - 1] : cur;
      const dist = Math.hypot(cur.cx - prev.cx, cur.cy - prev.cy);
      const heat = Math.min(1, (dist / 45) * intensity + (fi % 3 === 1 ? 0.25 : 0));
      const thermalColor =
        heat < 0.45
          ? blendHexColors('#334155', '#0ea5e9', heat / 0.45)
          : blendHexColors('#f59e0b', '#ef4444', (heat - 0.45) / 0.55);

      const nextEls = f.elements.map((el) => {
        if (el.layerId !== resolvedLayerId || el.isEraser) return el;
        if (el.type === 'bitmap') {
          const src = renderLayerToCanvas(w, h, resolvedLayerId, [el]);
          const dst = document.createElement('canvas');
          dst.width = w;
          dst.height = h;
          const ctx = dst.getContext('2d');
          if (ctx) {
            ctx.drawImage(src, 0, 0);
            ctx.globalCompositeOperation = 'source-atop';
            ctx.globalAlpha = 0.65;
            ctx.fillStyle = thermalColor;
            ctx.fillRect(0, 0, w, h);
          }
          return makeBitmapElement(resolvedLayerId, 'thermal', dst, el.opacity);
        }
        return {
          ...el,
          stroke: el.stroke && el.stroke !== 'transparent' ? thermalColor : el.stroke,
        };
      });
      return { ...f, elements: nextEls };
    });

    return {
      nextProject: { ...project, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Tinta Térmica recoloró trazos según energía de velocidad',
    };
  }

  // --------------------------------------------------------------------------
  // 24. GRABADO XILOGRÁFICO VIVO (woodcut-engraving)
  // --------------------------------------------------------------------------
  if (mechanicId === 'woodcut-engraving') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, Math.min(frameSpan, 6), resolvedLayerId);

    indices.forEach((fi, stepIdx) => {
      const src = renderLayerToCanvas(w, h, resolvedLayerId, frames[fi].elements);
      const sCtx = src.getContext('2d');
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (sCtx && ctx) {
        const img = sCtx.getImageData(0, 0, w, h).data;
        const step = Math.max(5, Math.round(9 / Math.max(0.6, intensity)));
        const angle = (-28 + Math.sin(stepIdx * 1.4) * 6) * (Math.PI / 180);
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(angle);
        ctx.translate(-w / 2, -h / 2);
        ctx.strokeStyle = '#1e293b';
        for (let y = -h * 0.4; y < h * 1.4; y += step) {
          for (let x = -w * 0.4; x < w * 1.4; x += 6) {
            const rx = Math.round(
              w / 2 + (x - w / 2) * Math.cos(angle) - (y - h / 2) * Math.sin(angle)
            );
            const ry = Math.round(
              h / 2 + (x - w / 2) * Math.sin(angle) + (y - h / 2) * Math.cos(angle)
            );
            if (rx < 0 || ry < 0 || rx >= w || ry >= h) continue;
            const idx = (ry * w + rx) * 4;
            const alpha = img[idx + 3];
            if (alpha < 40) continue;
            const lum = (0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2]) / 255;
            const weight = Math.max(0.8, (1 - lum * 0.7) * step * 0.65);
            ctx.lineWidth = weight;
            ctx.strokeStyle = `rgb(${img[idx]},${img[idx + 1]},${img[idx + 2]})`;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 7, y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'woodcut', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Grabado Xilográfico Vivo aplicado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 25. NEÓN DE PLASMA VIVO (plasma-electro-stroke)
  // --------------------------------------------------------------------------
  if (mechanicId === 'plasma-electro-stroke') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const plasmaLayerId = makeUid('plasma');
    const newLayer: LayerMeta = {
      id: plasmaLayerId,
      name: 'Neón de Plasma',
      visible: true,
      opacity: 0.95,
      blendMode: 'screen',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'above');

    indices.forEach((fi, stepIdx) => {
      const fRand = seededRandom((params.seed || 11) + stepIdx * 131);
      const plasmaEls: CanvasElement[] = [];
      for (const el of frames[fi].elements) {
        if (el.layerId !== resolvedLayerId || el.isEraser) continue;
        if (el.points && el.points.length >= 2) {
          const sampled = resampleStrokePoints(el.points, 20, 48);
          const jagged = sampled.map((p, idx) => ({
            x: p.x + (idx === 0 ? 0 : (fRand() - 0.5) * 20 * intensity),
            y: p.y + (idx === 0 ? 0 : (fRand() - 0.5) * 20 * intensity),
          }));
          // Outer halo
          plasmaEls.push({
            id: makeUid('pouter'),
            layerId: plasmaLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: jagged,
            fill: 'transparent',
            stroke: accentColor,
            strokeWidth: Math.max(6, (el.strokeWidth || 4) * 2.2),
            opacity: 0.45,
            brushStyle: 'neon-laser-double',
          });
          // Hot white arc core
          plasmaEls.push({
            id: makeUid('pcore'),
            layerId: plasmaLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: jagged,
            fill: 'transparent',
            stroke: '#ffffff',
            strokeWidth: Math.max(2, (el.strokeWidth || 4) * 0.65),
            opacity: 0.92,
            brushStyle: 'ink',
          });
        }
      }
      if (plasmaEls.length === 0) {
        const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[fi].elements);
        if (!b.empty) {
          const pts: Point[] = [];
          const count = 14;
          for (let i = 0; i <= count; i++) {
            const ang = (i / count) * Math.PI * 2;
            const r = Math.max(b.w, b.h) * (0.48 + fRand() * 0.14 * intensity);
            pts.push({ x: b.cx + Math.cos(ang) * r, y: b.cy + Math.sin(ang) * r });
          }
          plasmaEls.push({
            id: makeUid('parch'),
            layerId: plasmaLayerId,
            type: 'path',
            x: 0,
            y: 0,
            points: pts,
            fill: 'transparent',
            stroke: accentColor,
            strokeWidth: 4.5,
            opacity: 0.85,
            brushStyle: 'neon-laser-double',
          });
        }
      }
      frames[fi] = { ...frames[fi], elements: [...frames[fi].elements, ...plasmaEls] };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Neón de Plasma Vivo generado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 26. ECO POLIRRÍTMICO EN CAPAS (polyrhythm-stagger)
  // --------------------------------------------------------------------------
  if (mechanicId === 'polyrhythm-stagger') {
    const visibleLayers = project.layers.filter((l) => l.visible);
    if (visibleLayers.length < 2 || project.frames.length < 2) {
      return {
        nextProject: project,
        toast: 'Necesitas al menos 2 capas visibles y 2 fotogramas para Eco Polirrítmico',
      };
    }
    const stepShift = Math.max(1, Math.round(intensity));
    const total = project.frames.length;
    const nextFrames = project.frames.map((frame, fi) => {
      const rebuilt: CanvasElement[] = [];
      for (const layer of project.layers) {
        const vIdx = visibleLayers.findIndex((vl) => vl.id === layer.id);
        if (vIdx <= 0) {
          rebuilt.push(...cloneElementsForLayer(frame.elements, layer.id, layer.id));
        } else {
          const srcIdx = ((fi - vIdx * stepShift) % total + total) % total;
          rebuilt.push(...cloneElementsForLayer(project.frames[srcIdx].elements, layer.id, layer.id));
        }
      }
      return { ...frame, elements: rebuilt };
    });

    return {
      nextProject: { ...project, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Eco Polirrítmico desfasó ${visibleLayers.length} capas (+${stepShift} fot/capa)`,
    };
  }

  // --------------------------------------------------------------------------
  // 27. AUTO-COREOGRAFÍA ORBITAL (orbital-satellite-rig)
  // --------------------------------------------------------------------------
  if (mechanicId === 'orbital-satellite-rig') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const orbitLayerId = makeUid('orbit');
    const newLayer: LayerMeta = {
      id: orbitLayerId,
      name: 'Satélite Orbital',
      visible: true,
      opacity: 0.95,
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'above');

    indices.forEach((fi, stepIdx) => {
      const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, frames[fi].elements);
      const theta = (stepIdx / Math.max(1, indices.length)) * Math.PI * 2;
      const rx = Math.max(60, b.w * 0.72) * intensity;
      const ry = Math.max(22, b.h * 0.24) * intensity;
      const ox = b.cx + Math.cos(theta) * rx;
      const oy = b.cy + Math.sin(theta) * ry;
      const depthScale = 0.65 + 0.55 * ((Math.sin(theta) + 1) / 2);

      // Orbit tail + core
      const prevTheta = theta - 0.35;
      const tailX = b.cx + Math.cos(prevTheta) * rx;
      const tailY = b.cy + Math.sin(prevTheta) * ry;
      const els: CanvasElement[] = [
        {
          id: makeUid('otail'),
          layerId: orbitLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: [
            { x: tailX, y: tailY },
            { x: ox, y: oy },
          ],
          pointWidths: [2, 11 * depthScale],
          fill: 'transparent',
          stroke: accentColor,
          strokeWidth: 8 * depthScale,
          opacity: 0.55 * depthScale,
          brushStyle: 'airbrush',
        },
        {
          id: makeUid('osat'),
          layerId: orbitLayerId,
          type: 'circle',
          x: ox,
          y: oy,
          radius: 10 * depthScale,
          fill: '#ffffff',
          stroke: accentColor,
          strokeWidth: 3.5 * depthScale,
          opacity: Math.max(0.45, depthScale),
        },
      ];
      frames[fi] = { ...frames[fi], elements: [...frames[fi].elements, ...els] };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Satélite Orbital 2.5D coreografiado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 28. SIMBIOSIS DE FONDO REACTIVO (silhouette-symbiotic-bg)
  // --------------------------------------------------------------------------
  if (mechanicId === 'silhouette-symbiotic-bg') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const bgLayerId = makeUid('symbio');
    const newLayer: LayerMeta = {
      id: bgLayerId,
      name: 'Fondo Simbiótico',
      visible: true,
      opacity: 0.8,
      blendMode: 'screen',
    };
    const nextLayers = insertLayerRelative(project.layers, resolvedLayerId, newLayer, 'below');

    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const b = getLayerCentroidAndBounds(w, h, resolvedLayerId, f.elements);
      if (b.empty) return f;
      const radius = Math.max(b.w, b.h) * 0.65 * intensity;
      const groundY = Math.min(h - 14, b.y + b.h + 8);
      const els: CanvasElement[] = [
        {
          id: makeUid('symhalo'),
          layerId: bgLayerId,
          type: 'circle',
          x: b.cx,
          y: b.cy,
          radius,
          fill: accentColor,
          stroke: '#ffffff',
          strokeWidth: 2.5,
          opacity: 0.24,
        },
        {
          id: makeUid('sympool'),
          layerId: bgLayerId,
          type: 'path',
          x: 0,
          y: 0,
          points: [
            { x: b.cx - b.w * 0.58, y: groundY },
            { x: b.cx, y: groundY },
            { x: b.cx + b.w * 0.58, y: groundY },
          ],
          pointWidths: [2, 16 * intensity, 2],
          fill: 'transparent',
          stroke: accentColor,
          strokeWidth: 10 * intensity,
          opacity: 0.55,
          brushStyle: 'airbrush',
        },
      ];
      return { ...f, elements: [...f.elements, ...els] };
    });

    return {
      nextProject: { ...project, layers: nextLayers, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Fondo Simbiótico Reactivo creado detrás de cada pose',
    };
  }

  // --------------------------------------------------------------------------
  // 29. CALIGRAFÍA EVOLUTIVA (calligraphy-growth)
  // --------------------------------------------------------------------------
  if (mechanicId === 'calligraphy-growth') {
    const { frames, indices } = ensureSequenceFrames(project, safeFrameIdx, frameSpan, resolvedLayerId);
    const baseEls = frames[safeFrameIdx].elements.filter(
      (el) => el.layerId === resolvedLayerId && !el.isEraser
    );
    const vectorCount = baseEls.filter((el) => el.points && el.points.length >= 2).length;
    const baseCanvas =
      vectorCount === 0 ? renderLayerToCanvas(w, h, resolvedLayerId, baseEls) : null;

    indices.forEach((fi, stepIdx) => {
      const progress = indices.length > 1 ? (stepIdx + 1) / indices.length : 1;
      if (baseCanvas) {
        const dst = document.createElement('canvas');
        dst.width = w;
        dst.height = h;
        const ctx = dst.getContext('2d');
        if (ctx) {
          ctx.drawImage(baseCanvas, 0, 0, w, h * progress, 0, 0, w, h * progress);
        }
        frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, [
          makeBitmapElement(resolvedLayerId, 'calig', dst, 1),
        ]);
        return;
      }

      const totalPts = baseEls.reduce((acc, el) => acc + (el.points?.length || 1), 0);
      let budget = Math.max(2, Math.round(totalPts * progress));
      const partialEls: CanvasElement[] = [];
      let tipPoint: Point | null = null;

      for (const el of baseEls) {
        if (budget <= 0) break;
        if (el.points && el.points.length >= 2) {
          const take = Math.min(el.points.length, budget);
          if (take >= 2) {
            const slice = el.points.slice(0, take).map((p) => ({ ...p }));
            tipPoint = slice[slice.length - 1];
            partialEls.push({
              ...el,
              id: makeUid('calig'),
              points: slice,
              pointWidths: el.pointWidths ? el.pointWidths.slice(0, take) : undefined,
            });
          }
          budget -= el.points.length;
        } else {
          partialEls.push({ ...el, id: makeUid('calig') });
          tipPoint = { x: el.x, y: el.y };
          budget -= 1;
        }
      }

      if (tipPoint && progress < 0.99) {
        partialEls.push({
          id: makeUid('spark'),
          layerId: resolvedLayerId,
          type: 'circle',
          x: tipPoint.x,
          y: tipPoint.y,
          radius: 7 * intensity,
          fill: '#ffffff',
          stroke: accentColor,
          strokeWidth: 3,
          opacity: 0.95,
        });
      }

      frames[fi] = replaceLayerElementsInFrame(frames[fi], resolvedLayerId, partialEls);
    });

    return {
      nextProject: { ...project, frames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: `Caligrafía Evolutiva animó el trazado en ${indices.length} fotogramas`,
    };
  }

  // --------------------------------------------------------------------------
  // 30. SINCRONÍA CAÓTICA RÍTMICA (glitch-beat-stitch)
  // --------------------------------------------------------------------------
  if (mechanicId === 'glitch-beat-stitch') {
    const indices = getAllTargetIndices(project, safeFrameIdx);
    const nextFrames = project.frames.map((f, fi) => {
      if (!indices.includes(fi)) return f;
      const isBeat = fi % 3 === 1 || indices.length === 1;
      if (!isBeat) return f;

      const src = renderLayerToCanvas(w, h, resolvedLayerId, f.elements);
      const maskCheck = createSilhouetteAlphaMask(src);
      const dst = document.createElement('canvas');
      dst.width = w;
      dst.height = h;
      const ctx = dst.getContext('2d');
      if (ctx) {
        const bands = 10;
        const bandH = Math.ceil(h / bands);
        for (let bIdx = 0; bIdx < bands; bIdx++) {
          const shift = ((bIdx + fi) % 3 === 0 ? 1 : -1) * (10 + ((bIdx * 17 + fi * 13) % 24)) * intensity;
          const sy = bIdx * bandH;
          ctx.drawImage(maskCheck, 0, sy, w, bandH, shift, sy, w, bandH);
        }
        // Chromatic cyan accent echo slice
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(maskCheck, 10 * intensity, -2);
        ctx.restore();
      }
      return replaceLayerElementsInFrame(f, resolvedLayerId, [
        makeBitmapElement(resolvedLayerId, 'glitchbeat', dst, 1),
      ]);
    });

    return {
      nextProject: { ...project, frames: nextFrames, updatedAt: Date.now() },
      nextFrameIndex: safeFrameIdx,
      toast: 'Sincronía Caótica Rítmica aplicada sobre los pulsos de beat',
    };
  }

  return { nextProject: project, toast: 'Mecánica completada' };
}
