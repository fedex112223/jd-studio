import React, { useEffect, useRef } from 'react';
import { UiGlassMode } from '../utils/uiGlassTheme';
import {
  AMBIENT_THEME_PRESETS,
  type AmbientBurstKind,
  type AmbientParticleShape,
  getThemeParticleShapes,
} from '../utils/themeAmbientEffects';
import { ThemeMiscellaneousOrnaments } from './ThemeMiscellaneousOrnaments';
import { VampyreDarthOverlay } from './VampyreDarthOverlay';
import { CinemaOverlay } from './CinemaOverlay';
import {
  Win7FolderIcon,
  Win7GlobeIcon,
  Win7GreenShieldIcon,
  Win7MediaPlayerIcon,
  Win7OrbFlagIcon,
  Win7SpeakerIcon,
  Win7UsersIcon,
} from './Win7Icons';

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

interface AmbientParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  color: string;
  secondaryColor: string;
  alpha: number;
  shape: AmbientParticleShape;
}

interface ActiveBurst {
  kind: AmbientBurstKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor: string;
  maxRadius: number;
  angle: number;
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

const THEME_EDGE_AURA: Partial<Record<UiGlassMode, string>> = {
  'frutiger-aero':
    'radial-gradient(circle at 14% 14%, rgba(165,243,252,0.22), transparent 40%), radial-gradient(circle at 86% 86%, rgba(74,222,128,0.16), transparent 40%)',
  'win7-aero':
    'radial-gradient(circle at 14% 14%, rgba(59,225,255,0.22), transparent 42%), radial-gradient(circle at 88% 84%, rgba(31,217,154,0.2), transparent 40%)',
  'aqua-gloss-nature':
    'radial-gradient(circle at 14% 12%, rgba(232,255,180,0.22), transparent 42%), radial-gradient(circle at 86% 88%, rgba(34,197,94,0.24), transparent 44%)',
  'vampyre-darth':
    'radial-gradient(circle at 50% 8%, rgba(185,20,40,0.26), transparent 42%), radial-gradient(circle at 10% 92%, rgba(245,158,11,0.18), transparent 36%), radial-gradient(circle at 90% 92%, rgba(155,15,34,0.24), transparent 38%)',
  cinema:
    'radial-gradient(circle at 12% 10%, rgba(246,196,83,0.26), transparent 40%), radial-gradient(circle at 88% 12%, rgba(220,38,38,0.24), transparent 38%), radial-gradient(circle at 50% 96%, rgba(246,196,83,0.2), transparent 40%)',
  'zelda-hyrule': 'radial-gradient(circle at 92% 14%, rgba(250,204,21,0.14), transparent 34%)',
  'cyberpunk-edgerunners': 'radial-gradient(circle at 8% 88%, rgba(6,182,212,0.16), transparent 36%)',
  'jjk-infinity': 'radial-gradient(circle at 88% 18%, rgba(168,85,247,0.16), transparent 36%)',
  'stranger-upside': 'radial-gradient(circle at 12% 86%, rgba(239,68,68,0.16), transparent 36%)',
  'solo-monarch': 'radial-gradient(circle at 88% 84%, rgba(139,92,246,0.16), transparent 36%)',
  'onepiece-sun': 'radial-gradient(circle at 12% 16%, rgba(251,191,36,0.16), transparent 36%)',
  'elden-erdtree': 'radial-gradient(circle at 88% 18%, rgba(245,158,11,0.16), transparent 36%)',
  'arcane-hextech': 'radial-gradient(circle at 12% 85%, rgba(45,212,191,0.16), transparent 36%)',
  'kimetsu-sun': 'radial-gradient(circle at 90% 84%, rgba(244,63,94,0.16), transparent 36%)',
  'persona-phantom': 'radial-gradient(circle at 12% 16%, rgba(220,38,38,0.18), transparent 36%)',
  'dragonball-saiyan': 'radial-gradient(circle at 88% 18%, rgba(250,204,21,0.16), transparent 36%)',
  'hollow-hallownest': 'radial-gradient(circle at 14% 84%, rgba(186,230,253,0.14), transparent 36%)',
  'minecraft-nether': 'radial-gradient(circle at 88% 82%, rgba(217,70,239,0.16), transparent 36%)',
  'aot-scouts': 'radial-gradient(circle at 12% 18%, rgba(34,197,94,0.14), transparent 36%)',
  'spiderverse-glitch': 'radial-gradient(circle at 88% 18%, rgba(34,211,238,0.16), transparent 36%)',
  'naruto-sage': 'radial-gradient(circle at 12% 84%, rgba(249,115,22,0.16), transparent 36%)',
  'witcher-wolf': 'radial-gradient(circle at 88% 82%, rgba(245,158,11,0.14), transparent 36%)',
  'godofwar-ragnarok': 'radial-gradient(circle at 12% 18%, rgba(56,189,248,0.15), transparent 36%)',
  'gotham-knight': 'radial-gradient(circle at 88% 16%, rgba(234,179,8,0.14), transparent 36%)',
  'chainsaw-devil': 'radial-gradient(circle at 14% 84%, rgba(251,146,60,0.16), transparent 36%)',
  'simpsons-springfield': 'radial-gradient(circle at 12% 16%, rgba(250,204,21,0.18), transparent 38%), radial-gradient(circle at 90% 86%, rgba(244,114,182,0.16), transparent 38%)',
  'spongebob-bikinibottom': 'radial-gradient(circle at 14% 86%, rgba(45,212,191,0.18), transparent 40%), radial-gradient(circle at 88% 16%, rgba(253,224,71,0.16), transparent 38%)',
  'adventuretime-ooo': 'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(244,114,182,0.16), transparent 38%)',
  'gravityfalls-mystery': 'radial-gradient(circle at 88% 18%, rgba(234,179,8,0.18), transparent 38%), radial-gradient(circle at 12% 84%, rgba(34,197,94,0.16), transparent 38%)',
  'rickmorty-portal': 'radial-gradient(circle at 12% 16%, rgba(74,222,128,0.2), transparent 40%), radial-gradient(circle at 90% 84%, rgba(34,211,238,0.16), transparent 38%)',
  'ben10-omnitrix': 'radial-gradient(circle at 12% 16%, rgba(34,197,94,0.2), transparent 38%), radial-gradient(circle at 90% 84%, rgba(74,222,128,0.14), transparent 36%)',
  'avatar-elements': 'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(251,146,60,0.18), transparent 38%)',
  'evangelion-eva01': 'radial-gradient(circle at 88% 16%, rgba(168,85,247,0.2), transparent 38%), radial-gradient(circle at 12% 86%, rgba(74,222,128,0.18), transparent 38%)',
  'bleach-bankai': 'radial-gradient(circle at 88% 18%, rgba(239,68,68,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(56,189,248,0.14), transparent 38%)',
  'myhero-plusultra': 'radial-gradient(circle at 12% 16%, rgba(45,212,191,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(239,68,68,0.16), transparent 38%)',
  'jojo-bizarre': 'radial-gradient(circle at 14% 16%, rgba(192,132,252,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(250,204,21,0.18), transparent 38%)',
  'hunter-nen': 'radial-gradient(circle at 12% 84%, rgba(16,185,129,0.18), transparent 38%), radial-gradient(circle at 88% 16%, rgba(96,165,250,0.18), transparent 38%)',
  'deathnote-shinigami': 'radial-gradient(circle at 12% 16%, rgba(220,38,38,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(148,163,184,0.12), transparent 38%)',
  'fma-alchemist': 'radial-gradient(circle at 88% 84%, rgba(251,191,36,0.18), transparent 38%), radial-gradient(circle at 12% 16%, rgba(239,68,68,0.18), transparent 38%)',
  'mob-psycho100': 'radial-gradient(circle at 14% 16%, rgba(232,121,249,0.2), transparent 40%), radial-gradient(circle at 88% 84%, rgba(34,211,238,0.2), transparent 40%)',
  'cowboy-bebop': 'radial-gradient(circle at 14% 16%, rgba(239,68,68,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(249,115,22,0.18), transparent 38%)',
  'mario-mushroom': 'radial-gradient(circle at 12% 16%, rgba(250,204,21,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(239,68,68,0.18), transparent 38%)',
  'sonic-greenhill': 'radial-gradient(circle at 14% 16%, rgba(59,130,246,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(250,204,21,0.18), transparent 38%)',
  'pokemon-pokeball': 'radial-gradient(circle at 12% 16%, rgba(239,68,68,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(250,204,21,0.18), transparent 38%)',
  'undertale-soul': 'radial-gradient(circle at 12% 16%, rgba(239,68,68,0.18), transparent 36%), radial-gradient(circle at 88% 16%, rgba(250,204,21,0.14), transparent 36%)',
  'fnaf-fazbear': 'radial-gradient(circle at 88% 16%, rgba(168,85,247,0.18), transparent 38%), radial-gradient(circle at 12% 84%, rgba(34,211,238,0.14), transparent 38%)',
  'stardew-valley': 'radial-gradient(circle at 12% 84%, rgba(34,197,94,0.18), transparent 38%), radial-gradient(circle at 88% 16%, rgba(245,158,11,0.18), transparent 38%)',
  'halo-spartan': 'radial-gradient(circle at 88% 16%, rgba(56,189,248,0.18), transparent 38%), radial-gradient(circle at 12% 84%, rgba(132,204,22,0.16), transparent 38%)',
  'doom-slayer': 'radial-gradient(circle at 14% 84%, rgba(249,115,22,0.22), transparent 40%), radial-gradient(circle at 88% 16%, rgba(220,38,38,0.2), transparent 38%)',
  'portal-aperture': 'radial-gradient(circle at 10% 35%, rgba(14,165,233,0.2), transparent 36%), radial-gradient(circle at 90% 65%, rgba(249,115,22,0.2), transparent 36%)',
  'starwars-saber': 'radial-gradient(circle at 12% 18%, rgba(56,189,248,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(239,68,68,0.2), transparent 38%)',
  'matrix-code': 'radial-gradient(circle at 14% 16%, rgba(34,197,94,0.2), transparent 40%), radial-gradient(circle at 88% 84%, rgba(74,222,128,0.16), transparent 38%)',
  'backtothefuture-delorean': 'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(249,115,22,0.2), transparent 38%)',
  'jurassic-park': 'radial-gradient(circle at 88% 18%, rgba(245,158,11,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(220,38,38,0.18), transparent 38%)',
  'ghostbusters-ectoplasm': 'radial-gradient(circle at 14% 84%, rgba(74,222,128,0.2), transparent 38%), radial-gradient(circle at 88% 16%, rgba(251,146,60,0.18), transparent 38%)',
  'johnwick-continental': 'radial-gradient(circle at 12% 16%, rgba(234,179,8,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(192,132,252,0.18), transparent 38%)',
  'lotr-onering': 'radial-gradient(circle at 88% 16%, rgba(245,158,11,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(16,185,129,0.16), transparent 38%)',
  'tron-grid': 'radial-gradient(circle at 12% 16%, rgba(34,211,238,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(249,115,22,0.2), transparent 38%)',
  'toy-story': 'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(168,85,247,0.18), transparent 38%)',
  'interstellar-gargantua': 'radial-gradient(circle at 88% 18%, rgba(251,191,36,0.2), transparent 40%), radial-gradient(circle at 12% 84%, rgba(96,165,250,0.16), transparent 38%)',
  'breakingbad-crystal': 'radial-gradient(circle at 12% 16%, rgba(56,189,248,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(250,204,21,0.16), transparent 38%)',
  'squidgame-arena': 'radial-gradient(circle at 14% 16%, rgba(236,72,153,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(20,184,166,0.18), transparent 38%)',
  'mandalorian-beskar': 'radial-gradient(circle at 12% 16%, rgba(203,213,225,0.16), transparent 38%), radial-gradient(circle at 88% 84%, rgba(245,158,11,0.18), transparent 38%)',
  'theboys-vought': 'radial-gradient(circle at 88% 16%, rgba(239,68,68,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(56,189,248,0.18), transparent 38%)',
  'peakyblinders-garrison': 'radial-gradient(circle at 12% 16%, rgba(217,119,6,0.18), transparent 38%), radial-gradient(circle at 88% 84%, rgba(220,38,38,0.16), transparent 38%)',
  'wednesday-nevermore': 'radial-gradient(circle at 88% 16%, rgba(139,92,246,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(226,232,240,0.12), transparent 38%)',
  'fallout-vaulttec': 'radial-gradient(circle at 12% 84%, rgba(34,197,94,0.2), transparent 38%), radial-gradient(circle at 88% 16%, rgba(59,130,246,0.18), transparent 38%)',
  'gta-vicecity': 'radial-gradient(circle at 12% 16%, rgba(244,114,182,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(34,211,238,0.2), transparent 38%)',
  'rdr2-outlaw': 'radial-gradient(circle at 88% 18%, rgba(220,38,38,0.2), transparent 38%), radial-gradient(circle at 12% 84%, rgba(245,158,11,0.18), transparent 38%)',
  'cuphead-inkwell': 'radial-gradient(circle at 12% 16%, rgba(239,68,68,0.2), transparent 38%), radial-gradient(circle at 88% 84%, rgba(251,191,36,0.18), transparent 38%)',
  'kirby-dreamland': 'radial-gradient(circle at 14% 16%, rgba(244,114,182,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(253,224,71,0.2), transparent 38%)',
  'resident-umbrella': 'radial-gradient(circle at 12% 16%, rgba(220,38,38,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(34,197,94,0.16), transparent 38%)',
  'lastofus-fireflies': 'radial-gradient(circle at 14% 84%, rgba(132,204,22,0.18), transparent 38%), radial-gradient(circle at 88% 16%, rgba(250,204,21,0.18), transparent 38%)',
  'pacman-arcade': 'radial-gradient(circle at 12% 16%, rgba(59,130,246,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(250,204,21,0.2), transparent 38%)',
  'metroid-samus': 'radial-gradient(circle at 12% 16%, rgba(249,115,22,0.22), transparent 38%), radial-gradient(circle at 88% 84%, rgba(34,211,238,0.2), transparent 38%)',
};

function drawPolygon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, sides: number, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawAmbientParticle(ctx: CanvasRenderingContext2D, p: AmbientParticle) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  switch (p.shape) {
    case 'donut': {
      const r = Math.max(4.5, p.r * 2.1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2, true);
      ctx.fillStyle = '#f472b6';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.55, -r * 0.3, 2.2, 1.1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(r * 0.25, -r * 0.45, 2.2, 1.1);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-r * 0.1, r * 0.45, 2.2, 1.1);
      break;
    }
    case 'bubble': {
      const r = Math.max(4, p.r * 2.1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.32, r * 0.38, Math.PI * 1.05, Math.PI * 1.65);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }
    case 'hibiscus': {
      const r = Math.max(4.5, p.r * 1.9);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * i) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.65, r * 0.36, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      break;
    }
    case 'coin': {
      const r = Math.max(4, p.r * 1.7);
      const squash = 0.68 + 0.32 * Math.abs(Math.cos(p.phase * 1.4));
      ctx.scale(squash, 1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-1.1, -r * 0.45, 2.2, r * 0.9);
      break;
    }
    case 'ring': {
      const r = Math.max(4.5, p.r * 1.9);
      const squash = 0.6 + 0.4 * Math.abs(Math.cos(p.phase * 1.6));
      ctx.scale(squash, 1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -0.7, 0.7);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      break;
    }
    case 'lightning': {
      const s = Math.max(5, p.r * 2.1);
      ctx.beginPath();
      ctx.moveTo(s * 0.2, -s);
      ctx.lineTo(-s * 0.45, s * 0.05);
      ctx.lineTo(s * 0.05, s * 0.05);
      ctx.lineTo(-s * 0.25, s);
      ctx.lineTo(s * 0.5, -s * 0.1);
      ctx.lineTo(0, -s * 0.1);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'heart': {
      const s = Math.max(4, p.r * 1.75);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.72);
      ctx.bezierCurveTo(-s * 1.15, -s * 0.05, -s * 0.8, -s * 0.95, 0, -s * 0.32);
      ctx.bezierCurveTo(s * 0.8, -s * 0.95, s * 1.15, -s * 0.05, 0, s * 0.72);
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'pokeball': {
      const r = Math.max(4.5, p.r * 1.85);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = p.color === '#ffffff' ? '#ef4444' : p.color;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'portal': {
      const r = Math.max(5, p.r * 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.65, r * 1.15, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.35, r * 0.7, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = p.secondaryColor;
      ctx.stroke();
      break;
    }
    case 'leaf': {
      const s = Math.max(4.5, p.r * 2);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.85, 0, 0, s);
      ctx.quadraticCurveTo(-s * 0.85, 0, 0, -s);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7);
      ctx.lineTo(0, s * 0.75);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      break;
    }
    case 'note': {
      const s = Math.max(4.5, p.r * 1.9);
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(s * 0.25, s * 0.55);
      ctx.lineTo(s * 0.25, -s * 0.85);
      ctx.lineTo(s * 0.9, -s * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-s * 0.05, s * 0.6, s * 0.42, s * 0.3, -0.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hex': {
      const r = Math.max(4.2, p.r * 1.9);
      drawPolygon(ctx, 0, 0, r, 6);
      ctx.fillStyle = p.color;
      ctx.globalAlpha *= 0.32;
      ctx.fill();
      ctx.globalAlpha /= 0.32;
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      break;
    }
    case 'feather': {
      const s = Math.max(5, p.r * 2.2);
      ctx.beginPath();
      ctx.moveTo(-s * 0.8, s * 0.8);
      ctx.quadraticCurveTo(-s * 0.1, -s * 0.6, s * 0.85, -s * 0.85);
      ctx.quadraticCurveTo(s * 0.35, s * 0.2, -s * 0.8, s * 0.8);
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'menacing': {
      const s = Math.max(5, p.r * 2.1);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.45);
      ctx.lineTo(s * 0.45, -s * 0.45);
      ctx.lineTo(s * 0.45, s * 0.45);
      ctx.lineTo(-s * 0.55, s * 0.45);
      ctx.moveTo(s * 0.68, -s * 0.72);
      ctx.lineTo(s * 0.68, -s * 0.45);
      ctx.moveTo(s * 0.92, -s * 0.72);
      ctx.lineTo(s * 0.92, -s * 0.45);
      ctx.stroke();
      break;
    }
    case 'slash': {
      const s = Math.max(5.5, p.r * 2.3);
      ctx.beginPath();
      ctx.moveTo(-s, s * 0.4);
      ctx.quadraticCurveTo(0, -s * 0.7, s, -s * 0.25);
      ctx.quadraticCurveTo(0, -s * 0.22, -s, s * 0.4);
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'runecircle': {
      const r = Math.max(4.8, p.r * 2.1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      drawPolygon(ctx, 0, 0, r * 0.82, 3, -Math.PI / 2);
      ctx.stroke();
      break;
    }
    case 'glitchbar': {
      const w = Math.max(10, p.r * 5.2);
      const h = Math.max(1.8, p.r * 0.7);
      ctx.fillStyle = p.color;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.fillStyle = p.secondaryColor;
      ctx.fillRect(-w * 0.32, h * 0.6, w * 0.64, h * 0.65);
      break;
    }
    case 'cross': {
      const s = Math.max(4.5, p.r * 2);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.22, -s * 0.22);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.22, s * 0.22);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.22, s * 0.22);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.22, -s * 0.22);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'blood': {
      const r = Math.max(2.6, p.r * 1.15);
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.9);
      ctx.bezierCurveTo(r * 1.1, -r * 0.3, r * 1.25, r * 1.1, 0, r * 1.25);
      ctx.bezierCurveTo(-r * 1.25, r * 1.1, -r * 1.1, -r * 0.3, 0, -r * 1.9);
      ctx.closePath();
      const grad = ctx.createRadialGradient(-r * 0.25, r * 0.1, 0, 0, r * 0.2, r * 1.5);
      grad.addColorStop(0, '#ff4d6d');
      grad.addColorStop(0.42, p.color);
      grad.addColorStop(1, '#3c030a');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.fillStyle = 'rgba(255,220,225,0.68)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, r * 0.18, r * 0.22, r * 0.36, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bat': {
      const s = Math.max(5.5, p.r * 2.2);
      const flap = Math.sin(p.phase * 4.5 + p.rot * 2) * s * 0.34;
      ctx.fillStyle = '#090408';
      ctx.strokeStyle = 'rgba(185,20,40,0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.22);
      ctx.quadraticCurveTo(-s * 0.6, -s * 0.72 + flap, -s * 1.15, -s * 0.18 + flap);
      ctx.quadraticCurveTo(-s * 0.62, s * 0.16, -s * 0.28, s * 0.32);
      ctx.lineTo(0, s * 0.12);
      ctx.lineTo(s * 0.28, s * 0.32);
      ctx.quadraticCurveTo(s * 0.62, s * 0.16, s * 1.15, -s * 0.18 + flap);
      ctx.quadraticCurveTo(s * 0.6, -s * 0.72 + flap, 0, -s * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'popcorn': {
      const r = Math.max(2.8, p.r * 1.15);
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(-r * 0.45, -r * 0.1, r * 0.68, 0, Math.PI * 2);
      ctx.arc(r * 0.42, -r * 0.15, r * 0.62, 0, Math.PI * 2);
      ctx.arc(0, -r * 0.55, r * 0.66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'filmframe': {
      const w = Math.max(9, p.r * 3.1);
      const h = w * 0.66;
      ctx.fillStyle = 'rgba(20, 8, 12, 0.85)';
      ctx.strokeStyle = 'rgba(246, 196, 83, 0.72)';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
      ctx.fillStyle = 'rgba(246, 196, 83, 0.6)';
      for (let k = -1; k <= 1; k++) {
        ctx.fillRect(k * (w * 0.3) - 1, -h * 0.44, 2, 1.5);
        ctx.fillRect(k * (w * 0.3) - 1, h * 0.44 - 1.5, 2, 1.5);
      }
      ctx.fillStyle = 'rgba(185, 28, 44, 0.45)';
      ctx.fillRect(-w * 0.34, -h * 0.2, w * 0.68, h * 0.4);
      break;
    }
    case 'diamond': {
      ctx.rotate(Math.PI / 4);
      const s = p.r * 1.5;
      ctx.fillStyle = p.color;
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
      break;
    }
    case 'square': {
      const s = p.r * 1.6;
      ctx.fillStyle = p.color;
      ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
      break;
    }
    case 'streak': {
      ctx.lineWidth = p.r;
      ctx.lineCap = 'round';
      ctx.strokeStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-2.5, 16);
      ctx.stroke();
      break;
    }
    case 'star': {
      const s = p.r * 2.1;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.3, -s * 0.3);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.3, s * 0.3);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.3, s * 0.3);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.3, -s * 0.3);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
    case 'orb': {
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.2);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, p.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawActiveBurst(ctx: CanvasRenderingContext2D, b: ActiveBurst, inStudio: boolean, width: number) {
  const t = Math.min(1, b.life / b.maxLife);
  const fade = Math.sin(t * Math.PI);
  const baseAlpha = (inStudio ? 0.22 : 0.42) * fade;
  if (baseAlpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = baseAlpha;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 14;

  const r = b.maxRadius * (0.28 + t * 0.72);

  switch (b.kind) {
    case 'at-field': {
      drawPolygon(ctx, b.x, b.y, r, 8, Math.PI / 8);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      drawPolygon(ctx, b.x, b.y, r * 0.72, 8, Math.PI / 8);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = b.secondaryColor;
      ctx.stroke();
      break;
    }
    case 'transmutation': {
      ctx.translate(b.x, b.y);
      ctx.rotate(t * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      drawPolygon(ctx, 0, 0, r * 0.88, 3, -Math.PI / 2);
      ctx.strokeStyle = b.secondaryColor;
      ctx.stroke();
      drawPolygon(ctx, 0, 0, r * 0.88, 3, Math.PI / 2);
      ctx.stroke();
      break;
    }
    case 'dual-portals': {
      const p1x = b.x;
      const p2x = b.x2 ?? b.x + 120;
      const p2y = b.y2 ?? b.y;
      ctx.beginPath();
      ctx.ellipse(p1x, b.y, r * 0.42, r * 0.78, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0ea5e9';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(p2x, p2y, r * 0.42, r * 0.78, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#f97316';
      ctx.stroke();
      break;
    }
    case 'portal-vortex': {
      ctx.translate(b.x, b.y);
      ctx.rotate(t * 3);
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (1 - k * 0.25), r * (0.78 - k * 0.18), k * 0.4, 0, Math.PI * 2);
        ctx.lineWidth = 2.2 - k * 0.4;
        ctx.strokeStyle = k % 2 === 0 ? b.color : b.secondaryColor;
        ctx.stroke();
      }
      break;
    }
    case 'getsuga-arc': {
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.9, 0.9);
      ctx.lineWidth = 4.2 * fade;
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6, 0, r * 0.85, -0.7, 0.7);
      ctx.lineWidth = 2 * fade;
      ctx.strokeStyle = b.secondaryColor;
      ctx.stroke();
      break;
    }
    case 'crt-glitch': {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, width, 2.5);
      ctx.fillStyle = b.secondaryColor;
      ctx.fillRect(0, b.y + 8, width, 1.5);
      break;
    }
    case 'shield-hex': {
      drawPolygon(ctx, b.x, b.y, r, 6, 0);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      drawPolygon(ctx, b.x + r * 1.15, b.y + r * 0.6, r * 0.65, 6, 0);
      ctx.strokeStyle = b.secondaryColor;
      ctx.stroke();
      break;
    }
    case 'rainbow-arc': {
      const colors = ['#f472b6', '#fde047', '#4ade80', '#38bdf8'];
      colors.forEach((c, idx) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, Math.max(6, r - idx * 6), Math.PI, Math.PI * 2);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = c;
        ctx.stroke();
      });
      break;
    }
    case 'save-star': {
      const s = r * 0.75;
      ctx.translate(b.x, b.y);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.24, -s * 0.24);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.24, s * 0.24);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.24, s * 0.24);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.24, -s * 0.24);
      ctx.closePath();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 0.58, 0, Math.PI * 2);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = b.secondaryColor;
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export const SeasonalThemeOverlay: React.FC<SeasonalThemeOverlayProps> = ({
  glassMode,
  inStudio = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isChristmas = glassMode === 'christmas';
  const isNewYear = glassMode === 'newyear2027';
  const isFrutigerAero = glassMode === 'frutiger-aero';
  const isWin7Aero = glassMode === 'win7-aero';
  const ambientPreset = AMBIENT_THEME_PRESETS[glassMode];
  const edgeAura = THEME_EDGE_AURA[glassMode];
  const hasOverlay = isChristmas || isNewYear || isFrutigerAero || isWin7Aero || Boolean(ambientPreset);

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

    // Multi-shape & periodic FX engine for all signature & unlockable themes
    if (ambientPreset) {
      const targetCount = inStudio
        ? Math.max(14, Math.round(ambientPreset.count * 0.56))
        : ambientPreset.count;
      const shapePool = getThemeParticleShapes(ambientPreset);

      const items: AmbientParticle[] = Array.from({ length: targetCount }, (_, index) => {
        const shape = shapePool[index % shapePool.length];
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
            ? (shape === 'streak' ? -0.35 : 0)
            : (Math.random() - 0.5) * 0.52 * ambientPreset.speed;

        const color = ambientPreset.colors[Math.floor(Math.random() * ambientPreset.colors.length)];
        const secondaryColor =
          ambientPreset.colors[(Math.floor(Math.random() * ambientPreset.colors.length) + 1) % ambientPreset.colors.length];

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r:
            shape === 'orb'
              ? 2.2 + Math.random() * 5.2
              : shape === 'streak'
                ? 1 + Math.random() * 1.3
                : 1.9 + Math.random() * 3.1,
          vx: baseVx,
          vy: baseVy,
          phase: Math.random() * Math.PI * 2,
          rot:
            shape === 'donut' || shape === 'leaf' || shape === 'feather' || shape === 'slash'
              ? (Math.random() - 0.5) * 0.7
              : 0,
          rotSpeed:
            shape === 'donut' || shape === 'leaf' || shape === 'feather' || shape === 'runecircle'
              ? (Math.random() - 0.5) * 0.015
              : 0,
          color,
          secondaryColor,
          alpha: (inStudio ? 0.17 : 0.26) + Math.random() * (inStudio ? 0.25 : 0.44),
          shape,
        };
      });

      const activeBursts: ActiveBurst[] = [];
      const spawnBurst = () => {
        if (!ambientPreset.burstKind) return;
        const burstPalette =
          ambientPreset.burstColors && ambientPreset.burstColors.length > 0
            ? ambientPreset.burstColors
            : ambientPreset.colors;
        const color = burstPalette[Math.floor(Math.random() * burstPalette.length)];
        const secondaryColor =
          burstPalette[(burstPalette.indexOf(color) + 1) % burstPalette.length] || color;
        const marginX = width * (Math.random() < 0.5 ? 0.08 + Math.random() * 0.18 : 0.74 + Math.random() * 0.18);
        const marginY = height * (0.14 + Math.random() * 0.7);
        activeBursts.push({
          kind: ambientPreset.burstKind,
          x: marginX,
          y: marginY,
          x2: width - marginX,
          y2: height - marginY,
          life: 0,
          maxLife: 76,
          color,
          secondaryColor,
          maxRadius: inStudio ? 34 : 54,
          angle: (Math.random() - 0.5) * 1.4,
        });
      };

      if (ambientPreset.burstKind && !prefersReducedMotion) {
        spawnBurst();
      }

      let tick = 0;
      let frameCount = 0;
      const burstInterval = ambientPreset.burstIntervalFrames ?? 140;

      const renderAmbient = () => {
        tick += 0.022;
        frameCount += 1;
        if (!prefersReducedMotion && ambientPreset.burstKind && frameCount % burstInterval === 0) {
          spawnBurst();
        }
        ctx.clearRect(0, 0, width, height);

        for (let i = activeBursts.length - 1; i >= 0; i--) {
          const b = activeBursts[i];
          b.life += 1;
          if (b.life >= b.maxLife) {
            activeBursts.splice(i, 1);
            continue;
          }
          drawActiveBurst(ctx, b, inStudio, width);
        }

        for (let i = 0; i < items.length; i++) {
          const p = items[i];
          if (!prefersReducedMotion) {
            p.x += p.vx + (ambientPreset.direction !== 'rain' ? Math.sin(tick + p.phase) * 0.24 : 0);
            p.y += p.vy;
            p.phase += 0.02;
            p.rot += p.rotSpeed;

            if (p.y < -22) {
              p.y = height + 18;
              p.x = Math.random() * width;
            } else if (p.y > height + 22) {
              p.y = -18;
              p.x = Math.random() * width;
            }
            if (p.x < -22) p.x = width + 18;
            if (p.x > width + 22) p.x = -18;
          }

          const twinkle = 0.62 + 0.38 * Math.sin(p.phase * 1.5);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          if (ambientPreset.glow > 0) {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = ambientPreset.glow;
          }
          drawAmbientParticle(ctx, p);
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
      {edgeAura && !inStudio && (
        <div className="absolute inset-0 opacity-90" style={{ backgroundImage: edgeAura }} />
      )}

      <canvas ref={canvasRef} className="w-full h-full block" />

      {ambientPreset?.rimGradient && !inStudio && (
        <div
          className="absolute inset-x-0 top-0 h-[3px] opacity-90"
          style={{ background: ambientPreset.rimGradient }}
        />
      )}

      {ambientPreset?.bottomRimGradient && !inStudio && (
        <div
          className="absolute inset-x-0 bottom-0 h-[2.5px] opacity-75"
          style={{ background: ambientPreset.bottomRimGradient }}
        />
      )}

      <ThemeMiscellaneousOrnaments glassMode={glassMode} inStudio={inStudio} />

      {glassMode === 'vampyre-darth' && <VampyreDarthOverlay inStudio={inStudio} />}

      {glassMode === 'cinema' && <CinemaOverlay inStudio={inStudio} />}

      {isChristmas && !inStudio && (
        <>
          <div
            className="absolute inset-x-0 top-0 h-1.5"
            style={{
              background:
                'linear-gradient(90deg, rgba(220,38,38,0.65) 0%, rgba(255,255,255,0.85) 25%, rgba(22,163,74,0.65) 50%, rgba(255,255,255,0.85) 75%, rgba(220,38,38,0.65) 100%)',
            }}
          />
          {CHRISTMAS_ORNAMENTS.map((orn) => (
            <div
              key={orn.id}
              className="hidden sm:flex flex-col items-center absolute top-0"
              style={{ left: orn.left, opacity: 0.88 }}
            >
              <div className="w-[1.5px] bg-white/55" style={{ height: `${orn.drop}px` }} />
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
          {!inStudio && (
            <div className="absolute inset-x-0 top-0 h-5 flex items-start justify-around px-4">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => {
                const bulbColor = NEWYEAR_COLORS[idx % NEWYEAR_COLORS.length];
                return (
                  <span
                    key={idx}
                    className="w-2 h-2.5 rounded-b-full mt-0.5 motion-safe:animate-pulse"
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

      {isFrutigerAero && (
        <div
          data-testid="frutiger-aero-overlay"
          className="absolute inset-0 pointer-events-none overflow-hidden select-none"
        >
          {/* Rocío de gotas sobre el vidrio (Glass Condensation Dew Drops) */}
          <div className="absolute inset-0">
            {(inStudio
              ? [
                  { top: '6%', left: '3%', size: 16, delay: '0s' },
                  { top: '12%', left: '7%', size: 9, delay: '0.7s' },
                  { top: '8%', right: '4%', size: 18, delay: '0.4s' },
                  { top: '15%', right: '8%', size: 10, delay: '1.2s' },
                  { bottom: '18%', left: '4%', size: 13, delay: '0.9s' },
                  { bottom: '20%', right: '5%', size: 14, delay: '1.5s' },
                ]
              : [
                  { top: '7%', left: '3.5%', size: 22, delay: '0s' },
                  { top: '11%', left: '6.5%', size: 11, delay: '0.6s' },
                  { top: '16%', left: '2.5%', size: 15, delay: '1.2s' },
                  { top: '8%', right: '4%', size: 24, delay: '0.3s' },
                  { top: '14%', right: '7.5%', size: 12, delay: '0.9s' },
                  { top: '22%', right: '3%', size: 14, delay: '1.4s' },
                  { bottom: '24%', left: '3%', size: 18, delay: '0.5s' },
                  { bottom: '30%', left: '6.5%', size: 10, delay: '1.7s' },
                  { bottom: '22%', right: '4.5%', size: 20, delay: '1.1s' },
                  { bottom: '28%', right: '8%', size: 11, delay: '0.2s' },
                ]
            ).map((drop, idx) => (
              <div
                key={`aero-dew-${idx}`}
                className="aero-dew-drop"
                style={{
                  position: 'absolute',
                  top: drop.top,
                  bottom: drop.bottom,
                  left: drop.left,
                  right: drop.right,
                  width: `${drop.size}px`,
                  height: `${Math.round(drop.size * 1.12)}px`,
                  animationDelay: drop.delay,
                }}
              />
            ))}
          </div>

          {/* Pecera animada y oleaje líquido inferior (Animated Aquarium Water & Decorative Fish) */}
          <div
            className={`absolute inset-x-0 bottom-0 overflow-hidden ${
              inStudio ? 'h-16 opacity-80' : 'h-28 sm:h-32 opacity-95'
            }`}
          >
            {/* Resplandor interior del agua de pecera */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(34, 211, 238, 0) 0%, rgba(14, 165, 233, 0.16) 44%, rgba(6, 95, 118, 0.38) 100%)',
              }}
            />

            {/* Ola trasera translúcida */}
            <svg
              className="aero-wave-back absolute bottom-0 left-0 w-[200%] h-full"
              viewBox="0 0 1440 120"
              preserveAspectRatio="none"
            >
              <path
                d="M0,46 C180,18 360,74 540,46 C720,18 900,74 1080,46 C1260,18 1350,64 1440,46 L1440,120 L0,120 Z"
                fill="rgba(56, 189, 248, 0.24)"
              />
              <path
                d="M0,46 C180,18 360,74 540,46 C720,18 900,74 1080,46 C1260,18 1350,64 1440,46"
                fill="none"
                stroke="rgba(224, 242, 254, 0.5)"
                strokeWidth="2"
              />
            </svg>

            {/* Ola delantera con brillo líquido y tonalidad menta-turquesa */}
            <svg
              className="aero-wave-front absolute bottom-0 left-0 w-[200%] h-[82%]"
              viewBox="0 0 1440 100"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="aeroTankWaterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.34" />
                  <stop offset="55%" stopColor="#0891b2" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#047857" stopOpacity="0.42" />
                </linearGradient>
              </defs>
              <path
                d="M0,34 C160,64 320,8 480,36 C640,64 800,10 960,36 C1120,62 1280,12 1440,34 L1440,100 L0,100 Z"
                fill="url(#aeroTankWaterGrad)"
              />
              <path
                d="M0,34 C160,64 320,8 480,36 C640,64 800,10 960,36 C1120,62 1280,12 1440,34"
                fill="none"
                stroke="rgba(255, 255, 255, 0.65)"
                strokeWidth="1.8"
              />
            </svg>

            {/* Peces decorativos de pecera Aero nadando suavemente */}
            {[
              {
                id: 'koi-orange',
                dir: 'right' as const,
                bottom: inStudio ? '22%' : '36%',
                width: inStudio ? 38 : 50,
                duration: '22s',
                delay: '-3s',
                body: '#fb923c',
                fin: '#fef08a',
                stripe: '#ffffff',
                eye: '#082f49',
              },
              {
                id: 'tetra-cyan',
                dir: 'left' as const,
                bottom: inStudio ? '40%' : '54%',
                width: inStudio ? 30 : 38,
                duration: '17s',
                delay: '-8s',
                body: '#22d3ee',
                fin: '#a5f3fc',
                stripe: '#0284c7',
                eye: '#082f49',
              },
              {
                id: 'gold-angel',
                dir: 'right' as const,
                bottom: inStudio ? '14%' : '20%',
                width: inStudio ? 32 : 42,
                duration: '26s',
                delay: '-14s',
                body: '#fde047',
                fin: '#f97316',
                stripe: '#ffffff',
                eye: '#0f172a',
              },
              ...(!inStudio
                ? [
                    {
                      id: 'emerald-guppy',
                      dir: 'left' as const,
                      bottom: '26%',
                      width: 34,
                      duration: '19s',
                      delay: '-5s',
                      body: '#34d399',
                      fin: '#67e8f9',
                      stripe: '#ecfeff',
                      eye: '#064e3b',
                    },
                    {
                      id: 'coral-betta',
                      dir: 'right' as const,
                      bottom: '64%',
                      width: 36,
                      duration: '29s',
                      delay: '-11s',
                      body: '#f472b6',
                      fin: '#bae6fd',
                      stripe: '#fdf2f8',
                      eye: '#0f172a',
                    },
                  ]
                : []),
            ].map((fish) => (
              <div
                key={fish.id}
                className={fish.dir === 'right' ? 'aero-fish-swim-right' : 'aero-fish-swim-left'}
                style={{
                  position: 'absolute',
                  bottom: fish.bottom,
                  left: 0,
                  width: `${fish.width}px`,
                  height: `${Math.round(fish.width * 0.58)}px`,
                  animationDuration: fish.duration,
                  animationDelay: fish.delay,
                }}
              >
                <svg
                  viewBox="0 0 64 38"
                  className="w-full h-full drop-shadow-[0_2px_8px_rgba(34,211,238,0.45)]"
                  style={{ transform: fish.dir === 'left' ? 'scaleX(-1)' : undefined }}
                >
                  <defs>
                    <linearGradient id={`fish-grad-${fish.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                      <stop offset="35%" stopColor={fish.body} stopOpacity="0.95" />
                      <stop offset="100%" stopColor={fish.fin} stopOpacity="0.9" />
                    </linearGradient>
                  </defs>
                  {/* Cola en movimiento */}
                  <g className="aero-fish-tail" style={{ transformOrigin: '16px 19px' }}>
                    <path
                      d="M17 19 L3 8 Q8 19 3 30 Z"
                      fill={fish.fin}
                      fillOpacity="0.88"
                    />
                  </g>
                  {/* Aleta dorsal y ventral */}
                  <path d="M27 10 Q36 2 43 11 Z" fill={fish.fin} fillOpacity="0.82" />
                  <path d="M29 26 Q35 34 41 25 Z" fill={fish.fin} fillOpacity="0.78" />
                  {/* Cuerpo cristalino Aero */}
                  <ellipse cx="36" cy="19" rx="19" ry="11" fill={`url(#fish-grad-${fish.id})`} />
                  {/* Franja decorativa + brillo líquido */}
                  <path
                    d="M32 9 Q36 19 32 29"
                    fill="none"
                    stroke={fish.stripe}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeOpacity="0.82"
                  />
                  <ellipse cx="38" cy="14" rx="10" ry="3.2" fill="#ffffff" fillOpacity="0.52" />
                  {/* Ojo */}
                  <circle cx="48" cy="17" r="2.6" fill="#ffffff" />
                  <circle cx="48.6" cy="17" r="1.4" fill={fish.eye} />
                  <circle cx="49" cy="16.2" r="0.5" fill="#ffffff" />
                </svg>
              </div>
            ))}
          </div>
        </div>
      )}

      {isWin7Aero && !inStudio && (
        <div
          data-testid="win7-aero-taskbar"
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 h-10 pointer-events-none select-none z-20 flex items-center justify-between px-2 sm:px-3.5 overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(168, 214, 250, 0.42) 0%, rgba(28, 72, 124, 0.62) 44%, rgba(8, 30, 62, 0.78) 52%, rgba(18, 56, 108, 0.72) 100%)',
            backdropFilter: 'blur(18px) saturate(155%)',
            WebkitBackdropFilter: 'blur(18px) saturate(155%)',
            borderTop: '1px solid rgba(255, 255, 255, 0.78)',
            boxShadow:
              'inset 0 1px 0 rgba(255, 255, 255, 0.56), 0 -4px 20px rgba(2, 14, 34, 0.5)',
          }}
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Iconic Windows 7 Pearl Start Orb */}
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                background:
                  'radial-gradient(circle at 32% 24%, #ffffff 0%, #86d6ff 28%, #1e82d8 64%, #083068 100%)',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                boxShadow:
                  '0 0 12px rgba(56, 189, 248, 0.75), inset 0 2px 3px rgba(255, 255, 255, 0.92)',
              }}
            >
              <Win7OrbFlagIcon className="w-4 h-4" />
            </div>

            {/* Active Windows 7 Aero Glass Pinned Tile (Explorer) */}
            <div
              className="h-8 px-2.5 rounded flex items-center gap-1.5 text-[11px] font-semibold text-white"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(176,222,255,0.28) 46%, rgba(44,128,216,0.34) 52%, rgba(130,204,255,0.26) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.78)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.82), 0 1px 4px rgba(3,18,44,0.4)',
              }}
            >
              <Win7FolderIcon className="w-5 h-5" />
              <span className="hidden xs:inline drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">JD studio</span>
            </div>

            {/* Glossy Aero Taskbar Pinned App Icons */}
            <div
              className="w-9 h-8 rounded flex items-center justify-center"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(20,58,108,0.28) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.36)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            >
              <Win7GlobeIcon className="w-5 h-5" />
            </div>
            <div
              className="hidden sm:flex w-9 h-8 rounded items-center justify-center"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(20,58,108,0.28) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.36)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            >
              <Win7UsersIcon className="w-5 h-5" />
            </div>
            <div
              className="w-9 h-8 rounded flex items-center justify-center"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(20,58,108,0.28) 100%)',
                border: '1px solid rgba(255, 255, 255, 0.36)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.4)',
              }}
            >
              <Win7MediaPlayerIcon className="w-5 h-5" />
            </div>
          </div>

          {/* Windows 7 System Tray & Show Desktop Glass Sliver */}
          <div className="flex items-center gap-2 text-[10px] font-medium text-white/95">
            <div className="hidden xs:flex items-center gap-1.5 opacity-95">
              <Win7GreenShieldIcon className="w-3.5 h-3.5" />
              <Win7SpeakerIcon className="w-3.5 h-3.5" />
            </div>
            <div className="leading-tight text-right text-[10px] tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
              <div>Aero 7</div>
              <div className="text-[9px] text-sky-100/85">JD studio</div>
            </div>
            <span
              className="w-3 h-9 rounded-xs border-l border-white/60 ml-0.5"
              style={{
                background: 'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(168,216,255,0.16) 50%, rgba(255,255,255,0.24) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
