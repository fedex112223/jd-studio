import React, { useState } from 'react';
import { Check, Gift, KeyRound, Loader2, Sparkles } from 'lucide-react';
import { useFirebaseAuthState } from '../utils/firebaseClient';
import { claimThemeToken, ClaimThemeTokenResult } from '../utils/themeTokens';
import { setStoredUiFont } from '../utils/uiFont';
import { setStoredUiGlassMode } from '../utils/uiGlassTheme';
import { UnlockableFontId } from '../utils/unlockableFonts';

interface RedeemThemeTokenBoxProps {
  compact?: boolean;
  autoApplyFontToUi?: boolean;
  onClaimed?: (result: ClaimThemeTokenResult) => void;
  onFontClaimed?: (fontId: UnlockableFontId) => void;
}

export const RedeemThemeTokenBox: React.FC<RedeemThemeTokenBoxProps> = ({
  compact = false,
  autoApplyFontToUi = true,
  onClaimed,
  onFontClaimed,
}) => {
  const { user } = useFirebaseAuthState();
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim() || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const result = await claimThemeToken(codeInput, user);
      setStatus({ ok: result.ok, message: result.message });
      if (result.ok) {
        if (result.rewardKind === 'font' && result.fontId) {
          if (autoApplyFontToUi) {
            setStoredUiFont(result.fontId);
          }
          setCodeInput('');
          onFontClaimed?.(result.fontId);
        } else if (result.themeId) {
          setStoredUiGlassMode(result.themeId);
          setCodeInput('');
        }
        onClaimed?.(result);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-amber-400/35 bg-black/35 ${
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-white truncate">
              Reclamar Token (Tema o Fuente)
            </h4>
            <p className="text-[10px] text-neutral-300/80 truncate">
              Canjea un código del creador para aplicar un tema o fuente exclusiva a tu UI y Estudio
            </p>
          </div>
        </div>
        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
      </div>

      <form onSubmit={handleClaim} className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <KeyRound className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Ej. CODIGO-SORPRESA"
            maxLength={40}
            className="w-full bg-neutral-950 border border-neutral-700 focus:border-amber-400 rounded-xl pl-8 pr-3 py-2 text-xs font-mono font-bold tracking-wider text-white placeholder:text-neutral-500 outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={busy || !codeInput.trim()}
          className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-neutral-950 text-xs font-bold flex items-center gap-1.5 shrink-0 studio-interactive"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          <span>{busy ? 'Canjeando...' : 'Reclamar'}</span>
        </button>
      </form>

      {status && (
        <div
          className={`text-[11px] px-3 py-2 rounded-xl border ${
            status.ok
              ? 'bg-emerald-950/75 border-emerald-500/45 text-emerald-200'
              : 'bg-rose-950/75 border-rose-500/45 text-rose-200'
          }`}
        >
          {status.message}
        </div>
      )}
    </div>
  );
};
