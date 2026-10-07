import React, { useEffect, useId, useRef, useState } from 'react';
import { ReportData } from '../../types';
import { formatCurrency } from '../../utils';

type Level = 'ok' | 'warn' | 'bad';

const LEVEL_TEXT: Record<Level, string> = {
  ok: 'Veriler güncel ve tutarlı',
  warn: 'Veri güncelliği doğrulanamadı',
  bad: 'Tutar farkı kontrol edilmeli',
};

/** Small status dot for the header; opens a short explanation of data freshness and consistency. */
export const DataStatusDot: React.FC<{ reportData: ReportData }> = ({ reportData }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const quality = reportData.dataQuality;
  const sync = reportData.syncMetadata;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!quality && !sync) return null;

  const isConsistent = quality?.internallyConsistent === true;
  const isStale = Boolean(sync?.sourceIsStale);
  const fetchedAt = sync?.sourceDataFetchedAt
    ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(sync.sourceDataFetchedAt))
    : null;
  const level: Level = quality && !isConsistent ? 'bad' : isStale || !fetchedAt ? 'warn' : 'ok';

  return (
    <div className='ht2-status' ref={rootRef}>
      <button
        type='button'
        className='ht2-icon-button'
        aria-label={`Veri durumu: ${LEVEL_TEXT[level]}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className='ht2-status-dot' data-level={level} aria-hidden='true' />
      </button>
      {open ? (
        <div className='ht2-status-panel' id={panelId} role='region' aria-label='Veri durumu'>
          <strong>{LEVEL_TEXT[level]}</strong>
          <p>
            {quality
              ? isConsistent
                ? 'Kategori toplamları gider toplamıyla eşleşiyor; tekrarlanan işlem bulunmadı.'
                : `Kategori ve gider toplamı arasında ${formatCurrency(Math.abs(quality.categoryExpenseDifference), reportData.currencySymbol)} fark var; tekrarlanan işlem: ${quality.duplicateTransactionIds}.`
              : 'Tutar kontrolü henüz hesaplanmadı.'}
          </p>
          {quality && quality.undatedExpenseCount > 0 ? (
            <p>{quality.undatedExpenseCount} harcamanın tarihi eksik; toplamda var, takvimde yok.</p>
          ) : null}
          <p>
            {fetchedAt
              ? `${isStale ? 'Son bilinen YNAB verisi' : 'YNAB verisi'}: ${fetchedAt}`
              : 'YNAB verisinin güncellenme zamanı bilinmiyor.'}
            {isStale ? ' Önbellekteki kopya gösteriliyor olabilir.' : ''}
          </p>
        </div>
      ) : null}
    </div>
  );
};
