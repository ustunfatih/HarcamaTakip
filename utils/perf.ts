export const isPerfEnabled = () => {
  return typeof window !== 'undefined'
    && typeof performance !== 'undefined'
    && typeof import.meta !== 'undefined'
    && import.meta.env
    && import.meta.env.DEV;
};

export const logPerf = (label: string, data: Record<string, unknown>) => {
  if (!isPerfEnabled()) return;
  console.info(`[perf] ${label}`, data);
};
