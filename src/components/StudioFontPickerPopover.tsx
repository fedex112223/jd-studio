import React, { useEffect, useMemo, useState } from 'react';
import { Check, Crown, Gift, Search, Sparkles, Type, X } from 'lucide-react';
import { useFirebaseAuthState } from '../utils/firebaseClient';
import { useUnlockedFonts } from '../utils/themeTokens';
import { getUiFontLabel, useUiFont } from '../utils/uiFont';
import {
  BASE_TEXT_FONTS,
  CREATOR_UNLOCKABLE_FONTS,
  ensureStudioFontLoaded,
  getStudioFontCssFamily,
  StudioTextFontId,
  UNLOCKABLE_FONT_CATEGORIES,
  UnlockableFontCategory,
  UnlockableFontId,
} from '../utils/unlockableFonts';
import { RedeemThemeTokenBox } from './RedeemThemeTokenBox';

interface StudioFontPickerPopoverProps {
  open: boolean;
  selectedFont: StudioTextFontId;
  onSelectFont: (fontId: StudioTextFontId) => void;
  onFontLoaded?: () => void;
  onClose: () => void;
}

export const StudioFontPickerPopover: React.FC<StudioFontPickerPopoverProps> = ({
  open,
  selectedFont,
  onSelectFont,
  onFontLoaded,
  onClose,
}) => {
  const { user } = useFirebaseAuthState();
  const { unlockedFontIds, creatorMode, isFontUnlocked } = useUnlockedFonts(user);
  const [uiFont, setUiFont] = useUiFont();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | UnlockableFontCategory>('all');
  const [showRedeemBox, setShowRedeemBox] = useState(false);

  const accessibleFonts = useMemo(
    () => CREATOR_UNLOCKABLE_FONTS.filter((f) => isFontUnlocked(f.id)),
    [isFontUnlocked]
  );

  const filteredAccessibleFonts = useMemo(() => {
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
    if (!open) return;
    let active = true;
    const toLoad = filteredAccessibleFonts.slice(0, 32);
    Promise.all(toLoad.map((f) => ensureStudioFontLoaded(f.id, 24))).then(() => {
      if (active) onFontLoaded?.();
    });
    return () => {
      active = false;
    };
  }, [open, filteredAccessibleFonts, onFontLoaded]);

  if (!open) return null;

  const handlePick = (fontId: StudioTextFontId) => {
    onSelectFont(fontId);
    void ensureStudioFontLoaded(fontId, 36).then(() => {
      onFontLoaded?.();
    });
    onClose();
  };

  const handleFontClaimed = (fontId: UnlockableFontId) => {
    onSelectFont(fontId);
    void ensureStudioFontLoaded(fontId, 36).then(() => {
      onFontLoaded?.();
    });
    setShowRedeemBox(false);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute top-16 left-1/2 -translate-x-1/2 w-[min(640px,95vw)] max-h-[68vh] frosted-matte bg-neutral-950/95 border border-white/20 rounded-2xl shadow-2xl z-40 flex flex-col overflow-hidden"
      role="dialog"
      aria-label="Selector de fuentes de texto"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-violet-500/20 border border-violet-400/45 text-violet-200 flex items-center justify-center shrink-0">
            <Type className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>Fuentes de Texto</span>
              <span className="px-1.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-[10px] font-mono text-violet-200">
                4 base + {creatorMode ? CREATOR_UNLOCKABLE_FONTS.length : unlockedFontIds.length}/
                {CREATOR_UNLOCKABLE_FONTS.length}
              </span>
              {creatorMode && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/45 text-[9px] font-bold text-amber-200 inline-flex items-center gap-0.5">
                  <Crown className="w-2.5 h-2.5" />
                  Creador
                </span>
              )}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowRedeemBox((prev) => !prev)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 border transition-colors ${
              showRedeemBox
                ? 'bg-amber-400 border-amber-200 text-neutral-950'
                : 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/45 text-amber-200'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Canjear token</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de fuentes"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-3 touch-scroll-y flex-1 min-h-0">
        {showRedeemBox && (
          <RedeemThemeTokenBox
            compact
            autoApplyFontToUi={false}
            onFontClaimed={handleFontClaimed}
          />
        )}

        {/* Base Fonts (4) */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Fuentes Base (4)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {BASE_TEXT_FONTS.map((font) => {
              const active = selectedFont === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => handlePick(font.id)}
                  className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-0.5 ${
                    active
                      ? 'bg-white/15 border-white/55 text-white shadow'
                      : 'bg-black/35 border-white/10 text-neutral-300 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold truncate">{font.label}</span>
                    {active && <Check className="w-3 h-3 text-emerald-300 shrink-0" />}
                  </div>
                  <span
                    className="text-sm text-white truncate"
                    style={{ fontFamily: `${font.cssFamily}, ${font.fallbackStack}` }}
                  >
                    {font.sampleText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Redeemable Fonts */}
        <div className="space-y-2 pt-1 border-t border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Fuentes Canjeables ({accessibleFonts.length}/{CREATOR_UNLOCKABLE_FONTS.length})
            </span>
          </div>

          {accessibleFonts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-3 text-center space-y-1.5">
              <p className="text-[11px] text-neutral-300">
                Aún no tienes fuentes exclusivas desbloqueadas ({CREATOR_UNLOCKABLE_FONTS.length} disponibles por token del creador).
              </p>
              <button
                type="button"
                onClick={() => setShowRedeemBox(true)}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Tengo un código</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar fuente (Bangers, Pixel, Script, Terror...)"
                    className="w-full bg-neutral-950 border border-white/15 focus:border-violet-400 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-neutral-500 outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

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

              {filteredAccessibleFonts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-3 text-center text-[11px] text-neutral-400">
                  Ninguna fuente coincide con esa búsqueda.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredAccessibleFonts.map((font) => {
                    const active = selectedFont === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => handlePick(font.id)}
                        className={`p-2 rounded-xl border text-left transition-all space-y-1 ${
                          active
                            ? 'bg-violet-500/25 border-violet-300/80 text-white shadow'
                            : 'bg-black/35 border-white/10 text-neutral-200 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold truncate flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: font.accentHex }}
                            />
                            {font.label}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[9px] text-violet-200/85">{font.category}</span>
                            {active && <Check className="w-3.5 h-3.5 text-emerald-300" />}
                          </div>
                        </div>
                        <div
                          className="text-base text-white px-2 py-1 rounded-lg bg-neutral-950/85 border border-white/10 truncate"
                          style={{ fontFamily: getStudioFontCssFamily(font.id) }}
                        >
                          {font.sampleText}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer quick action: apply active font to the app UI */}
      <div className="px-3.5 py-2 border-t border-white/10 bg-black/35 flex items-center justify-between gap-2 shrink-0">
        <span className="text-[10px] text-neutral-300 truncate">
          UI actual: <strong className="text-white">{getUiFontLabel(uiFont)}</strong>
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {uiFont !== 'default' && (
            <button
              type="button"
              onClick={() => setUiFont('default')}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-neutral-200"
            >
              UI original
            </button>
          )}
          {(() => {
            const targetChoice = selectedFont === 'sans' ? 'default' : selectedFont;
            const alreadyApplied =
              targetChoice === 'default'
                ? uiFont === 'default' || uiFont === 'sans'
                : uiFont === targetChoice;
            if (targetChoice === 'default' && alreadyApplied) return null;
            return (
              <button
                type="button"
                onClick={() => setUiFont(alreadyApplied ? 'default' : targetChoice)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                  alreadyApplied
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-violet-500/25 hover:bg-violet-500/40 border-violet-400/55 text-violet-100'
                }`}
              >
                {alreadyApplied ? 'Aplicada en UI' : 'Aplicar selección a UI'}
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
