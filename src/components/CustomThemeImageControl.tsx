import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Maximize2, Minimize2, Trash2 } from 'lucide-react';
import {
  DEFAULT_CUSTOM_THEME_BG,
  processCustomBackgroundImage,
  useCustomThemeBackground,
} from '../utils/uiGlassTheme';

interface CustomThemeImageControlProps {
  compact?: boolean;
  onImageApplied?: () => void;
}

export const CustomThemeImageControl: React.FC<CustomThemeImageControlProps> = ({
  compact = false,
  onImageApplied,
}) => {
  const [config, updateConfig] = useCustomThemeBackground();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const dataUrl = await processCustomBackgroundImage(file);
      updateConfig({ dataUrl });
      onImageApplied?.();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo cargar la imagen personalizada.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-sky-400/35 bg-black/35 ${
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Imagen de fondo personalizada</span>
          </h4>
          <p className="text-[11px] text-neutral-300/80 mt-0.5">
            Carga una imagen desde tu dispositivo para usarla como fondo en el inicio y el estudio.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-neutral-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 studio-interactive whitespace-nowrap"
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" />
            )}
            <span>{config.dataUrl ? 'Cambiar' : 'Cargar imagen'}</span>
          </button>

          {config.dataUrl && (
            <button
              type="button"
              onClick={() => updateConfig({ dataUrl: '' })}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/25 border border-white/15 text-neutral-200 hover:text-rose-200 studio-interactive"
              title="Quitar imagen personalizada"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="text-[11px] px-3 py-2 rounded-xl border border-rose-500/45 bg-rose-950/70 text-rose-200">
          {errorMsg}
        </div>
      )}

      {config.dataUrl ? (
        <div className="space-y-2.5 pt-1">
          <div className="relative h-20 rounded-xl overflow-hidden border border-white/15 bg-neutral-950">
            <img
              src={config.dataUrl}
              alt="Vista previa de fondo personalizado"
              className="w-full h-full object-cover"
              style={{
                opacity: config.opacity,
                filter: config.blurPx > 0 ? `blur(${Math.min(10, config.blurPx)}px)` : 'none',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ backgroundColor: `rgba(5, 8, 16, ${config.dim})` }}
            />
            <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-white/90 drop-shadow">
                Fondo activo
              </span>
              <button
                type="button"
                onClick={() =>
                  updateConfig({ fit: config.fit === 'cover' ? 'contain' : 'cover' })
                }
                className="px-2 py-0.5 rounded-md bg-black/55 hover:bg-black/75 border border-white/20 text-[10px] font-semibold text-white flex items-center gap-1"
              >
                {config.fit === 'cover' ? (
                  <>
                    <Maximize2 className="w-3 h-3" />
                    <span>Rellenar</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-3 h-3" />
                    <span>Ajustar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-neutral-300">
                <span>Visibilidad</span>
                <span className="font-mono tabular-nums">{Math.round(config.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={Math.round(config.opacity * 100)}
                onChange={(e) => updateConfig({ opacity: Number(e.target.value) / 100 })}
                className="w-full studio-slider"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-neutral-300">
                <span>Oscurecimiento</span>
                <span className="font-mono tabular-nums">{Math.round(config.dim * 100)}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={85}
                value={Math.round(config.dim * 100)}
                onChange={(e) => updateConfig({ dim: Number(e.target.value) / 100 })}
                className="w-full studio-slider"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-neutral-300">
                <span>Desenfoque fondo</span>
                <span className="font-mono tabular-nums">{config.blurPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                value={config.blurPx}
                onChange={(e) => updateConfig({ blurPx: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </label>
          </div>

          {(config.opacity !== DEFAULT_CUSTOM_THEME_BG.opacity ||
            config.dim !== DEFAULT_CUSTOM_THEME_BG.dim ||
            config.blurPx !== DEFAULT_CUSTOM_THEME_BG.blurPx) && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  updateConfig({
                    opacity: DEFAULT_CUSTOM_THEME_BG.opacity,
                    dim: DEFAULT_CUSTOM_THEME_BG.dim,
                    blurPx: DEFAULT_CUSTOM_THEME_BG.blurPx,
                    fit: DEFAULT_CUSTOM_THEME_BG.fit,
                  })
                }
                className="text-[10px] text-neutral-300 hover:text-white underline"
              >
                Restaurar ajustes de imagen
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full h-16 rounded-xl border border-dashed border-sky-400/35 bg-sky-950/20 hover:bg-sky-950/35 text-xs text-sky-200/90 flex items-center justify-center gap-2 transition-colors studio-interactive"
        >
          <ImagePlus className="w-4 h-4" />
          <span>Toca aquí para elegir una imagen de tu galería</span>
        </button>
      )}
    </div>
  );
};
