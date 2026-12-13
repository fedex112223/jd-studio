import React, { useEffect, useRef } from 'react';
import { UiGlassMode } from '../utils/uiGlassTheme';

interface SeasonalThemeOverlayProps {
  glassMode: UiGlassMode;
  inStudio?: boolean;
}

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface LightParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  phase: number;
  life: number;
  maxLife: number;
  kind: 'bokeh' | 'spark';
}

type AmbientParticleShape = 'orb' | 'diamond' | 'square' | 'streak' | 'star' | 'ember';

interface AmbientEffectPreset {
  colors: string[];
  shape: AmbientParticleShape;
  direction: 'up' | 'down' | 'drift' | 'rain';
  speed: number;
  count: number;
  glow: number;
  rimGradient?: string;
}

const CHRISTMAS_ORNAMENTS = [
  { id: 'red', color: '#dc2626', accent: '#ffffff', cap: '#facc15', pattern: 'zigzag', left: '4%', drop: 18, size: 22 },
  { id: 'green', color: '#15803d', accent: '#fde047', cap: '#f8fafc', pattern: 'dots', left: '12%', drop: 28, size: 20 },
  { id: 'white', color: '#f8fafc', accent: '#dc2626', cap: '#22c55e', pattern: 'swirl', left: '22%', drop: 14, size: 18 },
  { id: 'blue', color: '#2563eb', accent: '#e0f2fe', cap: '#e2e8f0', pattern: 'star', left: '78%', drop: 22, size: 20 },
  { id: 'gold', color: '#eab308', accent: '#fffbeb', cap: '#dc2626', pattern: 'lattice', left: '88%', drop: 14, size: 21 },
  { id: 'crimson', color: '#be123c', accent: '#bbf7d0', cap: '#fde047', pattern: 'dots', left: '95%', drop: 26, size: 19 },
] as const;

const NEWYEAR_COLORS = ['#fde047', '#38bdf8', '#f472b6', '#a78bfa', '#34d399', '#fbbf24'];

const AMBIENT_THEME_PRESETS: Partial<Record<UiGlassMode, AmbientEffectPreset>> = {
  gold: {
    colors: ['#fef08a', '#facc15', '#fbbf24', '#ffffff'],
    shape: 'diamond',
    direction: 'up',
    speed: 0.42,
    count: 26,
    glow: 10,
  },
  silver: {
    colors: ['#ffffff', '#e2e8f0', '#cbd5e1', '#94a3b8'],
    shape: 'diamond',
    direction: 'drift',
    speed: 0.34,
    count: 22,
    glow: 9,
  },
  diamond: {
    colors: ['#ffffff', '#bae6fd', '#e0f2fe', '#ddd6fe'],
    shape: 'diamond',
    direction: 'drift',
    speed: 0.32,
    count: 28,
    glow: 12,
  },
  nocturnal: {
    colors: ['#e0f2fe', '#93c5fd', '#bae6fd', '#60a5fa'],
    shape: 'star',
    direction: 'drift',
    speed: 0.22,
    count: 34,
    glow: 10,
  },
  'custom-image': {
    colors: ['#bae6fd', '#ffffff', '#ddd6fe', '#7dd3fc'],
    shape: 'orb',
    direction: 'up',
    speed: 0.28,
    count: 24,
    glow: 10,
  },
  'zelda-hyrule': {
    colors: ['#fde047', '#34d399', '#fef08a', '#10b981'],
    shape: 'diamond',
    direction: 'up',
    speed: 0.48,
    count: 30,
    glow: 11,
    rimGradient: 'linear-gradient(90deg, rgba(16,185,129,0.55) 0%, rgba(250,204,21,0.8) 50%, rgba(16,185,129,0.55) 100%)',
  },
  'cyberpunk-edgerunners': {
    colors: ['#facc15', '#06b6d4', '#ec4899', '#fef08a'],
    shape: 'square',
    direction: 'rain',
    speed: 1.4,
    count: 34,
    glow: 10,
    rimGradient: 'linear-gradient(90deg, rgba(250,204,21,0.85) 0%, rgba(6,182,212,0.85) 50%, rgba(236,72,153,0.85) 100%)',
  },
  'jjk-infinity': {
    colors: ['#a855f7', '#38bdf8', '#e9d5ff', '#f472b6'],
    shape: 'orb',
    direction: 'drift',
    speed: 0.45,
    count: 30,
    glow: 14,
    rimGradient: 'linear-gradient(90deg, rgba(168,85,247,0.8) 0%, rgba(56,189,248,0.85) 50%, rgba(244,114,182,0.75) 100%)',
  },
  'stranger-upside': {
    colors: ['#fca5a5', '#ef4444', '#e2e8f0', '#b91c1c'],
    shape: 'ember',
    direction: 'drift',
    speed: 0.36,
    count: 38,
    glow: 8,
    rimGradient: 'linear-gradient(90deg, rgba(153,27,27,0.85) 0%, rgba(239,68,68,0.9) 50%, rgba(153,27,27,0.85) 100%)',
  },
  'solo-monarch': {
    colors: ['#8b5cf6', '#60a5fa', '#c4b5fd', '#a78bfa'],
    shape: 'ember',
    direction: 'up',
    speed: 0.72,
    count: 34,
    glow: 13,
    rimGradient: 'linear-gradient(90deg, rgba(124,58,237,0.85) 0%, rgba(96,165,250,0.85) 50%, rgba(139,92,246,0.85) 100%)',
  },
  'onepiece-sun': {
    colors: ['#fef08a', '#fbbf24', '#38bdf8', '#fb923c'],
    shape: 'orb',
    direction: 'up',
    speed: 0.46,
    count: 28,
    glow: 11,
    rimGradient: 'linear-gradient(90deg, rgba(249,115,22,0.8) 0%, rgba(251,191,36,0.85) 50%, rgba(14,165,233,0.8) 100%)',
  },
  'elden-erdtree': {
    colors: ['#fde047', '#f59e0b', '#fef3c7', '#fbbf24'],
    shape: 'ember',
    direction: 'down',
    speed: 0.56,
    count: 34,
    glow: 12,
    rimGradient: 'linear-gradient(90deg, rgba(217,119,6,0.75) 0%, rgba(253,224,71,0.9) 50%, rgba(217,119,6,0.75) 100%)',
  },
  'arcane-hextech': {
    colors: ['#2dd4bf', '#5eead4', '#ec4899', '#f472b6'],
    shape: 'diamond',
    direction: 'up',
    speed: 0.55,
    count: 30,
    glow: 12,
    rimGradient: 'linear-gradient(90deg, rgba(45,212,191,0.85) 0%, rgba(236,72,153,0.85) 100%)',
  },
  'kimetsu-sun': {
    colors: ['#fb923c', '#f43f5e', '#fde047', '#2dd4bf'],
    shape: 'ember',
    direction: 'up',
    speed: 0.78,
    count: 34,
    glow: 12,
    rimGradient: 'linear-gradient(90deg, rgba(20,184,166,0.8) 0%, rgba(244,63,94,0.85) 55%, rgba(251,146,60,0.85) 100%)',
  },
  'persona-phantom': {
    colors: ['#ffffff', '#ef4444', '#fca5a5', '#dc2626'],
    shape: 'star',
    direction: 'drift',
    speed: 0.62,
    count: 28,
    glow: 10,
    rimGradient: 'linear-gradient(90deg, rgba(220,38,38,0.95) 0%, rgba(255,255,255,0.9) 50%, rgba(220,38,38,0.95) 100%)',
  },
  'dragonball-saiyan': {
    colors: ['#facc15', '#38bdf8', '#fef08a', '#ffffff'],
    shape: 'ember',
    direction: 'up',
    speed: 1.05,
    count: 38,
    glow: 14,
    rimGradient: 'linear-gradient(90deg, rgba(56,189,248,0.85) 0%, rgba(250,204,21,0.95) 50%, rgba(56,189,248,0.85) 100%)',
  },
  'hollow-hallownest': {
    colors: ['#f8fafc', '#bae6fd', '#cbd5e1', '#e2e8f0'],
    shape: 'orb',
    direction: 'drift',
    speed: 0.28,
    count: 32,
    glow: 13,
    rimGradient: 'linear-gradient(90deg, rgba(148,163,184,0.45) 0%, rgba(248,250,252,0.85) 50%, rgba(148,163,184,0.45) 100%)',
  },
  'minecraft-nether': {
    colors: ['#e879f9', '#c026d3', '#fb923c', '#f0abfc'],
    shape: 'square',
    direction: 'up',
    speed: 0.65,
    count: 34,
    glow: 11,
    rimGradient: 'linear-gradient(90deg, rgba(168,85,247,0.85) 0%, rgba(232,121,249,0.9) 50%, rgba(251,146,60,0.85) 100%)',
  },
  'aot-scouts': {
    colors: ['#4ade80', '#fde68a', '#fb923c', '#e2e8f0'],
    shape: 'ember',
    direction: 'drift',
    speed: 0.64,
    count: 28,
    glow: 9,
    rimGradient: 'linear-gradient(90deg, rgba(34,197,94,0.75) 0%, rgba(212,163,115,0.85) 50%, rgba(248,250,252,0.75) 100%)',
  },
  'spiderverse-glitch': {
    colors: ['#22d3ee', '#f43f5e', '#facc15', '#ffffff'],
    shape: 'square',
    direction: 'drift',
    speed: 0.85,
    count: 34,
    glow: 11,
    rimGradient: 'linear-gradient(90deg, rgba(244,63,94,0.9) 0%, rgba(250,204,21,0.85) 50%, rgba(34,211,238,0.9) 100%)',
  },
  'naruto-sage': {
    colors: ['#fb923c', '#f97316', '#fde047', '#ef4444'],
    shape: 'ember',
    direction: 'up',
    speed: 0.82,
    count: 34,
    glow: 13,
    rimGradient: 'linear-gradient(90deg, rgba(249,115,22,0.9) 0%, rgba(254,240,138,0.85) 50%, rgba(220,38,38,0.85) 100%)',
  },
  'witcher-wolf': {
    colors: ['#fbbf24', '#f59e0b', '#e2e8f0', '#fb923c'],
    shape: 'ember',
    direction: 'up',
    speed: 0.52,
    count: 28,
    glow: 10,
    rimGradient: 'linear-gradient(90deg, rgba(148,163,184,0.65) 0%, rgba(245,158,11,0.85) 50%, rgba(148,163,184,0.65) 100%)',
  },
  'godofwar-ragnarok': {
    colors: ['#38bdf8', '#bae6fd', '#f97316', '#fde047'],
    shape: 'diamond',
    direction: 'drift',
    speed: 0.58,
    count: 34,
    glow: 12,
    rimGradient: 'linear-gradient(90deg, rgba(56,189,248,0.88) 0%, rgba(248,250,252,0.75) 50%, rgba(249,115,22,0.88) 100%)',
  },
  'gotham-knight': {
    colors: ['#94a3b8', '#cbd5e1', '#facc15', '#64748b'],
    shape: 'streak',
    direction: 'rain',
    speed: 2.2,
    count: 38,
    glow: 6,
    rimGradient: 'linear-gradient(90deg, rgba(30,41,59,0.8) 0%, rgba(234,179,8,0.82) 50%, rgba(30,41,59,0.8) 100%)',
  },
  'chainsaw-devil': {
    colors: ['#fb923c', '#ef4444', '#fde047', '#ffffff'],
    shape: 'ember',
    direction: 'up',
    speed: 0.96,
    count: 36,
    glow: 12,
    rimGradient: 'linear-gradient(90deg, rgba(220,38,38,0.9) 0%, rgba(251,146,60,0.95) 50%, rgba(220,38,38,0.9) 100%)',
  },
};

export const SeasonalThemeOverlay: React.FC<SeasonalThemeOverlayProps> = ({
  glassMode,
  inStudio = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isChristmas = glassMode === 'christmas';
  const isNewYear = glassMode === 'newyear2027';
  const ambientPreset = AMBIENT_THEME_PRESETS[glassMode];
  const hasOverlay = isChristmas || isNewYear || Boolean(ambientPreset);

  useEffect(() => {
    if (!hasOverlay) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    const getBounds = () => {
      if (inStudio && canvas.parentElement) {
        return {
          w: Math.max(1, canvas.parentElement.clientWidth),
          h: Math.max(1, canvas.parentElement.clientHeight),
        };
      }
      return {
        w: Math.max(1, window.innerWidth),
        h: Math.max(1, window.innerHeight),
      };
    };

    let { w: width, h: height } = getBounds();
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const next = getBounds();
      width = next.w;
      height = next.h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let ro: ResizeObserver | null = null;
    if (inStudio && typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
      ro = new ResizeObserver(resize);
      ro.observe(canvas.parentElement);
    }

    if (isChristmas) {
      const flakeCount = Math.min(inStudio ? 64 : 95, Math.max(36, Math.floor(width / 16)));
      const flakes: SnowParticle[] = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 3.2,
        vx: (Math.random() - 0.5) * 0.42,
        vy: 0.55 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        alpha: (inStudio ? 0.28 : 0.35) + Math.random() * (inStudio ? 0.42 : 0.55),
      }));

      let t = 0;
      const drawSnowFrame = () => {
        t += 0.016;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          if (!prefersReducedMotion) {
            f.y += f.vy;
            f.x += f.vx + Math.sin(t + f.phase) * 0.36;

            if (f.y > height + 8) {
              f.y = -8;
              f.x = Math.random() * width;
            }
            if (f.x > width + 8) f.x = -8;
            if (f.x < -8) f.x = width + 8;
          }

          ctx.save();
          ctx.globalAlpha = f.alpha;
          if (f.r > 3.0) {
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.1);
            grad.addColorStop(0, 'rgba(255,255,255,0.95)');
            grad.addColorStop(0.5, 'rgba(224,242,254,0.55)');
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        if (!prefersReducedMotion) {
          animId = window.requestAnimationFrame(drawSnowFrame);
        }
      };

      drawSnowFrame();
      return () => {
        window.cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
        ro?.disconnect();
      };
    }

    if (isNewYear) {
      const bokehCount = Math.min(inStudio ? 28 : 38, Math.max(18, Math.floor(width / 38)));
      const particles: LightParticle[] = Array.from({ length: bokehCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 3 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.32,
        color: NEWYEAR_COLORS[Math.floor(Math.random() * NEWYEAR_COLORS.length)],
        alpha: (inStudio ? 0.12 : 0.15) + Math.random() * (inStudio ? 0.2 : 0.26),
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 999999,
        kind: 'bokeh',
      }));

      const spawnFireworkBurst = () => {
        const cx = width * (0.12 + Math.random() * 0.76);
        const cy = height * (0.12 + Math.random() * 0.44);
        const baseColor = NEWYEAR_COLORS[Math.floor(Math.random() * NEWYEAR_COLORS.length)];
        const secondColor = NEWYEAR_COLORS[Math.floor(Math.random() * NEWYEAR_COLORS.length)];
        const count = 20;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
          const speed = 1.1 + Math.random() * 2.4;
          particles.push({
            x: cx,
            y: cy,
            r: 1.6 + Math.random() * 1.8,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 2 === 0 ? baseColor : secondColor,
            alpha: inStudio ? 0.72 : 0.9,
            phase: 0,
            life: 0,
            maxLife: 48 + Math.random() * 26,
            kind: 'spark',
          });
        }
      };

      let frameTick = 0;
      if (!prefersReducedMotion) spawnFireworkBurst();
      const renderLights = () => {
        frameTick += 1;
        if (!prefersReducedMotion && frameTick % 125 === 0) {
          spawnFireworkBurst();
        }
        ctx.clearRect(0, 0, width, height);

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          if (p.kind === 'bokeh') {
            if (!prefersReducedMotion) {
              p.x += p.vx;
              p.y += p.vy;
              p.phase += 0.025;
              if (p.y < -25) {
                p.y = height + 25;
                p.x = Math.random() * width;
              }
            }
            const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
            ctx.save();
            ctx.globalAlpha = p.alpha * twinkle;
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, p.color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            p.life += 1;
            if (p.life >= p.maxLife) {
              particles.splice(i, 1);
              continue;
            }
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.028;
            p.vx *= 0.982;
            const progress = p.life / p.maxLife;
            const fade = Math.max(0, 1 - progress);
            ctx.save();
            ctx.globalAlpha = p.alpha * fade;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (0.5 + fade * 0.6), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        if (!prefersReducedMotion) {
          animId = window.requestAnimationFrame(renderLights);
        }
      };

      renderLights();
      return () => {
        window.cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
        ro?.disconnect();
      };
    }

    // Bespoke atmospheric particle engine for all signature & unlockable themes
    if (ambientPreset) {
      const targetCount = inStudio
        ? Math.max(12, Math.round(ambientPreset.count * 0.6))
        : ambientPreset.count;

      const items = Array.from({ length: targetCount }, () => {
        const baseVy =
          ambientPreset.direction === 'up'
            ? -(0.32 + Math.random() * 0.72) * ambientPreset.speed
            : ambientPreset.direction === 'down'
              ? (0.36 + Math.random() * 0.68) * ambientPreset.speed
              : ambientPreset.direction === 'rain'
                ? (1.9 + Math.random() * 1.8) * ambientPreset.speed
                : (Math.random() - 0.5) * 0.45 * ambientPreset.speed;
        const baseVx =
          ambientPreset.direction === 'rain'
            ? (ambientPreset.shape === 'streak' ? -0.35 : 0)
            : (Math.random() - 0.5) * 0.52 * ambientPreset.speed;

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            ambientPreset.shape === 'orb'
              ? 2.2 + Math.random() * 5.2
              : ambientPreset.shape === 'streak'
                ? 1 + Math.random() * 1.3
                : 1.8 + Math.random() * 3.1,
          vx: baseVx,
          vy: baseVy,
          phase: Math.random() * Math.PI * 2,
          color: ambientPreset.colors[Math.floor(Math.random() * ambientPreset.colors.length)],
          alpha: (inStudio ? 0.16 : 0.24) + Math.random() * (inStudio ? 0.28 : 0.44),
        };
      });

      let tick = 0;
      const renderAmbient = () => {
        tick += 0.022;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < items.length; i++) {
          const p = items[i];
          if (!prefersReducedMotion) {
            p.x += p.vx + (ambientPreset.direction !== 'rain' ? Math.sin(tick + p.phase) * 0.24 : 0);
            p.y += p.vy;
            p.phase += 0.02;

            if (p.y < -20) {
              p.y = height + 16;
              p.x = Math.random() * width;
            } else if (p.y > height + 20) {
              p.y = -16;
              p.x = Math.random() * width;
            }
            if (p.x < -20) p.x = width + 16;
            if (p.x > width + 20) p.x = -16;
          }

          const twinkle = 0.6 + 0.4 * Math.sin(p.phase * 1.5);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = p.color;
          if (ambientPreset.glow > 0) {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = ambientPreset.glow;
          }

          if (ambientPreset.shape === 'diamond') {
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.PI / 4);
            const s = p.r * 1.5;
            ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
          } else if (ambientPreset.shape === 'square') {
            const s = p.r * 1.6;
            ctx.fillRect(p.x - s * 0.5, p.y - s * 0.5, s, s);
          } else if (ambientPreset.shape === 'streak') {
            ctx.lineWidth = p.r;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 2.5, p.y + 16);
            ctx.stroke();
          } else if (ambientPreset.shape === 'star') {
            const s = p.r * 2.1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - s);
            ctx.lineTo(p.x + s * 0.3, p.y - s * 0.3);
            ctx.lineTo(p.x + s, p.y);
            ctx.lineTo(p.x + s * 0.3, p.y + s * 0.3);
            ctx.lineTo(p.x, p.y + s);
            ctx.lineTo(p.x - s * 0.3, p.y + s * 0.3);
            ctx.lineTo(p.x - s, p.y);
            ctx.lineTo(p.x - s * 0.3, p.y - s * 0.3);
            ctx.closePath();
            ctx.fill();
          } else if (ambientPreset.shape === 'orb') {
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.4, p.color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // ember / wisp
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        if (!prefersReducedMotion) {
          animId = window.requestAnimationFrame(renderAmbient);
        }
      };

      renderAmbient();
      return () => {
        window.cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
        ro?.disconnect();
      };
    }
  }, [hasOverlay, isChristmas, isNewYear, ambientPreset, inStudio]);

  if (!hasOverlay) return null;

  return (
    <div
      aria-hidden="true"
      className={
        inStudio
          ? 'absolute inset-0 pointer-events-none overflow-hidden z-0 select-none'
          : 'fixed inset-0 pointer-events-none overflow-hidden z-20 select-none'
      }
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {ambientPreset?.rimGradient && !inStudio && (
        <div
          className="absolute inset-x-0 top-0 h-[2.5px] opacity-85"
          style={{ background: ambientPreset.rimGradient }}
        />
      )}

      {isChristmas && !inStudio && (
        <>
          {/* Soft snowy frost rim */}
          <div
            className="absolute inset-x-0 top-0 h-1.5"
            style={{
              background:
                'linear-gradient(90deg, rgba(220,38,38,0.65) 0%, rgba(255,255,255,0.85) 25%, rgba(22,163,74,0.65) 50%, rgba(255,255,255,0.85) 75%, rgba(220,38,38,0.65) 100%)',
            }}
          />
          {/* Textured colorful Christmas ornaments (esferitas) hanging gently at top edges on Home */}
          {CHRISTMAS_ORNAMENTS.map((orn) => (
            <div
              key={orn.id}
              className="hidden sm:flex flex-col items-center absolute top-0"
              style={{ left: orn.left, opacity: 0.88 }}
            >
              <div
                className="w-[1.5px] bg-white/55"
                style={{ height: `${orn.drop}px` }}
              />
              <svg
                width={orn.size}
                height={orn.size + 6}
                viewBox="0 0 28 34"
                className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
              >
                <defs>
                  <radialGradient id={`orn-grad-${orn.id}`} cx="34%" cy="30%" r="68%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                    <stop offset="28%" stopColor={orn.color} stopOpacity="1" />
                    <stop offset="100%" stopColor="#090d12" stopOpacity="0.78" />
                  </radialGradient>
                </defs>
                <rect x="11" y="1" width="6" height="4" rx="1" fill={orn.cap} />
                <circle cx="14" cy="19" r="12" fill={`url(#orn-grad-${orn.id})`} />
                {orn.pattern === 'zigzag' && (
                  <path
                    d="M3.5 19 L7.5 15 L11.5 19 L15.5 15 L19.5 19 L24 15.5"
                    fill="none"
                    stroke={orn.accent}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeOpacity="0.88"
                  />
                )}
                {orn.pattern === 'dots' && (
                  <g fill={orn.accent} fillOpacity="0.9">
                    <circle cx="9" cy="15" r="1.7" />
                    <circle cx="17" cy="14" r="1.5" />
                    <circle cx="13" cy="21" r="1.8" />
                    <circle cx="20" cy="22" r="1.5" />
                    <circle cx="8" cy="24" r="1.3" />
                  </g>
                )}
                {orn.pattern === 'swirl' && (
                  <path
                    d="M5 13 Q14 19 23 13 M4 22 Q14 27 24 21"
                    fill="none"
                    stroke={orn.accent}
                    strokeWidth="1.7"
                    strokeOpacity="0.85"
                  />
                )}
                {orn.pattern === 'star' && (
                  <path
                    d="M14 13l1.6 3.8 4 0.4-3 2.6 1 3.9-3.6-2.1-3.6 2.1 1-3.9-3-2.6 4-0.4z"
                    fill={orn.accent}
                    fillOpacity="0.92"
                  />
                )}
                {orn.pattern === 'lattice' && (
                  <path
                    d="M6 12 L22 26 M22 12 L6 26 M4 19 L24 19"
                    fill="none"
                    stroke={orn.accent}
                    strokeWidth="1.2"
                    strokeOpacity="0.75"
                  />
                )}
              </svg>
            </div>
          ))}
        </>
      )}

      {isNewYear && (
        <>
          {/* Twinkling top string-light strip (Home only so it doesn't cross studio workspace) */}
          {!inStudio && (
            <div className="absolute inset-x-0 top-0 h-5 flex items-start justify-around px-4">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => {
                const bulbColor = NEWYEAR_COLORS[idx % NEWYEAR_COLORS.length];
                return (
                  <span
                    key={idx}
                    className="w-2 h-2.5 rounded-b-full mt-0.5 animate-pulse"
                    style={{
                      backgroundColor: bulbColor,
                      boxShadow: `0 0 10px ${bulbColor}, 0 0 18px ${bulbColor}`,
                      animationDelay: `${(idx % 5) * 0.35}s`,
                    }}
                  />
                );
              })}
            </div>
          )}
          {/* Subtle glowing 2027 nocturnal watermark in background behind paper */}
          <div className="hidden md:flex items-center justify-center absolute bottom-4 right-6 opacity-25">
            <span
              className="text-3xl font-black tracking-[0.22em] text-amber-200"
              style={{
                textShadow:
                  '0 0 18px rgba(253, 224, 71, 0.75), 0 0 36px rgba(56, 189, 248, 0.55)',
              }}
            >
              2027
            </span>
          </div>
        </>
      )}
    </div>
  );
};
