import { BoneNode, CanvasElement, Project } from '../types/animation';
import { drawElement } from './canvasRenderer';

export interface PuppetMeshData {
  sourceCanvas: HTMLCanvasElement;
  hiResCanvas?: HTMLCanvasElement;
  hiResRect?: { x: number; y: number; width: number; height: number };
  layerId: string;
  bounds: { x: number; y: number; width: number; height: number };
  cols: number;
  rows: number;
  restVertices: { x: number; y: number }[];
  activeCells: boolean[];
}

export function hasMovedBones(bones: BoneNode[]): boolean {
  for (let i = 0; i < bones.length; i++) {
    if (
      Math.abs(bones[i].x - bones[i].restX) > 0.05 ||
      Math.abs(bones[i].y - bones[i].restY) > 0.05
    ) {
      return true;
    }
  }
  return false;
}

export function findNearestBone(bones: BoneNode[], x: number, y: number): BoneNode | null {
  if (bones.length === 0) return null;
  let best = bones[0];
  let bestDist = Math.hypot(bones[0].x - x, bones[0].y - y);
  for (let i = 1; i < bones.length; i++) {
    const d = Math.hypot(bones[i].x - x, bones[i].y - y);
    if (d < bestDist) {
      bestDist = d;
      best = bones[i];
    }
  }
  return best;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = vx * wx + vy * wy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projY = ay + t * vy;
  return Math.hypot(px - projX, py - projY);
}

export function renderBoundsHiResTexture(
  orderedEls: CanvasElement[],
  bounds: { x: number; y: number; width: number; height: number },
  showInvisibleStrokes = false
): HTMLCanvasElement | undefined {
  if (orderedEls.length === 0 || bounds.width <= 0 || bounds.height <= 0) return undefined;
  const maxDim = Math.max(bounds.width, bounds.height);
  const ss = Math.min(4, Math.max(2, 1600 / Math.max(1, maxDim)));
  const hw = Math.max(2, Math.min(2048, Math.round(bounds.width * ss)));
  const hh = Math.max(2, Math.min(2048, Math.round(bounds.height * ss)));
  const hr = document.createElement('canvas');
  hr.width = hw;
  hr.height = hh;
  const hCtx = hr.getContext('2d');
  if (!hCtx) return undefined;
  hCtx.imageSmoothingEnabled = true;
  hCtx.imageSmoothingQuality = 'high';
  hCtx.scale(hw / bounds.width, hh / bounds.height);
  hCtx.translate(-bounds.x, -bounds.y);
  for (const el of orderedEls) {
    drawElement(hCtx, el, showInvisibleStrokes);
  }
  return hr;
}

export function buildPuppetMeshFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  layerId: string,
  w: number,
  h: number,
  orderedEls?: CanvasElement[],
  showInvisibleStrokes = false
): PuppetMeshData | null {
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return null;

  const imgData = sCtx.getImageData(0, 0, w, h).data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      if (imgData[(rowOff + x) * 4 + 3] > 1) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 14;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const bw = Math.max(16, maxX - minX + 1);
  const bh = Math.max(16, maxY - minY + 1);

  const cols = 26;
  const rows = 26;
  const restVertices: { x: number; y: number }[] = [];

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      restVertices.push({
        x: minX + (c / cols) * bw,
        y: minY + (r / rows) * bh,
      });
    }
  }

  // Exact 1px scan per grid cell so thin strokes and anti-aliased edges are never clipped
  const activeCells: boolean[] = new Array(cols * rows).fill(false);
  for (let r = 0; r < rows; r++) {
    const y0 = Math.max(0, Math.floor(minY + (r / rows) * bh));
    const y1 = Math.min(h - 1, Math.ceil(minY + ((r + 1) / rows) * bh));
    for (let c = 0; c < cols; c++) {
      const x0 = Math.max(0, Math.floor(minX + (c / cols) * bw));
      const x1 = Math.min(w - 1, Math.ceil(minX + ((c + 1) / cols) * bw));
      let hasInk = false;
      for (let py = y0; py <= y1 && !hasInk; py++) {
        const rowOff = py * w;
        for (let px = x0; px <= x1; px++) {
          if (imgData[(rowOff + px) * 4 + 3] > 1) {
            hasInk = true;
            break;
          }
        }
      }
      activeCells[r * cols + c] = hasInk;
    }
  }

  const bounds = { x: minX, y: minY, width: bw, height: bh };
  const hiResCanvas = orderedEls
    ? renderBoundsHiResTexture(orderedEls, bounds, showInvisibleStrokes)
    : undefined;

  return {
    sourceCanvas,
    hiResCanvas,
    hiResRect: hiResCanvas ? bounds : undefined,
    layerId,
    bounds,
    cols,
    rows,
    restVertices,
    activeCells,
  };
}

export function captureExactLayerPuppetMesh(
  project: Project,
  frameIndex: number,
  layerId: string
): PuppetMeshData | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  const w = project.width;
  const h = project.height;

  const layerMeta = project.layers.find((l) => l.id === layerId);
  const showLine = layerMeta?.lineArtVisible !== false;
  const showColor = layerMeta?.colorArtVisible !== false;
  const rawEls = frame.elements.filter((el) => {
    if (el.layerId !== layerId) return false;
    if (el.subLayer === 'color-art') return showColor;
    if (el.subLayer === 'line-art') return showLine;
    return true;
  });
  if (rawEls.length === 0) return null;

  const orderedEls = rawEls.some((el) => el.subLayer === 'color-art')
    ? [
        ...rawEls.filter((el) => el.subLayer === 'color-art'),
        ...rawEls.filter((el) => el.subLayer !== 'color-art'),
      ]
    : rawEls;

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return null;
  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = 'high';

  for (const el of orderedEls) {
    drawElement(sCtx, el);
  }

  return buildPuppetMeshFromCanvas(sourceCanvas, layerId, w, h, orderedEls);
}

/**
 * Captures the drawing on the active layer (or first non-empty visible layer)
 * into a 2D mesh ready for Bone Puppet deformation.
 */
export function captureLayerPuppetMesh(
  project: Project,
  frameIndex: number,
  preferredLayerId: string
): PuppetMeshData | null {
  const frame = project.frames[frameIndex];
  if (!frame) return null;

  // Choose preferred layer if it has elements, otherwise pick first visible layer with elements
  let targetLayerId = preferredLayerId;
  let layerEls = frame.elements.filter((el) => el.layerId === targetLayerId);
  if (layerEls.length === 0) {
    for (const l of [...project.layers].reverse()) {
      if (!l.visible) continue;
      const cand = frame.elements.filter((el) => el.layerId === l.id);
      if (cand.length > 0) {
        targetLayerId = l.id;
        layerEls = cand;
        break;
      }
    }
  }
  if (layerEls.length === 0) return null;

  return captureExactLayerPuppetMesh(project, frameIndex, targetLayerId);
}

/**
 * Captures a separate PuppetMeshData for each anchored layer so multiple
 * materials across upper/lower layers deform under the same unified skeleton.
 */
export function captureMultiLayerPuppetMeshes(
  project: Project,
  frameIndex: number,
  layerIds: string[]
): PuppetMeshData[] {
  const uniqueIds = Array.from(new Set(layerIds));
  const meshes: PuppetMeshData[] = [];
  for (const id of uniqueIds) {
    const layerMeta = project.layers.find((l) => l.id === id);
    if (layerMeta && !layerMeta.visible) continue;
    const m = captureExactLayerPuppetMesh(project, frameIndex, id);
    if (m) meshes.push(m);
  }
  return meshes;
}

interface WebGLPuppetRenderer {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  aPosLoc: number;
  aUvLoc: number;
  uOriginLoc: WebGLUniformLocation | null;
  uSizeLoc: WebGLUniformLocation | null;
  uTexLoc: WebGLUniformLocation | null;
  posBuf: WebGLBuffer;
  uvBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
  textures: Map<HTMLCanvasElement, WebGLTexture>;
}

let cachedGlRenderer: WebGLPuppetRenderer | null = null;
let glInitAttempted = false;

function compileGlShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function getWebGLPuppetRenderer(): WebGLPuppetRenderer | null {
  if (cachedGlRenderer) {
    if (!cachedGlRenderer.gl.isContextLost()) {
      return cachedGlRenderer;
    }
    cachedGlRenderer = null;
    glInitAttempted = false;
  }
  if (glInitAttempted) return null;
  glInitAttempted = true;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) return null;

    const vs = compileGlShader(
      gl,
      gl.VERTEX_SHADER,
      `
      attribute vec2 a_pos;
      attribute vec2 a_uv;
      uniform vec2 u_origin;
      uniform vec2 u_size;
      varying vec2 v_uv;
      void main() {
        vec2 clip = ((a_pos - u_origin) / u_size) * 2.0 - 1.0;
        gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
        v_uv = a_uv;
      }
    `
    );
    const fs = compileGlShader(
      gl,
      gl.FRAGMENT_SHADER,
      `
      precision mediump float;
      uniform sampler2D u_tex;
      varying vec2 v_uv;
      void main() {
        gl_FragColor = texture2D(u_tex, v_uv);
      }
    `
    );
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const posBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();
    if (!posBuf || !uvBuf || !idxBuf) return null;

    cachedGlRenderer = {
      canvas,
      gl,
      program,
      aPosLoc: gl.getAttribLocation(program, 'a_pos'),
      aUvLoc: gl.getAttribLocation(program, 'a_uv'),
      uOriginLoc: gl.getUniformLocation(program, 'u_origin'),
      uSizeLoc: gl.getUniformLocation(program, 'u_size'),
      uTexLoc: gl.getUniformLocation(program, 'u_tex'),
      posBuf,
      uvBuf,
      idxBuf,
      textures: new Map(),
    };
    return cachedGlRenderer;
  } catch {
    return null;
  }
}

function getOrUploadGlTexture(
  renderer: WebGLPuppetRenderer,
  img: HTMLCanvasElement
): WebGLTexture | null {
  const existing = renderer.textures.get(img);
  if (existing) {
    // Refresh LRU order
    renderer.textures.delete(img);
    renderer.textures.set(img, existing);
    return existing;
  }

  const { gl } = renderer;
  const tex = gl.createTexture();
  if (!tex) return null;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

  if (renderer.textures.size >= 24) {
    const oldest = renderer.textures.keys().next().value;
    if (oldest) {
      const oldTex = renderer.textures.get(oldest);
      if (oldTex) gl.deleteTexture(oldTex);
      renderer.textures.delete(oldest);
    }
  }
  renderer.textures.set(img, tex);
  return tex;
}

function renderMeshWebGL(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  deformed: { x: number; y: number }[],
  texImg: HTMLCanvasElement,
  uvRect: { x: number; y: number; width: number; height: number },
  minX: number,
  minY: number,
  rw: number,
  rh: number
): boolean {
  const renderer = getWebGLPuppetRenderer();
  if (!renderer) return false;

  const { gl, canvas } = renderer;
  const tex = getOrUploadGlTexture(renderer, texImg);
  if (!tex) return false;

  const cols = mesh.cols;
  const rows = mesh.rows;
  const stride = cols + 1;
  const vertsCount = mesh.restVertices.length;

  const positions = new Float32Array(vertsCount * 2);
  const uvs = new Float32Array(vertsCount * 2);
  for (let i = 0; i < vertsCount; i++) {
    const rv = mesh.restVertices[i];
    positions[i * 2] = deformed[i].x;
    positions[i * 2 + 1] = deformed[i].y;
    uvs[i * 2] = (rv.x - uvRect.x) / uvRect.width;
    uvs[i * 2 + 1] = (rv.y - uvRect.y) / uvRect.height;
  }

  const triIndices: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mesh.activeCells[r * cols + c]) continue;
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      triIndices.push(i00, i10, i11, i00, i11, i01);
    }
  }
  if (triIndices.length === 0) return true;

  const outScale = Math.min(2, Math.max(1, 2048 / Math.max(rw, rh)));
  const gw = Math.max(2, Math.round(rw * outScale));
  const gh = Math.max(2, Math.round(rh * outScale));
  if (canvas.width !== gw || canvas.height !== gh) {
    canvas.width = gw;
    canvas.height = gh;
  }

  gl.viewport(0, 0, gw, gh);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  gl.useProgram(renderer.program);
  gl.uniform2f(renderer.uOriginLoc, minX, minY);
  gl.uniform2f(renderer.uSizeLoc, rw, rh);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(renderer.uTexLoc, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(renderer.aPosLoc);
  gl.vertexAttribPointer(renderer.aPosLoc, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(renderer.aUvLoc);
  gl.vertexAttribPointer(renderer.aUvLoc, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, renderer.idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triIndices), gl.DYNAMIC_DRAW);

  gl.drawElements(gl.TRIANGLES, triIndices.length, gl.UNSIGNED_SHORT, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, gw, gh, minX, minY, rw, rh);
  ctx.restore();
  return true;
}

function renderMeshSoftwareFallback(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  deformed: { x: number; y: number }[],
  texImg: HTMLCanvasElement,
  uvRect: { x: number; y: number; width: number; height: number },
  minX: number,
  minY: number,
  rw: number,
  rh: number
) {
  const tCtx = texImg.getContext('2d', { willReadFrequently: true });
  if (!tCtx) return;
  const tw = texImg.width;
  const th = texImg.height;
  const texData = tCtx.getImageData(0, 0, tw, th).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = rw;
  outCanvas.height = rh;
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) return;
  const outImg = oCtx.createImageData(rw, rh);
  const outData = outImg.data;
  const cols = mesh.cols;
  const rows = mesh.rows;
  const stride = cols + 1;

  const rasterTri = (i0: number, i1: number, i2: number) => {
    const d0 = deformed[i0];
    const d1 = deformed[i1];
    const d2 = deformed[i2];
    const r0 = mesh.restVertices[i0];
    const r1 = mesh.restVertices[i1];
    const r2 = mesh.restVertices[i2];

    const u0 = ((r0.x - uvRect.x) / uvRect.width) * tw;
    const v0 = ((r0.y - uvRect.y) / uvRect.height) * th;
    const u1 = ((r1.x - uvRect.x) / uvRect.width) * tw;
    const v1 = ((r1.y - uvRect.y) / uvRect.height) * th;
    const u2 = ((r2.x - uvRect.x) / uvRect.width) * tw;
    const v2 = ((r2.y - uvRect.y) / uvRect.height) * th;

    let area = (d1.x - d0.x) * (d2.y - d0.y) - (d1.y - d0.y) * (d2.x - d0.x);
    if (Math.abs(area) < 1e-4) return;
    const sign = area < 0 ? -1 : 1;
    area *= sign;

    const xMin = Math.max(0, Math.floor(Math.min(d0.x, d1.x, d2.x) - minX));
    const xMax = Math.min(rw - 1, Math.ceil(Math.max(d0.x, d1.x, d2.x) - minX));
    const yMin = Math.max(0, Math.floor(Math.min(d0.y, d1.y, d2.y) - minY));
    const yMax = Math.min(rh - 1, Math.ceil(Math.max(d0.y, d1.y, d2.y) - minY));

    for (let py = yMin; py <= yMax; py++) {
      const wy = minY + py + 0.5;
      for (let px = xMin; px <= xMax; px++) {
        const wx = minX + px + 0.5;
        const w0 = ((d2.x - d1.x) * (wy - d1.y) - (d2.y - d1.y) * (wx - d1.x)) * sign;
        const w1 = ((d0.x - d2.x) * (wy - d2.y) - (d0.y - d2.y) * (wx - d2.x)) * sign;
        const w2 = ((d1.x - d0.x) * (wy - d0.y) - (d1.y - d0.y) * (wx - d0.x)) * sign;
        if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;

        const b0 = w0 / area;
        const b1 = w1 / area;
        const b2 = w2 / area;
        const sx = b0 * u0 + b1 * u1 + b2 * u2 - 0.5;
        const sy = b0 * v0 + b1 * v1 + b2 * v2 - 0.5;

        const ix0 = Math.max(0, Math.min(tw - 1, Math.floor(sx)));
        const iy0 = Math.max(0, Math.min(th - 1, Math.floor(sy)));
        const ix1 = Math.min(tw - 1, ix0 + 1);
        const iy1 = Math.min(th - 1, iy0 + 1);
        const fx = Math.max(0, Math.min(1, sx - ix0));
        const fy = Math.max(0, Math.min(1, sy - iy0));

        const p00 = (iy0 * tw + ix0) * 4;
        const p10 = (iy0 * tw + ix1) * 4;
        const p01 = (iy1 * tw + ix0) * 4;
        const p11 = (iy1 * tw + ix1) * 4;

        const k00 = (1 - fx) * (1 - fy);
        const k10 = fx * (1 - fy);
        const k01 = (1 - fx) * fy;
        const k11 = fx * fy;

        const a00 = texData[p00 + 3] * k00;
        const a10 = texData[p10 + 3] * k10;
        const a01 = texData[p01 + 3] * k01;
        const a11 = texData[p11 + 3] * k11;
        const srcA = (a00 + a10 + a01 + a11) / 255;
        if (srcA < 0.002) continue;

        const srcR = (texData[p00] * a00 + texData[p10] * a10 + texData[p01] * a01 + texData[p11] * a11) / (srcA * 255);
        const srcG = (texData[p00 + 1] * a00 + texData[p10 + 1] * a10 + texData[p01 + 1] * a01 + texData[p11 + 1] * a11) / (srcA * 255);
        const srcB = (texData[p00 + 2] * a00 + texData[p10 + 2] * a10 + texData[p01 + 2] * a01 + texData[p11 + 2] * a11) / (srcA * 255);

        const o = (py * rw + px) * 4;
        const dstA = outData[o + 3] / 255;
        const outA = srcA + dstA * (1 - srcA);
        if (outA > 0) {
          outData[o] = Math.round((srcR * srcA + outData[o] * dstA * (1 - srcA)) / outA);
          outData[o + 1] = Math.round((srcG * srcA + outData[o + 1] * dstA * (1 - srcA)) / outA);
          outData[o + 2] = Math.round((srcB * srcA + outData[o + 2] * dstA * (1 - srcA)) / outA);
          outData[o + 3] = Math.round(outA * 255);
        }
      }
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!mesh.activeCells[r * cols + c]) continue;
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;
      rasterTri(i00, i10, i11);
      rasterTri(i00, i11, i01);
    }
  }

  oCtx.putImageData(outImg, 0, 0);
  ctx.drawImage(outCanvas, minX, minY);
}

export function renderDeformedPuppet(
  ctx: CanvasRenderingContext2D,
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
) {
  if (bones.length === 0 || !hasMovedBones(bones)) {
    ctx.drawImage(mesh.sourceCanvas, 0, 0);
    return;
  }

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);

  // Build segments (parent -> child)
  const segments: { parent: BoneNode; child: BoneNode }[] = [];
  for (const b of bones) {
    if (b.parentId) {
      const p = boneMap.get(b.parentId);
      if (p) segments.push({ parent: p, child: b });
    }
  }

  // Compute deformed positions for every vertex
  const deformed: { x: number; y: number }[] = new Array(mesh.restVertices.length);

  if (segments.length === 0) {
    // Only 1 root bone: simple translation (draw directly with zero mesh resampling!)
    const root = bones[0];
    const dx = root.x - root.restX;
    const dy = root.y - root.restY;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mesh.sourceCanvas, dx, dy);
    ctx.restore();
    return;
  } else {
    const hasOwnLayerBones = bones.some((b) => b.layerId === mesh.layerId);

    // Precompute segment transforms
    const segTransforms = segments.map(({ parent, child }) => {
      const rdx = child.restX - parent.restX;
      const rdy = child.restY - parent.restY;
      const rLen = Math.hypot(rdx, rdy) || 1;
      const rAngle = Math.atan2(rdy, rdx);

      const cdx = child.x - parent.x;
      const cdy = child.y - parent.y;
      const cLen = Math.hypot(cdx, cdy) || 1;
      const cAngle = Math.atan2(cdy, cdx);

      const stretch = Math.max(0.84, Math.min(1.2, cLen / rLen));
      const perpScale = 1 + (stretch - 1) * 0.35;

      let layerWeight = 1;
      if (hasOwnLayerBones) {
        const pMatch = parent.layerId === mesh.layerId;
        const cMatch = child.layerId === mesh.layerId;
        if (pMatch && cMatch) layerWeight = 4.0;
        else if (pMatch || cMatch) layerWeight = 1.5;
        else layerWeight = 0.08;
      }

      return {
        parent,
        child,
        rCos: Math.cos(-rAngle),
        rSin: Math.sin(-rAngle),
        cCos: Math.cos(cAngle),
        cSin: Math.sin(cAngle),
        stretch,
        perpScale,
        layerWeight,
      };
    });

    for (let i = 0; i < mesh.restVertices.length; i++) {
      const v = mesh.restVertices[i];
      let sumX = 0;
      let sumY = 0;
      let totalW = 0;

      for (const s of segTransforms) {
        const d = distToSegment(
          v.x,
          v.y,
          s.parent.restX,
          s.parent.restY,
          s.child.restX,
          s.child.restY
        );
        const w = s.layerWeight / Math.pow(d + falloffPad, falloffPower);

        // Local coords in bone rest frame
        const vx = v.x - s.parent.restX;
        const vy = v.y - s.parent.restY;
        const lx = (vx * s.rCos - vy * s.rSin) * s.stretch;
        const ly = (vx * s.rSin + vy * s.rCos) * s.perpScale;

        // World coords in bone deformed frame
        const tx = s.parent.x + (lx * s.cCos - ly * s.cSin);
        const ty = s.parent.y + (lx * s.cSin + ly * s.cCos);

        sumX += tx * w;
        sumY += ty * w;
        totalW += w;
      }

      deformed[i] = {
        x: sumX / (totalW || 1),
        y: sumY / (totalW || 1),
      };
    }
  }

  // Tight bounding box around deformed vertices so WebGL/software renders minimal pixels at high density
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < deformed.length; i++) {
    const pt = deformed[i];
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return;

  const bx = Math.floor(minX - 4);
  const by = Math.floor(minY - 4);
  const rw = Math.max(2, Math.ceil(maxX + 4) - bx);
  const rh = Math.max(2, Math.ceil(maxY + 4) - by);

  const texImg = mesh.hiResCanvas || mesh.sourceCanvas;
  const uvRect =
    mesh.hiResCanvas && mesh.hiResRect
      ? mesh.hiResRect
      : { x: 0, y: 0, width: mesh.sourceCanvas.width, height: mesh.sourceCanvas.height };

  if (!renderMeshWebGL(ctx, mesh, deformed, texImg, uvRect, bx, by, rw, rh)) {
    renderMeshSoftwareFallback(ctx, mesh, deformed, texImg, uvRect, bx, by, rw, rh);
  }
}

export function bakePuppetToCanvas(
  project: Project,
  mesh: PuppetMeshData,
  bones: BoneNode[],
  falloffPad = 22,
  falloffPower = 2.2
): { dataUrl: string; canvas: HTMLCanvasElement } {
  const out = document.createElement('canvas');
  out.width = project.width;
  out.height = project.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    renderDeformedPuppet(ctx, mesh, bones, falloffPad, falloffPower);
  }
  return { dataUrl: out.toDataURL('image/png'), canvas: out };
}

/**
 * Real FABRIK (Forward And Backward Reaching Inverse Kinematics) solver.
 * Dragging an end-effector (e.g. hand, foot, head) automatically bends parent joints
 * (e.g. elbow/shoulder, knee/hip) while preserving rest bone lengths.
 */
export function solveBoneIK(
  bones: BoneNode[],
  targetBoneId: string,
  targetX: number,
  targetY: number,
  pinRoot = true
): BoneNode[] {
  if (bones.length === 0) return bones;

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, { ...b });

  const target = boneMap.get(targetBoneId);
  if (!target) return bones;

  // Build ancestor chain from root (or max 5 links) down to targetBoneId
  const chainReversed: BoneNode[] = [target];
  let curr: BoneNode = target;
  const visited = new Set<string>([target.id]);
  while (curr.parentId && chainReversed.length < 6) {
    if (visited.has(curr.parentId)) break;
    const p = boneMap.get(curr.parentId);
    if (!p) break;
    visited.add(p.id);
    chainReversed.push(p);
    curr = p;
  }
  const chain = chainReversed.reverse(); // [rootAnchor, ..., parent, target]

  // Helper to translate all descendants of a bone (that are not part of the chain) by (dx, dy)
  const chainIds = new Set(chain.map((b) => b.id));
  const translateSubtree = (parentId: string, dx: number, dy: number) => {
    if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return;
    for (const b of boneMap.values()) {
      if (b.parentId === parentId && !chainIds.has(b.id)) {
        b.x += dx;
        b.y += dy;
        translateSubtree(b.id, dx, dy);
      }
    }
  };

  if (chain.length === 1) {
    // Dragging root node translates the whole skeleton subtree cleanly
    const dx = targetX - target.x;
    const dy = targetY - target.y;
    target.x = targetX;
    target.y = targetY;
    translateSubtree(target.id, dx, dy);
    return bones.map((b) => boneMap.get(b.id) || b);
  }

  // Record old positions so downstream sub-branches follow smoothly
  const oldPos = chain.map((b) => ({ x: b.x, y: b.y }));

  // Rest lengths between consecutive joints in chain
  const lengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i];
    const b = chain[i + 1];
    const len = Math.max(4, Math.hypot(b.restX - a.restX, b.restY - a.restY));
    lengths.push(len);
    totalLength += len;
  }

  const pos = chain.map((b) => ({ x: b.x, y: b.y }));
  const rootAnchor = { x: pos[0].x, y: pos[0].y };
  const distToRoot = Math.hypot(targetX - rootAnchor.x, targetY - rootAnchor.y);

  if (pinRoot && distToRoot >= totalLength) {
    // Target is beyond reach: stretch straight along the vector from rootAnchor to target
    const dirX = distToRoot > 1e-4 ? (targetX - rootAnchor.x) / distToRoot : 1;
    const dirY = distToRoot > 1e-4 ? (targetY - rootAnchor.y) / distToRoot : 0;
    pos[0] = { x: rootAnchor.x, y: rootAnchor.y };
    for (let i = 0; i < chain.length - 1; i++) {
      pos[i + 1] = {
        x: pos[i].x + dirX * lengths[i],
        y: pos[i].y + dirY * lengths[i],
      };
    }
  } else {
    // Run FABRIK iterations (fast & stable)
    const iterations = 14;
    for (let it = 0; it < iterations; it++) {
      // Forward reaching: pull end-effector to target
      pos[pos.length - 1] = { x: targetX, y: targetY };
      for (let i = pos.length - 2; i >= 0; i--) {
        const dx = pos[i].x - pos[i + 1].x;
        const dy = pos[i].y - pos[i + 1].y;
        const d = Math.hypot(dx, dy) || 1;
        pos[i] = {
          x: pos[i + 1].x + (dx / d) * lengths[i],
          y: pos[i + 1].y + (dy / d) * lengths[i],
        };
      }

      if (pinRoot) {
        // Backward reaching: anchor root and push outward
        pos[0] = { x: rootAnchor.x, y: rootAnchor.y };
        for (let i = 0; i < pos.length - 1; i++) {
          const dx = pos[i + 1].x - pos[i].x;
          const dy = pos[i + 1].y - pos[i].y;
          const d = Math.hypot(dx, dy) || 1;
          pos[i + 1] = {
            x: pos[i].x + (dx / d) * lengths[i],
            y: pos[i].y + (dy / d) * lengths[i],
          };
        }
      }

      if (Math.hypot(pos[pos.length - 1].x - targetX, pos[pos.length - 1].y - targetY) < 0.25) {
        break;
      }
    }
  }

  // Write solved positions back and translate attached non-chain subtrees
  for (let i = 0; i < chain.length; i++) {
    const b = chain[i];
    const dx = pos[i].x - oldPos[i].x;
    const dy = pos[i].y - oldPos[i].y;
    b.x = pos[i].x;
    b.y = pos[i].y;
    translateSubtree(b.id, dx, dy);
  }

  return bones.map((b) => boneMap.get(b.id) || b);
}

export function drawBoneOverlay(
  ctx: CanvasRenderingContext2D,
  bones: BoneNode[],
  selectedBoneId: string | null,
  canvasWidth: number,
  ikMode = false
) {
  if (bones.length === 0) return;

  const boneMap = new Map<string, BoneNode>();
  for (const b of bones) boneMap.set(b.id, b);

  // Identify leaf / end-effector bones for IK badge highlight
  const hasChildren = new Set<string>();
  for (const b of bones) {
    if (b.parentId) hasChildren.add(b.parentId);
  }

  const scaleFactor = Math.max(1, canvasWidth / 800);
  const lineW = 3.5 * scaleFactor;
  const jointR = 11 * scaleFactor;

  // Draw bone lines connecting child -> parent
  for (const b of bones) {
    if (!b.parentId) continue;
    const p = boneMap.get(b.parentId);
    if (!p) continue;

    // Outer white halo
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = lineW + 3 * scaleFactor;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Inner bone segment
    ctx.strokeStyle = ikMode ? '#0ea5e9' : '#2563eb';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // Draw joint nodes
  for (const b of bones) {
    const isRoot = b.parentId === null;
    const isSel = b.id === selectedBoneId;
    const isLeaf = !hasChildren.has(b.id);

    ctx.save();
    if (ikMode && isLeaf && !isRoot) {
      // Subtle IK end-effector target ring
      ctx.beginPath();
      ctx.arc(b.x, b.y, jointR * 1.48, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2 * scaleFactor;
      ctx.setLineDash([4 * scaleFactor, 3 * scaleFactor]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#f59e0b' : isRoot ? '#10b981' : ikMode && isLeaf ? '#06b6d4' : '#3b82f6';
    ctx.fill();
    ctx.lineWidth = 2.5 * scaleFactor;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(b.x, b.y, jointR * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }
}
