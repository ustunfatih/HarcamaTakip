import React from 'react';
import { AlertTriangle, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import { ReportData } from '../../types';
import { formatCurrency } from '../../utils';

interface DataQualityStripProps {
  reportData: ReportData;
}

export const DataQualityStrip: React.FC<DataQualityStripProps> = ({ reportData }) => {
  const quality = reportData.dataQuality;
  const sync = reportData.syncMetadata;
  if (!quality && !sync) return null;

  const hasQualityCheck = Boolean(quality);
  const isConsistent = quality?.internallyConsistent === true;
  const isStale = Boolean(sync?.sourceIsStale);
  const sourceFetchedAt = sync?.sourceDataFetchedAt
    ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(sync.sourceDataFetchedAt))
    : null;
  const hasInterpretationCaveat = (quality?.categorizedInflowCount || 0) > 0 || (quality?.unclassifiedInflowCount || 0) > 0;

  return (
    <div className="content-wrap pt-2">
      <details className="group rounded-2xl border px-3 py-2.5" style={{ borderColor: 'var(--ledger-hairline)', background: 'var(--ledger-surface)' }}>
        <summary
          className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden"
          style={{ color: 'var(--ledger-ink-1)', '--tw-ring-color': 'var(--theme-accent)' } as React.CSSProperties}
          aria-label="Veri doğruluğu ve kaynak durumu ayrıntılarını aç"
        >
          <span className="flex min-w-0 items-center gap-2">
            {!hasQualityCheck
              ? <Clock3 size={17} aria-hidden="true" style={{ color: 'var(--ledger-ink-3)' }} />
              : isConsistent
                ? <CheckCircle2 size={17} aria-hidden="true" style={{ color: 'var(--ledger-pos)' }} />
                : <AlertTriangle size={17} aria-hidden="true" style={{ color: 'var(--ledger-neg)' }} />}
            <span className="truncate text-xs font-bold">
              {!hasQualityCheck ? 'İç tutarlılık kontrolü yok' : isConsistent ? 'Tutar kontrolleri tutarlı' : 'Tutar farkı kontrol edilmeli'}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold" style={{ color: isStale ? 'var(--ledger-warn)' : 'var(--ledger-ink-3)' }}>
            <Clock3 size={13} aria-hidden="true" />
            {sourceFetchedAt ? `${isStale ? 'Son bilinen' : 'Güncel'} · ${sourceFetchedAt}` : 'Kaynak zamanı bilinmiyor'}
          </span>
        </summary>

        <div className="mt-2 space-y-2 border-t pt-3 text-xs leading-5" style={{ borderColor: 'var(--ledger-hairline)', color: 'var(--ledger-ink-2)' }}>
          <p className="flex items-start gap-2">
            <ShieldCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" style={{ color: isConsistent ? 'var(--ledger-pos)' : 'var(--ledger-neg)' }} />
            <span>
              {quality
                ? isConsistent
                  ? 'Seçili dönemde kategori giderleri, brüt gider toplamıyla eşleşiyor; yinelenen işlem kimliği bulunmadı.'
                  : `Kategori ve brüt gider toplamı arasındaki fark ${formatCurrency(Math.abs(quality.categoryExpenseDifference), reportData.currencySymbol)}; yinelenen işlem kimliği: ${quality.duplicateTransactionIds}.`
                : 'Seçili dönemde iç tutarlılık kontrolü henüz hesaplanmadı.'}
            </span>
          </p>

          {quality && (quality.uncategorizedExpenseCount > 0 || quality.undatedExpenseCount > 0) ? (
            <p>
              Veri kapsamı: {quality.uncategorizedExpenseCount} kategorisiz gider
              {quality.undatedExpenseCount > 0 ? ` · ${quality.undatedExpenseCount} tarihi eksik gider` : ''}.
              {' '}Bu satırlar tutar toplamından çıkarılmadı.
            </p>
          ) : null}

          {hasInterpretationCaveat ? (
            <p>
              {quality?.categorizedInflowCount
                ? `${quality.categorizedInflowCount} kategoriye yazılmış pozitif hareket (${formatCurrency(reportData.categorizedInflow ?? reportData.totalRefund ?? 0, reportData.currencySymbol)})`
                : ''}
              {quality?.categorizedInflowCount && quality?.unclassifiedInflowCount ? ' · ' : ''}
              {quality?.unclassifiedInflowCount
                ? `${quality.unclassifiedInflowCount} sınıflandırılamayan pozitif hareket (${formatCurrency(reportData.unclassifiedInflow ?? 0, reportData.currencySymbol)})`
                : ''}
              {' '}iade veya mahsup olarak doğrulanmadı; net harcama bu nedenle hesaplanmıyor.
            </p>
          ) : null}

          {isStale || !sourceFetchedAt ? (
            <p style={{ color: 'var(--ledger-warn)' }}>
              {sourceFetchedAt
                ? 'Gösterilen YNAB verisi önbellekteki son bilinen kopya olabilir.'
                : 'YNAB kaynak verisinin güncellenme zamanı bilinmiyor; bu rapor kaynak güncelliğini doğrulayamaz.'}
            </p>
          ) : null}
        </div>
      </details>
    </div>
  );
};
