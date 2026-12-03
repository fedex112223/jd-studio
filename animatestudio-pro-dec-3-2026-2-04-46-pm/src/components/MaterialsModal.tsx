import React, { useState } from 'react';
import { X, Package, Plus, Trash2, Check } from 'lucide-react';
import { MaterialCategory, MaterialItem, SelectionState } from '../types/animation';

interface MaterialsModalProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialItem[];
  selection: SelectionState | null;
  onSaveMaterial: (name: string, category: MaterialCategory) => boolean;
  onInsertMaterial: (item: MaterialItem) => void;
  onDeleteMaterial: (id: string) => void;
}

const CATEGORIES: MaterialCategory[] = ['Caras', 'Ojos', 'Bocas', 'Cuerpos', 'Otros'];

export const MaterialsModal: React.FC<MaterialsModalProps> = ({
  open,
  onClose,
  materials,
  selection,
  onSaveMaterial,
  onInsertMaterial,
  onDeleteMaterial,
}) => {
  const [filterCategory, setFilterCategory] = useState<'Todos' | MaterialCategory>('Todos');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MaterialCategory>('Caras');
  const [saveFeedback, setSaveFeedback] = useState('');

  if (!open) return null;

  const filtered =
    filterCategory === 'Todos'
      ? materials
      : materials.filter((m) => m.category === filterCategory);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSaveMaterial(newName.trim(), newCategory);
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
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-slate-700 rounded-full mx-auto mt-2.5" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">Biblioteca de Materiales</h3>
              <p className="text-[11px] text-slate-400 truncate">
                Guarda e inserta caras, ojos, bocas o cuerpos
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 shrink-0"
            title="Cerrar materiales"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Save Current Drawing as Material */}
          <form
            onSubmit={handleSave}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Guardar {selection ? 'selección actual' : 'capa actual'} como material
              </span>
              {saveFeedback && (
                <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {saveFeedback}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej: Ojos felices, Boca gritando..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 min-h-[44px]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[44px]"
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
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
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
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Materials Grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-10 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-400">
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
                  className="bg-slate-950 border border-slate-800 hover:border-blue-500 rounded-2xl p-2.5 flex flex-col gap-2 cursor-pointer transition-all group relative"
                >
                  <div className="aspect-square rounded-xl bg-white border border-slate-700/60 flex items-center justify-center p-2 overflow-hidden">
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
                      <div className="text-[10px] text-slate-400">{item.category}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteMaterial(item.id);
                      }}
                      className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-red-600/20 text-slate-400 hover:text-red-400 flex items-center justify-center shrink-0"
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
