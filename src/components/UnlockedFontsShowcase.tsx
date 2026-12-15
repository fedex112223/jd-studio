import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Crown, RotateCcw, Search, Type, X } from 'lucide-react';
import { useFirebaseAuthState } from '../utils/firebaseClient';
import { useUnlockedFonts } from '../utils/themeTokens';
import { getUiFontLabel, useUiFont } from '../utils/uiFont';
import {
  BASE_TEXT_FONTS,
  CREATOR_UNLOCKABLE_FONTS,
  ensureStudioFontLoaded,
  getStudioFontCssFamily,
  UNLOCKABLE_FONT_CATEGORIES,
  UnlockableFontCategory,
} from '../utils/unlockableFonts';

interface UnlockedFontsShowcaseProps {
  defaultExpanded?: boolean;
}

export const UnlockedFontsShowcase: React.FC<UnlockedFontsShowcaseProps> = ({
  defaultExpanded = false,
}) => {
  const { user } = useFirebaseAuthState();
  const { unlockedFontIds, creatorMode, isFontUnlocked } = useUnlockedFonts(user);
  const [uiFont, setUiFont] = useUiFont();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [categoryFilter, setCategoryFilter] = useState<'all' | UnlockableFontCategory>('all');
  const [search, setSearch] = useState('');

  const accessibleFonts = useMemo(
    () => CREATOR_UNLOCKABLE_FONTS.filter((f) => isFontUnlocked(f.id)),
    [isFontUnlocked]
  );

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accessibleFonts.filter((f) => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        f.label.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
      );
    });
  }, [accessibleFonts, categoryFilter, search]);

  useEffect(() => {
    if (!expanded) return;
    filteredFonts.slice(0, 32).forEach((font) => {
      void ensureStudioFontLoaded(font.id, 22);
    });
  }, [expanded, filteredFonts]);

  const activeFontLabel = useMemo(() => getUiFontLabel(uiFont), [uiFont]);

  return (
    <div className="rounded-2xl border border-violet-400/30 bg-black/30 p-3.5 space-y-2.5">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-400/40 text-violet-300 flex items-center justify-center shrink-0">
            <Type className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-1.5 flex-wrap">
              <span>Fuentes para UI y Estudio</span>
              <span className="px-1.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-[10px] font-mono text-violet-200">
                {creatorMode ? CREATOR_UNLOCKABLE_FONTS.length : unlockedFontIds.length}/
                {CREATOR_UNLOCKABLE_FONTS.length}
              </span>
              {uiFont !== 'default' && (
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-[9px] font-bold text-emerald-200 truncate max-w-[140px]">
                  UI: {activeFontLabel}
                </span>
              )}
              {creatorMode && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/45 text-[9px] font-bold text-amber-200 inline-flex items-center gap-0.5">
                  <Crown className="w-2.5 h-2.5" />
                  Creador
                </span>
              )}
            </div>
            <p className="text-[10px] text-neutral-300/80 truncate">
              Toca cualquier fuente para aplicarla a toda la interfaz (UI)
            </p>
          </div>
        </div>
        <span className="p-1.5 rounded-lg bg-white/5 text-neutral-300 shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="pt-2.5 border-t border-white/10 space-y-3">
          {/* Active UI Font status + restore */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-neutral-950/75 border border-white/10">
            <div className="min-w-0">
              <div className="text-[10px] text-neutral-400">Fuente activa en toda la UI</div>
              <div className="text-xs font-bold text-white truncate">{activeFontLabel}</div>
            </div>
            {uiFont !== 'default' && (
              <button
                type="button"
                onClick={() => setUiFont('default')}
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1 shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar original</span>
              </button>
            )}
          </div>

          {/* Base UI fonts (always available) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Fuentes Base para UI
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {BASE_TEXT_FONTS.map((baseFont) => {
                const choiceId = baseFont.id === 'sans' ? 'default' : baseFont.id;
                const isActive =
                  choiceId === 'default'
                    ? uiFont === 'default' || uiFont === 'sans'
                    : uiFont === choiceId;
                return (
                  <button
                    key={baseFont.id}
                    type="button"
                    onClick={() => setUiFont(choiceId)}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center justify-between gap-1.5 ${
                      isActive
                        ? 'bg-violet-500/20 border-violet-300/80 text-white shadow'
                        : 'bg-black/35 border-white/10 text-neutral-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span
                      className="text-[11px] font-bold truncate"
                      style={{ fontFamily: `${baseFont.cssFamily}, ${baseFont.fallbackStack}` }}
                    >
                      {baseFont.id === 'sans' ? 'Original' : baseFont.label}
                    </span>
                    {isActive && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unlockable Fonts */}
          {accessibleFonts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-3 text-center text-[11px] text-neutral-300/80">
              Aún no has reclamado fuentes exclusivas (0/{CREATOR_UNLOCKABLE_FONTS.length}).
              Canjea un token de fuente del creador arriba para aplicar tipografías únicas a la UI y al Estudio.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Fuentes Exclusivas Canjeadas ({accessibleFonts.length})
              </div>

              {accessibleFonts.length > 6 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap shrink-0 ${
                        categoryFilter === 'all'
                          ? 'bg-violet-500/25 border-violet-400/60 text-violet-100'
                          : 'bg-black/30 border-white/10 text-neutral-400 hover:text-white'
                      }`}
                    >
                      Todas ({accessibleFonts.length})
                    </button>
                    {UNLOCKABLE_FONT_CATEGORIES.filter((cat) =>
                      accessibleFonts.some((f) => f.category === cat)
                    ).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap shrink-0 ${
                          categoryFilter === cat
                            ? 'bg-violet-500/25 border-violet-400/60 text-violet-100'
                            : 'bg-black/30 border-white/10 text-neutral-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filtrar fuentes desbloqueadas..."
                      aria-label="Filtrar fuentes desbloqueadas"
                      className="w-full bg-neutral-950/90 border border-white/10 focus:border-violet-400/60 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-neutral-500 outline-none"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label="Limpiar búsqueda de fuentes"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 touch-scroll-y pr-0.5">
                {filteredFonts.map((font) => {
                  const isApplied = uiFont === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => {
                        void ensureStudioFontLoaded(font.id, 22);
                        setUiFont(isApplied ? 'default' : font.id);
                      }}
                      className={`w-full text-left rounded-xl border p-2.5 space-y-1 transition-all studio-interactive ${
                        isApplied
                          ? 'border-violet-300/85 bg-violet-500/20 ring-1 ring-violet-400/50 shadow-lg'
                          : 'border-white/10 bg-black/35 hover:border-violet-400/50 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-white flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: font.accentHex }}
                            />
                            <span className="truncate">{font.label}</span>
                          </div>
                          <div className="text-[9px] font-semibold text-violet-200/80 truncate pl-3.5 mt-0.5">
                            {font.category}
                          </div>
                        </div>
                        {isApplied && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-[9px] font-semibold text-emerald-200 inline-flex items-center gap-0.5 shrink-0">
                            <Check className="w-2.5 h-2.5" />
                            En UI
                          </span>
                        )}
                      </div>
                      <div
                        className="text-base text-white px-2 py-1 rounded-lg bg-neutral-950/80 border border-white/10 truncate"
                        style={{ fontFamily: getStudioFontCssFamily(font.id) }}
                      >
                        {font.sampleText}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

