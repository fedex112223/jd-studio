import { MaterialItem } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';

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

export function createStarterMaterials(): MaterialItem[] {
  if (typeof document === 'undefined') return [];

  return [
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
