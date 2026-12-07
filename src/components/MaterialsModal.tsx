import React, { useMemo, useState } from 'react';
import { X, Package, Plus, Trash2, Check, Layers } from 'lucide-react';
import { ClipboardData, MaterialCategory, MaterialItem, SelectionState } from '../types/animation';

interface MaterialsModalProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialItem[];
  selection: SelectionState | null;
  onPreviewMaterialCapture?: (scope: 'active' | 'visible') => ClipboardData | null;
  onSaveMaterial: (
    name: string,
    category: MaterialCategory,
    scope?: 'active' | 'visible'
  ) => boolean;
  onInsertMaterial: (item: MaterialItem) => void;
  onDeleteMaterial: (id: string) => void;
}

const CATEGORIES: MaterialCategory[] = ['Caras', 'Ojos', 'Bocas', 'Cuerpos', 'Otros'];

export const MaterialsModal: React.FC<MaterialsModalProps> = ({
  open,
  onClose,
  materials,
  selection,
  onPreviewMaterialCapture,
  onSaveMaterial,
  onInsertMaterial,
  onDeleteMaterial,
}) => {
  const [filterCategory, setFilterCategory] = useState<'Todos' | MaterialCategory>('Todos');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MaterialCategory>('Caras');
  const [captureScope, setCaptureScope] = useState<'active' | 'visible'>('active');
  const [saveFeedback, setSaveFeedback] = useState('');

  const previewCapture = useMemo(() => {
    if (!open || !onPreviewMaterialCapture) return null;
    return onPreviewMaterialCapture(captureScope);
  }, [open, selection, captureScope, onPreviewMaterialCapture]);

  if (!open) return null;

  const filtered =
    filterCategory === 'Todos'
      ? materials
      : materials.filter((m) => m.category === filterCategory);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSaveMaterial(newName.trim(), newCategory, captureScope);
    if (ok) {
      setNewName('');
      setFilterCategory(newCategory);
      setSaveFeedback('Guardado en Materiales');
      setTimeout(() => setSaveFeedback(''), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="frosted-matte border border-white/15 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-neutral-600/80 rounded-full mx-auto mt-2.5 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 text-neutral-200 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">Biblioteca de Materiales</h3>
              <p className="text-[11px] text-neutral-300/80 truncate">
                Guarda e inserta caras, ojos, bocas o cuerpos
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
            title="Cerrar materiales"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 min-h-0 touch-scroll-y space-y-5">
          {/* Save Current Selection or Layer as Material */}
          <form
            onSubmit={handleSave}
            className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-neutral-200">
                Guardar {selection ? 'selección actual' : 'capa actual'} como material
              </span>
              {saveFeedback && (
                <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {saveFeedback}
                </span>
              )}
            </div>

            {/* Live Selection / Layer Preview + Scope Toggle */}
            <div className="flex items-center gap-3 bg-neutral-900/70 border border-neutral-800 rounded-xl p-2.5">
              <div className="w-16 h-16 rounded-lg bg-white border border-neutral-700/70 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                {previewCapture ? (
                  <img
                    src={previewCapture.dataUrl}
                    alt="Vista previa de material"
                    className="max-w-full max-h-full object-contain pointer-events-none"
                  />
                ) : (
                  <Package className="w-5 h-5 text-neutral-400" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="text-[11px] text-neutral-300 font-medium truncate">
                  {previewCapture
                    ? `${selection ? 'Objeto seleccionado' : 'Contenido detectado'} · ${previewCapture.width}×${previewCapture.height} px`
                    : selection
                    ? 'Área seleccionada sin trazos visibles'
                    : 'No hay trazos en la capa actual'}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCaptureScope('active')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors flex items-center gap-1 min-h-[28px] ${
                      captureScope === 'active'
                        ? 'bg-neutral-700 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <Layers className="w-3 h-3" /> Capa activa
                  </button>
                  <button
                    type="button"
                    onClick={() => setCaptureScope('visible')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors flex items-center gap-1 min-h-[28px] ${
                      captureScope === 'visible'
                        ? 'bg-neutral-700 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <Layers className="w-3 h-3" /> Capas visibles
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej: Ojos felices, Boca gritando..."
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-500 min-h-[44px]"
              />
              <button
                type="submit"
                disabled={Boolean(onPreviewMaterialCapture) && !previewCapture}
                className="px-4 py-2.5 bg-neutral-700 hover:bg-neutral-600 disabled:bg-neutral-800 disabled:text-neutral-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Plus className="w-4 h-4" /> Guardar
              </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setNewCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                    newCategory === cat
                      ? 'bg-neutral-800/20 border-neutral-500 text-neutral-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </form>

          {/* Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(['Todos', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] border transition-colors ${
                  filterCategory === cat
                    ? 'bg-neutral-700 border-neutral-500 text-white'
                    : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Materials Grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-10 bg-neutral-950 border border-neutral-800 rounded-2xl text-xs text-neutral-400">
              No hay materiales en esta categoría todavía. Dibuja algo y guárdalo arriba.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    onInsertMaterial(item);
                    onClose();
                  }}
                  className="bg-neutral-950 border border-neutral-800 hover:border-neutral-500 rounded-2xl p-2.5 flex flex-col gap-2 cursor-pointer transition-all group relative"
                >
                  <div className="aspect-square rounded-xl bg-white border border-neutral-700/60 flex items-center justify-center p-2 overflow-hidden">
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="max-w-full max-h-full object-contain pointer-events-none"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-neutral-400">{item.category}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteMaterial(item.id);
                      }}
                      className="w-8 h-8 rounded-lg bg-neutral-900 hover:bg-neutral-800/20 text-neutral-400 hover:text-neutral-300 flex items-center justify-center shrink-0"
                      title="Eliminar material"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
