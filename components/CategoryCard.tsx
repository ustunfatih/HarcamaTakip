import React, { memo, useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { ChevronRight, TrendingUp, TrendingDown, ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag, Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed, CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { Text } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';
import { AnimatedCounter } from './AnimatedCounter';

const ACCENT_COLORS = [
  { surface: 'rgba(47, 107, 255, 0.16)', ink: 'var(--neo-blue, #2F6BFF)' },
  { surface: 'rgba(32, 217, 255, 0.18)', ink: 'var(--neo-cyan, #20D9FF)' },
  { surface: 'rgba(124, 255, 107, 0.18)', ink: 'var(--neo-lime, #7CFF6B)' },
  { surface: 'rgba(255, 181, 71, 0.2)', ink: 'var(--neo-amber, #FFB547)' },
  { surface: 'rgba(255, 107, 107, 0.18)', ink: 'var(--neo-coral, #FF6B6B)' },
  { surface: 'rgba(255, 90, 182, 0.18)', ink: 'var(--neo-magenta, #FF5AB6)' }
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
  return Wallet;
};

interface CategoryCardProps {
  category: CategorySpending;
  colorIndex: number;
  /** Share of total spending 0-100 for the spending bar */
  spendPct?: number;
}

<<<<<<< Updated upstream
// Budget status: left border color (4px — bolder accent)
const getBudgetBorderStyle = (budgetUsedPct?: number) => {
  if (budgetUsedPct === undefined) return { borderLeft: '4px solid var(--theme-accent, #A855F7)' };
  if (budgetUsedPct > 100) return { borderLeft: '4px solid var(--neo-coral, #FF6B6B)' };
  if (budgetUsedPct > 80) return { borderLeft: '4px solid var(--neo-amber, #FFB547)' };
  return { borderLeft: '4px solid var(--neo-lime, #7CFF6B)' };
=======
// Budget status: left border color
const getBudgetBorderStyle = (budgetUsedPct?: number) => {
  if (budgetUsedPct === undefined) return {};
  if (budgetUsedPct > 100) return { borderLeft: '3px solid var(--neo-coral, #FF6B6B)' };
  if (budgetUsedPct > 80) return { borderLeft: '3px solid var(--neo-amber, #FFB547)' };
  return { borderLeft: '3px solid var(--neo-lime, #7CFF6B)' };
>>>>>>> Stashed changes
};

// Trend badge: only show if change is meaningful (> 5%)
const TrendBadge = ({ pct }: { pct: number }) => {
  const abs = Math.abs(pct);
  if (abs < 5) return null;
  const isUp = pct > 0;
  const isWarning = pct > 30;
  const TIcon = isUp ? TrendingUp : TrendingDown;
  const color = isUp
    ? isWarning ? 'text-[#ef4444]' : 'text-[#f59e0b]'
    : 'text-[#22c55e]';
  return (
    <span
      className={`flex items-center gap-0.5 text-[10px] font-black leading-none ${color}`}
      aria-label={`${isUp ? 'Artış' : 'Azalış'}: %${abs.toFixed(0)}`}
    >
      <TIcon size={10} aria-hidden="true" />
      {abs.toFixed(0)}%
    </span>
  );
};

<<<<<<< Updated upstream
const CategoryCardInner: React.FC<CategoryCardProps> = ({ category, colorIndex, spendPct }) => {
=======
const CategoryCardInner: React.FC<CategoryCardProps> = ({ category, colorIndex }) => {
>>>>>>> Stashed changes
  const [isExpanded, setIsExpanded] = useState(false);
  const Icon = getIcon(category.categoryName);
  const color = ACCENT_COLORS[colorIndex % ACCENT_COLORS.length];
  const budgetBorderStyle = getBudgetBorderStyle(category.budgetUsedPct);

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
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <GlassEffect
      as="article"
      variant="regular"
      interactive
      className="overflow-hidden cursor-pointer neo-glass"
<<<<<<< Updated upstream
      style={{
        ...budgetBorderStyle,
        /* Ambient glow behind card using category color */
        boxShadow: `0 2px 20px ${color.surface}, 0 1px 0 rgba(255,255,255,0.08) inset`,
      }}
=======
      style={budgetBorderStyle}
>>>>>>> Stashed changes
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      aria-label={`${category.categoryName}: ${formatCurrency(category.totalAmount)}, ${category.transactions.length} işlem`}
    >
<<<<<<< Updated upstream
      <div className="flex items-center px-4 pt-4 pb-3 gap-4">
      {/* Category Icon */}
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 touch-target"
        style={{ backgroundColor: color.surface }}
      >
        <AccessibleIcon label={category.categoryName} size={22}>
          <Icon size={22} color={color.ink} />
=======
      <div className="flex items-center p-4 gap-4">
      {/* Category Icon */}
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 touch-target"
        style={{ backgroundColor: color.surface }}
      >
        <AccessibleIcon label={category.categoryName} size={24}>
          <Icon size={24} color={color.ink} />
>>>>>>> Stashed changes
        </AccessibleIcon>
      </div>

      {/* Category Info */}
      <div className="flex-1 min-w-0">
        <Text
          as="span"
          variant="headline"
          className="block uppercase truncate font-display"
        >
          {category.categoryName}
        </Text>
        <Text
          variant="caption2"
          color="tertiary"
          className="block uppercase font-semibold"
        >
          {category.transactions.length} İŞLEM
        </Text>
      </div>

      {/* Amount, Trend Badge and Expand Icon */}
      <div className="flex items-center gap-2">
        <div className="flex flex-col items-end gap-0.5">
          <AnimatedCounter
            value={category.totalAmount}
            format="currency"
            duration={500}
<<<<<<< Updated upstream
            className="text-[19px] font-black tracking-tighter font-display"
=======
            className="text-[17px] font-bold tracking-tighter font-display"
>>>>>>> Stashed changes
          />
          {category.trendPct !== undefined && <TrendBadge pct={category.trendPct} />}
        </div>
        <ChevronRight
          size={16}
          className={`text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
          aria-hidden="true"
        />
      </div>
      </div>

<<<<<<< Updated upstream
      {/* Spending bar */}
      {spendPct !== undefined && spendPct > 0 && (
        <div className="mx-4 mb-3 h-1 rounded-full bg-black/5 dark:bg-white/8 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.min(spendPct, 100)}%`,
              background: color.ink,
              opacity: 0.7,
            }}
          />
        </div>
      )}

=======
>>>>>>> Stashed changes
      {/* Expanded Payee List — CSS transition (no Framer Motion dep on critical path) */}
      <div
        style={{
          maxHeight: isExpanded ? `${payeeStats.length * 52 + 32}px` : '0px',
          overflow: 'hidden',
          transition: 'max-height 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        role="list"
        aria-label={`${category.categoryName} işlem detayları`}
        aria-hidden={!isExpanded}
      >
        <div className="px-4 pb-4 space-y-1">
          <div className="h-px bg-black/5 dark:bg-white/10 mb-3" aria-hidden="true" />
          {payeeStats.map((stat, index) => (
            <div
              key={index}
              className="flex justify-between items-center py-2 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              role="listitem"
            >
              <Text
                variant="footnote"
                color="secondary"
                className="uppercase truncate max-w-[200px] font-semibold"
              >
                {stat.name}
              </Text>
              <AnimatedCounter
                value={stat.total}
                format="currency"
                duration={300}
                className="text-[12px] font-bold"
              />
            </div>
          ))}
        </div>
      </div>
    </GlassEffect>
  );
};

export const CategoryCard = memo(CategoryCardInner);

export const CATEGORY_CHART_COLORS = ACCENT_COLORS.map(c => c.ink);
