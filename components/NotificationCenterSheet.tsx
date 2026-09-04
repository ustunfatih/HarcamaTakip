import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Bell, CloudOff, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import { ReportData } from '../types';
import {
  flushOfflineWrites,
  getOfflineWriteQueue,
  OfflinePayeeWrite,
  resolveOfflineWrite,
} from '../services/transactionWriteApi';
import { useModalOpen } from '../hooks/useModalOpen';
import { useFocusTrap } from '../hooks/useFocusTrap';

const AlertsCenter = lazy(() => import('./alerts/AlertsCenter'));

interface NotificationCenterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  reportData: ReportData;
}

const QueueStatus: React.FC = () => {
  const [pending, setPending] = useState<OfflinePayeeWrite[]>([]);
  const [conflicts, setConflicts] = useState<OfflinePayeeWrite[]>([]);
  const [isFlushing, setIsFlushing] = useState(false);

  const refresh = () => {
    const snapshot = getOfflineWriteQueue();
    setPending(snapshot.pending);
    setConflicts(snapshot.conflicts);
  };

  useEffect(() => {
    refresh();
    const onQueueChange = () => refresh();
    window.addEventListener('offline-write-queue-changed', onQueueChange);
    return () => window.removeEventListener('offline-write-queue-changed', onQueueChange);
  }, []);

  const handleFlush = async () => {
    setIsFlushing(true);
    await flushOfflineWrites();
    refresh();
    setIsFlushing(false);
  };

  if (pending.length === 0 && conflicts.length === 0) return null;

  return (
    <section className="rounded-2xl border p-4" style={{ background: 'var(--ledger-sunken)', borderColor: 'var(--ledger-hairline)' }} aria-label="Çevrimdışı düzenlemeler">
      <div className="flex items-center gap-2">
        <CloudOff size={16} style={{ color: 'var(--ledger-warn)' }} />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold" style={{ color: 'var(--ledger-ink-1)' }}>Çevrimdışı düzenlemeler</h3>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--ledger-ink-3)' }}>
            {pending.length > 0 ? `${pending.length} düzenleme bağlantı gelince gönderilecek.` : 'Bekleyen düzenleme yok.'}
          </p>
        </div>
        {pending.length > 0 ? (
          <button type="button" onClick={() => void handleFlush()} disabled={isFlushing} className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: 'var(--ledger-surface)', color: 'var(--theme-accent)', opacity: isFlushing ? 0.5 : 1 }} aria-label="Düzenlemeleri şimdi gönder">
            <RefreshCw size={15} className={isFlushing ? 'animate-spin' : ''} />
          </button>
        ) : null}
      </div>

      {conflicts.length > 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-bold" style={{ color: 'var(--ledger-neg)' }}>Çakışan düzenlemeler</p>
          {conflicts.map((item) => (
            <div key={item.id} className="rounded-xl border p-3" style={{ background: 'var(--ledger-surface)', borderColor: 'color-mix(in srgb, var(--ledger-neg) 30%, var(--ledger-hairline))' }}>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--ledger-ink-1)' }}>{item.payeeName}</div>
                  <div className="mt-1 text-[11px]" style={{ color: 'var(--ledger-ink-3)' }}>{item.conflictReason || 'İşlem sunucuda değişmiş olabilir.'}</div>
                </div>
                <button type="button" onClick={() => resolveOfflineWrite(item.id, 'discard')} className="grid h-8 w-8 place-items-center rounded-lg" style={{ color: 'var(--ledger-ink-3)' }} aria-label="Bu düzenlemeyi kaldır"><Trash2 size={14} /></button>
              </div>
              <button type="button" onClick={() => { resolveOfflineWrite(item.id, 'retry'); void handleFlush(); }} className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold" style={{ background: 'color-mix(in srgb, var(--theme-accent) 12%, transparent)', color: 'var(--theme-accent)' }}>
                <RotateCcw size={13} /> Yerel adı tekrar gönder
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
};

export const NotificationCenterSheet: React.FC<NotificationCenterSheetProps> = ({ isOpen, onClose, reportData }) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalOpen(isOpen);
  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[220] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-label="Bildirim ve uyarı merkezi">
      <button type="button" className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={onClose} aria-label="Bildirim merkezini kapat" />
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border shadow-2xl md:rounded-[28px] outline-none"
        style={{ background: 'var(--ledger-bg)', borderColor: 'var(--ledger-hairline)' }}
      >
        <div className="flex items-center gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--ledger-hairline)' }}>
          <span className="grid h-10 w-10 place-items-center rounded-2xl" style={{ background: 'color-mix(in srgb, var(--theme-accent) 15%, transparent)', color: 'var(--theme-accent)' }}><Bell size={18} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black" style={{ color: 'var(--ledger-ink-1)' }}>Uyarı merkezi</h2>
            <p className="text-xs" style={{ color: 'var(--ledger-ink-3)' }}>Bütçenizde dikkat isteyen noktalar ve bekleyen düzenlemeler.</p>
          </div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: 'var(--ledger-surface)', color: 'var(--ledger-ink-2)' }} aria-label="Kapat"><X size={17} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
          <QueueStatus />
          <div className="mt-4">
            <Suspense fallback={<div className="rounded-2xl p-6 text-center text-sm" style={{ background: 'var(--ledger-surface)', color: 'var(--ledger-ink-3)' }}>Uyarılar hazırlanıyor…</div>}>
              <AlertsCenter reportData={reportData} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationCenterSheet;
