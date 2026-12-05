import { Point, Project, SelectionState } from '../types/animation';
import { registerBitmapCanvas } from './canvasRenderer';
import { captureLayerArtwork, drawTexturedTriangle } from './transformMesh';

export interface Rotate3D2DSession {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  sourceWidth: number;
  sourceHeight: number;
  sourceBounds: { x: number; y: number; width: number; height: number };
  hadSelection: boolean;
  selection: SelectionState | null;
  /** Euler angles in degrees */
  pitchDeg: number; // X axis tilt (-85..85)
  yawDeg: number; // Y axis turn (-180..180)
  rollDeg: number; // Z axis spin (-180..180)
  /** Perspective FOV factor (larger = flatter/orthographic, smaller = dramatic foreshortening) */
  perspective: number; // 0..100 (mapped to focal length)
  /** Uniform scale multiplier */
  scale: number; // 0.3..2.5
  /** 2D translation offset */
  offsetX: number;
  offsetY: number;
  /** 2.5D extrusion thickness in px (0 = pure flat 3D card) */
  extrudeDepth: number; // 0..48
  /** Directional lighting intensity 0..1 */
  shading: number; // 0..1
  /** Flip backface shading indicator */
  showWireframe: boolean;
}

export function createRotate3D2DSession(
  project: Project,
  frameIndex: number,
  preferredLayerId: string,
  selection: SelectionState | null
): Rotate3D2DSession | null {
  const captured = captureLayerArtwork(project, frameIndex, preferredLayerId, selection);
  if (!captured) return null;

  return {
    layerId: captured.layerId,
    sourceCanvas: captured.canvas,
    sourceWidth: captured.bounds.width,
    sourceHeight: captured.bounds.height,
    sourceBounds: captured.bounds,
    hadSelection: captured.hadSelection,
    selection,
    pitchDeg: 0,
    yawDeg: 0,
    rollDeg: 0,
    perspective: 45,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    extrudeDepth: 0,
    shading: 0.25,
    showWireframe: true,
  };
}

export interface Projected3DPoint {
  x: number;
  y: number;
  z: number;
  scaleP: number;
}

function getFocalLength(session: Rotate3D2DSession): number {
  const refSize = Math.max(240, Math.max(session.sourceWidth, session.sourceHeight));
  // perspective 0 = near orthographic (8x), perspective 100 = strong wide-angle (1.1x)
  const clampedP = Math.max(0, Math.min(100, session.perspective));
  const mult = 8 - (clampedP / 100) * 6.85;
  return refSize * mult;
}

export function projectLocal3DTo2D(
  session: Rotate3D2DSession,
  lx: number,
  ly: number,
  lz: number
): Projected3DPoint {
  const pitch = (session.pitchDeg * Math.PI) / 180;
  const yaw = (session.yawDeg * Math.PI) / 180;
  const roll = (session.rollDeg * Math.PI) / 180;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);

  // Rotate around X (Pitch)
  const y1 = ly * cosP - lz * sinP;
  const z1 = ly * sinP + lz * cosP;

  // Rotate around Y (Yaw)
  const x2 = lx * cosY + z1 * sinY;
  const z2 = -lx * sinY + z1 * cosY;

  // Rotate around Z (Roll)
  const x3 = x2 * cosR - y1 * sinR;
  const y3 = x2 * sinR + y1 * cosR;

  const focal = getFocalLength(session);
  const denom = Math.max(focal * 0.22, focal + z2);
  const scaleP = (focal / denom) * session.scale;

  const cx = session.sourceBounds.x + session.sourceBounds.width / 2 + session.offsetX;
  const cy = session.sourceBounds.y + session.sourceBounds.height / 2 + session.offsetY;

  return {
    x: cx + x3 * scaleP,
    y: cy + y3 * scaleP,
    z: z2,
    scaleP,
  };
}

/** Computes the rotated plane normal Z component (positive = facing viewer) */
function getPlaneNormalZ(session: Rotate3D2DSession): { nx: number; ny: number; nz: number } {
  const pitch = (session.pitchDeg * Math.PI) / 180;
  const yaw = (session.yawDeg * Math.PI) / 180;
  const roll = (session.rollDeg * Math.PI) / 180;
  // Start with (0, 0, 1)
  const y1 = -Math.sin(pitch);
  const z1 = Math.cos(pitch);
  const x2 = z1 * Math.sin(yaw);
  const z2 = z1 * Math.cos(yaw);
  const x3 = x2 * Math.cos(roll) - y1 * Math.sin(roll);
  const y3 = x2 * Math.sin(roll) + y1 * Math.cos(roll);
  return { nx: x3, ny: y3, nz: z2 };
}

function renderPlaneAtZ(
  ctx: CanvasRenderingContext2D,
  session: Rotate3D2DSession,
  lz: number,
  alpha: number
) {
  const cols = 14;
  const rows = 14;
  const sw = session.sourceWidth;
  const sh = session.sourceHeight;
  const stride = cols + 1;
  const hw = sw / 2;
  const hh = sh / 2;

  const srcGrid: Point[] = new Array((rows + 1) * stride);
  const dstGrid: Projected3DPoint[] = new Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const ly = v * sh - hh;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const lx = u * sw - hw;
      const idx = r * stride + c;
      srcGrid[idx] = { x: u * sw, y: v * sh };
      dstGrid[idx] = projectLocal3DTo2D(session, lx, ly, lz);
    }
  }

  ctx.save();
  if (alpha < 1) {
    ctx.globalAlpha *= alpha;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const s00 = srcGrid[i00];
      const s10 = srcGrid[i10];
      const s01 = srcGrid[i01];
      const s11 = srcGrid[i11];

      const d00 = dstGrid[i00];
      const d10 = dstGrid[i10];
      const d01 = dstGrid[i01];
      const d11 = dstGrid[i11];

      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s10.x, s10.y, s11.x, s11.y,
        d00.x, d00.y, d10.x, d10.y, d11.x, d11.y
      );
      drawTexturedTriangle(
        ctx,
        session.sourceCanvas,
        s00.x, s00.y, s11.x, s11.y, s01.x, s01.y,
        d00.x, d00.y, d11.x, d11.y, d01.x, d01.y
      );
    }
  }
  ctx.restore();
}

export function renderRotate3D2DPreview(
  ctx: CanvasRenderingContext2D,
  session: Rotate3D2DSession
) {
  const normal = getPlaneNormalZ(session);
  const extrude = Math.max(0, Math.round(session.extrudeDepth));

  if (extrude > 0) {
    // Draw subtle 2.5D depth slices ordered back-to-front along rotated Z
    const steps = Math.min(14, Math.max(4, Math.round(extrude / 3)));
    const frontFirst = normal.nz < 0;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const t = frontFirst ? frac : 1 - frac; // 0 = front (lz=0), 1 = back (lz=-extrude)
      const lz = -t * extrude;
      if (i === steps) {
        // Front face (or visible outer face)
        renderPlaneAtZ(ctx, session, lz, 1);
      } else {
        const shade = Math.max(0.28, 0.72 - t * 0.35);
        renderPlaneAtZ(ctx, session, lz, shade);
      }
    }
  } else {
    renderPlaneAtZ(ctx, session, 0, 1);
  }

  // Optional subtle directional shading hint when tilted in 3D
  if (session.shading > 0.01) {
    const tiltAmount = 1 - Math.abs(normal.nz);
    if (tiltAmount > 0.02) {
      const shadeStrength = Math.min(0.45, tiltAmount * session.shading * 0.65);
      const hw = session.sourceWidth / 2;
      const hh = session.sourceHeight / 2;
      const c0 = projectLocal3DTo2D(session, -hw, -hh, 0);
      const c1 = projectLocal3DTo2D(session, hw, -hh, 0);
      const c2 = projectLocal3DTo2D(session, hw, hh, 0);
      const c3 = projectLocal3DTo2D(session, -hw, hh, 0);

      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.fillStyle = `rgba(10, 10, 14, ${shadeStrength.toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawRotate3D2DOverlay(
  ctx: CanvasRenderingContext2D,
  session: Rotate3D2DSession,
  canvasWidth: number
) {
  if (!session.showWireframe) return;
  const scaleFactor = Math.max(1, canvasWidth / 850);
  const hw = session.sourceWidth / 2;
  const hh = session.sourceHeight / 2;
  const d = Math.max(0, session.extrudeDepth);
  const normal = getPlaneNormalZ(session);

  // Projected corners of front plane
  const f0 = projectLocal3DTo2D(session, -hw, -hh, 0);
  const f1 = projectLocal3DTo2D(session, hw, -hh, 0);
  const f2 = projectLocal3DTo2D(session, hw, hh, 0);
  const f3 = projectLocal3DTo2D(session, -hw, hh, 0);
  const center = projectLocal3DTo2D(session, 0, 0, 0);

  ctx.save();

  // If extruded, draw back prism wireframe
  if (d > 1) {
    const b0 = projectLocal3DTo2D(session, -hw, -hh, -d);
    const b1 = projectLocal3DTo2D(session, hw, -hh, -d);
    const b2 = projectLocal3DTo2D(session, hw, hh, -d);
    const b3 = projectLocal3DTo2D(session, -hw, hh, -d);
    ctx.strokeStyle = 'rgba(212, 212, 216, 0.35)';
    ctx.lineWidth = 1.4 * scaleFactor;
    ctx.setLineDash([4 * scaleFactor, 4 * scaleFactor]);
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.lineTo(b2.x, b2.y);
    ctx.lineTo(b3.x, b3.y);
    ctx.closePath();
    const pairs: [Projected3DPoint, Projected3DPoint][] = [
      [f0, b0],
      [f1, b1],
      [f2, b2],
      [f3, b3],
    ];
    for (const [f, b] of pairs) {
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Subtle 3x3 perspective grid inside rotated plane
  ctx.strokeStyle = 'rgba(228, 228, 231, 0.28)';
  ctx.lineWidth = 1.2 * scaleFactor;
  for (const frac of [-0.333, 0.333]) {
    const lx = frac * session.sourceWidth;
    const ly = frac * session.sourceHeight;
    const vt = projectLocal3DTo2D(session, lx, -hh, 0);
    const vb = projectLocal3DTo2D(session, lx, hh, 0);
    ctx.beginPath();
    ctx.moveTo(vt.x, vt.y);
    ctx.lineTo(vb.x, vb.y);
    ctx.stroke();

    const hl = projectLocal3DTo2D(session, -hw, ly, 0);
    const hr = projectLocal3DTo2D(session, hw, ly, 0);
    ctx.beginPath();
    ctx.moveTo(hl.x, hl.y);
    ctx.lineTo(hr.x, hr.y);
    ctx.stroke();
  }

  // Outer frame border (solid when front-facing, dashed when back-facing)
  ctx.strokeStyle = normal.nz >= 0 ? 'rgba(244, 244, 245, 0.85)' : 'rgba(161, 161, 170, 0.75)';
  ctx.lineWidth = 2.2 * scaleFactor;
  if (normal.nz < 0) ctx.setLineDash([7 * scaleFactor, 5 * scaleFactor]);
  ctx.beginPath();
  ctx.moveTo(f0.x, f0.y);
  ctx.lineTo(f1.x, f1.y);
  ctx.lineTo(f2.x, f2.y);
  ctx.lineTo(f3.x, f3.y);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // 3D Gimbal Equator & Meridian ellipses around artwork center
  const gimR = Math.max(46, Math.min(hw, hh) * 0.72);
  ctx.strokeStyle = 'rgba(212, 212, 216, 0.48)';
  ctx.lineWidth = 1.5 * scaleFactor;

  // Yaw ring (XZ plane)
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const pt = projectLocal3DTo2D(session, Math.cos(a) * gimR, 0, Math.sin(a) * gimR);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // Pitch ring (YZ plane)
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const pt = projectLocal3DTo2D(session, 0, Math.cos(a) * gimR, Math.sin(a) * gimR);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // Normal vector arrow from center out along +Z
  const normalTip = projectLocal3DTo2D(session, 0, 0, gimR * 0.78);
  ctx.strokeStyle = 'rgba(250, 250, 250, 0.92)';
  ctx.lineWidth = 2.4 * scaleFactor;
  ctx.beginPath();
  ctx.moveTo(center.x, center.y);
  ctx.lineTo(normalTip.x, normalTip.y);
  ctx.stroke();

  // Pivot dot & normal tip dot
  ctx.fillStyle = '#e4e4e7';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2 * scaleFactor;
  ctx.beginPath();
  ctx.arc(center.x, center.y, 5.5 * scaleFactor, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(normalTip.x, normalTip.y, 4.5 * scaleFactor, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Corner pins
  for (const pt of [f0, f1, f2, f3]) {
    ctx.fillStyle = '#d4d4d8';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.8 * scaleFactor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5 * scaleFactor, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function bakeRotate3D2DSession(
  project: Project,
  session: Rotate3D2DSession
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    renderRotate3D2DPreview(ctx, session);
  }
  const dataUrl = out.toDataURL('image/png');
  registerBitmapCanvas(dataUrl, out);
  return { dataUrl, canvas: out };
}

export function bakeRotate3D2DSequence(
  project: Project,
  session: Rotate3D2DSession,
  frameCount: number
): { dataUrl: string; canvas: HTMLCanvasElement }[] {
  const count = Math.max(2, Math.min(36, Math.round(frameCount)));
  const results: { dataUrl: string; canvas: HTMLCanvasElement }[] = [];
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 1 : i / (count - 1);
    const stepSession: Rotate3D2DSession = {
      ...session,
      pitchDeg: session.pitchDeg * t,
      yawDeg: session.yawDeg * t,
      rollDeg: session.rollDeg * t,
      offsetX: session.offsetX * t,
      offsetY: session.offsetY * t,
      scale: 1 + (session.scale - 1) * t,
    };
    results.push(bakeRotate3D2DSession(project, stepSession));
  }
  return results;
}
