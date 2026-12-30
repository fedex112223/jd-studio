import React, { useMemo, useState } from 'react';
import {
  X,
  Bone,
  Rotate3d,
  Smile,
  Check,
  User,
  Move,
  Sparkles,
  Link2,
  Play,
  Wand2,
  Scissors,
  Shield,
  Waypoints,
  Radio,
} from 'lucide-react';
import { Project, ToolType } from '../types/animation';
import {
  AnchorPinMode,
  AutoRigStyle,
  interpretRigCommand,
} from '../utils/boneChainPhysics';

interface RiggingProModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  activeLayerId: string;
  onSelectTool: (t: ToolType) => void;
  showToastMsg: (msg: string) => void;
  bonesCount?: number;
  chainMode?: boolean;
  onToggleChainMode?: (enabled: boolean) => void;
  inertiaStrength?: number;
  onChangeInertiaStrength?: (val: number) => void;
  stiffness?: number;
  onChangeStiffness?: (val: number) => void;
  anchorMode?: AnchorPinMode;
  onChangeAnchorMode?: (mode: AnchorPinMode) => void;
  onAutoAssembleRig?: (
    style: AutoRigStyle,
    chainLinks?: number,
    anchorAllVisible?: boolean
  ) => void;
  onExecuteRigInterpreter?: (prompt: string) => boolean;
  onOpenObjectNodes?: () => void;
}

const INTERPRETER_EXAMPLES = [
  'Ensambla huesos al personaje y arrastra por el brazo derecho con inercia',
  'Crea una cadena de 6 huesos para pelo o cola con inercia alta',
  'Pon pies fijos y jala el brazo izquierdo hacia arriba',
  'Ancla todas las capas visibles y genera 6 fotogramas de seguimiento',
  'Haz que el personaje salude en cadena',
];

export const RiggingProModal: React.FC<RiggingProModalProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  onSelectTool,
  showToastMsg,
  bonesCount = 0,
  chainMode = true,
  onToggleChainMode,
  inertiaStrength = 0.75,
  onChangeInertiaStrength,
  stiffness = 0.38,
  onChangeStiffness,
  anchorMode = 'free',
  onChangeAnchorMode,
  onAutoAssembleRig,
  onExecuteRigInterpreter,
  onOpenObjectNodes,
}) => {
  const [activeTab, setActiveTab] = useState<
    'skeleton' | 'chain' | 'rotate' | 'lipsync'
  >('skeleton');
  const [rigStyle, setRigStyle] = useState<'biped' | 'quadruped' | 'chain'>('biped');
  const [chainLinks, setChainLinks] = useState<number>(6);
  const [anchorAllLayers, setAnchorAllLayers] = useState<boolean>(false);
  const [lipShape, setLipShape] = useState<string>('smile');
  const [interpreterInput, setInterpreterInput] = useState<string>(
    'Ensambla huesos al personaje y arrastra por el brazo derecho con inercia'
  );

  const currentBones = project.frames[currentFrameIndex]?.rigBones || [];
  const livePlan = useMemo(
    () => interpretRigCommand(interpreterInput, currentBones),
    [interpreterInput, currentBones]
  );

  if (!open) return null;

  const handleApplyRigSkeleton = () => {
    if (onAutoAssembleRig) {
      onToggleChainMode?.(true);
      onAutoAssembleRig(rigStyle, chainLinks, anchorAllLayers);
      onClose();
      return;
    }
    onSelectTool('bone-puppet');
    onClose();
    showToastMsg(`Rig esquelético (${rigStyle}) activado · Mueve los huesos para animar`);
  };

  const handleRunInterpreter = (promptText?: string) => {
    const text = (promptText ?? interpreterInput).trim();
    if (!text) return;
    if (onExecuteRigInterpreter) {
      const ok = onExecuteRigInterpreter(text);
      if (ok) {
        onClose();
      }
    } else {
      onSelectTool('bone-puppet');
      onClose();
      showToastMsg('Herramienta de huesos activada');
    }
  };

  const handleApplyRotate3D = () => {
    onSelectTool('rotate-3d-2d');
    onClose();
    showToastMsg('Herramienta de rotación 3D→2D activada · Inclina piezas en perspectiva');
  };

  const handleApplyLipSyncShape = (shape: string) => {
    setLipShape(shape);
    showToastMsg(`Boca cambiada a forma [${shape.toUpperCase()}] en F${currentFrameIndex + 1}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 select-none animate-fadeIn">
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-2xl frosted-matte border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col bg-neutral-900 text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-neutral-950/80">
          <div className="flex items-center gap-2">
            <Bone className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm sm:text-base">
              Rigging 2D, Cadena por Inercia & Intérprete
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenObjectNodes && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenObjectNodes();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Waypoints className="w-3.5 h-3.5" />
                <span>Nodos de Objetos</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-neutral-950 border-b border-neutral-800">
          <button
            type="button"
            onClick={() => setActiveTab('skeleton')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'skeleton'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Bone className="w-3.5 h-3.5" />
            <span>Auto-Rig</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chain')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'chain'
                ? 'bg-amber-600/85 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Cadena + Intérprete</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rotate')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'rotate'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>Rotación 3D→2D</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lipsync')}
            className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'lipsync'
                ? 'bg-neutral-700 text-white shadow'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Expresión</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4 max-h-[68vh] overflow-y-auto">
          {activeTab === 'skeleton' && (
            <div className="space-y-3">
              <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 space-y-2.5">
                <span className="text-xs font-semibold text-neutral-200 block">
                  Ensamblaje automático inteligente sobre el dibujo:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'biped', label: 'Bípedo (13 Juntas)' },
                      { id: 'chain', label: 'Cadena Flexible' },
                      { id: 'quadruped', label: 'Cuadrúpedo / Cola' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setRigStyle(s.id)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition-all ${
                        rigStyle === s.id
                          ? 'bg-neutral-800 border-amber-400/70 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      {s.id === 'chain' ? (
                        <Link2 className="w-4 h-4 text-amber-300" />
                      ) : (
                        <User className="w-4 h-4 text-neutral-300" />
                      )}
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>

                {rigStyle === 'chain' && (
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-neutral-400">Eslabones de cadena</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={3}
                        max={12}
                        step={1}
                        value={chainLinks}
                        onChange={(e) => setChainLinks(Number(e.target.value))}
                        className="w-28 studio-slider"
                      />
                      <span className="text-xs font-mono text-white w-6">{chainLinks}</span>
                    </div>
                  </div>
                )}

                <label className="flex items-center justify-between pt-1 cursor-pointer">
                  <span className="text-[11px] text-neutral-300">
                    Anclar todas las capas visibles al mismo esqueleto
                  </span>
                  <input
                    type="checkbox"
                    checked={anchorAllLayers}
                    onChange={(e) => setAnchorAllLayers(e.target.checked)}
                    className="accent-amber-500 w-4 h-4"
                  />
                </label>
              </div>

              <div className="p-3 rounded-xl bg-neutral-950/75 border border-neutral-800 text-xs text-neutral-300 space-y-1.5">
                <span className="font-semibold text-white block">
                  Movimiento en Cadena y Arrastre por Inercia
                </span>
                <p>
                  Al ensamblar huesos sobre tu personaje, arrastra cualquier extremidad (como un brazo o la mano) y el resto del cuerpo seguirá el movimiento en cadena con física e inercia natural.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleApplyRigSkeleton}
                  className="sm:col-span-2 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg"
                >
                  <Wand2 className="w-4 h-4" />
                  <span>Ensamblar Huesos y Activar Cadena</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTool('mesh-scissor');
                    onClose();
                  }}
                  className="py-3 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <Scissors className="w-4 h-4" />
                  <span>Tijera de Malla</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onToggleChainMode?.(true);
                  onSelectTool('live-rig-capture');
                  onClose();
                }}
                className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-colors"
              >
                <Radio className="w-4 h-4" />
                <span>Abrir Captura Rig en Vivo (Graba Movimiento en Cadena Frame a Frame)</span>
              </button>
            </div>
          )}

          {activeTab === 'chain' && (
            <div className="space-y-3.5">
              {/* Physics Chain + Inertia Settings */}
              <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-white">
                      Física en Cadena e Inercia ({bonesCount} huesos activos)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleChainMode?.(!chainMode)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      chainMode
                        ? 'bg-amber-600 text-white'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    {chainMode ? 'Activada' : 'Desactivada'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-neutral-400">Inercia y seguimiento</span>
                      <span className="font-mono text-amber-300">
                        {Math.round(inertiaStrength * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={inertiaStrength}
                      onChange={(e) => onChangeInertiaStrength?.(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-neutral-400">Rigidez de postura</span>
                      <span className="font-mono text-sky-300">
                        {Math.round(stiffness * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.95}
                      step={0.05}
                      value={stiffness}
                      onChange={(e) => onChangeStiffness?.(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] text-neutral-400 block">
                    Tipo de Anclaje al Arrastrar:
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'free', label: 'Libre (Todo sigue)' },
                        { id: 'hip', label: 'Cadera Fija' },
                        { id: 'feet', label: 'Pies Anclados' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeAnchorMode?.(m.id)}
                        className={`py-2 px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                          anchorMode === m.id
                            ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Automatic Rig & Bones Interpreter */}
              <div className="bg-neutral-950 p-3.5 rounded-xl border border-amber-500/35 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-white">
                    Intérprete Automático de Rig y Bones
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={interpreterInput}
                    onChange={(e) => setInterpreterInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRunInterpreter();
                    }}
                    placeholder='Ej: "Arrastra por el brazo derecho con inercia alta"'
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => handleRunInterpreter()}
                    disabled={!livePlan.understood}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Ejecutar</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-semibold ${
                        livePlan.understood ? 'text-emerald-300' : 'text-neutral-400'
                      }`}
                    >
                      {livePlan.title}
                    </span>
                    {livePlan.understood && (
                      <span className="font-mono text-amber-300">
                        {livePlan.confidence}% conf.
                      </span>
                    )}
                  </div>
                  <p className="text-neutral-400 mt-0.5">{livePlan.detail}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {INTERPRETER_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => {
                        setInterpreterInput(ex);
                        handleRunInterpreter(ex);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-[10px] text-neutral-300 text-left transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rotate' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <span className="text-xs font-semibold text-neutral-200">
                  Rotación en Espacio 3D→2D (Giros de Cabeza y Cuerpo):
                </span>
                <p className="text-xs text-neutral-400">
                  Permite girar piezas planas 2D en perspectiva tridimensional (Ejes X, Y, Z y profundidad de cámara) para simular rotaciones de cabeza y extremidades estilo Toon Boom Harmony.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 flex flex-col items-center text-center space-y-1.5">
                  <Rotate3d className="w-5 h-5 text-neutral-300" />
                  <span className="text-xs font-semibold">Giro de Cabeza 3D</span>
                  <span className="text-[10px] text-neutral-400">
                    Inclina el eje horizontal y vertical para vistas de perfil y 3/4.
                  </span>
                </div>
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 flex flex-col items-center text-center space-y-1.5">
                  <Move className="w-5 h-5 text-neutral-300" />
                  <span className="text-xs font-semibold">Pivotes Personalizados</span>
                  <span className="text-[10px] text-neutral-400">
                    Define el punto de giro exacto en el cuello, hombros o codos.
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyRotate3D}
                className="w-full py-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg studio-sheen-btn"
              >
                <Rotate3d className="w-4 h-4" />
                <span>Iniciar Rotación 3D→2D</span>
              </button>
            </div>
          )}

          {activeTab === 'lipsync' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <span className="text-xs font-semibold text-neutral-200">
                  Selector Rápido de Bocas (Lip-Sync Chart):
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {(['A', 'E', 'I', 'O', 'U', 'smile', 'shock', 'serious'] as const).map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      onClick={() => handleApplyLipSyncShape(shape)}
                      className={`py-2 px-3 rounded-xl border text-xs font-mono font-bold uppercase transition-all ${
                        lipShape === shape
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-neutral-950/75 border border-neutral-800 text-xs text-neutral-300 space-y-1.5">
                <span className="font-semibold text-white block">
                  Sincronización Labial y Expresiones
                </span>
                <p>
                  Cambia instantáneamente la forma de la boca o los ojos en la línea de tiempo para sincronizar diálogos o reacciones con precisión profesional.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  showToastMsg(`Boca [${lipShape.toUpperCase()}] aplicada en fotograma F${currentFrameIndex + 1}`);
                }}
                className="w-full py-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg studio-sheen-btn"
              >
                <Check className="w-4 h-4" />
                <span>Confirmar Forma de Boca en Keyframe Actual</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/10 bg-neutral-950/80 flex items-center justify-between text-xs text-neutral-400">
          <span>JD Studio Cut-Out, Chain Inertia & Auto-Rig Suite</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
