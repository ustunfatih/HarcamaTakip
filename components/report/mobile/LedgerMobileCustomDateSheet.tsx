import React, { Suspense } from 'react';
import { Check } from 'lucide-react';
import { MobileLedgerSheet } from './MobileLedgerSheet';
import { LazyGlassButton } from '../../ui/glass/LazyGlass';

interface LedgerMobileCustomDateSheetProps {
  isOpen: boolean;
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  handleDatePreset: (preset: string) => void;
  onGenerateReport: () => void;
}

const fieldStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 16px',
  borderRadius: 14,
  border: '1px solid var(--ledger-hairline)',
  background: 'var(--ledger-sunken)',
  color: 'var(--ledger-ink-1)',
  fontWeight: 700,
  fontSize: 16,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 8,
  color: 'var(--ledger-ink-3)',
  fontSize: 11,
  fontWeight: 800,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
};

/** Custom date range, as a Liquid Glass sheet (see MobileLedgerSheet). */
export const LedgerMobileCustomDateSheet: React.FC<LedgerMobileCustomDateSheetProps> = ({
  isOpen,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  handleDatePreset,
  onGenerateReport,
}) => {
  // handleDatePreset('custom') toggles this sheet, so it is also how it closes.
  const close = () => handleDatePreset('custom');
  const apply = () => {
    handleDatePreset('custom');
    onGenerateReport();
  };

  return (
    <MobileLedgerSheet isOpen={isOpen} onClose={close} title="Özel tarih aralığı">
      <div style={{ display: 'grid', gap: 16 }}>
        <label>
          <span style={labelStyle}>Başlangıç tarihi</span>
          <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} style={fieldStyle} />
        </label>
        <label>
          <span style={labelStyle}>Bitiş tarihi</span>
          <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} style={fieldStyle} />
        </label>
      </div>
      <div style={{ marginTop: 22, display: 'grid' }}>
        <Suspense fallback={null}>
          <LazyGlassButton variant='filled' icon={<Check size={18} aria-hidden='true' />} onClick={apply}>
            Uygula
          </LazyGlassButton>
        </Suspense>
      </div>
    </MobileLedgerSheet>
  );
};
