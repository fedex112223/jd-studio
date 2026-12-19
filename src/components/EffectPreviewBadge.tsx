import React from 'react';

export type EffectPreviewId =
  | 'outerGlow'
  | 'electricAura'
  | 'fireAura'
  | 'kaiokenAura'
  | 'roseFlameAura'
  | 'ultraInstinctAura'
  | 'innerGlow'
  | 'dropShadow'
  | 'perspectiveShadow'
  | 'outline'
  | 'bevelEmboss'
  | 'gradientOverlay'
  | 'bloom'
  | 'starSparkle'
  | 'motionBlur'
  | 'radialSpeed'
  | 'glitchScan'
  | 'crtRetro'
  | 'chromatic'
  | 'halftone'
  | 'posterize'
  | 'duotone'
  | 'sketchContour'
  | 'vortexSwirl'
  | 'waveDistort'
  | 'heatWave'
  | 'frostedGlass'
  | 'blur'
  | 'pixelate'
  | 'glitchRgbBlocks'
  | 'prismRefraction'
  | 'mirrorEcho'
  | 'neonEdgeTrace'
  | 'vignetteDramatic'
  | 'filmGrainCinema'
  | 'sepiaVintage'
  | 'thermalVision'
  | 'negativeInvert'
  | 'rainStreaks'
  | 'snowfallSoft'
  | 'godRays'
  | 'watercolorEdge'
  | 'goldFoil'
  | 'kaleidoMirror'
  | 'atmosphereFilter';

interface EffectPreviewBadgeProps {
  effectId: EffectPreviewId;
  active?: boolean;
}

/**
 * Miniature animated visual preview badge showing how each layer effect looks in motion.
 * Uses GPU-composited transform/opacity/filter CSS keyframes only.
 */
export const EffectPreviewBadge: React.FC<EffectPreviewBadgeProps> = React.memo(
  ({ effectId, active = false }) => {
    const renderVisual = () => {
      switch (effectId) {
        case 'atmosphereFilter':
          return (
            <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-indigo-950 via-sky-900 to-amber-500/40">
              <div className="fx-anim-atmo-sun w-3.5 h-3.5 rounded-full bg-amber-200 shadow-[0_0_10px_#fde68a]" />
              <div className="absolute bottom-0 inset-x-0 h-2.5 bg-slate-950/70 rounded-t-full" />
            </div>
          );
        case 'outerGlow':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <div className="fx-anim-pulse-glow w-4.5 h-4.5 rounded-full bg-sky-300 shadow-[0_0_12px_4px_rgba(56,189,248,0.85)]" />
            </div>
          );
        case 'electricAura':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <svg viewBox="0 0 44 32" className="w-full h-full fx-anim-electric">
                <path
                  d="M23 3 L16 15 H22 L19 29 L29 14 H23 Z"
                  fill="#e0f2fe"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path d="M9 9 L13 13 L10 17" fill="none" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M34 11 L30 16 L34 22" fill="none" stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
          );
        case 'fireAura':
          return (
            <div className="relative w-full h-full flex items-end justify-center bg-gradient-to-t from-orange-950/90 to-slate-950 pb-0.5 overflow-hidden">
              <div className="fx-anim-flame w-4 h-5 rounded-t-full rounded-b-md bg-gradient-to-t from-red-600 via-orange-400 to-yellow-200 shadow-[0_0_10px_#f97316]" />
              <div className="fx-anim-flame-delay -ml-2 w-2.5 h-3.5 rounded-t-full bg-gradient-to-t from-orange-500 to-yellow-100 opacity-90" />
            </div>
          );
        case 'kaiokenAura':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
              <div className="fx-anim-kaioken absolute w-7 h-7 rounded-full bg-red-600/80 blur-[3px]" />
              <div className="fx-anim-pulse-glow relative w-4 h-5 rounded-full bg-gradient-to-t from-red-500 via-fuchsia-500 to-white border border-rose-200/80" />
            </div>
          );
        case 'roseFlameAura':
          return (
            <div className="relative w-full h-full flex items-end justify-center bg-gradient-to-t from-fuchsia-950 to-slate-950 pb-0.5 overflow-hidden">
              <div className="fx-anim-flame w-5 h-5 rounded-t-full bg-gradient-to-t from-purple-900 via-fuchsia-500 to-pink-200 shadow-[0_0_10px_#e879f9]" />
            </div>
          );
        case 'ultraInstinctAura':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
              <div className="fx-anim-aura-spin absolute w-8 h-8 rounded-full border-2 border-dashed border-sky-300/70" />
              <div className="w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_#bae6fd,0_0_16px_#a855f7]" />
            </div>
          );
        case 'innerGlow':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <div className="fx-anim-inner-glow w-6 h-5 rounded-lg bg-slate-900 border border-pink-300/70 shadow-[inset_0_0_8px_2px_rgba(244,114,182,0.9)]" />
            </div>
          );
        case 'dropShadow':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-800/85">
              <div className="fx-anim-float-shadow-bg absolute w-5 h-4 rounded-md bg-black/75 translate-x-1.5 translate-y-1.5 blur-[1.5px]" />
              <div className="fx-anim-float-obj relative w-5 h-4 rounded-md bg-neutral-100 border border-white/60" />
            </div>
          );
        case 'perspectiveShadow':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-800/85 overflow-hidden">
              <div className="fx-anim-persp-shadow absolute bottom-1 w-6 h-2.5 bg-black/65 blur-[1px] origin-bottom skew-x-[40deg]" />
              <div className="relative -top-1 w-3.5 h-4.5 rounded-t-full bg-neutral-100" />
            </div>
          );
        case 'outline':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
              <div className="fx-anim-outline w-5 h-4.5 rounded-md bg-sky-400 border-[2.5px] border-white" />
            </div>
          );
        case 'bevelEmboss':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
              <div className="fx-anim-bevel w-6 h-4.5 rounded-md bg-gradient-to-br from-slate-200 via-slate-500 to-slate-900 border border-white/40 shadow-[inset_1px_1px_0_rgba(255,255,255,0.9),inset_-1px_-1px_0_rgba(0,0,0,0.8)]" />
            </div>
          );
        case 'gradientOverlay':
          return (
            <div className="relative w-full h-full bg-gradient-to-r from-sky-500 via-fuchsia-500 to-amber-400 fx-anim-pan-gradient bg-[length:200%_100%]" />
          );
        case 'bloom':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <div className="fx-anim-bloom w-4 h-4 rounded-full bg-white shadow-[0_0_12px_5px_rgba(34,211,238,0.85)]" />
            </div>
          );
        case 'starSparkle':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <svg viewBox="0 0 44 32" className="w-full h-full">
                <path
                  d="M22 4 L24 13 L33 15 L24 17 L22 26 L20 17 L11 15 L20 13 Z"
                  fill="#fef08a"
                  className="fx-anim-twinkle origin-center"
                />
                <path
                  d="M9 6 L10 9 L13 10 L10 11 L9 14 L8 11 L5 10 L8 9 Z"
                  fill="#bae6fd"
                  className="fx-anim-twinkle-delay origin-center"
                />
              </svg>
            </div>
          );
        case 'motionBlur':
          return (
            <div className="relative w-full h-full flex items-center bg-slate-950 overflow-hidden px-1">
              <div className="fx-anim-dash flex items-center">
                <div className="w-4 h-2.5 rounded-full bg-sky-400/25 -mr-2" />
                <div className="w-4 h-3 rounded-full bg-sky-300/50 -mr-2" />
                <div className="w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_6px_#7dd3fc]" />
              </div>
            </div>
          );
        case 'radialSpeed':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
              <svg viewBox="0 0 44 32" className="w-full h-full fx-anim-speed-zoom">
                <line x1="2" y1="2" x2="16" y2="12" stroke="#f8fafc" strokeWidth="1.3" />
                <line x1="42" y1="2" x2="28" y2="12" stroke="#f8fafc" strokeWidth="1.3" />
                <line x1="2" y1="30" x2="16" y2="20" stroke="#f8fafc" strokeWidth="1.3" />
                <line x1="42" y1="30" x2="28" y2="20" stroke="#f8fafc" strokeWidth="1.3" />
                <line x1="22" y1="0" x2="22" y2="9" stroke="#cbd5e1" strokeWidth="1.1" />
                <line x1="22" y1="32" x2="22" y2="23" stroke="#cbd5e1" strokeWidth="1.1" />
              </svg>
            </div>
          );
        case 'glitchScan':
          return (
            <div className="relative w-full h-full flex flex-col justify-center gap-0.5 bg-slate-950 overflow-hidden px-1">
              <div className="h-1.5 w-6 rounded-sm bg-cyan-400 fx-anim-glitch-a" />
              <div className="h-1.5 w-7 rounded-sm bg-white ml-1" />
              <div className="h-1.5 w-5 rounded-sm bg-fuchsia-500 fx-anim-glitch-b" />
            </div>
          );
        case 'crtRetro':
          return (
            <div className="relative w-full h-full bg-slate-950 overflow-hidden border border-emerald-400/35">
              <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(16,185,129,0.22)_0px,rgba(16,185,129,0.22)_1px,transparent_1px,transparent_3px)]" />
              <div className="fx-anim-scanline absolute inset-x-0 h-2 bg-gradient-to-b from-transparent via-emerald-300/65 to-transparent" />
            </div>
          );
        case 'chromatic':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <div className="fx-anim-rgb-l absolute w-4 h-4 rounded-full bg-rose-500/80 mix-blend-screen" />
              <div className="relative w-4 h-4 rounded-full bg-emerald-400/75 mix-blend-screen" />
              <div className="fx-anim-rgb-r absolute w-4 h-4 rounded-full bg-cyan-400/80 mix-blend-screen" />
            </div>
          );
        case 'halftone':
          return (
            <div className="relative w-full h-full bg-amber-300 overflow-hidden flex items-center justify-center">
              <div className="fx-anim-halftone w-full h-full bg-[radial-gradient(#0f172a_1.5px,transparent_1.5px)] [background-size:6px_6px]" />
            </div>
          );
        case 'posterize':
          return (
            <div className="relative w-full h-full flex flex-col">
              <div className="flex-1 bg-slate-900" />
              <div className="flex-1 bg-sky-600 fx-anim-band-shift" />
              <div className="flex-1 bg-sky-300" />
              <div className="flex-1 bg-amber-200" />
            </div>
          );
        case 'duotone':
          return (
            <div className="relative w-full h-full flex overflow-hidden">
              <div className="flex-1 bg-indigo-700" />
              <div className="flex-1 bg-rose-500" />
              <div className="fx-anim-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            </div>
          );
        case 'sketchContour':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-neutral-100">
              <svg viewBox="0 0 44 32" className="w-full h-full fx-anim-sketch">
                <path
                  d="M11 22 C13 8, 25 6, 33 14 C31 24, 18 27, 11 22 Z"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path d="M16 14 L26 20 M19 10 L29 17" stroke="#334155" strokeWidth="1" />
              </svg>
            </div>
          );
        case 'vortexSwirl':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <svg viewBox="0 0 32 32" className="w-6 h-6 fx-anim-spin">
                <path
                  d="M16 16 m-1 0 a1 1 0 1 0 2 0 a3 3 0 1 0 -6 0 a5.5 5.5 0 1 0 11 0 a8 8 0 1 0 -16 0"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          );
        case 'waveDistort':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-sky-950 overflow-hidden">
              <svg viewBox="0 0 60 32" className="w-16 h-full fx-anim-wave">
                <path d="M0 10 Q10 4 20 10 T40 10 T60 10" fill="none" stroke="#7dd3fc" strokeWidth="2" />
                <path d="M0 18 Q10 12 20 18 T40 18 T60 18" fill="none" stroke="#38bdf8" strokeWidth="2" />
                <path d="M0 26 Q10 20 20 26 T40 26 T60 26" fill="none" stroke="#bae6fd" strokeWidth="1.5" />
              </svg>
            </div>
          );
        case 'heatWave':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-t from-orange-950 to-slate-950 overflow-hidden">
              <svg viewBox="0 0 44 32" className="w-full h-full fx-anim-heat-rise">
                <path d="M12 30 Q9 22 13 15 T12 2" fill="none" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
                <path d="M22 30 Q26 22 21 15 T22 2" fill="none" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
                <path d="M32 30 Q29 22 33 15 T32 2" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
          );
        case 'frostedGlass':
          return (
            <div className="relative w-full h-full bg-gradient-to-br from-sky-200/70 via-cyan-100/40 to-blue-400/50 overflow-hidden">
              <div className="fx-anim-shimmer absolute inset-0 bg-gradient-to-tr from-transparent via-white/70 to-transparent" />
              <div className="absolute inset-1 rounded-sm border border-white/60" />
            </div>
          );
        case 'blur':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <div className="fx-anim-blur-breathe w-4.5 h-4.5 rounded-full bg-sky-300" />
            </div>
          );
        case 'pixelate':
          return (
            <div className="relative w-full h-full grid grid-cols-4 grid-rows-3 bg-slate-950">
              <div className="bg-sky-500" />
              <div className="bg-sky-400 fx-anim-twinkle" />
              <div className="bg-indigo-500" />
              <div className="bg-fuchsia-500" />
              <div className="bg-emerald-400 fx-anim-twinkle-delay" />
              <div className="bg-amber-300" />
              <div className="bg-sky-300" />
              <div className="bg-slate-800" />
              <div className="bg-slate-900" />
              <div className="bg-rose-500" />
              <div className="bg-emerald-500 fx-anim-twinkle" />
              <div className="bg-cyan-400" />
            </div>
          );
        case 'glitchRgbBlocks':
          return (
            <div className="relative w-full h-full bg-slate-950 overflow-hidden">
              <div className="fx-anim-glitch-a absolute top-1 left-1 w-4 h-2 bg-rose-500" />
              <div className="fx-anim-glitch-b absolute bottom-1 right-1 w-5 h-2.5 bg-cyan-400" />
              <div className="absolute top-3 left-3 w-4 h-2 bg-lime-400/80" />
            </div>
          );
        case 'prismRefraction':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
              <div className="fx-anim-spin w-6 h-6 bg-[conic-gradient(from_0deg,#ef4444,#f59e0b,#22c55e,#38bdf8,#a855f7,#ef4444)] rounded-full opacity-90 blur-[1px]" />
              <div className="absolute w-2.5 h-2.5 bg-white rotate-45 shadow" />
            </div>
          );
        case 'mirrorEcho':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
              <div className="fx-anim-echo-a absolute w-3.5 h-4 rounded-sm bg-sky-400/35" />
              <div className="fx-anim-echo-b absolute w-3.5 h-4 rounded-sm bg-sky-300/60" />
              <div className="relative w-3.5 h-4 rounded-sm bg-white" />
            </div>
          );
        case 'neonEdgeTrace':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <svg viewBox="0 0 44 32" className="w-full h-full">
                <rect
                  x="9"
                  y="7"
                  width="26"
                  height="18"
                  rx="5"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.2"
                  strokeDasharray="16 12"
                  className="fx-anim-marching-dash"
                />
              </svg>
            </div>
          );
        case 'vignetteDramatic':
          return (
            <div className="relative w-full h-full bg-amber-100/90 overflow-hidden">
              <div className="fx-anim-vignette absolute inset-0 bg-[radial-gradient(circle,transparent_28%,#020617_90%)]" />
            </div>
          );
        case 'filmGrainCinema':
          return (
            <div className="relative w-full h-full bg-neutral-700 overflow-hidden">
              <div className="fx-anim-grain absolute -inset-2 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:4px_4px] opacity-45" />
            </div>
          );
        case 'sepiaVintage':
          return (
            <div className="relative w-full h-full bg-gradient-to-br from-amber-200 via-amber-600 to-stone-900 overflow-hidden">
              <div className="fx-anim-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-amber-100/35 to-transparent" />
            </div>
          );
        case 'thermalVision':
          return (
            <div className="relative w-full h-full bg-gradient-to-r from-blue-900 via-fuchsia-600 via-red-500 to-yellow-300 fx-anim-pan-gradient bg-[length:200%_100%]" />
          );
        case 'negativeInvert':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950 fx-anim-invert">
              <div className="w-4 h-4 rounded-full bg-white border-2 border-black" />
            </div>
          );
        case 'rainStreaks':
          return (
            <div className="relative w-full h-full bg-slate-950 overflow-hidden">
              <div className="fx-anim-rain absolute inset-0 flex justify-around">
                <span className="w-0.5 h-3.5 bg-sky-300/80 rotate-12 rounded-full" />
                <span className="w-0.5 h-4 bg-cyan-200/75 rotate-12 rounded-full mt-2" />
                <span className="w-0.5 h-3 bg-sky-400/80 rotate-12 rounded-full" />
              </div>
            </div>
          );
        case 'snowfallSoft':
          return (
            <div className="relative w-full h-full bg-slate-900 overflow-hidden">
              <div className="fx-anim-snow absolute inset-0 flex justify-around items-start">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                <span className="w-1 h-1 rounded-full bg-sky-100 mt-3" />
                <span className="w-1.5 h-1.5 rounded-full bg-white/90 mt-1" />
              </div>
            </div>
          );
        case 'godRays':
          return (
            <div className="relative w-full h-full bg-slate-950 overflow-hidden">
              <div className="fx-anim-rays absolute -top-3 -left-1 w-14 h-12 bg-[repeating-linear-gradient(120deg,rgba(254,240,138,0.65)_0px,rgba(254,240,138,0.65)_4px,transparent_4px,transparent_9px)]" />
            </div>
          );
        case 'watercolorEdge':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-neutral-100">
              <div className="fx-anim-pulse-glow w-5 h-4.5 rounded-full bg-gradient-to-tr from-sky-400 via-teal-300 to-indigo-300 blur-[1.2px] border border-sky-600/40" />
            </div>
          );
        case 'goldFoil':
          return (
            <div className="relative w-full h-full bg-gradient-to-br from-amber-500 via-yellow-200 to-amber-700 overflow-hidden">
              <div className="fx-anim-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
            </div>
          );
        case 'kaleidoMirror':
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
              <svg viewBox="0 0 32 32" className="w-6 h-6 fx-anim-spin">
                <polygon points="16,3 27,16 16,29 5,16" fill="none" stroke="#a78bfa" strokeWidth="1.6" />
                <polygon points="3,16 16,5 29,16 16,27" fill="none" stroke="#38bdf8" strokeWidth="1.2" opacity="0.85" />
                <circle cx="16" cy="16" r="2.2" fill="#f472b6" />
              </svg>
            </div>
          );
        default:
          return (
            <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
              <div className="w-3.5 h-3.5 rounded-full bg-sky-300" />
            </div>
          );
      }
    };

    return (
      <div
        aria-hidden="true"
        className={`relative w-11 h-8 rounded-lg overflow-hidden shrink-0 border transition-all ${
          active
            ? 'border-emerald-300/80 shadow-[0_0_10px_rgba(52,211,153,0.35)]'
            : 'border-white/15'
        }`}
      >
        {renderVisual()}
      </div>
    );
  }
);
