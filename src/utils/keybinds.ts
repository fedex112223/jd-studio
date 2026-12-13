import {
  KeybindAction,
  StudioKeybind,
  StudioKeybindCommand,
} from '../types/animation';

export const KEYBINDS_STORAGE_KEY = 'jdstudio_custom_keybinds_v1';

export type KeybindCommandCategory =
  | 'Edición'
  | 'Fotogramas'
  | 'Capas'
  | 'Lienzo y Vista'
  | 'Pincel'
  | 'Ventanas y Exportar';

export interface KeybindCommandMeta {
  id: StudioKeybindCommand;
  label: string;
  category: KeybindCommandCategory;
}

export const KEYBIND_COMMANDS_CATALOG: KeybindCommandMeta[] = [
  { id: 'undo', label: 'Deshacer', category: 'Edición' },
  { id: 'redo', label: 'Rehacer', category: 'Edición' },
  { id: 'copy', label: 'Copiar', category: 'Edición' },
  { id: 'paste', label: 'Pegar', category: 'Edición' },
  { id: 'cut-selection', label: 'Borrar selección', category: 'Edición' },
  { id: 'deselect', label: 'Deseleccionar', category: 'Edición' },

  { id: 'toggle-play', label: 'Reproducir / Pausar', category: 'Fotogramas' },
  { id: 'prev-frame', label: 'Fotograma anterior', category: 'Fotogramas' },
  { id: 'next-frame', label: 'Fotograma siguiente', category: 'Fotogramas' },
  { id: 'add-frame', label: 'Añadir fotograma', category: 'Fotogramas' },
  { id: 'duplicate-frame', label: 'Duplicar fotograma', category: 'Fotogramas' },
  { id: 'delete-frame', label: 'Eliminar fotograma', category: 'Fotogramas' },
  { id: 'clear-frame', label: 'Limpiar fotograma', category: 'Fotogramas' },
  { id: 'hold-2', label: 'Exponer en 2s (Duplicar x2)', category: 'Fotogramas' },
  { id: 'hold-3', label: 'Exponer en 3s (Duplicar x3)', category: 'Fotogramas' },
  { id: 'toggle-loop', label: 'Activar / Desactivar Bucle', category: 'Fotogramas' },
  { id: 'toggle-onion-skin', label: 'Activar / Desactivar Papel Cebolla', category: 'Fotogramas' },

  { id: 'add-layer', label: 'Nueva capa', category: 'Capas' },
  { id: 'duplicate-layer', label: 'Duplicar capa actual', category: 'Capas' },
  { id: 'clear-layer', label: 'Limpiar capa actual', category: 'Capas' },
  { id: 'toggle-layer-visible', label: 'Mostrar / Ocultar capa actual', category: 'Capas' },
  { id: 'toggle-solo-layer', label: 'Modo Solo en capa actual', category: 'Capas' },

  { id: 'toggle-grid', label: 'Mostrar / Ocultar Rejilla', category: 'Lienzo y Vista' },
  { id: 'toggle-flip-x', label: 'Espejo horizontal de vista', category: 'Lienzo y Vista' },
  { id: 'toggle-grayscale', label: 'Escala de grises (Valores)', category: 'Lienzo y Vista' },
  { id: 'toggle-fullscreen', label: 'Pantalla completa', category: 'Lienzo y Vista' },
  { id: 'reset-view', label: 'Restablecer vista (100%)', category: 'Lienzo y Vista' },
  { id: 'zoom-in', label: 'Acercar Zoom (+20%)', category: 'Lienzo y Vista' },
  { id: 'zoom-out', label: 'Alejar Zoom (-20%)', category: 'Lienzo y Vista' },
  { id: 'rotate-cw', label: 'Rotar vista +15°', category: 'Lienzo y Vista' },
  { id: 'rotate-ccw', label: 'Rotar vista -15°', category: 'Lienzo y Vista' },

  { id: 'brush-size-up', label: 'Aumentar tamaño (+4 px)', category: 'Pincel' },
  { id: 'brush-size-down', label: 'Reducir tamaño (-4 px)', category: 'Pincel' },
  { id: 'brush-size-up-big', label: 'Aumentar tamaño (+16 px)', category: 'Pincel' },
  { id: 'brush-size-down-big', label: 'Reducir tamaño (-16 px)', category: 'Pincel' },
  { id: 'opacity-up', label: 'Subir opacidad (+10%)', category: 'Pincel' },
  { id: 'opacity-down', label: 'Bajar opacidad (-10%)', category: 'Pincel' },

  { id: 'export-png', label: 'Exportar fotograma PNG', category: 'Ventanas y Exportar' },
  { id: 'open-materials', label: 'Abrir Materiales', category: 'Ventanas y Exportar' },
  { id: 'open-gyx-ai', label: 'Abrir Gyx Ai', category: 'Ventanas y Exportar' },
  { id: 'open-3d-studio', label: 'Abrir Estudio 3D / Rig', category: 'Ventanas y Exportar' },
  { id: 'open-rigging-pro', label: 'Abrir Rigging Pro', category: 'Ventanas y Exportar' },
  { id: 'open-novel-mechanics', label: 'Abrir 30 Mecánicas Inéditas', category: 'Ventanas y Exportar' },
];

export const DEFAULT_STUDIO_KEYBINDS: StudioKeybind[] = [
  {
    id: 'kb-default-pencil',
    name: 'Pincel',
    keyCombo: 'b',
    enabled: true,
    actions: [{ id: 'act-1', kind: 'tool', tool: 'pencil' }],
  },
  {
    id: 'kb-default-eraser',
    name: 'Goma',
    keyCombo: 'e',
    enabled: true,
    actions: [{ id: 'act-2', kind: 'tool', tool: 'eraser' }],
  },
  {
    id: 'kb-default-fill',
    name: 'Relleno',
    keyCombo: 'g',
    enabled: true,
    actions: [{ id: 'act-3', kind: 'tool', tool: 'fill' }],
  },
  {
    id: 'kb-default-lasso',
    name: 'Lazo',
    keyCombo: 'l',
    enabled: true,
    actions: [{ id: 'act-4', kind: 'tool', tool: 'lasso' }],
  },
  {
    id: 'kb-default-transform',
    name: 'Transformar',
    keyCombo: 'v',
    enabled: true,
    actions: [{ id: 'act-5', kind: 'tool', tool: 'transform' }],
  },
  {
    id: 'kb-default-move-obj',
    name: 'Mover Objeto',
    keyCombo: 'm',
    enabled: true,
    actions: [{ id: 'act-6', kind: 'tool', tool: 'move-object' }],
  },
  {
    id: 'kb-default-rotate3d',
    name: 'Rotar 3D→2D',
    keyCombo: 'r',
    enabled: true,
    actions: [{ id: 'act-7', kind: 'tool', tool: 'rotate-3d-2d' }],
  },
  {
    id: 'kb-default-hand',
    name: 'Mano / Mover vista',
    keyCombo: 'h',
    enabled: true,
    actions: [{ id: 'act-8', kind: 'tool', tool: 'hand' }],
  },
  {
    id: 'kb-default-size-down',
    name: 'Reducir tamaño',
    keyCombo: '[',
    enabled: true,
    actions: [{ id: 'act-9', kind: 'command', command: 'brush-size-down' }],
  },
  {
    id: 'kb-default-size-up',
    name: 'Aumentar tamaño',
    keyCombo: ']',
    enabled: true,
    actions: [{ id: 'act-10', kind: 'command', command: 'brush-size-up' }],
  },
  {
    id: 'kb-default-prev-frame',
    name: 'Fotograma anterior',
    keyCombo: 'arrowleft',
    enabled: true,
    actions: [{ id: 'act-11', kind: 'command', command: 'prev-frame' }],
  },
  {
    id: 'kb-default-next-frame',
    name: 'Fotograma siguiente',
    keyCombo: 'arrowright',
    enabled: true,
    actions: [{ id: 'act-12', kind: 'command', command: 'next-frame' }],
  },
  {
    id: 'kb-default-play',
    name: 'Reproducir / Pausar',
    keyCombo: 'space',
    enabled: true,
    actions: [{ id: 'act-13', kind: 'command', command: 'toggle-play' }],
  },
  {
    id: 'kb-default-undo',
    name: 'Deshacer',
    keyCombo: 'ctrl+z',
    enabled: true,
    actions: [{ id: 'act-14', kind: 'command', command: 'undo' }],
  },
  {
    id: 'kb-default-redo-shift',
    name: 'Rehacer (Ctrl+Shift+Z)',
    keyCombo: 'ctrl+shift+z',
    enabled: true,
    actions: [{ id: 'act-15', kind: 'command', command: 'redo' }],
  },
  {
    id: 'kb-default-redo-y',
    name: 'Rehacer (Ctrl+Y)',
    keyCombo: 'ctrl+y',
    enabled: true,
    actions: [{ id: 'act-16', kind: 'command', command: 'redo' }],
  },
  {
    id: 'kb-default-copy',
    name: 'Copiar',
    keyCombo: 'ctrl+c',
    enabled: true,
    actions: [{ id: 'act-17', kind: 'command', command: 'copy' }],
  },
  {
    id: 'kb-default-paste',
    name: 'Pegar',
    keyCombo: 'ctrl+v',
    enabled: true,
    actions: [{ id: 'act-18', kind: 'command', command: 'paste' }],
  },
];

const MODIFIER_ONLY_KEYS = new Set([
  'control',
  'shift',
  'alt',
  'meta',
  'os',
  'capslock',
  'numlock',
  'scrolllock',
]);

export function normalizeKeyboardEventToCombo(e: KeyboardEvent): string | null {
  const rawKey = e.key || '';
  const lower = rawKey.toLowerCase();

  if (MODIFIER_ONLY_KEYS.has(lower)) {
    return null;
  }

  let mainKey = lower;
  if (e.code === 'Space' || rawKey === ' ') {
    mainKey = 'space';
  } else if (lower === 'escape') {
    mainKey = 'escape';
  } else if (lower === 'enter' || lower === 'return') {
    mainKey = 'enter';
  } else if (lower === 'backspace') {
    mainKey = 'backspace';
  } else if (lower === 'delete') {
    mainKey = 'delete';
  } else if (lower === 'tab') {
    mainKey = 'tab';
  } else if (lower === '+') {
    mainKey = '+';
  }

  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('ctrl');
  if (e.altKey) parts.push('alt');
  // Preserve shift for letters, function keys, arrows, space, etc.,
  // while keeping unmodified symbol keys like '[' or ']' clean if shift wasn't required.
  const isPrintableSymbol =
    mainKey.length === 1 && !/[a-z0-9]/.test(mainKey);
  if (e.shiftKey && (!isPrintableSymbol || e.ctrlKey || e.metaKey || e.altKey)) {
    parts.push('shift');
  }
  parts.push(mainKey);
  return parts.join('+');
}

export function normalizeKeyComboString(combo: string): string {
  const tokens = combo
    .split('+')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return '';
  const hasCtrl = tokens.includes('ctrl') || tokens.includes('cmd') || tokens.includes('meta');
  const hasAlt = tokens.includes('alt');
  const hasShift = tokens.includes('shift');
  const main = tokens.filter(
    (t) => t !== 'ctrl' && t !== 'cmd' && t !== 'meta' && t !== 'alt' && t !== 'shift'
  )[0];
  if (!main) return '';
  const ordered: string[] = [];
  if (hasCtrl) ordered.push('ctrl');
  if (hasAlt) ordered.push('alt');
  if (hasShift) ordered.push('shift');
  ordered.push(main);
  return ordered.join('+');
}

export function formatKeyComboDisplay(combo: string): string {
  if (!combo) return 'Sin tecla';
  const tokens = combo.split('+').filter(Boolean);
  return tokens
    .map((t) => {
      switch (t) {
        case 'ctrl':
          return 'Ctrl';
        case 'alt':
          return 'Alt';
        case 'shift':
          return 'Shift';
        case 'space':
          return 'Espacio';
        case 'arrowleft':
          return '←';
        case 'arrowright':
          return '→';
        case 'arrowup':
          return '↑';
        case 'arrowdown':
          return '↓';
        case 'escape':
          return 'Esc';
        case 'enter':
          return 'Enter';
        case 'backspace':
          return 'Retroceso';
        case 'delete':
          return 'Supr';
        case 'tab':
          return 'Tab';
        default:
          return t.length === 1 ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1);
      }
    })
    .join(' + ');
}

export function describeKeybindAction(
  action: KeybindAction,
  toolLabels?: Record<string, string>
): string {
  if (action.kind === 'command' && action.command) {
    const found = KEYBIND_COMMANDS_CATALOG.find((c) => c.id === action.command);
    return found ? found.label : action.command;
  }
  if (action.kind === 'tool' && action.tool) {
    return toolLabels?.[action.tool] || action.tool;
  }
  return 'Acción';
}

export function cloneDefaultKeybinds(): StudioKeybind[] {
  return DEFAULT_STUDIO_KEYBINDS.map((kb) => ({
    ...kb,
    actions: kb.actions.map((a) => ({ ...a })),
  }));
}

export function loadStoredKeybinds(): StudioKeybind[] {
  try {
    const raw = localStorage.getItem(KEYBINDS_STORAGE_KEY);
    if (!raw) return cloneDefaultKeybinds();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDefaultKeybinds();
    return parsed
      .filter(
        (item): item is StudioKeybind =>
          item &&
          typeof item.id === 'string' &&
          typeof item.keyCombo === 'string' &&
          Array.isArray(item.actions)
      )
      .map((item) => ({
        id: item.id,
        name: typeof item.name === 'string' ? item.name : 'Keybind',
        keyCombo: normalizeKeyComboString(item.keyCombo),
        enabled: item.enabled !== false,
        actions: item.actions.filter(
          (a) =>
            a &&
            typeof a.id === 'string' &&
            ((a.kind === 'command' && typeof a.command === 'string') ||
              (a.kind === 'tool' && typeof a.tool === 'string'))
        ),
      }));
  } catch {
    return cloneDefaultKeybinds();
  }
}

export function saveStoredKeybinds(keybinds: StudioKeybind[]): void {
  try {
    localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(keybinds));
  } catch {
    // ignore quota errors
  }
}

export function resetStoredKeybinds(): StudioKeybind[] {
  const defaults = cloneDefaultKeybinds();
  saveStoredKeybinds(defaults);
  return defaults;
}
