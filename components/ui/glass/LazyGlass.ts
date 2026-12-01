import { lazy } from 'react';

// One dynamic import shared by every part, so Vite emits a single glass chunk.
const load = () => import('./LiquidGlass');

export const LazyGlassTabBar = lazy(() => load().then((m) => ({ default: m.GlassTabBar })));
export const LazyGlassSegmented = lazy(() => load().then((m) => ({ default: m.GlassSegmented })));
export const LazyGlassSwitch = lazy(() => load().then((m) => ({ default: m.GlassSwitch })));
export const LazyGlassSheet = lazy(() => load().then((m) => ({ default: m.GlassSheet })));
export const LazyGlassButton = lazy(() => load().then((m) => ({ default: m.GlassButton })));
