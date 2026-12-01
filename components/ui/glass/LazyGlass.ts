import { lazy } from 'react';

// One dynamic import shared by every part, so Vite emits a single "cam" chunk.
const load = () => import('./CamGlass');

export const LazyCamTabBar = lazy(() => load().then((m) => ({ default: m.CamTabBar })));
export const LazyCamSegmented = lazy(() => load().then((m) => ({ default: m.CamSegmented })));
export const LazyCamSwitch = lazy(() => load().then((m) => ({ default: m.CamSwitch })));
export const LazyCamSheet = lazy(() => load().then((m) => ({ default: m.CamSheet })));
