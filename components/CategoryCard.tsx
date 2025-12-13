import React, { useState, useMemo } from 'react';
import { CategorySpending } from '../types';
import { formatCurrency } from '../utils';
import { 
  ChevronRight, ShoppingCart, Car, Home, Zap, HeartPulse, ShoppingBag, 
  Smartphone, Plane, GraduationCap, PawPrint, Gamepad2, UtensilsCrossed, 
  CreditCard, Wallet, Baby, Gift, Music, Briefcase, Wifi, Coffee, PiggyBank 
} from 'lucide-react';

interface CategoryCardProps {
  category: CategorySpending;
  gradientClass: string;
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

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, gradientClass }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const IconComponent = getCategoryIcon(category.categoryName);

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

  const patternItems = useMemo(() => Array.from({ length: 250 }), []);

  return (
    <div 
      className={`${gradientClass} relative overflow-hidden group cursor-pointer mb-4
        rounded-[16px] /* Continuous corner radius */
        shadow-[0_8px_16px_-6px_rgba(0,0,0,0.15)] dark:shadow-black/50
        transition-all duration-300 ease-spring active:scale-[0.98]
        ring-1 ring-white/10 dark:ring-white/5
      `}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      {/* Background Pattern - Subtle Louis Vuitton Style */}
      <div 
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
        style={{ 
            maskImage: 'linear-gradient(to right, transparent 20%, black 70%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 20%, black 70%)'
        }}
      >
        <div className="w-[200%] h-[200%] -ml-[25%] -mt-[25%] flex flex-wrap gap-6 justify-center content-center opacity-[0.25] transform -rotate-45">
            {patternItems.map((_, i) => (
                <IconComponent key={i} size={18} strokeWidth={2.5} className="flex-shrink-0 text-white" />
            ))}
        </div>
      </div>

      {/* Lighting overlay */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-0" />

      {/* Card Content */}
      <div className="flex justify-between items-start relative z-10 p-[16px]">
        <div className="flex-1 pr-4">
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-90 mb-1.5 drop-shadow-sm">Kategori</div>
          <h3 className="text-[20px] leading-tight font-bold mb-1 tracking-tight drop-shadow-md">{category.categoryName}</h3>
          <div className="text-[28px] leading-none font-bold tracking-tight drop-shadow-lg">{formatCurrency(category.totalAmount)}</div>
        </div>

        {/* Expand Icon */}
        <div className="flex flex-col items-end justify-center h-full min-h-[60px]">
           <div className={`
                w-8 h-8 flex items-center justify-center rounded-full
                transition-all duration-300 ease-spring
                backdrop-blur-md border border-white/20
                ${isExpanded 
                    ? 'rotate-90 bg-white/30 text-white' 
                    : 'bg-white/10 text-white/90'
                }
           `}>
             <ChevronRight size={18} strokeWidth={3} />
           </div>
        </div>
      </div>

      {/* Details Section - Spring Animation */}
      <div 
        className={`overflow-hidden transition-all duration-500 ease-spring ${isExpanded ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="px-[16px] pb-[16px] pt-2">
            <div className="bg-white/10 dark:bg-black/20 rounded-[12px] p-4 backdrop-blur-xl border border-white/10">
            <table className="w-full text-sm font-medium text-white/95">
                <tbody>
                {payeeStats.map((stat, index) => (
                    <tr key={index} className="border-b border-white/10 last:border-0">
                        <td className="py-3 pr-2 truncate max-w-[140px] opacity-90">{stat.name}</td>
                        <td className="py-3 text-right font-bold tabular-nums tracking-wide">{formatCurrency(stat.total)}</td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
        </div>
      </div>
    </div>
  );
};