import { MaterialItem } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import {
  createDynamicBackgroundThumbnailCanvas,
  DYNAMIC_BACKGROUND_PRESETS,
} from './dynamicBackgrounds';

function createCanvasItem(
  id: string,
  name: string,
  category: MaterialItem['category'],
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): MaterialItem {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    draw(ctx);
  }
  const dataUrl = c.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, c);
  return {
    id,
    name,
    category,
    dataUrl,
    width,
    height,
    createdAt: Date.now(),
  };
}

export function createDynamicBackgroundMaterials(): MaterialItem[] {
  if (typeof document === 'undefined') return [];
  const now = Date.now();
  return DYNAMIC_BACKGROUND_PRESETS.map((preset, idx) => {
    const c = createDynamicBackgroundThumbnailCanvas(preset.id, 320, 200);
    const dataUrl = c.toDataURL('image/png');
    registerBitmapCanvas(dataUrl, c);
    return {
      id: preset.materialId,
      name: preset.name,
      category: 'Fondos Dinámicos',
      dataUrl,
      width: 320,
      height: 200,
      createdAt: now + idx,
      dynamicBackgroundId: preset.id,
    };
  });
}

export function mergeBuiltInDynamicBackgroundMaterials(existing: MaterialItem[]): MaterialItem[] {
  const builtIns = createDynamicBackgroundMaterials();
  if (builtIns.length === 0) return existing;
  const existingDynIds = new Set(
    existing.map((m) => m.dynamicBackgroundId).filter(Boolean)
  );
  const missing = builtIns.filter((b) => !existingDynIds.has(b.dynamicBackgroundId));
  if (missing.length === 0) return existing;
  return [...existing, ...missing];
}

export function createStarterMaterials(): MaterialItem[] {
  if (typeof document === 'undefined') return [];

  return [
    ...createDynamicBackgroundMaterials(),
    createCanvasItem('mat-face-1', 'Cabeza Base', 'Caras', 220, 240, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(110, 115, 78, 92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Ears
      ctx.beginPath();
      ctx.arc(32, 120, 14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(188, 120, 14, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.stroke();
    }),

    createCanvasItem('mat-eyes-1', 'Ojos Anime', 'Ojos', 200, 90, (ctx) => {
      for (const cx of [55, 145]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, 45, 28, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(cx, 48, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cx, 48, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 6, 39, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }),

    createCanvasItem('mat-eyes-2', 'Ojos Guiño', 'Ojos', 200, 80, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      // Left eye open arc
      ctx.beginPath();
      ctx.arc(55, 45, 22, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      // Right eye wink >
      ctx.beginPath();
      ctx.moveTo(125, 28);
      ctx.lineTo(160, 44);
      ctx.lineTo(125, 58);
      ctx.stroke();
    }),

    createCanvasItem('mat-mouth-1', 'Boca Sonrisa', 'Bocas', 140, 70, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(25, 20);
      ctx.quadraticCurveTo(70, 26, 115, 20);
      ctx.quadraticCurveTo(70, 68, 25, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),

    createCanvasItem('mat-mouth-2', 'Boca Sorpresa', 'Bocas', 90, 90, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.ellipse(45, 45, 20, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }),

    createCanvasItem('mat-mouth-3', 'Boca Cerrada', 'Bocas', 120, 40, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.quadraticCurveTo(60, 25, 100, 20);
      ctx.stroke();
    }),

    createCanvasItem('mat-mouth-4', 'Boca Abierta A', 'Bocas', 130, 90, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(20, 25);
      ctx.quadraticCurveTo(65, 15, 110, 25);
      ctx.quadraticCurveTo(65, 80, 20, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tongue
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(65, 60, 24, 16, 0, 0, Math.PI);
      ctx.fill();
    }),

    createCanvasItem('mat-mouth-5', 'Boca O / U', 'Bocas', 80, 80, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.arc(40, 40, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }),

    createCanvasItem('mat-eyes-3', 'Ojos Felices ^ ^', 'Ojos', 200, 80, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      for (const cx of [55, 145]) {
        ctx.beginPath();
        ctx.arc(cx, 48, 22, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }),

    createCanvasItem('mat-eyes-4', 'Ojos Enojados', 'Ojos', 200, 80, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      // Left eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(25, 30);
      ctx.lineTo(85, 45);
      ctx.quadraticCurveTo(55, 75, 25, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(58, 48, 12, 0, Math.PI * 2);
      ctx.fill();

      // Right eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(175, 30);
      ctx.lineTo(115, 45);
      ctx.quadraticCurveTo(145, 75, 175, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(142, 48, 12, 0, Math.PI * 2);
      ctx.fill();
    }),

    createCanvasItem('mat-body-1', 'Cuerpo Chibi', 'Cuerpos', 220, 260, (ctx) => {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#3b82f6';
      // Torso
      ctx.beginPath();
      ctx.roundRect(65, 20, 90, 120, 24);
      ctx.fill();
      ctx.stroke();
      // Arms
      ctx.beginPath();
      ctx.moveTo(65, 40);
      ctx.lineTo(25, 110);
      ctx.moveTo(155, 40);
      ctx.lineTo(195, 110);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(88, 140);
      ctx.lineTo(82, 235);
      ctx.moveTo(132, 140);
      ctx.lineTo(138, 235);
      ctx.stroke();
    }),
  ];
}
