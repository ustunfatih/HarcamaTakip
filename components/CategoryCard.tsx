import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { ChevronRight, ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag, Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed, CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank } from 'lucide-react';
import { GlassEffect } from './ui/GlassEffect';
import { Text, Currency } from './ui/Typography';
import { AccessibleIcon } from './ui/AccessibleIcon';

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
    <motion.div layout transition={{ type: 'spring', stiffness: 250, damping: 24 }}>
      <GlassEffect
        as="article"
        variant="regular"
        interactive
        className="overflow-hidden cursor-pointer neo-glass"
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
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              className="px-4 pb-4 space-y-1"
              role="list"
              aria-label={`${category.categoryName} işlem detayları`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="h-px bg-black/5 dark:bg-white/10 mb-3" aria-hidden="true" />
              {payeeStats.map((stat, index) => (
                <motion.div
                  key={index}
                  className="flex justify-between items-center py-2 px-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  role="listitem"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, delay: index * 0.02 }}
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
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassEffect>
    </motion.div>
  );
};

export const CATEGORY_CHART_COLORS = ACCENT_COLORS.map(c => c.ink);
