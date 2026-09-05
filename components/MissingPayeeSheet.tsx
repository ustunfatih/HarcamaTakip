import React, { useRef, useState } from 'react';
import { useModalOpen } from '../hooks/useModalOpen';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { YNABTransaction } from '../types';
import { updateTransactionPayee } from '../services/transactionWriteApi';

interface FlagOption {
  value: string;
  label: string;
  icon: string;
}

interface MissingPayeeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: YNABTransaction[];
  payeeSuggestions: string[];
  budgetId: string;
  FLAGS: FlagOption[];
  onResolved: (transactionId: string) => void;
}

const resolveFlagOption = (t: YNABTransaction, flags: FlagOption[]): FlagOption | undefined => {
  const fName = t.flag_name ? t.flag_name.toLowerCase() : '';
  if (['bonus', 'mastercard', 'amex'].includes(fName)) {
    return flags.find((f) => f.value === 'fatih');
  }
  return flags.find((f) => f.value === t.flag_color);
};

const formatShortDate = (dateStr: string): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d));
};

const fmtTRY = (amount: number): string =>
  `₺${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.abs(amount))}`;

const MissingPayeeRow: React.FC<{
  transaction: YNABTransaction;
  flagOption?: FlagOption;
  payeeSuggestions: string[];
  budgetId: string;
  onResolved: (transactionId: string) => void;
}> = ({ transaction, flagOption, payeeSuggestions, budgetId, onResolved }) => {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');

  const handleSave = async () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setStatus('saving');
    const ok = await updateTransactionPayee(budgetId, transaction.id, trimmed);
    if (ok) {
      onResolved(transaction.id);
    } else {
      setStatus('error');
    }
  };

  return (
    <div style={{ padding: '12px 0', borderBottom: '0.5px solid var(--ledger-hairline)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {flagOption && (
          <span
            style={{
              width: 20, height: 20, borderRadius: 10, display: 'grid', placeItems: 'center',
              background: 'var(--ledger-sunken)', fontSize: 11, flexShrink: 0,
            }}
            title={flagOption.label}
          >
            {flagOption.icon}
          </span>
        )}
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--ledger-ink-3)' }}>
          {formatShortDate(transaction.date)} · {transaction.account_name}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, fontWeight: 700, color: 'var(--ledger-ink-1)' }}>
          {fmtTRY(transaction.amount / 1000)}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          list={`payee-suggestions-${transaction.id}`}
          value={value}
          onChange={(e) => { setValue(e.target.value); if (status === 'error') setStatus('idle'); }}
          placeholder="Bu harcama nereden? (ör. Migros, taksi…)"
          style={{
            flex: 1, minWidth: 0, background: 'var(--ledger-sunken)', border: 'none', outline: 'none',
            borderRadius: 10, padding: '9px 12px', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ledger-ink-1)',
          }}
        />
        <datalist id={`payee-suggestions-${transaction.id}`}>
          {payeeSuggestions.map((p) => <option key={p} value={p} />)}
        </datalist>
        <button
          type="button"
          onClick={handleSave}
          disabled={status === 'saving' || !value.trim()}
          style={{
            padding: '0 16px', borderRadius: 10, border: 'none',
            background: 'var(--theme-accent)', color: '#fff',
            fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700,
            opacity: status === 'saving' || !value.trim() ? 0.6 : 1,
          }}
        >
          {status === 'saving' ? '...' : 'Kaydet'}
        </button>
      </div>
      {status === 'error' && (
        <p style={{ marginTop: 6, fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--ledger-neg, #dc2626)' }}>
          Kaydedilemedi. <button type="button" onClick={handleSave} style={{ textDecoration: 'underline', fontWeight: 700 }}>Tekrar dene</button>
        </p>
      )}
    </div>
  );
};

export const MissingPayeeSheet: React.FC<MissingPayeeSheetProps> = ({
  isOpen, onClose, transactions, payeeSuggestions, budgetId, FLAGS, onResolved,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalOpen(isOpen);
  useFocusTrap(dialogRef, isOpen);
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-end xl:items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Satıcı bilgisi eksik"
            tabIndex={-1}
            className="relative w-full xl:max-w-[520px] xl:mx-4"
            style={{
              background: 'var(--ledger-surface)', borderRadius: '24px 24px 0 0',
              maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflowY: 'auto',
              paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
              outline: 'none',
            }}
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          >
            <div
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px 12px', borderBottom: '0.5px solid var(--ledger-hairline)',
              }}
            >
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 800, color: 'var(--ledger-ink-1)' }}>
                Satıcı bilgisi eksik
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Kapat"
                style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--ledger-sunken)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} color="var(--ledger-ink-2)" />
              </button>
            </div>

            <motion.div
              style={{ padding: '4px 20px 20px' }}
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.05, delayChildren: 0.12 } } }}
            >
              {transactions.length === 0 ? (
                <p style={{ padding: '24px 0', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--ledger-ink-3)' }}>
                  Hepsi tamam 🎉
                </p>
              ) : (
                transactions.map((t) => (
                  <motion.div
                    key={t.id}
                    variants={{
                      hidden: { opacity: 0, y: 10 },
                      show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 26 } },
                    }}
                  >
                    <MissingPayeeRow
                      transaction={t}
                      flagOption={resolveFlagOption(t, FLAGS)}
                      payeeSuggestions={payeeSuggestions}
                      budgetId={budgetId}
                      onResolved={onResolved}
                    />
                  </motion.div>
                ))
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MissingPayeeSheet;
