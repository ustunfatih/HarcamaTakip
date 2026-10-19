import React from 'react';
import { formatCurrency } from '../../../utils';
import type { ReportFlagOption } from '../mobile/types';

const ORDER: Array<{ key: string; flag?: string }> = [
  { key: 'orange', flag: 'orange' },
  { key: 'purple', flag: 'purple' },
  { key: 'fatih', flag: 'fatih' },
  { key: 'none' },
];

/** Household-only breakdown of who spent how much; the caller hides it for a single person. */
export const PersonSplit: React.FC<{
  spendByPerson: Record<string, number>;
  flags: ReportFlagOption[];
  symbol: string;
}> = ({ spendByPerson, flags, symbol }) => {
  const rows = ORDER.map(({ key, flag }) => {
    const option = flag ? flags.find((item) => item.value === flag) : undefined;
    return {
      key,
      label: option?.label || 'Etiketsiz',
      icon: option?.icon || '●',
      amount: spendByPerson[key] || 0,
    };
  }).filter((row) => row.amount > 0);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (rows.length < 2 || total <= 0) return null;

  return (
    <section className='ht2-card ht2-person-split'>
      <h2>Kim ne kadar harcadı?</h2>
      {rows.map((row) => {
        const share = Math.round(row.amount / total * 100);
        return (
          <div className='ht2-person-row' key={row.key}>
            <div className='ht2-person-head'>
              <span aria-hidden='true'>{row.icon}</span>
              <span className='ht2-person-name'>{row.label}</span>
              <strong>{formatCurrency(row.amount, symbol)}</strong>
              <small>%{share}</small>
            </div>
            <div className='ht2-person-bar' aria-hidden='true'>
              <span style={{ width: `${share}%` }} />
            </div>
          </div>
        );
      })}
    </section>
  );
};
