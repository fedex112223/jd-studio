import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Droplets, Layers, Mic, Plus, Sparkles, Square, X } from 'lucide-react';
import { computeLiquidGlassOptics } from '../utils/liquidGlassPure';
import { computeLiquidCapsuleLayout } from '../utils/liquidGlassShaderPure';
import { LiquidGlassWebGLCanvas } from './LiquidGlassWebGLCanvas';

interface LiquidGlassAquaticPreviewProps {
  blurPx: number;
  compact?: boolean;
}

const PREVIEW_BEADS = [
  { id: 'layers', label: 'Capas líquidas', icon: Layers },
  { id: 'optics', label: 'Lente acuática', icon: Droplets },
  { id: 'prism', label: 'Brillo interior', icon: Sparkles },
] as const;

export const LiquidGlassAquaticPreview: React.FC<LiquidGlassAquaticPreviewProps> = ({
  blurPx,
  compact = false,
}) => {
  const [expanded, setExpanded] = useState<boolean>(true);
  const [selectedBead, setSelectedBead] = useState<string>('prism');
  const [webglReady, setWebglReady] = useState<boolean>(true);
  const [pointer, setPointer] = useState<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({
    w: compact ? 300 : 380,
    h: compact ? 176 : 204,
  });

  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const update = () => {
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      if (w > 0 && h > 0) {
        setStageSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [compact]);

  // Keep layout synced if font/modal layout finishes after mount
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const id = requestAnimationFrame(() => {
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      if (w > 0 && h > 0) {
        setStageSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    });
    return () => cancelAnimationFrame(id);
  }, [compact]);

  const optics = useMemo(() => computeLiquidGlassOptics(blurPx), [blurPx]);
  const layout = useMemo(
    () => computeLiquidCapsuleLayout(stageSize.w, stageSize.h, compact),
    [stageSize.w, stageSize.h, compact]
  );

  const glowEnabled = selectedBead === 'prism' || selectedBead === 'optics';
  const selectedOrbIndex = Math.max(
    0,
    PREVIEW_BEADS.findIndex((b) => b.id === selectedBead)
  );

  // Match the shader's soft pull offset for overlaid icons so glyphs ride smoothly with the liquid capsule
  const pullX = pointer.active ? (pointer.x * stageSize.w - layout.capsuleCenterX) * 0.042 : 0;
  const pullY = pointer.active ? (pointer.y * stageSize.h - layout.capsuleCenterY) * 0.042 : 0;

  return (
    <div
      data-testid="liquid-glass-aquatic-preview"
      className="rounded-3xl p-2.5 sm:p-3 space-y-2.5 liquid-glass-surface overflow-hidden"
      style={{
        backgroundColor: 'rgba(18, 28, 46, 0.34)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-xs font-semibold text-white flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 text-sky-200 shrink-0" />
            <span className="truncate">Vista previa interactiva</span>
          </div>
          <p className="text-[10px] text-sky-100/85 leading-snug">
            Mueve el cursor o el dedo sobre el cristal para probar su respuesta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          data-testid="liquid-aquatic-preview-toggle"
          aria-expanded={expanded}
          aria-label={expanded ? 'Fusionar íconos' : 'Desplegar íconos'}
          className="px-3 py-1.5 rounded-full text-[10px] font-semibold text-white shrink-0 liquid-glass-orb studio-interactive"
        >
          {expanded ? 'Fusionar' : 'Desplegar'}
        </button>
      </div>

      {/* Interactive real-time WebGL Liquid Glass Recorder Stage */}
      <div
        ref={stageRef}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setPointer({
            x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
            y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
            active: true,
          });
        }}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setPointer({
            x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
            y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
            active: true,
          });
        }}
        onPointerLeave={() => setPointer({ x: 0.5, y: 0.5, active: false })}
        className={`relative rounded-[26px] overflow-hidden select-none touch-none ${
          compact ? 'h-[176px]' : 'h-[204px]'
        }`}
        style={{
          backgroundColor: '#2d476c',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14)',
        }}
      >
        {webglReady ? (
          <LiquidGlassWebGLCanvas
            width={stageSize.w}
            height={stageSize.h}
            layout={layout}
            blurPx={optics.blurPx}
            pointerX={pointer.x}
            pointerY={pointer.y}
            pointerActive={pointer.active}
            expanded={expanded}
            glowEnabled={glowEnabled}
            selectedOrbIndex={selectedOrbIndex}
            onWebGlUnavailable={() => setWebglReady(false)}
          />
        ) : (
          /* Graceful CSS fallback if WebGL is unavailable on device */
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 52%, rgba(244,178,198,0.65) 0%, rgba(103,142,192,0.5) 44%, #1e3150 100%)',
            }}
          />
        )}

        {/* Overlaid crisp UI glyphs aligned pixel-exact to the WebGL SDF capsule & orbs */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px)`,
            transition: pointer.active
              ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          {/* Left glowing microphone glyph */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              left: `${layout.micCenterX}px`,
              top: `${layout.micCenterY}px`,
            }}
          >
            <Mic
              className="w-5 h-5 drop-shadow-[0_2px_8px_rgba(249,115,22,0.85)]"
              style={{ color: glowEnabled ? '#fff4ed' : '#ffffff' }}
              aria-hidden="true"
            />
          </div>

          {/* Center crisp tabular blur readout ("00:12" styling) */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              left: `${layout.readoutCenterX}px`,
              top: `${layout.readoutCenterY}px`,
            }}
          >
            <span className="text-[22px] sm:text-[26px] font-medium tracking-tight font-mono tabular-nums text-white drop-shadow-[0_2px_10px_rgba(8,18,40,0.52)] leading-none">
              {String(optics.blurPx).padStart(2, '0')}px
            </span>
          </div>

          {/* Right nested macro-lens Stop button (hits directly over the WebGL spherical lens orb) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            aria-label={expanded ? 'Fusionar orbes acuáticos' : 'Desplegar orbes acuáticos'}
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center bg-transparent border-0 shadow-none hover:scale-105 active:scale-95 transition-transform"
            style={{
              left: `${layout.stopOrbCenterX}px`,
              top: `${layout.stopOrbCenterY}px`,
              width: `${layout.stopOrbRadius * 2}px`,
              height: `${layout.stopOrbRadius * 2}px`,
              background: 'transparent',
              boxShadow: 'none',
            }}
          >
            <Square
              className="w-4 h-4 fill-white text-white rounded-[3px] drop-shadow-[0_1px_5px_rgba(0,0,0,0.45)]"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Overlaid interactive hit targets for the WebGL metaball aquatic bottom orbs */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Anchor toggle orb */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            aria-label={expanded ? 'Contraer órbita acuática' : 'Expandir órbita acuática'}
            aria-expanded={expanded}
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-white bg-transparent border-0 shadow-none hover:scale-105 active:scale-95 transition-transform"
            style={{
              left: `${layout.aquaAnchorX}px`,
              top: `${layout.aquaCenterY}px`,
              width: `${layout.aquaRadius * 2}px`,
              height: `${layout.aquaRadius * 2}px`,
              background: 'transparent',
              boxShadow: 'none',
            }}
          >
            {expanded ? <X className="w-4 h-4 stroke-[2]" /> : <Plus className="w-4 h-4 stroke-[2]" />}
          </button>

          {PREVIEW_BEADS.map((bead, idx) => {
            const Icon = bead.icon;
            const isSelected = selectedBead === bead.id;
            const restX = layout.aquaAnchorX + (idx + 1) * layout.aquaSpacing;
            const shiftX = expanded ? 0 : -(idx + 1) * layout.aquaSpacing;
            return (
              <button
                key={bead.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBead(bead.id);
                }}
                tabIndex={expanded ? 0 : -1}
                aria-label={bead.label}
                title={bead.label}
                className="pointer-events-auto absolute rounded-full flex items-center justify-center bg-transparent border-0 shadow-none transition-[opacity,transform] duration-300 ease-out"
                style={{
                  left: `${restX}px`,
                  top: `${layout.aquaCenterY}px`,
                  width: `${layout.aquaRadius * 2}px`,
                  height: `${layout.aquaRadius * 2}px`,
                  transform: `translate(-50%, -50%) translateX(${shiftX}px) scale(${expanded ? 1 : 0.6})`,
                  opacity: expanded ? (isSelected ? 1 : 0.85) : 0,
                  pointerEvents: expanded ? 'auto' : 'none',
                  background: 'transparent',
                  boxShadow: 'none',
                  color: '#ffffff',
                }}
              >
                <Icon className="w-4 h-4 stroke-[1.9] drop-shadow-[0_1px_4px_rgba(6,16,38,0.5)]" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
