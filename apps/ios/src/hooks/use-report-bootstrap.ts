import { useCallback, useEffect, useState } from 'react';

import { getMobileSessionToken } from '@/src/auth/mobile-session-token';
import { getConfiguredApiBaseUrl, mobileApi } from '@/src/api/mobile-api';
import { fetchMockReportBootstrap } from '@/src/data/mock-report';
import { MobileReportBootstrap } from '@/src/types/mobile';

type ReportBootstrapSource = 'mock' | 'backend';

type ReportBootstrapState = {
  data: MobileReportBootstrap | null;
  error: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  source: ReportBootstrapSource;
  refresh: () => Promise<void>;
};

export const useReportBootstrap = (): ReportBootstrapState => {
  const [data, setData] = useState<MobileReportBootstrap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [source, setSource] = useState<ReportBootstrapSource>('mock');

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'initial') setIsLoading(true);
    if (mode === 'refresh') setIsRefreshing(true);
    setError(null);

    try {
      const apiBaseUrl = getConfiguredApiBaseUrl();
      const sessionToken = await getMobileSessionToken();

      if (apiBaseUrl && sessionToken) {
        const nextData = await mobileApi.getReportBootstrap({ sessionToken });
        setSource('backend');
        setData(nextData);
        return;
      }

      const nextData = await fetchMockReportBootstrap();
      setSource('mock');
      setData(nextData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Rapor verisi yüklenemedi.');
    } finally {
      if (mode === 'initial') setIsLoading(false);
      if (mode === 'refresh') setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load('initial');
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);

  return {
    data,
    error,
    isLoading,
    isRefreshing,
    source,
    refresh,
  };
};
