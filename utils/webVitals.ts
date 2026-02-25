type MetricName = 'FCP' | 'LCP' | 'CLS' | 'INP' | 'TTFB';

const reportMetric = (name: MetricName, value: number) => {
  const rounded = Math.round(value * 100) / 100;
  if (typeof window !== 'undefined') {
    (window as Window & { __harcamaVitals?: Record<string, number> }).__harcamaVitals = {
      ...((window as Window & { __harcamaVitals?: Record<string, number> }).__harcamaVitals || {}),
      [name]: rounded,
    };
  }

  if (import.meta.env.DEV) {
    console.info(`[vitals] ${name}`, rounded);
  }
};

export const initWebVitals = () => {
  if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

  try {
    const paintObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.name === 'first-contentful-paint') {
          reportMetric('FCP', entry.startTime);
        }
      });
    });
    paintObserver.observe({ type: 'paint', buffered: true });
  } catch {
    // Older browsers may not support paint entries.
  }

  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      if (lastEntry) {
        reportMetric('LCP', lastEntry.startTime);
      }
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') lcpObserver.disconnect();
    });
  } catch {
    // LCP is optional.
  }

  try {
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      reportMetric('CLS', clsValue);
    });
    clsObserver.observe({ type: 'layout-shift', buffered: true });
  } catch {
    // CLS is optional.
  }

  try {
    const inpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries() as Array<PerformanceEntry & { duration: number }>;
      const maxDuration = entries.reduce((max, entry) => Math.max(max, entry.duration || 0), 0);
      if (maxDuration > 0) {
        reportMetric('INP', maxDuration);
      }
    });
    inpObserver.observe({ type: 'event', buffered: true, durationThreshold: 40 } as PerformanceObserverInit);
  } catch {
    // INP event entries are not available everywhere.
  }

  try {
    const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navEntry) {
      reportMetric('TTFB', navEntry.responseStart);
    }
  } catch {
    // Navigation timing unavailable.
  }
};

export default initWebVitals;
