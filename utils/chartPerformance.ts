import type { ProfilerOnRenderCallback } from 'react';
import { isPerfEnabled, logPerf } from './perf';

/** Development-only render timing; records chart identity and durations, never report values. */
export const logChartRender: ProfilerOnRenderCallback = (id, phase, actualDuration, baseDuration) => {
  if (!isPerfEnabled()) return;
  logPerf('chart:render', {
    id,
    phase,
    actualMs: Number(actualDuration.toFixed(2)),
    baseMs: Number(baseDuration.toFixed(2)),
  });
};
