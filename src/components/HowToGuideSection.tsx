import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CheckCircle2,
  Infinity as InfinityIcon,
  Layers,
  Search,
  Settings,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  GUIDE_CATALOG_ITEMS,
  GUIDE_SPOTLIGHT_BLOCKS,
  GuideCatalogItem,
  GuideCategoryId,
  GuideSpotlightBlock,
} from '../data/guideCatalog';
import { GuideVisualPreview } from './GuideVisualPreview';
import guideToolsDrawingImg from '../assets/images/guide_tools_drawing_1796400599063.jpg';
import guideToolsRiggingImg from '../assets/images/guide_tools_rigging_1796400599557.jpg';
import guideToolsTimelineImg from '../assets/images/guide_tools_timeline_1796400600099.jpg';
import guideEffectsAurasImg from '../assets/images/guide_effects_auras_1796400600862.jpg';
import guideEffectsCinemaImg from '../assets/images/guide_effects_cinema_1796400601260.jpg';

const SPOTLIGHT_IMAGE_MAP: Record<GuideSpotlightBlock['imageKey'], string> = {
  drawing: guideToolsDrawingImg,
  rigging: guideToolsRiggingImg,
  timeline: guideToolsTimelineImg,
  auras: guideEffectsAurasImg,
  cinema: guideEffectsCinemaImg,
};

interface HowToGuideSectionProps {
  onOpenCreator: () => void;
}

export const HowToGuideSection: React.FC<HowToGuideSectionProps> = ({ onOpenCreator }) => {
  const [selectedCategory, setSelectedCategory] = useState<GuideCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<GuideCatalogItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showAllItems, setShowAllItems] = useState(false);

  const toolsCount = useMemo(
    () => GUIDE_CATALOG_ITEMS.filter((item) => item.kind === 'tool').length,
    []
  );
  const effectsCount = useMemo(
    () => GUIDE_CATALOG_ITEMS.filter((item) => item.kind === 'effect').length,
    []
  );

  const filterTabs: { id: GuideCategoryId; label: string }[] = [
    { id: 'all', label: `Todo (${GUIDE_CATALOG_ITEMS.length})` },
    { id: 'tools', label: `Herramientas (${toolsCount})` },
    { id: 'effects', label: `Efectos (${effectsCount})` },
    { id: 'drawing', label: 'Dibujo' },
    { id: 'rigging', label: 'Rig y Capas' },
    { id: 'animation', label: 'Animación' },
    { id: 'color', label: 'Color' },
    { id: 'auras', label: 'Auras y Luz' },
    { id: 'shaders', label: 'Cine y Glitch' },
  ];

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUIDE_CATALOG_ITEMS.filter((item) => {
      const catMatch =
        selectedCategory === 'all'
          ? true
          : selectedCategory === 'tools'
          ? item.kind === 'tool'
          : selectedCategory === 'effects'
          ? item.kind === 'effect'
          : item.category === selectedCategory;

      const textMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.howToUse.toLowerCase().includes(q);

      return catMatch && textMatch;
    });
  }, [selectedCategory, searchQuery]);

  const visibleItems =
    showAllItems || searchQuery.trim().length > 0 || selectedCategory !== 'all'
      ? filteredItems
      : filteredItems.slice(0, 12);

  const handleSelectSpotlightCategory = (cat: GuideCategoryId) => {
    setSelectedCategory(cat);
    setShowAllItems(true);
    const el = document.getElementById('guide-catalog-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="como-usar-guia" className="space-y-6">
      {/* Section Heading with Gear Symbol */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-800/80 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-neutral-800/15 border border-neutral-500/35 text-neutral-300 flex items-center justify-center shrink-0">
            <Settings className="w-6 h-6 animate-[spin_14s_linear_infinite]" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-medium text-neutral-300">
              Guía interactiva del estudio · {toolsCount} herramientas · {effectsCount} efectos en vivo
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight text-balance">
              Cómo usar herramientas y efectos
            </h2>
            <p className="text-sm text-neutral-400 max-w-2xl leading-relaxed">
              Explora cada bloque visual para entender cómo dibujar, articular personajes, animar fotogramas y activar efectos en bucle en tiempo real.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCreator}
          className="px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap shrink-0"
        >
          Probar en nuevo lienzo
          <ArrowRight className="w-4 h-4 text-neutral-300" />
        </button>
      </div>

      {/* 5 Visual Spotlight Explanatory Blocks with Generated Illustrations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {GUIDE_SPOTLIGHT_BLOCKS.map((block, index) => {
          const imgSrc = SPOTLIGHT_IMAGE_MAP[block.imageKey];
          const isWide = index === 0 || index === 3;
          const imgFailed = failedImages[block.id];

          return (
            <button
              key={block.id}
              type="button"
              onClick={() => handleSelectSpotlightCategory(block.filterCategory)}
              className={`group text-left bg-neutral-900 border border-neutral-800 hover:border-neutral-500/60 rounded-2xl overflow-hidden transition-all flex flex-col justify-between ${
                isWide ? 'lg:col-span-2' : 'lg:col-span-1'
              }`}
            >
              <div className="relative h-48 sm:h-52 w-full bg-neutral-950 overflow-hidden">
                {!imgFailed ? (
                  <img
                    src={imgSrc}
                    alt={block.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [block.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-neutral-900 via-neutral-800/40 to-neutral-950 flex flex-col items-center justify-center gap-2 p-4">
                    <Settings className="w-8 h-8 text-neutral-300" />
                    <span className="text-xs font-medium text-neutral-300">{block.title}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-300">
                    {block.indexLabel}
                  </span>
                  <span className="text-xs font-medium text-neutral-200 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                    Ver guía
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-xs text-neutral-400">{block.subtitle}</div>
                  <h3 className="text-base font-bold text-white leading-snug">{block.title}</h3>
                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {block.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-neutral-800/80 text-xs text-neutral-300 flex flex-wrap items-center gap-x-2 gap-y-1">
                  {block.highlights.map((h, i) => (
                    <React.Fragment key={h}>
                      {i > 0 && (
                        <span className="text-neutral-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      <span>{h}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Encyclopedia Toolbar */}
      <div
        id="guide-catalog-grid"
        className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {filterTabs.map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                    active
                      ? 'bg-neutral-700 text-white'
                      : 'bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar herramienta o efecto..."
              className="w-full pl-10 pr-9 py-2.5 bg-neutral-950 border border-neutral-800 focus:border-neutral-500 rounded-xl text-xs sm:text-sm text-white placeholder:text-neutral-400 outline-none min-h-[42px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Explanatory Cards Grid */}
        {visibleItems.length === 0 ? (
          <div className="py-10 text-center space-y-2 bg-neutral-950 border border-neutral-800 rounded-2xl">
            <p className="text-sm text-neutral-300">
              No encontramos ninguna herramienta o efecto con "{searchQuery}".
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl min-h-[40px]"
            >
              Mostrar todo el catálogo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleItems.map((item) => (
              <button
                key={`${item.kind}-${item.id}`}
                type="button"
                onClick={() => setSelectedItem(item)}
                className="group text-left bg-neutral-950 border border-neutral-800 hover:border-neutral-500/60 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all"
              >
                <div className="space-y-3">
                  <GuideVisualPreview id={item.id} kind={item.kind} name={item.name} />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                      <span>
                        {item.kind === 'tool' ? 'Herramienta' : 'Efecto'} · {item.categoryLabel}
                      </span>
                      {item.loopSupport && (
                        <span className="text-neutral-300 flex items-center gap-1 shrink-0">
                          <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          Bucle
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-neutral-300 transition-colors">
                      {item.name}
                    </h3>

                    <p className="text-xs text-neutral-300 leading-relaxed">{item.summary}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-800/80 space-y-1.5">
                  <div className="text-xs text-neutral-400 leading-relaxed">
                    <span className="font-semibold text-neutral-200">Cómo funciona: </span>
                    {item.howToUse}
                  </div>
                  <div className="text-[11px] text-neutral-300 font-medium flex items-center justify-between pt-1">
                    <span className="truncate pr-2">Tip: {item.tip}</span>
                    <span className="shrink-0 text-neutral-400 group-hover:text-white">Ver más</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Expand / Collapse all items when browsing 'Todo' without search */}
        {selectedCategory === 'all' && !searchQuery.trim() && filteredItems.length > 12 && (
          <div className="flex items-center justify-between pt-2 border-t border-neutral-800/80">
            <span className="text-xs text-neutral-400 tabular-nums">
              Mostrando {visibleItems.length} de {filteredItems.length} herramientas y efectos
            </span>
            <button
              type="button"
              onClick={() => setShowAllItems((prev) => !prev)}
              className="px-4 py-2.5 bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold rounded-xl transition-colors min-h-[42px] whitespace-nowrap"
            >
              {showAllItems
                ? 'Mostrar vista resumida (12)'
                : `Ver las ${filteredItems.length} explicaciones completas`}
            </button>
          </div>
        )}
      </div>

      {/* Detail Guide Modal for any clicked Tool or Effect */}
      {selectedItem && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="frosted-matte border border-white/15 rounded-3xl w-full max-w-lg max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl studio-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-neutral-800/20 text-neutral-300 flex items-center justify-center shrink-0">
                  {selectedItem.kind === 'tool' ? (
                    <Wrench className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-neutral-400 truncate">
                    {selectedItem.kind === 'tool' ? 'Herramienta del engranaje' : 'Efecto de capa'} ·{' '}
                    {selectedItem.categoryLabel}
                  </div>
                  <h3 className="text-base font-bold text-white truncate">{selectedItem.name}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="w-10 h-10 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300 shrink-0"
                aria-label="Cerrar ficha"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <GuideVisualPreview
                id={selectedItem.id}
                kind={selectedItem.kind}
                name={selectedItem.name}
                large
              />

              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-neutral-400 mb-1">Qué hace</h4>
                  <p className="text-sm text-neutral-200 leading-relaxed">{selectedItem.summary}</p>
                </div>

                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5" />
                    Cómo usarlo paso a paso
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {selectedItem.howToUse}
                  </p>
                </div>

                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Consejo de estudio
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    {selectedItem.tip}
                  </p>
                </div>

                {selectedItem.loopSupport && (
                  <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-4 space-y-1">
                    <div className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" />
                      Modo Bucle en Vivo compatible
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">
                      Colócalo en una capa propia, activa el botón Bucle y usa Mover Objeto para desplazarlo detrás de cualquier personaje sin perder fluidez.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-neutral-800 bg-neutral-900 flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  onOpenCreator();
                }}
                className="flex-1 py-3 px-4 bg-neutral-700 hover:bg-neutral-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[44px]"
              >
                Abrir estudio y probar
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
