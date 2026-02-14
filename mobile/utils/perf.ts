/**
 * Performance logging utility for development
 * Simplified for React Native (no import.meta)
 */

export const isPerfEnabled = () => {
  return __DEV__ && typeof performance !== 'undefined';
};

export const logPerf = (label: string, data: Record<string, unknown>) => {
  if (!isPerfEnabled()) return;
  console.info(`[perf] ${label}`, data);
};
