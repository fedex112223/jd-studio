import React, { useEffect, useRef } from 'react';
import {
  LIQUID_GLASS_FRAGMENT_SHADER,
  LIQUID_GLASS_VERTEX_SHADER,
  LiquidCapsuleLayout,
  computeWebGlTargetDpr,
  detectSoftwareWebGlRenderer,
  stepLiquidScalarSpring,
  stepLiquidSpring2D,
} from '../utils/liquidGlassShaderPure';

export interface LiquidGlassWebGLCanvasProps {
  width: number;
  height: number;
  layout: LiquidCapsuleLayout;
  blurPx: number;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
  expanded: boolean;
  glowEnabled: boolean;
  selectedOrbIndex: number;
  onWebGlUnavailable?: () => void;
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

/**
 * Lightweight raw WebGL1 fragment shader renderer producing the exact ray-refracted,
 * elastic gelatinous Liquid Glass Recorder optical effect at smooth framerates.
 * Mounts the WebGL context once and drives all interaction parameters via refs.
 */
export const LiquidGlassWebGLCanvas: React.FC<LiquidGlassWebGLCanvasProps> = ({
  width,
  height,
  layout,
  blurPx,
  pointerX,
  pointerY,
  pointerActive,
  expanded,
  glowEnabled,
  selectedOrbIndex,
  onWebGlUnavailable,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onUnavailableRef = useRef(onWebGlUnavailable);
  onUnavailableRef.current = onWebGlUnavailable;

  // Store latest React props in refs so the WebGL context & shader program never tear down
  const propsRef = useRef({
    width,
    height,
    layout,
    blurPx,
    pointerX,
    pointerY,
    pointerActive,
    expanded,
    glowEnabled,
    selectedOrbIndex,
  });
  propsRef.current = {
    width,
    height,
    layout,
    blurPx,
    pointerX,
    pointerY,
    pointerActive,
    expanded,
    glowEnabled,
    selectedOrbIndex,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      onUnavailableRef.current?.();
      return;
    }

    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareGl = detectSoftwareWebGlRenderer(renderer);
      }
    } catch {
      isSoftwareGl = false;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, LIQUID_GLASS_VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, LIQUID_GLASS_FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      onUnavailableRef.current?.();
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      onUnavailableRef.current?.();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      onUnavailableRef.current?.();
      return;
    }
    gl.useProgram(program);

    // Full-screen quad covering clip space
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const locs = {
      uRes: gl.getUniformLocation(program, 'uRes'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uBlurPx: gl.getUniformLocation(program, 'uBlurPx'),
      uPointer: gl.getUniformLocation(program, 'uPointer'),
      uPointerActive: gl.getUniformLocation(program, 'uPointerActive'),
      uExpand: gl.getUniformLocation(program, 'uExpand'),
      uGlow: gl.getUniformLocation(program, 'uGlow'),
      uSelectedOrb: gl.getUniformLocation(program, 'uSelectedOrb'),
      uCapsule: gl.getUniformLocation(program, 'uCapsule'),
      uStopOrb: gl.getUniformLocation(program, 'uStopOrb'),
      uAqua: gl.getUniformLocation(program, 'uAqua'),
    };

    const targetDpr = computeWebGlTargetDpr(
      typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      isSoftwareGl
    );

    let disposed = false;
    let contextLost = false;
    let visible = true;
    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let softwareFrameAccum = 0;

    let ptrSpring = { x: 0.5, y: 0.5, vx: 0, vy: 0 };
    let ptrActSpring = { v: 0, vel: 0 };
    let expandSpring = { v: propsRef.current.expanded ? 1 : 0, vel: 0 };
    let glowSpring = { v: propsRef.current.glowEnabled ? 1 : 0, vel: 0 };

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      contextLost = true;
      onUnavailableRef.current?.();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.01 }
      );
      observer.observe(canvas);
    }

    const renderFrame = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderFrame);

      if (contextLost || !visible) {
        lastTs = now;
        return;
      }

      const wallDt = Math.min(0.25, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      // Throttle software WebGL cleanly (~5 FPS) so CPU rasterizers & Chromium compositor stay responsive,
      // while preserving real wall-clock elapsed time for spring sub-stepping.
      if (isSoftwareGl) {
        softwareFrameAccum += wallDt;
        if (softwareFrameAccum < 0.2) return;
        const stepDt = Math.min(0.25, softwareFrameAccum);
        elapsed += stepDt;
        softwareFrameAccum = 0;
        stepAndDraw(stepDt);
      } else {
        elapsed += wallDt;
        stepAndDraw(wallDt);
      }
    };

    const stepAndDraw = (dt: number) => {
      const p = propsRef.current;
      const cssW = Math.max(120, Math.round(canvas.clientWidth || p.width));
      const cssH = Math.max(100, Math.round(canvas.clientHeight || p.height));
      const fbW = Math.max(120, Math.round(cssW * targetDpr));
      const fbH = Math.max(100, Math.round(cssH * targetDpr));

      if (canvas.width !== fbW || canvas.height !== fbH) {
        canvas.width = fbW;
        canvas.height = fbH;
      }
      gl.viewport(0, 0, fbW, fbH);

      // Sub-step lightweight JS springs so motion speed is identical on 60 FPS GPUs and throttled software GL
      let rem = Math.min(0.25, Math.max(0.001, dt));
      while (rem > 0.0001) {
        const sub = Math.min(0.025, rem);
        ptrSpring = stepLiquidSpring2D(ptrSpring, p.pointerX, p.pointerY, sub, 185, 14);
        ptrActSpring = stepLiquidScalarSpring(
          ptrActSpring,
          p.pointerActive ? 1 : 0,
          sub,
          175,
          15
        );
        expandSpring = stepLiquidScalarSpring(
          expandSpring,
          p.expanded ? 1 : 0,
          sub,
          210,
          17
        );
        glowSpring = stepLiquidScalarSpring(
          glowSpring,
          p.glowEnabled ? 1 : 0,
          sub,
          160,
          16
        );
        rem -= sub;
      }

      const scaleX = fbW / cssW;
      const scaleY = fbH / cssH;
      const scale = Math.min(scaleX, scaleY);
      const L = p.layout;

      gl.uniform2f(locs.uRes, fbW, fbH);
      gl.uniform1f(locs.uTime, elapsed);
      gl.uniform1f(locs.uBlurPx, p.blurPx * scale);
      gl.uniform2f(locs.uPointer, ptrSpring.x, ptrSpring.y);
      gl.uniform1f(locs.uPointerActive, Math.max(0, Math.min(1.2, ptrActSpring.v)));
      gl.uniform1f(locs.uExpand, Math.max(0, Math.min(1.15, expandSpring.v)));
      gl.uniform1f(locs.uGlow, Math.max(0, Math.min(1, glowSpring.v)));
      gl.uniform1f(locs.uSelectedOrb, p.selectedOrbIndex);
      gl.uniform4f(
        locs.uCapsule,
        L.capsuleCenterX * scale,
        L.capsuleCenterY * scale,
        L.capsuleHalfLen * scale,
        L.capsuleRadius * scale
      );
      gl.uniform3f(
        locs.uStopOrb,
        L.stopOrbCenterX * scale,
        L.stopOrbCenterY * scale,
        L.stopOrbRadius * scale
      );
      gl.uniform4f(
        locs.uAqua,
        L.aquaAnchorX * scale,
        L.aquaCenterY * scale,
        L.aquaSpacing * scale,
        L.aquaRadius * scale
      );

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    // Paint initial frame synchronously so first screenshot / mount is instantly sharp
    stepAndDraw(0.016);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      observer?.disconnect();
      if (quad) gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="liquid-glass-webgl-canvas"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full block pointer-events-none select-none"
    />
  );
};
