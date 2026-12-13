export type InviteIconShape = 'rounded' | 'circle' | 'square';

export type InviteButtonBlueTone =
  | 'electric'
  | 'royal'
  | 'sky'
  | 'neon'
  | 'ocean';

export type InviteVisualEffect =
  | 'none'
  | 'aurora'
  | 'neon-pulse'
  | 'sparkles'
  | 'holo-foil'
  | 'cyber-grid'
  | 'confetti-stars'
  | 'fire-embers';

export type InviteBorderStyle = 'solid' | 'neon' | 'double' | 'glass';

export interface CommunityInviteDraft {
  communityName: string;
  description: string;
  linkUrl: string;
  iconUrl: string;
  badgeText: string;
  iconShape: InviteIconShape;
  bgColor1: string;
  bgColor2: string;
  gradientAngle: number;
  accentColor: string;
  titleColor: string;
  textColor: string;
  buttonBlueTone: InviteButtonBlueTone;
  visualEffect: InviteVisualEffect;
  effectIntensity: number;
  borderStyle: InviteBorderStyle;
  borderRadius: number;
  glassBlur: number;
  shadowGlow: number;
  cardScale: number;
  previewOffsetX: number;
  previewOffsetY: number;
  showFloatingBanner: boolean;
  published: boolean;
}

export interface CommunityInviteRecord extends CommunityInviteDraft {
  id: string;
  ownerUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export const INVITE_MIN_SCALE = 0.55;
export const INVITE_MAX_SCALE = 1.85;
export const INVITE_MIN_OFFSET = -1200;
export const INVITE_MAX_OFFSET = 1200;
export const INVITE_MAX_ICON_CHARS = 220000;

export const INVITE_BLUE_TONE_OPTIONS: Array<{
  id: InviteButtonBlueTone;
  label: string;
  swatch: string;
  gradient: string;
  shadow: string;
}> = [
  {
    id: 'electric',
    label: 'Azul Eléctrico',
    swatch: '#2563eb',
    gradient: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 55%, #1e40af 100%)',
    shadow: '0 10px 26px -6px rgba(37, 99, 235, 0.72)',
  },
  {
    id: 'royal',
    label: 'Azul Real',
    swatch: '#1d4ed8',
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 60%, #172554 100%)',
    shadow: '0 10px 26px -6px rgba(29, 78, 216, 0.75)',
  },
  {
    id: 'sky',
    label: 'Azul Cielo',
    swatch: '#0ea5e9',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 60%, #0369a1 100%)',
    shadow: '0 10px 26px -6px rgba(14, 165, 233, 0.72)',
  },
  {
    id: 'neon',
    label: 'Azul Neón',
    swatch: '#00a6ff',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 50%, #312e81 100%)',
    shadow: '0 10px 28px -5px rgba(56, 189, 248, 0.78)',
  },
  {
    id: 'ocean',
    label: 'Azul Océano',
    swatch: '#0284c7',
    gradient: 'linear-gradient(135deg, #0ea5e9 0%, #1d4ed8 65%, #1e3a8a 100%)',
    shadow: '0 10px 26px -6px rgba(2, 132, 199, 0.72)',
  },
];

export const INVITE_VISUAL_EFFECTS: Array<{
  id: InviteVisualEffect;
  label: string;
  hint: string;
}> = [
  { id: 'aurora', label: 'Aurora Dinámica', hint: 'Ondas de color flotantes' },
  { id: 'sparkles', label: 'Destellos Estelares', hint: 'Chispas animadas y brillos' },
  { id: 'neon-pulse', label: 'Pulso Neón', hint: 'Contorno vivo con resplandor' },
  { id: 'holo-foil', label: 'Holográfico', hint: 'Reflejo iridiscente prismático' },
  { id: 'cyber-grid', label: 'Rejilla Cyber', hint: 'Retícula futurista y escaneo' },
  { id: 'confetti-stars', label: 'Estrellas Fiesta', hint: 'Partículas doradas y de acento' },
  { id: 'fire-embers', label: 'Energía Ascendente', hint: 'Brasas brillantes que suben' },
  { id: 'none', label: 'Limpio Sin Efecto', hint: 'Acabado clásico sólido' },
];

export const INVITE_COLOR_PRESETS: Array<{
  id: string;
  name: string;
  bgColor1: string;
  bgColor2: string;
  gradientAngle: number;
  accentColor: string;
  titleColor: string;
  textColor: string;
  visualEffect: InviteVisualEffect;
  borderStyle: InviteBorderStyle;
}> = [
  {
    id: 'discord-cosmos',
    name: 'Cosmos Azul',
    bgColor1: '#0f172a',
    bgColor2: '#1e1b4b',
    gradientAngle: 135,
    accentColor: '#38bdf8',
    titleColor: '#ffffff',
    textColor: '#dbeafe',
    visualEffect: 'aurora',
    borderStyle: 'neon',
  },
  {
    id: 'cyber-arcade',
    name: 'Cyber Neón',
    bgColor1: '#140b2d',
    bgColor2: '#091a32',
    gradientAngle: 150,
    accentColor: '#22d3ee',
    titleColor: '#f8fafc',
    textColor: '#cbd5e1',
    visualEffect: 'cyber-grid',
    borderStyle: 'neon',
  },
  {
    id: 'royal-gold',
    name: 'Dorado VIP',
    bgColor1: '#18121e',
    bgColor2: '#2d1c12',
    gradientAngle: 125,
    accentColor: '#fbbf24',
    titleColor: '#fffbeb',
    textColor: '#fde68a',
    visualEffect: 'sparkles',
    borderStyle: 'double',
  },
  {
    id: 'sakura-prism',
    name: 'Prisma Anime',
    bgColor1: '#231135',
    bgColor2: '#172554',
    gradientAngle: 140,
    accentColor: '#f472b6',
    titleColor: '#ffffff',
    textColor: '#f5d0fe',
    visualEffect: 'holo-foil',
    borderStyle: 'glass',
  },
  {
    id: 'crimson-phoenix',
    name: 'Fénix Carmesí',
    bgColor1: '#230b14',
    bgColor2: '#1e1b4b',
    gradientAngle: 130,
    accentColor: '#fb7185',
    titleColor: '#fff1f2',
    textColor: '#fecdd3',
    visualEffect: 'fire-embers',
    borderStyle: 'neon',
  },
  {
    id: 'emerald-guild',
    name: 'Gremio Esmeralda',
    bgColor1: '#07221c',
    bgColor2: '#0f172a',
    gradientAngle: 145,
    accentColor: '#34d399',
    titleColor: '#ecfdf5',
    textColor: '#a7f3d0',
    visualEffect: 'confetti-stars',
    borderStyle: 'solid',
  },
];

export const DEFAULT_COMMUNITY_INVITE_DRAFT: CommunityInviteDraft = {
  communityName: 'Kamraland Army',
  description:
    'Únete al servidor oficial para compartir tus animaciones 2D, conseguir tokens exclusivos de temas, participar en retos semanales y recibir feedback de la comunidad.',
  linkUrl: 'https://discord.gg/4XWZmVvm3',
  iconUrl: '',
  badgeText: 'Comunidad Oficial',
  iconShape: 'rounded',
  bgColor1: '#0f172a',
  bgColor2: '#1e1b4b',
  gradientAngle: 135,
  accentColor: '#38bdf8',
  titleColor: '#ffffff',
  textColor: '#dbeafe',
  buttonBlueTone: 'electric',
  visualEffect: 'aurora',
  effectIntensity: 0.78,
  borderStyle: 'neon',
  borderRadius: 24,
  glassBlur: 18,
  shadowGlow: 0.65,
  cardScale: 1,
  previewOffsetX: 0,
  previewOffsetY: 0,
  showFloatingBanner: false,
  published: true,
};

export function normalizeHexColor(raw: string, fallback: string): string {
  const trimmed = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function clampCardScale(scale: number): number {
  return Math.round(clampNumber(scale, INVITE_MIN_SCALE, INVITE_MAX_SCALE, 1) * 100) / 100;
}

export function clampPreviewOffset(offset: number): number {
  return Math.round(clampNumber(offset, INVITE_MIN_OFFSET, INVITE_MAX_OFFSET, 0));
}

export function computePinchScale(
  initialScale: number,
  initialDistancePx: number,
  currentDistancePx: number
): number {
  if (!Number.isFinite(initialDistancePx) || initialDistancePx <= 8) {
    return clampCardScale(initialScale);
  }
  if (!Number.isFinite(currentDistancePx) || currentDistancePx <= 0) {
    return clampCardScale(initialScale);
  }
  return clampCardScale(initialScale * (currentDistancePx / initialDistancePx));
}

export function sanitizeHttpUrl(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;

  // Reject dangerous schemes immediately before auto-prefixing
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) {
    return null;
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    const serialized = parsed.toString();
    if (serialized.length < 8 || serialized.length > 400) {
      return null;
    }
    return serialized;
  } catch {
    return null;
  }
}

export function sanitizeIconSrc(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.length > INVITE_MAX_ICON_CHARS) return '';

  // Allow safe raster data URLs only (strictly disallow SVG XML data URLs to prevent script payloads)
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }

  const safeUrl = sanitizeHttpUrl(trimmed);
  return safeUrl || '';
}

export function getButtonBlueStyle(tone: InviteButtonBlueTone) {
  return (
    INVITE_BLUE_TONE_OPTIONS.find((item) => item.id === tone) ||
    INVITE_BLUE_TONE_OPTIONS[0]
  );
}

export function validateInviteDraft(
  draft: CommunityInviteDraft
): { ok: true; clean: CommunityInviteDraft } | { ok: false; message: string } {
  const communityName = String(draft.communityName || '').trim().slice(0, 80);
  if (!communityName) {
    return { ok: false, message: 'Escribe el nombre de la comunidad.' };
  }

  const description = String(draft.description || '').trim().slice(0, 320);
  if (!description) {
    return { ok: false, message: 'Escribe una descripción para la tarjeta.' };
  }

  const safeLink = sanitizeHttpUrl(draft.linkUrl);
  if (!safeLink) {
    return {
      ok: false,
      message: 'Agrega un enlace válido (ejemplo: https://discord.gg/...).',
    };
  }

  const rawIcon = String(draft.iconUrl || '').trim();
  const safeIcon = sanitizeIconSrc(rawIcon);
  if (rawIcon && !safeIcon) {
    return {
      ok: false,
      message:
        'La imagen del icono debe ser una URL válida (https://) o una imagen PNG/JPG/WebP cargada desde tu dispositivo.',
    };
  }

  const validIconShape: InviteIconShape = ['rounded', 'circle', 'square'].includes(draft.iconShape)
    ? draft.iconShape
    : 'rounded';
  const validBlueTone: InviteButtonBlueTone = [
    'electric',
    'royal',
    'sky',
    'neon',
    'ocean',
  ].includes(draft.buttonBlueTone)
    ? draft.buttonBlueTone
    : 'electric';
  const validEffect: InviteVisualEffect = [
    'none',
    'aurora',
    'neon-pulse',
    'sparkles',
    'holo-foil',
    'cyber-grid',
    'confetti-stars',
    'fire-embers',
  ].includes(draft.visualEffect)
    ? draft.visualEffect
    : 'aurora';
  const validBorder: InviteBorderStyle = ['solid', 'neon', 'double', 'glass'].includes(
    draft.borderStyle
  )
    ? draft.borderStyle
    : 'neon';

  return {
    ok: true,
    clean: {
      communityName,
      description,
      linkUrl: safeLink,
      iconUrl: safeIcon,
      badgeText: String(draft.badgeText || '').trim().slice(0, 40),
      iconShape: validIconShape,
      bgColor1: normalizeHexColor(draft.bgColor1, DEFAULT_COMMUNITY_INVITE_DRAFT.bgColor1),
      bgColor2: normalizeHexColor(draft.bgColor2, DEFAULT_COMMUNITY_INVITE_DRAFT.bgColor2),
      gradientAngle: Math.round(clampNumber(draft.gradientAngle, 0, 360, 135)),
      accentColor: normalizeHexColor(draft.accentColor, DEFAULT_COMMUNITY_INVITE_DRAFT.accentColor),
      titleColor: normalizeHexColor(draft.titleColor, DEFAULT_COMMUNITY_INVITE_DRAFT.titleColor),
      textColor: normalizeHexColor(draft.textColor, DEFAULT_COMMUNITY_INVITE_DRAFT.textColor),
      buttonBlueTone: validBlueTone,
      visualEffect: validEffect,
      effectIntensity: Math.round(clampNumber(draft.effectIntensity, 0, 1, 0.78) * 100) / 100,
      borderStyle: validBorder,
      borderRadius: Math.round(clampNumber(draft.borderRadius, 8, 40, 24)),
      glassBlur: Math.round(clampNumber(draft.glassBlur, 0, 32, 18)),
      shadowGlow: Math.round(clampNumber(draft.shadowGlow, 0, 1, 0.65) * 100) / 100,
      cardScale: clampCardScale(draft.cardScale),
      previewOffsetX: clampPreviewOffset(draft.previewOffsetX),
      previewOffsetY: clampPreviewOffset(draft.previewOffsetY),
      showFloatingBanner: Boolean(draft.showFloatingBanner),
      published: Boolean(draft.published),
    },
  };
}

export async function processInviteIconFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (PNG, JPG o WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });

    const targetSize = 192;
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo procesar el icono.');
    }

    // Center-crop square cover so any icon ratio fills cleanly
    const minSide = Math.min(img.width, img.height) || 1;
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

    let dataUrl = canvas.toDataURL('image/webp', 0.88);
    if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 160000) {
      dataUrl = canvas.toDataURL('image/png');
    }
    if (dataUrl.length > 180000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    }

    const safe = sanitizeIconSrc(dataUrl);
    if (!safe) {
      throw new Error('La imagen del icono es demasiado pesada para guardarse en la nube.');
    }
    return safe;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
