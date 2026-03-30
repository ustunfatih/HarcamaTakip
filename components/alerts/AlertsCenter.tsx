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
      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <ShieldAlert className="w-4 h-4 text-rose-500" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            UYARI MERKEZI
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-rose-50 dark:bg-rose-900/20 p-3">
            <div className="text-hig-caption2 font-bold text-rose-600 uppercase tracking-widest">Anomali</div>
            <div className="text-lg font-black text-rose-600">{anomalyCount}</div>
          </div>
          <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3">
            <div className="text-hig-caption2 font-bold text-amber-600 uppercase tracking-widest">Tekrar</div>
            <div className="text-lg font-black text-amber-600">{duplicateCount}</div>
          </div>
          <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 p-3">
            <div className="text-hig-caption2 font-bold text-blue-600 uppercase tracking-widest">Duzenli</div>
            <div className="text-lg font-black text-blue-600">{recurringCount}</div>
          </div>
        </div>
      </GlassEffect>

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <Bell className="w-4 h-4 text-blue-600" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            AKILLI UYARILAR
          </span>
        </div>
        <SpendingAlerts reportData={reportData} />
      </GlassEffect>

      <GlassEffect className="p-4 border border-black/5 dark:border-white/10">
        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="w-4 h-4 text-rose-500" />
          <span className="text-hig-caption2 font-black uppercase tracking-widest text-gray-400">
            ANOMALI TESPITI
          </span>
        </div>
        <AnomaliesDashboard reportData={reportData} anomalies={anomalies} />
      </GlassEffect>
    </div>
  );
};

export default AlertsCenter;
