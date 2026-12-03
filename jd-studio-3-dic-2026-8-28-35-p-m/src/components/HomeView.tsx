import React, { useMemo, useState } from 'react';
import {
  Film, Plus, ArrowLeftRight, Trash2, Play, X, Check, Pencil
} from 'lucide-react';
import { CANVAS_PRESETS, PAPER_COLORS } from '../data/presets';
import { CanvasPreset, Project, ProjectMode } from '../types/animation';
import { renderProjectThumbnail } from '../utils/canvasRenderer';

interface HomeViewProps {
  projects: Project[];
  onOpenProject: (projectId: string) => void;
  onCreateProject: (config: {
    name: string;
    mode: ProjectMode;
    width: number;
    height: number;
    dpi: number;
    fps: number;
    paperColor: string;
    initialFrames: number;
  }) => void;
  onDeleteProject: (projectId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  projects,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
}) => {
  const [creatorOpen, setCreatorOpen] = useState(false);

  // Canvas creator form state
  const [selectedPresetId, setSelectedPresetId] = useState<string>('mobile-vertical');
  const [projectMode, setProjectMode] = useState<ProjectMode>('animation');
  const [projectName, setProjectName] = useState<string>('Nueva Animación');
  const [width, setWidth] = useState<number>(1080);
  const [height, setHeight] = useState<number>(1920);
  const [dpi, setDpi] = useState<number>(150);
  const [fps, setFps] = useState<number>(12);
  const [paperColor, setPaperColor] = useState<string>('#ffffff');
  const [initialFrames, setInitialFrames] = useState<number>(3);

  const thumbnails = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of projects) {
      map[p.id] = renderProjectThumbnail(p);
    }
    return map;
  }, [projects]);

  const applyPreset = (preset: CanvasPreset) => {
    setSelectedPresetId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setDpi(preset.dpi);
  };

  const handleSwapOrientation = () => {
    setWidth(height);
    setHeight(width);
    setSelectedPresetId('custom');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeW = Math.max(128, Math.min(4096, Number(width) || 1080));
    const safeH = Math.max(128, Math.min(4096, Number(height) || 1920));
    const defaultTitle = projectMode === 'drawing' ? 'Nuevo Dibujo' : 'Nueva Animación';
    onCreateProject({
      name: projectName.trim() || defaultTitle,
      mode: projectMode,
      width: safeW,
      height: safeH,
      dpi,
      fps,
      paperColor,
      initialFrames: projectMode === 'drawing' ? 1 : initialFrames,
    });
    setCreatorOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 md:px-10 py-4 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-12 h-9 rounded-xl bg-black border border-slate-700/80 overflow-hidden flex items-center justify-center shadow-lg shadow-white/5 shrink-0">
            <img
              src="/assets/aistudio/file_00000000cf24820e855ae2ee6e812cd9_d0b840f9.png"
              alt="JDstudio logo"
              className="w-full h-full object-cover scale-150"
            />
          </div>
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
            JDstudio
          </span>
        </div>

        <button
          onClick={() => setCreatorOpen(true)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Nuevo Lienzo
        </button>
      </header>

      {/* Main Home Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 md:px-10 py-8 space-y-10">
        {/* Hero / Quick Start Banner */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Estudio de Animación Táctil
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Dibuja fotograma a fotograma sobre lienzo blanco en modo sencillo. Gira y acerca con dos dedos, organiza capas y exporta tu animación al instante.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => {
                setProjectMode('animation');
                setProjectName('Nueva Animación');
                setCreatorOpen(true);
              }}
              className="flex-1 md:flex-initial px-5 py-3.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-blue-600/25 whitespace-nowrap"
            >
              <Film className="w-4 h-4" />
              Nueva Animación
            </button>
            <button
              onClick={() => {
                setProjectMode('drawing');
                setProjectName('Nuevo Dibujo');
                setCreatorOpen(true);
              }}
              className="flex-1 md:flex-initial px-5 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 active:scale-[0.98] text-white text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] whitespace-nowrap"
            >
              <Pencil className="w-4 h-4 text-emerald-400" />
              Modo Solo Dibujo
            </button>
          </div>
        </section>

        {/* Quick Presets Row */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base md:text-lg font-semibold text-white">Tamaños Rápidos</h2>
            <span className="text-xs text-slate-400">Toca para iniciar al instante</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {CANVAS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => {
                  applyPreset(preset);
                  setProjectName(preset.name);
                  setCreatorOpen(true);
                }}
                className="bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-blue-500/50 rounded-2xl p-4 text-left transition-all flex flex-col justify-between gap-3 min-h-[112px] active:scale-[0.98]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-mono text-blue-400 font-medium">{preset.aspectLabel}</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">{preset.dpi} DPI</span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white leading-snug">{preset.name}</div>
                  <div className="text-xs font-mono text-slate-400 mt-1 tabular-nums">
                    {preset.width} × {preset.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Saved Projects Gallery */}
        <section className="space-y-4 pb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base md:text-lg font-semibold text-white">Tus Proyectos</h2>
            <span className="text-xs text-slate-400 tabular-nums">{projects.length} proyectos</span>
          </div>

          {projects.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-400">Aún no tienes proyectos guardados.</p>
              <button
                onClick={() => setCreatorOpen(true)}
                className="px-5 py-2.5 bg-blue-600 text-white text-xs font-semibold rounded-xl min-h-[44px]"
              >
                Crear Primer Lienzo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col hover:border-slate-700 transition-all"
                >
                  <button
                    onClick={() => onOpenProject(proj.id)}
                    className="relative bg-slate-950 h-44 w-full flex items-center justify-center p-4 overflow-hidden group cursor-pointer"
                  >
                    {thumbnails[proj.id] ? (
                      <img
                        src={thumbnails[proj.id]}
                        alt={proj.name}
                        className="max-h-full max-w-full rounded-lg shadow-md border border-slate-700/50 object-contain group-hover:scale-[1.02] transition-transform"
                      />
                    ) : (
                      <div className="w-28 h-20 bg-white rounded-lg" />
                    )}
                  </button>

                  <div className="p-4 flex items-center justify-between gap-3 border-t border-slate-800">
                    <button
                      onClick={() => onOpenProject(proj.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="text-sm font-semibold text-white truncate">{proj.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums truncate">
                        {proj.mode === 'drawing'
                          ? `${proj.width}×${proj.height} · Solo Dibujo · ${proj.layers.length} capas`
                          : `${proj.width}×${proj.height} · ${proj.frames.length} fot. · ${proj.fps} FPS`}
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => onOpenProject(proj.id)}
                        className="p-2.5 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                        title="Abrir estudio"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-2.5 bg-slate-800 hover:bg-red-600/20 text-slate-400 hover:text-red-400 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                          title="Eliminar proyecto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* CREATE CANVAS MODAL (Tamaño, Resolución, FPS, Papel) */}
      {creatorOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-slate-900 border border-slate-800 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-white">Crear Nuevo Lienzo</h2>
                <p className="text-xs text-slate-400">Elige tamaño, resolución y fotogramas por segundo</p>
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                className="w-11 h-11 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Studio Mode Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Modo de estudio
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProjectMode('animation');
                      if (projectName === 'Nuevo Dibujo') setProjectName('Nueva Animación');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all min-h-[58px] flex items-center gap-2.5 ${
                      projectMode === 'animation'
                        ? 'bg-blue-600/20 border-blue-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Film className="w-4 h-4 text-blue-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Animación 2D</div>
                      <div className="text-[10px] text-slate-400">Con fotogramas y video</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProjectMode('drawing');
                      if (projectName === 'Nueva Animación') setProjectName('Nuevo Dibujo');
                    }}
                    className={`p-3 rounded-xl border text-left transition-all min-h-[58px] flex items-center gap-2.5 ${
                      projectMode === 'drawing'
                        ? 'bg-emerald-600/20 border-emerald-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Pencil className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Solo Dibujo</div>
                      <div className="text-[10px] text-slate-400">Sin línea de tiempo ni frames</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Nombre del proyecto
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500"
                  placeholder={projectMode === 'drawing' ? 'Ej. Retrato o boceto' : 'Ej. Mi escena animada'}
                />
              </div>

              {/* Presets */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Plantilla de tamaño
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CANVAS_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.id}
                      onClick={() => applyPreset(preset)}
                      className={`p-3 rounded-xl border text-left transition-all min-h-[56px] ${
                        selectedPresetId === preset.id
                          ? 'bg-blue-600/20 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{preset.name}</div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums mt-0.5">
                        {preset.width}×{preset.height}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Dimensions + Orientation Swap */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-300">
                    Dimensiones (px)
                  </label>
                  <button
                    type="button"
                    onClick={handleSwapOrientation}
                    className="text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center gap-1.5 py-1 px-2 rounded-lg bg-slate-800"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Girar {width > height ? 'a Vertical' : 'a Horizontal'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Ancho</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={width}
                      onChange={(e) => {
                        setWidth(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Alto</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={height}
                      onChange={(e) => {
                        setHeight(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Resolution DPI & FPS */}
              <div className={`grid gap-4 ${projectMode === 'drawing' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Resolución (DPI)
                  </label>
                  <div className="flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {[72, 150, 300].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setDpi(val)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                          dpi === val ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      Velocidad (FPS)
                    </label>
                    <div className="flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                      {[8, 12, 24, 30].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setFps(val)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            fps === val ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Paper Color & Initial Frames */}
              <div className={`grid gap-4 ${projectMode === 'drawing' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2">
                    Color de lienzo
                  </label>
                  <div className="flex gap-2">
                    {PAPER_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c.value}
                        onClick={() => setPaperColor(c.value)}
                        className={`flex-1 py-2 px-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 min-h-[44px] ${
                          paperColor === c.value
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-slate-800 bg-slate-950 text-slate-400'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-slate-500 shrink-0"
                          style={{ backgroundColor: c.value }}
                        />
                        <span className="truncate">{c.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-2">
                      Fotogramas iniciales
                    </label>
                    <div className="flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
                      {[1, 3, 6, 12].map((count) => (
                        <button
                          type="button"
                          key={count}
                          onClick={() => setInitialFrames(count)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            initialFrames === count ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer CTA */}
            <div className="p-5 border-t border-slate-800 bg-slate-900 shrink-0">
              <button
                type="submit"
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-blue-600/25"
              >
                <Check className="w-5 h-5" />
                Crear Lienzo ({width} × {height} px)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
