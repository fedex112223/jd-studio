import React, { useEffect, useRef, useState } from 'react';
import {
  DROPLET_FRAGMENT_SHADER,
  DROPLET_MAX_COUNT,
  DROPLET_VERTEX_SHADER,
  packDropletUniforms,
  type DropletCircle,
} from '../utils/dropletFusionPure';
import { resolveLiquidTintUniform } from '../utils/globalLiquidGlassPure';

interface FloatingDropletsLiquidGlassProps {
  active: boolean;
  glassColor?: string;
  blurPx: number;
  /** Change trigger when buttons are toggled, docked/undocked, or gear changes */
  layoutKey: string;
}

interface DropletGLBundle {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buf: WebGLBuffer | null;
  posLoc: number;
  isSoftwareGl: boolean;
  uniforms: {
    uRes: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uSmoothK: WebGLUniformLocation | null;
    uBlurPx: WebGLUniformLocation | null;
    uTintColor: WebGLUniformLocation | null;
    uTintStrength: WebGLUniformLocation | null;
    uCount: WebGLUniformLocation | null;
    uCircles: WebGLUniformLocation | null;
    uMeta: WebGLUniformLocation | null;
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

function initDropletGL(canvas: HTMLCanvasElement): DropletGLBundle | null {
  const gl =
    (canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    }) as WebGLRenderingContext | null) ||
    (canvas.getContext('experimental-webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    }) as WebGLRenderingContext | null);

  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, DROPLET_VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, DROPLET_FRAGMENT_SHADER);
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

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  let isSoftwareGl = false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer);
    }
  } catch {
    isSoftwareGl = false;
  }

  return {
    gl,
    program,
    buf,
    posLoc: gl.getAttribLocation(program, 'aPos'),
    isSoftwareGl,
    uniforms: {
      uRes: gl.getUniformLocation(program, 'uRes'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uSmoothK: gl.getUniformLocation(program, 'uSmoothK'),
      uBlurPx: gl.getUniformLocation(program, 'uBlurPx'),
      uTintColor: gl.getUniformLocation(program, 'uTintColor'),
      uTintStrength: gl.getUniformLocation(program, 'uTintStrength'),
      uCount: gl.getUniformLocation(program, 'uCount'),
      uCircles: gl.getUniformLocation(program, 'uCircles'),
      uMeta: gl.getUniformLocation(program, 'uMeta'),
    },
  };
}

function collectDroplets(): { droplets: DropletCircle[]; elements: HTMLElement[] } {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-lg-droplet="1"]'));
  const droplets: DropletCircle[] = [];
  const elements: HTMLElement[] = [];

  for (let i = 0; i < nodes.length && droplets.length < DROPLET_MAX_COUNT; i++) {
    const el = nodes[i];
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const opacity = parseFloat(style.opacity || '1');
    if (Number.isFinite(opacity) && opacity < 0.08) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 16) continue;

    const kindRaw = el.getAttribute('data-lg-droplet-kind') || 'normal';
    const tintKind: 0 | 1 | 2 = kindRaw === 'gear' ? 2 : kindRaw === 'active' ? 1 : 0;
    const pressed = el.getAttribute('data-lg-droplet-pressed') === '1' ? 1 : 0;

    droplets.push({
      id: el.getAttribute('data-droplet-id') || `d-${i}`,
      cx: rect.left + rect.width * 0.5,
      cy: rect.top + rect.height * 0.5,
      radius: Math.min(rect.width, rect.height) * 0.5,
      tintKind,
      pressed,
    });
    elements.push(el);
  }

  return { droplets, elements };
}

function clearDropletAttrs(): void {
  document.body.removeAttribute('data-droplet-active');
  document.querySelectorAll('[data-droplet-gl]').forEach((el) => {
    el.removeAttribute('data-droplet-gl');
  });
}

export const FloatingDropletsLiquidGlass: React.FC<FloatingDropletsLiquidGlassProps> = ({
  active,
  glassColor = '#18181c',
  blurPx,
  layoutKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bundleRef = useRef<DropletGLBundle | null>(null);
  const blurRef = useRef(blurPx);
  blurRef.current = blurPx;
  const colorRef = useRef(glassColor);
  colorRef.current = glassColor;
  const scheduleRef = useRef<(() => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (!active) {
      clearDropletAttrs();
      setWebglFailed(false);
      return;
    }
    if (webglFailed) {
      clearDropletAttrs();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const bundle = initDropletGL(canvas);
    if (!bundle) {
      clearDropletAttrs();
      setWebglFailed(true);
      return;
    }
    bundleRef.current = bundle;

    let disposed = false;
    let rafId = 0;
    let dragging = false;
    let appliedEls = new Set<HTMLElement>();
    let lastHash = '';
    const startTime = performance.now();

    const syncElementAttrs = (els: HTMLElement[]) => {
      const next = new Set(els);
      appliedEls.forEach((el) => {
        if (!next.has(el)) el.removeAttribute('data-droplet-gl');
      });
      next.forEach((el) => {
        if (el.getAttribute('data-droplet-gl') !== '1') {
          el.setAttribute('data-droplet-gl', '1');
        }
      });
      appliedEls = next;
      if (next.size > 0) {
        if (document.body.getAttribute('data-droplet-active') !== '1') {
          document.body.setAttribute('data-droplet-active', '1');
        }
      } else {
        document.body.removeAttribute('data-droplet-active');
      }
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || bundle.gl.isContextLost()) return;

      const cssW = Math.max(1, window.innerWidth);
      const cssH = Math.max(1, window.innerHeight);
      const dprCap = bundle.isSoftwareGl ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);
      const fbW = Math.max(1, Math.round(cssW * dprCap));
      const fbH = Math.max(1, Math.round(cssH * dprCap));

      if (canvas.width !== fbW || canvas.height !== fbH) {
        canvas.width = fbW;
        canvas.height = fbH;
      }

      const { droplets, elements } = collectDroplets();
      syncElementAttrs(elements);

      const gl = bundle.gl;
      gl.viewport(0, 0, fbW, fbH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (droplets.length === 0) {
        lastHash = '';
        return;
      }

      const packed = packDropletUniforms(droplets, dprCap, DROPLET_MAX_COUNT);
      const tint = resolveLiquidTintUniform(colorRef.current);

      gl.useProgram(bundle.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, bundle.buf);
      gl.enableVertexAttribArray(bundle.posLoc);
      gl.vertexAttribPointer(bundle.posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(bundle.uniforms.uRes, fbW, fbH);
      gl.uniform1f(bundle.uniforms.uTime, (now - startTime) * 0.001);
      gl.uniform1f(bundle.uniforms.uSmoothK, packed.smoothK);
      gl.uniform1f(bundle.uniforms.uBlurPx, blurRef.current * dprCap);
      gl.uniform3f(bundle.uniforms.uTintColor, tint.rgb[0], tint.rgb[1], tint.rgb[2]);
      gl.uniform1f(bundle.uniforms.uTintStrength, tint.strength);
      gl.uniform1i(bundle.uniforms.uCount, packed.count);
      gl.uniform4fv(bundle.uniforms.uCircles, packed.circles);
      gl.uniform4fv(bundle.uniforms.uMeta, packed.meta);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      lastHash = `${packed.count}:${Math.round(blurRef.current)}:${colorRef.current}`;
      if (dragging) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const schedule = () => {
      if (disposed) return;
      if (!rafId) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    scheduleRef.current = schedule;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-lg-droplet="1"]')) {
        dragging = true;
        schedule();
      }
    };
    const onPointerMove = () => {
      if (dragging) schedule();
    };
    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        schedule();
      }
    };
    const onResize = () => schedule();
    const onContextLost = (e: Event) => {
      e.preventDefault();
      clearDropletAttrs();
      setWebglFailed(true);
    };

    const observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((m) => {
        if (m.type === 'attributes') {
          const name = m.attributeName;
          return name !== 'data-droplet-gl' && name !== 'data-droplet-active';
        }
        return true;
      });
      if (relevant) schedule();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'data-lg-droplet', 'data-lg-droplet-kind', 'data-lg-droplet-pressed'],
    });

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerUp, true);
    window.addEventListener('resize', onResize, { passive: true });

    // Initial render
    schedule();
    // Avoid unused warning while keeping hash clear for debugging
    void lastHash;

    return () => {
      disposed = true;
      scheduleRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerUp, true);
      window.removeEventListener('resize', onResize);
      if (!bundle.gl.isContextLost()) {
        if (bundle.buf) bundle.gl.deleteBuffer(bundle.buf);
        bundle.gl.deleteProgram(bundle.program);
      }
      bundleRef.current = null;
      clearDropletAttrs();
    };
  }, [active, webglFailed]);

  useEffect(() => {
    scheduleRef.current?.();
  }, [layoutKey, glassColor, blurPx]);

  if (!active || webglFailed) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="floating-droplets-canvas"
      data-lg-skip="1"
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[39]"
    />
  );
};
