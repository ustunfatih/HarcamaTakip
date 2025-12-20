import React, { useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import {
  ChevronRight, ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag,
  Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed,
  CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank
} from 'lucide-react';

// HIG-aligned color palette matching the donut chart
const CATEGORY_COLORS = [
  { bg: '#FCD34D', text: '#78350F', light: 'rgba(252, 211, 77, 0.15)' }, // Amber
  { bg: '#10B981', text: '#FFFFFF', light: 'rgba(16, 185, 129, 0.15)' }, // Emerald
  { bg: '#EC4899', text: '#FFFFFF', light: 'rgba(236, 72, 153, 0.15)' }, // Pink
  { bg: '#007AFF', text: '#FFFFFF', light: 'rgba(0, 122, 255, 0.15)' },  // Blue (iOS)
  { bg: '#8B5CF6', text: '#FFFFFF', light: 'rgba(139, 92, 246, 0.15)' }, // Violet
  { bg: '#F97316', text: '#FFFFFF', light: 'rgba(249, 115, 22, 0.15)' }, // Orange
];

interface CategoryCardProps {
  category: CategorySpending;
  colorIndex: number;
}

const getCategoryIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('market') || n.includes('gıda') || n.includes('bakkal')) return ShoppingCart;
  if (n.includes('yemek') || n.includes('restoran') || n.includes('kafe')) return UtensilsCrossed;
  if (n.includes('kahve')) return Coffee;
  if (n.includes('araba') || n.includes('yakıt') || n.includes('benzin') || n.includes('ulaşım') || n.includes('taksi')) return Car;
  if (n.includes('kira') || n.includes('ev') || n.includes('aidat') || n.includes('mobilya')) return Home;
  if (n.includes('fatura') || n.includes('elektrik') || n.includes('su') || n.includes('gaz')) return Zap;
  if (n.includes('internet') || n.includes('telefon') || n.includes('iletişim')) return Wifi;
  if (n.includes('sağlık') || n.includes('ilaç') || n.includes('hastane') || n.includes('doktor')) return HeartPulse;
  if (n.includes('giyim') || n.includes('kıyafet') || n.includes('alışveriş') || n.includes('ayakkabı')) return ShoppingBag;
  if (n.includes('teknoloji') || n.includes('elektronik') || n.includes('bilgisayar') || n.includes('yazılım')) return Smartphone;
  if (n.includes('tatil') || n.includes('seyahat') || n.includes('uçak') || n.includes('otel')) return Plane;
  if (n.includes('eğitim') || n.includes('okul') || n.includes('kurs') || n.includes('kitap')) return GraduationCap;
  if (n.includes('hayvan') || n.includes('kedi') || n.includes('köpek') || n.includes('veteriner')) return PawPrint;
  if (n.includes('eğlence') || n.includes('oyun') || n.includes('sinema') || n.includes('etkinlik') || n.includes('hobi')) return Gamepad2;
  if (n.includes('çocuk') || n.includes('bebek') || n.includes('bakıcı')) return Baby;
  if (n.includes('hediye') || n.includes('bağış')) return Gift;
  if (n.includes('müzik') || n.includes('spotify') || n.includes('konser')) return Music;
  if (n.includes('iş') || n.includes('ofis')) return Briefcase;
  if (n.includes('birikim') || n.includes('yatırım')) return PiggyBank;
  if (n.includes('kredi') || n.includes('kart') || n.includes('borç')) return CreditCard;
  return Wallet;
};

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, colorIndex }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const IconComponent = getCategoryIcon(category.categoryName);
  const color = CATEGORY_COLORS[colorIndex % CATEGORY_COLORS.length];

  const payeeStats = useMemo(() => {
    const stats: Record<string, number> = {};
    category.transactions.forEach(t => {
      const payee = t.payee_name || 'Bilinmeyen Satıcı';
      const amount = -t.amount / 1000;
      stats[payee] = (stats[payee] || 0) + amount;
    });
    return Object.entries(stats)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [category.transactions]);

  return (
    <div
      className="liquid-glass overflow-hidden cursor-pointer haptic-card"
      onClick={() => setIsExpanded(!isExpanded)}
      role="button"
      aria-expanded={isExpanded}
      aria-label={`${category.categoryName}: ${formatCurrency(category.totalAmount)}`}
    >
      {/* Main Card Content */}
      <div className="flex items-center p-4 gap-4">
        {/* Color Indicator & Icon */}
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm"
          style={{ backgroundColor: color.bg }}
        >
          <IconComponent
            size={24}
            strokeWidth={2}
            style={{ color: color.text }}
          />
        </div>

        {/* Category Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-hig-headline text-dssLabel dark:text-white truncate mb-0.5">
            {category.categoryName}
          </h3>
          <p className="text-hig-footnote text-dssSecondaryLabel">
            {category.transactions.length} işlem
          </p>
        </div>

        {/* Amount & Expand */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <div className="text-hig-headline text-dssLabel dark:text-white tabular-nums">
              {formatCurrency(category.totalAmount)}
            </div>
          </div>
          <div
            className={`
              w-7 h-7 flex items-center justify-center rounded-full
              bg-black/5 dark:bg-white/10 
              transition-transform duration-300 ease-spring
              ${isExpanded ? 'rotate-90' : ''}
            `}
          >
            <ChevronRight size={16} className="text-dssSecondaryLabel" />
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      <div
        className={`
          overflow-hidden transition-all duration-300 ease-spring
          ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}
        `}
      >
        <div className="px-4 pb-4">
          {/* Separator */}
          <div className="h-px bg-black/5 dark:bg-white/10 mb-3" />

          {/* Payee List */}
          <div
            className="rounded-xl overflow-hidden"
            style={{ backgroundColor: color.light }}
          >
            {payeeStats.map((stat, index) => (
              <div
                key={index}
                className={`
                  flex justify-between items-center px-4 py-3
                  ${index < payeeStats.length - 1 ? 'border-b border-black/5 dark:border-white/5' : ''}
                `}
              >
                <span className="text-hig-body text-dssLabel dark:text-white truncate pr-4 max-w-[180px]">
                  {stat.name}
                </span>
                <span className="text-hig-body font-semibold text-dssLabel dark:text-white tabular-nums flex-shrink-0">
                  {formatCurrency(stat.total)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// Export colors for use in PieChart
export const CATEGORY_CHART_COLORS = CATEGORY_COLORS.map(c => c.bg);