import { useCallback, useEffect, useState } from 'react';

const API_CACHE_PREFIX = 'harcama-takip-api-';

export const useApiCacheStatus = () => {
  const [lastCachedAt, setLastCachedAt] = useState<Date | null>(null);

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

  return {
    lastCachedAt,
    refresh,
  };
};

export default useApiCacheStatus;
