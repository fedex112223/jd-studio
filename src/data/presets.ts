import {
  AnimationStylePreset,
  BrushPresetInfo,
  CanvasPreset,
  OnionSkinConfig,
  Project,
} from '../types/animation';
import { WATERCOLOR_TEXTURE_PRESETS } from '../utils/brushEngineHelpers';

export const BRUSH_PRESETS: BrushPresetInfo[] = [
  // Anime y Caricatura (16)
  { id: 'anime-lineart', name: 'Anime Tinta Limpia', category: 'Anime y Caricatura', defaultTaperStart: 0.15, defaultTaperEnd: 0.08 },
  { id: 'sakuga-genga', name: 'Boceto Sakuga / Genga', category: 'Anime y Caricatura', defaultTaperStart: 0.45, defaultTaperEnd: 0.35 },
  { id: 'anime-hair-shine', name: 'Brillo Pelo Anime', category: 'Anime y Caricatura', defaultTaperStart: 0.2, defaultTaperEnd: 0.2 },
  { id: 'sakuga-smear', name: 'Barrido Smear Sakuga', category: 'Anime y Caricatura', defaultTaperStart: 0.15, defaultTaperEnd: 0.15 },
  { id: 'manga-screentone', name: 'Trama Anime / Manga', category: 'Anime y Caricatura', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'dbz-hair-spike', name: 'Mechón en Pico', category: 'Anime y Caricatura', defaultTaperStart: 1.0, defaultTaperEnd: 0.0 },
  { id: 'aura-kaioken-mist', name: 'Aura Dual Carmesí', category: 'Anime y Caricatura', defaultTaperStart: 0.3, defaultTaperEnd: 0.25 },
  { id: 'aura-rose-flame', name: 'Llama Estilizada', category: 'Anime y Caricatura', defaultTaperStart: 0.35, defaultTaperEnd: 0.2 },
  { id: 'aura-ultra-instinct', name: 'Plasma Astral', category: 'Anime y Caricatura', defaultTaperStart: 0.3, defaultTaperEnd: 0.2 },
  { id: 'aura-cosmic-particles', name: 'Polvo Estelar', category: 'Anime y Caricatura', defaultTaperStart: 0.6, defaultTaperEnd: 0.6 },
  { id: 'dbz-ink', name: 'Tinta Acción Manga', category: 'Anime y Caricatura', defaultTaperStart: 0.12, defaultTaperEnd: 0.06 },
  { id: 'dbz-ki-aura', name: 'Aura Dorada / Energía', category: 'Anime y Caricatura', defaultTaperStart: 0.25, defaultTaperEnd: 0.12 },
  { id: 'dbz-spark-lightning', name: 'Rayos de Energía', category: 'Anime y Caricatura', defaultTaperStart: 0.25, defaultTaperEnd: 0.15 },
  { id: 'dbz-impact-cross', name: 'Achurado de Impacto', category: 'Anime y Caricatura', defaultTaperStart: 0.6, defaultTaperEnd: 0.4 },
  { id: 'simpsons-monoline', name: 'Monolínea TV Clásica', category: 'Anime y Caricatura', defaultTaperStart: 1.0, defaultTaperEnd: 1.0 },
  { id: 'cartoon-cel-wobble', name: 'Tinta Caricatura 90s', category: 'Anime y Caricatura', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'cartoon-squash-line', name: 'Trazo Cartoon Elástico', category: 'Anime y Caricatura', defaultTaperStart: 0.5, defaultTaperEnd: 0.45 },
  { id: 'totaldrama-vector', name: 'Vector Cut-Out', category: 'Anime y Caricatura', defaultTaperStart: 0.75, defaultTaperEnd: 0.7 },
  { id: 'totaldrama-bold-rim', name: 'Contorno Grueso Cut-Out', category: 'Anime y Caricatura', defaultTaperStart: 0.9, defaultTaperEnd: 0.9 },
  { id: 'cel-shadow-hard', name: 'Sombra Cel Dura', category: 'Anime y Caricatura', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'rim-light-edge', name: 'Luz de Borde Anime', category: 'Anime y Caricatura', defaultTaperStart: 0.2, defaultTaperEnd: 0.15 },
  { id: 'manga-speed-brush', name: 'Trazo Ráfaga Manga', category: 'Anime y Caricatura', defaultTaperStart: 0.25, defaultTaperEnd: 0.0 },
  { id: 'anime-cloud-puff', name: 'Nube Cel Anime', category: 'Anime y Caricatura', defaultTaperStart: 0.5, defaultTaperEnd: 0.45 },
  { id: 'neon-laser-double', name: 'Láser Dual Plasma', category: 'Anime y Caricatura', defaultTaperStart: 0.3, defaultTaperEnd: 0.2 },
  { id: 'filled-outline-tube', name: 'Tubo Relleno + Contorno', category: 'Anime y Caricatura', defaultTaperStart: 0.85, defaultTaperEnd: 0.85 },
  { id: 'multi-strand-fur', name: 'Cabello / Pelaje Multi-Hebra', category: 'Anime y Caricatura', defaultTaperStart: 0.25, defaultTaperEnd: 0.08 },
  { id: 'fractal-crack-bolt', name: 'Grietas / Rayos Fractales', category: 'Anime y Caricatura', defaultTaperStart: 0.3, defaultTaperEnd: 0.08 },

  // Tinta y Cómic (12)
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
  { id: 'stipple-engraving', name: 'Grabado / Pluma Talla', category: 'Tinta y Cómic', defaultTaperStart: 0.35, defaultTaperEnd: 0.25 },
  { id: 'wet-ink-bleed', name: 'Tinta Húmeda Japón', category: 'Tinta y Cómic', defaultTaperStart: 0.35, defaultTaperEnd: 0.15 },

  // Lápices y Carboncillo (11)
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
  { id: 'oil-pastel-textured', name: 'Óleo Pastel Cremoso', category: 'Lápices y Carboncillo', defaultTaperStart: 0.75, defaultTaperEnd: 0.65 },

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
  { id: 'wet-mixer-brush', name: 'Mezclador Húmedo Real', category: 'Pintura y Acuarela', defaultTaperStart: 0.7, defaultTaperEnd: 0.55 },
  { id: 'foliage-cluster', name: 'Follaje Luz / Sombra', category: 'Pintura y Acuarela', defaultTaperStart: 0.8, defaultTaperEnd: 0.75 },
  ...WATERCOLOR_TEXTURE_PRESETS,

  // Marcadores y Caligrafía (11)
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
  { id: 'ribbon-fold-brush', name: 'Cinta / Tela 3D', category: 'Marcadores y Caligrafía', defaultTaperStart: 0.8, defaultTaperEnd: 0.7 },

  // Aerógrafos (11)
  { id: 'airbrush-soft-pro', name: 'Aerógrafo Suave HD', category: 'Aerógrafos', defaultTaperStart: 0.6, defaultTaperEnd: 0.6 },
  { id: 'airbrush-hard-edge', name: 'Aerógrafo Borde Duro', category: 'Aerógrafos', defaultTaperStart: 0.8, defaultTaperEnd: 0.8 },
  { id: 'airbrush-stipple-noise', name: 'Aerógrafo Grano Fino', category: 'Aerógrafos', defaultTaperStart: 0.7, defaultTaperEnd: 0.7 },
  { id: 'airbrush-spatter-mist', name: 'Aerógrafo Rocío Micro', category: 'Aerógrafos', defaultTaperStart: 0.65, defaultTaperEnd: 0.65 },
  { id: 'airbrush-neon-bloom', name: 'Aerógrafo Neón Glow', category: 'Aerógrafos', defaultTaperStart: 0.5, defaultTaperEnd: 0.5 },
  { id: 'airbrush-dual-gradient', name: 'Aerógrafo Bicolor Dual', category: 'Aerógrafos', defaultTaperStart: 0.7, defaultTaperEnd: 0.7 },
  { id: 'airbrush-velvet-shader', name: 'Aerógrafo Sombra Terciopelo', category: 'Aerógrafos', defaultTaperStart: 0.45, defaultTaperEnd: 0.45 },
  { id: 'airbrush-stencil-crisp', name: 'Aerógrafo Esténcil', category: 'Aerógrafos', defaultTaperStart: 0.9, defaultTaperEnd: 0.9 },
  { id: 'airbrush-starlight-dust', name: 'Aerógrafo Polvo Estelar', category: 'Aerógrafos', defaultTaperStart: 0.55, defaultTaperEnd: 0.55 },
  { id: 'airbrush-graffiti-cap', name: 'Aerógrafo Boquilla Graffiti', category: 'Aerógrafos', defaultTaperStart: 0.85, defaultTaperEnd: 0.75 },
  { id: 'airbrush-directional-fan', name: 'Aerógrafo Abanico Plano', category: 'Aerógrafos', defaultTaperStart: 0.75, defaultTaperEnd: 0.75 },

  // Texturas y Efectos (14)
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
  { id: 'sakura-petals', name: 'Pétalos al Viento', category: 'Texturas y Efectos', defaultTaperStart: 0.75, defaultTaperEnd: 0.65 },
  { id: 'chain-links', name: 'Cadena Metálica', category: 'Texturas y Efectos', defaultTaperStart: 0.9, defaultTaperEnd: 0.9 },
  { id: 'glitter-shimmer', name: 'Destellos Mágicos', category: 'Texturas y Efectos', defaultTaperStart: 0.65, defaultTaperEnd: 0.65 },
  { id: 'chrome-highlight', name: 'Cromo / Brillo Metálico', category: 'Texturas y Efectos', defaultTaperStart: 0.3, defaultTaperEnd: 0.2 },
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
  { label: 'Azul Genga', value: '#f0f7ff' },
  { label: 'Verde Cel', value: '#ecfdf5' },
  { label: 'Papel Kraft', value: '#e8d5b7' },
  { label: 'Azul Blueprint', value: '#1e3a5f' },
  { label: 'Pizarra Oscura', value: '#18181b' },
  { label: 'Transparente', value: 'transparent' },
];

export const DEFAULT_ONION_SKIN_CONFIG: OnionSkinConfig = {
  prevCount: 1,
  nextCount: 1,
  prevColor: '#3b82f6',
  nextColor: '#ec4899',
  opacity: 0.24,
};

export const ANIMATION_STYLE_PRESETS: AnimationStylePreset[] = [
  {
    id: 'anime-sakuga',
    name: 'Anime Sakuga',
    subtitle: 'Tinta fina con puntas afiladas · Sombra cel · En 2s (12/24 FPS)',
    badgeColor: '#3b82f6',
    recommendedBrush: 'anime-lineart',
    brushSize: 5,
    taperStart: 0.15,
    taperEnd: 0.08,
    stabilizer: 6,
    fps: 12,
    exposureStep: 2,
    paperColor: '#ffffff',
    inkColor: '#111827',
    palette: [
      '#111827', '#334155', '#fde2d2', '#f3b79c',
      '#c87d65', '#3b82f6', '#1d4ed8', '#ef4444',
      '#f472b6', '#fbbf24', '#a855f7', '#ffffff',
    ],
  },
  {
    id: 'dragon-ball',
    name: 'Acción Manga / Impacto',
    subtitle: 'Contornos marcados, sombras duras, aura y energía eléctrica',
    badgeColor: '#f97316',
    recommendedBrush: 'dbz-ink',
    brushSize: 8,
    taperStart: 0.12,
    taperEnd: 0.06,
    stabilizer: 5,
    fps: 24,
    exposureStep: 1,
    paperColor: '#ffffff',
    inkColor: '#09090b',
    palette: [
      '#09090b', '#f97316', '#ea580c', '#1d4ed8',
      '#facc15', '#fef08a', '#38bdf8', '#c026d3',
      '#22c55e', '#f5cba7', '#c6865c', '#ffffff',
    ],
  },
  {
    id: 'simpsons',
    name: 'Caricatura TV 90s',
    subtitle: 'Monolínea uniforme redonda · Colores planos vibrantes · 24 FPS',
    badgeColor: '#eab308',
    recommendedBrush: 'simpsons-monoline',
    brushSize: 7,
    taperStart: 1.0,
    taperEnd: 1.0,
    stabilizer: 6,
    fps: 24,
    exposureStep: 2,
    paperColor: '#faf8f5',
    inkColor: '#000000',
    palette: [
      '#000000', '#ffd90f', '#e6b800', '#f14e23',
      '#0b7ec8', '#60a5fa', '#7cc65e', '#f472b6',
      '#a86832', '#94a3b8', '#ef4444', '#ffffff',
    ],
  },
  {
    id: 'total-drama',
    name: 'Vector Flash Cut-Out',
    subtitle: 'Trazo geométrico cortante · Contorno grueso cut-out · Vector limpio',
    badgeColor: '#10b981',
    recommendedBrush: 'totaldrama-vector',
    brushSize: 9,
    taperStart: 0.75,
    taperEnd: 0.7,
    stabilizer: 7,
    fps: 24,
    exposureStep: 2,
    paperColor: '#ffffff',
    inkColor: '#18181b',
    palette: [
      '#18181b', '#3f3f46', '#f4c7a1', '#d99b6c',
      '#10b981', '#0ea5e9', '#ec4899', '#f59e0b',
      '#ef4444', '#6366f1', '#84cc16', '#ffffff',
    ],
  },
  {
    id: 'genga-paper',
    name: 'Boceto Genga (Papel Azul)',
    subtitle: 'Lápiz azul/rojo de animador tradicional sobre papel de estudio',
    badgeColor: '#0284c7',
    recommendedBrush: 'sakuga-genga',
    brushSize: 6,
    taperStart: 0.45,
    taperEnd: 0.35,
    stabilizer: 3,
    fps: 12,
    exposureStep: 2,
    paperColor: '#f0f7ff',
    inkColor: '#2563eb',
    palette: [
      '#2563eb', '#dc2626', '#16a34a', '#0f172a',
      '#7c3aed', '#ea580c', '#0891b2', '#64748b',
      '#93c5fd', '#fca5a5', '#86efac', '#ffffff',
    ],
  },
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
