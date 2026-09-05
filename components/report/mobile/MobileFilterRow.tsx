import React from 'react';
import { Calendar, Search, UserRound } from 'lucide-react';
import { ReportFlagOption } from './types';

interface MobileFilterRowProps {
  selectedFlag: string;
  FLAGS: ReportFlagOption[];
  onOpenPersonSheet: () => void;
  /** Readable label of the active date range, e.g. "1–30 Ağustos". */
  dateLabel: string;
  onOpenDateSheet: () => void;
  onSearchClick: () => void;
  /** Collapses the whole row into a single summary pill once the body scrolls. */
  isCompact: boolean;
}

export const MobileFilterRow: React.FC<MobileFilterRowProps> = ({
  selectedFlag,
  FLAGS,
  onOpenPersonSheet,
  dateLabel,
  onOpenDateSheet,
  onSearchClick,
  isCompact,
}) => {
  const selectedFlagOption = FLAGS.find((flag) => flag.value === selectedFlag);
  const userLabel = selectedFlagOption && selectedFlagOption.value !== '' ? selectedFlagOption.label : 'Aile';

  if (isCompact) {
    return (
      <div className="mobile-ledger-gutter flex items-center gap-1.5 pb-2">
        <button
          type="button"
          onClick={onOpenPersonSheet}
          aria-label={`Kişi: ${userLabel}. Değiştirmek için dokunun.`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            minHeight: 'var(--ledger-mobile-touch-target)',
            padding: '5px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <UserRound size={14} aria-hidden="true" />
          {userLabel}
        </button>
        <button
          type="button"
          onClick={onOpenDateSheet}
          aria-label={`Tarih aralığı: ${dateLabel}. Değiştirmek için dokunun.`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            minHeight: 'var(--ledger-mobile-touch-target)',
            padding: '5px 12px',
            borderRadius: 999,
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <Calendar size={13} aria-hidden="true" />
          {dateLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="mobile-ledger-gutter pb-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenPersonSheet}
          aria-haspopup="dialog"
          aria-label={`Kişi: ${userLabel}. Değiştirmek için dokunun.`}
          className="shrink-0 whitespace-nowrap"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 'var(--ledger-mobile-touch-target)',
            padding: '6px 12px',
            borderRadius: 'var(--ledger-radius-pill)',
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-1)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <UserRound size={14} color="var(--ledger-ink-2)" aria-hidden="true" />
          {userLabel}
        </button>

        <button
          type="button"
          onClick={onOpenDateSheet}
          aria-haspopup="dialog"
          aria-label={`Tarih aralığı: ${dateLabel}. Değiştirmek için dokunun.`}
          className="shrink-0 whitespace-nowrap"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minHeight: 'var(--ledger-mobile-touch-target)',
            padding: '6px 12px',
            borderRadius: 'var(--ledger-radius-pill)',
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-1)',
            fontFamily: 'var(--font-body)',
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          <Calendar size={13} color="var(--ledger-ink-2)" />
          {dateLabel}
        </button>

        <button
          type="button"
          onClick={onSearchClick}
          aria-label="İşlem, satıcı veya kategori ara"
          className="shrink-0"
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 'var(--ledger-mobile-touch-target)',
            height: 'var(--ledger-mobile-touch-target)',
            borderRadius: 'var(--ledger-radius-pill)',
            background: 'var(--ledger-surface)',
            color: 'var(--ledger-ink-2)',
          }}
        >
          <Search size={14} />
        </button>

      </div>
    </div>
  );
};
