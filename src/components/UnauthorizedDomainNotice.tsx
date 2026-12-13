import React, { useState } from 'react';
import { Check, Copy, ExternalLink, ShieldAlert, X } from 'lucide-react';
import { FIREBASE_AUTH_SETTINGS_URL } from '../utils/firebaseClient';

interface UnauthorizedDomainNoticeProps {
  domain: string;
  onDismiss?: () => void;
  extraAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
}

export const UnauthorizedDomainNotice: React.FC<UnauthorizedDomainNoticeProps> = ({
  domain,
  onDismiss,
  extraAction,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-amber-950/60 border border-amber-500/45 text-amber-100 rounded-2xl p-3.5 text-xs space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <div className="font-bold text-amber-200">
              Dominio pendiente de autorizar en Firebase Authentication
            </div>
            <p className="text-[11px] text-amber-100/90 leading-relaxed">
              Para iniciar sesión con Google desde esta dirección, agrega este dominio en{' '}
              <span className="font-semibold">
                Firebase Console → Authentication → Settings → Authorized domains
              </span>
              :
            </p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-lg hover:bg-white/10 text-amber-200 shrink-0"
            title="Cerrar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <code className="px-2.5 py-1.5 rounded-xl bg-black/45 border border-amber-500/30 text-[11px] font-mono text-amber-200 break-all flex-1 min-w-[180px]">
          {domain}
        </code>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 font-semibold text-[11px] inline-flex items-center gap-1 shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copiado' : 'Copiar dominio'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <a
          href={FIREBASE_AUTH_SETTINGS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-bold text-[11px] inline-flex items-center gap-1.5"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Abrir Authorized domains en Firebase
        </a>
        {extraAction && (
          <button
            type="button"
            disabled={extraAction.disabled}
            onClick={extraAction.onClick}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-amber-100 font-semibold text-[11px] disabled:opacity-50"
          >
            {extraAction.label}
          </button>
        )}
      </div>
    </div>
  );
};
