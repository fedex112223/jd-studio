import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // If already running as an installed standalone PWA, hide the install button
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="h-10 sm:h-11 px-3 sm:px-3.5 bg-neutral-900 hover:bg-neutral-800 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 studio-interactive"
        title="Instalar JD studio como aplicación (PWA)"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Instalar App</span>
        <span className="sm:hidden">App</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-neutral-900 border border-neutral-700 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-neutral-100">
                  {isIOS ? 'Instalar en iPhone / iPad' : 'Instalar JD studio en Google Chrome'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-neutral-300 space-y-2 list-decimal list-inside">
                <li>
                  Abre JD studio en <strong>Safari</strong> (fuera de vistas integradas).
                </li>
                <li>
                  Toca el botón <strong>Compartir</strong> en la barra inferior de Safari.
                </li>
                <li>
                  Desliza y selecciona <strong>Añadir a pantalla de inicio</strong>.
                </li>
              </ol>
            ) : (
              <ol className="text-sm text-neutral-300 space-y-2 list-decimal list-inside">
                <li>
                  Si estás viendo la app dentro de una vista previa integrada, ábrela directamente en una pestaña de <strong>Google Chrome</strong>.
                </li>
                <li>
                  Toca el menú <strong>⋮</strong> (arriba a la derecha en Chrome) o el ícono de instalar en la barra de direcciones.
                </li>
                <li>
                  Pulsa <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full rounded-xl bg-neutral-200 hover:bg-white py-2.5 text-sm font-semibold text-neutral-950"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
