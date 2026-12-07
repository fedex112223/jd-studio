import React, { useState } from 'react';
import {
  Sparkles,
  Zap,
  Activity,
  Cpu,
  Orbit,
  Flame,
  Wind,
  Layers,
  Wand2,
  ShieldCheck,
  RefreshCw,
  Box,
  Check,
  X,
  Play
} from 'lucide-react';

export interface QuantumHyperFeature {
  id: string;
  name: string;
  category: 'IA Cuántica' | 'Física 4D' | 'Biomimética' | 'Sintetizador Neural';
  badge: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

export const QUANTUM_HYPER_FEATURES: QuantumHyperFeature[] = [
  {
    id: 'quantum-inbetween-ai',
    name: 'Interpolación Neural Cuántica 120 FPS',
    category: 'IA Cuántica',
    badge: 'Q-AI 5.0',
    desc: 'Predice la intención cinética de los trazos vectoriales y genera inbetweens fluidos a 120 FPS con cero artefactos.',
    icon: Sparkles,
    accent: '#38bdf8',
  },
  {
    id: 'holographic-4d-slice',
    name: 'Corte Volumétrico Holográfico 4D',
    category: 'Física 4D',
    badge: '4D VOX',
    desc: 'Convierte capas 2D en rebanadas volumétricas rotarles con profundidad de paralaje real en tiempo real.',
    icon: Box,
    accent: '#a855f7',
  },
  {
    id: 'sentient-voice-synapse',
    name: 'Sincronización Emocional Neuronal de Voz',
    category: 'Sintetizador Neural',
    badge: 'EMO-VOX',
    desc: 'Analiza el tono emocional de la voz (alegría, ira, sarcasmo) y deforma los rigs faciales automáticamente.',
    icon: Activity,
    accent: '#f43f5e',
  },
  {
    id: 'crowd-swarm-ai',
    name: 'Coreografía Autónoma Multi-Agente',
    category: 'IA Cuántica',
    badge: 'SWARM',
    desc: 'Dirige masivamente cientos de personajes con inteligencia de enjambre, evasión de obstáculos y colisión.',
    icon: Orbit,
    accent: '#10b981',
  },
  {
    id: 'fractal-ink-growth',
    name: 'Crecimiento Orgánico Fractal de Tinta',
    category: 'Biomimética',
    badge: 'MYCELIUM',
    desc: 'Simula venas de tinta viva que crecen, se ramifican y coagulan orgánicamente entre fotogramas.',
    icon: Flame,
    accent: '#f59e0b',
  },
  {
    id: 'biomechanical-muscle-physics',
    name: 'Tensión Muscular Biomecánica Automática',
    category: 'Biomimética',
    badge: 'FLEX-MESH',
    desc: 'Deforma la piel y la ropa de forma realista basándose en la aceleración ósea y la inercia de masa.',
    icon: Cpu,
    accent: '#ec4899',
  },
  {
    id: 'temporal-singularity-loop',
    name: 'Singularidad de Bucle Temporal Perfecto',
    category: 'Física 4D',
    badge: 'CHRONO',
    desc: 'Elimina automáticamente las costuras de bucle en paletas, pesos de trazo y micro-vibraciones.',
    icon: RefreshCw,
    accent: '#6366f1',
  },
  {
    id: 'neural-foley-synthesis',
    name: 'Sintetizador Neural de Foley por Presión',
    category: 'Sintetizador Neural',
    badge: 'FOLEY-AI',
    desc: 'Convierte la velocidad de dibujo y la presión del lápiz en efectos de sonido cinemáticos hiper-realistas.',
    icon: Wind,
    accent: '#14b8a6',
  },
  {
    id: 'zero-g-vector-fluids',
    name: 'Dinámica de Fluidos Vectoriales en Cero G',
    category: 'Física 4D',
    badge: 'ZERO-G',
    desc: 'Hace que los trazos de tinta floten, giren y colisionen en una simulación espacial sin gravedad.',
    icon: Wand2,
    accent: '#8b5cf6',
  },
  {
    id: 'chrono-prismatic-branching',
    name: 'Bifurcación Multilínea Crono-Prismática',
    category: 'IA Cuántica',
    badge: 'MULTI-T',
    desc: 'Permite editar y comparar 3 líneas argumentales de storyboard simultáneamente en el mismo fotograma.',
    icon: Layers,
    accent: '#0ea5e9',
  },
];

interface QuantumHyperStudioModalProps {
  open: boolean;
  onClose: () => void;
  onApplyQuantumFeature: (featureId: string, intensity: number) => void;
}

export const QuantumHyperStudioModal: React.FC<QuantumHyperStudioModalProps> = ({
  open,
  onClose,
  onApplyQuantumFeature,
}) => {
  const [selectedFeatureId, setSelectedFeatureId] = useState<string>(QUANTUM_HYPER_FEATURES[0].id);
  const [intensity, setIntensity] = useState<number>(1.25);
  const [processing, setProcessing] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const activeFeature = QUANTUM_HYPER_FEATURES.find((f) => f.id === selectedFeatureId) || QUANTUM_HYPER_FEATURES[0];

  const handleExecute = () => {
    setProcessing(true);
    setSuccessMsg(null);
    setTimeout(() => {
      setProcessing(false);
      onApplyQuantumFeature(activeFeature.id, intensity);
      setSuccessMsg(`¡${activeFeature.name} aplicado con éxito cuántico!`);
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    }, 800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 md:p-6"
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="frosted-matte border border-white/20 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0 bg-gradient-to-r from-sky-950/40 via-purple-950/40 to-neutral-950">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-600 p-0.5 shadow-lg shadow-purple-500/30 flex items-center justify-center shrink-0">
              <div className="w-full h-full bg-neutral-950 rounded-[14px] flex items-center justify-center text-white">
                <Sparkles className="w-5 h-5 text-sky-400 icon-anim-spark" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white tracking-wide truncate">
                  JD Quantum Hyper-Studio™
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 font-bold">
                  JD 2 : 1 Toon Boom
                </span>
              </div>
              <p className="text-xs text-neutral-300 truncate">
                Tecnología de animación generativa y física cuántica inalcanzable en software tradicional.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-200 shrink-0 studio-interactive"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 flex-1 min-h-0 touch-scroll-y grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Features List */}
          <div className="md:col-span-5 space-y-2 max-h-[480px] overflow-y-auto pr-1">
            <div className="text-xs font-semibold text-neutral-300 mb-2 px-1">
              Selecciona Motor Cuántico ({QUANTUM_HYPER_FEATURES.length})
            </div>
            {QUANTUM_HYPER_FEATURES.map((feat) => {
              const Icon = feat.icon;
              const isSelected = feat.id === selectedFeatureId;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => setSelectedFeatureId(feat.id)}
                  className={`w-full p-3 rounded-2xl border text-left flex items-center gap-3 transition-all studio-interactive ${
                    isSelected
                      ? 'bg-neutral-800/80 border-sky-400 text-white shadow-lg shadow-sky-500/10'
                      : 'bg-neutral-950/80 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-inner"
                    style={{ backgroundColor: feat.accent + '25', color: feat.accent, border: `1px solid ${feat.accent}40` }}
                  >
                    <Icon className="w-4 h-4 icon-anim-spark" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold truncate text-white">{feat.name}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-neutral-300 shrink-0">
                        {feat.badge}
                      </span>
                    </div>
                    <div className="text-[10px] text-neutral-400 truncate mt-0.5">{feat.category}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Feature Inspector & Controls */}
          <div className="md:col-span-7 flex flex-col justify-between bg-neutral-950 border border-neutral-800 rounded-2xl p-5 space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                  style={{ backgroundColor: activeFeature.accent + '30', color: activeFeature.accent, border: `1px solid ${activeFeature.accent}50` }}
                >
                  <activeFeature.icon className="w-6 h-6 icon-anim-spark" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white font-bold">
                      {activeFeature.badge}
                    </span>
                    <span className="text-[10px] text-neutral-400">{activeFeature.category}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">{activeFeature.name}</h3>
                </div>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed bg-neutral-900/60 border border-white/5 rounded-xl p-3">
                {activeFeature.desc}
              </p>

              {/* Intensity Slider */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-300">Intensidad Cuántica / Factor de Flujo</span>
                  <span className="font-mono tabular-nums text-sky-400 font-bold">{intensity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={3.0}
                  step={0.05}
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  {successMsg}
                </div>
              )}
            </div>

            {/* Action Footer */}
            <div className="pt-3 border-t border-neutral-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-xs font-semibold text-neutral-300 studio-interactive min-h-[42px]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleExecute}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-600 to-purple-600 hover:from-sky-400 hover:to-purple-500 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 flex items-center gap-2 studio-interactive studio-sheen-btn min-h-[42px]"
              >
                {processing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Procesando Motor Cuántico...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    Ejecutar Motor en Fotograma Actual
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
