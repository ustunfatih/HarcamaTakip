import React from 'react';
import Loader from '../../ui/Loader';
import { ReportData } from '../../../types';
import { useUpcomingPayments } from '../shared/useUpcomingPayments';
import {
  FutureMonthsCard,
  GelecekNarrative,
  PaymentScheduleCard,
  UpcomingFortnightCard,
} from '../shared/GelecekCards';

interface MobileGelecekTabProps {
  reportData: ReportData;
}

export const MobileGelecekTab: React.FC<MobileGelecekTabProps> = ({ reportData }) => {
  const model = useUpcomingPayments(reportData);

  if (model.isLoading) {
    return (
      <div className="px-4 py-10">
        <div className="ledger-mobile-card grid place-items-center p-8" style={{ background: 'var(--ledger-surface)' }}>
          <Loader />
        </div>
      </div>
    );
  }

  if (model.items.length === 0) {
    return (
      <div className="px-4 py-10">
        <div className="ledger-empty-state">
          <div className="text-[16px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>Yaklaşan ödeme yok</div>
          <div className="mx-auto mt-2 max-w-[32ch] text-[14px] leading-6">
            Önümüzdeki 30 gün içinde planlanmış veya tekrarlayan bir ödeme görünmüyor.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ledger-rise px-4 pb-24">
      <GelecekNarrative model={model} />
      <div className="space-y-2">
        <UpcomingFortnightCard model={model} />
        <FutureMonthsCard months={reportData.futurePaymentsByMonth ?? []} />
        <PaymentScheduleCard model={model} />
      </div>
    </div>
  );
};
