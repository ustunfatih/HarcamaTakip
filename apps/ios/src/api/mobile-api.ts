import Constants from 'expo-constants';

import { MobileReportBootstrap, MobileSession } from '@/src/types/mobile';

type RequestOptions = {
  sessionToken?: string;
};

export const getConfiguredApiBaseUrl = () => {
  const extra = Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined;
  if (extra?.apiBaseUrl) return extra.apiBaseUrl;

  if (__DEV__) {
    return 'http://localhost:4173';
  }

  return '';
};

const buildUrl = (path: string) => {
  const apiBaseUrl = getConfiguredApiBaseUrl();
  if (!apiBaseUrl) return path;
  return `${apiBaseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
};

const requestJson = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const response = await fetch(buildUrl(path), {
    headers: {
      Accept: 'application/json',
      ...(options.sessionToken ? { Authorization: `Bearer ${options.sessionToken}` } : {}),
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(payload?.message || `İstek başarısız oldu (${response.status}).`);
  }

  return response.json() as Promise<T>;
};

export const mobileApi = {
  getSession: (options?: RequestOptions) => requestJson<MobileSession>('/api/me', options),
  getReportBootstrap: (options?: RequestOptions) => (
    requestJson<MobileReportBootstrap>('/api/mobile/report/bootstrap', options)
  ),
};
