import type { UiGlassMode } from './uiGlassTheme';

export type AmbientParticleShape =
  | 'orb'
  | 'diamond'
  | 'square'
  | 'streak'
  | 'star'
  | 'ember'
  | 'donut'
  | 'bubble'
  | 'hibiscus'
  | 'coin'
  | 'lightning'
  | 'heart'
  | 'pokeball'
  | 'portal'
  | 'leaf'
  | 'note'
  | 'hex'
  | 'feather'
  | 'menacing'
  | 'slash'
  | 'runecircle'
  | 'glitchbar'
  | 'ring'
  | 'cross'
  | 'blood'
  | 'bat'
  | 'popcorn'
  | 'filmframe';

export type AmbientBurstKind =
  | 'donut-sprinkles'
  | 'bubble-stream'
  | 'rainbow-arc'
  | 'cipher-pulse'
  | 'portal-vortex'
  | 'omnitrix-pulse'
  | 'elemental-swirl'
  | 'at-field'
  | 'getsuga-arc'
  | 'ofa-crack'
  | 'stand-aura'
  | 'nen-ring'
  | 'quill-ring'
  | 'transmutation'
  | 'psychic-wave'
  | 'jazz-pulse'
  | 'coin-pop'
  | 'chaos-ring'
  | 'capture-flash'
  | 'save-star'
  | 'crt-glitch'
  | 'firefly-bloom'
  | 'shield-hex'
  | 'argent-surge'
  | 'dual-portals';

export interface AmbientEffectPreset {
  colors: string[];
  shape: AmbientParticleShape;
  /** Optional multi-shape pool so themes render mixed signature shapes simultaneously */
  shapes?: AmbientParticleShape[];
  direction: 'up' | 'down' | 'drift' | 'rain';
  speed: number;
  count: number;
  glow: number;
  rimGradient?: string;
  bottomRimGradient?: string;
  burstKind?: AmbientBurstKind;
  burstColors?: string[];
  /** Milliseconds-equivalent frame interval (at ~60fps) between periodic bursts */
  burstIntervalFrames?: number;
}

export const NEW_25_UNLOCKABLE_THEME_IDS = [
  'simpsons-springfield',
  'spongebob-bikinibottom',
  'adventuretime-ooo',
  'gravityfalls-mystery',
  'rickmorty-portal',
  'ben10-omnitrix',
  'avatar-elements',
  'evangelion-eva01',
  'bleach-bankai',
  'myhero-plusultra',
  'jojo-bizarre',
  'hunter-nen',
  'deathnote-shinigami',
  'fma-alchemist',
  'mob-psycho100',
  'cowboy-bebop',
  'mario-mushroom',
  'sonic-greenhill',
  'pokemon-pokeball',
  'undertale-soul',
  'fnaf-fazbear',
  'stardew-valley',
  'halo-spartan',
  'doom-slayer',
  'portal-aperture',
] as const;

export type New25ThemeId = (typeof NEW_25_UNLOCKABLE_THEME_IDS)[number];

export const BATCH_3_25_THEME_IDS = [
  'starwars-saber',
  'matrix-code',
  'backtothefuture-delorean',
  'jurassic-park',
  'ghostbusters-ectoplasm',
  'johnwick-continental',
  'lotr-onering',
  'tron-grid',
  'toy-story',
  'interstellar-gargantua',
  'breakingbad-crystal',
  'squidgame-arena',
  'mandalorian-beskar',
  'theboys-vought',
  'peakyblinders-garrison',
  'wednesday-nevermore',
  'fallout-vaulttec',
  'gta-vicecity',
  'rdr2-outlaw',
  'cuphead-inkwell',
  'kirby-dreamland',
  'resident-umbrella',
  'lastofus-fireflies',
  'pacman-arcade',
  'metroid-samus',
] as const;

export type Batch3ThemeId = (typeof BATCH_3_25_THEME_IDS)[number];
export type OrnamentSupportedThemeId = New25ThemeId | Batch3ThemeId;

export const AMBIENT_THEME_PRESETS: Partial<Record<UiGlassMode, AmbientEffectPreset>> = {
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
  'frutiger-aero': {
    colors: ['#ffffff', '#e0f2fe', '#67e8f9', '#6ee7b7', '#bae6fd'],
    shape: 'bubble',
    shapes: ['bubble', 'bubble', 'orb'],
    direction: 'up',
    speed: 0.48,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(34,211,238,0.85) 0%, rgba(255,255,255,0.92) 50%, rgba(74,222,128,0.85) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(14,165,233,0.75) 0%, rgba(103,232,249,0.9) 50%, rgba(16,185,129,0.75) 100%)',
  },
  'win7-aero': {
    colors: ['#ffffff', '#a5f3fc', '#6ee7b7', '#93c5fd'],
    shape: 'orb',
    direction: 'up',
    speed: 0.24,
    count: 20,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.78) 0%, rgba(255,255,255,0.94) 50%, rgba(31,217,154,0.78) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(29,78,216,0.72) 0%, rgba(125,211,252,0.9) 50%, rgba(29,78,216,0.72) 100%)',
  },
  'aqua-gloss-nature': {
    colors: ['#f8ffe5', '#dcf586', '#86efac', '#ffffff', '#34d399'],
    shape: 'bubble',
    shapes: ['bubble', 'bubble', 'orb'],
    direction: 'up',
    speed: 0.34,
    count: 26,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(232,255,212,0.92) 0%, rgba(255,255,255,0.96) 48%, rgba(110,231,183,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(21,128,61,0.78) 0%, rgba(190,242,100,0.9) 50%, rgba(22,163,74,0.8) 100%)',
  },
  'vampyre-darth': {
    colors: ['#9b0f22', '#c8102e', '#650614', '#f59e0b', '#d4a359'],
    shape: 'blood',
    shapes: ['blood', 'blood', 'blood', 'ember', 'bat'],
    direction: 'down',
    speed: 0.42,
    count: 28,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(74,5,13,0.92) 0%, rgba(185,20,40,0.92) 32%, rgba(212,163,89,0.78) 50%, rgba(155,15,34,0.92) 72%, rgba(56,4,12,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(212,163,89,0.52) 0%, rgba(139,10,26,0.82) 50%, rgba(212,163,89,0.52) 100%)',
  },
  cinema: {
    colors: ['#fde68a', '#f6c453', '#fff7ed', '#ef4444', '#fbbf24'],
    shape: 'orb',
    shapes: ['orb', 'star', 'popcorn', 'filmframe'],
    direction: 'drift',
    speed: 0.28,
    count: 28,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(127,29,29,0.92) 0%, rgba(246,196,83,0.95) 25%, rgba(254,240,138,0.98) 50%, rgba(246,196,83,0.95) 75%, rgba(127,29,29,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(246,196,83,0.6) 0%, rgba(185,28,44,0.88) 50%, rgba(246,196,83,0.6) 100%)',
  },
  'zelda-hyrule': {
    colors: ['#fde047', '#34d399', '#fef08a', '#10b981'],
    shape: 'diamond',
    direction: 'up',
    speed: 0.48,
    count: 30,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(16,185,129,0.55) 0%, rgba(250,204,21,0.8) 50%, rgba(16,185,129,0.55) 100%)',
  },
  'cyberpunk-edgerunners': {
    colors: ['#facc15', '#06b6d4', '#ec4899', '#fef08a'],
    shape: 'square',
    direction: 'rain',
    speed: 1.4,
    count: 34,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.85) 0%, rgba(6,182,212,0.85) 50%, rgba(236,72,153,0.85) 100%)',
  },
  'jjk-infinity': {
    colors: ['#a855f7', '#38bdf8', '#e9d5ff', '#f472b6'],
    shape: 'orb',
    direction: 'drift',
    speed: 0.45,
    count: 30,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(168,85,247,0.8) 0%, rgba(56,189,248,0.85) 50%, rgba(244,114,182,0.75) 100%)',
  },
  'stranger-upside': {
    colors: ['#fca5a5', '#ef4444', '#e2e8f0', '#b91c1c'],
    shape: 'ember',
    direction: 'drift',
    speed: 0.36,
    count: 38,
    glow: 8,
    rimGradient:
      'linear-gradient(90deg, rgba(153,27,27,0.85) 0%, rgba(239,68,68,0.9) 50%, rgba(153,27,27,0.85) 100%)',
  },
  'solo-monarch': {
    colors: ['#8b5cf6', '#60a5fa', '#c4b5fd', '#a78bfa'],
    shape: 'ember',
    direction: 'up',
    speed: 0.72,
    count: 34,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(124,58,237,0.85) 0%, rgba(96,165,250,0.85) 50%, rgba(139,92,246,0.85) 100%)',
  },
  'onepiece-sun': {
    colors: ['#fef08a', '#fbbf24', '#38bdf8', '#fb923c'],
    shape: 'orb',
    direction: 'up',
    speed: 0.46,
    count: 28,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.8) 0%, rgba(251,191,36,0.85) 50%, rgba(14,165,233,0.8) 100%)',
  },
  'elden-erdtree': {
    colors: ['#fde047', '#f59e0b', '#fef3c7', '#fbbf24'],
    shape: 'ember',
    direction: 'down',
    speed: 0.56,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(217,119,6,0.75) 0%, rgba(253,224,71,0.9) 50%, rgba(217,119,6,0.75) 100%)',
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
    rimGradient:
      'linear-gradient(90deg, rgba(20,184,166,0.8) 0%, rgba(244,63,94,0.85) 55%, rgba(251,146,60,0.85) 100%)',
  },
  'persona-phantom': {
    colors: ['#ffffff', '#ef4444', '#fca5a5', '#dc2626'],
    shape: 'star',
    direction: 'drift',
    speed: 0.62,
    count: 28,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.95) 0%, rgba(255,255,255,0.9) 50%, rgba(220,38,38,0.95) 100%)',
  },
  'dragonball-saiyan': {
    colors: ['#facc15', '#38bdf8', '#fef08a', '#ffffff'],
    shape: 'ember',
    direction: 'up',
    speed: 1.05,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.85) 0%, rgba(250,204,21,0.95) 50%, rgba(56,189,248,0.85) 100%)',
  },
  'hollow-hallownest': {
    colors: ['#f8fafc', '#bae6fd', '#cbd5e1', '#e2e8f0'],
    shape: 'orb',
    direction: 'drift',
    speed: 0.28,
    count: 32,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(148,163,184,0.45) 0%, rgba(248,250,252,0.85) 50%, rgba(148,163,184,0.45) 100%)',
  },
  'minecraft-nether': {
    colors: ['#e879f9', '#c026d3', '#fb923c', '#f0abfc'],
    shape: 'square',
    direction: 'up',
    speed: 0.65,
    count: 34,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(168,85,247,0.85) 0%, rgba(232,121,249,0.9) 50%, rgba(251,146,60,0.85) 100%)',
  },
  'aot-scouts': {
    colors: ['#4ade80', '#fde68a', '#fb923c', '#e2e8f0'],
    shape: 'ember',
    direction: 'drift',
    speed: 0.64,
    count: 28,
    glow: 9,
    rimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.75) 0%, rgba(212,163,115,0.85) 50%, rgba(248,250,252,0.75) 100%)',
  },
  'spiderverse-glitch': {
    colors: ['#22d3ee', '#f43f5e', '#facc15', '#ffffff'],
    shape: 'square',
    direction: 'drift',
    speed: 0.85,
    count: 34,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(244,63,94,0.9) 0%, rgba(250,204,21,0.85) 50%, rgba(34,211,238,0.9) 100%)',
  },
  'naruto-sage': {
    colors: ['#fb923c', '#f97316', '#fde047', '#ef4444'],
    shape: 'ember',
    direction: 'up',
    speed: 0.82,
    count: 34,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.9) 0%, rgba(254,240,138,0.85) 50%, rgba(220,38,38,0.85) 100%)',
  },
  'witcher-wolf': {
    colors: ['#fbbf24', '#f59e0b', '#e2e8f0', '#fb923c'],
    shape: 'ember',
    direction: 'up',
    speed: 0.52,
    count: 28,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(148,163,184,0.65) 0%, rgba(245,158,11,0.85) 50%, rgba(148,163,184,0.65) 100%)',
  },
  'godofwar-ragnarok': {
    colors: ['#38bdf8', '#bae6fd', '#f97316', '#fde047'],
    shape: 'diamond',
    direction: 'drift',
    speed: 0.58,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.88) 0%, rgba(248,250,252,0.75) 50%, rgba(249,115,22,0.88) 100%)',
  },
  'gotham-knight': {
    colors: ['#94a3b8', '#cbd5e1', '#facc15', '#64748b'],
    shape: 'streak',
    direction: 'rain',
    speed: 2.2,
    count: 38,
    glow: 6,
    rimGradient:
      'linear-gradient(90deg, rgba(30,41,59,0.8) 0%, rgba(234,179,8,0.82) 50%, rgba(30,41,59,0.8) 100%)',
  },
  'chainsaw-devil': {
    colors: ['#fb923c', '#ef4444', '#fde047', '#ffffff'],
    shape: 'ember',
    direction: 'up',
    speed: 0.96,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.9) 0%, rgba(251,146,60,0.95) 50%, rgba(220,38,38,0.9) 100%)',
  },

  // === UPGRADED 25 UNLOCKABLE ANIME, SERIES & VIDEO GAME THEMES ===
  'simpsons-springfield': {
    colors: ['#facc15', '#f472b6', '#ffffff', '#38bdf8'],
    shape: 'donut',
    shapes: ['donut', 'donut', 'star', 'orb'],
    direction: 'drift',
    speed: 0.46,
    count: 34,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.9) 0%, rgba(250,204,21,0.95) 36%, rgba(244,114,182,0.94) 68%, rgba(56,189,248,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.7) 0%, rgba(244,114,182,0.75) 50%, rgba(56,189,248,0.7) 100%)',
    burstKind: 'donut-sprinkles',
    burstColors: ['#f472b6', '#facc15', '#38bdf8', '#ffffff', '#4ade80'],
    burstIntervalFrames: 135,
  },
  'spongebob-bikinibottom': {
    colors: ['#bae6fd', '#2dd4bf', '#fde047', '#f472b6'],
    shape: 'bubble',
    shapes: ['bubble', 'bubble', 'hibiscus', 'orb'],
    direction: 'up',
    speed: 0.68,
    count: 40,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(45,212,191,0.92) 0%, rgba(253,224,71,0.92) 45%, rgba(244,114,182,0.88) 75%, rgba(56,189,248,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(253,224,71,0.65) 0%, rgba(45,212,191,0.72) 50%, rgba(56,189,248,0.68) 100%)',
    burstKind: 'bubble-stream',
    burstColors: ['#bae6fd', '#2dd4bf', '#f472b6', '#fde047'],
    burstIntervalFrames: 125,
  },
  'adventuretime-ooo': {
    colors: ['#38bdf8', '#f472b6', '#fde047', '#a78bfa'],
    shape: 'star',
    shapes: ['star', 'heart', 'coin', 'orb'],
    direction: 'drift',
    speed: 0.54,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, #f472b6 0%, #fb923c 25%, #fde047 50%, #4ade80 75%, #38bdf8 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.72) 0%, rgba(253,224,71,0.72) 50%, rgba(244,114,182,0.72) 100%)',
    burstKind: 'rainbow-arc',
    burstColors: ['#f472b6', '#fde047', '#4ade80', '#38bdf8', '#a78bfa'],
    burstIntervalFrames: 145,
  },
  'gravityfalls-mystery': {
    colors: ['#eab308', '#4ade80', '#fef08a', '#22c55e'],
    shape: 'runecircle',
    shapes: ['runecircle', 'diamond', 'star', 'orb'],
    direction: 'drift',
    speed: 0.38,
    count: 34,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.86) 0%, rgba(234,179,8,0.95) 50%, rgba(34,197,94,0.86) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(234,179,8,0.7) 0%, rgba(74,222,128,0.72) 50%, rgba(234,179,8,0.7) 100%)',
    burstKind: 'cipher-pulse',
    burstColors: ['#fde047', '#eab308', '#4ade80'],
    burstIntervalFrames: 155,
  },
  'rickmorty-portal': {
    colors: ['#4ade80', '#a3e635', '#22d3ee', '#ecfccb'],
    shape: 'portal',
    shapes: ['portal', 'orb', 'glitchbar', 'bubble'],
    direction: 'up',
    speed: 0.74,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.95) 0%, rgba(163,230,53,0.95) 45%, rgba(34,211,238,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(163,230,53,0.75) 0%, rgba(34,197,94,0.8) 50%, rgba(34,211,238,0.7) 100%)',
    burstKind: 'portal-vortex',
    burstColors: ['#4ade80', '#a3e635', '#ecfccb', '#22d3ee'],
    burstIntervalFrames: 130,
  },
  'ben10-omnitrix': {
    colors: ['#22c55e', '#4ade80', '#e2e8f0', '#bbf7d0'],
    shape: 'hex',
    shapes: ['hex', 'diamond', 'lightning', 'orb'],
    direction: 'up',
    speed: 0.64,
    count: 34,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.92) 0%, rgba(226,232,240,0.85) 50%, rgba(34,197,94,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(74,222,128,0.75) 0%, rgba(22,163,74,0.8) 50%, rgba(74,222,128,0.75) 100%)',
    burstKind: 'omnitrix-pulse',
    burstColors: ['#22c55e', '#4ade80', '#bbf7d0', '#ffffff'],
    burstIntervalFrames: 140,
  },
  'avatar-elements': {
    colors: ['#38bdf8', '#fb923c', '#4ade80', '#e0f2fe'],
    shape: 'orb',
    shapes: ['orb', 'leaf', 'ember', 'bubble'],
    direction: 'drift',
    speed: 0.58,
    count: 38,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.92) 0%, rgba(74,222,128,0.86) 35%, rgba(251,146,60,0.92) 70%, rgba(224,242,254,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.72) 0%, rgba(251,146,60,0.72) 50%, rgba(74,222,128,0.72) 100%)',
    burstKind: 'elemental-swirl',
    burstColors: ['#38bdf8', '#fb923c', '#4ade80', '#e0f2fe'],
    burstIntervalFrames: 145,
  },
  'evangelion-eva01': {
    colors: ['#a855f7', '#4ade80', '#f59e0b', '#e9d5ff'],
    shape: 'hex',
    shapes: ['hex', 'glitchbar', 'diamond', 'cross'],
    direction: 'up',
    speed: 0.68,
    count: 36,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(168,85,247,0.94) 0%, rgba(74,222,128,0.94) 50%, rgba(245,158,11,0.92) 100%)',
    bottomRimGradient:
      'repeating-linear-gradient(-45deg, rgba(245,158,11,0.85) 0 10px, rgba(24,10,36,0.9) 10px 20px)',
    burstKind: 'at-field',
    burstColors: ['#f59e0b', '#4ade80', '#a855f7', '#fef08a'],
    burstIntervalFrames: 135,
  },
  'bleach-bankai': {
    colors: ['#ef4444', '#38bdf8', '#fca5a5', '#ffffff'],
    shape: 'slash',
    shapes: ['slash', 'streak', 'ember', 'cross'],
    direction: 'rain',
    speed: 1.45,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.95) 0%, rgba(56,189,248,0.9) 50%, rgba(220,38,38,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.76) 0%, rgba(56,189,248,0.72) 50%, rgba(239,68,68,0.76) 100%)',
    burstKind: 'getsuga-arc',
    burstColors: ['#ef4444', '#38bdf8', '#ffffff', '#fca5a5'],
    burstIntervalFrames: 125,
  },
  'myhero-plusultra': {
    colors: ['#2dd4bf', '#ef4444', '#facc15', '#99f6e4'],
    shape: 'lightning',
    shapes: ['lightning', 'star', 'ember', 'cross'],
    direction: 'up',
    speed: 0.9,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(45,212,191,0.95) 0%, rgba(250,204,21,0.94) 50%, rgba(239,68,68,0.94) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(45,212,191,0.76) 0%, rgba(250,204,21,0.76) 50%, rgba(239,68,68,0.76) 100%)',
    burstKind: 'ofa-crack',
    burstColors: ['#2dd4bf', '#99f6e4', '#facc15', '#ef4444'],
    burstIntervalFrames: 120,
  },
  'jojo-bizarre': {
    colors: ['#c084fc', '#facc15', '#ec4899', '#fef08a'],
    shape: 'menacing',
    shapes: ['menacing', 'star', 'cross', 'heart'],
    direction: 'up',
    speed: 0.64,
    count: 36,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(192,132,252,0.94) 0%, rgba(250,204,21,0.95) 50%, rgba(236,72,153,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.78) 0%, rgba(192,132,252,0.78) 50%, rgba(236,72,153,0.78) 100%)',
    burstKind: 'stand-aura',
    burstColors: ['#c084fc', '#facc15', '#ec4899', '#fef08a'],
    burstIntervalFrames: 135,
  },
  'hunter-nen': {
    colors: ['#10b981', '#60a5fa', '#a7f3d0', '#fde047'],
    shape: 'diamond',
    shapes: ['diamond', 'orb', 'lightning', 'cross'],
    direction: 'up',
    speed: 0.7,
    count: 36,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(16,185,129,0.94) 0%, rgba(96,165,250,0.92) 50%, rgba(253,224,71,0.85) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(16,185,129,0.72) 0%, rgba(96,165,250,0.74) 50%, rgba(16,185,129,0.72) 100%)',
    burstKind: 'nen-ring',
    burstColors: ['#10b981', '#60a5fa', '#a7f3d0', '#fde047'],
    burstIntervalFrames: 135,
  },
  'deathnote-shinigami': {
    colors: ['#dc2626', '#94a3b8', '#fca5a5', '#e2e8f0'],
    shape: 'feather',
    shapes: ['feather', 'ember', 'cross', 'orb'],
    direction: 'down',
    speed: 0.46,
    count: 32,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(148,163,184,0.7) 0%, rgba(220,38,38,0.95) 50%, rgba(148,163,184,0.7) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.7) 0%, rgba(148,163,184,0.5) 50%, rgba(220,38,38,0.7) 100%)',
    burstKind: 'quill-ring',
    burstColors: ['#dc2626', '#fca5a5', '#cbd5e1'],
    burstIntervalFrames: 155,
  },
  'fma-alchemist': {
    colors: ['#fbbf24', '#ef4444', '#38bdf8', '#fde047'],
    shape: 'runecircle',
    shapes: ['runecircle', 'lightning', 'diamond', 'ember'],
    direction: 'up',
    speed: 0.62,
    count: 36,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.94) 0%, rgba(251,191,36,0.95) 50%, rgba(56,189,248,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(251,191,36,0.76) 0%, rgba(239,68,68,0.76) 50%, rgba(56,189,248,0.72) 100%)',
    burstKind: 'transmutation',
    burstColors: ['#38bdf8', '#fbbf24', '#ef4444', '#fef08a'],
    burstIntervalFrames: 135,
  },
  'mob-psycho100': {
    colors: ['#e879f9', '#22d3ee', '#facc15', '#c084fc'],
    shape: 'orb',
    shapes: ['orb', 'lightning', 'cross', 'glitchbar'],
    direction: 'drift',
    speed: 0.86,
    count: 42,
    glow: 15,
    rimGradient:
      'linear-gradient(90deg, rgba(232,121,249,0.95) 0%, rgba(34,211,238,0.95) 50%, rgba(250,204,21,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,211,238,0.78) 0%, rgba(232,121,249,0.82) 50%, rgba(250,204,21,0.72) 100%)',
    burstKind: 'psychic-wave',
    burstColors: ['#e879f9', '#22d3ee', '#facc15', '#ffffff'],
    burstIntervalFrames: 120,
  },
  'cowboy-bebop': {
    colors: ['#f97316', '#ef4444', '#fde68a', '#38bdf8'],
    shape: 'note',
    shapes: ['note', 'star', 'streak', 'orb'],
    direction: 'drift',
    speed: 0.5,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.92) 0%, rgba(249,115,22,0.94) 50%, rgba(253,230,138,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.76) 0%, rgba(239,68,68,0.76) 50%, rgba(56,189,248,0.68) 100%)',
    burstKind: 'jazz-pulse',
    burstColors: ['#f97316', '#fde68a', '#ef4444', '#38bdf8'],
    burstIntervalFrames: 145,
  },
  'mario-mushroom': {
    colors: ['#ef4444', '#facc15', '#38bdf8', '#22c55e'],
    shape: 'coin',
    shapes: ['coin', 'star', 'square', 'orb'],
    direction: 'up',
    speed: 0.62,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.94) 0%, rgba(250,204,21,0.95) 40%, rgba(34,197,94,0.9) 75%, rgba(56,189,248,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.78) 0%, rgba(250,204,21,0.76) 50%, rgba(239,68,68,0.76) 100%)',
    burstKind: 'coin-pop',
    burstColors: ['#facc15', '#fef08a', '#ef4444', '#4ade80'],
    burstIntervalFrames: 130,
  },
  'sonic-greenhill': {
    colors: ['#3b82f6', '#facc15', '#22d3ee', '#4ade80'],
    shape: 'ring',
    shapes: ['ring', 'streak', 'lightning', 'diamond'],
    direction: 'drift',
    speed: 1.68,
    count: 38,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(59,130,246,0.95) 0%, rgba(250,204,21,0.95) 50%, rgba(34,211,238,0.94) 100%)',
    bottomRimGradient:
      'repeating-linear-gradient(90deg, rgba(34,197,94,0.72) 0 14px, rgba(161,98,7,0.72) 14px 28px)',
    burstKind: 'chaos-ring',
    burstColors: ['#facc15', '#3b82f6', '#22d3ee', '#4ade80'],
    burstIntervalFrames: 120,
  },
  'pokemon-pokeball': {
    colors: ['#ef4444', '#facc15', '#ffffff', '#38bdf8'],
    shape: 'pokeball',
    shapes: ['pokeball', 'lightning', 'star', 'orb'],
    direction: 'up',
    speed: 0.58,
    count: 36,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.94) 0%, rgba(255,255,255,0.92) 50%, rgba(250,204,21,0.94) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.75) 0%, rgba(250,204,21,0.76) 50%, rgba(56,189,248,0.72) 100%)',
    burstKind: 'capture-flash',
    burstColors: ['#ef4444', '#ffffff', '#facc15', '#38bdf8'],
    burstIntervalFrames: 135,
  },
  'undertale-soul': {
    colors: ['#ef4444', '#ffffff', '#facc15', '#fca5a5'],
    shape: 'heart',
    shapes: ['heart', 'cross', 'square', 'star'],
    direction: 'up',
    speed: 0.46,
    count: 32,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(255,255,255,0.95) 0%, rgba(239,68,68,0.96) 50%, rgba(255,255,255,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(255,255,255,0.85) 0%, rgba(250,204,21,0.82) 50%, rgba(255,255,255,0.85) 100%)',
    burstKind: 'save-star',
    burstColors: ['#facc15', '#fef08a', '#ef4444', '#ffffff'],
    burstIntervalFrames: 145,
  },
  'fnaf-fazbear': {
    colors: ['#a855f7', '#22d3ee', '#e2e8f0', '#ef4444'],
    shape: 'glitchbar',
    shapes: ['glitchbar', 'square', 'star', 'orb'],
    direction: 'rain',
    speed: 1.28,
    count: 36,
    glow: 10,
    rimGradient:
      'linear-gradient(90deg, rgba(168,85,247,0.92) 0%, rgba(34,211,238,0.9) 50%, rgba(239,68,68,0.85) 100%)',
    bottomRimGradient:
      'repeating-linear-gradient(90deg, rgba(168,85,247,0.72) 0 12px, rgba(15,10,26,0.9) 12px 24px)',
    burstKind: 'crt-glitch',
    burstColors: ['#22d3ee', '#a855f7', '#ef4444', '#e2e8f0'],
    burstIntervalFrames: 120,
  },
  'stardew-valley': {
    colors: ['#fde047', '#4ade80', '#f59e0b', '#c084fc'],
    shape: 'leaf',
    shapes: ['leaf', 'orb', 'star', 'orb'],
    direction: 'drift',
    speed: 0.36,
    count: 38,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.9) 0%, rgba(253,224,71,0.92) 50%, rgba(245,158,11,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.7) 0%, rgba(245,158,11,0.72) 50%, rgba(192,132,252,0.68) 100%)',
    burstKind: 'firefly-bloom',
    burstColors: ['#fde047', '#4ade80', '#f59e0b', '#e9d5ff'],
    burstIntervalFrames: 140,
  },
  'halo-spartan': {
    colors: ['#84cc16', '#38bdf8', '#fde047', '#bae6fd'],
    shape: 'hex',
    shapes: ['hex', 'diamond', 'orb', 'streak'],
    direction: 'up',
    speed: 0.56,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(132,204,22,0.9) 0%, rgba(56,189,248,0.94) 50%, rgba(234,179,8,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.72) 0%, rgba(132,204,22,0.74) 50%, rgba(56,189,248,0.72) 100%)',
    burstKind: 'shield-hex',
    burstColors: ['#38bdf8', '#bae6fd', '#84cc16', '#fde047'],
    burstIntervalFrames: 140,
  },
  'doom-slayer': {
    colors: ['#f97316', '#dc2626', '#fde047', '#fb923c'],
    shape: 'ember',
    shapes: ['ember', 'slash', 'diamond', 'streak'],
    direction: 'up',
    speed: 1.04,
    count: 42,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.96) 0%, rgba(249,115,22,0.96) 50%, rgba(220,38,38,0.96) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.82) 0%, rgba(220,38,38,0.86) 50%, rgba(249,115,22,0.82) 100%)',
    burstKind: 'argent-surge',
    burstColors: ['#f97316', '#dc2626', '#fde047', '#ffffff'],
    burstIntervalFrames: 120,
  },
  'portal-aperture': {
    colors: ['#0ea5e9', '#f97316', '#bae6fd', '#fed7aa'],
    shape: 'portal',
    shapes: ['portal', 'square', 'orb', 'cross'],
    direction: 'drift',
    speed: 0.64,
    count: 36,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(14,165,233,0.95) 0%, rgba(248,250,252,0.8) 50%, rgba(249,115,22,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.78) 0%, rgba(226,232,240,0.55) 50%, rgba(14,165,233,0.78) 100%)',
    burstKind: 'dual-portals',
    burstColors: ['#0ea5e9', '#f97316', '#bae6fd', '#fed7aa'],
    burstIntervalFrames: 130,
  },
  'starwars-saber': {
    colors: ['#38bdf8', '#ef4444', '#e2e8f0', '#60a5fa'],
    shape: 'slash',
    shapes: ['slash', 'streak', 'star', 'orb'],
    direction: 'drift',
    speed: 0.9,
    count: 40,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.95) 0%, rgba(255,255,255,0.85) 50%, rgba(239,68,68,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.78) 0%, rgba(56,189,248,0.82) 100%)',
    burstKind: 'getsuga-arc',
    burstColors: ['#38bdf8', '#ef4444', '#ffffff'],
    burstIntervalFrames: 125,
  },
  'matrix-code': {
    colors: ['#22c55e', '#4ade80', '#bbf7d0', '#16a34a'],
    shape: 'streak',
    shapes: ['streak', 'square', 'glitchbar', 'cross'],
    direction: 'rain',
    speed: 0.96,
    count: 46,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(22,163,74,0.9) 0%, rgba(74,222,128,0.98) 50%, rgba(22,163,74,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.72) 0%, rgba(187,247,208,0.75) 50%, rgba(34,197,94,0.72) 100%)',
    burstKind: 'crt-glitch',
    burstColors: ['#22c55e', '#bbf7d0', '#4ade80'],
    burstIntervalFrames: 115,
  },
  'backtothefuture-delorean': {
    colors: ['#38bdf8', '#f97316', '#facc15', '#bae6fd'],
    shape: 'lightning',
    shapes: ['lightning', 'streak', 'ember', 'orb'],
    direction: 'drift',
    speed: 1.05,
    count: 40,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.95) 0%, rgba(250,204,21,0.95) 50%, rgba(249,115,22,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.8) 0%, rgba(56,189,248,0.82) 100%)',
    burstKind: 'ofa-crack',
    burstColors: ['#38bdf8', '#f97316', '#facc15'],
    burstIntervalFrames: 120,
  },
  'jurassic-park': {
    colors: ['#f59e0b', '#dc2626', '#4ade80', '#fde047'],
    shape: 'leaf',
    shapes: ['leaf', 'ember', 'orb', 'diamond'],
    direction: 'drift',
    speed: 0.44,
    count: 34,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.92) 0%, rgba(245,158,11,0.95) 50%, rgba(22,163,74,0.85) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(245,158,11,0.75) 0%, rgba(220,38,38,0.75) 100%)',
    burstKind: 'firefly-bloom',
    burstColors: ['#f59e0b', '#dc2626', '#fde047'],
    burstIntervalFrames: 140,
  },
  'ghostbusters-ectoplasm': {
    colors: ['#4ade80', '#fb923c', '#22c55e', '#fde047'],
    shape: 'orb',
    shapes: ['orb', 'bubble', 'lightning', 'ring'],
    direction: 'up',
    speed: 0.56,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(74,222,128,0.92) 0%, rgba(239,68,68,0.9) 50%, rgba(251,146,60,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(251,146,60,0.76) 0%, rgba(74,222,128,0.8) 100%)',
    burstKind: 'portal-vortex',
    burstColors: ['#4ade80', '#fb923c', '#ef4444'],
    burstIntervalFrames: 135,
  },
  'johnwick-continental': {
    colors: ['#eab308', '#c084fc', '#fde047', '#f472b6'],
    shape: 'coin',
    shapes: ['coin', 'diamond', 'streak', 'orb'],
    direction: 'down',
    speed: 0.52,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(234,179,8,0.92) 0%, rgba(192,132,252,0.92) 50%, rgba(234,179,8,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(192,132,252,0.76) 0%, rgba(234,179,8,0.78) 100%)',
    burstKind: 'coin-pop',
    burstColors: ['#eab308', '#c084fc', '#fef08a'],
    burstIntervalFrames: 135,
  },
  'lotr-onering': {
    colors: ['#f59e0b', '#fde047', '#10b981', '#fb923c'],
    shape: 'ember',
    shapes: ['ember', 'ring', 'runecircle', 'leaf'],
    direction: 'up',
    speed: 0.44,
    count: 36,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(16,185,129,0.86) 0%, rgba(245,158,11,0.96) 50%, rgba(253,224,71,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(245,158,11,0.78) 0%, rgba(16,185,129,0.72) 100%)',
    burstKind: 'transmutation',
    burstColors: ['#f59e0b', '#fde047', '#10b981'],
    burstIntervalFrames: 145,
  },
  'tron-grid': {
    colors: ['#22d3ee', '#f97316', '#bae6fd', '#38bdf8'],
    shape: 'hex',
    shapes: ['hex', 'ring', 'streak', 'diamond'],
    direction: 'drift',
    speed: 0.88,
    count: 40,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(34,211,238,0.96) 0%, rgba(248,250,252,0.8) 50%, rgba(249,115,22,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.8) 0%, rgba(34,211,238,0.84) 100%)',
    burstKind: 'shield-hex',
    burstColors: ['#22d3ee', '#f97316', '#ffffff'],
    burstIntervalFrames: 125,
  },
  'toy-story': {
    colors: ['#38bdf8', '#a855f7', '#84cc16', '#facc15'],
    shape: 'star',
    shapes: ['star', 'orb', 'diamond', 'cross'],
    direction: 'up',
    speed: 0.48,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.92) 0%, rgba(250,204,21,0.92) 50%, rgba(168,85,247,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(132,204,22,0.75) 0%, rgba(56,189,248,0.78) 100%)',
    burstKind: 'rainbow-arc',
    burstColors: ['#38bdf8', '#a855f7', '#84cc16', '#facc15'],
    burstIntervalFrames: 140,
  },
  'interstellar-gargantua': {
    colors: ['#fbbf24', '#60a5fa', '#fef3c7', '#f59e0b'],
    shape: 'orb',
    shapes: ['orb', 'ring', 'star', 'streak'],
    direction: 'drift',
    speed: 0.34,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(96,165,250,0.86) 0%, rgba(251,191,36,0.96) 50%, rgba(96,165,250,0.86) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(251,191,36,0.78) 0%, rgba(96,165,250,0.74) 100%)',
    burstKind: 'portal-vortex',
    burstColors: ['#fbbf24', '#fef3c7', '#60a5fa'],
    burstIntervalFrames: 150,
  },
  'breakingbad-crystal': {
    colors: ['#38bdf8', '#facc15', '#7dd3fc', '#4ade80'],
    shape: 'diamond',
    shapes: ['diamond', 'hex', 'orb', 'square'],
    direction: 'up',
    speed: 0.46,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.95) 0%, rgba(250,204,21,0.92) 50%, rgba(34,197,94,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.76) 0%, rgba(56,189,248,0.8) 100%)',
    burstKind: 'shield-hex',
    burstColors: ['#38bdf8', '#facc15', '#bae6fd'],
    burstIntervalFrames: 135,
  },
  'squidgame-arena': {
    colors: ['#ec4899', '#14b8a6', '#f8fafc', '#f472b6'],
    shape: 'ring',
    shapes: ['ring', 'square', 'diamond', 'cross'],
    direction: 'drift',
    speed: 0.56,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(236,72,153,0.95) 0%, rgba(248,250,252,0.8) 50%, rgba(20,184,166,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(20,184,166,0.8) 0%, rgba(236,72,153,0.82) 100%)',
    burstKind: 'at-field',
    burstColors: ['#ec4899', '#14b8a6', '#ffffff'],
    burstIntervalFrames: 135,
  },
  'mandalorian-beskar': {
    colors: ['#cbd5e1', '#f59e0b', '#94a3b8', '#fde047'],
    shape: 'diamond',
    shapes: ['diamond', 'ember', 'streak', 'hex'],
    direction: 'up',
    speed: 0.48,
    count: 32,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(203,213,225,0.92) 0%, rgba(245,158,11,0.92) 50%, rgba(203,213,225,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(245,158,11,0.75) 0%, rgba(203,213,225,0.78) 100%)',
    burstKind: 'shield-hex',
    burstColors: ['#cbd5e1', '#f59e0b', '#ffffff'],
    burstIntervalFrames: 145,
  },
  'theboys-vought': {
    colors: ['#ef4444', '#38bdf8', '#facc15', '#ffffff'],
    shape: 'lightning',
    shapes: ['lightning', 'streak', 'star', 'orb'],
    direction: 'up',
    speed: 0.86,
    count: 40,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(56,189,248,0.94) 0%, rgba(239,68,68,0.96) 50%, rgba(250,204,21,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.82) 0%, rgba(56,189,248,0.8) 100%)',
    burstKind: 'ofa-crack',
    burstColors: ['#ef4444', '#38bdf8', '#fde047'],
    burstIntervalFrames: 120,
  },
  'peakyblinders-garrison': {
    colors: ['#d97706', '#dc2626', '#fbbf24', '#f8fafc'],
    shape: 'ember',
    shapes: ['ember', 'diamond', 'orb', 'slash'],
    direction: 'up',
    speed: 0.42,
    count: 32,
    glow: 11,
    rimGradient:
      'linear-gradient(90deg, rgba(217,119,6,0.9) 0%, rgba(220,38,38,0.9) 50%, rgba(251,191,36,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.74) 0%, rgba(217,119,6,0.78) 100%)',
    burstKind: 'argent-surge',
    burstColors: ['#d97706', '#dc2626', '#fde68a'],
    burstIntervalFrames: 150,
  },
  'wednesday-nevermore': {
    colors: ['#8b5cf6', '#e2e8f0', '#c084fc', '#94a3b8'],
    shape: 'feather',
    shapes: ['feather', 'cross', 'diamond', 'orb'],
    direction: 'down',
    speed: 0.4,
    count: 34,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(226,232,240,0.88) 0%, rgba(139,92,246,0.94) 50%, rgba(226,232,240,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(139,92,246,0.78) 0%, rgba(226,232,240,0.72) 100%)',
    burstKind: 'quill-ring',
    burstColors: ['#8b5cf6', '#e2e8f0', '#c084fc'],
    burstIntervalFrames: 145,
  },
  'fallout-vaulttec': {
    colors: ['#22c55e', '#facc15', '#3b82f6', '#86efac'],
    shape: 'cross',
    shapes: ['cross', 'square', 'orb', 'glitchbar'],
    direction: 'up',
    speed: 0.48,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(59,130,246,0.92) 0%, rgba(250,204,21,0.94) 50%, rgba(34,197,94,0.94) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.78) 0%, rgba(250,204,21,0.76) 100%)',
    burstKind: 'crt-glitch',
    burstColors: ['#22c55e', '#facc15', '#3b82f6'],
    burstIntervalFrames: 135,
  },
  'gta-vicecity': {
    colors: ['#f472b6', '#22d3ee', '#facc15', '#fb7185'],
    shape: 'star',
    shapes: ['star', 'glitchbar', 'diamond', 'orb'],
    direction: 'drift',
    speed: 0.62,
    count: 38,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(244,114,182,0.96) 0%, rgba(250,204,21,0.92) 50%, rgba(34,211,238,0.96) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,211,238,0.82) 0%, rgba(244,114,182,0.82) 100%)',
    burstKind: 'rainbow-arc',
    burstColors: ['#f472b6', '#22d3ee', '#facc15'],
    burstIntervalFrames: 130,
  },
  'rdr2-outlaw': {
    colors: ['#dc2626', '#f59e0b', '#fbbf24', '#fb923c'],
    shape: 'ember',
    shapes: ['ember', 'star', 'slash', 'orb'],
    direction: 'up',
    speed: 0.56,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.94) 0%, rgba(245,158,11,0.95) 50%, rgba(220,38,38,0.94) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(245,158,11,0.78) 0%, rgba(220,38,38,0.8) 100%)',
    burstKind: 'argent-surge',
    burstColors: ['#dc2626', '#f59e0b', '#fef08a'],
    burstIntervalFrames: 135,
  },
  'cuphead-inkwell': {
    colors: ['#ef4444', '#fbbf24', '#f472b6', '#f8fafc'],
    shape: 'note',
    shapes: ['note', 'star', 'heart', 'orb'],
    direction: 'up',
    speed: 0.66,
    count: 38,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(239,68,68,0.95) 0%, rgba(251,191,36,0.95) 50%, rgba(244,114,182,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(251,191,36,0.8) 0%, rgba(239,68,68,0.8) 100%)',
    burstKind: 'jazz-pulse',
    burstColors: ['#ef4444', '#fbbf24', '#f472b6'],
    burstIntervalFrames: 125,
  },
  'kirby-dreamland': {
    colors: ['#f472b6', '#fde047', '#38bdf8', '#f9a8d4'],
    shape: 'star',
    shapes: ['star', 'heart', 'bubble', 'orb'],
    direction: 'up',
    speed: 0.58,
    count: 42,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(244,114,182,0.95) 0%, rgba(253,224,71,0.96) 50%, rgba(56,189,248,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(253,224,71,0.8) 0%, rgba(244,114,182,0.82) 100%)',
    burstKind: 'save-star',
    burstColors: ['#fde047', '#f472b6', '#ffffff'],
    burstIntervalFrames: 125,
  },
  'resident-umbrella': {
    colors: ['#dc2626', '#22c55e', '#f8fafc', '#ef4444'],
    shape: 'hex',
    shapes: ['hex', 'cross', 'glitchbar', 'orb'],
    direction: 'drift',
    speed: 0.52,
    count: 36,
    glow: 12,
    rimGradient:
      'linear-gradient(90deg, rgba(220,38,38,0.96) 0%, rgba(248,250,252,0.85) 50%, rgba(34,197,94,0.9) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,197,94,0.74) 0%, rgba(220,38,38,0.82) 100%)',
    burstKind: 'at-field',
    burstColors: ['#dc2626', '#22c55e', '#ffffff'],
    burstIntervalFrames: 135,
  },
  'lastofus-fireflies': {
    colors: ['#84cc16', '#facc15', '#bef264', '#4ade80'],
    shape: 'orb',
    shapes: ['orb', 'leaf', 'cross', 'orb'],
    direction: 'drift',
    speed: 0.32,
    count: 42,
    glow: 14,
    rimGradient:
      'linear-gradient(90deg, rgba(132,204,22,0.9) 0%, rgba(250,204,21,0.94) 50%, rgba(74,222,128,0.88) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.76) 0%, rgba(132,204,22,0.76) 100%)',
    burstKind: 'firefly-bloom',
    burstColors: ['#facc15', '#bef264', '#84cc16'],
    burstIntervalFrames: 140,
  },
  'pacman-arcade': {
    colors: ['#facc15', '#3b82f6', '#f472b6', '#22d3ee'],
    shape: 'coin',
    shapes: ['coin', 'square', 'orb', 'star'],
    direction: 'drift',
    speed: 0.72,
    count: 38,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(59,130,246,0.96) 0%, rgba(250,204,21,0.96) 50%, rgba(244,114,182,0.92) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(250,204,21,0.82) 0%, rgba(59,130,246,0.84) 100%)',
    burstKind: 'coin-pop',
    burstColors: ['#facc15', '#3b82f6', '#f472b6'],
    burstIntervalFrames: 120,
  },
  'metroid-samus': {
    colors: ['#f97316', '#22d3ee', '#ef4444', '#facc15'],
    shape: 'hex',
    shapes: ['hex', 'orb', 'streak', 'diamond'],
    direction: 'up',
    speed: 0.68,
    count: 38,
    glow: 13,
    rimGradient:
      'linear-gradient(90deg, rgba(249,115,22,0.95) 0%, rgba(250,204,21,0.92) 50%, rgba(34,211,238,0.95) 100%)',
    bottomRimGradient:
      'linear-gradient(90deg, rgba(34,211,238,0.8) 0%, rgba(249,115,22,0.82) 100%)',
    burstKind: 'shield-hex',
    burstColors: ['#22d3ee', '#f97316', '#fde047'],
    burstIntervalFrames: 130,
  },
};

export function getAmbientThemePreset(mode: UiGlassMode): AmbientEffectPreset | undefined {
  return AMBIENT_THEME_PRESETS[mode];
}

export function getThemeParticleShapes(preset: AmbientEffectPreset): AmbientParticleShape[] {
  return preset.shapes && preset.shapes.length > 0 ? preset.shapes : [preset.shape];
}
