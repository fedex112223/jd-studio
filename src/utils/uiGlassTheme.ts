import React, { useEffect, useState } from 'react';
import {
  buildFrostedLiquidCssVars,
  computeFrostedLiquidTokens,
  computeLiquidGlassOptics,
} from './liquidGlassPure';

export type UnlockableThemeId =
  | 'zelda-hyrule'
  | 'cyberpunk-edgerunners'
  | 'jjk-infinity'
  | 'stranger-upside'
  | 'solo-monarch'
  | 'onepiece-sun'
  | 'elden-erdtree'
  | 'arcane-hextech'
  | 'kimetsu-sun'
  | 'persona-phantom'
  | 'custom-image'
  | 'dragonball-saiyan'
  | 'hollow-hallownest'
  | 'minecraft-nether'
  | 'aot-scouts'
  | 'spiderverse-glitch'
  | 'naruto-sage'
  | 'witcher-wolf'
  | 'godofwar-ragnarok'
  | 'gotham-knight'
  | 'chainsaw-devil'
  | 'simpsons-springfield'
  | 'spongebob-bikinibottom'
  | 'adventuretime-ooo'
  | 'gravityfalls-mystery'
  | 'rickmorty-portal'
  | 'ben10-omnitrix'
  | 'avatar-elements'
  | 'evangelion-eva01'
  | 'bleach-bankai'
  | 'myhero-plusultra'
  | 'jojo-bizarre'
  | 'hunter-nen'
  | 'deathnote-shinigami'
  | 'fma-alchemist'
  | 'mob-psycho100'
  | 'cowboy-bebop'
  | 'mario-mushroom'
  | 'sonic-greenhill'
  | 'pokemon-pokeball'
  | 'undertale-soul'
  | 'fnaf-fazbear'
  | 'stardew-valley'
  | 'halo-spartan'
  | 'doom-slayer'
  | 'portal-aperture'
  | 'starwars-saber'
  | 'matrix-code'
  | 'backtothefuture-delorean'
  | 'jurassic-park'
  | 'ghostbusters-ectoplasm'
  | 'johnwick-continental'
  | 'lotr-onering'
  | 'tron-grid'
  | 'toy-story'
  | 'interstellar-gargantua'
  | 'breakingbad-crystal'
  | 'squidgame-arena'
  | 'mandalorian-beskar'
  | 'theboys-vought'
  | 'peakyblinders-garrison'
  | 'wednesday-nevermore'
  | 'fallout-vaulttec'
  | 'gta-vicecity'
  | 'rdr2-outlaw'
  | 'cuphead-inkwell'
  | 'kirby-dreamland'
  | 'resident-umbrella'
  | 'lastofus-fireflies'
  | 'pacman-arcade'
  | 'metroid-samus';

export type UiGlassMode =
  | 'matte'
  | 'frosted'
  | 'liquid'
  | 'flat'
  | 'gold'
  | 'silver'
  | 'diamond'
  | 'nocturnal'
  | 'christmas'
  | 'newyear2027'
  | 'frutiger-aero'
  | 'win7-aero'
  | 'aqua-gloss-nature'
  | 'vampyre-darth'
  | 'cinema'
  | UnlockableThemeId;

export const UI_GLASS_STORAGE_KEY = 'jdstudio_ui_glass_mode_v1';
export const UI_GLASS_COLOR_STORAGE_KEY = 'jdstudio_ui_glass_color_v1';
export const UI_GLASS_BLUR_STORAGE_KEY = 'jdstudio_ui_glass_blur_v1';
export const CUSTOM_THEME_BG_STORAGE_KEY = 'jdstudio_custom_theme_bg_v1';
export const DEFAULT_UI_GLASS_COLOR = '#18181c';
export const DEFAULT_UI_GLASS_BLUR = 24;

const GLASS_CHANGE_EVENT = 'jdstudio-glass-change';
const GLASS_COLOR_CHANGE_EVENT = 'jdstudio-glass-color-change';
const GLASS_BLUR_CHANGE_EVENT = 'jdstudio-glass-blur-change';
const CUSTOM_THEME_BG_CHANGE_EVENT = 'jdstudio-custom-theme-bg-change';

export interface CustomThemeBackgroundConfig {
  dataUrl: string;
  opacity: number;
  blurPx: number;
  dim: number;
  fit: 'cover' | 'contain';
}

export const DEFAULT_CUSTOM_THEME_BG: CustomThemeBackgroundConfig = {
  dataUrl: '',
  opacity: 0.72,
  blurPx: 4,
  dim: 0.45,
  fit: 'cover',
};

export const UNLOCKABLE_THEME_IDS: readonly UnlockableThemeId[] = [
  'zelda-hyrule',
  'cyberpunk-edgerunners',
  'jjk-infinity',
  'stranger-upside',
  'solo-monarch',
  'onepiece-sun',
  'elden-erdtree',
  'arcane-hextech',
  'kimetsu-sun',
  'persona-phantom',
  'custom-image',
  'dragonball-saiyan',
  'hollow-hallownest',
  'minecraft-nether',
  'aot-scouts',
  'spiderverse-glitch',
  'naruto-sage',
  'witcher-wolf',
  'godofwar-ragnarok',
  'gotham-knight',
  'chainsaw-devil',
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
];

const VALID_MODES: readonly UiGlassMode[] = [
  'matte',
  'frosted',
  'liquid',
  'flat',
  'gold',
  'silver',
  'diamond',
  'nocturnal',
  'christmas',
  'newyear2027',
  'frutiger-aero',
  'win7-aero',
  'aqua-gloss-nature',
  'vampyre-darth',
  'cinema',
  ...UNLOCKABLE_THEME_IDS,
];

export function isValidUiGlassMode(val: unknown): val is UiGlassMode {
  return typeof val === 'string' && (VALID_MODES as readonly string[]).includes(val);
}

export function isUnlockableThemeId(val: unknown): val is UnlockableThemeId {
  return typeof val === 'string' && (UNLOCKABLE_THEME_IDS as readonly string[]).includes(val);
}

export function isFlatUiGlassMode(mode: UiGlassMode): boolean {
  return mode === 'flat' || mode === 'nocturnal';
}

export function isSignatureUiTheme(mode: UiGlassMode): boolean {
  return (
    mode === 'gold' ||
    mode === 'silver' ||
    mode === 'diamond' ||
    mode === 'nocturnal' ||
    mode === 'christmas' ||
    mode === 'newyear2027' ||
    mode === 'frutiger-aero' ||
    mode === 'win7-aero' ||
    mode === 'aqua-gloss-nature' ||
    mode === 'vampyre-darth' ||
    mode === 'cinema' ||
    isUnlockableThemeId(mode)
  );
}

export interface UiGlassModeMeta {
  id: UiGlassMode;
  label: string;
  shortLabel: string;
  description: string;
  unlockable?: boolean;
  franchise?: string;
  category?: 'Videojuego' | 'Serie' | 'Película' | 'Videojuego / Serie' | 'Videojuego / Película' | 'Personalizado';
  accentHex?: string;
  secondaryHex?: string;
  isNew?: boolean;
}

export interface CreatorTopThemeMeta extends UiGlassModeMeta {
  id: UnlockableThemeId;
  unlockable: true;
  franchise: string;
  category: 'Videojuego' | 'Serie' | 'Película' | 'Videojuego / Serie' | 'Videojuego / Película' | 'Personalizado';
  accentHex: string;
  secondaryHex: string;
  suggestedCode: string;
}

export interface UiGlassColorPreset {
  label: string;
  hex: string;
}

export const UI_GLASS_COLOR_PRESETS: UiGlassColorPreset[] = [
  { label: 'Gris Neutro', hex: '#18181c' },
  { label: 'Grafito', hex: '#374151' },
  { label: 'Plata', hex: '#94a3b8' },
  { label: 'Azul Zafiro', hex: '#1d4ed8' },
  { label: 'Cian Hielo', hex: '#0891b2' },
  { label: 'Esmeralda', hex: '#059669' },
  { label: 'Violeta', hex: '#6d28d9' },
  { label: 'Magenta', hex: '#be185d' },
  { label: 'Ámbar', hex: '#d97706' },
  { label: 'Carmesí', hex: '#dc2626' },
];

export const CREATOR_TOP_THEMES: CreatorTopThemeMeta[] = [
  {
    id: 'zelda-hyrule',
    label: 'Hyrule Triforce',
    shortLabel: 'Hyrule',
    franchise: 'The Legend of Zelda',
    category: 'Videojuego',
    description: 'Esmeralda real del bosque de Hyrule con biseles dorados de la Trifuerza y runas sagradas',
    unlockable: true,
    accentHex: '#eab308',
    secondaryHex: '#10b981',
    suggestedCode: 'HYRULE2026',
  },
  {
    id: 'cyberpunk-edgerunners',
    label: 'Night City Edgerunners',
    shortLabel: 'Cyber 77',
    franchise: 'Cyberpunk 2077 / Edgerunners',
    category: 'Videojuego / Serie',
    description: 'Neón amarillo de Night City, cian holográfico y retícula oscura de cromo cibernético',
    unlockable: true,
    accentHex: '#facc15',
    secondaryHex: '#06b6d4',
    suggestedCode: 'NIGHTCITY77',
  },
  {
    id: 'jjk-infinity',
    label: 'Vacío Infinito',
    shortLabel: 'Infinito',
    franchise: 'Jujutsu Kaisen',
    category: 'Serie',
    description: 'Índigo abisal con energía Púrpura Vacío y destellos celestes de los Seis Ojos',
    unlockable: true,
    accentHex: '#a855f7',
    secondaryHex: '#38bdf8',
    suggestedCode: 'GOJO_INFINITO',
  },
  {
    id: 'stranger-upside',
    label: 'Upside Down 84',
    shortLabel: 'Hawkins 84',
    franchise: 'Stranger Things',
    category: 'Serie',
    description: 'Obsidiana del Mundo del Revés con neón carmesí retro de los 80 y esporas flotantes',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#991b1b',
    suggestedCode: 'HAWKINS84',
  },
  {
    id: 'solo-monarch',
    label: 'Monarca de Sombras',
    shortLabel: 'Monarca',
    franchise: 'Solo Leveling',
    category: 'Serie',
    description: 'Aura abisal de las sombras en violeta oscuro eléctrico y azul espectral "Arise"',
    unlockable: true,
    accentHex: '#8b5cf6',
    secondaryHex: '#60a5fa',
    suggestedCode: 'ARISE_SOMBRA',
  },
  {
    id: 'onepiece-sun',
    label: 'Sol Nika & Grand Line',
    shortLabel: 'Grand Line',
    franchise: 'One Piece',
    category: 'Serie',
    description: 'Nubes nacaradas Gear 5 con azul océano Grand Line, oro pirata y fuego solar',
    unlockable: true,
    accentHex: '#fbbf24',
    secondaryHex: '#0ea5e9',
    suggestedCode: 'GEAR5_SOL',
  },
  {
    id: 'elden-erdtree',
    label: 'Gracia del Árbol Áureo',
    shortLabel: 'Erdtree',
    franchise: 'Elden Ring',
    category: 'Videojuego',
    description: 'Bronce oscuro medieval de las Tierras Intermedias con luz dorada de la Gracia',
    unlockable: true,
    accentHex: '#f59e0b',
    secondaryHex: '#fde047',
    suggestedCode: 'ELDEN_GRACIA',
  },
  {
    id: 'arcane-hextech',
    label: 'Hextech & Shimmer',
    shortLabel: 'Hextech',
    franchise: 'Arcane (League of Legends)',
    category: 'Serie',
    description: 'Cristal azul-turquesa Hextech de Piltover fusionado con energía magenta Shimmer de Zaun',
    unlockable: true,
    accentHex: '#2dd4bf',
    secondaryHex: '#ec4899',
    suggestedCode: 'HEXTECH_ZAUN',
  },
  {
    id: 'kimetsu-sun',
    label: 'Respiración Solar',
    shortLabel: 'Nichirin',
    franchise: 'Kimetsu no Yaiba',
    category: 'Serie',
    description: 'Acero oscuro Nichirin con patrón verde-esmeralda y ascuas carmesí de la Danza del Sol',
    unlockable: true,
    accentHex: '#f43f5e',
    secondaryHex: '#14b8a6',
    suggestedCode: 'NICHIRIN_SOL',
  },
  {
    id: 'persona-phantom',
    label: 'Velvet Phantom',
    shortLabel: 'Phantom 5',
    franchise: 'Persona 5',
    category: 'Videojuego',
    description: 'Contraste audaz Phantom Thieves en escarlata intenso, negro carbón y destellos estelares',
    unlockable: true,
    accentHex: '#dc2626',
    secondaryHex: '#f8fafc',
    suggestedCode: 'PHANTOM_HEART',
  },
  {
    id: 'custom-image',
    label: 'Fondo Personalizado',
    shortLabel: 'Tu Imagen',
    franchise: 'Imagen Propia',
    category: 'Personalizado',
    description: 'Carga cualquier imagen o ilustración propia como fondo cristalino vivo de toda tu interfaz',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#c084fc',
    suggestedCode: 'MI_FONDO_PRO',
  },
  {
    id: 'dragonball-saiyan',
    label: 'Aura Saiyajin Ultra',
    shortLabel: 'Saiyajin',
    franchise: 'Dragon Ball Super',
    category: 'Serie',
    description: 'Ki divino azul eléctrico, resplandor dorado Super Saiyajin y chispas de energía ascendente',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#facc15',
    suggestedCode: 'ULTRA_KI',
  },
  {
    id: 'hollow-hallownest',
    label: 'Alma de Hallownest',
    shortLabel: 'Hallownest',
    franchise: 'Hollow Knight',
    category: 'Videojuego',
    description: 'Azul abisal de Bocasucia con luz marfil de Alma pura y motas flotantes luminosas',
    unlockable: true,
    accentHex: '#e2e8f0',
    secondaryHex: '#38bdf8',
    suggestedCode: 'ALMA_VACIO',
  },
  {
    id: 'minecraft-nether',
    label: 'Portal Amatista & Nether',
    shortLabel: 'Nether',
    franchise: 'Minecraft',
    category: 'Videojuego',
    description: 'Obsidiana profunda con cristales amatista brillantes y partículas del portal dimensional',
    unlockable: true,
    accentHex: '#d946ef',
    secondaryHex: '#fb923c',
    suggestedCode: 'PORTAL_NETHER',
  },
  {
    id: 'aot-scouts',
    label: 'Alas de la Libertad',
    shortLabel: 'Legión',
    franchise: 'Attack on Titan',
    category: 'Serie',
    description: 'Verde esmeralda del Cuerpo de Exploración, acero de cuchillas y humo de bengalas doradas',
    unlockable: true,
    accentHex: '#22c55e',
    secondaryHex: '#d4a373',
    suggestedCode: 'SHINZOU_SASAGEYO',
  },
  {
    id: 'spiderverse-glitch',
    label: 'Spider-Verse Halftone',
    shortLabel: 'Spider 2099',
    franchise: 'Spider-Verse',
    category: 'Serie',
    description: 'Arte cómic pop con trama halftone, aberración cromática magenta-cian y neón urbano',
    unlockable: true,
    accentHex: '#f43f5e',
    secondaryHex: '#22d3ee',
    suggestedCode: 'MULTIVERSO_99',
  },
  {
    id: 'naruto-sage',
    label: 'Chakra & Nubes Carmesí',
    shortLabel: 'Shinobi',
    franchise: 'Naruto Shippuden',
    category: 'Serie',
    description: 'Noche shinobi con nubes escarlata flotantes, sellos dorados y energía naranja Kurama',
    unlockable: true,
    accentHex: '#f97316',
    secondaryHex: '#ef4444',
    suggestedCode: 'CHAKRA_SABIO',
  },
  {
    id: 'witcher-wolf',
    label: 'Senda del Lobo Blanco',
    shortLabel: 'Witcher',
    franchise: 'The Witcher 3',
    category: 'Videojuego',
    description: 'Acero de Kaer Morhen, obsidiana fría y runas de señal Igni con brasas incandescentes',
    unlockable: true,
    accentHex: '#f59e0b',
    secondaryHex: '#94a3b8',
    suggestedCode: 'LOBO_IGNI',
  },
  {
    id: 'godofwar-ragnarok',
    label: 'Fimbulwinter & Caos',
    shortLabel: 'Ragnarök',
    franchise: 'God of War Ragnarök',
    category: 'Videojuego',
    description: 'Escarcha azul glaciar del Hacha Leviatán en contraste con fuego rúnico de las Espadas',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#f97316',
    suggestedCode: 'LEVIATAN_CAOS',
  },
  {
    id: 'gotham-knight',
    label: 'Noche de Gotham',
    shortLabel: 'Gotham',
    franchise: 'Batman',
    category: 'Videojuego / Serie',
    description: 'Grafito blindado bajo lluvia nocturna con haz de luz ámbar dorado de la Batiseñal',
    unlockable: true,
    accentHex: '#eab308',
    secondaryHex: '#64748b',
    suggestedCode: 'GOTHAM_NOCHE',
  },
  {
    id: 'chainsaw-devil',
    label: 'Pacto Carmesí',
    shortLabel: 'Pochita',
    franchise: 'Chainsaw Man',
    category: 'Serie',
    description: 'Rojo escarlata intenso, naranja industrial eléctrico y chispas metálicas a toda potencia',
    unlockable: true,
    accentHex: '#fb923c',
    secondaryHex: '#ef4444',
    suggestedCode: 'SIERRA_DEVIL',
  },
  {
    id: 'simpsons-springfield',
    label: 'Springfield Donut',
    shortLabel: 'Springfield',
    franchise: 'Los Simpsons',
    category: 'Serie',
    description: 'Amarillo icónico de Springfield, cielo nocturno de nubes animadas y glaseado rosa con chispas',
    unlockable: true,
    accentHex: '#facc15',
    secondaryHex: '#f472b6',
    suggestedCode: 'DONUT_HOMERO',
  },
  {
    id: 'spongebob-bikinibottom',
    label: 'Fondo de Bikini',
    shortLabel: 'Bikini',
    franchise: 'Bob Esponja',
    category: 'Serie',
    description: 'Turquesa marino profundo con flores hawaianas, piña dorada y burbujas submarinas ascendentes',
    unlockable: true,
    accentHex: '#fde047',
    secondaryHex: '#2dd4bf',
    suggestedCode: 'PINA_BIKINI',
  },
  {
    id: 'adventuretime-ooo',
    label: 'Tierra de Ooo',
    shortLabel: 'Tierra Ooo',
    franchise: 'Hora de Aventura',
    category: 'Serie',
    description: 'Azul aventurero de Finn, espada dorada de héroe y destellos arcoíris del Dulce Reino',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#f472b6',
    suggestedCode: 'FINN_JAKE_OOO',
  },
  {
    id: 'gravityfalls-mystery',
    label: 'Diario Misterioso #3',
    shortLabel: 'Mystery 3',
    franchise: 'Gravity Falls',
    category: 'Serie',
    description: 'Bosque nocturno de Oregón con sello dorado triangular y anomalías en verde neón',
    unlockable: true,
    accentHex: '#eab308',
    secondaryHex: '#22c55e',
    suggestedCode: 'CIPHER_DIARIO3',
  },
  {
    id: 'rickmorty-portal',
    label: 'Portal C-137',
    shortLabel: 'Portal C137',
    franchise: 'Rick y Morty',
    category: 'Serie',
    description: 'Remolino verde ácido interdimensional sobre laboratorio espacial oscuro y cian cuántico',
    unlockable: true,
    accentHex: '#4ade80',
    secondaryHex: '#22d3ee',
    suggestedCode: 'PORTAL_C137',
  },
  {
    id: 'ben10-omnitrix',
    label: 'Núcleo Omnitrix',
    shortLabel: 'Omnitrix',
    franchise: 'Ben 10',
    category: 'Serie',
    description: 'Dial verde fosforescente de energía alienígena sobre chasis negro y titanio cromado',
    unlockable: true,
    accentHex: '#22c55e',
    secondaryHex: '#cbd5e1',
    suggestedCode: 'OMNITRIX_10',
  },
  {
    id: 'avatar-elements',
    label: 'Estado Avatar',
    shortLabel: 'Avatar',
    franchise: 'Avatar: La Leyenda de Aang',
    category: 'Serie',
    description: 'Resplandor azul espiritual del Maestro de los Cuatro Elementos con ascuas y viento en calma',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#fb923c',
    suggestedCode: 'AVATAR_AANG',
  },
  {
    id: 'evangelion-eva01',
    label: 'Unidad EVA-01',
    shortLabel: 'EVA-01',
    franchise: 'Neon Genesis Evangelion',
    category: 'Serie',
    description: 'Púrpura bio-mecánico de Tokio-3 con verde ácido NERV y alertas tácticas en ámbar',
    unlockable: true,
    accentHex: '#a855f7',
    secondaryHex: '#4ade80',
    suggestedCode: 'EVA01_NERV',
  },
  {
    id: 'bleach-bankai',
    label: 'Luna Bankai',
    shortLabel: 'Bankai',
    franchise: 'Bleach',
    category: 'Serie',
    description: 'Negro shinigami de la Sociedad de Almas con cortes carmesí Getsuga y reiatsu celeste',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#38bdf8',
    suggestedCode: 'GETSUGA_BANKAI',
  },
  {
    id: 'myhero-plusultra',
    label: 'Plus Ultra 100%',
    shortLabel: 'Plus Ultra',
    franchise: 'My Hero Academia',
    category: 'Serie',
    description: 'Relámpagos turquesa Full Cowling combinados con rojo carmesí heroico y oro All Might',
    unlockable: true,
    accentHex: '#2dd4bf',
    secondaryHex: '#ef4444',
    suggestedCode: 'PLUS_ULTRA_MHA',
  },
  {
    id: 'jojo-bizarre',
    label: 'Stand Menacing',
    shortLabel: 'JoJo Stand',
    franchise: "JoJo's Bizarre Adventure",
    category: 'Serie',
    description: 'Violeta imperial glamuroso, ornamentos dorados y destellos manga magenta de energía Stand',
    unlockable: true,
    accentHex: '#c084fc',
    secondaryHex: '#facc15',
    suggestedCode: 'STAND_MENACING',
  },
  {
    id: 'hunter-nen',
    label: 'Aura de Nen',
    shortLabel: 'Hunter Nen',
    franchise: 'Hunter × Hunter',
    category: 'Serie',
    description: 'Verde esmeralda Gon y relámpagos azul plata Godspeed con motas de aura Nen en suspensión',
    unlockable: true,
    accentHex: '#10b981',
    secondaryHex: '#60a5fa',
    suggestedCode: 'HUNTER_NEN',
  },
  {
    id: 'deathnote-shinigami',
    label: 'Libreta Shinigami',
    shortLabel: 'Shinigami',
    franchise: 'Death Note',
    category: 'Serie',
    description: 'Tinta negra gótica, filigranas plata y brillo carmesí de manzana del mundo Shinigami',
    unlockable: true,
    accentHex: '#dc2626',
    secondaryHex: '#94a3b8',
    suggestedCode: 'KIRA_SHINIGAMI',
  },
  {
    id: 'fma-alchemist',
    label: 'Círculo Alquímico',
    shortLabel: 'Alquimia',
    franchise: 'Fullmetal Alchemist',
    category: 'Serie',
    description: 'Carmesí de Alquimista Estatal con círculos de transmutación dorados y chispas azules',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#fbbf24',
    suggestedCode: 'ALQUIMIA_FMA',
  },
  {
    id: 'mob-psycho100',
    label: 'Explosión 100%',
    shortLabel: 'Mob 100%',
    franchise: 'Mob Psycho 100',
    category: 'Serie',
    description: 'Aura psíquica desbordada en magenta, cian y violeta eléctrico sobre noche urbana',
    unlockable: true,
    accentHex: '#e879f9',
    secondaryHex: '#22d3ee',
    suggestedCode: 'PSYCHO_100',
  },
  {
    id: 'cowboy-bebop',
    label: 'Jazz Espacial',
    shortLabel: 'Bebop',
    franchise: 'Cowboy Bebop',
    category: 'Serie',
    description: 'Noir espacial retro con rojo saxofón, naranja atardecer de Marte y estela estelar cálida',
    unlockable: true,
    accentHex: '#f97316',
    secondaryHex: '#ef4444',
    suggestedCode: 'SPIKE_BEBOP',
  },
  {
    id: 'mario-mushroom',
    label: 'Reino Champiñón',
    shortLabel: 'Mario 1UP',
    franchise: 'Super Mario Bros.',
    category: 'Videojuego',
    description: 'Rojo clásico de gorra heroica, bloques dorados "?" y azul estelar de mundo nocturno',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#facc15',
    suggestedCode: 'SUPER_MARIO_1UP',
  },
  {
    id: 'sonic-greenhill',
    label: 'Green Hill Dash',
    shortLabel: 'Sonic',
    franchise: 'Sonic the Hedgehog',
    category: 'Videojuego',
    description: 'Azul supersónico eléctrico con anillos dorados brillantes y reflejos de Esmeralda Caos',
    unlockable: true,
    accentHex: '#3b82f6',
    secondaryHex: '#facc15',
    suggestedCode: 'SONIC_CHAOS',
  },
  {
    id: 'pokemon-pokeball',
    label: 'Liga Kanto',
    shortLabel: 'Kanto',
    franchise: 'Pokémon',
    category: 'Videojuego / Serie',
    description: 'Rojo Pokéball cristalino sobre azul estadio nocturno con chispas eléctricas doradas',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#facc15',
    suggestedCode: 'KANTO_PIKACHU',
  },
  {
    id: 'undertale-soul',
    label: 'Determinación Roja',
    shortLabel: 'Soul RPG',
    franchise: 'Undertale',
    category: 'Videojuego',
    description: 'Negro abismo RPG retro con bordes blancos nítidos y alma roja llena de Determinación',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#f8fafc',
    suggestedCode: 'DETERMINACION',
  },
  {
    id: 'fnaf-fazbear',
    label: 'Monitor Fazbear 87',
    shortLabel: 'Fazbear 87',
    franchise: "Five Nights at Freddy's",
    category: 'Videojuego',
    description: 'Cámara de seguridad nocturna con interferencia púrpura neón y destellos cian vintage',
    unlockable: true,
    accentHex: '#a855f7',
    secondaryHex: '#22d3ee',
    suggestedCode: 'FAZBEAR_1987',
  },
  {
    id: 'stardew-valley',
    label: 'Valle Pelícano',
    shortLabel: 'Stardew',
    franchise: 'Stardew Valley',
    category: 'Videojuego',
    description: 'Bosque sereno de noche cálida con madera miel, verde pradera y luciérnagas doradas',
    unlockable: true,
    accentHex: '#22c55e',
    secondaryHex: '#f59e0b',
    suggestedCode: 'VALLE_PELICANO',
  },
  {
    id: 'halo-spartan',
    label: 'Armadura Mjolnir',
    shortLabel: 'Spartan',
    franchise: 'Halo',
    category: 'Videojuego',
    description: 'Blindaje verde táctico UNSC con visor dorado reflectante y telemetría azul holográfica',
    unlockable: true,
    accentHex: '#84cc16',
    secondaryHex: '#38bdf8',
    suggestedCode: 'SPARTAN_117',
  },
  {
    id: 'doom-slayer',
    label: 'Crisol Argent',
    shortLabel: 'Slayer',
    franchise: 'DOOM Eternal',
    category: 'Videojuego',
    description: 'Acero infernal forjado con energía lava Argent naranja y hoja carmesí del Crisol',
    unlockable: true,
    accentHex: '#f97316',
    secondaryHex: '#dc2626',
    suggestedCode: 'DOOM_SLAYER',
  },
  {
    id: 'portal-aperture',
    label: 'Cámaras Aperture',
    shortLabel: 'Aperture',
    franchise: 'Portal',
    category: 'Videojuego',
    description: 'Paneles técnicos de prueba en blanco acero oscuro con portales duales Azul y Naranja',
    unlockable: true,
    accentHex: '#0ea5e9',
    secondaryHex: '#f97316',
    suggestedCode: 'APERTURE_CAKE',
  },
  {
    id: 'starwars-saber',
    label: 'Duelo Galáctico',
    shortLabel: 'Star Wars',
    franchise: 'Star Wars',
    category: 'Película',
    description: 'Hiperespacio profundo con sables de luz azul Jedi y carmesí Sith en duelo estelar',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#ef4444',
    suggestedCode: 'JEDI_SITH_26',
    isNew: true,
  },
  {
    id: 'matrix-code',
    label: 'Código Matrix',
    shortLabel: 'Matrix',
    franchise: 'The Matrix',
    category: 'Película',
    description: 'Cascada digital verde fósforo sobre negro cibernético con destellos de código fuente',
    unlockable: true,
    accentHex: '#22c55e',
    secondaryHex: '#86efac',
    suggestedCode: 'MATRIX_NEO',
    isNew: true,
  },
  {
    id: 'backtothefuture-delorean',
    label: 'Flujo 88 MPH',
    shortLabel: '88 MPH',
    franchise: 'Volver al Futuro',
    category: 'Película',
    description: 'Condensador de flujo cian eléctrico con estelas ardientes a 88 millas por hora',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#f97316',
    suggestedCode: 'OUTATIME_88',
    isNew: true,
  },
  {
    id: 'jurassic-park',
    label: 'Ámbar Jurásico',
    shortLabel: 'Jurásico',
    franchise: 'Jurassic Park',
    category: 'Película',
    description: 'Ámbar fósil dorado sobre selva nocturna de Isla Nublar con emblema carmesí prehistórico',
    unlockable: true,
    accentHex: '#f59e0b',
    secondaryHex: '#dc2626',
    suggestedCode: 'JURASSIC_DNA',
    isNew: true,
  },
  {
    id: 'ghostbusters-ectoplasm',
    label: 'Trampa Ectoplasma',
    shortLabel: 'Ecto-84',
    franchise: 'Ghostbusters',
    category: 'Película',
    description: 'Ectoplasma verde luminoso contenido por haces de protones naranja sobre alerta nocturna',
    unlockable: true,
    accentHex: '#4ade80',
    secondaryHex: '#fb923c',
    suggestedCode: 'ECTO_1984',
    isNew: true,
  },
  {
    id: 'johnwick-continental',
    label: 'Oro Continental',
    shortLabel: 'Wick',
    franchise: 'John Wick',
    category: 'Película',
    description: 'Elegancia nocturna del Hotel Continental con monedas de oro y neón violeta de club',
    unlockable: true,
    accentHex: '#eab308',
    secondaryHex: '#c084fc',
    suggestedCode: 'BABA_YAGA',
    isNew: true,
  },
  {
    id: 'lotr-onering',
    label: 'Forja del Anillo',
    shortLabel: 'Anillo',
    franchise: 'El Señor de los Anillos',
    category: 'Película',
    description: 'Bosque élfico oscuro con inscripciones incandescentes del Anillo Único en oro y fuego',
    unlockable: true,
    accentHex: '#f59e0b',
    secondaryHex: '#10b981',
    suggestedCode: 'MORDOR_ANILLO',
    isNew: true,
  },
  {
    id: 'tron-grid',
    label: 'Red Tron Legacy',
    shortLabel: 'Tron Grid',
    franchise: 'Tron: Legacy',
    category: 'Película',
    description: 'Autopista vectorial negra de la Red con discos de identidad en neón cian y naranja',
    unlockable: true,
    accentHex: '#22d3ee',
    secondaryHex: '#f97316',
    suggestedCode: 'TRON_GRID',
    isNew: true,
  },
  {
    id: 'toy-story',
    label: 'Cielo Infinito',
    shortLabel: 'Infinito',
    franchise: 'Toy Story',
    category: 'Película',
    description: 'Nubes azules del cuarto de Andy fusionadas con láser espacial púrpura y verde Guardián',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#a855f7',
    suggestedCode: 'INFINITO_MAS',
    isNew: true,
  },
  {
    id: 'interstellar-gargantua',
    label: 'Horizonte Gargantúa',
    shortLabel: 'Gargantúa',
    franchise: 'Interstellar',
    category: 'Película',
    description: 'Disco de acreción dorado alrededor del agujero negro y líneas del Teseracto cósmico',
    unlockable: true,
    accentHex: '#fbbf24',
    secondaryHex: '#60a5fa',
    suggestedCode: 'GARGANTUA_5D',
    isNew: true,
  },
  {
    id: 'breakingbad-crystal',
    label: 'Laboratorio Azul',
    shortLabel: 'Crystal 99',
    franchise: 'Breaking Bad',
    category: 'Serie',
    description: 'Cristales azul cobalto puro de Nuevo México con trazos químicos y amarillo peligro',
    unlockable: true,
    accentHex: '#38bdf8',
    secondaryHex: '#facc15',
    suggestedCode: 'HEISENBERG99',
    isNew: true,
  },
  {
    id: 'squidgame-arena',
    label: 'Arena 456',
    shortLabel: 'Arena 456',
    franchise: 'El Juego del Calamar',
    category: 'Serie',
    description: 'Símbolos geométricos círculo-triángulo-cuadrado en rosa guardia y verde chándal',
    unlockable: true,
    accentHex: '#ec4899',
    secondaryHex: '#14b8a6',
    suggestedCode: 'JUGADOR_456',
    isNew: true,
  },
  {
    id: 'mandalorian-beskar',
    label: 'Acero Beskar',
    shortLabel: 'Beskar',
    franchise: 'The Mandalorian',
    category: 'Serie',
    description: 'Metal forjado Beskar plateado con visor en T oscuro y sello dorado del Mudhorn',
    unlockable: true,
    accentHex: '#cbd5e1',
    secondaryHex: '#f59e0b',
    suggestedCode: 'THIS_IS_WAY',
    isNew: true,
  },
  {
    id: 'theboys-vought',
    label: 'Compuesto V',
    shortLabel: 'Vought',
    franchise: 'The Boys',
    category: 'Serie',
    description: 'Súper-suero azul brillante en contraste eléctrico con haces láser rojo y oro Vought',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#38bdf8',
    suggestedCode: 'COMPUESTO_V',
    isNew: true,
  },
  {
    id: 'peakyblinders-garrison',
    label: 'Garrison 1919',
    shortLabel: 'Peaky 19',
    franchise: 'Peaky Blinders',
    category: 'Serie',
    description: 'Pub nocturno de Birmingham en carbón ahumado, whisky ámbar y brasas escarlata',
    unlockable: true,
    accentHex: '#d97706',
    secondaryHex: '#dc2626',
    suggestedCode: 'PEAKY_1919',
    isNew: true,
  },
  {
    id: 'wednesday-nevermore',
    label: 'Academia Nunca Más',
    shortLabel: 'Nunca Más',
    franchise: 'Merlina / Wednesday',
    category: 'Serie',
    description: 'Vitral gótico monocromo de Nevermore con violeta nocturno, telarañas y luna pálida',
    unlockable: true,
    accentHex: '#8b5cf6',
    secondaryHex: '#e2e8f0',
    suggestedCode: 'NUNCA_MAS',
    isNew: true,
  },
  {
    id: 'fallout-vaulttec',
    label: 'Refugio Vault-Tec',
    shortLabel: 'Vault-Tec',
    franchise: 'Fallout',
    category: 'Videojuego / Serie',
    description: 'Monitor Pip-Boy verde fosforescente sobre azul acero del Refugio y amarillo radiación',
    unlockable: true,
    accentHex: '#22c55e',
    secondaryHex: '#3b82f6',
    suggestedCode: 'VAULT_BOY33',
    isNew: true,
  },
  {
    id: 'gta-vicecity',
    label: 'Neón Vice 86',
    shortLabel: 'Vice 86',
    franchise: 'GTA Vice City',
    category: 'Videojuego',
    description: 'Atardecer tropical de Ocean Beach en magenta flamenco, cian neón y palmeras nocturnas',
    unlockable: true,
    accentHex: '#f472b6',
    secondaryHex: '#22d3ee',
    suggestedCode: 'VICECITY_86',
    isNew: true,
  },
  {
    id: 'rdr2-outlaw',
    label: 'Forajido del Oeste',
    shortLabel: 'Outlaw',
    franchise: 'Red Dead Redemption 2',
    category: 'Videojuego',
    description: 'Atardecer fronterizo escarlata sobre cuero oscuro Dead Eye y grabados dorados del Oeste',
    unlockable: true,
    accentHex: '#dc2626',
    secondaryHex: '#f59e0b',
    suggestedCode: 'FORAJIDO_RDR2',
    isNew: true,
  },
  {
    id: 'cuphead-inkwell',
    label: 'Inkwell Vintage 30s',
    shortLabel: 'Inkwell',
    franchise: 'Cuphead',
    category: 'Videojuego',
    description: 'Animación rubberhose años 30 con rojo clásico, tinta crema dorada y parry rosa neón',
    unlockable: true,
    accentHex: '#ef4444',
    secondaryHex: '#fbbf24',
    suggestedCode: 'INKWELL_1930',
    isNew: true,
  },
  {
    id: 'kirby-dreamland',
    label: 'Estrella Dream Land',
    shortLabel: 'Kirby',
    franchise: 'Kirby',
    category: 'Videojuego',
    description: 'Noche cósmica de Dream Land con rosa estrella brillante y destellos dorados Warp Star',
    unlockable: true,
    accentHex: '#f472b6',
    secondaryHex: '#fde047',
    suggestedCode: 'POYO_DREAM',
    isNew: true,
  },
  {
    id: 'resident-umbrella',
    label: 'Sector Raccoon',
    shortLabel: 'Umbrella',
    franchise: 'Resident Evil',
    category: 'Videojuego / Película',
    description: 'Terminal subterránea Umbrella con octágono rojo alerta y vial verde de muestra T-Virus',
    unlockable: true,
    accentHex: '#dc2626',
    secondaryHex: '#22c55e',
    suggestedCode: 'UMBRELLA_RE',
    isNew: true,
  },
  {
    id: 'lastofus-fireflies',
    label: 'Luciérnagas 2033',
    shortLabel: 'Fireflies',
    franchise: 'The Last of Us',
    category: 'Videojuego / Serie',
    description: 'Ruinas cubiertas de musgo verde oliva iluminadas por luciérnagas cálidas y esporas',
    unlockable: true,
    accentHex: '#84cc16',
    secondaryHex: '#facc15',
    suggestedCode: 'LUCIERNAGAS_TLOU',
    isNew: true,
  },
  {
    id: 'pacman-arcade',
    label: 'Laberinto Arcade 80',
    shortLabel: 'PAC-MAN',
    franchise: 'PAC-MAN',
    category: 'Videojuego',
    description: 'Laberinto azul eléctrico de máquina recreativa con píldoras doradas y fantasmas neón',
    unlockable: true,
    accentHex: '#facc15',
    secondaryHex: '#3b82f6',
    suggestedCode: 'PACMAN_ARCADE',
    isNew: true,
  },
  {
    id: 'metroid-samus',
    label: 'Traje Varia',
    shortLabel: 'Metroid',
    franchise: 'Metroid',
    category: 'Videojuego',
    description: 'Visor táctico Samus Aran en naranja Varia, energía azul Phazon y núcleos Metroid',
    unlockable: true,
    accentHex: '#f97316',
    secondaryHex: '#22d3ee',
    suggestedCode: 'SAMUS_VARIA',
    isNew: true,
  },
];

export const BASE_UI_GLASS_MODES: UiGlassModeMeta[] = [
  {
    id: 'matte',
    label: 'Esmerilado Mate',
    shortLabel: 'Mate',
    description: 'Vidrio satinado con micro-grano y difuminado regulable',
  },
  {
    id: 'frosted',
    label: 'Cristal Translúcido',
    shortLabel: 'Cristal',
    description:
      'Vidrio translúcido con refracción en los bordes, desenfoque ajustable e íconos que se fusionan al desplegarse.',
    accentHex: '#7dd3fc',
    secondaryHex: '#f472b6',
    isNew: true,
  },
  {
    id: 'liquid',
    label: 'Cristal Líquido',
    shortLabel: 'Líquido',
    description: 'Reflejo especular brillante en ángulo y bisel de cristal pulido',
  },
  {
    id: 'flat',
    label: 'Clásico Plano',
    shortLabel: 'Plano',
    description: 'Interfaz tradicional de estudio: gris sólido plano sin desenfoque ni efectos',
  },
  {
    id: 'gold',
    label: 'Dorado Dinámico',
    shortLabel: 'Dorado',
    description: 'UI completa en oro metálico 24k con brillos y efectos dinámicos de reflejo',
  },
  {
    id: 'silver',
    label: 'Silver Dinámico',
    shortLabel: 'Silver',
    description: 'Gris metal pulido tipo plata y cromo con reflejos metálicos dinámicos',
  },
  {
    id: 'diamond',
    label: 'Diamante Fisurado',
    shortLabel: 'Diamante',
    description: 'Blanquecino difuminado con fisura triangular, facetas y reflejos adiamantados',
  },
  {
    id: 'nocturnal',
    label: 'Nocturno Pastel',
    shortLabel: 'Nocturno',
    description: 'UI plana y oscura con estrellitas, lunitas y resplandores azul pastel',
  },
  {
    id: 'christmas',
    label: 'Navidad Nevada',
    shortLabel: 'Navidad',
    description: 'Rojo, verde y blanco nieve con esferitas texturizadas de colores y nieve animada',
  },
  {
    id: 'newyear2027',
    label: 'Año Nuevo 2027',
    shortLabel: '2027',
    description: 'Noche festiva 2027 con luces de bengala, guirnaldas y destellos nocturnos',
  },
  {
    id: 'frutiger-aero',
    label: 'Frutiger Aero',
    shortLabel: 'Aero',
    description: 'Glass mate esmerilado y liquid glass dinámico con rocío de gotas, agua animada y pecera',
    accentHex: '#22d3ee',
    secondaryHex: '#4ade80',
    isNew: true,
  },
  {
    id: 'win7-aero',
    label: 'Windows 7 Aero',
    shortLabel: 'Win7',
    description: 'UI oficial de Windows 7 Aero con fondo Aurora, cristal translúcido, barra clásica e íconos recreados',
    accentHex: '#15a8e6',
    secondaryHex: '#1fd99a',
    isNew: true,
  },
  {
    id: 'aqua-gloss-nature',
    label: 'Aqua Gloss Nature',
    shortLabel: 'Nature',
    description: 'Cristal botánico con doble bisel cromado, orbes de rocío lima y esmeralda y shader acuático universal',
    accentHex: '#2f9e44',
    secondaryHex: '#d8f17c',
    isNew: true,
  },
  {
    id: 'vampyre-darth',
    label: 'Vampyre darth',
    shortLabel: 'Vampyre',
    description: 'Gótico medieval vampírico nocturno con libros antiguos, murciélagos, velas encendidas y sangre falsa escurriendo de los botones',
    accentHex: '#9b0f22',
    secondaryHex: '#d4a359',
    isNew: true,
  },
  {
    id: 'cinema',
    label: 'Cinema',
    shortLabel: 'Cinema',
    description: 'Gran cine clásico con telón de terciopelo, proyectores, cintas de película, palomitas, gaseosa y botones estilo boleto vintage iluminado',
    accentHex: '#b91c2c',
    secondaryHex: '#f6c453',
    isNew: true,
  },
];

export const UI_GLASS_MODES: UiGlassModeMeta[] = [
  ...BASE_UI_GLASS_MODES,
  ...CREATOR_TOP_THEMES,
];

export function getCreatorThemeMeta(id: string): CreatorTopThemeMeta | undefined {
  return CREATOR_TOP_THEMES.find((t) => t.id === id);
}

// Seamless SVG data URIs for Diamond, Nocturnal, Christmas & New Year 2027 previews
const DIAMOND_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="0,0 32,0 18,28" fill="#ffffff" fill-opacity="0.45"/><polygon points="32,0 64,0 44,24" fill="#cbd5e1" fill-opacity="0.32"/><polygon points="64,0 96,0 78,30" fill="#ffffff" fill-opacity="0.5"/><polygon points="0,0 18,28 0,42" fill="#e2e8f0" fill-opacity="0.38"/><polygon points="18,28 44,24 34,54" fill="#ffffff" fill-opacity="0.28"/><polygon points="44,24 78,30 58,64" fill="#bae6fd" fill-opacity="0.25"/><polygon points="0,42 18,28 34,54 0,64" fill="#f8fafc" fill-opacity="0.42"/><polygon points="78,30 96,0 96,64 58,64" fill="#e2e8f0" fill-opacity="0.35"/><path d="M0,0 L18,28 L0,42 M32,0 L18,28 L44,24 L64,0 M44,24 L34,54 L58,64 L78,30 L96,0 M18,28 L34,54 L0,64 M78,30 L96,64" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="0.9"/><path d="M56,0 L46,20 L58,28 L42,46 L52,64" fill="none" stroke="rgba(100,116,139,0.55)" stroke-width="2.2" stroke-linejoin="miter"/><path d="M55,0 L45,20 L57,28 L41,46 L51,64" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linejoin="miter"/></svg>`
);

const NOCTURNAL_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M22 14a7 7 0 1 0 7 9.5 5.4 5.4 0 1 1-7-9.5z" fill="#bae6fd" fill-opacity="0.72"/><path d="M74 36a6 6 0 1 0 6 8.2 4.6 4.6 0 1 1-6-8.2z" fill="#93c5fd" fill-opacity="0.65"/><path d="M48 12l1.2 3.2L52.4 16l-3.2 1.2L48 20.4l-1.2-3.2L43.6 16l3.2-1.2z" fill="#e0f2fe" fill-opacity="0.85"/><path d="M76 11l0.8 2.2L79 14l-2.2 0.8L76 17l-0.8-2.2L73 14l2.2-0.8z" fill="#93c5fd" fill-opacity="0.8"/><path d="M19 46l0.9 2.4L22.3 49.3l-2.4 0.9L19 52.6l-0.9-2.4L15.7 49.3l2.4-0.9z" fill="#bae6fd" fill-opacity="0.78"/><circle cx="35" cy="40" r="1" fill="#e0f2fe" fill-opacity="0.7"/><circle cx="62" cy="26" r="1.1" fill="#93c5fd" fill-opacity="0.75"/></svg>`
);

const CHRISTMAS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="18" cy="18" r="8" fill="#dc2626" stroke="#fde047" stroke-width="1"/><path d="M12 18l3-3 3 3 3-3 3 3" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.8"/><circle cx="78" cy="16" r="7.5" fill="#16a34a" stroke="#ffffff" stroke-width="1"/><circle cx="76" cy="14" r="1.4" fill="#fef08a"/><circle cx="80" cy="18" r="1.4" fill="#ffffff"/><circle cx="24" cy="48" r="6.5" fill="#2563eb" stroke="#e2e8f0" stroke-width="0.9"/><path d="M19 48h10" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="72" cy="48" r="7" fill="#eab308" stroke="#ffffff" stroke-width="0.9"/><circle cx="48" cy="12" r="1.6" fill="#ffffff" fill-opacity="0.9"/><circle cx="40" cy="52" r="1.4" fill="#ffffff" fill-opacity="0.85"/><circle cx="58" cy="30" r="1.3" fill="#ffffff" fill-opacity="0.8"/><circle cx="8" cy="36" r="1.2" fill="#ffffff" fill-opacity="0.75"/><circle cx="88" cy="34" r="1.5" fill="#ffffff" fill-opacity="0.85"/></svg>`
);

const NEWYEAR_2027_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="14" cy="12" r="2.2" fill="#fde047" fill-opacity="0.9"/><circle cx="32" cy="9" r="1.8" fill="#38bdf8" fill-opacity="0.85"/><circle cx="64" cy="10" r="2" fill="#f472b6" fill-opacity="0.85"/><circle cx="82" cy="13" r="2.2" fill="#fde047" fill-opacity="0.9"/><path d="M18 46l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#fef08a" fill-opacity="0.85"/><path d="M78 44l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2z" fill="#38bdf8" fill-opacity="0.85"/><circle cx="48" cy="52" r="1.4" fill="#f472b6" fill-opacity="0.8"/></svg>`
);

const ZELDA_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,8 60,28 36,28" fill="#facc15" fill-opacity="0.78"/><polygon points="36,28 48,48 24,48" fill="#eab308" fill-opacity="0.78"/><polygon points="60,28 72,48 48,48" fill="#eab308" fill-opacity="0.78"/><path d="M12 56h72" stroke="#10b981" stroke-opacity="0.55" stroke-width="1.5"/></svg>`
);

const CYBERPUNK_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M0 14h26l8-6h62M0 52h58l8-8h30" fill="none" stroke="#06b6d4" stroke-opacity="0.75" stroke-width="1.5"/><rect x="10" y="22" width="22" height="5" fill="#facc15" fill-opacity="0.88"/><circle cx="80" cy="24" r="5" fill="none" stroke="#ec4899" stroke-width="1.6"/></svg>`
);

const JJK_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="38" cy="32" r="14" fill="#a855f7" fill-opacity="0.45" stroke="#c084fc" stroke-width="1.4"/><circle cx="58" cy="32" r="14" fill="#38bdf8" fill-opacity="0.38" stroke="#7dd3fc" stroke-width="1.4"/><circle cx="48" cy="32" r="4" fill="#ffffff" fill-opacity="0.85"/></svg>`
);

const STRANGER_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M8 16h80M14 48h68" stroke="#ef4444" stroke-opacity="0.78" stroke-width="1.8"/><circle cx="24" cy="28" r="1.4" fill="#fca5a5"/><circle cx="70" cy="22" r="1.8" fill="#ef4444"/><circle cx="52" cy="40" r="1.2" fill="#fca5a5"/><circle cx="80" cy="38" r="1.3" fill="#fecaca"/></svg>`
);

const SOLO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 8 L58 28 L48 56 L38 28 Z" fill="#8b5cf6" fill-opacity="0.65" stroke="#60a5fa" stroke-width="1.4"/><circle cx="20" cy="20" r="2" fill="#a78bfa"/><circle cx="76" cy="44" r="2.2" fill="#60a5fa"/></svg>`
);

const ONEPIECE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="28" r="13" fill="#fbbf24" fill-opacity="0.78"/><path d="M4 48 Q26 38 48 48 T92 48" fill="none" stroke="#38bdf8" stroke-width="2.4"/><path d="M12 18 Q24 10 34 18" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="2"/></svg>`
);

const ELDEN_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="30" r="14" fill="none" stroke="#f59e0b" stroke-width="2"/><circle cx="40" cy="36" r="10" fill="none" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.4"/><circle cx="56" cy="36" r="10" fill="none" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.4"/><path d="M48 8v48" stroke="#fde047" stroke-opacity="0.75" stroke-width="1.5"/></svg>`
);

const ARCANE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,10 62,32 48,54 34,32" fill="#2dd4bf" fill-opacity="0.52" stroke="#5eead4" stroke-width="1.4"/><path d="M10 46 Q30 22 48 32 T86 18" fill="none" stroke="#ec4899" stroke-opacity="0.78" stroke-width="2"/></svg>`
);

const KIMETSU_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="8" y="10" width="12" height="12" fill="#14b8a6" fill-opacity="0.58"/><rect x="20" y="22" width="12" height="12" fill="#14b8a6" fill-opacity="0.58"/><path d="M26 52 Q52 24 84 18" fill="none" stroke="#f43f5e" stroke-width="2.8" stroke-linecap="round"/><path d="M36 54 Q62 34 86 30" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round"/></svg>`
);

const PERSONA_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="0,0 56,0 38,64 0,64" fill="#dc2626" fill-opacity="0.88"/><polygon points="48,8 84,22 72,54 36,42" fill="#09090b" stroke="#ffffff" stroke-width="1.8"/><polygon points="64,18 68,26 76,26 70,31 72,39 64,34 56,39 58,31 52,26 60,26" fill="#ffffff" fill-opacity="0.9"/></svg>`
);

const CUSTOM_IMAGE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="10" y="10" width="76" height="44" rx="8" fill="none" stroke="#bae6fd" stroke-opacity="0.85" stroke-width="1.6" stroke-dasharray="4 2"/><circle cx="30" cy="24" r="5" fill="#fde047" fill-opacity="0.85"/><path d="M16 48 L36 30 L52 42 L66 28 L80 48 Z" fill="#38bdf8" fill-opacity="0.55"/></svg>`
);

const DRAGONBALL_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="18" fill="#38bdf8" fill-opacity="0.32" stroke="#facc15" stroke-width="1.5"/><path d="M32 54 Q48 10 64 54" fill="none" stroke="#bae6fd" stroke-width="2.2"/><circle cx="24" cy="20" r="2.2" fill="#fde047"/><circle cx="72" cy="18" r="2" fill="#7dd3fc"/></svg>`
);

const HOLLOW_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><ellipse cx="48" cy="32" rx="14" ry="17" fill="#f8fafc" fill-opacity="0.85"/><ellipse cx="42" cy="33" rx="3.4" ry="4.8" fill="#090d1a"/><ellipse cx="54" cy="33" rx="3.4" ry="4.8" fill="#090d1a"/><circle cx="20" cy="18" r="2.4" fill="#bae6fd" fill-opacity="0.75"/><circle cx="76" cy="46" r="2" fill="#e0f2fe" fill-opacity="0.75"/></svg>`
);

const NETHER_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="26" y="10" width="44" height="44" rx="3" fill="#a21caf" fill-opacity="0.45" stroke="#e879f9" stroke-width="3"/><path d="M34 18 Q48 32 38 46 M58 18 Q44 32 56 46" fill="none" stroke="#f0abfc" stroke-width="2"/><rect x="12" y="20" width="6" height="6" fill="#fb923c" fill-opacity="0.85"/></svg>`
);

const AOT_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 16 Q32 22 24 44 Q38 38 48 48 Q58 38 72 44 Q64 22 48 16 Z" fill="#f8fafc" fill-opacity="0.82"/><path d="M48 22 Q36 27 31 40 Q41 36 48 43 Z" fill="#2563eb" fill-opacity="0.78"/></svg>`
);

const SPIDERVERSE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="22" cy="18" r="2.2" fill="#22d3ee"/><circle cx="34" cy="18" r="2.2" fill="#f43f5e"/><circle cx="28" cy="28" r="2.2" fill="#facc15"/><path d="M48 14 L62 32 L48 50 L34 32 Z" fill="none" stroke="#22d3ee" stroke-width="2" transform="translate(-2,-1)"/><path d="M48 14 L62 32 L48 50 L34 32 Z" fill="none" stroke="#f43f5e" stroke-width="2" transform="translate(2,1)"/></svg>`
);

const NARUTO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M22 40 C22 30 34 26 42 32 C46 22 64 22 66 34 C74 34 78 44 68 48 L28 48 C22 48 20 44 22 40 Z" fill="#dc2626" fill-opacity="0.78" stroke="#fca5a5" stroke-width="1.4"/><circle cx="48" cy="16" r="5" fill="none" stroke="#f97316" stroke-width="1.8"/></svg>`
);

const WITCHER_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,12 64,46 32,46" fill="none" stroke="#f59e0b" stroke-width="2.2"/><path d="M16 16 L80 48 M18 50 L78 14" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="1.4"/><circle cx="72" cy="18" r="2" fill="#fb923c"/></svg>`
);

const GOW_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M36 52 A20 20 0 1 1 60 52" fill="none" stroke="#f97316" stroke-width="3.2" stroke-linecap="round"/><path d="M22 14 L42 34 M74 14 L54 34" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/></svg>`
);

const GOTHAM_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><ellipse cx="48" cy="30" rx="22" ry="15" fill="#eab308" fill-opacity="0.28" stroke="#facc15" stroke-width="1.4"/><path d="M30 30 Q40 22 48 28 Q56 22 66 30 Q56 34 48 39 Q40 34 30 30 Z" fill="#09090b"/><path d="M16 10 L12 22 M78 14 L74 26" stroke="#94a3b8" stroke-opacity="0.55" stroke-width="1.2"/></svg>`
);

const CHAINSAW_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M16 44 L78 20 L84 28 L22 52 Z" fill="#fb923c" fill-opacity="0.82" stroke="#f8fafc" stroke-width="1.2"/><circle cx="72" cy="16" r="2.2" fill="#ef4444"/><circle cx="24" cy="18" r="2" fill="#fbbf24"/></svg>`
);

const SIMPSONS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M8 22h22a4 4 0 0 0 0-8c-.5-3-3.5-5-7-4-2-2-6-1-7.5 1.5-3.5-.5-7 2-7 5.5A4 4 0 0 0 8 22z" fill="#f8fafc" fill-opacity="0.72"/><circle cx="48" cy="34" r="18" fill="#facc15" fill-opacity="0.9"/><circle cx="48" cy="34" r="15" fill="#ec4899" fill-opacity="0.94"/><circle cx="48" cy="34" r="5.5" fill="#0e1830"/><rect x="38" y="23" width="5" height="2.2" rx="1" fill="#ffffff" transform="rotate(-18 40 24)"/><rect x="55" y="26" width="5" height="2.2" rx="1" fill="#38bdf8" transform="rotate(30 57 27)"/><rect x="38" y="42" width="5" height="2.2" rx="1" fill="#fef08a" transform="rotate(-25 40 43)"/><rect x="53" y="40" width="4.5" height="2" rx="1" fill="#4ade80" transform="rotate(20 55 41)"/><rect x="74" y="38" width="14" height="12" rx="2.5" fill="#334155" stroke="#facc15" stroke-width="1.2"/><path d="M78 34l3 4 3-4" fill="none" stroke="#cbd5e1" stroke-width="1.2"/></svg>`
);

const SPONGEBOB_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="20" cy="18" r="5.5" fill="#bae6fd" fill-opacity="0.18" stroke="#2dd4bf" stroke-width="1.5"/><circle cx="78" cy="46" r="7" fill="#bae6fd" fill-opacity="0.16" stroke="#bae6fd" stroke-width="1.5"/><g transform="translate(74 18)" stroke="#f472b6" stroke-width="1.4" fill="#fbcfe8" fill-opacity="0.35"><ellipse cx="0" cy="-6" rx="3" ry="5"/><ellipse cx="6" cy="2" rx="5" ry="3"/><ellipse cx="-6" cy="2" rx="5" ry="3"/><ellipse cx="0" cy="6" rx="3" ry="4"/></g><rect x="36" y="18" width="24" height="28" rx="4" fill="#fde047" fill-opacity="0.92" stroke="#eab308" stroke-width="1.4"/><circle cx="43" cy="26" r="2.2" fill="#0d9488" fill-opacity="0.48"/><circle cx="53" cy="36" r="2.6" fill="#0d9488" fill-opacity="0.48"/><circle cx="43" cy="39" r="1.6" fill="#0d9488" fill-opacity="0.45"/><path d="M12 46 C12 37 26 37 26 46 Z" fill="#f472b6" fill-opacity="0.72"/></svg>`
);

const ADVENTURETIME_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M8 48 Q48 14 88 48" fill="none" stroke="#f472b6" stroke-width="3.2"/><path d="M12 52 Q48 20 84 52" fill="none" stroke="#fde047" stroke-width="2.6"/><path d="M16 56 Q48 26 80 56" fill="none" stroke="#38bdf8" stroke-width="2.6"/><path d="M48 10v30M41 34h14" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/><rect x="70" y="16" width="14" height="17" rx="3" fill="#2dd4bf" stroke="#0f172a" stroke-width="1.2"/><circle cx="75" cy="22" r="1.2" fill="#0f172a"/><circle cx="79" cy="22" r="1.2" fill="#0f172a"/></svg>`
);

const GRAVITYFALLS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="23" fill="none" stroke="#4ade80" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="3 2"/><polygon points="48,11 68,49 28,49" fill="#eab308" fill-opacity="0.82" stroke="#fef08a" stroke-width="1.5"/><rect x="44" y="6" width="8" height="5" fill="#0b140d" stroke="#fde047" stroke-width="0.9"/><ellipse cx="48" cy="34" rx="7" ry="4.2" fill="#f8fafc"/><circle cx="48" cy="34" r="2.2" fill="#0b140d"/><polygon points="16,46 24,26 32,46" fill="#22c55e" fill-opacity="0.55"/><circle cx="78" cy="18" r="2.4" fill="#4ade80"/></svg>`
);

const RICKMORTY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><ellipse cx="48" cy="32" rx="24" ry="20" fill="#22c55e" fill-opacity="0.46" stroke="#4ade80" stroke-width="2.2"/><ellipse cx="48" cy="32" rx="15" ry="12" fill="#a3e635" fill-opacity="0.64" stroke="#ecfccb" stroke-width="1.2" stroke-dasharray="4 3"/><circle cx="48" cy="32" r="6" fill="#ecfccb"/><circle cx="18" cy="18" r="3" fill="#4ade80"/><circle cx="80" cy="46" r="3.5" fill="#a3e635"/></svg>`
);

const BEN10_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="22" fill="none" stroke="#22c55e" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="6 4"/><circle cx="48" cy="32" r="18" fill="#090d0b" stroke="#94a3b8" stroke-width="2.2"/><polygon points="34,19 62,19 48,32" fill="#22c55e" stroke="#bbf7d0" stroke-width="1"/><polygon points="34,45 62,45 48,32" fill="#22c55e" stroke="#bbf7d0" stroke-width="1"/></svg>`
);

const AVATAR_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 10v28M37 29l11 12 11-12" fill="none" stroke="#38bdf8" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="24" r="6" fill="#38bdf8" fill-opacity="0.48" stroke="#bae6fd" stroke-width="1.2"/><circle cx="76" cy="24" r="6" fill="#fb923c" fill-opacity="0.62" stroke="#fed7aa" stroke-width="1.2"/><circle cx="24" cy="48" r="5" fill="#4ade80" fill-opacity="0.65"/><circle cx="72" cy="48" r="5" fill="#ef4444" fill-opacity="0.65"/></svg>`
);

const EVANGELION_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,10 64,18 70,32 64,46 48,54 32,46 26,32 32,18" fill="none" stroke="#f59e0b" stroke-opacity="0.62" stroke-width="1.6"/><polygon points="48,13 65,50 31,50" fill="#7e22ce" fill-opacity="0.72" stroke="#4ade80" stroke-width="2"/><path d="M10 18h16M70 18h16M10 46h16M70 46h16" stroke="#f59e0b" stroke-width="2.2"/></svg>`
);

const BLEACH_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M16 50 Q48 12 84 18" fill="none" stroke="#ef4444" stroke-width="3.6" stroke-linecap="round"/><path d="M22 54 Q52 22 86 28" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/><ellipse cx="70" cy="20" rx="10" ry="12" fill="#f8fafc" fill-opacity="0.88" stroke="#ef4444" stroke-width="1.2"/><circle cx="67" cy="20" r="2" fill="#ef4444"/><circle cx="73" cy="20" r="2" fill="#ef4444"/></svg>`
);

const MYHERO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="72,14 76,24 86,20 79,28 88,36 76,34 72,44 68,34 56,36 65,28 58,20 68,24" fill="#facc15" fill-opacity="0.72"/><path d="M36 10 L22 34 L40 34 L32 54 L64 26 L46 26 Z" fill="#2dd4bf" fill-opacity="0.88" stroke="#facc15" stroke-width="1.5"/><circle cx="18" cy="48" r="3" fill="#ef4444"/><circle cx="78" cy="48" r="3.5" fill="#ef4444"/></svg>`
);

const JOJO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,10 55,26 72,26 58,36 64,52 48,42 32,52 38,36 24,26 41,26" fill="#facc15" fill-opacity="0.88" stroke="#c084fc" stroke-width="1.8"/><path d="M14 14h14l-3 10h-10M15 27h12l-2 10" fill="none" stroke="#c084fc" stroke-width="2.2" stroke-linecap="round"/><path d="M78 16 C74 12 70 15 70 19 C70 23 75 27 78 30 C81 27 86 23 86 19 C86 15 82 12 78 16 Z" fill="#ec4899"/></svg>`
);

const HUNTER_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,8 66,32 48,56 30,32" fill="#10b981" fill-opacity="0.62" stroke="#60a5fa" stroke-width="2"/><polygon points="48,17 58,32 48,47 38,32" fill="none" stroke="#ef4444" stroke-width="1.4"/><circle cx="48" cy="32" r="4.5" fill="#fde047"/><polygon points="20,20 26,28 20,36 14,28" fill="#60a5fa" fill-opacity="0.72"/><polygon points="76,28 82,36 76,44 70,36" fill="#ec4899" fill-opacity="0.72"/></svg>`
);

const DEATHNOTE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M12 14h72M12 50h72" stroke="#94a3b8" stroke-opacity="0.45" stroke-width="1.2"/><circle cx="44" cy="35" r="13" fill="#dc2626" fill-opacity="0.88" stroke="#fca5a5" stroke-width="1.2"/><path d="M44 18 Q50 13 54 19" fill="none" stroke="#94a3b8" stroke-width="2"/><path d="M74 18v26M66 26h16" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round"/></svg>`
);

const FMA_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="20" fill="none" stroke="#fbbf24" stroke-width="1.8"/><circle cx="48" cy="32" r="15" fill="none" stroke="#fde047" stroke-opacity="0.55" stroke-width="1" stroke-dasharray="2 2"/><polygon points="48,13 64,41 32,41" fill="none" stroke="#ef4444" stroke-width="1.8"/><polygon points="48,51 64,23 32,23" fill="none" stroke="#fde047" stroke-width="1.4"/><polygon points="48,26 53,32 48,38 43,32" fill="#ef4444"/></svg>`
);

const MOB_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="18" fill="none" stroke="#e879f9" stroke-width="2.2"/><circle cx="48" cy="32" r="10" fill="#22d3ee" fill-opacity="0.58"/><path d="M18 14l7 7M78 14l-7 7M18 50l7-7M78 50l-7-7" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/><path d="M76 16 Q80 28 84 34" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/></svg>`
);

const BEBOP_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="72" cy="22" r="11" fill="#18181b" stroke="#fbbf24" stroke-width="1.5"/><circle cx="72" cy="22" r="3.5" fill="#ef4444"/><polygon points="16,42 74,24 58,44" fill="#ef4444" fill-opacity="0.86" stroke="#fb923c" stroke-width="1.6"/><path d="M22 24v-10l10-3v10" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round"/></svg>`
);

const MARIO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="34" y="18" width="28" height="28" rx="4" fill="#facc15" fill-opacity="0.92" stroke="#ffffff" stroke-width="1.8"/><circle cx="48" cy="39" r="2.2" fill="#92400e"/><path d="M44 26a4 4 0 1 1 6 3.5c-1.5 1-2 1.8-2 3.5" fill="none" stroke="#92400e" stroke-width="2.4" stroke-linecap="round"/><path d="M10 22 C10 12 28 12 28 22 Z" fill="#ef4444"/><rect x="13" y="22" width="12" height="6" rx="2" fill="#fef3c7"/><ellipse cx="78" cy="44" rx="6" ry="8" fill="#facc15" stroke="#fef08a" stroke-width="1.2"/></svg>`
);

const SONIC_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="16" fill="none" stroke="#facc15" stroke-width="4.5"/><path d="M6 22h22M68 42h22M10 42h16" stroke="#3b82f6" stroke-width="2.8" stroke-linecap="round"/><polygon points="78,12 86,20 78,28 70,20" fill="#22d3ee" stroke="#bae6fd" stroke-width="1.2"/></svg>`
);

const POKEMON_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="17" fill="#f8fafc" stroke="#0f172a" stroke-width="2.2"/><path d="M31 32a17 17 0 0 1 34 0Z" fill="#ef4444"/><line x1="31" y1="32" x2="65" y2="32" stroke="#0f172a" stroke-width="2.6"/><circle cx="48" cy="32" r="5.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/><polygon points="18,16 21,21 26,22 21,24 18,29 15,24 10,22 15,21" fill="#facc15"/><circle cx="78" cy="46" r="6" fill="#3b82f6" stroke="#f8fafc" stroke-width="1.2"/></svg>`
);

const UNDERTALE_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="14" y="10" width="68" height="44" fill="none" stroke="#ffffff" stroke-width="2.2"/><path d="M48 44 C35 34 33 23 41 21 C45 20 48 25 48 25 C48 25 51 20 55 21 C63 23 61 34 48 44 Z" fill="#ef4444"/><polygon points="24,18 26,23 31,24 26,26 24,31 22,26 17,24 22,23" fill="#fde047"/><polygon points="72,34 74,39 79,40 74,42 72,47 70,42 65,40 70,39" fill="#fde047"/></svg>`
);

const FNAF_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="8" y="8" width="80" height="48" fill="none" stroke="#22d3ee" stroke-opacity="0.75" stroke-width="1.5"/><path d="M38 14h20v6H38zM42 10h12v4H42z" fill="#1e1b4b" stroke="#facc15" stroke-width="1"/><circle cx="38" cy="34" r="4.5" fill="#a855f7"/><circle cx="58" cy="34" r="4.5" fill="#a855f7"/><circle cx="38" cy="34" r="1.6" fill="#ffffff"/><circle cx="58" cy="34" r="1.6" fill="#ffffff"/><polygon points="48,44 42,41 42,47" fill="#ef4444"/><polygon points="48,44 54,41 54,47" fill="#ef4444"/></svg>`
);

const STARDEW_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 12 C34 21 32 39 48 50 C64 39 62 21 48 12 Z" fill="#22c55e" fill-opacity="0.86" stroke="#bbf7d0" stroke-width="1.5"/><circle cx="22" cy="24" r="6" fill="#4ade80" stroke="#166534" stroke-width="1.2"/><circle cx="20" cy="24" r="1" fill="#052e16"/><circle cx="24" cy="24" r="1" fill="#052e16"/><polygon points="74,26 77,33 84,34 78,39 80,46 74,42 68,46 70,39 64,34 71,33" fill="#c084fc" stroke="#fef08a" stroke-width="1.2"/></svg>`
);

const HALO_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="20" fill="none" stroke="#38bdf8" stroke-width="2.6"/><circle cx="48" cy="32" r="24" fill="none" stroke="#84cc16" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="5 3"/><polygon points="33,24 63,24 57,41 39,41" fill="#eab308" fill-opacity="0.84" stroke="#bef264" stroke-width="1.5"/></svg>`
);

const DOOM_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 10v44M32 24l16-14 16 14M28 40h40" fill="none" stroke="#f97316" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="32" r="6" fill="#dc2626" stroke="#fed7aa" stroke-width="1.2"/><path d="M74 14l4 36" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/></svg>`
);

const PORTAL_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><ellipse cx="28" cy="32" rx="10" ry="19" fill="#0ea5e9" fill-opacity="0.22" stroke="#0ea5e9" stroke-width="3"/><ellipse cx="68" cy="32" rx="10" ry="19" fill="#f97316" fill-opacity="0.22" stroke="#f97316" stroke-width="3"/><rect x="42" y="26" width="12" height="12" rx="2" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/><circle cx="48" cy="32" r="2.2" fill="#ec4899"/></svg>`
);

const STARWARS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><line x1="18" y1="52" x2="64" y2="12" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/><line x1="78" y1="52" x2="32" y2="12" stroke="#ef4444" stroke-width="3.6" stroke-linecap="round"/><circle cx="48" cy="26" r="4.5" fill="#ffffff" fill-opacity="0.88"/><circle cx="20" cy="18" r="1.4" fill="#e2e8f0"/><circle cx="78" cy="16" r="1.4" fill="#e2e8f0"/></svg>`
);

const MATRIX_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M18 10v28M34 16v36M50 8v34M66 20v34M80 12v30" stroke="#22c55e" stroke-opacity="0.65" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round"/><circle cx="34" cy="52" r="2.2" fill="#bbf7d0"/><circle cx="50" cy="42" r="2.2" fill="#bbf7d0"/><circle cx="80" cy="42" r="2.2" fill="#86efac"/></svg>`
);

const DELOREAN_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 34 L30 14 M48 34 L66 14 M48 34 V54" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="34" r="5" fill="#e0f2fe"/><path d="M10 52h76" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/><path d="M18 46h60" stroke="#facc15" stroke-width="1.6" stroke-linecap="round"/></svg>`
);

const JURASSIC_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="19" fill="#dc2626" fill-opacity="0.34" stroke="#f59e0b" stroke-width="2.2"/><ellipse cx="48" cy="30" rx="9" ry="12" fill="#f59e0b" fill-opacity="0.82"/><path d="M12 46 Q22 24 30 46 M66 46 Q74 24 84 46" fill="none" stroke="#22c55e" stroke-opacity="0.55" stroke-width="2"/></svg>`
);

const GHOSTBUSTERS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="17" fill="#4ade80" fill-opacity="0.24" stroke="#ef4444" stroke-width="2.6"/><line x1="36" y1="20" x2="60" y2="44" stroke="#ef4444" stroke-width="2.6"/><path d="M12 42 Q32 22 48 34 T84 22" fill="none" stroke="#fb923c" stroke-width="2.2"/></svg>`
);

const JOHNWICK_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="16" fill="#eab308" fill-opacity="0.26" stroke="#eab308" stroke-width="2.2"/><circle cx="48" cy="32" r="10" fill="none" stroke="#fef08a" stroke-width="1.2" stroke-dasharray="3 2"/><path d="M12 16h20M64 48h20" stroke="#c084fc" stroke-width="2.2" stroke-linecap="round"/></svg>`
);

const LOTR_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="17" fill="none" stroke="#f59e0b" stroke-width="4.2"/><circle cx="48" cy="32" r="13" fill="none" stroke="#fde047" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="4 3"/><path d="M14 48 Q26 24 38 48" fill="none" stroke="#10b981" stroke-opacity="0.65" stroke-width="1.8"/></svg>`
);

const TRON_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="16" fill="none" stroke="#22d3ee" stroke-width="3.2"/><circle cx="48" cy="32" r="9" fill="none" stroke="#f97316" stroke-width="2"/><path d="M6 50 L30 32 L6 14 M90 50 L66 32 L90 14" fill="none" stroke="#22d3ee" stroke-opacity="0.55" stroke-width="1.5"/></svg>`
);

const TOYSTORY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M18 44h44a7 7 0 0 0 0-14c-1-5-6-9-12-8-3-3-9-2-13 2-6-1-12 3-14 9-5 1-9 5-5 11z" fill="#f8fafc" fill-opacity="0.86"/><polygon points="74,12 77,20 85,20 79,25 81,33 74,28 67,33 69,25 63,20 71,20" fill="#facc15"/><circle cx="24" cy="20" r="5" fill="#a855f7" fill-opacity="0.78" stroke="#84cc16" stroke-width="1.4"/></svg>`
);

const INTERSTELLAR_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><ellipse cx="48" cy="32" rx="28" ry="8" fill="none" stroke="#fbbf24" stroke-width="2.6"/><circle cx="48" cy="32" r="12" fill="#05070e" stroke="#fde68a" stroke-width="1.8"/><path d="M16 14v36M80 14v36" stroke="#60a5fa" stroke-opacity="0.48" stroke-width="1.4"/></svg>`
);

const BREAKINGBAD_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="16" y="14" width="26" height="26" rx="3" fill="#15803d" fill-opacity="0.72" stroke="#86efac" stroke-width="1.6"/><polygon points="68,14 82,30 68,48 54,30" fill="#38bdf8" fill-opacity="0.82" stroke="#bae6fd" stroke-width="1.5"/><circle cx="29" cy="27" r="4" fill="#facc15"/></svg>`
);

const SQUIDGAME_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="24" cy="32" r="10" fill="none" stroke="#ec4899" stroke-width="2.6"/><polygon points="48,20 59,42 37,42" fill="none" stroke="#f8fafc" stroke-width="2.4"/><rect x="65" y="22" width="18" height="18" fill="none" stroke="#14b8a6" stroke-width="2.6"/></svg>`
);

const MANDALORIAN_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M32 16 Q48 10 64 16 L66 44 L54 50 L54 30 L42 30 L42 50 L30 44 Z" fill="#cbd5e1" fill-opacity="0.76" stroke="#f8fafc" stroke-width="1.4"/><path d="M34 26 H62 L52 34 V48 H44 V34 Z" fill="#090d16"/><circle cx="78" cy="20" r="5" fill="#f59e0b" fill-opacity="0.75"/></svg>`
);

const THEBOYS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="18" y="14" width="14" height="36" rx="6" fill="#38bdf8" fill-opacity="0.78" stroke="#bae6fd" stroke-width="1.6"/><line x1="42" y1="24" x2="84" y2="16" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/><line x1="42" y1="34" x2="84" y2="42" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/><polygon points="42,20 46,28 54,29 47,34 49,42 42,37 35,42 37,34 30,29 38,28" fill="#facc15" fill-opacity="0.8"/></svg>`
);

const PEAKY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="34" r="15" fill="#d97706" fill-opacity="0.32" stroke="#f59e0b" stroke-width="1.8"/><rect x="28" y="16" width="40" height="16" rx="4" fill="#1c1917" stroke="#dc2626" stroke-width="1.5"/><circle cx="20" cy="46" r="2.2" fill="#f97316"/><circle cx="76" cy="20" r="2" fill="#fbbf24"/></svg>`
);

const WEDNESDAY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="20" fill="#18122b" stroke="#e2e8f0" stroke-width="1.6"/><line x1="48" y1="12" x2="48" y2="52" stroke="#8b5cf6" stroke-width="1.4"/><line x1="28" y1="32" x2="68" y2="32" stroke="#8b5cf6" stroke-width="1.4"/><line x1="34" y1="18" x2="62" y2="46" stroke="#e2e8f0" stroke-opacity="0.6" stroke-width="1.2"/><line x1="62" y1="18" x2="34" y2="46" stroke="#e2e8f0" stroke-opacity="0.6" stroke-width="1.2"/></svg>`
);

const FALLOUT_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="18" fill="#1e3a8a" fill-opacity="0.55" stroke="#facc15" stroke-width="2.4"/><circle cx="48" cy="32" r="5" fill="#22c55e"/><path d="M48 32 L38 18 H58 Z M48 32 L32 42 L40 48 Z M48 32 L64 42 L56 48 Z" fill="#facc15" fill-opacity="0.8"/></svg>`
);

const VICECITY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="34" r="16" fill="#f472b6" fill-opacity="0.72"/><path d="M24 38h48M28 44h40" stroke="#090d1e" stroke-width="2.4"/><path d="M16 52 V28 Q10 22 4 26 M16 28 Q24 20 28 28" fill="none" stroke="#22d3ee" stroke-width="2.2" stroke-linecap="round"/></svg>`
);

const RDR2_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="34" r="18" fill="#dc2626" fill-opacity="0.66"/><ellipse cx="48" cy="40" rx="22" ry="5" fill="#090707"/><path d="M36 40 L40 24 L48 27 L56 24 L60 40 Z" fill="#090707" stroke="#f59e0b" stroke-width="1.2"/></svg>`
);

const CUPHEAD_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M32 24h26v14a13 13 0 0 1-26 0Z" fill="#f8fafc" stroke="#09090b" stroke-width="2"/><path d="M58 27h6a4 4 0 0 1 0 9h-6" fill="none" stroke="#f8fafc" stroke-width="2.2"/><path d="M40 24 L36 12 L44 10" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/><circle cx="76" cy="22" r="4" fill="#f472b6"/></svg>`
);

const KIRBY_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,10 55,26 72,26 58,36 63,52 48,42 33,52 38,36 24,26 41,26" fill="#fde047" stroke="#f59e0b" stroke-width="1.4"/><circle cx="48" cy="30" r="10" fill="#f472b6"/><circle cx="45" cy="28" r="1.4" fill="#0f172a"/><circle cx="51" cy="28" r="1.4" fill="#0f172a"/></svg>`
);

const RESIDENT_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="48,12 64,20 64,44 48,52 32,44 32,20" fill="#09090b" stroke="#e2e8f0" stroke-width="1.6"/><polygon points="48,32 48,12 64,20" fill="#dc2626"/><polygon points="48,32 64,44 48,52" fill="#dc2626"/><polygon points="48,32 32,44 32,20" fill="#dc2626"/><circle cx="78" cy="22" r="4" fill="#22c55e" fill-opacity="0.82"/></svg>`
);

const LASTOFUS_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><path d="M48 14 C36 24 36 42 48 50 C60 42 60 24 48 14 Z" fill="#84cc16" fill-opacity="0.72" stroke="#bef264" stroke-width="1.5"/><circle cx="24" cy="22" r="3" fill="#fde047"/><circle cx="74" cy="26" r="2.6" fill="#facc15"/><circle cx="30" cy="46" r="2.2" fill="#bef264"/></svg>`
);

const PACMAN_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><rect x="8" y="10" width="80" height="44" rx="5" fill="none" stroke="#3b82f6" stroke-width="2.2"/><path d="M34 32 L46 22 A14 14 0 1 0 46 42 Z" fill="#facc15"/><circle cx="58" cy="32" r="3" fill="#fef08a"/><circle cx="70" cy="32" r="3" fill="#fef08a"/><circle cx="80" cy="32" r="3.4" fill="#f472b6"/></svg>`
);

const METROID_PREVIEW_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="32" r="18" fill="none" stroke="#f97316" stroke-width="3"/><path d="M36 24 L48 16 L60 24 L56 38 L48 44 L40 38 Z" fill="#22d3ee" fill-opacity="0.78"/><circle cx="43" cy="30" r="2.4" fill="#ef4444"/><circle cx="53" cy="30" r="2.4" fill="#ef4444"/></svg>`
);

function normalizeHex(hex: unknown): string {
  if (typeof hex !== 'string') return DEFAULT_UI_GLASS_COLOR;
  const clean = hex.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-f]{3}$/.test(clean)) {
    return (
      '#' +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2] +
      clean[3] +
      clean[3]
    );
  }
  return DEFAULT_UI_GLASS_COLOR;
}

function normalizeBlur(blur: unknown): number {
  const num = Number(blur);
  if (!Number.isFinite(num)) return DEFAULT_UI_GLASS_BLUR;
  return Math.max(0, Math.min(48, Math.round(num)));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex);
  const num = parseInt(norm.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function getStoredUiGlassMode(): UiGlassMode {
  if (typeof window === 'undefined') return 'matte';
  try {
    const val = window.localStorage.getItem(UI_GLASS_STORAGE_KEY);
    if (isValidUiGlassMode(val)) {
      return val;
    }
  } catch {
    // ignore storage access issues
  }
  return 'matte';
}

export function getStoredUiGlassColor(): string {
  if (typeof window === 'undefined') return DEFAULT_UI_GLASS_COLOR;
  try {
    const val = window.localStorage.getItem(UI_GLASS_COLOR_STORAGE_KEY);
    if (val) return normalizeHex(val);
  } catch {
    // ignore
  }
  return DEFAULT_UI_GLASS_COLOR;
}

export function getStoredUiGlassBlur(): number {
  if (typeof window === 'undefined') return DEFAULT_UI_GLASS_BLUR;
  try {
    const val = window.localStorage.getItem(UI_GLASS_BLUR_STORAGE_KEY);
    if (val !== null) return normalizeBlur(val);
  } catch {
    // ignore
  }
  return DEFAULT_UI_GLASS_BLUR;
}

function computeGlassTokens(
  mode: UiGlassMode,
  colorHex: string,
  blurPx: number = DEFAULT_UI_GLASS_BLUR
) {
  const norm = normalizeHex(colorHex);
  const { r: rawR, g: rawG, b: rawB } = hexToRgb(norm);
  // Keep bright user picks readable underneath crisp light UI typography
  const lum = (0.299 * rawR + 0.587 * rawG + 0.114 * rawB) / 255;
  const scale = lum > 0.68 ? 0.56 : lum > 0.5 ? 0.74 : 1;
  const r = clampByte(rawR * scale);
  const g = clampByte(rawG * scale);
  const b = clampByte(rawB * scale);

  const borderR = clampByte(rawR * 0.45 + 145);
  const borderG = clampByte(rawG * 0.45 + 145);
  const borderB = clampByte(rawB * 0.45 + 145);

  if (mode === 'flat') {
    return {
      bg: `rgb(${r}, ${g}, ${b})`,
      subtleBg: `rgb(${clampByte(r * 0.78)}, ${clampByte(g * 0.78)}, ${clampByte(b * 0.78)})`,
      chipBg: `rgb(${clampByte(r + 18)}, ${clampByte(g + 18)}, ${clampByte(b + 18)})`,
      activeBg: `rgb(${clampByte(r + 38)}, ${clampByte(g + 38)}, ${clampByte(b + 38)})`,
      border: `rgb(${clampByte(r + 28)}, ${clampByte(g + 28)}, ${clampByte(b + 28)})`,
    };
  }
  if (mode === 'nocturnal') {
    return {
      bg: `rgb(${clampByte(r * 0.55 + 6)}, ${clampByte(g * 0.62 + 10)}, ${clampByte(b * 0.75 + 22)})`,
      subtleBg: `rgb(${clampByte(r * 0.42 + 4)}, ${clampByte(g * 0.48 + 7)}, ${clampByte(b * 0.62 + 16)})`,
      chipBg: `rgb(${clampByte(r * 0.65 + 12)}, ${clampByte(g * 0.72 + 18)}, ${clampByte(b * 0.85 + 34)})`,
      activeBg: `rgb(${clampByte(r * 0.72 + 22)}, ${clampByte(g * 0.8 + 34)}, ${clampByte(b * 0.92 + 56)})`,
      border: 'rgba(147, 197, 253, 0.38)',
    };
  }
  if (mode === 'diamond') {
    return {
      bg: `rgba(${clampByte(218 + rawR * 0.14)}, ${clampByte(228 + rawG * 0.1)}, ${clampByte(242 + rawB * 0.05)}, 0.72)`,
      subtleBg: `rgba(${clampByte(202 + rawR * 0.14)}, ${clampByte(214 + rawG * 0.1)}, ${clampByte(230 + rawB * 0.06)}, 0.64)`,
      chipBg: `rgba(${clampByte(236 + rawR * 0.07)}, ${clampByte(242 + rawG * 0.05)}, 252, 0.74)`,
      activeBg: `rgba(${clampByte(174 + rawR * 0.14)}, ${clampByte(200 + rawG * 0.12)}, 238, 0.88)`,
      border: 'rgba(255, 255, 255, 0.88)',
    };
  }
  if (mode === 'gold') {
    return {
      bg: `rgba(${clampByte(88 + rawR * 0.25)}, ${clampByte(62 + rawG * 0.18)}, ${clampByte(14 + rawB * 0.08)}, 0.82)`,
      subtleBg: `rgba(${clampByte(64 + rawR * 0.2)}, ${clampByte(44 + rawG * 0.14)}, ${clampByte(10 + rawB * 0.06)}, 0.76)`,
      chipBg: `rgba(${clampByte(126 + rawR * 0.2)}, ${clampByte(88 + rawG * 0.16)}, ${clampByte(20 + rawB * 0.08)}, 0.76)`,
      activeBg: `rgba(${clampByte(176 + rawR * 0.18)}, ${clampByte(126 + rawG * 0.14)}, 26, 0.9)`,
      border: 'rgba(253, 224, 107, 0.58)',
    };
  }
  if (mode === 'silver') {
    return {
      bg: `rgba(${clampByte(72 + rawR * 0.22)}, ${clampByte(80 + rawG * 0.22)}, ${clampByte(92 + rawB * 0.22)}, 0.82)`,
      subtleBg: `rgba(${clampByte(52 + rawR * 0.18)}, ${clampByte(58 + rawG * 0.18)}, ${clampByte(68 + rawB * 0.18)}, 0.76)`,
      chipBg: `rgba(${clampByte(102 + rawR * 0.18)}, ${clampByte(112 + rawG * 0.18)}, ${clampByte(128 + rawB * 0.18)}, 0.76)`,
      activeBg: `rgba(${clampByte(142 + rawR * 0.16)}, ${clampByte(154 + rawG * 0.16)}, ${clampByte(172 + rawB * 0.16)}, 0.88)`,
      border: 'rgba(241, 245, 249, 0.56)',
    };
  }
  if (mode === 'christmas') {
    return {
      bg: `rgba(${clampByte(16 + rawR * 0.22)}, ${clampByte(54 + rawG * 0.16)}, ${clampByte(34 + rawB * 0.12)}, 0.82)`,
      subtleBg: `rgba(${clampByte(98 + rawR * 0.16)}, ${clampByte(18 + rawG * 0.1)}, ${clampByte(28 + rawB * 0.1)}, 0.78)`,
      chipBg: `rgba(${clampByte(24 + rawR * 0.18)}, ${clampByte(78 + rawG * 0.16)}, ${clampByte(48 + rawB * 0.12)}, 0.82)`,
      activeBg: `rgba(${clampByte(185 + rawR * 0.12)}, 28, 44, 0.92)`,
      border: 'rgba(255, 255, 255, 0.62)',
    };
  }
  if (mode === 'newyear2027') {
    return {
      bg: `rgba(${clampByte(11 + rawR * 0.18)}, ${clampByte(15 + rawG * 0.18)}, ${clampByte(36 + rawB * 0.2)}, 0.82)`,
      subtleBg: `rgba(${clampByte(8 + rawR * 0.14)}, ${clampByte(11 + rawG * 0.14)}, ${clampByte(26 + rawB * 0.18)}, 0.78)`,
      chipBg: `rgba(${clampByte(22 + rawR * 0.18)}, ${clampByte(28 + rawG * 0.18)}, ${clampByte(62 + rawB * 0.2)}, 0.82)`,
      activeBg: 'rgba(217, 152, 18, 0.9)',
      border: 'rgba(251, 191, 36, 0.48)',
    };
  }
  if (mode === 'zelda-hyrule') {
    return {
      bg: 'rgba(10, 44, 30, 0.84)',
      subtleBg: 'rgba(7, 30, 21, 0.78)',
      chipBg: 'rgba(16, 68, 46, 0.82)',
      activeBg: 'rgba(202, 138, 4, 0.9)',
      border: 'rgba(250, 204, 21, 0.56)',
    };
  }
  if (mode === 'cyberpunk-edgerunners') {
    return {
      bg: 'rgba(16, 17, 30, 0.84)',
      subtleBg: 'rgba(10, 11, 22, 0.78)',
      chipBg: 'rgba(28, 32, 54, 0.84)',
      activeBg: 'rgba(234, 179, 8, 0.92)',
      border: 'rgba(250, 204, 21, 0.64)',
    };
  }
  if (mode === 'jjk-infinity') {
    return {
      bg: 'rgba(18, 12, 42, 0.84)',
      subtleBg: 'rgba(12, 8, 30, 0.78)',
      chipBg: 'rgba(38, 22, 78, 0.82)',
      activeBg: 'rgba(147, 51, 234, 0.9)',
      border: 'rgba(168, 85, 247, 0.58)',
    };
  }
  if (mode === 'stranger-upside') {
    return {
      bg: 'rgba(28, 8, 13, 0.86)',
      subtleBg: 'rgba(18, 5, 9, 0.8)',
      chipBg: 'rgba(54, 14, 22, 0.84)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(239, 68, 68, 0.62)',
    };
  }
  if (mode === 'solo-monarch') {
    return {
      bg: 'rgba(14, 10, 32, 0.86)',
      subtleBg: 'rgba(9, 6, 22, 0.8)',
      chipBg: 'rgba(30, 22, 66, 0.84)',
      activeBg: 'rgba(124, 58, 237, 0.92)',
      border: 'rgba(139, 92, 246, 0.62)',
    };
  }
  if (mode === 'onepiece-sun') {
    return {
      bg: 'rgba(14, 34, 62, 0.84)',
      subtleBg: 'rgba(10, 24, 46, 0.78)',
      chipBg: 'rgba(24, 56, 98, 0.82)',
      activeBg: 'rgba(245, 158, 11, 0.92)',
      border: 'rgba(251, 191, 36, 0.6)',
    };
  }
  if (mode === 'elden-erdtree') {
    return {
      bg: 'rgba(28, 20, 10, 0.86)',
      subtleBg: 'rgba(18, 13, 6, 0.8)',
      chipBg: 'rgba(52, 37, 16, 0.84)',
      activeBg: 'rgba(217, 119, 6, 0.92)',
      border: 'rgba(245, 158, 11, 0.58)',
    };
  }
  if (mode === 'arcane-hextech') {
    return {
      bg: 'rgba(10, 28, 38, 0.84)',
      subtleBg: 'rgba(8, 20, 28, 0.78)',
      chipBg: 'rgba(18, 52, 68, 0.82)',
      activeBg: 'rgba(20, 184, 166, 0.9)',
      border: 'rgba(45, 212, 191, 0.56)',
    };
  }
  if (mode === 'kimetsu-sun') {
    return {
      bg: 'rgba(14, 36, 34, 0.84)',
      subtleBg: 'rgba(26, 12, 18, 0.78)',
      chipBg: 'rgba(22, 58, 54, 0.82)',
      activeBg: 'rgba(225, 29, 72, 0.9)',
      border: 'rgba(244, 63, 94, 0.58)',
    };
  }
  if (mode === 'persona-phantom') {
    return {
      bg: 'rgba(38, 8, 12, 0.88)',
      subtleBg: 'rgba(14, 14, 18, 0.84)',
      chipBg: 'rgba(72, 14, 20, 0.86)',
      activeBg: 'rgba(220, 38, 38, 0.95)',
      border: 'rgba(248, 250, 252, 0.78)',
    };
  }
  if (mode === 'custom-image') {
    return {
      bg: 'rgba(14, 18, 28, 0.62)',
      subtleBg: 'rgba(10, 14, 22, 0.54)',
      chipBg: 'rgba(28, 38, 58, 0.68)',
      activeBg: 'rgba(56, 189, 248, 0.88)',
      border: 'rgba(186, 230, 253, 0.48)',
    };
  }
  if (mode === 'dragonball-saiyan') {
    return {
      bg: 'rgba(10, 24, 54, 0.84)',
      subtleBg: 'rgba(8, 16, 38, 0.78)',
      chipBg: 'rgba(18, 44, 92, 0.82)',
      activeBg: 'rgba(56, 189, 248, 0.92)',
      border: 'rgba(250, 204, 21, 0.65)',
    };
  }
  if (mode === 'hollow-hallownest') {
    return {
      bg: 'rgba(12, 18, 34, 0.86)',
      subtleBg: 'rgba(8, 12, 24, 0.8)',
      chipBg: 'rgba(24, 34, 62, 0.84)',
      activeBg: 'rgba(226, 232, 240, 0.9)',
      border: 'rgba(186, 230, 253, 0.54)',
    };
  }
  if (mode === 'minecraft-nether') {
    return {
      bg: 'rgba(28, 10, 38, 0.86)',
      subtleBg: 'rgba(16, 6, 24, 0.8)',
      chipBg: 'rgba(54, 18, 72, 0.84)',
      activeBg: 'rgba(217, 70, 239, 0.9)',
      border: 'rgba(232, 121, 249, 0.62)',
    };
  }
  if (mode === 'aot-scouts') {
    return {
      bg: 'rgba(16, 34, 24, 0.86)',
      subtleBg: 'rgba(12, 22, 16, 0.8)',
      chipBg: 'rgba(28, 58, 40, 0.82)',
      activeBg: 'rgba(34, 197, 94, 0.88)',
      border: 'rgba(212, 163, 115, 0.62)',
    };
  }
  if (mode === 'spiderverse-glitch') {
    return {
      bg: 'rgba(16, 12, 34, 0.84)',
      subtleBg: 'rgba(10, 8, 22, 0.8)',
      chipBg: 'rgba(36, 18, 56, 0.84)',
      activeBg: 'rgba(244, 63, 94, 0.92)',
      border: 'rgba(34, 211, 238, 0.66)',
    };
  }
  if (mode === 'naruto-sage') {
    return {
      bg: 'rgba(24, 12, 12, 0.86)',
      subtleBg: 'rgba(14, 8, 10, 0.82)',
      chipBg: 'rgba(48, 20, 18, 0.84)',
      activeBg: 'rgba(249, 115, 22, 0.92)',
      border: 'rgba(249, 115, 22, 0.64)',
    };
  }
  if (mode === 'witcher-wolf') {
    return {
      bg: 'rgba(20, 22, 28, 0.86)',
      subtleBg: 'rgba(12, 14, 18, 0.82)',
      chipBg: 'rgba(38, 42, 52, 0.84)',
      activeBg: 'rgba(245, 158, 11, 0.92)',
      border: 'rgba(245, 158, 11, 0.56)',
    };
  }
  if (mode === 'godofwar-ragnarok') {
    return {
      bg: 'rgba(14, 24, 38, 0.86)',
      subtleBg: 'rgba(12, 16, 26, 0.8)',
      chipBg: 'rgba(24, 44, 66, 0.84)',
      activeBg: 'rgba(56, 189, 248, 0.9)',
      border: 'rgba(249, 115, 22, 0.6)',
    };
  }
  if (mode === 'gotham-knight') {
    return {
      bg: 'rgba(14, 15, 20, 0.88)',
      subtleBg: 'rgba(9, 10, 14, 0.84)',
      chipBg: 'rgba(28, 30, 38, 0.86)',
      activeBg: 'rgba(234, 179, 8, 0.92)',
      border: 'rgba(234, 179, 8, 0.56)',
    };
  }
  if (mode === 'chainsaw-devil') {
    return {
      bg: 'rgba(34, 10, 10, 0.88)',
      subtleBg: 'rgba(18, 6, 8, 0.84)',
      chipBg: 'rgba(62, 18, 16, 0.84)',
      activeBg: 'rgba(251, 146, 60, 0.92)',
      border: 'rgba(251, 146, 60, 0.68)',
    };
  }
  if (mode === 'simpsons-springfield') {
    return {
      bg: 'rgba(14, 24, 52, 0.86)',
      subtleBg: 'rgba(10, 17, 38, 0.82)',
      chipBg: 'rgba(30, 46, 92, 0.84)',
      activeBg: 'rgba(234, 179, 8, 0.92)',
      border: 'rgba(250, 204, 21, 0.68)',
    };
  }
  if (mode === 'spongebob-bikinibottom') {
    return {
      bg: 'rgba(8, 38, 48, 0.86)',
      subtleBg: 'rgba(6, 26, 34, 0.82)',
      chipBg: 'rgba(14, 68, 82, 0.82)',
      activeBg: 'rgba(20, 184, 166, 0.9)',
      border: 'rgba(253, 224, 71, 0.64)',
    };
  }
  if (mode === 'adventuretime-ooo') {
    return {
      bg: 'rgba(16, 28, 52, 0.86)',
      subtleBg: 'rgba(12, 20, 38, 0.82)',
      chipBg: 'rgba(28, 52, 92, 0.82)',
      activeBg: 'rgba(56, 189, 248, 0.9)',
      border: 'rgba(244, 114, 182, 0.62)',
    };
  }
  if (mode === 'gravityfalls-mystery') {
    return {
      bg: 'rgba(14, 24, 16, 0.88)',
      subtleBg: 'rgba(10, 16, 11, 0.84)',
      chipBg: 'rgba(26, 44, 28, 0.84)',
      activeBg: 'rgba(234, 179, 8, 0.9)',
      border: 'rgba(234, 179, 8, 0.62)',
    };
  }
  if (mode === 'rickmorty-portal') {
    return {
      bg: 'rgba(10, 26, 22, 0.86)',
      subtleBg: 'rgba(6, 18, 16, 0.82)',
      chipBg: 'rgba(18, 50, 42, 0.84)',
      activeBg: 'rgba(34, 197, 94, 0.9)',
      border: 'rgba(74, 222, 128, 0.66)',
    };
  }
  if (mode === 'ben10-omnitrix') {
    return {
      bg: 'rgba(12, 18, 14, 0.88)',
      subtleBg: 'rgba(8, 12, 10, 0.84)',
      chipBg: 'rgba(22, 36, 26, 0.84)',
      activeBg: 'rgba(34, 197, 94, 0.92)',
      border: 'rgba(34, 197, 94, 0.66)',
    };
  }
  if (mode === 'avatar-elements') {
    return {
      bg: 'rgba(12, 24, 42, 0.86)',
      subtleBg: 'rgba(9, 17, 30, 0.82)',
      chipBg: 'rgba(22, 46, 78, 0.82)',
      activeBg: 'rgba(56, 189, 248, 0.9)',
      border: 'rgba(56, 189, 248, 0.64)',
    };
  }
  if (mode === 'evangelion-eva01') {
    return {
      bg: 'rgba(24, 12, 42, 0.88)',
      subtleBg: 'rgba(14, 8, 26, 0.84)',
      chipBg: 'rgba(46, 22, 78, 0.84)',
      activeBg: 'rgba(168, 85, 247, 0.92)',
      border: 'rgba(74, 222, 128, 0.66)',
    };
  }
  if (mode === 'bleach-bankai') {
    return {
      bg: 'rgba(20, 10, 14, 0.88)',
      subtleBg: 'rgba(12, 6, 9, 0.84)',
      chipBg: 'rgba(42, 16, 24, 0.84)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(239, 68, 68, 0.64)',
    };
  }
  if (mode === 'myhero-plusultra') {
    return {
      bg: 'rgba(12, 28, 32, 0.86)',
      subtleBg: 'rgba(10, 18, 24, 0.82)',
      chipBg: 'rgba(20, 52, 58, 0.82)',
      activeBg: 'rgba(20, 184, 166, 0.9)',
      border: 'rgba(45, 212, 191, 0.62)',
    };
  }
  if (mode === 'jojo-bizarre') {
    return {
      bg: 'rgba(30, 12, 44, 0.86)',
      subtleBg: 'rgba(18, 8, 28, 0.82)',
      chipBg: 'rgba(56, 22, 82, 0.84)',
      activeBg: 'rgba(192, 132, 252, 0.9)',
      border: 'rgba(250, 204, 21, 0.66)',
    };
  }
  if (mode === 'hunter-nen') {
    return {
      bg: 'rgba(10, 30, 26, 0.86)',
      subtleBg: 'rgba(7, 20, 18, 0.82)',
      chipBg: 'rgba(16, 56, 48, 0.82)',
      activeBg: 'rgba(16, 185, 129, 0.9)',
      border: 'rgba(16, 185, 129, 0.62)',
    };
  }
  if (mode === 'deathnote-shinigami') {
    return {
      bg: 'rgba(16, 14, 18, 0.9)',
      subtleBg: 'rgba(10, 9, 12, 0.86)',
      chipBg: 'rgba(34, 24, 28, 0.86)',
      activeBg: 'rgba(220, 38, 38, 0.9)',
      border: 'rgba(220, 38, 38, 0.6)',
    };
  }
  if (mode === 'fma-alchemist') {
    return {
      bg: 'rgba(28, 12, 12, 0.88)',
      subtleBg: 'rgba(18, 8, 8, 0.84)',
      chipBg: 'rgba(54, 22, 20, 0.84)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(251, 191, 36, 0.64)',
    };
  }
  if (mode === 'mob-psycho100') {
    return {
      bg: 'rgba(18, 12, 38, 0.86)',
      subtleBg: 'rgba(12, 8, 26, 0.82)',
      chipBg: 'rgba(38, 22, 74, 0.84)',
      activeBg: 'rgba(232, 121, 249, 0.9)',
      border: 'rgba(34, 211, 238, 0.64)',
    };
  }
  if (mode === 'cowboy-bebop') {
    return {
      bg: 'rgba(28, 14, 14, 0.88)',
      subtleBg: 'rgba(18, 9, 10, 0.84)',
      chipBg: 'rgba(54, 26, 24, 0.84)',
      activeBg: 'rgba(249, 115, 22, 0.92)',
      border: 'rgba(249, 115, 22, 0.62)',
    };
  }
  if (mode === 'mario-mushroom') {
    return {
      bg: 'rgba(26, 14, 34, 0.86)',
      subtleBg: 'rgba(16, 10, 24, 0.82)',
      chipBg: 'rgba(52, 24, 48, 0.84)',
      activeBg: 'rgba(239, 68, 68, 0.92)',
      border: 'rgba(250, 204, 21, 0.68)',
    };
  }
  if (mode === 'sonic-greenhill') {
    return {
      bg: 'rgba(10, 24, 56, 0.86)',
      subtleBg: 'rgba(7, 16, 40, 0.82)',
      chipBg: 'rgba(18, 46, 98, 0.84)',
      activeBg: 'rgba(59, 130, 246, 0.92)',
      border: 'rgba(250, 204, 21, 0.68)',
    };
  }
  if (mode === 'pokemon-pokeball') {
    return {
      bg: 'rgba(28, 14, 20, 0.86)',
      subtleBg: 'rgba(18, 10, 16, 0.82)',
      chipBg: 'rgba(54, 24, 34, 0.84)',
      activeBg: 'rgba(239, 68, 68, 0.92)',
      border: 'rgba(250, 204, 21, 0.66)',
    };
  }
  if (mode === 'undertale-soul') {
    return {
      bg: 'rgba(8, 8, 12, 0.92)',
      subtleBg: 'rgba(4, 4, 8, 0.9)',
      chipBg: 'rgba(24, 18, 24, 0.9)',
      activeBg: 'rgba(220, 38, 38, 0.94)',
      border: 'rgba(248, 250, 252, 0.78)',
    };
  }
  if (mode === 'fnaf-fazbear') {
    return {
      bg: 'rgba(16, 12, 26, 0.9)',
      subtleBg: 'rgba(10, 8, 18, 0.86)',
      chipBg: 'rgba(32, 22, 52, 0.86)',
      activeBg: 'rgba(168, 85, 247, 0.9)',
      border: 'rgba(34, 211, 238, 0.56)',
    };
  }
  if (mode === 'stardew-valley') {
    return {
      bg: 'rgba(18, 32, 22, 0.86)',
      subtleBg: 'rgba(12, 22, 16, 0.82)',
      chipBg: 'rgba(34, 58, 38, 0.84)',
      activeBg: 'rgba(34, 197, 94, 0.9)',
      border: 'rgba(245, 158, 11, 0.64)',
    };
  }
  if (mode === 'halo-spartan') {
    return {
      bg: 'rgba(18, 28, 20, 0.88)',
      subtleBg: 'rgba(12, 18, 14, 0.84)',
      chipBg: 'rgba(34, 52, 36, 0.84)',
      activeBg: 'rgba(132, 204, 22, 0.9)',
      border: 'rgba(56, 189, 248, 0.62)',
    };
  }
  if (mode === 'doom-slayer') {
    return {
      bg: 'rgba(30, 10, 8, 0.9)',
      subtleBg: 'rgba(18, 6, 5, 0.86)',
      chipBg: 'rgba(58, 18, 12, 0.86)',
      activeBg: 'rgba(249, 115, 22, 0.94)',
      border: 'rgba(249, 115, 22, 0.7)',
    };
  }
  if (mode === 'portal-aperture') {
    return {
      bg: 'rgba(18, 24, 34, 0.88)',
      subtleBg: 'rgba(12, 16, 24, 0.84)',
      chipBg: 'rgba(32, 44, 62, 0.86)',
      activeBg: 'rgba(14, 165, 233, 0.92)',
      border: 'rgba(14, 165, 233, 0.66)',
    };
  }
  if (mode === 'starwars-saber') {
    return {
      bg: 'rgba(10, 14, 28, 0.88)',
      subtleBg: 'rgba(6, 9, 18, 0.84)',
      chipBg: 'rgba(22, 30, 56, 0.86)',
      activeBg: 'rgba(56, 189, 248, 0.92)',
      border: 'rgba(56, 189, 248, 0.64)',
    };
  }
  if (mode === 'matrix-code') {
    return {
      bg: 'rgba(6, 18, 10, 0.9)',
      subtleBg: 'rgba(4, 12, 7, 0.86)',
      chipBg: 'rgba(12, 36, 20, 0.86)',
      activeBg: 'rgba(34, 197, 94, 0.9)',
      border: 'rgba(34, 197, 94, 0.64)',
    };
  }
  if (mode === 'backtothefuture-delorean') {
    return {
      bg: 'rgba(14, 20, 38, 0.88)',
      subtleBg: 'rgba(10, 14, 28, 0.84)',
      chipBg: 'rgba(26, 36, 68, 0.86)',
      activeBg: 'rgba(249, 115, 22, 0.92)',
      border: 'rgba(56, 189, 248, 0.66)',
    };
  }
  if (mode === 'jurassic-park') {
    return {
      bg: 'rgba(22, 16, 10, 0.88)',
      subtleBg: 'rgba(14, 10, 7, 0.84)',
      chipBg: 'rgba(44, 28, 16, 0.86)',
      activeBg: 'rgba(245, 158, 11, 0.92)',
      border: 'rgba(245, 158, 11, 0.66)',
    };
  }
  if (mode === 'ghostbusters-ectoplasm') {
    return {
      bg: 'rgba(12, 22, 18, 0.88)',
      subtleBg: 'rgba(8, 15, 12, 0.84)',
      chipBg: 'rgba(22, 44, 34, 0.84)',
      activeBg: 'rgba(74, 222, 128, 0.9)',
      border: 'rgba(74, 222, 128, 0.64)',
    };
  }
  if (mode === 'johnwick-continental') {
    return {
      bg: 'rgba(18, 12, 24, 0.9)',
      subtleBg: 'rgba(11, 8, 16, 0.86)',
      chipBg: 'rgba(36, 24, 48, 0.86)',
      activeBg: 'rgba(234, 179, 8, 0.92)',
      border: 'rgba(234, 179, 8, 0.64)',
    };
  }
  if (mode === 'lotr-onering') {
    return {
      bg: 'rgba(18, 18, 12, 0.88)',
      subtleBg: 'rgba(11, 12, 8, 0.84)',
      chipBg: 'rgba(34, 34, 20, 0.86)',
      activeBg: 'rgba(245, 158, 11, 0.92)',
      border: 'rgba(245, 158, 11, 0.62)',
    };
  }
  if (mode === 'tron-grid') {
    return {
      bg: 'rgba(8, 16, 26, 0.9)',
      subtleBg: 'rgba(5, 10, 18, 0.86)',
      chipBg: 'rgba(14, 34, 52, 0.86)',
      activeBg: 'rgba(34, 211, 238, 0.92)',
      border: 'rgba(34, 211, 238, 0.68)',
    };
  }
  if (mode === 'toy-story') {
    return {
      bg: 'rgba(16, 28, 52, 0.86)',
      subtleBg: 'rgba(11, 20, 38, 0.82)',
      chipBg: 'rgba(30, 52, 92, 0.84)',
      activeBg: 'rgba(56, 189, 248, 0.9)',
      border: 'rgba(168, 85, 247, 0.64)',
    };
  }
  if (mode === 'interstellar-gargantua') {
    return {
      bg: 'rgba(10, 10, 16, 0.92)',
      subtleBg: 'rgba(6, 6, 11, 0.88)',
      chipBg: 'rgba(24, 22, 34, 0.88)',
      activeBg: 'rgba(251, 191, 36, 0.92)',
      border: 'rgba(251, 191, 36, 0.62)',
    };
  }
  if (mode === 'breakingbad-crystal') {
    return {
      bg: 'rgba(12, 24, 36, 0.88)',
      subtleBg: 'rgba(8, 16, 24, 0.84)',
      chipBg: 'rgba(20, 44, 66, 0.84)',
      activeBg: 'rgba(56, 189, 248, 0.92)',
      border: 'rgba(56, 189, 248, 0.66)',
    };
  }
  if (mode === 'squidgame-arena') {
    return {
      bg: 'rgba(24, 10, 22, 0.88)',
      subtleBg: 'rgba(14, 7, 15, 0.84)',
      chipBg: 'rgba(46, 18, 40, 0.84)',
      activeBg: 'rgba(236, 72, 153, 0.92)',
      border: 'rgba(236, 72, 153, 0.66)',
    };
  }
  if (mode === 'mandalorian-beskar') {
    return {
      bg: 'rgba(20, 24, 30, 0.9)',
      subtleBg: 'rgba(13, 16, 20, 0.86)',
      chipBg: 'rgba(38, 44, 54, 0.86)',
      activeBg: 'rgba(245, 158, 11, 0.9)',
      border: 'rgba(203, 213, 225, 0.64)',
    };
  }
  if (mode === 'theboys-vought') {
    return {
      bg: 'rgba(14, 20, 36, 0.88)',
      subtleBg: 'rgba(10, 14, 26, 0.84)',
      chipBg: 'rgba(28, 36, 62, 0.86)',
      activeBg: 'rgba(239, 68, 68, 0.92)',
      border: 'rgba(239, 68, 68, 0.66)',
    };
  }
  if (mode === 'peakyblinders-garrison') {
    return {
      bg: 'rgba(22, 16, 14, 0.9)',
      subtleBg: 'rgba(14, 10, 9, 0.86)',
      chipBg: 'rgba(42, 30, 24, 0.86)',
      activeBg: 'rgba(217, 119, 6, 0.92)',
      border: 'rgba(217, 119, 6, 0.6)',
    };
  }
  if (mode === 'wednesday-nevermore') {
    return {
      bg: 'rgba(14, 12, 22, 0.92)',
      subtleBg: 'rgba(9, 8, 15, 0.88)',
      chipBg: 'rgba(28, 22, 44, 0.88)',
      activeBg: 'rgba(139, 92, 246, 0.9)',
      border: 'rgba(226, 232, 240, 0.62)',
    };
  }
  if (mode === 'fallout-vaulttec') {
    return {
      bg: 'rgba(12, 26, 36, 0.88)',
      subtleBg: 'rgba(8, 18, 24, 0.84)',
      chipBg: 'rgba(20, 48, 64, 0.86)',
      activeBg: 'rgba(34, 197, 94, 0.9)',
      border: 'rgba(250, 204, 21, 0.62)',
    };
  }
  if (mode === 'gta-vicecity') {
    return {
      bg: 'rgba(24, 12, 36, 0.86)',
      subtleBg: 'rgba(15, 8, 24, 0.82)',
      chipBg: 'rgba(46, 20, 68, 0.84)',
      activeBg: 'rgba(244, 114, 182, 0.92)',
      border: 'rgba(34, 211, 238, 0.66)',
    };
  }
  if (mode === 'rdr2-outlaw') {
    return {
      bg: 'rgba(28, 12, 10, 0.9)',
      subtleBg: 'rgba(18, 8, 7, 0.86)',
      chipBg: 'rgba(54, 22, 18, 0.86)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(245, 158, 11, 0.66)',
    };
  }
  if (mode === 'cuphead-inkwell') {
    return {
      bg: 'rgba(28, 16, 14, 0.9)',
      subtleBg: 'rgba(18, 11, 10, 0.86)',
      chipBg: 'rgba(52, 28, 22, 0.86)',
      activeBg: 'rgba(239, 68, 68, 0.92)',
      border: 'rgba(251, 191, 36, 0.68)',
    };
  }
  if (mode === 'kirby-dreamland') {
    return {
      bg: 'rgba(28, 14, 34, 0.86)',
      subtleBg: 'rgba(18, 10, 24, 0.82)',
      chipBg: 'rgba(54, 26, 66, 0.84)',
      activeBg: 'rgba(244, 114, 182, 0.92)',
      border: 'rgba(253, 224, 71, 0.68)',
    };
  }
  if (mode === 'resident-umbrella') {
    return {
      bg: 'rgba(22, 10, 12, 0.9)',
      subtleBg: 'rgba(14, 7, 8, 0.86)',
      chipBg: 'rgba(44, 16, 20, 0.88)',
      activeBg: 'rgba(220, 38, 38, 0.92)',
      border: 'rgba(220, 38, 38, 0.68)',
    };
  }
  if (mode === 'lastofus-fireflies') {
    return {
      bg: 'rgba(18, 26, 16, 0.88)',
      subtleBg: 'rgba(12, 18, 11, 0.84)',
      chipBg: 'rgba(34, 48, 28, 0.86)',
      activeBg: 'rgba(132, 204, 22, 0.9)',
      border: 'rgba(250, 204, 21, 0.6)',
    };
  }
  if (mode === 'pacman-arcade') {
    return {
      bg: 'rgba(8, 12, 32, 0.92)',
      subtleBg: 'rgba(5, 8, 22, 0.88)',
      chipBg: 'rgba(16, 26, 66, 0.88)',
      activeBg: 'rgba(250, 204, 21, 0.92)',
      border: 'rgba(59, 130, 246, 0.72)',
    };
  }
  if (mode === 'metroid-samus') {
    return {
      bg: 'rgba(26, 14, 16, 0.9)',
      subtleBg: 'rgba(16, 9, 12, 0.86)',
      chipBg: 'rgba(52, 24, 26, 0.86)',
      activeBg: 'rgba(249, 115, 22, 0.92)',
      border: 'rgba(34, 211, 238, 0.66)',
    };
  }
  if (mode === 'frosted') {
    const tokens = computeFrostedLiquidTokens(norm, blurPx);
    return {
      bg: tokens.bg,
      subtleBg: tokens.subtleBg,
      chipBg: tokens.chipBg,
      activeBg: tokens.activeBg,
      border: tokens.border,
    };
  }
  if (mode === 'liquid') {
    return {
      bg: `rgba(${r}, ${g}, ${b}, 0.56)`,
      subtleBg: `rgba(${clampByte(r * 0.72)}, ${clampByte(g * 0.72)}, ${clampByte(b * 0.72)}, 0.46)`,
      chipBg: `rgba(${clampByte(r + 22)}, ${clampByte(g + 22)}, ${clampByte(b + 22)}, 0.64)`,
      activeBg: `rgba(${clampByte(r + 58)}, ${clampByte(g + 58)}, ${clampByte(b + 58)}, 0.76)`,
      border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.34)`,
    };
  }
  return {
    bg: `rgba(${r}, ${g}, ${b}, 0.68)`,
    subtleBg: `rgba(${clampByte(r * 0.74)}, ${clampByte(g * 0.74)}, ${clampByte(b * 0.74)}, 0.60)`,
    chipBg: `rgba(${clampByte(r + 24)}, ${clampByte(g + 24)}, ${clampByte(b + 24)}, 0.66)`,
    activeBg: `rgba(${clampByte(r + 54)}, ${clampByte(g + 54)}, ${clampByte(b + 54)}, 0.78)`,
    border: `rgba(${borderR}, ${borderG}, ${borderB}, 0.26)`,
  };
}

function computeBlurFilterStrings(mode: UiGlassMode, blurPx: number): { main: string; subtle: string } {
  const b = normalizeBlur(blurPx);
  const sub = Math.max(0, Math.round(b * 0.72));
  if (mode === 'flat' || mode === 'nocturnal') {
    return { main: 'none', subtle: 'none' };
  }
  if (mode === 'diamond') {
    return {
      main: `blur(${b}px) saturate(142%) brightness(1.06)`,
      subtle: `blur(${sub}px) saturate(132%) brightness(1.04)`,
    };
  }
  if (mode === 'gold') {
    const gb = Math.max(0, Math.round(b * 0.6));
    const gsub = Math.max(0, Math.round(b * 0.4));
    return {
      main: `blur(${gb}px) saturate(135%) contrast(1.06)`,
      subtle: `blur(${gsub}px) saturate(125%)`,
    };
  }
  if (mode === 'silver') {
    const sb = Math.max(0, Math.round(b * 0.6));
    const ssub = Math.max(0, Math.round(b * 0.4));
    return {
      main: `blur(${sb}px) saturate(110%) contrast(1.08)`,
      subtle: `blur(${ssub}px) contrast(1.05)`,
    };
  }
  if (mode === 'christmas') {
    const cb = Math.max(0, Math.round(b * 0.75));
    const csub = Math.max(0, Math.round(b * 0.52));
    return {
      main: `blur(${cb}px) saturate(132%) brightness(1.03)`,
      subtle: `blur(${csub}px) saturate(124%)`,
    };
  }
  if (mode === 'frutiger-aero') {
    const ab = Math.max(8, Math.round(b * 0.92));
    const asub = Math.max(6, Math.round(b * 0.68));
    return {
      main: `blur(${ab}px) saturate(148%) brightness(1.04)`,
      subtle: `blur(${asub}px) saturate(135%) brightness(1.02)`,
    };
  }
  if (mode === 'win7-aero') {
    const wb = Math.max(8, Math.round(b * 0.85));
    const wsub = Math.max(6, Math.round(b * 0.56));
    return {
      main: `blur(${wb}px) saturate(138%) brightness(1.04)`,
      subtle: `blur(${wsub}px) saturate(124%)`,
    };
  }
  if (mode === 'aqua-gloss-nature') {
    const nb = Math.max(8, Math.round(b * 0.9));
    const nsub = Math.max(6, Math.round(b * 0.65));
    return {
      main: `blur(${nb}px) saturate(158%) brightness(1.05)`,
      subtle: `blur(${nsub}px) saturate(142%) brightness(1.03)`,
    };
  }
  if (mode === 'vampyre-darth') {
    const vb = Math.max(6, Math.round(b * 0.8));
    const vsub = Math.max(4, Math.round(b * 0.56));
    return {
      main: `blur(${vb}px) saturate(138%) contrast(1.12) brightness(0.92)`,
      subtle: `blur(${vsub}px) saturate(126%) contrast(1.08) brightness(0.94)`,
    };
  }
  if (mode === 'cinema') {
    const cb = Math.max(6, Math.round(b * 0.82));
    const csub = Math.max(4, Math.round(b * 0.55));
    return {
      main: `blur(${cb}px) saturate(142%) contrast(1.08) brightness(0.96)`,
      subtle: `blur(${csub}px) saturate(128%) contrast(1.05) brightness(0.96)`,
    };
  }
  if (mode === 'newyear2027' || isUnlockableThemeId(mode)) {
    const nb = Math.max(0, Math.round(b * 0.72));
    const nsub = Math.max(0, Math.round(b * 0.5));
    return {
      main: `blur(${nb}px) saturate(136%) contrast(1.06)`,
      subtle: `blur(${nsub}px) saturate(124%)`,
    };
  }
  if (mode === 'frosted') {
    const optics = computeLiquidGlassOptics(b);
    const contrastStr = (optics.contrastPct / 100).toFixed(2);
    return {
      main: `blur(${optics.blurPx}px) saturate(${optics.saturationPct}%) contrast(${contrastStr}) brightness(1.03)`,
      subtle: `blur(${sub}px) saturate(${Math.max(128, optics.saturationPct - 16)}%) brightness(1.02)`,
    };
  }
  if (mode === 'liquid') {
    const lb = Math.max(0, Math.round(b * 0.7));
    const lsub = Math.max(0, Math.round(b * 0.5));
    return {
      main: `blur(${lb}px) saturate(118%) contrast(1.08)`,
      subtle: `blur(${lsub}px) contrast(1.05)`,
    };
  }
  return {
    main: `blur(${b}px) saturate(112%) contrast(1.03)`,
    subtle: `blur(${sub}px) saturate(108%)`,
  };
}

export function getGlassModePreviewStyle(
  mode: UiGlassMode,
  colorHex: string,
  blurPx: number = DEFAULT_UI_GLASS_BLUR
): React.CSSProperties {
  const norm = normalizeHex(colorHex);
  const isDefault = norm === DEFAULT_UI_GLASS_COLOR;
  const tokens = isDefault ? null : computeGlassTokens(mode, norm, blurPx);
  const blurFilters = computeBlurFilterStrings(mode, blurPx);

  if (mode === 'flat') {
    return {
      backgroundColor: tokens ? tokens.bg : '#27272c',
      backgroundImage: 'none',
      boxShadow: 'none',
      borderColor: tokens ? tokens.border : '#3f3f46',
      backdropFilter: 'none',
    };
  }
  if (mode === 'gold') {
    return {
      backgroundColor: '#7a5610',
      backgroundImage:
        'linear-gradient(125deg, #9a6e14 0%, #f7dc7a 28%, #704d0c 52%, #fef0aa 70%, #b7861e 100%)',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 248, 198, 0.8), inset 0 -1px 1px rgba(90, 56, 4, 0.7), 0 4px 14px rgba(234, 179, 8, 0.35)',
      borderColor: 'rgba(253, 224, 107, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'silver') {
    return {
      backgroundColor: '#646d7a',
      backgroundImage:
        'linear-gradient(125deg, #64748b 0%, #f1f5f9 28%, #475569 52%, #ffffff 70%, #94a3b8 100%)',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.88), inset 0 -1px 1px rgba(30, 41, 59, 0.65), 0 4px 14px rgba(203, 213, 225, 0.28)',
      borderColor: 'rgba(241, 245, 249, 0.82)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'diamond') {
    return {
      backgroundColor: '#e8f0fa',
      backgroundImage: `url("data:image/svg+xml,${DIAMOND_PREVIEW_SVG}"), linear-gradient(135deg, rgba(255,255,255,0.88) 0%, rgba(219,234,254,0.68) 55%, rgba(255,255,255,0.9) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.98), inset 0 -1px 1px rgba(148, 163, 184, 0.4), 0 4px 14px rgba(186, 230, 253, 0.45)',
      borderColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'nocturnal') {
    return {
      backgroundColor: '#0c1120',
      backgroundImage: `url("data:image/svg+xml,${NOCTURNAL_PREVIEW_SVG}")`,
      backgroundSize: 'cover',
      boxShadow:
        '0 0 14px rgba(147, 197, 253, 0.35), inset 0 0 10px rgba(186, 230, 253, 0.16)',
      borderColor: 'rgba(147, 197, 253, 0.58)',
      backdropFilter: 'none',
    };
  }
  if (mode === 'christmas') {
    return {
      backgroundColor: '#14422a',
      backgroundImage: `url("data:image/svg+xml,${CHRISTMAS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(185, 28, 44, 0.85) 0%, rgba(20, 83, 45, 0.88) 52%, rgba(255, 255, 255, 0.25) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 2px 2px rgba(255, 255, 255, 0.82), inset 0 -1px 1px rgba(153, 27, 27, 0.7), 0 4px 14px rgba(220, 38, 38, 0.3)',
      borderColor: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'newyear2027') {
    return {
      backgroundColor: '#080b1c',
      backgroundImage: `url("data:image/svg+xml,${NEWYEAR_2027_PREVIEW_SVG}"), radial-gradient(circle at 25% 25%, rgba(251, 191, 36, 0.32) 0%, rgba(56, 189, 248, 0.18) 45%, rgba(8, 11, 28, 0.95) 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        '0 0 16px rgba(251, 191, 36, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.55)',
      borderColor: 'rgba(251, 191, 36, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'frutiger-aero') {
    return {
      backgroundColor: '#0a485e',
      backgroundImage:
        'linear-gradient(155deg, rgba(255, 255, 255, 0.42) 0%, rgba(165, 243, 252, 0.16) 28%, rgba(6, 78, 96, 0.28) 54%, rgba(52, 211, 153, 0.24) 100%), url("/assets/aistudio/seedream-4_1__1d5e79e6.jpg")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.85), inset 0 -1px 1px rgba(34, 211, 238, 0.42), 0 4px 16px rgba(34, 211, 238, 0.35)',
      borderColor: 'rgba(186, 244, 255, 0.86)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'win7-aero') {
    return {
      backgroundColor: '#0544a6',
      backgroundImage:
        'linear-gradient(132deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.1) 42%, rgba(255,255,255,0.44) 48%, rgba(255,255,255,0.04) 100%), radial-gradient(circle at 18% 15%, #3be1ff 0%, rgba(19,164,229,0.5) 36%, transparent 65%), radial-gradient(circle at 86% 68%, #1fd99a 0%, rgba(14,158,154,0.45) 40%, #032d74 100%)',
      boxShadow:
        'inset 0 1px 0 rgba(255,255,255,0.94), inset 0 0 0 1px rgba(255,255,255,0.52), 0 4px 14px rgba(4, 42, 92, 0.45)',
      borderColor: 'rgba(32, 78, 130, 0.88)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'aqua-gloss-nature') {
    return {
      backgroundColor: '#1f4f22',
      backgroundImage:
        'radial-gradient(circle at 26% 24%, rgba(242, 250, 198, 0.92) 0%, rgba(186, 224, 96, 0.56) 28%, transparent 56%), radial-gradient(circle at 76% 72%, rgba(20, 128, 52, 0.92) 0%, rgba(10, 74, 28, 0.88) 44%, transparent 72%), linear-gradient(155deg, #2d4c24 0%, #5b7c36 52%, #b8c948 100%)',
      boxShadow:
        'inset 0 1.5px 1px rgba(255, 255, 255, 0.92), inset 0 0 0 2px rgba(236, 255, 240, 0.46), 0 4px 16px rgba(22, 86, 36, 0.42)',
      borderColor: 'rgba(232, 255, 232, 0.88)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'vampyre-darth') {
    const VAMPYRE_PREVIEW_SVG = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><circle cx="48" cy="24" r="14" fill="#9b0f22" fill-opacity="0.58"/><circle cx="48" cy="24" r="10" fill="#dc2626" fill-opacity="0.34"/><path d="M0 0 H96 V8 Q90 22 86 10 Q80 28 76 9 Q70 16 66 7 Q58 24 54 8 Q46 18 42 7 Q34 30 30 9 Q22 19 18 7 Q10 24 6 8 Q2 14 0 8 Z" fill="#8b0a1a"/><path d="M18 32 Q24 26 28 31 Q32 26 38 32 Q32 31 28 36 Q24 31 18 32 Z" fill="#090508"/><path d="M62 20 Q67 15 70 19 Q73 15 78 20 Q73 19 70 23 Q67 19 62 20 Z" fill="#090508"/><rect x="10" y="50" width="22" height="10" rx="1" fill="#2a1218" stroke="#b98a4a" stroke-width="0.9"/><rect x="74" y="42" width="6" height="18" fill="#efe2c8"/><path d="M77 35 Q80 39 77 42 Q74 39 77 35 Z" fill="#fbbf24"/></svg>`
    );
    return {
      backgroundColor: '#09050a',
      backgroundImage: `url("data:image/svg+xml,${VAMPYRE_PREVIEW_SVG}"), radial-gradient(circle at 50% 34%, rgba(155, 15, 34, 0.42) 0%, rgba(40, 8, 22, 0.88) 54%, #070408 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 1px 0 rgba(238, 198, 134, 0.52), 0 0 16px rgba(155, 15, 34, 0.48), 0 4px 14px rgba(0, 0, 0, 0.72)',
      borderColor: 'rgba(186, 138, 74, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'cinema') {
    const CINEMA_PREVIEW_SVG = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 96 64"><polygon points="0,8 96,42 96,64 0,18" fill="#fde68a" fill-opacity="0.18"/><path d="M0 0 H18 Q12 32 16 64 H0 Z" fill="#7f1d1d"/><path d="M96 0 H78 Q84 32 80 64 H96 Z" fill="#7f1d1d"/><path d="M0 0 H96 V10 Q84 16 72 10 Q60 16 48 10 Q36 16 24 10 Q12 16 0 10 Z" fill="#991b1b" stroke="#f6c453" stroke-width="0.9"/><rect x="26" y="24" width="44" height="22" rx="3" fill="#2c0b12" stroke="#f6c453" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="26" cy="35" r="3" fill="#0d0306"/><circle cx="70" cy="35" r="3" fill="#0d0306"/><circle cx="38" cy="24" r="1.4" fill="#fde047"/><circle cx="48" cy="24" r="1.4" fill="#fde047"/><circle cx="58" cy="24" r="1.4" fill="#fde047"/><rect x="10" y="46" width="12" height="15" rx="1" fill="#dc2626"/><rect x="13" y="46" width="2.5" height="15" fill="#fff7ed"/><rect x="18" y="46" width="2.5" height="15" fill="#fff7ed"/><circle cx="13" cy="45" r="2.6" fill="#fef08a"/><circle cx="16.5" cy="43.5" r="2.8" fill="#fde047"/><circle cx="20" cy="45" r="2.4" fill="#fef08a"/><rect x="75" y="43" width="11" height="18" rx="1.5" fill="#ef4444"/><rect x="78" y="43" width="2.5" height="18" fill="#fff7ed"/><path d="M81 43 L84 35" stroke="#fde047" stroke-width="1.4"/></svg>`
    );
    return {
      backgroundColor: '#160409',
      backgroundImage: `url("data:image/svg+xml,${CINEMA_PREVIEW_SVG}"), radial-gradient(circle at 50% 34%, rgba(246, 196, 83, 0.28) 0%, rgba(127, 29, 29, 0.65) 54%, #100307 100%)`,
      backgroundSize: 'cover',
      boxShadow:
        'inset 0 1px 0 rgba(254, 240, 138, 0.65), 0 0 16px rgba(246, 196, 83, 0.34), 0 4px 14px rgba(0, 0, 0, 0.72)',
      borderColor: 'rgba(246, 196, 83, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'zelda-hyrule') {
    return {
      backgroundColor: '#0b3222',
      backgroundImage: `url("data:image/svg+xml,${ZELDA_PREVIEW_SVG}"), linear-gradient(135deg, rgba(16,185,129,0.28) 0%, rgba(10,44,30,0.92) 60%, rgba(234,179,8,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(234, 179, 8, 0.35), inset 0 1px 1px rgba(254, 240, 138, 0.45)',
      borderColor: 'rgba(250, 204, 21, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'cyberpunk-edgerunners') {
    return {
      backgroundColor: '#101222',
      backgroundImage: `url("data:image/svg+xml,${CYBERPUNK_PREVIEW_SVG}"), linear-gradient(135deg, rgba(250,204,21,0.24) 0%, rgba(16,17,30,0.94) 55%, rgba(6,182,212,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(250, 204, 21, 0.36), inset 0 1px 1px rgba(6, 182, 212, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'jjk-infinity') {
    return {
      backgroundColor: '#120c2c',
      backgroundImage: `url("data:image/svg+xml,${JJK_PREVIEW_SVG}"), radial-gradient(circle at 30% 30%, rgba(168,85,247,0.34), rgba(18,12,42,0.94) 65%, rgba(56,189,248,0.24))`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(168, 85, 247, 0.42), inset 0 1px 1px rgba(125, 211, 252, 0.45)',
      borderColor: 'rgba(168, 85, 247, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'stranger-upside') {
    return {
      backgroundColor: '#1a060a',
      backgroundImage: `url("data:image/svg+xml,${STRANGER_PREVIEW_SVG}"), linear-gradient(150deg, rgba(239,68,68,0.32) 0%, rgba(20,5,8,0.95) 60%, rgba(153,27,27,0.4) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(239, 68, 68, 0.4), inset 0 1px 1px rgba(252, 165, 165, 0.4)',
      borderColor: 'rgba(239, 68, 68, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'solo-monarch') {
    return {
      backgroundColor: '#0e0a20',
      backgroundImage: `url("data:image/svg+xml,${SOLO_PREVIEW_SVG}"), radial-gradient(circle at 50% 45%, rgba(139,92,246,0.35), rgba(9,6,22,0.96) 72%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(139, 92, 246, 0.42), inset 0 1px 1px rgba(96, 165, 250, 0.45)',
      borderColor: 'rgba(139, 92, 246, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'onepiece-sun') {
    return {
      backgroundColor: '#0e223e',
      backgroundImage: `url("data:image/svg+xml,${ONEPIECE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.3) 0%, rgba(14,34,62,0.9) 55%, rgba(14,165,233,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(251, 191, 36, 0.35), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(251, 191, 36, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'elden-erdtree') {
    return {
      backgroundColor: '#1a1308',
      backgroundImage: `url("data:image/svg+xml,${ELDEN_PREVIEW_SVG}"), linear-gradient(145deg, rgba(245,158,11,0.32) 0%, rgba(24,17,7,0.94) 58%, rgba(253,224,71,0.22) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(245, 158, 11, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.48)',
      borderColor: 'rgba(245, 158, 11, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'arcane-hextech') {
    return {
      backgroundColor: '#0a1c26',
      backgroundImage: `url("data:image/svg+xml,${ARCANE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(45,212,191,0.3) 0%, rgba(10,28,38,0.94) 55%, rgba(236,72,153,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(45, 212, 191, 0.36), inset 0 1px 1px rgba(244, 114, 182, 0.45)',
      borderColor: 'rgba(45, 212, 191, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'kimetsu-sun') {
    return {
      backgroundColor: '#0e2422',
      backgroundImage: `url("data:image/svg+xml,${KIMETSU_PREVIEW_SVG}"), linear-gradient(135deg, rgba(20,184,166,0.32) 0%, rgba(18,16,22,0.94) 55%, rgba(244,63,94,0.34) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(244, 63, 94, 0.35), inset 0 1px 1px rgba(94, 234, 212, 0.45)',
      borderColor: 'rgba(244, 63, 94, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'persona-phantom') {
    return {
      backgroundColor: '#26080c',
      backgroundImage: `url("data:image/svg+xml,${PERSONA_PREVIEW_SVG}"), linear-gradient(135deg, rgba(220,38,38,0.65) 0%, rgba(14,14,18,0.96) 68%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(220, 38, 38, 0.45), inset 0 1px 1px rgba(248, 250, 252, 0.68)',
      borderColor: 'rgba(248, 250, 252, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'custom-image') {
    const custom = getStoredCustomThemeBackground();
    if (custom.dataUrl) {
      return {
        backgroundColor: '#0e1320',
        backgroundImage: `linear-gradient(135deg, rgba(14,19,32,0.28), rgba(14,19,32,0.45)), url("${custom.dataUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        boxShadow: '0 0 15px rgba(56, 189, 248, 0.36), inset 0 1px 1px rgba(255, 255, 255, 0.45)',
        borderColor: 'rgba(186, 230, 253, 0.72)',
        backdropFilter: blurFilters.main,
      };
    }
    return {
      backgroundColor: '#0e1320',
      backgroundImage: `url("data:image/svg+xml,${CUSTOM_IMAGE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(15,23,42,0.92) 55%, rgba(192,132,252,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(56, 189, 248, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.4)',
      borderColor: 'rgba(186, 230, 253, 0.68)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'dragonball-saiyan') {
    return {
      backgroundColor: '#0a1836',
      backgroundImage: `url("data:image/svg+xml,${DRAGONBALL_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.34) 0%, rgba(10,24,54,0.92) 55%, rgba(250,204,21,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(56, 189, 248, 0.42), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'hollow-hallownest') {
    return {
      backgroundColor: '#0c1222',
      backgroundImage: `url("data:image/svg+xml,${HOLLOW_PREVIEW_SVG}"), radial-gradient(circle at 50% 45%, rgba(186,230,253,0.26), rgba(8,12,24,0.96) 72%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(186, 230, 253, 0.32), inset 0 1px 1px rgba(248, 250, 252, 0.45)',
      borderColor: 'rgba(226, 232, 240, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'minecraft-nether') {
    return {
      backgroundColor: '#1c0a26',
      backgroundImage: `url("data:image/svg+xml,${NETHER_PREVIEW_SVG}"), linear-gradient(135deg, rgba(217,70,239,0.32) 0%, rgba(16,6,24,0.95) 58%, rgba(251,146,60,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(217, 70, 239, 0.42), inset 0 1px 1px rgba(240, 171, 252, 0.48)',
      borderColor: 'rgba(232, 121, 249, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'aot-scouts') {
    return {
      backgroundColor: '#102218',
      backgroundImage: `url("data:image/svg+xml,${AOT_PREVIEW_SVG}"), linear-gradient(135deg, rgba(34,197,94,0.28) 0%, rgba(16,34,24,0.94) 58%, rgba(212,163,115,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(34, 197, 94, 0.34), inset 0 1px 1px rgba(248, 250, 252, 0.42)',
      borderColor: 'rgba(212, 163, 115, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'spiderverse-glitch') {
    return {
      backgroundColor: '#100c22',
      backgroundImage: `url("data:image/svg+xml,${SPIDERVERSE_PREVIEW_SVG}"), linear-gradient(135deg, rgba(244,63,94,0.34) 0%, rgba(16,12,34,0.94) 55%, rgba(34,211,238,0.34) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(244, 63, 94, 0.38), inset 0 1px 1px rgba(34, 211, 238, 0.5)',
      borderColor: 'rgba(34, 211, 238, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'naruto-sage') {
    return {
      backgroundColor: '#180c0c',
      backgroundImage: `url("data:image/svg+xml,${NARUTO_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.32) 0%, rgba(20,10,10,0.95) 55%, rgba(220,38,38,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(249, 115, 22, 0.38), inset 0 1px 1px rgba(254, 215, 170, 0.45)',
      borderColor: 'rgba(249, 115, 22, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'witcher-wolf') {
    return {
      backgroundColor: '#14161c',
      backgroundImage: `url("data:image/svg+xml,${WITCHER_PREVIEW_SVG}"), linear-gradient(145deg, rgba(148,163,184,0.22) 0%, rgba(14,16,20,0.95) 58%, rgba(245,158,11,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(245, 158, 11, 0.34), inset 0 1px 1px rgba(226, 232, 240, 0.42)',
      borderColor: 'rgba(245, 158, 11, 0.7)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'godofwar-ragnarok') {
    return {
      backgroundColor: '#0e1826',
      backgroundImage: `url("data:image/svg+xml,${GOW_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.3) 0%, rgba(14,24,38,0.94) 55%, rgba(249,115,22,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.35), inset 0 1px 1px rgba(253, 186, 116, 0.45)',
      borderColor: 'rgba(249, 115, 22, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'gotham-knight') {
    return {
      backgroundColor: '#0e0f14',
      backgroundImage: `url("data:image/svg+xml,${GOTHAM_PREVIEW_SVG}"), linear-gradient(155deg, rgba(100,116,139,0.24) 0%, rgba(9,10,14,0.96) 60%, rgba(234,179,8,0.22) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(234, 179, 8, 0.32), inset 0 1px 1px rgba(254, 240, 138, 0.4)',
      borderColor: 'rgba(234, 179, 8, 0.68)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'chainsaw-devil') {
    return {
      backgroundColor: '#220a0a',
      backgroundImage: `url("data:image/svg+xml,${CHAINSAW_PREVIEW_SVG}"), linear-gradient(135deg, rgba(251,146,60,0.34) 0%, rgba(22,6,8,0.96) 56%, rgba(220,38,38,0.34) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(251, 146, 60, 0.4), inset 0 1px 1px rgba(254, 215, 170, 0.45)',
      borderColor: 'rgba(251, 146, 60, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'simpsons-springfield') {
    return {
      backgroundColor: '#0e1834',
      backgroundImage: `url("data:image/svg+xml,${SIMPSONS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(250,204,21,0.3) 0%, rgba(14,24,52,0.94) 55%, rgba(244,114,182,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(250, 204, 21, 0.38), inset 0 1px 1px rgba(244, 114, 182, 0.45)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'spongebob-bikinibottom') {
    return {
      backgroundColor: '#082630',
      backgroundImage: `url("data:image/svg+xml,${SPONGEBOB_PREVIEW_SVG}"), linear-gradient(135deg, rgba(45,212,191,0.34) 0%, rgba(8,38,48,0.92) 55%, rgba(253,224,71,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(45, 212, 191, 0.38), inset 0 1px 1px rgba(253, 224, 71, 0.48)',
      borderColor: 'rgba(253, 224, 71, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'adventuretime-ooo') {
    return {
      backgroundColor: '#101c34',
      backgroundImage: `url("data:image/svg+xml,${ADVENTURETIME_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.32) 0%, rgba(16,28,52,0.92) 55%, rgba(244,114,182,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.36), inset 0 1px 1px rgba(244, 114, 182, 0.45)',
      borderColor: 'rgba(244, 114, 182, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'gravityfalls-mystery') {
    return {
      backgroundColor: '#0e1810',
      backgroundImage: `url("data:image/svg+xml,${GRAVITYFALLS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(234,179,8,0.28) 0%, rgba(14,24,16,0.94) 58%, rgba(34,197,94,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(234, 179, 8, 0.36), inset 0 1px 1px rgba(74, 222, 128, 0.42)',
      borderColor: 'rgba(234, 179, 8, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'rickmorty-portal') {
    return {
      backgroundColor: '#0a1a16',
      backgroundImage: `url("data:image/svg+xml,${RICKMORTY_PREVIEW_SVG}"), linear-gradient(135deg, rgba(74,222,128,0.32) 0%, rgba(10,26,22,0.94) 56%, rgba(34,211,238,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(74, 222, 128, 0.42), inset 0 1px 1px rgba(163, 230, 53, 0.5)',
      borderColor: 'rgba(74, 222, 128, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'ben10-omnitrix') {
    return {
      backgroundColor: '#0c120e',
      backgroundImage: `url("data:image/svg+xml,${BEN10_PREVIEW_SVG}"), linear-gradient(135deg, rgba(34,197,94,0.32) 0%, rgba(12,18,14,0.95) 58%, rgba(148,163,184,0.22) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(34, 197, 94, 0.4), inset 0 1px 1px rgba(187, 247, 208, 0.44)',
      borderColor: 'rgba(34, 197, 94, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'avatar-elements') {
    return {
      backgroundColor: '#0c182a',
      backgroundImage: `url("data:image/svg+xml,${AVATAR_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.32) 0%, rgba(12,24,42,0.94) 55%, rgba(251,146,60,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(56, 189, 248, 0.38), inset 0 1px 1px rgba(224, 242, 254, 0.48)',
      borderColor: 'rgba(56, 189, 248, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'evangelion-eva01') {
    return {
      backgroundColor: '#180c2a',
      backgroundImage: `url("data:image/svg+xml,${EVANGELION_PREVIEW_SVG}"), linear-gradient(135deg, rgba(168,85,247,0.34) 0%, rgba(24,12,42,0.95) 56%, rgba(74,222,128,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(168, 85, 247, 0.4), inset 0 1px 1px rgba(74, 222, 128, 0.5)',
      borderColor: 'rgba(74, 222, 128, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'bleach-bankai') {
    return {
      backgroundColor: '#140a0e',
      backgroundImage: `url("data:image/svg+xml,${BLEACH_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.32) 0%, rgba(20,10,14,0.95) 56%, rgba(56,189,248,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(239, 68, 68, 0.4), inset 0 1px 1px rgba(125, 211, 252, 0.42)',
      borderColor: 'rgba(239, 68, 68, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'myhero-plusultra') {
    return {
      backgroundColor: '#0c1c20',
      backgroundImage: `url("data:image/svg+xml,${MYHERO_PREVIEW_SVG}"), linear-gradient(135deg, rgba(45,212,191,0.34) 0%, rgba(12,28,32,0.94) 55%, rgba(239,68,68,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(45, 212, 191, 0.38), inset 0 1px 1px rgba(250, 204, 21, 0.46)',
      borderColor: 'rgba(45, 212, 191, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'jojo-bizarre') {
    return {
      backgroundColor: '#1e0c2c',
      backgroundImage: `url("data:image/svg+xml,${JOJO_PREVIEW_SVG}"), linear-gradient(135deg, rgba(192,132,252,0.34) 0%, rgba(30,12,44,0.94) 55%, rgba(250,204,21,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(192, 132, 252, 0.42), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'hunter-nen') {
    return {
      backgroundColor: '#0a1e1a',
      backgroundImage: `url("data:image/svg+xml,${HUNTER_PREVIEW_SVG}"), linear-gradient(135deg, rgba(16,185,129,0.34) 0%, rgba(10,30,26,0.94) 55%, rgba(96,165,250,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(16, 185, 129, 0.38), inset 0 1px 1px rgba(147, 197, 253, 0.46)',
      borderColor: 'rgba(16, 185, 129, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'deathnote-shinigami') {
    return {
      backgroundColor: '#100e12',
      backgroundImage: `url("data:image/svg+xml,${DEATHNOTE_PREVIEW_SVG}"), linear-gradient(145deg, rgba(220,38,38,0.28) 0%, rgba(16,14,18,0.96) 60%, rgba(148,163,184,0.22) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(220, 38, 38, 0.36), inset 0 1px 1px rgba(226, 232, 240, 0.4)',
      borderColor: 'rgba(220, 38, 38, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'fma-alchemist') {
    return {
      backgroundColor: '#1c0c0c',
      backgroundImage: `url("data:image/svg+xml,${FMA_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.32) 0%, rgba(28,12,12,0.95) 56%, rgba(251,191,36,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(251, 191, 36, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.46)',
      borderColor: 'rgba(251, 191, 36, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'mob-psycho100') {
    return {
      backgroundColor: '#120c26',
      backgroundImage: `url("data:image/svg+xml,${MOB_PREVIEW_SVG}"), linear-gradient(135deg, rgba(232,121,249,0.34) 0%, rgba(18,12,38,0.94) 55%, rgba(34,211,238,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(232, 121, 249, 0.42), inset 0 1px 1px rgba(103, 232, 249, 0.5)',
      borderColor: 'rgba(34, 211, 238, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'cowboy-bebop') {
    return {
      backgroundColor: '#1c0e0e',
      backgroundImage: `url("data:image/svg+xml,${BEBOP_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.3) 0%, rgba(28,14,14,0.95) 56%, rgba(239,68,68,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(249, 115, 22, 0.36), inset 0 1px 1px rgba(253, 186, 116, 0.45)',
      borderColor: 'rgba(249, 115, 22, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'mario-mushroom') {
    return {
      backgroundColor: '#1a0e22',
      backgroundImage: `url("data:image/svg+xml,${MARIO_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.34) 0%, rgba(26,14,34,0.94) 55%, rgba(250,204,21,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(250, 204, 21, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'sonic-greenhill') {
    return {
      backgroundColor: '#0a1838',
      backgroundImage: `url("data:image/svg+xml,${SONIC_PREVIEW_SVG}"), linear-gradient(135deg, rgba(59,130,246,0.36) 0%, rgba(10,24,56,0.94) 56%, rgba(250,204,21,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(59, 130, 246, 0.44), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(250, 204, 21, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'pokemon-pokeball') {
    return {
      backgroundColor: '#1c0e14',
      backgroundImage: `url("data:image/svg+xml,${POKEMON_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.34) 0%, rgba(28,14,20,0.94) 56%, rgba(250,204,21,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(239, 68, 68, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.48)',
      borderColor: 'rgba(250, 204, 21, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'undertale-soul') {
    return {
      backgroundColor: '#08080c',
      backgroundImage: `url("data:image/svg+xml,${UNDERTALE_PREVIEW_SVG}"), linear-gradient(155deg, rgba(239,68,68,0.26) 0%, rgba(8,8,12,0.98) 60%, rgba(255,255,255,0.16) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(239, 68, 68, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.68)',
      borderColor: 'rgba(248, 250, 252, 0.85)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'fnaf-fazbear') {
    return {
      backgroundColor: '#100c1a',
      backgroundImage: `url("data:image/svg+xml,${FNAF_PREVIEW_SVG}"), linear-gradient(135deg, rgba(168,85,247,0.32) 0%, rgba(16,12,26,0.96) 56%, rgba(34,211,238,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(168, 85, 247, 0.38), inset 0 1px 1px rgba(103, 232, 249, 0.42)',
      borderColor: 'rgba(34, 211, 238, 0.68)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'stardew-valley') {
    return {
      backgroundColor: '#122016',
      backgroundImage: `url("data:image/svg+xml,${STARDEW_PREVIEW_SVG}"), linear-gradient(135deg, rgba(34,197,94,0.3) 0%, rgba(18,32,22,0.94) 56%, rgba(245,158,11,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(34, 197, 94, 0.34), inset 0 1px 1px rgba(253, 230, 138, 0.46)',
      borderColor: 'rgba(245, 158, 11, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'halo-spartan') {
    return {
      backgroundColor: '#121c14',
      backgroundImage: `url("data:image/svg+xml,${HALO_PREVIEW_SVG}"), linear-gradient(135deg, rgba(132,204,22,0.3) 0%, rgba(18,28,20,0.95) 56%, rgba(56,189,248,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.34), inset 0 1px 1px rgba(217, 249, 157, 0.45)',
      borderColor: 'rgba(56, 189, 248, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'doom-slayer') {
    return {
      backgroundColor: '#1e0a08',
      backgroundImage: `url("data:image/svg+xml,${DOOM_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.34) 0%, rgba(30,10,8,0.96) 56%, rgba(220,38,38,0.36) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(249, 115, 22, 0.44), inset 0 1px 1px rgba(254, 215, 170, 0.48)',
      borderColor: 'rgba(249, 115, 22, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'portal-aperture') {
    return {
      backgroundColor: '#121822',
      backgroundImage: `url("data:image/svg+xml,${PORTAL_PREVIEW_SVG}"), linear-gradient(135deg, rgba(14,165,233,0.32) 0%, rgba(18,24,34,0.94) 55%, rgba(249,115,22,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(14, 165, 233, 0.4), inset 0 1px 1px rgba(253, 186, 116, 0.48)',
      borderColor: 'rgba(14, 165, 233, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'starwars-saber') {
    return {
      backgroundColor: '#0a0e1c',
      backgroundImage: `url("data:image/svg+xml,${STARWARS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.32) 0%, rgba(10,14,28,0.95) 54%, rgba(239,68,68,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(56, 189, 248, 0.4), inset 0 1px 1px rgba(248, 250, 252, 0.46)',
      borderColor: 'rgba(56, 189, 248, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'matrix-code') {
    return {
      backgroundColor: '#06120a',
      backgroundImage: `url("data:image/svg+xml,${MATRIX_PREVIEW_SVG}"), linear-gradient(155deg, rgba(34,197,94,0.28) 0%, rgba(6,18,10,0.96) 60%, rgba(134,239,172,0.2) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(34, 197, 94, 0.38), inset 0 1px 1px rgba(187, 247, 208, 0.42)',
      borderColor: 'rgba(34, 197, 94, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'backtothefuture-delorean') {
    return {
      backgroundColor: '#0e1426',
      backgroundImage: `url("data:image/svg+xml,${DELOREAN_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.3) 0%, rgba(14,20,38,0.95) 56%, rgba(249,115,22,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.38), inset 0 1px 1px rgba(254, 215, 170, 0.46)',
      borderColor: 'rgba(56, 189, 248, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'jurassic-park') {
    return {
      backgroundColor: '#16100a',
      backgroundImage: `url("data:image/svg+xml,${JURASSIC_PREVIEW_SVG}"), linear-gradient(135deg, rgba(245,158,11,0.32) 0%, rgba(22,16,10,0.95) 56%, rgba(220,38,38,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(245, 158, 11, 0.38), inset 0 1px 1px rgba(253, 230, 138, 0.45)',
      borderColor: 'rgba(245, 158, 11, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'ghostbusters-ectoplasm') {
    return {
      backgroundColor: '#0c1612',
      backgroundImage: `url("data:image/svg+xml,${GHOSTBUSTERS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(74,222,128,0.3) 0%, rgba(12,22,18,0.95) 56%, rgba(251,146,60,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(74, 222, 128, 0.38), inset 0 1px 1px rgba(254, 215, 170, 0.45)',
      borderColor: 'rgba(74, 222, 128, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'johnwick-continental') {
    return {
      backgroundColor: '#120c18',
      backgroundImage: `url("data:image/svg+xml,${JOHNWICK_PREVIEW_SVG}"), linear-gradient(135deg, rgba(234,179,8,0.3) 0%, rgba(18,12,24,0.95) 58%, rgba(192,132,252,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(234, 179, 8, 0.36), inset 0 1px 1px rgba(233, 213, 255, 0.42)',
      borderColor: 'rgba(234, 179, 8, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'lotr-onering') {
    return {
      backgroundColor: '#12120c',
      backgroundImage: `url("data:image/svg+xml,${LOTR_PREVIEW_SVG}"), linear-gradient(135deg, rgba(245,158,11,0.3) 0%, rgba(18,18,12,0.95) 58%, rgba(16,185,129,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(245, 158, 11, 0.36), inset 0 1px 1px rgba(254, 240, 138, 0.44)',
      borderColor: 'rgba(245, 158, 11, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'tron-grid') {
    return {
      backgroundColor: '#08101a',
      backgroundImage: `url("data:image/svg+xml,${TRON_PREVIEW_SVG}"), linear-gradient(135deg, rgba(34,211,238,0.34) 0%, rgba(8,16,26,0.96) 56%, rgba(249,115,22,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(34, 211, 238, 0.42), inset 0 1px 1px rgba(165, 243, 252, 0.5)',
      borderColor: 'rgba(34, 211, 238, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'toy-story') {
    return {
      backgroundColor: '#101c34',
      backgroundImage: `url("data:image/svg+xml,${TOYSTORY_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.34) 0%, rgba(16,28,52,0.92) 56%, rgba(168,85,247,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.38), inset 0 1px 1px rgba(248, 250, 252, 0.52)',
      borderColor: 'rgba(168, 85, 247, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'interstellar-gargantua') {
    return {
      backgroundColor: '#0a0a10',
      backgroundImage: `url("data:image/svg+xml,${INTERSTELLAR_PREVIEW_SVG}"), radial-gradient(circle at 50% 50%, rgba(251,191,36,0.28), rgba(10,10,16,0.97) 68%, rgba(96,165,250,0.22))`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(251, 191, 36, 0.36), inset 0 1px 1px rgba(254, 243, 199, 0.44)',
      borderColor: 'rgba(251, 191, 36, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'breakingbad-crystal') {
    return {
      backgroundColor: '#0c1824',
      backgroundImage: `url("data:image/svg+xml,${BREAKINGBAD_PREVIEW_SVG}"), linear-gradient(135deg, rgba(56,189,248,0.34) 0%, rgba(12,24,36,0.94) 58%, rgba(250,204,21,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(56, 189, 248, 0.38), inset 0 1px 1px rgba(186, 230, 253, 0.48)',
      borderColor: 'rgba(56, 189, 248, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'squidgame-arena') {
    return {
      backgroundColor: '#180a16',
      backgroundImage: `url("data:image/svg+xml,${SQUIDGAME_PREVIEW_SVG}"), linear-gradient(135deg, rgba(236,72,153,0.34) 0%, rgba(24,10,22,0.95) 56%, rgba(20,184,166,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(236, 72, 153, 0.4), inset 0 1px 1px rgba(244, 114, 182, 0.48)',
      borderColor: 'rgba(236, 72, 153, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'mandalorian-beskar') {
    return {
      backgroundColor: '#14181e',
      backgroundImage: `url("data:image/svg+xml,${MANDALORIAN_PREVIEW_SVG}"), linear-gradient(135deg, rgba(203,213,225,0.28) 0%, rgba(20,24,30,0.95) 58%, rgba(245,158,11,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(203, 213, 225, 0.32), inset 0 1px 1px rgba(248, 250, 252, 0.48)',
      borderColor: 'rgba(203, 213, 225, 0.74)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'theboys-vought') {
    return {
      backgroundColor: '#0e1424',
      backgroundImage: `url("data:image/svg+xml,${THEBOYS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.34) 0%, rgba(14,20,36,0.94) 56%, rgba(56,189,248,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(239, 68, 68, 0.4), inset 0 1px 1px rgba(186, 230, 253, 0.46)',
      borderColor: 'rgba(239, 68, 68, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'peakyblinders-garrison') {
    return {
      backgroundColor: '#16100e',
      backgroundImage: `url("data:image/svg+xml,${PEAKY_PREVIEW_SVG}"), linear-gradient(145deg, rgba(217,119,6,0.3) 0%, rgba(22,16,14,0.96) 60%, rgba(220,38,38,0.26) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 14px rgba(217, 119, 6, 0.34), inset 0 1px 1px rgba(253, 230, 138, 0.42)',
      borderColor: 'rgba(217, 119, 6, 0.7)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'wednesday-nevermore') {
    return {
      backgroundColor: '#0e0c16',
      backgroundImage: `url("data:image/svg+xml,${WEDNESDAY_PREVIEW_SVG}"), linear-gradient(145deg, rgba(139,92,246,0.3) 0%, rgba(14,12,22,0.97) 60%, rgba(226,232,240,0.18) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(139, 92, 246, 0.36), inset 0 1px 1px rgba(248, 250, 252, 0.48)',
      borderColor: 'rgba(226, 232, 240, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'fallout-vaulttec') {
    return {
      backgroundColor: '#0c1a24',
      backgroundImage: `url("data:image/svg+xml,${FALLOUT_PREVIEW_SVG}"), linear-gradient(135deg, rgba(34,197,94,0.3) 0%, rgba(12,26,36,0.94) 56%, rgba(59,130,246,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(34, 197, 94, 0.38), inset 0 1px 1px rgba(254, 240, 138, 0.46)',
      borderColor: 'rgba(250, 204, 21, 0.72)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'gta-vicecity') {
    return {
      backgroundColor: '#180c24',
      backgroundImage: `url("data:image/svg+xml,${VICECITY_PREVIEW_SVG}"), linear-gradient(135deg, rgba(244,114,182,0.36) 0%, rgba(24,12,36,0.94) 56%, rgba(34,211,238,0.32) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(244, 114, 182, 0.42), inset 0 1px 1px rgba(165, 243, 252, 0.5)',
      borderColor: 'rgba(34, 211, 238, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'rdr2-outlaw') {
    return {
      backgroundColor: '#1c0c0a',
      backgroundImage: `url("data:image/svg+xml,${RDR2_PREVIEW_SVG}"), linear-gradient(135deg, rgba(220,38,38,0.34) 0%, rgba(28,12,10,0.95) 56%, rgba(245,158,11,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(220, 38, 38, 0.4), inset 0 1px 1px rgba(253, 230, 138, 0.46)',
      borderColor: 'rgba(245, 158, 11, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'cuphead-inkwell') {
    return {
      backgroundColor: '#1c100e',
      backgroundImage: `url("data:image/svg+xml,${CUPHEAD_PREVIEW_SVG}"), linear-gradient(135deg, rgba(239,68,68,0.32) 0%, rgba(28,16,14,0.95) 56%, rgba(251,191,36,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(239, 68, 68, 0.38), inset 0 1px 1px rgba(254, 243, 199, 0.48)',
      borderColor: 'rgba(251, 191, 36, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'kirby-dreamland') {
    return {
      backgroundColor: '#1c0e22',
      backgroundImage: `url("data:image/svg+xml,${KIRBY_PREVIEW_SVG}"), linear-gradient(135deg, rgba(244,114,182,0.36) 0%, rgba(28,14,34,0.94) 56%, rgba(253,224,71,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(244, 114, 182, 0.42), inset 0 1px 1px rgba(254, 240, 138, 0.5)',
      borderColor: 'rgba(253, 224, 71, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'resident-umbrella') {
    return {
      backgroundColor: '#160a0c',
      backgroundImage: `url("data:image/svg+xml,${RESIDENT_PREVIEW_SVG}"), linear-gradient(135deg, rgba(220,38,38,0.36) 0%, rgba(22,10,12,0.96) 58%, rgba(34,197,94,0.24) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(220, 38, 38, 0.42), inset 0 1px 1px rgba(226, 232, 240, 0.45)',
      borderColor: 'rgba(220, 38, 38, 0.78)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'lastofus-fireflies') {
    return {
      backgroundColor: '#121a10',
      backgroundImage: `url("data:image/svg+xml,${LASTOFUS_PREVIEW_SVG}"), linear-gradient(135deg, rgba(132,204,22,0.3) 0%, rgba(18,26,16,0.95) 56%, rgba(250,204,21,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 15px rgba(132, 204, 22, 0.34), inset 0 1px 1px rgba(254, 240, 138, 0.46)',
      borderColor: 'rgba(250, 204, 21, 0.7)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'pacman-arcade') {
    return {
      backgroundColor: '#080c20',
      backgroundImage: `url("data:image/svg+xml,${PACMAN_PREVIEW_SVG}"), linear-gradient(135deg, rgba(59,130,246,0.34) 0%, rgba(8,12,32,0.96) 56%, rgba(250,204,21,0.28) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(59, 130, 246, 0.42), inset 0 1px 1px rgba(254, 240, 138, 0.48)',
      borderColor: 'rgba(59, 130, 246, 0.8)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'metroid-samus') {
    return {
      backgroundColor: '#1a0e10',
      backgroundImage: `url("data:image/svg+xml,${METROID_PREVIEW_SVG}"), linear-gradient(135deg, rgba(249,115,22,0.34) 0%, rgba(26,14,16,0.95) 56%, rgba(34,211,238,0.3) 100%)`,
      backgroundSize: 'cover',
      boxShadow: '0 0 16px rgba(249, 115, 22, 0.4), inset 0 1px 1px rgba(165, 243, 252, 0.48)',
      borderColor: 'rgba(34, 211, 238, 0.76)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'matte') {
    return {
      backgroundColor: tokens ? tokens.bg : 'rgba(28, 28, 32, 0.78)',
      backgroundImage:
        'linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.28) 100%)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)',
      borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.16)',
      backdropFilter: blurFilters.main,
    };
  }
  if (mode === 'frosted') {
    const optics = computeLiquidGlassOptics(blurPx);
    const frostedTokens = computeFrostedLiquidTokens(norm, blurPx);
    return {
      backgroundColor: frostedTokens.bg,
      backgroundImage:
        'linear-gradient(140deg, rgba(255,255,255,0.42) 0%, rgba(125,211,252,0.16) 24%, rgba(15,18,28,0.18) 54%, rgba(244,114,182,0.18) 82%, rgba(255,255,255,0.28) 100%)',
      boxShadow: [
        `inset 0 1.5px 0 rgba(255,255,255,${optics.specularAlpha})`,
        `inset 0 -1.5px 0 rgba(255,255,255,${optics.innerBounceAlpha})`,
        'inset 0 0 0 1px rgba(6,10,18,0.52)',
        `inset 2px 1.5px 5px rgba(56,189,248,${optics.chromaOpacity})`,
        `inset -2px -1.5px 5px rgba(244,114,182,${optics.chromaOpacity})`,
      ].join(', '),
      borderColor: 'rgba(255,255,255,0.56)',
      backdropFilter: blurFilters.main,
    };
  }
  return {
    backgroundColor: tokens ? tokens.bg : 'rgba(14, 14, 18, 0.56)',
    backgroundImage:
      'linear-gradient(164deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 40%, rgba(0,0,0,0.28) 42%, rgba(255,255,255,0.04) 100%)',
    boxShadow:
      'inset 0 1.5px 1px rgba(255,255,255,0.55), inset 0 -1px 1px rgba(255,255,255,0.22)',
    borderColor: tokens ? tokens.border : 'rgba(255,255,255,0.32)',
    backdropFilter: blurFilters.main,
  };
}

export interface HomeBackdropOrbs {
  topLeft: string;
  midRight: string;
  bottomLeft: string;
}

const HOME_BACKDROP_ORB_OVERRIDES: Partial<Record<UiGlassMode, HomeBackdropOrbs>> = {
  gold: {
    topLeft: 'radial-gradient(circle, rgba(253,224,71,0.28) 0%, rgba(202,138,4,0.1) 46%, transparent 72%)',
    midRight: 'radial-gradient(circle, rgba(250,204,21,0.24) 0%, rgba(161,98,7,0.08) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(234,179,8,0.22) 0%, transparent 70%)',
  },
  silver: {
    topLeft: 'radial-gradient(circle, rgba(241,245,249,0.26) 0%, rgba(148,163,184,0.08) 46%, transparent 72%)',
    midRight: 'radial-gradient(circle, rgba(226,232,240,0.24) 0%, rgba(100,116,139,0.07) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(203,213,225,0.2) 0%, transparent 70%)',
  },
  diamond: {
    topLeft: 'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(186,230,253,0.32) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(224,242,254,0.62) 0%, rgba(255,255,255,0.22) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(255,255,255,0.65) 0%, transparent 70%)',
  },
  nocturnal: {
    topLeft: 'radial-gradient(circle, rgba(147,197,253,0.24) 0%, rgba(96,165,250,0.08) 46%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(186,230,253,0.22) 0%, rgba(59,130,246,0.06) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(125,211,252,0.2) 0%, transparent 70%)',
  },
  christmas: {
    topLeft: 'radial-gradient(circle, rgba(220,38,38,0.32) 0%, rgba(22,163,74,0.14) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(255,255,255,0.26) 0%, rgba(22,163,74,0.14) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(22,163,74,0.28) 0%, transparent 70%)',
  },
  newyear2027: {
    topLeft: 'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(244,114,182,0.1) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(56,189,248,0.26) 0%, rgba(167,139,250,0.1) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(244,114,182,0.22) 0%, transparent 70%)',
  },
  'frutiger-aero': {
    topLeft: 'radial-gradient(circle, rgba(34,211,238,0.34) 0%, rgba(165,243,252,0.14) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(74,222,128,0.28) 0%, rgba(34,211,238,0.12) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(14,165,233,0.3) 0%, transparent 70%)',
  },
  'win7-aero': {
    topLeft: 'radial-gradient(circle, rgba(59,225,255,0.44) 0%, rgba(12,162,230,0.16) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(31,217,154,0.36) 0%, rgba(14,165,233,0.16) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(3,49,122,0.4) 0%, transparent 70%)',
  },
  'aqua-gloss-nature': {
    topLeft: 'radial-gradient(circle, rgba(212,240,126,0.42) 0%, rgba(92,158,64,0.18) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(28,136,58,0.42) 0%, rgba(146,214,102,0.16) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(196,218,74,0.40) 0%, transparent 72%)',
  },
  'vampyre-darth': {
    topLeft: 'radial-gradient(circle, rgba(155,15,34,0.42) 0%, rgba(74,5,13,0.22) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(88,28,135,0.28) 0%, rgba(139,10,26,0.18) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(212,163,89,0.24) 0%, rgba(120,8,22,0.18) 48%, transparent 72%)',
  },
  cinema: {
    topLeft: 'radial-gradient(circle, rgba(246,196,83,0.34) 0%, rgba(185,28,44,0.22) 48%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(220,38,38,0.28) 0%, rgba(246,196,83,0.16) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(246,196,83,0.26) 0%, rgba(127,29,29,0.22) 48%, transparent 72%)',
  },
  frosted: {
    topLeft: 'radial-gradient(circle, rgba(248,250,252,0.32) 0%, rgba(125,211,252,0.14) 44%, transparent 74%)',
    midRight: 'radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(244,114,182,0.14) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(244,114,182,0.2) 0%, rgba(226,232,240,0.12) 48%, transparent 72%)',
  },
};

export function getHomeBackdropOrbs(mode: UiGlassMode): HomeBackdropOrbs {
  const override = HOME_BACKDROP_ORB_OVERRIDES[mode];
  if (override) return override;

  const creatorMeta = getCreatorThemeMeta(mode);
  if (creatorMeta) {
    const { r: r1, g: g1, b: b1 } = hexToRgb(creatorMeta.accentHex);
    const { r: r2, g: g2, b: b2 } = hexToRgb(creatorMeta.secondaryHex);
    return {
      topLeft: `radial-gradient(circle, rgba(${r1},${g1},${b1},0.3) 0%, rgba(${r2},${g2},${b2},0.14) 48%, transparent 74%)`,
      midRight: `radial-gradient(circle, rgba(${r2},${g2},${b2},0.28) 0%, transparent 70%)`,
      bottomLeft: `radial-gradient(circle, rgba(${r1},${g1},${b1},0.24) 0%, transparent 70%)`,
    };
  }

  return {
    topLeft: 'radial-gradient(circle, rgba(220,220,230,0.22) 0%, rgba(120,120,130,0.06) 45%, transparent 72%)',
    midRight: 'radial-gradient(circle, rgba(210,210,220,0.2) 0%, rgba(90,90,100,0.05) 48%, transparent 74%)',
    bottomLeft: 'radial-gradient(circle, rgba(200,200,210,0.18) 0%, transparent 70%)',
  };
}

export function getStoredCustomThemeBackground(): CustomThemeBackgroundConfig {
  if (typeof window === 'undefined') return DEFAULT_CUSTOM_THEME_BG;
  try {
    const raw = window.localStorage.getItem(CUSTOM_THEME_BG_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOM_THEME_BG;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_CUSTOM_THEME_BG;
    const dataUrl =
      typeof parsed.dataUrl === 'string' && parsed.dataUrl.startsWith('data:image/')
        ? parsed.dataUrl
        : '';
    const opacity =
      typeof parsed.opacity === 'number' && Number.isFinite(parsed.opacity)
        ? Math.max(0.15, Math.min(1, parsed.opacity))
        : DEFAULT_CUSTOM_THEME_BG.opacity;
    const blurPx =
      typeof parsed.blurPx === 'number' && Number.isFinite(parsed.blurPx)
        ? Math.max(0, Math.min(24, Math.round(parsed.blurPx)))
        : DEFAULT_CUSTOM_THEME_BG.blurPx;
    const dim =
      typeof parsed.dim === 'number' && Number.isFinite(parsed.dim)
        ? Math.max(0.05, Math.min(0.85, parsed.dim))
        : DEFAULT_CUSTOM_THEME_BG.dim;
    const fit = parsed.fit === 'contain' ? 'contain' : 'cover';
    return { dataUrl, opacity, blurPx, dim, fit };
  } catch {
    return DEFAULT_CUSTOM_THEME_BG;
  }
}

export function setStoredCustomThemeBackground(
  patch: Partial<CustomThemeBackgroundConfig>
): CustomThemeBackgroundConfig {
  const current = getStoredCustomThemeBackground();
  const next: CustomThemeBackgroundConfig = {
    dataUrl:
      typeof patch.dataUrl === 'string'
        ? patch.dataUrl.startsWith('data:image/')
          ? patch.dataUrl
          : ''
        : current.dataUrl,
    opacity:
      typeof patch.opacity === 'number' && Number.isFinite(patch.opacity)
        ? Math.max(0.15, Math.min(1, patch.opacity))
        : current.opacity,
    blurPx:
      typeof patch.blurPx === 'number' && Number.isFinite(patch.blurPx)
        ? Math.max(0, Math.min(24, Math.round(patch.blurPx)))
        : current.blurPx,
    dim:
      typeof patch.dim === 'number' && Number.isFinite(patch.dim)
        ? Math.max(0.05, Math.min(0.85, patch.dim))
        : current.dim,
    fit: patch.fit === 'contain' ? 'contain' : patch.fit === 'cover' ? 'cover' : current.fit,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_THEME_BG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      throw new Error('La imagen es demasiado grande para guardarse en este navegador. Prueba con otra más ligera.');
    }
    window.dispatchEvent(
      new CustomEvent<CustomThemeBackgroundConfig>(CUSTOM_THEME_BG_CHANGE_EVENT, { detail: next })
    );
  }
  applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), getStoredUiGlassBlur());
  return next;
}

export function useCustomThemeBackground(): [
  CustomThemeBackgroundConfig,
  (patch: Partial<CustomThemeBackgroundConfig>) => CustomThemeBackgroundConfig,
] {
  const [config, setConfig] = useState<CustomThemeBackgroundConfig>(getStoredCustomThemeBackground);

  useEffect(() => {
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<CustomThemeBackgroundConfig>).detail;
      if (next && typeof next === 'object') {
        setConfig(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === CUSTOM_THEME_BG_STORAGE_KEY) {
        setConfig(getStoredCustomThemeBackground());
      }
    };
    window.addEventListener(CUSTOM_THEME_BG_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CUSTOM_THEME_BG_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return [
    config,
    (patch: Partial<CustomThemeBackgroundConfig>) => {
      const next = setStoredCustomThemeBackground(patch);
      setConfig(next);
      return next;
    },
  ];
}

export async function processCustomBackgroundImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (PNG, JPG, WebP o GIF).');
  }
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });

  if (rawUrl.length <= 450_000) {
    return rawUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      let compressed = canvas.toDataURL('image/webp', 0.84);
      if (!compressed.startsWith('data:image/webp')) {
        compressed = canvas.toDataURL('image/jpeg', 0.84);
      }
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('No se pudo procesar esta imagen.'));
    img.src = rawUrl;
  });
}

export function applyUiGlassModeToDom(
  mode: UiGlassMode,
  colorHex?: string,
  blurPx?: number
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.uiGlass = mode;
  document.body.classList.add('studio-matte-ui');

  const resolvedBlur = normalizeBlur(blurPx ?? getStoredUiGlassBlur());
  const normColor = normalizeHex(colorHex ?? getStoredUiGlassColor());

  if (mode === 'frosted') {
    const liquidVars = buildFrostedLiquidCssVars(normColor, resolvedBlur);
    Object.entries(liquidVars).forEach(([k, v]) => {
      root.style.setProperty(k, v);
    });
    root.style.setProperty('--glass-bg', liquidVars['--glass-frosted-bg']);
    root.style.setProperty('--glass-subtle-bg', liquidVars['--glass-frosted-subtle-bg']);
    root.style.setProperty('--glass-chip-bg', liquidVars['--glass-frosted-chip-bg']);
    root.style.setProperty('--glass-active-bg', liquidVars['--glass-frosted-active-bg']);
    root.style.setProperty('--glass-border', liquidVars['--glass-frosted-border']);
  } else {
    root.style.removeProperty('--glass-blur-px');
    root.style.removeProperty('--liquid-edge-blur');
    root.style.removeProperty('--liquid-refract-scale');
    root.style.removeProperty('--liquid-goo-std');
    root.style.removeProperty('--liquid-chroma-spread');
    root.style.removeProperty('--liquid-chroma-opacity');
    root.style.removeProperty('--liquid-specular-alpha');
    root.style.removeProperty('--liquid-inner-bounce-alpha');
    root.style.removeProperty('--liquid-backdrop-filter');
    root.style.removeProperty('--glass-frosted-bg');
    root.style.removeProperty('--glass-frosted-subtle-bg');
    root.style.removeProperty('--glass-frosted-chip-bg');
    root.style.removeProperty('--glass-frosted-active-bg');
    root.style.removeProperty('--glass-frosted-border');

    if (normColor === DEFAULT_UI_GLASS_COLOR || isSignatureUiTheme(mode)) {
      root.style.removeProperty('--glass-bg');
      root.style.removeProperty('--glass-subtle-bg');
      root.style.removeProperty('--glass-chip-bg');
      root.style.removeProperty('--glass-active-bg');
      root.style.removeProperty('--glass-border');
    } else {
      const tokens = computeGlassTokens(mode, normColor, resolvedBlur);
      root.style.setProperty('--glass-bg', tokens.bg);
      root.style.setProperty('--glass-subtle-bg', tokens.subtleBg);
      root.style.setProperty('--glass-chip-bg', tokens.chipBg);
      root.style.setProperty('--glass-active-bg', tokens.activeBg);
      root.style.setProperty('--glass-border', tokens.border);
    }
  }

  if (mode === 'custom-image') {
    const custom = getStoredCustomThemeBackground();
    if (custom.dataUrl) {
      root.style.setProperty('--custom-bg-image', `url("${custom.dataUrl}")`);
    } else {
      root.style.removeProperty('--custom-bg-image');
    }
    root.style.setProperty('--custom-bg-opacity', String(custom.opacity));
    root.style.setProperty('--custom-bg-blur', `${custom.blurPx}px`);
    root.style.setProperty('--custom-bg-dim', String(custom.dim));
    root.style.setProperty('--custom-bg-size', custom.fit);
  } else {
    root.style.removeProperty('--custom-bg-image');
    root.style.removeProperty('--custom-bg-opacity');
    root.style.removeProperty('--custom-bg-blur');
    root.style.removeProperty('--custom-bg-dim');
    root.style.removeProperty('--custom-bg-size');
  }

  if (isFlatUiGlassMode(mode)) {
    root.style.setProperty('--glass-blur', 'none');
    root.style.setProperty('--glass-subtle-blur', 'none');
  } else if (mode !== 'frosted') {
    const filters = computeBlurFilterStrings(mode, resolvedBlur);
    root.style.setProperty('--glass-blur', filters.main);
    root.style.setProperty('--glass-subtle-blur', filters.subtle);
  }
}

export function setStoredUiGlassMode(mode: UiGlassMode): void {
  if (isSignatureUiTheme(mode) && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UI_GLASS_COLOR_STORAGE_KEY, DEFAULT_UI_GLASS_COLOR);
    } catch {
      // ignore
    }
    window.dispatchEvent(
      new CustomEvent<string>(GLASS_COLOR_CHANGE_EVENT, { detail: DEFAULT_UI_GLASS_COLOR })
    );
  }
  applyUiGlassModeToDom(
    mode,
    isSignatureUiTheme(mode) ? DEFAULT_UI_GLASS_COLOR : getStoredUiGlassColor(),
    getStoredUiGlassBlur()
  );
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<UiGlassMode>(GLASS_CHANGE_EVENT, { detail: mode }));
}

export function setStoredUiGlassColor(colorHex: string): void {
  const norm = normalizeHex(colorHex);
  applyUiGlassModeToDom(getStoredUiGlassMode(), norm, getStoredUiGlassBlur());
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_COLOR_STORAGE_KEY, norm);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<string>(GLASS_COLOR_CHANGE_EVENT, { detail: norm }));
}

export function setStoredUiGlassBlur(blurPx: number): void {
  const norm = normalizeBlur(blurPx);
  applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), norm);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_GLASS_BLUR_STORAGE_KEY, String(norm));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent<number>(GLASS_BLUR_CHANGE_EVENT, { detail: norm }));
}

export function useUiGlassMode(): [UiGlassMode, (mode: UiGlassMode) => void] {
  const [mode, setMode] = useState<UiGlassMode>(() => {
    const initial = getStoredUiGlassMode();
    applyUiGlassModeToDom(initial, getStoredUiGlassColor(), getStoredUiGlassBlur());
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(mode, getStoredUiGlassColor(), getStoredUiGlassBlur());
    const onCustom = (ev: Event) => {
      const next = (ev as CustomEvent<UiGlassMode>).detail;
      if (isValidUiGlassMode(next)) {
        setMode(next);
      }
    };
    const onStorage = (ev: StorageEvent) => {
      if (
        ev.key === UI_GLASS_STORAGE_KEY ||
        ev.key === UI_GLASS_COLOR_STORAGE_KEY ||
        ev.key === UI_GLASS_BLUR_STORAGE_KEY
      ) {
        const nextMode = getStoredUiGlassMode();
        applyUiGlassModeToDom(nextMode, getStoredUiGlassColor(), getStoredUiGlassBlur());
        setMode(nextMode);
      }
    };
    window.addEventListener(GLASS_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [mode]);

  return [
    mode,
    (nextMode: UiGlassMode) => {
      setMode(nextMode);
      setStoredUiGlassMode(nextMode);
    },
  ];
}

export function useUiGlassColor(): [string, (colorHex: string) => void] {
  const [color, setColor] = useState<string>(() => {
    const initial = getStoredUiGlassColor();
    applyUiGlassModeToDom(getStoredUiGlassMode(), initial, getStoredUiGlassBlur());
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(getStoredUiGlassMode(), color, getStoredUiGlassBlur());
    const onCustom = (ev: Event) => {
      const next = normalizeHex((ev as CustomEvent<string>).detail);
      setColor(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_COLOR_STORAGE_KEY) {
        const next = getStoredUiGlassColor();
        applyUiGlassModeToDom(getStoredUiGlassMode(), next, getStoredUiGlassBlur());
        setColor(next);
      }
    };
    window.addEventListener(GLASS_COLOR_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_COLOR_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [color]);

  return [
    color,
    (nextColor: string) => {
      const norm = normalizeHex(nextColor);
      setColor(norm);
      setStoredUiGlassColor(norm);
    },
  ];
}

export function useUiGlassBlur(): [number, (blurPx: number) => void] {
  const [blur, setBlur] = useState<number>(() => {
    const initial = getStoredUiGlassBlur();
    applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), initial);
    return initial;
  });

  useEffect(() => {
    applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), blur);
    const onCustom = (ev: Event) => {
      const next = normalizeBlur((ev as CustomEvent<number>).detail);
      setBlur(next);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === UI_GLASS_BLUR_STORAGE_KEY) {
        const next = getStoredUiGlassBlur();
        applyUiGlassModeToDom(getStoredUiGlassMode(), getStoredUiGlassColor(), next);
        setBlur(next);
      }
    };
    window.addEventListener(GLASS_BLUR_CHANGE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(GLASS_BLUR_CHANGE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [blur]);

  return [
    blur,
    (nextBlur: number) => {
      const norm = normalizeBlur(nextBlur);
      setBlur(norm);
      setStoredUiGlassBlur(norm);
    },
  ];
}
