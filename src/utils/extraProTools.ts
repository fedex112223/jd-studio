/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CanvasElement, Point, Project } from '../types/animation';

/**
 * 6. Estabilizador y Post-Corrección (Smoothing raw points)
 */
export function applyStabilizerPath(points: Point[], smoothness: number): Point[] {
  if (points.length <= 2 || smoothness <= 0) return points;
  const smoothed: Point[] = [points[0]];
  const factor = Math.min(0.9, smoothness / 20);

  for (let i = 1; i < points.length; i++) {
    const prev = smoothed[i - 1];
    const curr = points[i];
    smoothed.push({
      x: prev.x + (curr.x - prev.x) * (1 - factor),
      y: prev.y + (curr.y - prev.y) * (1 - factor),
    });
  }
  return smoothed;
}

/**
 * 4. Relleno de Lazo (Lasso Fill)
 */
export function createLassoFillElement(
  points: Point[],
  layerId: string,
  fillColor: string
): CanvasElement | null {
  if (points.length < 3) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    id: `lasso-fill-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    layerId,
    type: 'lasso-fill',
    x: minX,
    y: minY,
    width: Math.max(10, maxX - minX),
    height: Math.max(10, maxY - minY),
    points: [...points],
    fill: fillColor,
    stroke: 'transparent',
    strokeWidth: 0,
    opacity: 1,
  };
}

/**
 * 7. Márgenes Seguros (TV Safe Frames overlay)
 */
export function renderSafeFramesOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  // Action Safe (10% inset)
  const actionX = width * 0.1;
  const actionY = height * 0.1;
  const actionW = width * 0.8;
  const actionH = height * 0.8;
  ctx.strokeRect(actionX, actionY, actionW, actionH);

  // Title Safe (20% inset)
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
  const titleX = width * 0.15;
  const titleY = height * 0.15;
  const titleW = width * 0.7;
  const titleH = height * 0.7;
  ctx.strokeRect(titleX, titleY, titleW, titleH);

  // Center Cross
  ctx.beginPath();
  ctx.moveTo(width / 2 - 12, height / 2);
  ctx.lineTo(width / 2 + 12, height / 2);
  ctx.moveTo(width / 2, height / 2 - 12);
  ctx.lineTo(width / 2, height / 2 + 12);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.setLineDash([]);
  ctx.stroke();

  ctx.restore();
}

/**
 * 9. Cinemática Inversa (IK 2-segment solver)
 */
export function solveTwoBoneIK(
  root: Point,
  target: Point,
  len1: number,
  len2: number,
  bendDir: 1 | -1 = 1
): { joint: Point; end: Point } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);
  const maxLen = len1 + len2;

  if (dist >= maxLen) {
    const scale = maxLen / (dist || 1);
    return {
      joint: { x: root.x + dx * (len1 / maxLen), y: root.y + dy * (len1 / maxLen) },
      end: { x: root.x + dx * scale, y: root.y + dy * scale },
    };
  }

  if (dist <= Math.abs(len1 - len2)) {
    return { joint: { x: root.x + len1, y: root.y }, end: target };
  }

  const cosAngle1 = (distSq + len1 * len1 - len2 * len2) / (2 * dist * len1);
  const angle1 = Math.acos(Math.max(-1, Math.min(1, cosAngle1)));
  const baseAngle = Math.atan2(dy, dx);
  const finalAngle = baseAngle + bendDir * angle1;

  const joint = {
    x: root.x + len1 * Math.cos(finalAngle),
    y: root.y + len1 * Math.sin(finalAngle),
  };

  return { joint, end: target };
}

/**
 * 10. Deformación por Malla y Licuar (Mesh Liquify)
 */
export function applyMeshLiquifyToElements(
  elements: CanvasElement[],
  mode: 'push' | 'pinch' | 'bloat',
  center: Point,
  radius: number,
  strength: number
): CanvasElement[] {
  return elements.map((el) => {
    if (!el.points || el.points.length === 0) return el;
    const newPoints = el.points.map((p) => {
      const dx = p.x - center.x;
      const dy = p.y - center.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= radius || dist === 0) return p;

      const factor = Math.pow(1 - dist / radius, 2) * strength;
      if (mode === 'push') {
        return { x: p.x + dx * factor * 0.1, y: p.y + dy * factor * 0.1 };
      } else if (mode === 'pinch') {
        return { x: p.x - dx * factor * 0.08, y: p.y - dy * factor * 0.08 };
      } else {
        // bloat
        return { x: p.x + dx * factor * 0.08, y: p.y + dy * factor * 0.08 };
      }
    });
    return { ...el, points: newPoints };
  });
}

/**
 * 12. Lip-Sync Automático (Mouth shape assignment)
 */
export const MOUTH_SHAPES = ['X', 'A', 'B', 'C', 'D', 'E', 'F'];

export function generateAutoLipSyncMap(
  totalFrames: number,
  audioPeaks?: number[]
): Record<number, string> {
  const map: Record<number, string> = {};
  for (let i = 0; i < totalFrames; i++) {
    if (!audioPeaks || audioPeaks.length === 0) {
      // cyclical variation or silence
      const cycle = i % 12;
      map[i] = cycle < 3 ? 'A' : cycle < 6 ? 'C' : cycle < 9 ? 'E' : 'X';
    } else {
      const peakIdx = Math.floor((i / totalFrames) * audioPeaks.length);
      const val = audioPeaks[peakIdx] || 0;
      if (val < 0.15) map[i] = 'X';
      else if (val < 0.35) map[i] = 'B';
      else if (val < 0.6) map[i] = 'A';
      else if (val < 0.8) map[i] = 'D';
      else map[i] = 'F';
    }
  }
  return map;
}
