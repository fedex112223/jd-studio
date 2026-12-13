import React, { useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Search,
  Layers,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  KeybindAction,
  StudioKeybind,
  StudioKeybindCommand,
  ToolType,
} from '../types/animation';
import {
  KEYBIND_COMMANDS_CATALOG,
  KeybindCommandCategory,
  describeKeybindAction,
  formatKeyComboDisplay,
  normalizeKeyComboString,
  normalizeKeyboardEventToCombo,
} from '../utils/keybinds';

interface ToolOptionItem {
  id: ToolType;
  label: string;
}

interface KeybindsSectionProps {
  keybinds: StudioKeybind[];
  toolItems: ToolOptionItem[];
  onUpdateKeybinds: (next: StudioKeybind[]) => void;
  onResetKeybinds: () => void;
  onCaptureActiveChange?: (capturing: boolean) => void;
}

const QUICK_KEY_SUGGESTIONS: string[] = [
  'q',
  'w',
  'a',
  's',
  'd',
  'f',
  '1',
  '2',
  '3',
  '4',
  '5',
  'f1',
  'f2',
  'f3',
  'f4',
  'space',
];

const COMMAND_CATEGORIES: ('Todas' | KeybindCommandCategory)[] = [
  'Todas',
  'Edición',
  'Fotogramas',
  'Capas',
  'Lienzo y Vista',
  'Pincel',
  'Ventanas y Exportar',
];

export const KeybindsSection: React.FC<KeybindsSectionProps> = ({
  keybinds,
  toolItems,
  onUpdateKeybinds,
  onResetKeybinds,
  onCaptureActiveChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftKeyCombo, setDraftKeyCombo] = useState('');
  const [draftActions, setDraftActions] = useState<KeybindAction[]>([]);
  const [isCapturingDraftKey, setIsCapturingDraftKey] = useState(false);
  const [quickRebindId, setQuickRebindId] = useState<string | null>(null);
  const [actionPickerTab, setActionPickerTab] = useState<'commands' | 'tools'>('commands');
  const [commandCategory, setCommandCategory] = useState<'Todas' | KeybindCommandCategory>('Todas');
  const [actionSearch, setActionSearch] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const toolLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of toolItems) {
      map[t.id] = t.label;
    }
    return map;
  }, [toolItems]);

  const anyCapturing = isCapturingDraftKey || quickRebindId !== null;

  useEffect(() => {
    onCaptureActiveChange?.(anyCapturing);
    return () => {
      onCaptureActiveChange?.(false);
    };
  }, [anyCapturing, onCaptureActiveChange]);

  // Global capture-phase listener when recording a specific key
  useEffect(() => {
    if (!anyCapturing) return;
    const onCaptureKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
        setIsCapturingDraftKey(false);
        setQuickRebindId(null);
        return;
      }

      const combo = normalizeKeyboardEventToCombo(e);
      if (!combo) return;

      if (quickRebindId) {
        onUpdateKeybinds(
          keybinds.map((kb) =>
            kb.id === quickRebindId ? { ...kb, keyCombo: combo } : kb
          )
        );
        setQuickRebindId(null);
      } else if (isCapturingDraftKey) {
        setDraftKeyCombo(combo);
        setIsCapturingDraftKey(false);
      }
    };

    window.addEventListener('keydown', onCaptureKeyDown, true);
    return () => window.removeEventListener('keydown', onCaptureKeyDown, true);
  }, [anyCapturing, isCapturingDraftKey, quickRebindId, keybinds, onUpdateKeybinds]);

  const openNewKeybindEditor = () => {
    setEditingId(null);
    setDraftName('');
    setDraftKeyCombo('');
    setDraftActions([]);
    setActionSearch('');
    setActionPickerTab('commands');
    setEditorOpen(true);
    setIsCapturingDraftKey(true);
    setQuickRebindId(null);
  };

  const openEditKeybindEditor = (kb: StudioKeybind) => {
    setEditingId(kb.id);
    setDraftName(kb.name);
    setDraftKeyCombo(kb.keyCombo);
    setDraftActions(kb.actions.map((a) => ({ ...a })));
    setActionSearch('');
    setActionPickerTab('commands');
    setEditorOpen(true);
    setIsCapturingDraftKey(false);
    setQuickRebindId(null);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingId(null);
    setIsCapturingDraftKey(false);
  };

  const addCommandAction = (command: StudioKeybindCommand) => {
    setDraftActions((prev) => [
      ...prev,
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'command',
        command,
      },
    ]);
  };

  const addToolAction = (tool: ToolType) => {
    setDraftActions((prev) => [
      ...prev,
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'tool',
        tool,
      },
    ]);
  };

  const removeDraftAction = (actionId: string) => {
    setDraftActions((prev) => prev.filter((a) => a.id !== actionId));
  };

  const moveDraftAction = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= draftActions.length) return;
    setDraftActions((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const normalizedDraftCombo = normalizeKeyComboString(draftKeyCombo);
  const conflictingKeybinds = useMemo(() => {
    if (!normalizedDraftCombo) return [];
    return keybinds.filter(
      (kb) =>
        kb.id !== editingId &&
        kb.enabled &&
        kb.keyCombo === normalizedDraftCombo
    );
  }, [keybinds, editingId, normalizedDraftCombo]);

  const handleSaveDraft = () => {
    if (!normalizedDraftCombo || draftActions.length === 0) return;
    const autoName =
      draftName.trim() ||
      draftActions.map((a) => describeKeybindAction(a, toolLabelMap)).join(' + ');

    if (editingId) {
      onUpdateKeybinds(
        keybinds.map((kb) =>
          kb.id === editingId
            ? {
                ...kb,
                name: autoName,
                keyCombo: normalizedDraftCombo,
                actions: draftActions,
              }
            : kb
        )
      );
    } else {
      const created: StudioKeybind = {
        id: `kb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: autoName,
        keyCombo: normalizedDraftCombo,
        enabled: true,
        actions: draftActions,
      };
      onUpdateKeybinds([created, ...keybinds]);
    }
    closeEditor();
  };

  const handleToggleKeybind = (id: string) => {
    onUpdateKeybinds(
      keybinds.map((kb) => (kb.id === id ? { ...kb, enabled: !kb.enabled } : kb))
    );
  };

  const handleDeleteKeybind = (id: string) => {
    onUpdateKeybinds(keybinds.filter((kb) => kb.id !== id));
    if (editingId === id) closeEditor();
  };

  const filteredKeybinds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return keybinds;
    return keybinds.filter((kb) => {
      const keyDisplay = formatKeyComboDisplay(kb.keyCombo).toLowerCase();
      const actionLabels = kb.actions
        .map((a) => describeKeybindAction(a, toolLabelMap).toLowerCase())
        .join(' ');
      return (
        kb.name.toLowerCase().includes(q) ||
        kb.keyCombo.toLowerCase().includes(q) ||
        keyDisplay.includes(q) ||
        actionLabels.includes(q)
      );
    });
  }, [keybinds, searchQuery, toolLabelMap]);

  const filteredCommands = useMemo(() => {
    const q = actionSearch.trim().toLowerCase();
    return KEYBIND_COMMANDS_CATALOG.filter((c) => {
      if (commandCategory !== 'Todas' && c.category !== commandCategory) {
        return false;
      }
      if (!q) return true;
      return (
        c.label.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
  }, [actionSearch, commandCategory]);

  const filteredTools = useMemo(() => {
    const q = actionSearch.trim().toLowerCase();
    if (!q) return toolItems;
    return toolItems.filter(
      (t) =>
        t.label.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)
    );
  }, [actionSearch, toolItems]);

  const activeCount = keybinds.filter((kb) => kb.enabled && kb.keyCombo).length;

  return (
    <div
      id="studio-keybinds-section"
      data-keybind-capture="true"
      className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3.5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-neutral-900 border border-neutral-700 text-white flex items-center justify-center shrink-0">
            <Keyboard className="w-4 h-4 icon-anim-spark" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                Keybinds Editables (Teclas y Macros)
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-neutral-800 border border-neutral-700 text-[10px] font-mono text-neutral-300">
                {activeCount} activos
              </span>
            </div>
            <p className="text-[11px] text-neutral-400">
              Asigna una tecla específica para ejecutar 1 o varias acciones al instante.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 text-[11px] font-semibold flex items-center gap-1.5 studio-interactive"
              title="Restaurar keybinds predeterminados"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restaurar</span>
            </button>
          ) : (
            <div className="flex items-center gap-1 bg-neutral-900 border border-amber-500/50 rounded-xl px-2 py-1">
              <span className="text-[10px] text-amber-200 font-semibold">¿Restaurar?</span>
              <button
                type="button"
                onClick={() => {
                  onResetKeybinds();
                  setConfirmReset(false);
                  closeEditor();
                }}
                className="px-2 py-0.5 rounded-lg bg-amber-500 text-neutral-950 text-[10px] font-bold"
              >
                Sí
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-1.5 py-0.5 rounded-lg text-neutral-400 hover:text-white text-[10px]"
              >
                No
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openNewKeybindEditor}
            className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 shadow studio-interactive"
          >
            <Plus className="w-3.5 h-3.5" />
            Agregar Keybind
          </button>
        </div>
      </div>

      {/* Inline Creator / Editor */}
      {editorOpen && (
        <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-600/80 space-y-3.5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-neutral-300" />
              {editingId ? 'Editar Keybind' : 'Nuevo Keybind (Tecla + Acciones)'}
            </span>
            <button
              type="button"
              onClick={closeEditor}
              className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center"
              title="Cancelar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step 1: Specific Key Capture + Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-neutral-300">
                1. Tecla específica
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setQuickRebindId(null);
                    setIsCapturingDraftKey((v) => !v);
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-bold text-left flex items-center justify-between min-h-[40px] transition-all ${
                    isCapturingDraftKey
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 animate-pulse'
                      : draftKeyCombo
                      ? 'bg-neutral-950 border-neutral-600 text-white hover:border-neutral-400'
                      : 'bg-neutral-950 border-neutral-700 text-neutral-400 hover:border-neutral-500'
                  }`}
                >
                  <span className="truncate">
                    {isCapturingDraftKey
                      ? 'Presiona una tecla ahora... (Esc cancela)'
                      : draftKeyCombo
                      ? formatKeyComboDisplay(draftKeyCombo)
                      : 'Tocar para capturar tecla'}
                  </span>
                  <Keyboard className="w-3.5 h-3.5 shrink-0 ml-2 opacity-80" />
                </button>
                {draftKeyCombo && (
                  <button
                    type="button"
                    onClick={() => setDraftKeyCombo('')}
                    className="w-10 h-10 rounded-xl bg-neutral-950 border border-neutral-800 hover:border-neutral-600 text-neutral-400 hover:text-white flex items-center justify-center shrink-0"
                    title="Limpiar tecla"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Quick key chips for touch / quick pick */}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {QUICK_KEY_SUGGESTIONS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setDraftKeyCombo(k);
                      setIsCapturingDraftKey(false);
                    }}
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono border transition-colors ${
                      normalizedDraftCombo === k
                        ? 'bg-neutral-200 text-neutral-950 border-white font-bold'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-white hover:border-neutral-600'
                    }`}
                  >
                    {formatKeyComboDisplay(k)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-neutral-300">
                Nombre del keybind (opcional)
              </label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Ej: Nuevo frame + Pincel tinta"
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 focus:border-neutral-500 rounded-xl text-xs text-white placeholder-neutral-500 outline-none min-h-[40px]"
              />
              {conflictingKeybinds.length > 0 && (
                <div className="flex items-start gap-1.5 p-2 rounded-xl bg-amber-500/10 border border-amber-500/40 text-[10px] text-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    La tecla <strong>{formatKeyComboDisplay(normalizedDraftCombo)}</strong> ya está asignada a:{' '}
                    {conflictingKeybinds.map((c) => c.name).join(', ')}. Al presionarla se ejecutarán ambos o puedes desactivar el otro.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Actions attached to this key (1 or more) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-neutral-400" />
                2. Acciones que ejecutará esta tecla ({draftActions.length})
              </span>
              {draftActions.length > 1 && (
                <span className="text-[10px] text-emerald-300 font-medium">
                  Macro multi-acción en orden
                </span>
              )}
            </div>

            {draftActions.length === 0 ? (
              <div className="p-3 rounded-xl bg-neutral-950 border border-dashed border-neutral-700 text-[11px] text-neutral-400 text-center">
                Selecciona abajo una o más acciones o herramientas para vincular a esta tecla.
              </div>
            ) : (
              <div className="space-y-1.5">
                {draftActions.map((act, idx) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-700"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-neutral-800 text-neutral-200 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-neutral-800/90 text-[9px] font-semibold uppercase tracking-wide text-neutral-400 shrink-0">
                        {act.kind === 'tool' ? 'Herramienta' : 'Comando'}
                      </span>
                      <span className="text-xs font-medium text-white truncate">
                        {describeKeybindAction(act, toolLabelMap)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveDraftAction(idx, -1)}
                        disabled={idx === 0}
                        className="w-6 h-6 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-30 text-neutral-300 flex items-center justify-center"
                        title="Subir orden"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDraftAction(idx, 1)}
                        disabled={idx === draftActions.length - 1}
                        className="w-6 h-6 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-30 text-neutral-300 flex items-center justify-center"
                        title="Bajar orden"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDraftAction(act.id)}
                        className="w-6 h-6 rounded-lg bg-neutral-900 hover:bg-red-500/20 text-neutral-400 hover:text-red-300 flex items-center justify-center"
                        title="Quitar acción"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Action Picker (Commands + All Tools) */}
          <div className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setActionPickerTab('commands')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    actionPickerTab === 'commands'
                      ? 'bg-neutral-200 text-neutral-950'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Comandos ({KEYBIND_COMMANDS_CATALOG.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActionPickerTab('tools')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    actionPickerTab === 'tools'
                      ? 'bg-neutral-200 text-neutral-950'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Herramientas ({toolItems.length})
                </button>
              </div>

              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3 h-3 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={actionSearch}
                  onChange={(e) => setActionSearch(e.target.value)}
                  placeholder="Filtrar acción o herramienta..."
                  className="w-full pl-7 pr-7 py-1.5 bg-neutral-900 border border-neutral-800 focus:border-neutral-600 rounded-lg text-[11px] text-white placeholder-neutral-500 outline-none"
                />
                {actionSearch && (
                  <button
                    type="button"
                    onClick={() => setActionSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {actionPickerTab === 'commands' && (
              <div className="flex gap-1 overflow-x-auto pb-1">
                {COMMAND_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCommandCategory(cat)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                      commandCategory === cat
                        ? 'bg-neutral-700 border-neutral-500 text-white'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-0.5">
              {actionPickerTab === 'commands'
                ? filteredCommands.map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => addCommandAction(cmd.id)}
                      className="px-2.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-600 text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-neutral-100 truncate">
                          {cmd.label}
                        </div>
                        <div className="text-[9px] text-neutral-500">{cmd.category}</div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded-md bg-neutral-800 text-neutral-200 text-[10px] font-semibold shrink-0 flex items-center gap-0.5">
                        <Plus className="w-2.5 h-2.5" /> Añadir
                      </span>
                    </button>
                  ))
                : filteredTools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => addToolAction(tool.id)}
                      className="px-2.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-600 text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="text-[11px] font-semibold text-neutral-100 truncate">
                        {tool.label}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-neutral-800 text-neutral-200 text-[10px] font-semibold shrink-0 flex items-center gap-0.5">
                        <Plus className="w-2.5 h-2.5" /> Añadir
                      </span>
                    </button>
                  ))}
            </div>
          </div>

          {/* Save / Cancel Footer */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeEditor}
              className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={!normalizedDraftCombo || draftActions.length === 0}
              className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-white disabled:bg-neutral-800 disabled:text-neutral-500 text-neutral-950 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              {editingId ? 'Guardar cambios' : 'Guardar Keybind'}
            </button>
          </div>
        </div>
      )}

      {/* Search existing keybinds */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar keybind por tecla (B, Ctrl+Z) o acción..."
          className="w-full pl-8 pr-8 py-2 bg-neutral-900 border border-neutral-800 focus:border-neutral-600 rounded-xl text-xs text-white placeholder-neutral-500 outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Keybinds List */}
      <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
        {filteredKeybinds.length === 0 ? (
          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 text-center text-xs text-neutral-400">
            No se encontraron keybinds con ese filtro.
          </div>
        ) : (
          filteredKeybinds.map((kb) => {
            const isQuickRebinding = quickRebindId === kb.id;
            return (
              <div
                key={kb.id}
                className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-colors ${
                  kb.enabled
                    ? 'bg-neutral-900/85 border-neutral-800'
                    : 'bg-neutral-950/60 border-neutral-900 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {/* Clickable Keycap Badge for quick rebind */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsCapturingDraftKey(false);
                      setQuickRebindId(isQuickRebinding ? null : kb.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-bold border shrink-0 transition-all ${
                      isQuickRebinding
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200 animate-pulse'
                        : 'bg-neutral-950 border-neutral-700 hover:border-neutral-400 text-neutral-100'
                    }`}
                    title="Toca para cambiar la tecla rápidamente"
                  >
                    {isQuickRebinding
                      ? 'Presiona tecla...'
                      : formatKeyComboDisplay(kb.keyCombo)}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {kb.name || 'Keybind'}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      {kb.actions.map((act, idx) => (
                        <span
                          key={act.id}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-neutral-950 border border-neutral-800 text-[10px] text-neutral-300"
                        >
                          {kb.actions.length > 1 && (
                            <span className="font-mono text-neutral-500">{idx + 1}.</span>
                          )}
                          <span>{describeKeybindAction(act, toolLabelMap)}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleKeybind(kb.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors ${
                      kb.enabled
                        ? 'bg-neutral-700 text-white hover:bg-neutral-600'
                        : 'bg-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                    title={kb.enabled ? 'Desactivar keybind' : 'Activar keybind'}
                  >
                    {kb.enabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditKeybindEditor(kb)}
                    className="w-8 h-8 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white flex items-center justify-center"
                    title="Editar tecla y acciones"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteKeybind(kb.id)}
                    className="w-8 h-8 rounded-lg bg-neutral-950 hover:bg-red-500/20 border border-neutral-800 hover:border-red-500/40 text-neutral-400 hover:text-red-300 flex items-center justify-center"
                    title="Eliminar keybind"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
