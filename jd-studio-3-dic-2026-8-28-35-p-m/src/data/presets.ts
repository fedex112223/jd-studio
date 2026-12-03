import { BrushPresetInfo, CanvasPreset, Project } from '../types/animation';

export const BRUSH_PRESETS: BrushPresetInfo[] = [
  // Tinta y Cómic (10)
  { id: 'gpen', name: 'Pluma G', category: 'Tinta y Cómic', defaultTaperStart: 0.35, defaultTaperEnd: 0.12 },
  { id: 'ink', name: 'Tinta China', category: 'Tinta y Cómic', defaultTaperStart: 0.25, defaultTaperEnd: 0.08 },
  { id: 'marupen', name: 'Pluma Maru', category: 'Tinta y Cómic', defaultTaperStart: 0.2, defaultTaperEnd: 0.08 },
  { id: 'kaburapen', name: 'Pluma Kabura', category: 'Tinta y Cómic', defaultTaperStart: 0.55, defaultTaperEnd: 0.35 },
  { id: 'sumibrush', name: 'Pincel Sumi-e', category: 'Tinta y Cómic', defaultTaperStart: 0.3, defaultTaperEnd: 0.1 },
  { id: 'fudepen', name: 'Rotulador Fude', category: 'Tinta y Cómic', defaultTaperStart: 0.15, defaultTaperEnd: 0.08 },
  { id: 'technicalpen', name: 'Estilógrafo 0.3', category: 'Tinta y Cómic', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'roughink', name: 'Tinta Rugosa', category: 'Tinta y Cómic', defaultTaperStart: 0.4, defaultTaperEnd: 0.2 },
  { id: 'doubleink', name: 'Doble Trazo', category: 'Tinta y Cómic', defaultTaperStart: 0.75, defaultTaperEnd: 0.75 },
  { id: 'outlineglow', name: 'Contorno Cómic', category: 'Tinta y Cómic', defaultTaperStart: 0.8, defaultTaperEnd: 0.8 },

  // Lápices y Carboncillo (10)
  { id: 'pencil', name: 'Lápiz Grafito', category: 'Lápices y Carboncillo', defaultTaperStart: 0.45, defaultTaperEnd: 0.35 },
  { id: 'mechanical', name: 'Portaminas', category: 'Lápices y Carboncillo', defaultTaperStart: 0.9, defaultTaperEnd: 0.85 },
  { id: 'charcoal', name: 'Carboncillo', category: 'Lápices y Carboncillo', defaultTaperStart: 0.5, defaultTaperEnd: 0.4 },
  { id: 'pencil-2b', name: 'Lápiz 2B Suave', category: 'Lápices y Carboncillo', defaultTaperStart: 0.4, defaultTaperEnd: 0.3 },
  { id: 'pencil-6b', name: 'Lápiz 6B Oscuro', category: 'Lápices y Carboncillo', defaultTaperStart: 0.5, defaultTaperEnd: 0.4 },
  { id: 'pencil-h', name: 'Lápiz H Duro', category: 'Lápices y Carboncillo', defaultTaperStart: 0.75, defaultTaperEnd: 0.7 },
  { id: 'colored-pencil', name: 'Lápiz de Color', category: 'Lápices y Carboncillo', defaultTaperStart: 0.55, defaultTaperEnd: 0.45 },
  { id: 'pastel-chalk', name: 'Tiza Pastel', category: 'Lápices y Carboncillo', defaultTaperStart: 0.65, defaultTaperEnd: 0.6 },
  { id: 'conte-crayon', name: 'Crayón Conté', category: 'Lápices y Carboncillo', defaultTaperStart: 0.75, defaultTaperEnd: 0.7 },
  { id: 'sketch-multi', name: 'Boceto Múltiple', category: 'Lápices y Carboncillo', defaultTaperStart: 0.45, defaultTaperEnd: 0.45 },

  // Pintura y Acuarela (10)
  { id: 'watercolor', name: 'Acuarela', category: 'Pintura y Acuarela', defaultTaperStart: 0.65, defaultTaperEnd: 0.55 },
  { id: 'gouache', name: 'Gouache Opaco', category: 'Pintura y Acuarela', defaultTaperStart: 0.85, defaultTaperEnd: 0.75 },
  { id: 'oil-impasto', name: 'Óleo Impasto', category: 'Pintura y Acuarela', defaultTaperStart: 0.75, defaultTaperEnd: 0.6 },
  { id: 'acrylic-flat', name: 'Acrílico Plano', category: 'Pintura y Acuarela', defaultTaperStart: 0.8, defaultTaperEnd: 0.75 },
  { id: 'dry-brush', name: 'Pincel Seco', category: 'Pintura y Acuarela', defaultTaperStart: 0.6, defaultTaperEnd: 0.35 },
  { id: 'wet-wash', name: 'Aguada Húmeda', category: 'Pintura y Acuarela', defaultTaperStart: 0.7, defaultTaperEnd: 0.7 },
  { id: 'fan-brush', name: 'Pincel Abanico', category: 'Pintura y Acuarela', defaultTaperStart: 0.7, defaultTaperEnd: 0.5 },
  { id: 'palette-knife', name: 'Espátula', category: 'Pintura y Acuarela', defaultTaperStart: 0.9, defaultTaperEnd: 0.6 },
  { id: 'tempera', name: 'Témpera Suave', category: 'Pintura y Acuarela', defaultTaperStart: 0.75, defaultTaperEnd: 0.7 },
  { id: 'blend-smear', name: 'Veladura Suave', category: 'Pintura y Acuarela', defaultTaperStart: 0.5, defaultTaperEnd: 0.5 },

  // Marcadores y Caligrafía (10)
  { id: 'marker', name: 'Rotulador', category: 'Marcadores y Caligrafía', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'calligraphy', name: 'Caligrafía', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.2, defaultTaperEnd: 0.2 },
  { id: 'highlighter', name: 'Subrayador Neón', category: 'Marcadores y Caligrafía', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'chisel-marker', name: 'Rotulador Biselado', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.9, defaultTaperEnd: 0.9 },
  { id: 'brush-marker', name: 'Marcador Pincel', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.35, defaultTaperEnd: 0.2 },
  { id: 'flat-ribbon', name: 'Cinta Plana', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'gothic-nib', name: 'Pluma Gótica', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.65, defaultTaperEnd: 0.65 },
  { id: 'copperplate', name: 'Caligrafía Inglesa', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.2, defaultTaperEnd: 0.15 },
  { id: 'italic-pen', name: 'Pluma Itálica', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.5, defaultTaperEnd: 0.45 },
  { id: 'neon-marker', name: 'Rotulador Fluorescente', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },

  // Texturas y Efectos (10)
  { id: 'airbrush', name: 'Aerógrafo', category: 'Texturas y Efectos', defaultTaperStart: 0.8, defaultTaperEnd: 0.8 },
  { id: 'spray', name: 'Pincel Textura', category: 'Texturas y Efectos', defaultTaperStart: 0.75, defaultTaperEnd: 0.75 },
  { id: 'halftone-dots', name: 'Trama Semitono', category: 'Texturas y Efectos', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'crosshatch', name: 'Achurado Cruzado', category: 'Texturas y Efectos', defaultTaperStart: 0.8, defaultTaperEnd: 0.8 },
  { id: 'stipple', name: 'Puntillismo', category: 'Texturas y Efectos', defaultTaperStart: 0.75, defaultTaperEnd: 0.75 },
  { id: 'splatter', name: 'Salpicadura', category: 'Texturas y Efectos', defaultTaperStart: 0.7, defaultTaperEnd: 0.7 },
  { id: 'dashed-stitch', name: 'Pespunte / Costura', category: 'Texturas y Efectos', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'sparkle-trail', name: 'Estela de Destellos', category: 'Texturas y Efectos', defaultTaperStart: 0.6, defaultTaperEnd: 0.6 },
  { id: 'smoke-wisp', name: 'Humo / Niebla', category: 'Texturas y Efectos', defaultTaperStart: 0.4, defaultTaperEnd: 0.35 },
  { id: 'rainbow-prism', name: 'Arcoíris Prisma', category: 'Texturas y Efectos', defaultTaperStart: 0.7, defaultTaperEnd: 0.7 },
];

export const CANVAS_PRESETS: CanvasPreset[] = [
  {
    id: 'mobile-vertical',
    name: 'Teléfono Vertical',
    subtitle: 'Reels · Shorts · TikTok',
    width: 1080,
    height: 1920,
    dpi: 150,
    aspectLabel: '9:16',
  },
  {
    id: 'hd-landscape',
    name: 'Animación HD',
    subtitle: 'Panorámico ligero para móvil',
    width: 1280,
    height: 720,
    dpi: 150,
    aspectLabel: '16:9',
  },
  {
    id: 'fhd-landscape',
    name: 'Full HD Cine',
    subtitle: 'Alta definición estándar',
    width: 1920,
    height: 1080,
    dpi: 300,
    aspectLabel: '16:9',
  },
  {
    id: 'square-social',
    name: 'Cuadrado',
    subtitle: 'Sprites · Stickers · Post',
    width: 1080,
    height: 1080,
    dpi: 300,
    aspectLabel: '1:1',
  },
  {
    id: 'classic-4-3',
    name: 'Dibujo Clásico',
    subtitle: 'Proporción tradicional 2D',
    width: 1200,
    height: 900,
    dpi: 150,
    aspectLabel: '4:3',
  },
  {
    id: 'quick-sketch',
    name: 'Boceto Rápido',
    subtitle: 'Máxima fluidez táctil',
    width: 800,
    height: 600,
    dpi: 72,
    aspectLabel: '4:3',
  },
];

export const COLOR_SWATCHES: string[] = [
  '#0f172a', // Negro tinta
  '#475569', // Gris grafito
  '#ef4444', // Rojo coral
  '#f97316', // Naranja
  '#eab308', // Amarillo sol
  '#22c55e', // Verde hoja
  '#06b6d4', // Cian
  '#2563eb', // Azul cobalto
  '#8b5cf6', // Violeta
  '#ec4899', // Magenta
  '#92400e', // Sepia
  '#ffffff', // Blanco
];

export const PAPER_COLORS: { label: string; value: string }[] = [
  { label: 'Blanco Puro', value: '#ffffff' },
  { label: 'Papel Crema', value: '#faf8f5' },
  { label: 'Gris Suave', value: '#f1f5f9' },
];

export function createStarterProjects(): Project[] {
  return [
    {
      id: 'proj-bounce',
      name: 'Rebote Clásico',
      width: 1200,
      height: 900,
      dpi: 150,
      fps: 12,
      paperColor: '#ffffff',
      updatedAt: Date.now() - 3600_000,
      layers: [
        { id: 'layer-bg', name: 'Fondo / Suelo', visible: true, opacity: 1 },
        { id: 'layer-ink', name: 'Animación', visible: true, opacity: 1 },
      ],
      frames: [
        {
          id: 'f-1',
          elements: [
            { id: 's1', layerId: 'layer-bg', type: 'line', x: 220, y: 720, endX: 980, endY: 720, fill: 'transparent', stroke: '#94a3b8', strokeWidth: 6, opacity: 1 },
            { id: 'b1', layerId: 'layer-ink', type: 'circle', x: 600, y: 200, radius: 65, fill: '#2563eb', stroke: '#0f172a', strokeWidth: 6, opacity: 1 },
          ],
        },
        {
          id: 'f-2',
          elements: [
            { id: 's2', layerId: 'layer-bg', type: 'line', x: 220, y: 720, endX: 980, endY: 720, fill: 'transparent', stroke: '#94a3b8', strokeWidth: 6, opacity: 1 },
            { id: 'b2', layerId: 'layer-ink', type: 'circle', x: 600, y: 340, radius: 65, fill: '#2563eb', stroke: '#0f172a', strokeWidth: 6, opacity: 1 },
          ],
        },
        {
          id: 'f-3',
          elements: [
            { id: 's3', layerId: 'layer-bg', type: 'line', x: 220, y: 720, endX: 980, endY: 720, fill: 'transparent', stroke: '#94a3b8', strokeWidth: 6, opacity: 1 },
            { id: 'b3', layerId: 'layer-ink', type: 'circle', x: 600, y: 520, radius: 65, fill: '#2563eb', stroke: '#0f172a', strokeWidth: 6, opacity: 1 },
          ],
        },
        {
          id: 'f-4',
          elements: [
            { id: 's4', layerId: 'layer-bg', type: 'line', x: 220, y: 720, endX: 980, endY: 720, fill: 'transparent', stroke: '#94a3b8', strokeWidth: 6, opacity: 1 },
            { id: 'b4', layerId: 'layer-ink', type: 'rect', x: 515, y: 625, width: 170, height: 90, fill: '#2563eb', stroke: '#0f172a', strokeWidth: 6, opacity: 1 },
          ],
        },
        {
          id: 'f-5',
          elements: [
            { id: 's5', layerId: 'layer-bg', type: 'line', x: 220, y: 720, endX: 980, endY: 720, fill: 'transparent', stroke: '#94a3b8', strokeWidth: 6, opacity: 1 },
            { id: 'b5', layerId: 'layer-ink', type: 'circle', x: 600, y: 480, radius: 65, fill: '#2563eb', stroke: '#0f172a', strokeWidth: 6, opacity: 1 },
          ],
        },
      ],
    },
    {
      id: 'proj-reel',
      name: 'Lienzo Vertical Móvil',
      width: 1080,
      height: 1920,
      dpi: 150,
      fps: 12,
      paperColor: '#ffffff',
      updatedAt: Date.now() - 86400_000,
      layers: [
        { id: 'layer-sketch', name: 'Boceto', visible: true, opacity: 0.6 },
        { id: 'layer-ink', name: 'Tinta', visible: true, opacity: 1 },
      ],
      frames: [
        { id: 'r-1', elements: [] },
        { id: 'r-2', elements: [] },
      ],
    },
  ];
}
