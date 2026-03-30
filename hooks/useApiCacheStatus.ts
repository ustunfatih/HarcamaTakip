import { useCallback, useEffect, useRef, useState } from 'react';

const API_CACHE_PREFIX = 'harcama-takip-api-';

export const useApiCacheStatus = (onSwUpdated?: () => void) => {
  const [lastCachedAt, setLastCachedAt] = useState<Date | null>(null);
  const [swUpdatedAt, setSwUpdatedAt] = useState<Date | null>(null);
  const onSwUpdatedRef = useRef(onSwUpdated);
  onSwUpdatedRef.current = onSwUpdated;

  const refresh = useCallback(async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
      const cacheKeys = await caches.keys();
      const latestApiCacheName = cacheKeys
        .filter((name) => name.startsWith(API_CACHE_PREFIX))
        .sort()
        .pop();
      if (!latestApiCacheName) {
        setLastCachedAt(null);
        return;
      }

      const cache = await caches.open(latestApiCacheName);
      const requests = await cache.keys();
      let latest: Date | null = null;

      for (const request of requests) {
        const response = await cache.match(request);
        if (!response) continue;
        const cachedAt = response.headers.get('sw-cached-at');
        if (!cachedAt) continue;
        const parsed = new Date(cachedAt);
        if (Number.isNaN(parsed.getTime())) continue;
        if (!latest || parsed > latest) {
          latest = parsed;
        }
      }

      setLastCachedAt(latest);
    } catch (error) {
      console.warn('[Cache] Unable to read API cache timestamp', error);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Listen for SW_API_UPDATED messages from the service worker
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'SW_API_UPDATED') {
        setSwUpdatedAt(new Date());
        refresh();
        onSwUpdatedRef.current?.();
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, [refresh]);

  return {
    lastCachedAt,
    swUpdatedAt,
    refresh,
  };
};

export default useApiCacheStatus;
