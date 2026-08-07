import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { GlassEffect } from '../ui/GlassEffect';
import { AlertCircle, Bell, ShieldAlert } from 'lucide-react';
import { Anomaly, detectAnomalies } from '../../utils/anomalies/detectAnomalies';
import { SpendingAlerts } from '../SpendingAlerts';
import { AnomaliesDashboard } from '../anomalies/AnomaliesDashboard';

interface AlertsCenterProps {
  reportData: ReportData;
  anomalies?: Anomaly[];
}

export const AlertsCenter: React.FC<AlertsCenterProps> = ({ reportData, anomalies: precomputedAnomalies }) => {
  const anomalies = useMemo(() => precomputedAnomalies ?? detectAnomalies(reportData), [precomputedAnomalies, reportData]);
  const anomalyCount = anomalies.length;
  const duplicateCount = reportData.potentialDuplicates?.length || 0;
  const recurringCount = reportData.recurringItems?.length || 0;

  return (
    <div className="space-y-4">
      <GlassEffect className="p-4" style={{ border: '1px solid var(--ledger-hairline)' }}>
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert className="w-4 h-4" style={{ color: 'var(--ledger-neg)' }} />
          <span className="text-hig-caption2 font-black uppercase tracking-widest" style={{ color: 'var(--ledger-ink-3)' }}>
            UYARI MERKEZI
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl p-3" style={{ background: 'color-mix(in srgb, var(--ledger-neg) 12%, transparent)' }}>
            <div className="text-hig-caption2 font-bold uppercase tracking-widest" style={{ color: 'var(--ledger-neg)' }}>Anomali</div>
            <div className="text-lg font-black" style={{ color: 'var(--ledger-neg)' }}>{anomalyCount}</div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'color-mix(in srgb, var(--ledger-warn) 14%, transparent)' }}>
            <div className="text-hig-caption2 font-bold uppercase tracking-widest" style={{ color: 'var(--ledger-warn)' }}>Tekrar</div>
            <div className="text-lg font-black" style={{ color: 'var(--ledger-warn)' }}>{duplicateCount}</div>
          </div>
          <div className="rounded-xl p-3" style={{ background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)' }}>
            <div className="text-hig-caption2 font-bold uppercase tracking-widest" style={{ color: 'var(--theme-accent)' }}>Duzenli</div>
            <div className="text-lg font-black" style={{ color: 'var(--theme-accent)' }}>{recurringCount}</div>
          </div>
        </div>
      </GlassEffect>

      <GlassEffect className="p-4" style={{ border: '1px solid var(--ledger-hairline)' }}>
        <div className="flex items-center gap-2 mb-3">
          <Bell className="w-4 h-4" style={{ color: 'var(--theme-accent)' }} />
          <span className="text-hig-caption2 font-black uppercase tracking-widest" style={{ color: 'var(--ledger-ink-3)' }}>
            AKILLI UYARILAR
          </span>
        </div>
        <SpendingAlerts reportData={reportData} />
      </GlassEffect>

      <GlassEffect className="p-4" style={{ border: '1px solid var(--ledger-hairline)' }}>
        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="w-4 h-4" style={{ color: 'var(--ledger-neg)' }} />
          <span className="text-hig-caption2 font-black uppercase tracking-widest" style={{ color: 'var(--ledger-ink-3)' }}>
            ANOMALI TESPITI
          </span>
        </div>
        <AnomaliesDashboard reportData={reportData} anomalies={anomalies} />
      </GlassEffect>
    </div>
  );
};

export default AlertsCenter;
