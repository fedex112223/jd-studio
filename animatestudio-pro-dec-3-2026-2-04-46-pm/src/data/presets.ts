import { BrushPresetInfo, CanvasPreset, Project } from '../types/animation';

export const BRUSH_PRESETS: BrushPresetInfo[] = [
  { id: 'gpen', name: 'Pluma G', defaultTaperStart: 0.35, defaultTaperEnd: 0.12 },
  { id: 'pencil', name: 'Lápiz Grafito', defaultTaperStart: 0.45, defaultTaperEnd: 0.35 },
  { id: 'mechanical', name: 'Portaminas', defaultTaperStart: 0.9, defaultTaperEnd: 0.85 },
  { id: 'ink', name: 'Tinta China', defaultTaperStart: 0.25, defaultTaperEnd: 0.08 },
  { id: 'marker', name: 'Rotulador', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'airbrush', name: 'Aerógrafo', defaultTaperStart: 0.8, defaultTaperEnd: 0.8 },
  { id: 'watercolor', name: 'Acuarela', defaultTaperStart: 0.65, defaultTaperEnd: 0.55 },
  { id: 'calligraphy', name: 'Caligrafía', defaultTaperStart: 0.2, defaultTaperEnd: 0.2 },
  { id: 'charcoal', name: 'Carboncillo', defaultTaperStart: 0.5, defaultTaperEnd: 0.4 },
  { id: 'spray', name: 'Pincel Textura', defaultTaperStart: 0.75, defaultTaperEnd: 0.75 },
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
