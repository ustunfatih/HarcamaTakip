import { Component, Suspense, lazy, type ReactNode } from 'react';

export const CamGlassButton = lazy(() => import('../../vendor/onemorethink/glass-button').then((m) => ({ default: m.GlassButton })));
export const CamGlassTabs = lazy(() => import('../../vendor/onemorethink/glass-tabs').then((m) => ({ default: m.GlassTabs })));
export const CamGlassSwitch = lazy(() => import('../../vendor/onemorethink/controls/Switch').then((m) => ({ default: m.Switch })));
const GlassCard = lazy(() => import('../../vendor/onemorethink/glass-card').then((m) => ({ default: m.GlassCard })));

class CamGlassBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function CamGlassFallback({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  return <CamGlassBoundary fallback={fallback}><Suspense fallback={fallback}>{children}</Suspense></CamGlassBoundary>;
}

/** Only wrap short, high-level cards. Keep the original semantic section and data UI inside. */
export function CamGlassSurface({ enabled = false, children }: { enabled?: boolean; children: ReactNode }) {
  if (!enabled) return <>{children}</>;
  return (
    <CamGlassFallback fallback={children}>
      <GlassCard className="ht3-cam-card rounded-[28px]" blur={6} tint={0.66} live={false}>
        {children}
      </GlassCard>
    </CamGlassFallback>
  );
}
