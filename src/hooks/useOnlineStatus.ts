import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [offlineCacheReady, setOfflineCacheReady] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let cancelled = false;
    if ('serviceWorker' in navigator) {
      if (navigator.serviceWorker.controller) {
        setOfflineCacheReady(true);
      }
      void navigator.serviceWorker.ready
        .then(() => {
          if (!cancelled) setOfflineCacheReady(true);
        })
        .catch(() => {
          // ignore
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline, offlineCacheReady };
}
