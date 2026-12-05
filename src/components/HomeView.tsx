import React, { useMemo, useState } from 'react';
import {
  Film, Plus, ArrowLeftRight, Trash2, Play, X, Check, Pencil,
  ExternalLink, Copy, Sparkles, Users, Layers, Settings, Upload, CopyPlus
} from 'lucide-react';
import { CANVAS_PRESETS, PAPER_COLORS } from '../data/presets';
import { CanvasPreset, Project, ProjectMode } from '../types/animation';
import { renderProjectThumbnail } from '../utils/canvasRenderer';
import { HowToGuideSection } from './HowToGuideSection';

const DISCORD_INVITE_URL = 'https://discord.gg/4XWZmVvm3';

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
  onDuplicateProject: (projectId: string) => void;
  onImportProject: (project: Project) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  projects,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onDuplicateProject,
  onImportProject,
}) => {
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [importError, setImportError] = useState('');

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

  const handleCopyDiscordInvite = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(DISCORD_INVITE_URL);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = DISCORD_INVITE_URL;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleImportJsonFile = (file: File) => {
    setImportError('');
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        if (
          !parsed ||
          typeof parsed.width !== 'number' ||
          typeof parsed.height !== 'number' ||
          !Array.isArray(parsed.layers) ||
          !Array.isArray(parsed.frames)
        ) {
          setImportError('Archivo .json inválido para proyecto JDstudio.');
          return;
        }
        onImportProject(parsed as Project);
      } catch {
        setImportError('No se pudo leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
  };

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
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 md:px-10 py-4 border-b border-neutral-800/90 bg-neutral-950/92 backdrop-blur-md">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-12 h-9 rounded-xl bg-black border border-neutral-700/80 overflow-hidden flex items-center justify-center shadow-lg shadow-black/40 shrink-0">
            <img
              src="/assets/aistudio/file_00000000cf24820e855ae2ee6e812cd9_d0b840f9.png"
              alt="JDstudio logo"
              className="w-full h-full object-cover scale-150"
            />
          </div>
          <span className="text-lg font-bold tracking-tight text-neutral-100 whitespace-nowrap">
            JDstudio
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            className="px-3.5 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
            title="Importar respaldo de proyecto (.json)"
          >
            <Upload className="w-4 h-4 text-neutral-300" />
            <span className="hidden sm:inline">Importar .json</span>
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportJsonFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <button
            onClick={() => setCreatorOpen(true)}
            className="px-4 py-2.5 bg-neutral-200 hover:bg-white active:scale-[0.98] text-neutral-950 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            Nuevo Lienzo
          </button>
        </div>
      </header>

      {/* Main Home Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 md:px-10 py-8 space-y-10">
        {importError && (
          <div className="bg-neutral-900 border border-neutral-600 rounded-2xl px-4 py-3 text-xs text-neutral-200 flex items-center justify-between">
            <span>{importError}</span>
            <button onClick={() => setImportError('')} className="text-neutral-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Hero / Quick Start Banner */}
        <section className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-100 tracking-tight">
              Estudio de Animación Táctil
            </h1>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Dibuja fotograma a fotograma sobre lienzo configurable en modo profesional. Gira y acerca con dos dedos, organiza capas con modos de fusión y exporta tu animación al instante.
            </p>
            <a
              href="#como-usar-guia"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-neutral-300 hover:text-white transition-colors pt-1"
            >
              <Settings className="w-4 h-4 text-neutral-300" aria-hidden="true" />
              Cómo usar herramientas y efectos
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => {
                setProjectMode('animation');
                setProjectName('Nueva Animación');
                setCreatorOpen(true);
              }}
              className="flex-1 md:flex-initial px-5 py-3.5 bg-neutral-200 hover:bg-white active:scale-[0.98] text-neutral-950 text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-black/30 whitespace-nowrap"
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
              className="flex-1 md:flex-initial px-5 py-3.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 active:scale-[0.98] text-neutral-100 text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] whitespace-nowrap"
            >
              <Pencil className="w-4 h-4 text-neutral-300" />
              Modo Solo Dibujo
            </button>
          </div>
        </section>

        {/* Quick Presets Row */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base md:text-lg font-semibold text-neutral-100">Tamaños Rápidos</h2>
            <span className="text-xs text-neutral-400">Toca para iniciar al instante</span>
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
                className="bg-neutral-900 hover:bg-neutral-800/90 border border-neutral-800 hover:border-neutral-600 rounded-2xl p-4 text-left transition-all flex flex-col justify-between gap-3 min-h-[112px] active:scale-[0.98]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-mono text-neutral-300 font-medium">{preset.aspectLabel}</span>
                  <span className="text-[11px] font-mono text-neutral-500 tabular-nums">{preset.dpi} DPI</span>
                </div>
                <div>
                  <div className="text-sm font-semibold text-neutral-100 leading-snug">{preset.name}</div>
                  <div className="text-xs font-mono text-neutral-400 mt-1 tabular-nums">
                    {preset.width} × {preset.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* How to Use Tools & Effects Visual Guide */}
        <HowToGuideSection onOpenCreator={() => setCreatorOpen(true)} />

        {/* Suggested Community & Invitation Cards */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base md:text-lg font-semibold text-neutral-100">Comunidad y Sugerencias</h2>
              <p className="text-xs text-neutral-400">
                Invitaciones recomendadas para compartir tus animaciones y conectar con otros creadores
              </p>
            </div>
            <span className="text-[11px] font-mono text-neutral-300 bg-neutral-900 border border-neutral-700 px-2.5 py-1 rounded-lg">
              Invitación oficial
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Primary Discord Main Server Invite Card */}
            <div className="lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-neutral-800/70 via-neutral-900 to-neutral-900 border border-neutral-700 rounded-2xl p-5 md:p-6 flex flex-col justify-between gap-5 shadow-lg shadow-black/20">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-600 text-neutral-200 flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="w-6 h-6"
                      aria-hidden="true"
                    >
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      Servidor Main · Discord
                    </div>
                    <h3 className="text-base md:text-lg font-bold text-neutral-100 leading-snug">
                      Kamraland Army
                    </h3>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Únete a Kamraland Army, el servidor principal de Discord de JD studio, para compartir tus animaciones 2D, pedir feedback de tus poses 3D, intercambiar pinceles y participar en retos creativos.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial px-4 py-2.5 bg-neutral-200 hover:bg-white active:scale-[0.98] text-neutral-950 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap"
                >
                  Unirse al Discord
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyDiscordInvite}
                  className="px-3.5 py-2.5 bg-neutral-800/90 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-medium rounded-xl transition-colors flex items-center gap-2 min-h-[44px]"
                  title="Copiar enlace de invitación"
                >
                  {copiedInvite ? (
                    <>
                      <Check className="w-4 h-4 text-neutral-200" />
                      <span className="text-neutral-100">Enlace copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-neutral-300" />
                      <span className="font-mono text-[11px]">discord.gg/4XWZmVvm3</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Suggestion Card 2: Feedback & Animation Challenges */}
            <div className="lg:col-span-3 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Sugerencia · Showcase
                </div>
                <h3 className="text-sm font-bold text-neutral-100">Retos de Animación y WIPs</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Muestra tus escenas estilo anime, caricatura o bocetos frame a frame en los canales de feedback de la comunidad.
                </p>
              </div>
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3.5 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-100 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[42px]"
              >
                Compartir en el Servidor
                <ExternalLink className="w-3.5 h-3.5 text-neutral-300" />
              </a>
            </div>

            {/* Suggestion Card 3: Pro Animation Styles & 3D References */}
            <div className="lg:col-span-3 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all">
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Sugerencia · Estudio Pro
                </div>
                <h3 className="text-sm font-bold text-neutral-100">Escena Anime 24 FPS + 3D</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Abre un lienzo 1920×1080 listo para pinceles Sakuga, rotación 3D→2D, caricatura y referencias 3D articulables.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProjectMode('animation');
                  setProjectName('Escena Anime 24 FPS');
                  setWidth(1920);
                  setHeight(1080);
                  setDpi(150);
                  setFps(24);
                  setInitialFrames(6);
                  setSelectedPresetId('custom');
                  setCreatorOpen(true);
                }}
                className="w-full px-3.5 py-2.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 text-neutral-100 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[42px]"
              >
                <Layers className="w-3.5 h-3.5 text-neutral-300" />
                Crear Escena Pro
              </button>
            </div>
          </div>
        </section>

        {/* Saved Projects Gallery */}
        <section className="space-y-4 pb-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base md:text-lg font-semibold text-neutral-100">Tus Proyectos</h2>
            <span className="text-xs text-neutral-400 tabular-nums">{projects.length} proyectos</span>
          </div>

          {projects.length === 0 ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-neutral-400">Aún no tienes proyectos guardados.</p>
              <button
                onClick={() => setCreatorOpen(true)}
                className="px-5 py-2.5 bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-semibold rounded-xl min-h-[44px]"
              >
                Crear Primer Lienzo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden flex flex-col hover:border-neutral-600 transition-all"
                >
                  <button
                    onClick={() => onOpenProject(proj.id)}
                    className="relative bg-neutral-950 h-44 w-full flex items-center justify-center p-4 overflow-hidden group cursor-pointer"
                  >
                    {thumbnails[proj.id] ? (
                      <img
                        src={thumbnails[proj.id]}
                        alt={proj.name}
                        className="max-h-full max-w-full rounded-lg shadow-md border border-neutral-700/50 object-contain group-hover:scale-[1.02] transition-transform"
                      />
                    ) : (
                      <div className="w-28 h-20 bg-white rounded-lg" />
                    )}
                  </button>

                  <div className="p-4 flex items-center justify-between gap-2 border-t border-neutral-800">
                    <button
                      onClick={() => onOpenProject(proj.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="text-sm font-semibold text-neutral-100 truncate">{proj.name}</div>
                      <div className="text-xs text-neutral-400 mt-0.5 font-mono tabular-nums truncate">
                        {proj.mode === 'drawing'
                          ? `${proj.width}×${proj.height} · Solo Dibujo · ${proj.layers.length} capas`
                          : `${proj.width}×${proj.height} · ${proj.frames.length} fot. · ${proj.fps} FPS`}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => onOpenProject(proj.id)}
                        className="p-2.5 bg-neutral-800 hover:bg-neutral-200 text-neutral-200 hover:text-neutral-950 rounded-xl transition-colors min-h-[42px] min-w-[42px] flex items-center justify-center"
                        title="Abrir estudio"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDuplicateProject(proj.id)}
                        className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl transition-colors min-h-[42px] min-w-[42px] flex items-center justify-center"
                        title="Duplicar proyecto"
                      >
                        <CopyPlus className="w-4 h-4" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded-xl transition-colors min-h-[42px] min-w-[42px] flex items-center justify-center"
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
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-neutral-900 border border-neutral-800 rounded-t-3xl md:rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-neutral-100">Crear Nuevo Lienzo</h2>
                <p className="text-xs text-neutral-400">Elige tamaño, resolución y fotogramas por segundo</p>
              </div>
              <button
                type="button"
                onClick={() => setCreatorOpen(false)}
                className="w-11 h-11 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Studio Mode Selector */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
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
                        ? 'bg-neutral-700/70 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <Film className="w-4 h-4 text-neutral-200 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Animación 2D</div>
                      <div className="text-[10px] text-neutral-400">Con fotogramas y video</div>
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
                        ? 'bg-neutral-700/70 border-neutral-400 text-white'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <Pencil className="w-4 h-4 text-neutral-200 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Solo Dibujo</div>
                      <div className="text-[10px] text-neutral-400">Sin línea de tiempo ni frames</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
                  Nombre del proyecto
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-neutral-100 focus:outline-none focus:border-neutral-400"
                  placeholder={projectMode === 'drawing' ? 'Ej. Retrato o boceto' : 'Ej. Mi escena animada'}
                />
              </div>

              {/* Presets */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-2">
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
                          ? 'bg-neutral-700/70 border-neutral-400 text-white'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{preset.name}</div>
                      <div className="text-[11px] font-mono text-neutral-400 tabular-nums mt-0.5">
                        {preset.width}×{preset.height}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Dimensions + Orientation Swap */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-neutral-300">
                    Dimensiones (px)
                  </label>
                  <button
                    type="button"
                    onClick={handleSwapOrientation}
                    className="text-xs font-medium text-neutral-200 hover:text-white flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-neutral-800 border border-neutral-700"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Girar {width > height ? 'a Vertical' : 'a Horizontal'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-neutral-400 block mb-1">Ancho</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={width}
                      onChange={(e) => {
                        setWidth(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-100 focus:outline-none focus:border-neutral-400"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-neutral-400 block mb-1">Alto</span>
                    <input
                      type="number"
                      min={128}
                      max={4096}
                      value={height}
                      onChange={(e) => {
                        setHeight(Number(e.target.value));
                        setSelectedPresetId('custom');
                      }}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-100 focus:outline-none focus:border-neutral-400"
                    />
                  </div>
                </div>
              </div>

              {/* Resolution DPI & FPS */}
              <div className={`grid gap-4 ${projectMode === 'drawing' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    Resolución (DPI)
                  </label>
                  <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                    {[72, 150, 300].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setDpi(val)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                          dpi === val ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-2">
                      Velocidad (FPS)
                    </label>
                    <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      {[8, 12, 24, 30].map((val) => (
                        <button
                          type="button"
                          key={val}
                          onClick={() => setFps(val)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            fps === val ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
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
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    Color de lienzo
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PAPER_COLORS.map((c) => {
                      const isTransparent = c.value === 'transparent';
                      return (
                        <button
                          type="button"
                          key={c.value}
                          onClick={() => setPaperColor(c.value)}
                          className={`py-2 px-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 min-h-[42px] ${
                            paperColor === c.value
                              ? 'border-neutral-400 bg-neutral-700/70 text-white'
                              : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-neutral-500 shrink-0"
                            style={
                              isTransparent
                                ? {
                                    backgroundImage:
                                      'linear-gradient(45deg, #525252 25%, transparent 25%), linear-gradient(-45deg, #525252 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #525252 75%), linear-gradient(-45deg, transparent 75%, #525252 75%)',
                                    backgroundSize: '8px 8px',
                                    backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                                    backgroundColor: '#262626',
                                  }
                                : { backgroundColor: c.value }
                            }
                          />
                          <span className="truncate">{c.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {projectMode !== 'drawing' && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-2">
                      Fotogramas iniciales
                    </label>
                    <div className="flex gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                      {[1, 3, 6, 12].map((count) => (
                        <button
                          type="button"
                          key={count}
                          onClick={() => setInitialFrames(count)}
                          className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors min-h-[40px] ${
                            initialFrames === count ? 'bg-neutral-200 text-neutral-950 font-semibold' : 'text-neutral-400 hover:text-white'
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
            <div className="p-5 border-t border-neutral-800 bg-neutral-900 shrink-0">
              <button
                type="submit"
                className="w-full py-3.5 bg-neutral-200 hover:bg-white active:scale-[0.99] text-neutral-950 text-sm font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-lg shadow-black/30"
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
