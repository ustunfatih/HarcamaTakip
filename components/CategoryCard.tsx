import React, { useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { ChevronRight, ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag, Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed, CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { Text, Currency } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';

const ACCENT_COLORS = [
  { surface: 'var(--accent-surface-blue, rgba(0, 122, 255, 0.12))', ink: 'var(--accent-ink-blue, #007AFF)' }, // Blue
  { surface: 'var(--accent-surface-green, rgba(52, 199, 89, 0.12))', ink: 'var(--accent-ink-green, #34C759)' }, // Green
  { surface: 'var(--accent-surface-red, rgba(255, 59, 48, 0.12))', ink: 'var(--accent-ink-red, #FF3B30)' }, // Red
  { surface: 'var(--accent-surface-orange, rgba(255, 149, 0, 0.12))', ink: 'var(--accent-ink-orange, #FF9500)' }, // Orange
  { surface: 'var(--accent-surface-purple, rgba(175, 82, 222, 0.12))', ink: 'var(--accent-ink-purple, #AF52DE)' }, // Purple
  { surface: 'var(--accent-surface-pink, rgba(255, 45, 85, 0.12))', ink: 'var(--accent-ink-pink, #FF2D55)' }  // Pink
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
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, colorIndex }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const Icon = getIcon(category.categoryName);
  const color = ACCENT_COLORS[colorIndex % ACCENT_COLORS.length];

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
      className="overflow-hidden cursor-pointer"
      onClick={handleToggle}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      aria-label={`${category.categoryName}: ${formatCurrency(category.totalAmount)}, ${category.transactions.length} işlem`}
    >
      <div className="flex items-center p-4 gap-4">
        {/* Category Icon */}
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 touch-target"
          style={{ backgroundColor: color.surface }}
        >
          <AccessibleIcon label={category.categoryName} size={24}>
            <Icon size={24} color={color.ink} />
          </AccessibleIcon>
        </div>

        {/* Category Info */}
        <div className="flex-1 min-w-0">
          <Text
            as="span"
            variant="headline"
            className="block uppercase truncate"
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

        {/* Amount and Expand Icon */}
        <div className="flex items-center gap-3">
          <Currency
            value={category.totalAmount}
            variant="headline"
            className="font-bold"
          />
          <ChevronRight
            size={16}
            className={`text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Expanded Payee List */}
      {isExpanded && (
        <div
          className="px-4 pb-4 animate-glass-slide-up space-y-1"
          role="list"
          aria-label={`${category.categoryName} işlem detayları`}
        >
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
              <Currency
                value={stat.total}
                variant="footnote"
                className="font-bold"
              />
            </div>
          ))}
        </div>
      )}
    </GlassEffect>
  );
};

export const CATEGORY_CHART_COLORS = ACCENT_COLORS.map(c => c.ink);
