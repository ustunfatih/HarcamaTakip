import React, { useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import {
  ChevronRight,
  ShoppingCart,
  Car,
  Home,
  Zap,
  HeartPulse,
  ShoppingBag,
  Smartphone,
  Plane,
  GraduationCap,
  PawPrint,
  Gamepad2,
  UtensilsCrossed,
  CreditCard,
  Wallet,
  Baby,
  Gift,
  Music,
  Briefcase,
  Wifi,
  Coffee,
  PiggyBank
} from 'lucide-react';

/**
 * CategoryCard - iOS Design System
 *
 * Design principles applied:
 * - iOS List Cell: 44pt minimum height, proper content insets
 * - Fitts's Law: Large touch target (entire card is tappable)
 * - Typography: 17pt headline, 22pt title, 13px footnote
 * - Liquid Glass: Translucent background with blur
 * - Gestalt Proximity: Related content grouped together
 * - Chevron indicates drill-down (Things 3 style)
 */

interface CategoryCardProps {
  category: CategorySpending;
  gradientClass: string;
}

// iOS Color Palette
const iOS_COLORS = [
  '#007AFF', // Blue
  '#FF9500', // Orange
  '#34C759', // Green
  '#5856D6', // Purple
  '#FF3B30', // Red
  '#5AC8FA', // Cyan
  '#FFCC00', // Yellow
  '#AF52DE', // Magenta
];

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

// Get color based on category index
const getCategoryColor = (index: number) => {
  return iOS_COLORS[index % iOS_COLORS.length];
};

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, gradientClass }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const IconComponent = getCategoryIcon(category.categoryName);

  // Extract color from gradient class for accent
  const accentColor = useMemo(() => {
    if (gradientClass.includes('#007AFF')) return '#007AFF';
    if (gradientClass.includes('#FF9500')) return '#FF9500';
    if (gradientClass.includes('#34C759')) return '#34C759';
    if (gradientClass.includes('#5856D6')) return '#5856D6';
    if (gradientClass.includes('#636366')) return '#636366';
    if (gradientClass.includes('#5AC8FA')) return '#5AC8FA';
    if (gradientClass.includes('#FFCC00')) return '#FFCC00';
    if (gradientClass.includes('#AF52DE')) return '#AF52DE';
    // Default to blue if no match
    return '#007AFF';
  }, [gradientClass]);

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
      className={`${gradientClass} rounded-2xl p-5 text-white shadow-lg transition-all duration-300 cursor-pointer relative overflow-hidden group active:scale-[0.98] hover:shadow-xl ring-1 ring-white/10 h-fit`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      {/* Liquid Glass overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-white/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Content */}
      <div className="flex items-center gap-4 relative z-10">
        {/* Icon Container - 48pt for visual balance */}
        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center flex-shrink-0 shadow-inner border border-white/10">
          <IconComponent size={24} strokeWidth={2} className="text-white" />
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0">
          {/* Category Name - 17px headline */}
          <h3 className="text-[17px] font-semibold truncate mb-0.5 drop-shadow-sm">
            {category.categoryName}
          </h3>
          {/* Transaction Count - 13px footnote */}
          <p className="text-[13px] text-white/70">
            {category.transactions.length} işlem
          </p>
        </div>

        {/* Amount & Chevron */}
        <div className="flex items-center gap-3">
          {/* Amount - 20px bold */}
          <div className="text-[20px] font-bold tabular-nums text-right">
            {formatCurrency(category.totalAmount)}
          </div>

          {/* Chevron Indicator - 44pt touch target */}
          <div className={`
            w-8 h-8 flex items-center justify-center rounded-full
            transition-all duration-300 ease-out
            ${isExpanded
              ? 'rotate-90 bg-white/30'
              : 'bg-white/10'
            }
          `}>
            <ChevronRight size={18} strokeWidth={2.5} />
          </div>
        </div>
      </div>

      {/* Expandable Detail View */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-out ${
          isExpanded ? 'max-h-[500px] opacity-100 mt-4' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/10">
          {/* Payee List - iOS Table Style */}
          <div className="space-y-0">
            {payeeStats.map((stat, index) => (
              <div
                key={index}
                className={`flex items-center justify-between py-3 ${
                  index !== payeeStats.length - 1 ? 'border-b border-white/10' : ''
                }`}
              >
                {/* Payee Name - 15px body */}
                <span className="text-[15px] text-white/90 truncate flex-1 mr-3">
                  {stat.name}
                </span>
                {/* Amount - 15px bold */}
                <span className="text-[15px] font-semibold tabular-nums text-white">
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
