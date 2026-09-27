import React, { useMemo } from 'react';
import { ReportData } from '../../types';
import { detectAnomalies, getAnomalySeverityColor, Anomaly } from '../../utils/anomalies/detectAnomalies';
import { formatCurrency } from '../../utils';
import { GlassEffect } from '../ui/GlassEffect';
import { AlertCircle, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

interface AnomaliesDashboardProps {
  reportData: ReportData;
  anomalies?: Anomaly[];
}

const AnomalyCard: React.FC<{ anomaly: Anomaly; index: number }> = ({ anomaly, index }) => {
  const colors = getAnomalySeverityColor(anomaly.severity);

  const severityIcons = {
    critical: ShieldAlert,
    high: AlertTriangle,
    medium: AlertCircle,
    low: Info
  };

  const SeverityIcon = severityIcons[anomaly.severity];

  const severityLabels = {
    critical: 'Kritik',
    high: 'Yüksek',
    medium: 'Orta',
    low: 'Düşük'
  };

  return (
    <GlassEffect
      className={`p-4 border ${colors.border} animate-spring-in`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0`}>
          <SeverityIcon className={`w-5 h-5 ${colors.text}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-1">
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">{anomaly.title}</h4>
            <span className={`px-2 py-0.5 rounded-full text-hig-caption2 font-black uppercase tracking-widest ${colors.bg} ${colors.text}`}>
              {severityLabels[anomaly.severity]}
            </span>
          </div>

          <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
            {anomaly.description}
          </p>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-hig-caption2 text-gray-500 dark:text-gray-400">
              {anomaly.amount && (
                <span className="font-bold font-financial">{formatCurrency(anomaly.amount)}</span>
              )}
              {anomaly.date && (
                <span>{anomaly.date}</span>
              )}
            </div>

            {anomaly.actionable && anomaly.action && (
              <button
                onClick={() => {
                  const details = [
                    `🚨 ${anomaly.title}`,
                    '',
                    `📋 ${anomaly.description}`,
                    '',
                    anomaly.amount ? `💰 Tutar: ${formatCurrency(anomaly.amount)}` : '',
                    anomaly.date ? `📅 Tarih: ${anomaly.date}` : '',
                    anomaly.category ? `🏷️ Kategori: ${anomaly.category}` : '',
                    '',
                    `⚠️ Önem: ${severityLabels[anomaly.severity]}`,
                    '',
                    'Bu işlemle ilgili daha fazla detay için "Harcamalar" sekmesini kullanabilirsiniz.'
                  ].filter(Boolean).join('\n');

                  alert(details);
                }}
                className={`text-xs font-semibold ${colors.text} hover:opacity-70 transition-opacity`}
              >
                {anomaly.action} →
              </button>
            )}
          </div>
        </div>
      </div>
    </GlassEffect>
  );
};

export const AnomaliesDashboard: React.FC<AnomaliesDashboardProps> = ({ reportData, anomalies: precomputedAnomalies }) => {
  const anomalies = useMemo(() => {
    return precomputedAnomalies ?? detectAnomalies(reportData);
  }, [precomputedAnomalies, reportData]);

  if (anomalies.length === 0) {
    return (
      <GlassEffect className="p-6 text-center border border-gray-200 dark:border-gray-800">
        <ShieldAlert className="w-10 h-10 text-gray-400 mx-auto mb-2" />
        <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
          Bu dönemde uyarı ölçütlerini karşılayan aday bulunmadı
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Bu kural tabanlı tarama harcamaların normal olduğunu doğrulamaz ve tüm olağandışı durumları yakalamayabilir.
        </p>
      </GlassEffect>
    );
  }

  const criticalCount = anomalies.filter(a => a.severity === 'critical').length;
  const highCount = anomalies.filter(a => a.severity === 'high').length;

  return (
    <div className="space-y-4">
      {/* Header with summary */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-black text-gray-900 dark:text-white uppercase tracking-tight">
            Harcama Uyarı Sinyalleri
          </h3>
          <p className="text-hig-caption2 font-bold text-gray-400 uppercase tracking-widest">
            {anomalies.length} KURAL SİNYALİ
          </p>
        </div>

        {(criticalCount > 0 || highCount > 0) && (
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <div className="px-2 py-1 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
                <span className="text-xs font-black">{criticalCount}</span>
                <span className="text-hig-caption2 font-bold ml-1">KRİTİK</span>
              </div>
            )}
            {highCount > 0 && (
              <div className="px-2 py-1 rounded-lg bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400">
                <span className="text-xs font-black">{highCount}</span>
                <span className="text-hig-caption2 font-bold ml-1">YÜKSEK</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Anomalies List */}
      <div className="space-y-3">
        {anomalies.map((anomaly, index) => (
          <AnomalyCard key={anomaly.id} anomaly={anomaly} index={index} />
        ))}
      </div>
      <p className="px-1 text-[11px] leading-4 text-gray-500 dark:text-gray-400">
        Sinyaller seçili dönemdeki sabit kurallarla üretilir; kişisel geçmişe göre doğrulanmış anomali veya dolandırıcılık tespiti değildir.
      </p>
    </div>
  );
};
