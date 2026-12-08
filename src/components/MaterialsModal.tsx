import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Package,
  Plus,
  Trash2,
  Check,
  Layers,
  RefreshCw,
  Sparkles,
  ArrowRightLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import {
  ClipboardData,
  MaterialCategory,
  MaterialItem,
  Project,
  SelectionState,
} from '../types/animation';
import {
  DetectedLayerMaterial,
  detectLayerMaterial,
} from '../utils/materialManager';

interface MaterialsModalProps {
  open: boolean;
  onClose: () => void;
  materials: MaterialItem[];
  selection: SelectionState | null;
  project?: Project;
  currentFrameIndex?: number;
  activeLayerId?: string;
  onSelectLayer?: (layerId: string) => void;
  onPreviewMaterialCapture?: (scope: 'active' | 'visible') => ClipboardData | null;
  onSaveMaterial: (
    name: string,
    category: MaterialCategory,
    scope?: 'active' | 'visible'
  ) => boolean;
  onInsertMaterial: (item: MaterialItem) => void;
  onReplaceMaterial?: (item: MaterialItem, allFrames: boolean) => void;
  onDeleteMaterial: (id: string) => void;
}

const CATEGORIES: MaterialCategory[] = ['Caras', 'Ojos', 'Bocas', 'Cuerpos', 'Otros'];

export const MaterialsModal: React.FC<MaterialsModalProps> = ({
  open,
  onClose,
  materials,
  selection,
  project,
  currentFrameIndex = 0,
  activeLayerId,
  onSelectLayer,
  onPreviewMaterialCapture,
  onSaveMaterial,
  onInsertMaterial,
  onReplaceMaterial,
  onDeleteMaterial,
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'save'>('catalog');
  const [filterCategory, setFilterCategory] = useState<'Todos' | MaterialCategory>('Todos');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(activeLayerId || '');
  const [touchMode, setTouchMode] = useState<'replace' | 'insert'>('replace');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MaterialCategory>('Caras');
  const [captureScope, setCaptureScope] = useState<'active' | 'visible'>('active');
  const [actionFeedback, setActionFeedback] = useState('');

  useEffect(() => {
    if (activeLayerId) {
      setSelectedLayerId(activeLayerId);
    }
  }, [activeLayerId]);

  // Live Material Detection on the selected layer
  const detectedMaterial: DetectedLayerMaterial | null = useMemo(() => {
    if (!open || !project) return null;
    const targetLId = selectedLayerId || activeLayerId || project.layers[0]?.id || '';
    if (!targetLId) return null;
    return detectLayerMaterial(project, currentFrameIndex, targetLId, materials);
  }, [open, project, currentFrameIndex, selectedLayerId, activeLayerId, materials]);

  // Auto-focus category tab based on detected layer (e.g. if layer is 'Boca', default to 'Bocas')
  useEffect(() => {
    if (open && detectedMaterial && detectedMaterial.hasArtwork) {
      if (detectedMaterial.inferredCategory && detectedMaterial.inferredCategory !== 'Otros') {
        setFilterCategory(detectedMaterial.inferredCategory);
      }
    }
  }, [open, detectedMaterial?.layerId, detectedMaterial?.hasArtwork]);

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
      setActionFeedback('Material guardado en biblioteca');
      setTimeout(() => setActionFeedback(''), 2500);
      setActiveTab('catalog');
    }
  };

  const handleExecuteReplace = (item: MaterialItem, allFrames: boolean) => {
    if (onReplaceMaterial) {
      onReplaceMaterial(item, allFrames);
      const scopeLabel = allFrames ? 'todos los fotogramas' : `fotograma ${currentFrameIndex + 1}`;
      setActionFeedback(`"${item.name}" reemplazado en ${scopeLabel}`);
      setTimeout(() => setActionFeedback(''), 2500);
    } else {
      onInsertMaterial(item);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="frosted-matte border border-white/15 rounded-t-3xl md:rounded-3xl w-full max-w-2xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden safe-pb"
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
              <h3 className="text-sm font-bold text-white truncate">
                Materiales & Reemplazo en Capa
              </h3>
              <p className="text-[11px] text-neutral-300/80 truncate">
                Detecta y sustituye bocas, ojos o caras manteniendo posición y escala
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actionFeedback && (
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-1 rounded-xl">
                <Check className="w-3.5 h-3.5" />
                <span className="truncate max-w-[160px] sm:max-w-none">{actionFeedback}</span>
              </span>
            )}
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
              title="Cerrar materiales"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Primary Tabs (Catálogo & Reemplazo vs Guardar Nuevo) */}
        <div className="px-5 pt-3 pb-1 border-b border-white/10 flex items-center justify-between gap-2 bg-black/20 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 studio-interactive ${
                activeTab === 'catalog'
                  ? 'bg-neutral-700 border-neutral-400 text-white'
                  : 'bg-black/30 border-white/10 text-neutral-300 hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-neutral-300" />
              <span>Catálogo y Reemplazo</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('save')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 studio-interactive ${
                activeTab === 'save'
                  ? 'bg-neutral-700 border-neutral-400 text-white'
                  : 'bg-black/30 border-white/10 text-neutral-300 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-neutral-300" />
              <span>Guardar como Material</span>
            </button>
          </div>

          {activeTab === 'catalog' && (
            <div className="hidden sm:flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-[11px]">
              <span className="text-neutral-400 px-1.5 font-medium">Al tocar:</span>
              <button
                type="button"
                onClick={() => setTouchMode('replace')}
                className={`px-2 py-0.5 rounded-lg font-semibold transition-colors ${
                  touchMode === 'replace'
                    ? 'bg-emerald-600/90 text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="Sustituye inmediatamente el material de la capa conservando tamaño y posición"
              >
                Sustituir
              </button>
              <button
                type="button"
                onClick={() => setTouchMode('insert')}
                className={`px-2 py-0.5 rounded-lg font-semibold transition-colors ${
                  touchMode === 'insert'
                    ? 'bg-neutral-700 text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
                title="Inserta como nuevo elemento flotante"
              >
                Insertar
              </button>
            </div>
          )}
        </div>

        <div className="p-5 flex-1 min-h-0 touch-scroll-y space-y-4">
          {activeTab === 'catalog' && (
            <>
              {/* DETECTOR DE MATERIALES EN CAPA ACTIVA */}
              {project && (
                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-white">
                        Detector de Materiales en Capa
                      </span>
                    </div>

                    {/* Layer Picker */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-neutral-400">Capa:</span>
                      <select
                        value={selectedLayerId}
                        onChange={(e) => {
                          const nextLId = e.target.value;
                          setSelectedLayerId(nextLId);
                          onSelectLayer?.(nextLId);
                        }}
                        className="bg-neutral-900 border border-neutral-700 text-neutral-200 text-xs rounded-xl px-2.5 py-1 outline-none min-h-[32px]"
                      >
                        {project.layers.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Detected Status Card */}
                  <div className="flex items-center gap-3 bg-neutral-900/80 border border-neutral-800 rounded-xl p-2.5">
                    <div className="w-16 h-16 rounded-xl bg-white/95 border border-neutral-700 flex items-center justify-center p-1.5 shrink-0 overflow-hidden shadow-inner">
                      {detectedMaterial?.matchedMaterial ? (
                        <img
                          src={detectedMaterial.matchedMaterial.dataUrl}
                          alt={detectedMaterial.matchedMaterial.name}
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                      ) : previewCapture && previewCapture.dataUrl ? (
                        <img
                          src={previewCapture.dataUrl}
                          alt="Arte de capa"
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                      ) : (
                        <Package className="w-6 h-6 text-neutral-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {detectedMaterial?.hasArtwork
                            ? detectedMaterial.matchedMaterial
                              ? detectedMaterial.matchedMaterial.name
                              : `Arte en capa "${detectedMaterial.layerName}"`
                            : `Capa "${detectedMaterial?.layerName || 'Capa'}" vacía en F${currentFrameIndex + 1}`}
                        </span>
                        {detectedMaterial?.hasArtwork && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30 shrink-0">
                            Detectado
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-neutral-300 flex items-center gap-2 flex-wrap">
                        {detectedMaterial?.hasArtwork ? (
                          <>
                            <span>
                              Centro: X:{detectedMaterial.bounds.cx}, Y:{detectedMaterial.bounds.cy}
                            </span>
                            <span>·</span>
                            <span>
                              {detectedMaterial.bounds.width}×{detectedMaterial.bounds.height} px
                            </span>
                            <span>·</span>
                            <span className="text-neutral-400 font-medium">
                              Categoría sugerida: {detectedMaterial.inferredCategory}
                            </span>
                          </>
                        ) : (
                          <span className="text-neutral-400">
                            Al sustituir o insertar, se centrará en el lienzo (X:{Math.round(project.width / 2)}, Y:{Math.round(project.height / 2)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Filter Tabs & Quick Mode Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1">
                    {(['Todos', ...CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setFilterCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[36px] border transition-colors ${
                          filterCategory === cat
                            ? 'bg-neutral-700 border-neutral-400 text-white'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="sm:hidden flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-[10px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setTouchMode('replace')}
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        touchMode === 'replace' ? 'bg-emerald-600 text-white' : 'text-neutral-400'
                      }`}
                    >
                      Sustituir
                    </button>
                    <button
                      type="button"
                      onClick={() => setTouchMode('insert')}
                      className={`px-2 py-0.5 rounded-lg font-semibold ${
                        touchMode === 'insert' ? 'bg-neutral-700 text-white' : 'text-neutral-400'
                      }`}
                    >
                      Insertar
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-400 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    {touchMode === 'replace'
                      ? `Toca cualquier material para sustituirlo en ${detectedMaterial?.layerName || 'la capa activa'} (F${currentFrameIndex + 1}) manteniendo el mismo centro y tamaño.`
                      : 'Toca cualquier material para insertarlo como nuevo elemento arrastrable.'}
                  </span>
                </p>
              </div>

              {/* Materials Grid */}
              {filtered.length === 0 ? (
                <div className="text-center py-10 bg-neutral-950 border border-neutral-800 rounded-2xl text-xs text-neutral-400">
                  No hay materiales en esta categoría todavía. Guarda bocas o caras en la pestaña "Guardar como Material".
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filtered.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (touchMode === 'replace') {
                          handleExecuteReplace(item, false);
                        } else {
                          onInsertMaterial(item);
                          onClose();
                        }
                      }}
                      className="bg-neutral-950 border border-neutral-800 hover:border-neutral-500 rounded-2xl p-2.5 flex flex-col gap-2 cursor-pointer transition-all group relative studio-card-hover"
                    >
                      <div className="aspect-square rounded-xl bg-white border border-neutral-700/60 flex items-center justify-center p-2 overflow-hidden shadow-inner relative">
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                        <span className="absolute top-1.5 right-1.5 text-[9px] px-1.5 py-0.5 rounded-md bg-neutral-900/80 text-white font-medium backdrop-blur-sm">
                          {item.width}×{item.height}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1 px-0.5">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-neutral-400">{item.category}</div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExecuteReplace(item, true);
                            }}
                            className="w-7 h-7 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/60 text-neutral-300 hover:text-white flex items-center justify-center text-[10px]"
                            title="Reemplazar en todos los fotogramas"
                          >
                            <RefreshCw className="w-3 h-3 text-emerald-400" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteMaterial(item.id);
                            }}
                            className="w-7 h-7 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center"
                            title="Eliminar material"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'save' && (
            /* Save Current Selection or Layer as Material */
            <form
              onSubmit={handleSave}
              className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-neutral-200">
                  Guardar {selection ? 'selección actual' : 'capa actual'} como nuevo material
                </span>
                {actionFeedback && (
                  <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {actionFeedback}
                  </span>
                )}
              </div>

              {/* Live Selection / Layer Preview + Scope Toggle */}
              <div className="flex items-center gap-3 bg-neutral-900/70 border border-neutral-800 rounded-xl p-2.5">
                <div className="w-16 h-16 rounded-xl bg-white border border-neutral-700/70 flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-inner">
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
                  placeholder="Ej: Ojos felices, Boca gritando, Mano puño..."
                  className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-500 min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={Boolean(onPreviewMaterialCapture) && !previewCapture}
                  className="px-4 py-2.5 bg-neutral-700 hover:bg-neutral-600 disabled:bg-neutral-800 disabled:text-neutral-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[44px] studio-interactive"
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
          )}
        </div>
      </div>
    </div>
  );
};
