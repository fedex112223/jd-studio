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
  Upload,
  ArrowLeft,
  Sliders,
  Waypoints,
} from 'lucide-react';
import {
  ClipboardData,
  CustomDynamicBackgroundMeta,
  DynamicBackgroundAxis,
  DynamicBackgroundConfig,
  DynamicBackgroundId,
  DynamicBackgroundSeamMode,
  MaterialCategory,
  MaterialItem,
  Project,
  SelectionState,
} from '../types/animation';
import {
  DetectedLayerMaterial,
  detectLayerMaterial,
} from '../utils/materialManager';
import {
  drawDynamicBackground,
  DYNAMIC_BACKGROUND_PRESETS,
  processImportedDynamicBgFile,
} from '../utils/dynamicBackgrounds';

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
  onApplyDynamicBackground?: (presetId: DynamicBackgroundId) => void;
  onApplyCustomDynamicBackground?: (
    item: MaterialItem,
    overrides?: { speed?: number; motionBlurLines?: boolean }
  ) => void;
  onSaveCustomDynamicBackgroundMaterial?: (
    item: MaterialItem,
    speed: number,
    motionBlurLines: boolean
  ) => void;
  onUpdateDynamicBackground?: (updates: Partial<DynamicBackgroundConfig>) => void;
  onClearDynamicBackground?: () => void;
  onOpenObjectNodes?: () => void;
}

const CATEGORIES: MaterialCategory[] = ['Caras', 'Ojos', 'Bocas', 'Cuerpos', 'Fondos Dinámicos', 'Otros'];
const SAVE_CATEGORIES: MaterialCategory[] = ['Caras', 'Ojos', 'Bocas', 'Cuerpos', 'Otros'];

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
  onApplyDynamicBackground,
  onApplyCustomDynamicBackground,
  onSaveCustomDynamicBackgroundMaterial,
  onUpdateDynamicBackground,
  onClearDynamicBackground,
  onOpenObjectNodes,
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'save'>('catalog');
  const [filterCategory, setFilterCategory] = useState<'Todos' | MaterialCategory>('Todos');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(activeLayerId || '');
  const [touchMode, setTouchMode] = useState<'replace' | 'insert'>('replace');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MaterialCategory>('Caras');
  const [captureScope, setCaptureScope] = useState<'active' | 'visible'>('active');
  const [actionFeedback, setActionFeedback] = useState('');

  // Custom Dynamic Background Importer state
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const draggingGuideRef = React.useRef<'horizon' | 'ground' | null>(null);
  const [importingBusy, setImportingBusy] = useState(false);
  const [importError, setImportError] = useState('');
  const [importDraft, setImportDraft] = useState<{
    name: string;
    thumbDataUrl: string;
    width: number;
    height: number;
    speed: number;
    direction: 1 | -1;
    motionBlurLines: boolean;
    meta: CustomDynamicBackgroundMeta;
  } | null>(null);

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

  useEffect(() => {
    if (!open || !importDraft) return;
    let rafId = 0;
    const startMs = performance.now();

    const tick = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          drawDynamicBackground(
            ctx,
            canvas.width,
            canvas.height,
            {
              enabled: true,
              presetId: 'custom-image',
              speed: importDraft.speed,
              direction: importDraft.direction,
              opacity: 1,
              motionBlurLines: importDraft.motionBlurLines,
              customMeta: importDraft.meta,
            },
            (now - startMs) / 1000
          );
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [open, importDraft]);

  useEffect(() => {
    if (!open) {
      setImportDraft(null);
      setImportError('');
    }
  }, [open]);

  if (!open) return null;

  const filtered =
    filterCategory === 'Todos'
      ? materials
      : materials.filter((m) => m.category === filterCategory);

  const handleDynBgFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingBusy(true);
    setImportError('');
    try {
      const processed = await processImportedDynamicBgFile(file);
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setImportDraft({
        name: baseName ? baseName.slice(0, 40) : 'Fondo Personalizado',
        thumbDataUrl: processed.thumbDataUrl,
        width: processed.width,
        height: processed.height,
        speed: 2.0,
        direction: 1,
        motionBlurLines: true,
        meta: {
          imageDataUrl: processed.imageDataUrl,
          seamMode: 'mirror',
          axis: 'horizontal',
          parallaxBands: true,
          horizonRatio: 0.36,
          groundRatio: 0.68,
          bandSpeeds: [0.18, 0.55, 1.3],
        },
      });
    } catch {
      setImportError('No se pudo cargar esa imagen. Prueba con PNG, JPG o WEBP.');
    } finally {
      setImportingBusy(false);
    }
  };

  const handleConfirmImportDynamicBg = () => {
    if (!importDraft) return;
    const item: MaterialItem = {
      id: `mat-dynbg-custom-${Date.now()}`,
      name: importDraft.name.trim() || 'Fondo en Bucle',
      category: 'Fondos Dinámicos',
      dataUrl: importDraft.thumbDataUrl,
      width: importDraft.width,
      height: importDraft.height,
      createdAt: Date.now(),
      customDynamicBackground: importDraft.meta,
    };

    if (onSaveCustomDynamicBackgroundMaterial) {
      onSaveCustomDynamicBackgroundMaterial(
        item,
        importDraft.speed,
        importDraft.motionBlurLines
      );
    } else if (onApplyCustomDynamicBackground) {
      onApplyCustomDynamicBackground(item, {
        speed: importDraft.speed,
        motionBlurLines: importDraft.motionBlurLines,
      });
    }

    setFilterCategory('Fondos Dinámicos');
    setImportDraft(null);
    setActionFeedback(`Fondo "${item.name}" convertido y aplicado en vivo`);
    setTimeout(() => setActionFeedback(''), 2800);
  };

  const handlePreviewGuidePointer = (
    e: React.PointerEvent<HTMLDivElement>,
    forceRole?: 'horizon' | 'ground'
  ) => {
    if (!importDraft || !importDraft.meta.parallaxBands || importDraft.meta.axis !== 'horizontal') {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.height <= 0) return;
    const ratio = Math.max(0.1, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    const role = forceRole ?? draggingGuideRef.current;
    if (!role) return;

    setImportDraft((prev) => {
      if (!prev) return prev;
      if (role === 'horizon') {
        const nextHorizon = Math.max(0.1, Math.min(prev.meta.groundRatio - 0.12, ratio));
        return { ...prev, meta: { ...prev.meta, horizonRatio: Number(nextHorizon.toFixed(2)) } };
      }
      const nextGround = Math.min(0.92, Math.max(prev.meta.horizonRatio + 0.12, ratio));
      return { ...prev, meta: { ...prev.meta, groundRatio: Number(nextGround.toFixed(2)) } };
    });
  };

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
    if (item.dynamicBackgroundId && onApplyDynamicBackground) {
      onApplyDynamicBackground(item.dynamicBackgroundId);
      setActionFeedback(`Fondo "${item.name}" aplicado en vivo`);
      setTimeout(() => setActionFeedback(''), 2500);
      return;
    }
    if (item.customDynamicBackground && onApplyCustomDynamicBackground) {
      onApplyCustomDynamicBackground(item);
      setActionFeedback(`Fondo "${item.name}" aplicado en vivo`);
      setTimeout(() => setActionFeedback(''), 2500);
      return;
    }
    if (onReplaceMaterial) {
      onReplaceMaterial(item, allFrames);
      const scopeLabel = allFrames ? 'todos los fotogramas' : `fotograma ${currentFrameIndex + 1}`;
      setActionFeedback(`"${item.name}" reemplazado en ${scopeLabel}`);
      setTimeout(() => setActionFeedback(''), 2500);
    } else {
      onInsertMaterial(item);
    }
  };

  const activeDynBg = project?.dynamicBackground?.enabled ? project.dynamicBackground : null;
  const activeDynPreset = activeDynBg
    ? DYNAMIC_BACKGROUND_PRESETS.find((p) => p.id === activeDynBg.presetId) || null
    : null;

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
            {onOpenObjectNodes && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenObjectNodes();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 studio-interactive shrink-0"
                title="Abrir panel de nodos para enlazar materiales y piezas"
              >
                <Waypoints className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Nodos</span>
              </button>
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

        {/* Hidden File Input for Importing Custom Dynamic Background */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleDynBgFileChange}
          className="hidden"
        />

        {/* Primary Tabs (hidden when editing an imported background preview) */}
        {!importDraft && (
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
        )}

        <div className="p-5 flex-1 min-h-0 touch-scroll-y space-y-4">
          {importDraft && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setImportDraft(null)}
                  className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver al catálogo</span>
                </button>
                <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Transformar imagen en fondo en bucle</span>
                </div>
              </div>

              {/* Live 60fps Canvas Preview with Interactive Parallax Horizon/Ground Guides */}
              <div
                className="relative w-full aspect-video rounded-2xl overflow-hidden border border-sky-500/40 bg-neutral-950 shadow-xl select-none touch-none"
                onPointerMove={(e) => handlePreviewGuidePointer(e)}
                onPointerUp={() => {
                  draggingGuideRef.current = null;
                }}
                onPointerCancel={() => {
                  draggingGuideRef.current = null;
                }}
                onPointerLeave={() => {
                  draggingGuideRef.current = null;
                }}
              >
                <canvas
                  ref={previewCanvasRef}
                  width={560}
                  height={315}
                  className="w-full h-full block pointer-events-none"
                />

                {importDraft.meta.axis === 'horizontal' && importDraft.meta.parallaxBands && (
                  <>
                    {/* Horizon Guide */}
                    <div
                      style={{ top: `${importDraft.meta.horizonRatio * 100}%` }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        draggingGuideRef.current = 'horizon';
                        e.currentTarget.parentElement?.setPointerCapture?.(e.pointerId);
                      }}
                      className="absolute inset-x-0 -translate-y-1/2 py-2 cursor-ns-resize group"
                    >
                      <div className="w-full border-t-2 border-dashed border-sky-400/90 shadow-sm relative">
                        <span className="absolute left-2 -top-5 px-2 py-0.5 rounded bg-neutral-950/85 border border-sky-400/60 text-[10px] font-semibold text-sky-200 whitespace-nowrap">
                          Horizonte ({Math.round(importDraft.meta.horizonRatio * 100)}%) · Cielo {importDraft.meta.bandSpeeds[0].toFixed(2)}×
                        </span>
                      </div>
                    </div>

                    {/* Ground Guide */}
                    <div
                      style={{ top: `${importDraft.meta.groundRatio * 100}%` }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        draggingGuideRef.current = 'ground';
                        e.currentTarget.parentElement?.setPointerCapture?.(e.pointerId);
                      }}
                      className="absolute inset-x-0 -translate-y-1/2 py-2 cursor-ns-resize group"
                    >
                      <div className="w-full border-t-2 border-dashed border-amber-400/90 shadow-sm relative">
                        <span className="absolute right-2 -top-5 px-2 py-0.5 rounded bg-neutral-950/85 border border-amber-400/60 text-[10px] font-semibold text-amber-200 whitespace-nowrap">
                          Suelo ({Math.round(importDraft.meta.groundRatio * 100)}%) · Carretera {importDraft.meta.bandSpeeds[2].toFixed(2)}×
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-neutral-950/80 border border-white/15 text-[10px] font-semibold text-white pointer-events-none">
                  Vista previa en vivo · {importDraft.speed.toFixed(1)}×
                </span>
              </div>

              {/* Name + Action Row */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={importDraft.name}
                  onChange={(e) =>
                    setImportDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                  }
                  placeholder="Nombre del fondo dinámico..."
                  className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-sky-400 min-h-[42px]"
                />
                <button
                  type="button"
                  onClick={handleConfirmImportDynamicBg}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[42px] shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar y Aplicar en Vivo</span>
                </button>
              </div>

              {/* Seam Mode + Axis + Parallax Config */}
              <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-3.5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-neutral-300 block">
                      Unión sin cortes (Bucle)
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'mirror', label: 'Espejo' },
                          { id: 'crossfade', label: 'Fusión' },
                          { id: 'direct', label: 'Directo' },
                        ] as Array<{ id: DynamicBackgroundSeamMode; label: string }>
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            setImportDraft((prev) =>
                              prev
                                ? { ...prev, meta: { ...prev.meta, seamMode: mode.id } }
                                : prev
                            )
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                            importDraft.meta.seamMode === mode.id
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-neutral-300 block">
                      Eje de movimiento
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { id: 'horizontal', label: 'Horizontal (Correr/Auto)' },
                          { id: 'vertical', label: 'Vertical (Vuelo/Caída)' },
                        ] as Array<{ id: DynamicBackgroundAxis; label: string }>
                      ).map((ax) => (
                        <button
                          key={ax.id}
                          type="button"
                          onClick={() =>
                            setImportDraft((prev) =>
                              prev
                                ? { ...prev, meta: { ...prev.meta, axis: ax.id } }
                                : prev
                            )
                          }
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold border transition-colors truncate ${
                            importDraft.meta.axis === ax.id
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {ax.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3-Band Parallax Controls */}
                {importDraft.meta.axis === 'horizontal' && (
                  <div className="pt-2 border-t border-neutral-800/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <span className="text-xs font-bold text-white block">
                          Parallax por 3 Bandas (Efecto Profundidad)
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          Arrastra las líneas en la vista previa o ajusta las franjas abajo
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setImportDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  meta: {
                                    ...prev.meta,
                                    parallaxBands: !prev.meta.parallaxBands,
                                  },
                                }
                              : prev
                          )
                        }
                        className={`px-3 py-1 rounded-lg text-[11px] font-semibold border ${
                          importDraft.meta.parallaxBands
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-400'
                        }`}
                      >
                        {importDraft.meta.parallaxBands ? 'Parallax: Activo' : 'Plano único'}
                      </button>
                    </div>

                    {importDraft.meta.parallaxBands && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-sky-300 font-medium">Línea Horizonte (Cielo)</span>
                              <span className="font-mono text-neutral-300">
                                {Math.round(importDraft.meta.horizonRatio * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.1}
                              max={Math.max(0.15, importDraft.meta.groundRatio - 0.12)}
                              step={0.01}
                              value={importDraft.meta.horizonRatio}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setImportDraft((prev) =>
                                  prev
                                    ? { ...prev, meta: { ...prev.meta, horizonRatio: v } }
                                    : prev
                                );
                              }}
                              className="w-full accent-sky-400"
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-amber-300 font-medium">Línea Suelo (Carretera)</span>
                              <span className="font-mono text-neutral-300">
                                {Math.round(importDraft.meta.groundRatio * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={Math.min(0.88, importDraft.meta.horizonRatio + 0.12)}
                              max={0.92}
                              step={0.01}
                              value={importDraft.meta.groundRatio}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setImportDraft((prev) =>
                                  prev
                                    ? { ...prev, meta: { ...prev.meta, groundRatio: v } }
                                    : prev
                                );
                              }}
                              className="w-full accent-amber-400"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] text-neutral-400 font-medium mr-1">
                            Intensidad Parallax:
                          </span>
                          {[
                            { label: 'Suave', speeds: [0.35, 0.65, 1.0] as [number, number, number] },
                            { label: 'Correr / Auto', speeds: [0.18, 0.55, 1.3] as [number, number, number] },
                            { label: 'Extremo', speeds: [0.08, 0.48, 1.75] as [number, number, number] },
                          ].map((preset) => {
                            const active =
                              Math.abs(importDraft.meta.bandSpeeds[2] - preset.speeds[2]) < 0.05;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  setImportDraft((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          meta: { ...prev.meta, bandSpeeds: preset.speeds },
                                        }
                                      : prev
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border ${
                                  active
                                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Speed & Motion Blur Streaks */}
                <div className="pt-2 border-t border-neutral-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-neutral-300 font-semibold">Velocidad de bucle</span>
                      <span className="font-mono text-sky-300 font-bold">
                        {importDraft.speed.toFixed(1)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={4.0}
                      step={0.1}
                      value={importDraft.speed}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setImportDraft((prev) => (prev ? { ...prev, speed: v } : prev));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setImportDraft((prev) =>
                          prev ? { ...prev, direction: prev.direction === 1 ? -1 : 1 } : prev
                        )
                      }
                      className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[10px] font-semibold text-neutral-200"
                    >
                      {importDraft.meta.axis === 'vertical'
                        ? importDraft.direction === 1
                          ? 'Dirección: ↓ Caída'
                          : 'Dirección: ↑ Subida'
                        : importDraft.direction === 1
                        ? 'Dirección: ← Fondo (Avance →)'
                        : 'Dirección: Fondo → (Avance ←)'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImportDraft((prev) =>
                          prev ? { ...prev, motionBlurLines: !prev.motionBlurLines } : prev
                        )
                      }
                      className={`py-1.5 px-2.5 rounded-lg border text-[10px] font-semibold ${
                        importDraft.motionBlurLines
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                      }`}
                    >
                      Ráfagas
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!importDraft && activeTab === 'catalog' && (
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
                    {filterCategory === 'Fondos Dinámicos'
                      ? 'Toca cualquier fondo de carretera para activarlo en bucle continuo en vivo detrás de tu animación.'
                      : touchMode === 'replace'
                      ? `Toca cualquier material para sustituirlo en ${detectedMaterial?.layerName || 'la capa activa'} (F${currentFrameIndex + 1}) manteniendo el mismo centro y tamaño.`
                      : 'Toca cualquier material para insertarlo como nuevo elemento arrastrable.'}
                  </span>
                </p>
              </div>

              {/* Live Dynamic Background Controls Panel (shown when active or browsing Fondos Dinámicos) */}
              {(activeDynBg || filterCategory === 'Fondos Dinámicos') && (
                <div className="bg-neutral-950 border border-sky-500/35 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse shrink-0" />
                        <span className="truncate">
                          {activeDynPreset
                            ? `Fondo en Vivo: ${activeDynPreset.name}`
                            : activeDynBg?.customName
                            ? `Fondo en Vivo: ${activeDynBg.customName}`
                            : 'Fondos Dinámicos en Bucle'}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {activeDynBg
                          ? 'Se mueve continuamente detrás de tu personaje o auto'
                          : 'Elige una carretera o importa tu propia imagen en bucle'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={importingBusy}
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-[11px] font-semibold flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{importingBusy ? 'Procesando...' : 'Importar imagen en bucle'}</span>
                      </button>
                      {activeDynBg && onClearDynamicBackground && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearDynamicBackground();
                            setActionFeedback('Fondo dinámico desactivado');
                            setTimeout(() => setActionFeedback(''), 2200);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-[11px] font-semibold shrink-0"
                        >
                          Quitar Fondo
                        </button>
                      )}
                    </div>
                  </div>

                  {importError && (
                    <div className="text-[11px] text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3 py-2">
                      {importError}
                    </div>
                  )}

                  {activeDynBg && onUpdateDynamicBackground && (
                    <div className="space-y-3 pt-1 border-t border-neutral-800/80">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-neutral-300 font-semibold">Velocidad de carrera</span>
                            <span className="font-mono text-sky-300 font-bold">
                              {activeDynBg.speed.toFixed(1)}×
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.4}
                            max={4.0}
                            step={0.1}
                            value={activeDynBg.speed}
                            onChange={(e) =>
                              onUpdateDynamicBackground({ speed: Number(e.target.value) })
                            }
                            className="w-full accent-sky-400"
                          />
                          <div className="flex items-center gap-1.5">
                            {[
                              { label: 'Suave 1×', val: 1.0 },
                              { label: 'Rápido 2×', val: 2.0 },
                              { label: 'Turbo 3.5×', val: 3.5 },
                            ].map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() => onUpdateDynamicBackground({ speed: p.val })}
                                className={`flex-1 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                  Math.abs(activeDynBg.speed - p.val) < 0.15
                                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-neutral-300 font-semibold">Opacidad</span>
                            <span className="font-mono text-neutral-200">
                              {Math.round(activeDynBg.opacity * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.25}
                            max={1}
                            step={0.05}
                            value={activeDynBg.opacity}
                            onChange={(e) =>
                              onUpdateDynamicBackground({ opacity: Number(e.target.value) })
                            }
                            className="w-full accent-sky-400"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDynamicBackground({
                                  direction: activeDynBg.direction === 1 ? -1 : 1,
                                })
                              }
                              className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-[10px] font-semibold text-neutral-200"
                            >
                              {activeDynBg.customMeta?.axis === 'vertical'
                                ? activeDynBg.direction === 1
                                  ? 'Dirección: ↓ Caída'
                                  : 'Dirección: ↑ Subida'
                                : activeDynBg.direction === 1
                                ? 'Dirección: ← Fondo (Avance →)'
                                : 'Dirección: Fondo → (Avance ←)'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDynamicBackground({
                                  motionBlurLines: activeDynBg.motionBlurLines === false,
                                })
                              }
                              className={`py-1.5 px-2 rounded-lg border text-[10px] font-semibold ${
                                activeDynBg.motionBlurLines !== false
                                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                              }`}
                            >
                              Ráfagas
                            </button>
                          </div>
                        </div>
                      </div>

                      {activeDynBg.presetId === 'custom-image' && activeDynBg.customMeta && (
                        <div className="pt-2 border-t border-neutral-800/80 space-y-2.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1">
                              {(
                                [
                                  { id: 'mirror', label: 'Espejo' },
                                  { id: 'crossfade', label: 'Fusión' },
                                  { id: 'direct', label: 'Directo' },
                                ] as Array<{ id: DynamicBackgroundSeamMode; label: string }>
                              ).map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdateDynamicBackground({
                                      customMeta: {
                                        ...activeDynBg.customMeta!,
                                        seamMode: m.id,
                                      },
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold border ${
                                    activeDynBg.customMeta!.seamMode === m.id
                                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>

                            {activeDynBg.customMeta.axis === 'horizontal' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDynamicBackground({
                                    customMeta: {
                                      ...activeDynBg.customMeta!,
                                      parallaxBands: !activeDynBg.customMeta!.parallaxBands,
                                    },
                                  })
                                }
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border ${
                                  activeDynBg.customMeta.parallaxBands
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                                }`}
                              >
                                {activeDynBg.customMeta.parallaxBands
                                  ? 'Parallax 3 Bandas: Activo'
                                  : 'Parallax: Apagado'}
                              </button>
                            )}
                          </div>

                          {activeDynBg.customMeta.axis === 'horizontal' &&
                            activeDynBg.customMeta.parallaxBands && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[10px]">
                                    <span className="text-sky-300">Horizonte (Cielo)</span>
                                    <span className="font-mono text-neutral-300">
                                      {Math.round(activeDynBg.customMeta.horizonRatio * 100)}%
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={0.1}
                                    max={Math.max(
                                      0.15,
                                      activeDynBg.customMeta.groundRatio - 0.12
                                    )}
                                    step={0.01}
                                    value={activeDynBg.customMeta.horizonRatio}
                                    onChange={(e) =>
                                      onUpdateDynamicBackground({
                                        customMeta: {
                                          ...activeDynBg.customMeta!,
                                          horizonRatio: Number(e.target.value),
                                        },
                                      })
                                    }
                                    className="w-full accent-sky-400"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[10px]">
                                    <span className="text-amber-300">Suelo (Primer plano)</span>
                                    <span className="font-mono text-neutral-300">
                                      {Math.round(activeDynBg.customMeta.groundRatio * 100)}%
                                    </span>
                                  </div>
                                  <input
                                    type="range"
                                    min={Math.min(
                                      0.88,
                                      activeDynBg.customMeta.horizonRatio + 0.12
                                    )}
                                    max={0.92}
                                    step={0.01}
                                    value={activeDynBg.customMeta.groundRatio}
                                    onChange={(e) =>
                                      onUpdateDynamicBackground({
                                        customMeta: {
                                          ...activeDynBg.customMeta!,
                                          groundRatio: Number(e.target.value),
                                        },
                                      })
                                    }
                                    className="w-full accent-amber-400"
                                  />
                                </div>
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Materials Grid */}
              {filtered.length === 0 ? (
                <div className="text-center py-10 bg-neutral-950 border border-neutral-800 rounded-2xl text-xs text-neutral-400">
                  No hay materiales en esta categoría todavía. Guarda bocas o caras en la pestaña "Guardar como Material".
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {filtered.map((item) => {
                    const isBuiltInDyn = Boolean(item.dynamicBackgroundId);
                    const isCustomDyn = Boolean(item.customDynamicBackground);
                    const isDyn = isBuiltInDyn || isCustomDyn;
                    const isDynActive = Boolean(
                      activeDynBg &&
                        ((isBuiltInDyn && activeDynBg.presetId === item.dynamicBackgroundId) ||
                          (isCustomDyn && activeDynBg.materialId === item.id))
                    );
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (isBuiltInDyn && item.dynamicBackgroundId && onApplyDynamicBackground) {
                            onApplyDynamicBackground(item.dynamicBackgroundId);
                            setActionFeedback(`Fondo "${item.name}" aplicado en vivo`);
                            setTimeout(() => setActionFeedback(''), 2500);
                            return;
                          }
                          if (isCustomDyn && onApplyCustomDynamicBackground) {
                            onApplyCustomDynamicBackground(item);
                            setActionFeedback(`Fondo "${item.name}" aplicado en vivo`);
                            setTimeout(() => setActionFeedback(''), 2500);
                            return;
                          }
                          if (touchMode === 'replace') {
                            handleExecuteReplace(item, false);
                          } else {
                            onInsertMaterial(item);
                            onClose();
                          }
                        }}
                        className={`bg-neutral-950 border rounded-2xl p-2.5 flex flex-col gap-2 cursor-pointer transition-all group relative studio-card-hover ${
                          isDynActive
                            ? 'border-sky-400 ring-2 ring-sky-400/30'
                            : 'border-neutral-800 hover:border-neutral-500'
                        }`}
                      >
                        <div
                          className={`aspect-square rounded-xl border flex items-center justify-center overflow-hidden shadow-inner relative ${
                            isDyn
                              ? 'bg-neutral-900 border-neutral-700 p-0'
                              : 'bg-white border-neutral-700/60 p-2'
                          }`}
                        >
                          <img
                            src={item.dataUrl}
                            alt={item.name}
                            className={`pointer-events-none ${
                              isDyn ? 'w-full h-full object-cover' : 'max-w-full max-h-full object-contain'
                            }`}
                          />
                          {isDyn ? (
                            <span
                              className={`absolute top-1.5 left-1.5 text-[9px] px-1.5 py-0.5 rounded-md font-bold backdrop-blur-sm border ${
                                isDynActive
                                  ? 'bg-sky-500 text-neutral-950 border-sky-300'
                                  : 'bg-neutral-950/80 text-sky-300 border-sky-400/40'
                              }`}
                            >
                              {isDynActive ? 'ACTIVO' : 'EN VIVO'}
                            </span>
                          ) : (
                            <span className="absolute top-1.5 right-1.5 text-[9px] px-1.5 py-0.5 rounded-md bg-neutral-900/80 text-white font-medium backdrop-blur-sm">
                              {item.width}×{item.height}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1 px-0.5">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {item.name}
                            </div>
                            <div className="text-[10px] text-neutral-400 truncate">
                              {isCustomDyn
                                ? item.customDynamicBackground?.parallaxBands
                                  ? 'Parallax 3 bandas'
                                  : 'Imagen en bucle'
                                : isBuiltInDyn
                                ? 'Bucle en vivo'
                                : item.category}
                            </div>
                          </div>

                          {!isBuiltInDyn && (
                            <div className="flex items-center gap-1 shrink-0">
                              {!isCustomDyn && (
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
                              )}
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
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {!importDraft && activeTab === 'save' && (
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
                {SAVE_CATEGORIES.map((cat) => (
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
