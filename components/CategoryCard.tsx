import React, { memo, useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag, Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed, CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank, Send } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

// Muted earthy palette — consistent across light/dark (per design)
const MUTED_PALETTE = [
  '#7C8C74', '#B07A6B', '#8C7A9A', '#C8A36F',
  '#6B8C94', '#9A8476', '#7689A8', '#A8856B',
  '#748C84', '#9A7A7A', '#8C9474', '#6B7A8C',
];

const getIcon = (n: string) => {
  const s = n.toLowerCase();
  if (s.match(/market|gıda|bakkal/)) return ShoppingCart;
  if (s.match(/yemek|restoran|kafe|gurme/)) return UtensilsCrossed;
  if (s.includes('kahve')) return Coffee;
  if (s.match(/araba|yakıt|ulaşım|taksi/)) return Car;
  if (s.match(/kira|ev|aidat/)) return Home;
  if (s.match(/fatura|elektrik|su|gaz/)) return Zap;
  if (s.match(/internet|telefon|gsm/)) return Wifi;
  if (s.match(/sağlık|ilaç|hastane/)) return HeartPulse;
  if (s.match(/giyim|alışveriş|ayakkabı/)) return ShoppingBag;
  if (s.match(/teknoloji|elektronik/)) return Smartphone;
  if (s.match(/tatil|seyahat|uçak/)) return Plane;
  if (s.match(/eğitim|okul|kitap/)) return GraduationCap;
  if (s.match(/hayvan|kedi|köpek/)) return PawPrint;
  if (s.match(/eğlence|oyun|sinema|hobi/)) return Gamepad2;
  if (s.match(/çocuk|bebek/)) return Baby;
  if (s.includes('hediye')) return Gift;
  if (s.match(/müzik|spotify/)) return Music;
  if (s.match(/iş|ofis/)) return Briefcase;
  if (s.match(/birikim|yatırım/)) return PiggyBank;
  if (s.match(/kredi|kart|borç/)) return CreditCard;
  if (s.match(/transfer|gönder/)) return Send;
  return Wallet;
};

interface CategoryCardProps {
  category: CategorySpending;
  colorIndex: number;
  spendPct?: number;
}

const TrendBadge = ({ pct, color }: { pct: number; color: string }) => {
  const abs = Math.abs(pct);
  if (abs < 5) return null;
  const isUp = pct > 0;
  return (
    <span
      className="flex items-center gap-0.5 text-[10px] font-bold font-mono tabular-nums leading-none"
      style={{ color: isUp ? 'var(--ledger-neg)' : 'var(--ledger-pos)' }}
      aria-label={`${isUp ? 'Artış' : 'Azalış'}: %${abs.toFixed(0)}`}
    >
      <span className="text-[9px]">{isUp ? '▲' : '▼'}</span>
      {abs.toFixed(0)}%
    </span>
  );
};

const CategoryCardInner: React.FC<CategoryCardProps> = ({ category, colorIndex, spendPct }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const Icon = getIcon(category.categoryName);
  const color = MUTED_PALETTE[colorIndex % MUTED_PALETTE.length];

  const budgetPct = category.budgetUsedPct;
  const isOverBudget = budgetPct !== undefined && budgetPct > 100;

  const payeeStats = useMemo(() => {
    const stats: Record<string, number> = {};
    category.transactions?.forEach(t => {
      const payee = t.payee_name || 'Bilinmeyen';
      stats[payee] = (stats[payee] || 0) + (-t.amount / 1000);
    });
    return Object.entries(stats)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [category.transactions]);

  const handleToggle = () => setIsExpanded(!isExpanded);
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleToggle(); }
  };

  return (
    <article
      className="overflow-hidden cursor-pointer transition-colors duration-150"
      style={{
        borderTop: '0.5px solid var(--ledger-hairline)',
        borderBottom: '0.5px solid var(--ledger-hairline)',
        marginTop: -0.5,
      }}
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      aria-label={`${category.categoryName}: ${formatCurrency(category.totalAmount)}, ${category.transactions.length} işlem`}
    >
      <div className="flex items-center gap-3 py-3.5 sm:py-4">
        {/* Thin left color bar */}
        <div
          className="w-1 self-stretch rounded-sm flex-shrink-0"
          style={{ background: color }}
          aria-hidden="true"
        />

        {/* Category icon — neutral, no colored background */}
        <div
          className="w-7 h-7 flex items-center justify-center flex-shrink-0"
          style={{ color: 'var(--ledger-ink3)' }}
          aria-hidden="true"
        >
          <Icon size={17} strokeWidth={1.75} />
        </div>

        {/* Name + transaction count */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span
              className="text-[15px] font-semibold truncate"
              style={{ color: 'var(--ledger-ink)' }}
            >
              {category.categoryName}
            </span>
            {isOverBudget && (
              <span
                className="text-[10px] font-bold font-mono tracking-wide"
                style={{ color: 'var(--ledger-neg)' }}
              >
                %{budgetPct} · AŞTI
              </span>
            )}
          </div>
          <div
            className="text-[10px] font-mono tabular-nums mt-0.5"
            style={{ color: 'var(--ledger-ink4)' }}
          >
            {category.transactions.length} işlem
            {category.budgetedAmount && (
              <span> · ₺{category.budgetedAmount.toLocaleString('tr-TR', { maximumFractionDigits: 0 })} bütçe</span>
            )}
          </div>
          {/* Spend-share bar */}
          {spendPct !== undefined && spendPct > 0 && (
            <div
              className="mt-2 h-[2px] rounded-sm overflow-hidden"
              style={{ background: 'var(--ledger-bar)' }}
            >
              <div
                className="h-full rounded-sm transition-all duration-700"
                style={{ width: `${Math.min(spendPct * 3, 100)}%`, background: color }}
              />
            </div>
          )}
        </div>

        {/* Amount + trend */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span
            className="text-[15px] font-mono tabular-nums font-semibold"
            style={{ color: 'var(--ledger-ink)' }}
          >
            <AnimatedCounter value={category.totalAmount} format="currency" duration={500} />
          </span>
          {category.trendPct !== undefined && (
            <TrendBadge pct={category.trendPct} color={color} />
          )}
        </div>

        {/* Expand chevron */}
        {payeeStats.length > 0 && (
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="var(--ledger-ink4)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`flex-shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        )}
      </div>

      {/* Expanded merchant breakdown */}
      <div
        style={{
          maxHeight: isExpanded ? `${payeeStats.length * 48 + 16}px` : '0px',
          overflow: 'hidden',
          transition: 'max-height 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        role="list"
        aria-label={`${category.categoryName} işlem detayları`}
        aria-hidden={!isExpanded}
      >
        <div
          className="pb-3"
          style={{ paddingLeft: '2.25rem', background: 'var(--ledger-sunken)' }}
        >
          {payeeStats.map((stat, index) => (
            <div
              key={index}
              className="flex justify-between items-center py-2 pr-4"
              style={{ borderTop: '0.5px solid var(--ledger-hairline)' }}
              role="listitem"
            >
              <div>
                <div
                  className="text-[13px] font-medium truncate max-w-[200px]"
                  style={{ color: 'var(--ledger-ink2)' }}
                >
                  {stat.name}
                </div>
              </div>
              <span
                className="text-[13px] font-mono tabular-nums font-medium"
                style={{ color: 'var(--ledger-ink2)' }}
              >
                <AnimatedCounter value={stat.total} format="currency" duration={300} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
};

export const CategoryCard = memo(CategoryCardInner);

// Keep the color array export for chart usage
export const CATEGORY_CHART_COLORS = MUTED_PALETTE;
