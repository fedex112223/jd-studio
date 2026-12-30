import React, { useEffect, useRef, useState } from 'react';
import {
  AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER,
  AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER,
  GLOBAL_BACKDROP_FRAGMENT_SHADER,
  GLOBAL_LIQUID_VERTEX_SHADER,
  SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER,
  classifyLiquidElementKind,
  resolveLiquidTintUniform,
  type GlobalLiquidRectKind,
} from '../utils/globalLiquidGlassPure';

interface GlobalLiquidGlassWebGLProps {
  glassMode: string;
  glassColor?: string;
  blurPx: number;
}

const OFFSCREEN_MAX = 860;
const SURFACE_CANVAS_ATTR = 'data-lg-surface-canvas';

interface BackdropGLBundle {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buf: WebGLBuffer | null;
  posLoc: number;
  uRes: WebGLUniformLocation | null;
  isSoftwareGl: boolean;
}

interface WorkerGLBundle {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  bgProgram: WebGLProgram;
  buf: WebGLBuffer | null;
  posLocMain: number;
  posLocBg: number;
  bgResLoc: WebGLUniformLocation | null;
  bgTex: WebGLTexture | null;
  bgFbo: WebGLFramebuffer | null;
  bgW: number;
  bgH: number;
  isSoftwareGl: boolean;
  uniforms: {
    uVpSize: WebGLUniformLocation | null;
    uElSize: WebGLUniformLocation | null;
    uElOrigin: WebGLUniformLocation | null;
    uScreenRes: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uKind: WebGLUniformLocation | null;
    uVariant: WebGLUniformLocation | null;
    uGlow: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uBlurPx: WebGLUniformLocation | null;
    uPointer: WebGLUniformLocation | null;
    uPointerActive: WebGLUniformLocation | null;
    uTintColor: WebGLUniformLocation | null;
    uTintStrength: WebGLUniformLocation | null;
    uBgTex: WebGLUniformLocation | null;
  };
}

function compileShader(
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

function linkProgram(
  gl: WebGLRenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function detectSoftwareGl(gl: WebGLRenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer);
    }
  } catch {
    return false;
  }
  return false;
}

function initBackdropGL(canvas: HTMLCanvasElement, isNature: boolean): BackdropGLBundle | null {
  const gl =
    (canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    }) as WebGLRenderingContext | null) ||
    (canvas.getContext('experimental-webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    }) as WebGLRenderingContext | null);
  if (!gl) return null;

  const program = linkProgram(
    gl,
    GLOBAL_LIQUID_VERTEX_SHADER,
    isNature ? AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER : GLOBAL_BACKDROP_FRAGMENT_SHADER
  );
  if (!program) return null;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  return {
    gl,
    program,
    buf,
    posLoc: gl.getAttribLocation(program, 'aPos'),
    uRes: gl.getUniformLocation(program, 'uRes'),
    isSoftwareGl: detectSoftwareGl(gl),
  };
}

function initWorkerGL(isNature: boolean): WorkerGLBundle | null {
  const canvas = document.createElement('canvas');
  canvas.width = OFFSCREEN_MAX;
  canvas.height = OFFSCREEN_MAX;

  const gl =
    (canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    }) as WebGLRenderingContext | null) ||
    (canvas.getContext('experimental-webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    }) as WebGLRenderingContext | null);
  if (!gl) return null;

  const program = linkProgram(
    gl,
    GLOBAL_LIQUID_VERTEX_SHADER,
    isNature ? AQUA_GLOSS_NATURE_ELEMENT_FRAGMENT_SHADER : SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER
  );
  const bgProgram = linkProgram(
    gl,
    GLOBAL_LIQUID_VERTEX_SHADER,
    isNature ? AQUA_GLOSS_NATURE_BACKDROP_FRAGMENT_SHADER : GLOBAL_BACKDROP_FRAGMENT_SHADER
  );
  if (!program || !bgProgram) {
    if (program) gl.deleteProgram(program);
    if (bgProgram) gl.deleteProgram(bgProgram);
    return null;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  return {
    canvas,
    gl,
    program,
    bgProgram,
    buf,
    posLocMain: gl.getAttribLocation(program, 'aPos'),
    posLocBg: gl.getAttribLocation(bgProgram, 'aPos'),
    bgResLoc: gl.getUniformLocation(bgProgram, 'uRes'),
    bgTex: null,
    bgFbo: null,
    bgW: 0,
    bgH: 0,
    isSoftwareGl: detectSoftwareGl(gl),
    uniforms: {
      uVpSize: gl.getUniformLocation(program, 'uVpSize'),
      uElSize: gl.getUniformLocation(program, 'uElSize'),
      uElOrigin: gl.getUniformLocation(program, 'uElOrigin'),
      uScreenRes: gl.getUniformLocation(program, 'uScreenRes'),
      uRadius: gl.getUniformLocation(program, 'uRadius'),
      uKind: gl.getUniformLocation(program, 'uKind'),
      uVariant: gl.getUniformLocation(program, 'uVariant'),
      uGlow: gl.getUniformLocation(program, 'uGlow'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uBlurPx: gl.getUniformLocation(program, 'uBlurPx'),
      uPointer: gl.getUniformLocation(program, 'uPointer'),
      uPointerActive: gl.getUniformLocation(program, 'uPointerActive'),
      uTintColor: gl.getUniformLocation(program, 'uTintColor'),
      uTintStrength: gl.getUniformLocation(program, 'uTintStrength'),
      uBgTex: gl.getUniformLocation(program, 'uBgTex'),
    },
  };
}

function ensureWorkerBackdropBaked(bundle: WorkerGLBundle, cssW: number, cssH: number): void {
  const { gl } = bundle;
  if (gl.isContextLost()) return;
  const maxW = bundle.isSoftwareGl ? 640 : 1024;
  const aspect = cssW / Math.max(1, cssH);
  const targetW = Math.max(200, Math.min(maxW, Math.round(cssW * (bundle.isSoftwareGl ? 0.56 : 0.85))));
  const targetH = Math.max(140, Math.round(targetW / Math.max(0.35, aspect)));

  if (bundle.bgTex && bundle.bgFbo && bundle.bgW === targetW && bundle.bgH === targetH) {
    return;
  }

  if (bundle.bgTex) gl.deleteTexture(bundle.bgTex);
  if (bundle.bgFbo) gl.deleteFramebuffer(bundle.bgFbo);

  const tex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!tex || !fbo) return;

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, targetW, targetH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

  gl.viewport(0, 0, targetW, targetH);
  gl.useProgram(bundle.bgProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, bundle.buf);
  gl.enableVertexAttribArray(bundle.posLocBg);
  gl.vertexAttribPointer(bundle.posLocBg, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(bundle.bgResLoc, targetW, targetH);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);

  bundle.bgTex = tex;
  bundle.bgFbo = fbo;
  bundle.bgW = targetW;
  bundle.bgH = targetH;
}

function disposeBackdropGL(bundle: BackdropGLBundle | null): void {
  if (!bundle) return;
  const { gl, program, buf } = bundle;
  if (!gl.isContextLost()) {
    if (buf) gl.deleteBuffer(buf);
    gl.deleteProgram(program);
  }
}

function disposeWorkerGL(bundle: WorkerGLBundle | null): void {
  if (!bundle) return;
  const { gl, program, bgProgram, buf, bgTex, bgFbo } = bundle;
  if (!gl.isContextLost()) {
    if (bgTex) gl.deleteTexture(bgTex);
    if (bgFbo) gl.deleteFramebuffer(bgFbo);
    if (buf) gl.deleteBuffer(buf);
    gl.deleteProgram(program);
    gl.deleteProgram(bgProgram);
  }
}

function syncCssLiquidVars(glassColor: string, blurPx: number, isNature: boolean): void {
  const root = document.documentElement;
  const clampedBlur = Math.max(0, Math.min(48, Math.round(blurPx)));
  const tint = resolveLiquidTintUniform(glassColor);
  const baseRgb =
    tint.strength > 0
      ? [
          Math.round(tint.rgb[0] * 255 * 0.56),
          Math.round(tint.rgb[1] * 255 * 0.56),
          Math.round(tint.rgb[2] * 255 * 0.56),
        ]
      : isNature
      ? [22, 56, 26]
      : [12, 24, 46];
  const rimRgb =
    tint.strength > 0
      ? [
          Math.round((0.45 * tint.rgb[0] + 0.55) * 255),
          Math.round((0.45 * tint.rgb[1] + 0.55) * 255),
          Math.round((0.45 * tint.rgb[2] + 0.55) * 255),
        ]
      : isNature
      ? [232, 255, 224]
      : [204, 232, 255];

  root.style.setProperty('--glass-blur-px', `${clampedBlur}px`);
  root.style.setProperty('--lg-surface-rgb', `${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}`);
  root.style.setProperty('--lg-rim-rgb', `${rimRgb[0]}, ${rimRgb[1]}, ${rimRgb[2]}`);
  root.style.setProperty('--lg-tint-strength', String(tint.strength));
}

function clearCssLiquidVars(): void {
  const root = document.documentElement;
  root.style.removeProperty('--glass-blur-px');
  root.style.removeProperty('--lg-surface-rgb');
  root.style.removeProperty('--lg-rim-rgb');
  root.style.removeProperty('--lg-tint-strength');
}

function clearAllSurfaceCanvases(): void {
  document.body.removeAttribute('data-lg-active');
  document.querySelectorAll(`canvas[${SURFACE_CANVAS_ATTR}="1"]`).forEach((c) => c.remove());
  document.querySelectorAll('[data-lg-gl]').forEach((el) => el.removeAttribute('data-lg-gl'));
  document.querySelectorAll('[data-lg-variant]').forEach((el) => el.removeAttribute('data-lg-variant'));
  document
    .querySelectorAll('[data-lg-modal-host]')
    .forEach((el) => el.removeAttribute('data-lg-modal-host'));
}

function hasWhiteActiveClass(el: HTMLElement): boolean {
  const cls = typeof el.className === 'string' ? el.className : '';
  if (
    /(?:^|\s)(?:bg-white|bg-white\/8[0-9]|bg-white\/9[0-9]|bg-neutral-100|bg-neutral-200)(?=\s|$)/.test(
      cls
    )
  ) {
    return true;
  }
  if (isAccentGlowClass(el) || hasSkyActiveClass(el)) {
    return false;
  }
  if (/(?:^|\s)(?:text-neutral-950|text-neutral-900|text-black)(?=\s|$)/.test(cls)) {
    return true;
  }
  return false;
}

function hasSkyActiveClass(el: HTMLElement): boolean {
  const cls = typeof el.className === 'string' ? el.className : '';
  return /(?:^|\s)(?:bg-sky-400|bg-sky-500|bg-sky-600|bg-blue-500|bg-blue-600)(?:\/|\s|$)|(?:^|\s)from-sky-/.test(
    cls
  );
}

function isAccentGlowClass(el: HTMLElement): boolean {
  const cls = typeof el.className === 'string' ? el.className : '';
  return /(?:^|\s)(?:bg-emerald-|bg-violet-|bg-purple-|bg-rose-|bg-pink-|bg-amber-|from-violet-|from-pink-|from-sky-)/.test(
    cls
  );
}

function hasVisibleButtonSurface(el: HTMLElement): boolean {
  const cls = typeof el.className === 'string' ? el.className : '';
  if (
    /(?:^|\s)(?:bg-|border|ring-|shadow-|frosted-matte|liquid-glass|studio-card-hover|h-44|h-36)/.test(
      cls
    )
  ) {
    if (/(?:^|\s)bg-transparent(?=\s|$)/.test(cls) && !/(?:^|\s)(?:border-|liquid-glass)/.test(cls)) {
      return false;
    }
    return true;
  }
  return false;
}

function shouldSkipElement(el: HTMLElement): boolean {
  const testId = el.getAttribute('data-testid') || '';
  if (testId === 'home-invite-trigger-btn') return false;

  if (
    el.closest(
      '[data-lg-skip="1"], [data-lg-droplet="1"], [data-testid="liquid-glass-aquatic-preview"], [data-testid="simple-mode-top-bar"], [data-testid="floating-droplets-canvas"], [data-testid="global-liquid-glass-canvas"], [data-testid="frosted-liquid-glass-bg"], [data-testid="aqua-gloss-nature-bg"]'
    )
  ) {
    return true;
  }
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'canvas' || tag === 'img' || tag === 'svg') {
    return true;
  }
  // Never overwrite color swatches or checkerboard transparency stages
  if (el.style.backgroundColor || el.style.backgroundImage) return true;
  // Keep sticky header bar on crisp frosted glass so scrolled text never harshly bleeds through
  if (tag === 'header' && window.getComputedStyle(el).position === 'sticky') return true;
  return false;
}

const CONTAINER_SELECTOR = [
  'footer',
  '[data-testid="studio-timeline-strip"]',
  '[data-testid="simple-quick-sliders"]',
  '[data-testid="simple-tools-menu"]',
  '[data-testid="simple-options-menu"]',
  '.tool-bar-slot > div',
  'section.bg-neutral-900',
  'section.bg-neutral-900\\/95',
  'section.bg-neutral-900\\/90',
  'section.bg-neutral-900\\/85',
  'div.rounded-2xl.bg-neutral-900',
  'div.rounded-3xl.bg-neutral-900',
  'div.rounded-2xl.bg-neutral-900\\/95',
  'div.rounded-3xl.bg-neutral-900\\/95',
  'div.rounded-2xl.bg-neutral-900\\/90',
  'div.rounded-3xl.bg-neutral-900\\/90',
  'div.rounded-2xl.bg-neutral-900\\/85',
  'div.rounded-3xl.bg-neutral-900\\/85',
  'div.rounded-2xl.bg-neutral-900\\/80',
  'div.rounded-3xl.bg-neutral-900\\/80',
  'div.rounded-2xl.bg-neutral-900\\/75',
  'div.rounded-3xl.bg-neutral-900\\/75',
  'div.rounded-2xl.bg-neutral-900\\/70',
  'div.rounded-3xl.bg-neutral-900\\/70',
  'div.rounded-2xl.bg-neutral-900\\/60',
  'div.rounded-3xl.bg-neutral-900\\/60',
  'article.bg-neutral-900',
  '[role="dialog"]',
  '.frosted-matte',
  '.frosted-matte-subtle',
  '.liquid-glass-surface',
].join(',');

const ICON_ORB_SELECTOR = [
  'div.w-10.h-10.bg-neutral-800',
  'div.w-9.h-9.bg-neutral-800',
  'div.w-8.h-8.bg-neutral-800',
  'div.w-11.h-11.bg-neutral-800',
  'div.w-12.h-12.bg-neutral-800',
  'div.w-10.h-10.bg-neutral-900',
].join(',');

const CONTROL_SELECTOR =
  'button, [role="button"], [role="tab"], a[class*="rounded"], .liquid-glass-orb, [data-testid="home-invite-trigger-btn"]';

type NatureVariantLabel = 'lime' | 'emerald' | 'glass' | 'white' | 'active-lime';

interface SurfaceTarget {
  el: HTMLElement;
  rect: DOMRect;
  kind: GlobalLiquidRectKind;
  variant: number;
  variantLabel: NatureVariantLabel | null;
  radius: number;
  glow: number;
  visible: boolean;
  distCenter: number;
}

function getOrCreateSurfaceCanvas(host: HTMLElement): HTMLCanvasElement {
  const existing = host.querySelector<HTMLCanvasElement>(
    `:scope > canvas[${SURFACE_CANVAS_ATTR}="1"]`
  );
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.setAttribute(SURFACE_CANVAS_ATTR, '1');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'lg-shader-canvas';
  host.prepend(canvas);
  return canvas;
}

function removeSurfaceCanvas(host: HTMLElement): void {
  const existing = host.querySelector(`:scope > canvas[${SURFACE_CANVAS_ATTR}="1"]`);
  if (existing) existing.remove();
  if (host.getAttribute('data-lg-gl') === '1') {
    host.removeAttribute('data-lg-gl');
  }
  if (host.hasAttribute('data-lg-variant')) {
    host.removeAttribute('data-lg-variant');
  }
}

function resolveNatureVariant(
  el: HTMLElement,
  kind: GlobalLiquidRectKind,
  orbCounter: { n: number },
  pillCounter: { n: number }
): { variant: number; variantLabel: NatureVariantLabel } {
  const testId = el.getAttribute('data-testid') || '';
  if (testId === 'home-invite-trigger-btn') {
    return { variant: 1, variantLabel: 'emerald' };
  }
  if (kind === 0) {
    return { variant: 0, variantLabel: 'glass' };
  }
  if (kind === 3) {
    return { variant: 0, variantLabel: 'white' };
  }
  if (kind === 4) {
    return { variant: 1, variantLabel: 'active-lime' };
  }
  if (kind === 2) {
    const idx = orbCounter.n++;
    if (idx % 2 === 0) {
      return { variant: 0, variantLabel: 'lime' };
    }
    return { variant: 1, variantLabel: 'emerald' };
  }
  // Kind 1 pills: emerald jelly for accent/primary or alternating siblings, clear double-bevel glass otherwise
  const cls = typeof el.className === 'string' ? el.className : '';
  if (/(?:^|\s)(?:bg-emerald-|bg-green-|bg-lime-|bg-teal-|bg-sky-|bg-blue-)/.test(cls)) {
    return { variant: 1, variantLabel: 'emerald' };
  }
  const pIdx = pillCounter.n++;
  if (pIdx % 3 === 1) {
    return { variant: 1, variantLabel: 'emerald' };
  }
  return { variant: 0, variantLabel: 'glass' };
}

function collectTargets(vw: number, vh: number, isNature: boolean): SurfaceTarget[] {
  const seen = new Set<HTMLElement>();
  const out: SurfaceTarget[] = [];
  const pad = 160;
  const centerY = vh * 0.5;
  const orbCounter = { n: 0 };
  const pillCounter = { n: 0 };

  const consider = (
    el: HTMLElement,
    forceContainer: boolean,
    isBar: boolean,
    forceOrb: boolean
  ) => {
    if (seen.has(el)) return;
    if (shouldSkipElement(el)) return;

    const rect = el.getBoundingClientRect();
    if (rect.width < 22 || rect.height < 22) return;
    // Skip huge full-viewport shell wrappers
    if (rect.width > vw * 0.96 && rect.height > vh * 0.92 && !isBar) return;
    if (
      rect.bottom < -pad ||
      rect.top > vh + pad ||
      rect.right < -pad ||
      rect.left > vw + pad
    ) {
      return;
    }

    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return;
    const opacity = parseFloat(style.opacity || '1');
    if (Number.isFinite(opacity) && opacity < 0.08) return;

    const cls = typeof el.className === 'string' ? el.className : '';
    const testId = el.getAttribute('data-testid') || '';
    const isInviteOrb = testId === 'home-invite-trigger-btn';
    const isOrbClass = forceOrb || cls.includes('liquid-glass-orb') || isInviteOrb;
    const isCardButton =
      cls.includes('studio-card-hover') ||
      cls.includes('h-44') ||
      cls.includes('h-36') ||
      testId.startsWith('theme-option-') ||
      (rect.height >= 72 &&
        rect.width >= 120 &&
        Boolean(el.querySelector('img, h3, h4, [data-testid="project-card-thumb"]')));

    const isWhiteActive = !forceContainer && !isCardButton && !isInviteOrb && hasWhiteActiveClass(el);
    const isSkyActive =
      isInviteOrb || (!forceContainer && !isCardButton && hasSkyActiveClass(el));

    const { kind, radius } = classifyLiquidElementKind({
      width: rect.width,
      height: rect.height,
      isContainer: forceContainer || isCardButton,
      isOrbClass,
      isWhiteActive,
      isSkyActive,
      isBar,
    });

    // Respect explicit rounded corners slightly on smaller cards while keeping orbs & pills full
    const computedRad = parseFloat(style.borderTopLeftRadius || '0');
    const finalRadius =
      kind === 2
        ? Math.min(rect.width, rect.height) * 0.5
        : Number.isFinite(computedRad) && computedRad >= 8
        ? Math.min(computedRad, Math.min(rect.width, rect.height) * 0.5)
        : radius;

    const glow =
      isWhiteActive || isSkyActive
        ? 0.50
        : isAccentGlowClass(el)
        ? 0.58
        : kind === 2
        ? 0.44
        : kind === 1
        ? 0.36
        : 0.28;

    const visible = rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw;
    const distCenter = Math.abs(rect.top + rect.height * 0.5 - centerY);

    let finalKind = kind;
    let variant = 0;
    let variantLabel: NatureVariantLabel | null = null;
    if (isNature) {
      if (isInviteOrb) {
        finalKind = 2;
      }
      const nv = resolveNatureVariant(el, finalKind, orbCounter, pillCounter);
      variant = nv.variant;
      variantLabel = nv.variantLabel;
    }

    seen.add(el);
    out.push({
      el,
      rect,
      kind: finalKind,
      variant,
      variantLabel,
      radius: finalRadius,
      glow,
      visible,
      distCenter,
    });
  };

  document.querySelectorAll<HTMLElement>(CONTAINER_SELECTOR).forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const isBar =
      tag === 'footer' ||
      el.getAttribute('data-testid') === 'studio-timeline-strip' ||
      Boolean(el.parentElement?.classList.contains('tool-bar-slot'));
    consider(el, !isBar, isBar, false);
  });

  document.querySelectorAll<HTMLElement>(ICON_ORB_SELECTOR).forEach((el) => {
    consider(el, false, false, true);
  });

  document.querySelectorAll<HTMLElement>(CONTROL_SELECTOR).forEach((el) => {
    const isInsideSliderBar = Boolean(el.closest('[data-testid="simple-quick-sliders"]'));
    if (isInsideSliderBar && el.getBoundingClientRect().height < 30) return;
    if (el.closest('button') && el.closest('button') !== el) return;
    const testId = el.getAttribute('data-testid') || '';
    if (
      testId !== 'home-invite-trigger-btn' &&
      el.tagName.toLowerCase() === 'button' &&
      !hasVisibleButtonSurface(el)
    ) {
      return;
    }
    consider(el, false, false, false);
  });

  // Prioritize on-screen elements closest to center so they get stamped first
  out.sort((a, b) => Number(b.visible) - Number(a.visible) || a.distCenter - b.distCenter);
  return out;
}

/**
 * Real-Time Per-Element WebGL Liquid Glass Engine:
 * 1. Renders the fixed WebGL 3D porous ceramic sphere backdrop (`pageCanvasRef`).
 * 2. Uses ONE shared offscreen WebGL worker running `SINGLE_LIQUID_ELEMENT_FRAGMENT_SHADER`
 *    (true Snell lens refraction, RGB chromatic dispersion, sapphire macro-lens orbs,
 *    ice-white crescent arcs, luminous coral/pink/violet/cyan aquatic lower-belly glow,
 *    and live hover cursor-pull bulge).
 * 3. Stamps each element's rendered glass directly into a lightweight `<canvas>` INSIDE
 *    that DOM element (`position: absolute; inset: 0; z-index: -1;`), guaranteeing
 *    **0.0px scroll/hover/animation detachment** on mobile Chrome, Safari, and desktop!
 */
export const GlobalLiquidGlassWebGL: React.FC<GlobalLiquidGlassWebGLProps> = ({
  glassMode,
  glassColor = '#18181c',
  blurPx,
}) => {
  const isNature = glassMode === 'aqua-gloss-nature';
  const isActive = glassMode === 'frosted' || isNature;
  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const blurRef = useRef(blurPx);
  blurRef.current = blurPx;
  const colorRef = useRef(glassColor);
  colorRef.current = glassColor;
  const scheduleRef = useRef<((exact?: boolean) => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  // Sync live blur slider & tint picker variables to compositor-locked fallback CSS
  useEffect(() => {
    if (!isActive) {
      clearCssLiquidVars();
      return;
    }
    syncCssLiquidVars(glassColor, blurPx, isNature);
    scheduleRef.current?.(true);
    return () => {
      clearCssLiquidVars();
    };
  }, [isActive, isNature, glassColor, blurPx]);

  useEffect(() => {
    if (!isActive || webglFailed) {
      clearAllSurfaceCanvases();
      if (!isActive && webglFailed) {
        setWebglFailed(false);
      }
      return;
    }

    const pageCanvas = pageCanvasRef.current;
    if (!pageCanvas) return;

    const backdrop = initBackdropGL(pageCanvas, isNature);
    const worker = initWorkerGL(isNature);
    if (!backdrop || !worker) {
      disposeBackdropGL(backdrop);
      disposeWorkerGL(worker);
      clearAllSurfaceCanvases();
      setWebglFailed(true);
      return;
    }

    document.body.setAttribute('data-lg-active', '1');

    let disposed = false;
    let rafId = 0;
    let scrollSettleTimer = 0;
    let mutTimer = 0;
    let resizeTimer = 0;
    let needsExactPass = true;
    const startTime = performance.now();

    const sigCache = new WeakMap<HTMLElement, string>();
    const activeHosts = new Set<HTMLElement>();

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      hoveredEl: null as HTMLElement | null,
    };

    const drawBackdrop = () => {
      const { gl, isSoftwareGl } = backdrop;
      if (gl.isContextLost()) return;
      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      const maxW = isSoftwareGl ? 720 : 1440;
      const dpr = isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio || 1, 1.25);
      const targetW = Math.max(240, Math.min(maxW, Math.round(cssW * dpr)));
      const targetH = Math.max(140, Math.round(targetW * (cssH / Math.max(1, cssW))));

      if (pageCanvas.width !== targetW || pageCanvas.height !== targetH) {
        pageCanvas.width = targetW;
        pageCanvas.height = targetH;
      }

      gl.viewport(0, 0, targetW, targetH);
      gl.useProgram(backdrop.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, backdrop.buf);
      gl.enableVertexAttribArray(backdrop.posLoc);
      gl.vertexAttribPointer(backdrop.posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(backdrop.uRes, targetW, targetH);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const renderSurface = (
      target: SurfaceTarget,
      cssW: number,
      cssH: number,
      nowSec: number,
      exact: boolean
    ): boolean => {
      const { el, rect, kind, variant, variantLabel, radius, glow } = target;
      const isHovered =
        pointer.active &&
        pointer.x >= rect.left &&
        pointer.x <= rect.right &&
        pointer.y >= rect.top &&
        pointer.y <= rect.bottom;

      const bucket = exact ? 1 : 6;
      const ox = Math.round(rect.left / bucket) * bucket;
      const oy = Math.round(rect.top / bucket) * bucket;
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      const rad = Math.round(radius);
      const blur = Math.round(blurRef.current);
      const color = colorRef.current;
      const hoverSig = isHovered
        ? `1:${Math.round((pointer.x - rect.left) / 6)},${Math.round((pointer.y - rect.top) / 6)}`
        : '0';
      const sig = `${glassMode}:${ox},${oy},${w},${h},${rad},${kind},${variant},${glow.toFixed(2)},${blur},${color},${cssW}x${cssH},${hoverSig}`;

      const hasCanvas = Boolean(
        el.querySelector(`:scope > canvas[${SURFACE_CANVAS_ATTR}="1"]`)
      );
      if (hasCanvas && el.getAttribute('data-lg-gl') === '1' && sigCache.get(el) === sig) {
        return false;
      }

      const desiredScale = worker.isSoftwareGl
        ? 0.72
        : Math.min(window.devicePixelRatio || 1, 1.35);
      const maxDim = Math.max(w, h, 1);
      const scale = Math.max(0.35, Math.min(desiredScale, OFFSCREEN_MAX / maxDim));
      const fbW = Math.max(8, Math.min(OFFSCREEN_MAX, Math.round(w * scale)));
      const fbH = Math.max(8, Math.min(OFFSCREEN_MAX, Math.round(h * scale)));

      const { gl, uniforms } = worker;
      gl.viewport(0, 0, fbW, fbH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(worker.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, worker.buf);
      gl.enableVertexAttribArray(worker.posLocMain);
      gl.vertexAttribPointer(worker.posLocMain, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, worker.bgTex);
      gl.uniform1i(uniforms.uBgTex, 0);

      const tint = resolveLiquidTintUniform(color);
      gl.uniform2f(uniforms.uVpSize, fbW, fbH);
      gl.uniform2f(uniforms.uElSize, w, h);
      gl.uniform2f(uniforms.uElOrigin, rect.left, rect.top);
      gl.uniform2f(uniforms.uScreenRes, cssW, cssH);
      gl.uniform1f(uniforms.uRadius, radius);
      gl.uniform1f(uniforms.uKind, kind);
      if (uniforms.uVariant) {
        gl.uniform1f(uniforms.uVariant, variant);
      }
      gl.uniform1f(uniforms.uGlow, glow);
      gl.uniform1f(uniforms.uTime, nowSec);
      gl.uniform1f(uniforms.uBlurPx, blurRef.current);
      gl.uniform2f(
        uniforms.uPointer,
        isHovered ? pointer.x - rect.left : w * 0.5,
        isHovered ? pointer.y - rect.top : h * 0.5
      );
      gl.uniform1f(uniforms.uPointerActive, isHovered ? 1.0 : 0.0);
      gl.uniform3f(uniforms.uTintColor, tint.rgb[0], tint.rgb[1], tint.rgb[2]);
      gl.uniform1f(uniforms.uTintStrength, tint.strength);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      const dst = getOrCreateSurfaceCanvas(el);
      if (dst.width !== fbW || dst.height !== fbH) {
        dst.width = fbW;
        dst.height = fbH;
      }
      const ctx2d = dst.getContext('2d');
      if (ctx2d) {
        ctx2d.clearRect(0, 0, fbW, fbH);
        ctx2d.drawImage(
          worker.canvas,
          0,
          OFFSCREEN_MAX - fbH,
          fbW,
          fbH,
          0,
          0,
          fbW,
          fbH
        );
      }

      if (el.getAttribute('data-lg-gl') !== '1') {
        el.setAttribute('data-lg-gl', '1');
      }
      if (variantLabel) {
        if (el.getAttribute('data-lg-variant') !== variantLabel) {
          el.setAttribute('data-lg-variant', variantLabel);
        }
      } else if (el.hasAttribute('data-lg-variant')) {
        el.removeAttribute('data-lg-variant');
      }
      sigCache.set(el, sig);
      activeHosts.add(el);
      return true;
    };

    const runPass = (nowMs: number) => {
      rafId = 0;
      if (disposed || worker.gl.isContextLost() || backdrop.gl.isContextLost()) return;

      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      ensureWorkerBackdropBaked(worker, cssW, cssH);
      if (!worker.bgTex) return;

      const exact = needsExactPass;
      needsExactPass = false;

      const targets = collectTargets(cssW, cssH, isNature);
      const keepSet = new Set(targets.map((t) => t.el));

      // Remove stale off-screen canvases so memory stays tiny
      activeHosts.forEach((host) => {
        if (!host.isConnected || !keepSet.has(host)) {
          removeSurfaceCanvas(host);
          activeHosts.delete(host);
        }
      });

      const nowSec = (nowMs - startTime) * 0.001;
      const cap = worker.isSoftwareGl ? 36 : 80;
      let drawn = 0;
      for (let i = 0; i < targets.length && drawn < cap; i++) {
        if (renderSurface(targets[i], cssW, cssH, nowSec, exact)) {
          drawn++;
        }
      }

      // If more dirty targets remained (e.g. fast jump to new section), finish them next frame
      if (drawn >= cap) {
        schedule(exact);
      }
    };

    const schedule = (exact = false) => {
      if (disposed) return;
      if (exact) needsExactPass = true;
      if (!rafId) {
        rafId = requestAnimationFrame(runPass);
      }
    };
    scheduleRef.current = schedule;

    const onScroll = () => {
      schedule(false);
      if (scrollSettleTimer) window.clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(() => {
        scrollSettleTimer = 0;
        schedule(true);
      }, 90);
    };

    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        drawBackdrop();
        schedule(true);
      }, 80);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      schedule(false);
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.hoveredEl = null;
      schedule(false);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      clearAllSurfaceCanvases();
      setWebglFailed(true);
    };

    const mutationObserver = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        if (m.type === 'attributes') {
          const name = m.attributeName;
          return (
            name !== 'data-lg-gl' &&
            name !== 'data-lg-variant' &&
            name !== 'data-lg-active' &&
            name !== 'data-lg-modal-host'
          );
        }
        if (m.type === 'childList') {
          const nodes = [...Array.from(m.addedNodes), ...Array.from(m.removedNodes)];
          return nodes.some(
            (n) => !(n instanceof HTMLElement && n.getAttribute(SURFACE_CANVAS_ATTR) === '1')
          );
        }
        return false;
      });
      if (!relevant) return;
      if (mutTimer) return;
      mutTimer = window.setTimeout(() => {
        mutTimer = 0;
        schedule(true);
      }, 50);
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-expanded', 'aria-selected', 'open'],
    });

    pageCanvas.addEventListener('webglcontextlost', onContextLost, false);
    worker.canvas.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });

    drawBackdrop();
    schedule(true);

    return () => {
      disposed = true;
      scheduleRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (scrollSettleTimer) window.clearTimeout(scrollSettleTimer);
      if (mutTimer) window.clearTimeout(mutTimer);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      mutationObserver.disconnect();
      pageCanvas.removeEventListener('webglcontextlost', onContextLost, false);
      worker.canvas.removeEventListener('webglcontextlost', onContextLost, false);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('pointerleave', onPointerLeave);
      disposeBackdropGL(backdrop);
      disposeWorkerGL(worker);
      clearAllSurfaceCanvases();
      activeHosts.clear();
    };
  }, [isActive, isNature, glassMode, webglFailed]);

  if (!isActive || webglFailed) return null;

  return (
    <canvas
      ref={pageCanvasRef}
      data-testid="global-liquid-glass-canvas"
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};
