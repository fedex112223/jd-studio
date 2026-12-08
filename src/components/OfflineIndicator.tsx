import React, { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] flex items-center gap-2 rounded-xl bg-amber-600/95 border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-white shadow-lg pointer-events-none">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse shrink-0" />
      <span className="truncate">Modo sin conexión — Trabajando con datos locales</span>
    </div>
  );
};
