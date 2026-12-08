import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  ChevronRight,
  Compass,
  Droplets,
  Flame,
  Layers,
  Orbit,
  Palette,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  NOVEL_CATEGORY_META,
  NOVEL_MECHANICS,
  NovelMechanicCategory,
  NovelMechanicDef,
  NovelMechanicId,
  NovelMechanicParams,
} from '../utils/novelMechanics';

interface NovelMechanicsModalProps {
  open: boolean;
  onClose: () => void;
  activeLayerName: string;
  currentFrameIndex: number;
  totalFrames: number;
  isDrawingOnly: boolean;
  defaultColor: string;
  onApplyMechanic: (mechanicId: NovelMechanicId, params: NovelMechanicParams) => void;
}

const ACCENT_PALETTE = [
  '#38bdf8',
  '#f43f5e',
  '#f59e0b',
  '#10b981',
  '#a855f7',
  '#ffffff',
];

function getCategoryIcon(category: NovelMechanicCategory) {
  switch (category) {
    case 'fisica':
      return Wind;
    case 'temporal':
      return Activity;
    case 'geometria':
      return Compass;
    case 'optica':
      return Camera;
    case 'color':
      return Palette;
    case 'coreografia':
      return Orbit;
  }
}

function getMechanicIcon(def: NovelMechanicDef) {
  if (def.id === 'ink-drip-gravity' || def.id === 'caustic-water-refract') return Droplets;
  if (def.id === 'plasma-electro-stroke' || def.id === 'glitch-beat-stitch') return Zap;
  if (def.id === 'thermal-velocity-ink' || def.id === 'circadian-palette') return Flame;
  if (def.id === 'polyrhythm-stagger' || def.id === 'silhouette-symbiotic-bg') return Layers;
  return getCategoryIcon(def.category);
}

export const NovelMechanicsModal: React.FC<NovelMechanicsModalProps> = ({
  open,
  onClose,
  activeLayerName,
  currentFrameIndex,
  totalFrames,
  isDrawingOnly,
  defaultColor,
  onApplyMechanic,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | NovelMechanicCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [intensity, setIntensity] = useState<number>(1.0);
  const [frameSpan, setFrameSpan] = useState<number>(6);
  const [accentColor, setAccentColor] = useState<string>(defaultColor || '#38bdf8');
  const [seed, setSeed] = useState<number>(42);
  const [lastAppliedId, setLastAppliedId] = useState<NovelMechanicId | null>(null);
  const backdropPointerDownRef = useRef(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return NOVEL_MECHANICS.filter((m) => {
      if (selectedCategory !== 'all' && m.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  if (!open) return null;

  const handleTrigger = (m: NovelMechanicDef) => {
    setLastAppliedId(m.id);
    onApplyMechanic(m.id, {
      intensity,
      frameSpan,
      accentColor,
      seed,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        backdropPointerDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropPointerDownRef.current && e.target === e.currentTarget) {
          onClose();
        }
        backdropPointerDownRef.current = false;
      }}
    >
      <div
        className="frosted-matte border border-white/15 rounded-t-3xl md:rounded-3xl w-full max-w-4xl max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden safe-pb"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden w-10 h-1.5 bg-neutral-600/80 rounded-full mx-auto mt-2.5 shrink-0" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 text-white">
              <Wand2 className="w-5 h-5 icon-anim-spark" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                30 Mecánicas Inéditas de Animación
              </h2>
              <p className="text-[11px] font-mono text-neutral-300/80 truncate tabular-nums">
                Capa: {activeLayerName} · Fotograma F{currentFrameIndex + 1}/{totalFrames}
                {isDrawingOnly ? ' · Solo Dibujo' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
            title="Cerrar panel de mecánicas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls Bar: Search + Parameter Dials */}
        <div className="px-5 py-3 border-b border-white/10 space-y-3 bg-black/20 shrink-0">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar mecánica (ej. gravedad, mitosis, boil, prisma, origami...)"
                className="w-full h-11 pl-9 pr-3 rounded-xl bg-neutral-950/80 border border-neutral-800 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-neutral-500"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-neutral-950/80 border border-neutral-800 rounded-xl px-2.5 h-11">
                {ACCENT_PALETTE.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    className={`w-6 h-6 rounded-full border transition-transform ${
                      accentColor.toLowerCase() === hex.toLowerCase()
                        ? 'scale-110 border-white ring-2 ring-white/30'
                        : 'border-white/20 opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={`Color de efecto ${hex}`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSeed((s) => (s + 37) % 9999)}
                className="h-11 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-mono text-neutral-200 flex items-center gap-1.5 shrink-0 studio-interactive"
                title="Cambiar variación aleatoria (Seed)"
              >
                <RefreshCw className="w-3.5 h-3.5 icon-anim-gear" />
                <span>#{seed}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-neutral-950/70 border border-neutral-800/80 rounded-xl px-3 py-2">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-neutral-300">Intensidad física / visual</span>
                <span className="font-mono tabular-nums text-white">{Math.round(intensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.8}
                step={0.1}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full studio-slider"
              />
            </div>

            <div className="bg-neutral-950/70 border border-neutral-800/80 rounded-xl px-3 py-2">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-neutral-300">
                  {isDrawingOnly ? 'Alcance (Modo Solo Dibujo)' : 'Fotogramas generados'}
                </span>
                <span className="font-mono tabular-nums text-white">
                  {isDrawingOnly ? '1 fot.' : `${frameSpan} fot.`}
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={14}
                step={1}
                disabled={isDrawingOnly}
                value={frameSpan}
                onChange={(e) => setFrameSpan(Number(e.target.value))}
                className="w-full studio-slider disabled:opacity-40"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex border-b border-white/10 px-4 gap-1 touch-scroll-x shrink-0">
          {NOVEL_CATEGORY_META.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap shrink-0 min-h-[44px] studio-interactive ${
                  active
                    ? 'border-white text-white'
                    : 'border-transparent text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Cards Grid */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 touch-scroll-y">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-400">
              No hay mecánicas que coincidan con "{searchQuery}".
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((m) => {
                const Icon = getMechanicIcon(m);
                const isRecent = lastAppliedId === m.id;
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 studio-card-hover ${
                      isRecent
                        ? 'bg-neutral-800/75 border-neutral-500'
                        : 'bg-neutral-950/75 border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-neutral-800/90 border border-neutral-700/80 text-neutral-100 flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 icon-anim-spark" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono text-neutral-400 tabular-nums truncate">
                              #{String(m.number).padStart(2, '0')} · {m.categoryLabel}
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
                              {m.name}
                            </h3>
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] text-neutral-300/90 leading-relaxed">
                        {m.summary}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1 border-t border-white/5">
                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                        <span>Alcance: {m.effectScope}</span>
                        <span>{m.needsSequence && !isDrawingOnly ? `${frameSpan} fot.` : 'Instantáneo'}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTrigger(m)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-neutral-100 hover:bg-white text-neutral-950 text-xs font-bold flex items-center justify-center gap-1.5 studio-interactive studio-sheen-btn"
                      >
                        <Sparkles className="w-3.5 h-3.5 icon-anim-spark" />
                        <span>Aplicar Mecánica</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
