import { ChevronRight } from 'lucide-react';
import type { FuturePaymentMonth } from '../../../types';
import { formatCurrency } from '../../../utils';
import { PREVIEW_DAYS, selectUpcomingPaymentPreview } from '../../../utils/upcomingPaymentsPreview';

export function UpcomingPaymentsPreview({ payments, symbol, onOpen }: {
  payments: FuturePaymentMonth[] | undefined;
  symbol: string;
  onOpen: () => void;
}) {
  const rows = selectUpcomingPaymentPreview(payments, new Date());
  return (
    <section className='ht2-card ht4-upcoming' aria-label='Yaklaşan ödemeler'>
      <h2>Yaklaşan ödemeler</h2>
      <p className='ht2-muted'>Bütçe geneli · Bugünden itibaren {PREVIEW_DAYS} gün</p>
      {rows?.length ? (
        <ul className='ht4-upcoming-rows'>
          {rows.map(({ payment, day }, index) => (
            <li key={`${payment.id}-${payment.date}-${index}`}>
              <span><b>{payment.payee_name || payment.category_name || 'Planlı ödeme'}</b><small>{day.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</small></span>
              <strong>{formatCurrency(-payment.amount / 1000, symbol)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className='ht4-upcoming-empty'>
          {rows === undefined ? 'Planlı ödeme bilgisi şu anda görünmüyor.' : 'Bu aralıkta planlı ödeme yok.'}
        </p>
      )}
      <button type='button' className='ht4-open-plan' onClick={onOpen}>
        Tüm taksitler ve ödemeler <ChevronRight size={16} aria-hidden='true' />
      </button>
    </section>
  );
}
