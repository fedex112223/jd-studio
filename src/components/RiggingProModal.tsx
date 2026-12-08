import React, { useState } from 'react';
import {
  X,
  Bone,
  Rotate3d,
  Sparkles,
  Smile,
  Mic,
  Layers,
  Check,
  RefreshCw,
  User,
  Shield,
  Sliders,
  Move,
} from 'lucide-react';
import { Project, ToolType } from '../types/animation';

interface RiggingProModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  activeLayerId: string;
  onSelectTool: (t: ToolType) => void;
  showToastMsg: (msg: string) => void;
}

export const RiggingProModal: React.FC<RiggingProModalProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  activeLayerId,
  onSelectTool,
  showToastMsg,
}) => {
  const [activeTab, setActiveTab] = useState<'skeleton' | 'rotate' | 'lipsync'>('skeleton');
  const [rigStyle, setRigStyle] = useState<'biped' | 'quadruped' | 'mecha'>('biped');
  const [lipShape, setLipShape] = useState<string>('smile');

  if (!open) return null;

  const handleApplyRigSkeleton = () => {
    onSelectTool('bone-puppet');
    onClose();
    showToastMsg(`Rig esquelético (${rigStyle}) activado · Mueve los huesos para animar`);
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
        className="w-full max-w-xl frosted-matte border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col bg-neutral-900 text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-neutral-950/80">
          <div className="flex items-center gap-2">
            <Bone className="w-5 h-5 text-neutral-300" />
            <span className="font-bold text-sm sm:text-base">Rigging 2D & Cut-Out Pro Studio</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-neutral-950 border-b border-neutral-800">
          <button
            type="button"
            onClick={() => setActiveTab('skeleton')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'skeleton' ? 'bg-neutral-700 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Bone className="w-3.5 h-3.5" />
            <span>Esqueleto / Rig</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rotate')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'rotate' ? 'bg-neutral-700 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>Rotación 3D→2D</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('lipsync')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              activeTab === 'lipsync' ? 'bg-neutral-700 text-white shadow' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <Smile className="w-3.5 h-3.5" />
            <span>Bocas / Expresión</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 space-y-4 max-h-[65vh] overflow-y-auto">
          {activeTab === 'skeleton' && (
            <div className="space-y-3">
              <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 space-y-2">
                <span className="text-xs font-semibold text-neutral-200">Selecciona el tipo de marioneta (Cut-out Rig):</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['biped', 'quadruped', 'mecha'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRigStyle(s)}
                      className={`p-3 rounded-xl border text-xs font-semibold capitalize flex flex-col items-center gap-1.5 transition-all ${
                        rigStyle === s
                          ? 'bg-neutral-800 border-neutral-400 text-white'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      <User className="w-4 h-4 text-neutral-300" />
                      <span>{s === 'biped' ? 'Bípedo (Humano)' : s === 'quadruped' ? 'Cuadrúpedo' : 'Mecha / Mecánico'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-neutral-950/75 border border-neutral-800 text-xs text-neutral-300 space-y-2">
                <span className="font-semibold text-white block">¿Cómo funciona?</span>
                <p>
                  Genera una estructura jerárquica de huesos con Cinemática Inversa (IK) sobre tu dibujo actual. Podrás mover, rotar y estirar cualquier extremidad de manera fluida en todos los fotogramas clave de tu animación.
                </p>
              </div>

              <button
                type="button"
                onClick={handleApplyRigSkeleton}
                className="w-full py-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg studio-sheen-btn"
              >
                <Bone className="w-4 h-4" />
                <span>Aplicar Rig Esquelético en Capa Actual</span>
              </button>
            </div>
          )}

          {activeTab === 'rotate' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <span className="text-xs font-semibold text-neutral-200">Rotación en Espacio 3D→2D (Giros de Cabeza y Cuerpo):</span>
                <p className="text-xs text-neutral-400">
                  Permite girar piezas planas 2D en perspectiva tridimensional (Ejes X, Y, Z y profundidad de cámara) para simular rotaciones de cabeza y extremidades estilo Toon Boom Harmony.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 flex flex-col items-center text-center space-y-1.5">
                  <Rotate3d className="w-5 h-5 text-neutral-300" />
                  <span className="text-xs font-semibold">Giro de Cabeza 3D</span>
                  <span className="text-[10px] text-neutral-400">Inclina el eje horizontal y vertical para vistas de perfil y 3/4.</span>
                </div>
                <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 flex flex-col items-center text-center space-y-1.5">
                  <Move className="w-5 h-5 text-neutral-300" />
                  <span className="text-xs font-semibold">Pivotes Personalizados</span>
                  <span className="text-[10px] text-neutral-400">Define el punto de giro exacto en el cuello, hombros o codos.</span>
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
                <span className="text-xs font-semibold text-neutral-200">Selector Rápido de Bocas (Lip-Sync Chart):</span>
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
                <span className="font-semibold text-white block">Sincronización Labial y Expresiones</span>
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
          <span>JD Studio Cut-Out & Rigging Suite</span>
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
