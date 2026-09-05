import React, { useMemo } from 'react';
import { MonthlyIntelligence } from '../../../types';
import { formatWholeCurrency } from './ledgerFormat';

interface PulseCard {
  id: string;
  tag: string;
  color: string;
  title: string;
  body: string;
  stats: { label: string; value: string }[];
}

interface MobilePulseCardsProps {
  intelligence?: MonthlyIntelligence;
}

/**
 * "Bu ayın nabzı" — the period's headline movements as tagged cards, built from
 * the monthly intelligence payload (spikes, anomalies, small-but-frequent
 * merchants, and savings).
 */
export const MobilePulseCards: React.FC<MobilePulseCardsProps> = ({ intelligence }) => {
  const cards = useMemo<PulseCard[]>(() => {
    if (!intelligence) return [];
    const result: PulseCard[] = [];

    const risers = intelligence.spendingDrivers
      .filter((driver) => driver.deltaAmount > 0)
      .sort((a, b) => b.deltaAmount - a.deltaAmount);
    const topRiser = risers[0];
    if (topRiser) {
      result.push({
        id: `spike-${topRiser.id}`,
        tag: 'SIÇRAMA',
        color: 'var(--ledger-neg)',
        title: topRiser.deltaPct !== null
          ? `${topRiser.label} geçen döneme göre %${Math.abs(Math.round(topRiser.deltaPct))} arttı`
          : `${topRiser.label} bu dönem öne çıktı`,
        body: topRiser.explanation,
        stats: [
          { label: 'BU DÖNEM', value: formatWholeCurrency(topRiser.currentAmount) },
          { label: 'İŞLEM', value: `${topRiser.transactionCount} işlem` },
        ],
      });
    }

    const anomaly = intelligence.anomalyTimeline.find((event) => event.severity === 'high')
      ?? intelligence.anomalyTimeline.find((event) => event.severity === 'watch');
    if (anomaly) {
      result.push({
        id: `anomaly-${anomaly.id}`,
        tag: 'ANOMALİ',
        color: 'var(--ledger-warn)',
        title: anomaly.title,
        body: anomaly.description,
        stats: anomaly.amount
          ? [{ label: 'TUTAR', value: formatWholeCurrency(Math.abs(anomaly.amount)) }]
          : [],
      });
    }

    const leak = intelligence.merchantBehavior
      .filter((merchant) => merchant.transactionCount >= 4 && merchant.totalAmount > 0)
      .sort((a, b) => b.transactionCount - a.transactionCount)[0];
    if (leak) {
      result.push({
        id: `leak-${leak.id}`,
        tag: 'KÜÇÜK KAÇAK',
        color: 'var(--theme-accent)',
        title: `${leak.merchantName}: ${leak.transactionCount} işlemde ${formatWholeCurrency(leak.totalAmount)}`,
        body: leak.explanation,
        stats: [{ label: 'İŞLEM BAŞINA', value: formatWholeCurrency(leak.averageAmount) }],
      });
    }

    const saver = intelligence.spendingDrivers
      .filter((driver) => driver.deltaAmount < 0)
      .sort((a, b) => a.deltaAmount - b.deltaAmount)[0];
    if (saver) {
      result.push({
        id: `win-${saver.id}`,
        tag: 'KAZANÇ',
        color: 'var(--ledger-pos)',
        title: saver.deltaPct !== null
          ? `${saver.label} kaleminde %${Math.abs(Math.round(saver.deltaPct))} tasarruf`
          : `${saver.label} kaleminde tasarruf`,
        body: saver.explanation,
        stats: [{ label: 'FARK', value: formatWholeCurrency(Math.abs(saver.deltaAmount)) }],
      });
    }

    return result;
  }, [intelligence]);

  if (cards.length === 0) return null;

  return (
    <>
      {cards.map((card, index) => (
        <div
          key={card.id}
          className="ledger-mobile-card ledger-rise mb-2 px-4 py-[15px]"
          style={{ background: 'var(--ledger-surface)' }}
        >
          <div className="mb-1.5 flex items-center gap-2">
            <span
              className="text-[9px] font-extrabold uppercase"
              style={{ letterSpacing: '0.6px', color: card.color }}
            >
              {card.tag}
            </span>
            <span className="font-ledger-mono text-[9px]" style={{ color: 'var(--ledger-ink-3)' }}>
              {String(index + 1).padStart(2, '0')}
            </span>
          </div>
          <div className="text-[14px] font-bold leading-[1.35]" style={{ color: 'var(--ledger-ink-1)' }}>
            {card.title}
          </div>
          <div className="mt-1 text-[12px] leading-[1.55]" style={{ color: 'var(--ledger-ink-2)' }}>
            {card.body}
          </div>
          {card.stats.length > 0 ? (
            <div className="mt-2.5 flex gap-2">
              {card.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex-1 rounded-[10px] px-2.5 py-2"
                  style={{ background: 'var(--ledger-sunken)' }}
                >
                  <div
                    className="text-[9px] font-bold"
                    style={{ letterSpacing: '0.05em', color: 'var(--ledger-ink-3)' }}
                  >
                    {stat.label}
                  </div>
                  <div className="mt-0.5 font-ledger-mono text-[13px] font-bold" style={{ color: 'var(--ledger-ink-1)' }}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </>
  );
};
