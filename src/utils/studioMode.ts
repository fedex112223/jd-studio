import { FloatingActionId, ToolType } from '../types/animation';

export const SIMPLE_MODE_STORAGE_KEY = 'anistudio_simple_mode_v1';

export const SIMPLE_MODE_ESSENTIAL_TOOLS: ReadonlySet<ToolType> = new Set<ToolType>([
  'pencil',
  'eraser',
  'fill',
  'eyedropper',
  'lasso',
  'move-object',
  'hand',
  'line',
  'rect',
  'circle',
  'star',
  'text',
]);

export const SIMPLE_MODE_FLOATING_IDS: ReadonlySet<FloatingActionId> = new Set<FloatingActionId>([
  'add-frame',
  'del-frame',
  'undo',
  'redo',
  'tool:pencil',
  'tool:eraser',
  'tool:fill',
  'tool:eyedropper',
  'tool:lasso',
  'tool:move-object',
  'tool:hand',
  'tool:line',
  'tool:rect',
  'tool:circle',
]);

export type GearModalTabId =
  | 'herramientas'
  | 'rigging'
  | 'pinceles'
  | 'efectos'
  | 'interfaz'
  | 'vista'
  | 'capas'
  | 'animacion'
  | 'ia'
  | 'ajustes'
  | 'exportar';

export const SIMPLE_MODE_GEAR_TABS: ReadonlySet<GearModalTabId> = new Set<GearModalTabId>([
  'herramientas',
  'pinceles',
  'vista',
  'capas',
  'animacion',
  'ajustes',
  'exportar',
]);

export function isEssentialSimpleTool(tool: ToolType): boolean {
  return SIMPLE_MODE_ESSENTIAL_TOOLS.has(tool);
}

export function isAllowedFloatingActionInMode(
  id: FloatingActionId,
  simpleMode: boolean,
  isDrawingOnly: boolean
): boolean {
  if (isDrawingOnly) {
    if (
      id === 'add-frame' ||
      id === 'del-frame' ||
      id === 'tool:motion-path' ||
      id === 'tool:auto-fill' ||
      id === 'tool:camera' ||
      id === 'tool:inbetween' ||
      id === 'tool:frame-shift' ||
      id === 'tool:arc-tracker' ||
      id === 'tool:dope-sheet' ||
      id === 'tool:keyframe-easing' ||
      id === 'tool:frame-onion-custom' ||
      id === 'tool:split-wipe-compare' ||
      id === 'tool:camera-shake-fx' ||
      id === 'tool:frame-pace-timer' ||
      id === 'tool:batch-frame-edit' ||
      id === 'tool:loop-seam-helper'
    ) {
      return false;
    }
  }
  if (!simpleMode) return true;
  return SIMPLE_MODE_FLOATING_IDS.has(id);
}

export function getFallbackToolForSimpleMode(current: ToolType): ToolType {
  return isEssentialSimpleTool(current) ? current : 'pencil';
}

export function loadSimpleModePreference(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(SIMPLE_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSimpleModePreference(enabled: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SIMPLE_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
