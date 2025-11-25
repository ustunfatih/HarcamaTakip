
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

interface CategoryCardProps {
  category: CategorySpending;
  gradientClass: string;
}

// Helper to determine icon based on category name keywords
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

  return Wallet; // Default fallback
};

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, gradientClass }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Determine Icon
  const IconComponent = getCategoryIcon(category.categoryName);

  // Aggregate transactions by Payee
  const payeeStats = useMemo(() => {
    const stats: Record<string, number> = {};
    
    category.transactions.forEach(t => {
      const payee = t.payee_name || 'Bilinmeyen Satıcı';
      // Use net spending: Inflows decrease the total
      const amount = -t.amount / 1000;
      stats[payee] = (stats[payee] || 0) + amount;
    });

    return Object.entries(stats)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [category.transactions]);

  // Generate an array for the pattern grid
  // Use a denser grid for a better tiled effect
  const patternItems = useMemo(() => Array.from({ length: 200 }), []);

  return (
    <div 
      className={`${gradientClass} rounded-2xl p-6 text-white shadow-lg transition-all duration-300 cursor-pointer mb-4 relative overflow-hidden group hover:scale-[1.01] hover:shadow-xl ring-1 ring-white/10`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      {/* 
        Louis Vuitton Style Pattern Overlay 
        - Tiled small icons in the empty space (mostly right side).
        - Mask: Fades from transparent (left) to visible (right/center).
        - Opacity: 40% (opacity-40).
        - Pattern is rotated 45 degrees.
      */}
      <div 
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
        style={{ 
            // Start fading in from 20% width, fully visible by 70% width.
            // This leaves the left side (text area) clear.
            maskImage: 'linear-gradient(to right, transparent 20%, black 70%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 20%, black 70%)'
        }}
      >
        <div 
            // Rotated inner container with icons
            // Denser grid (gap-6) and smaller icons (size 16)
            className="w-[250%] h-[250%] -ml-[50%] -mt-[50%] flex flex-wrap gap-6 justify-center content-center opacity-40 transform -rotate-45"
        >
            {patternItems.map((_, i) => (
                <IconComponent key={i} size={16} strokeWidth={2.5} className="flex-shrink-0 text-white" />
            ))}
        </div>
      </div>

      {/* Glossy reflection effect and noise texture overlay for more premium feel */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/15 to-transparent pointer-events-none z-0"></div>
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/20 rounded-full blur-3xl pointer-events-none z-0 mix-blend-overlay"></div>

      <div className="flex justify-between items-start relative z-10">
        <div className="flex-1 pr-4">
          <div className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-1.5 drop-shadow-sm">Kategori</div>
          <h3 className="text-2xl font-bold mb-1 tracking-tight drop-shadow-md leading-tight relative">{category.categoryName}</h3>
          <div className="text-3xl font-black drop-shadow-lg tracking-tight relative">{formatCurrency(category.totalAmount)}</div>
        </div>

        <div className="flex flex-col items-end justify-between h-full min-h-[80px]">
           {/* Liquid Glass Expand Button */}
           <div className={`
                w-10 h-10 flex items-center justify-center rounded-full
                transition-all duration-500 ease-spring
                backdrop-blur-md border border-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.15)]
                ${isExpanded 
                    ? 'rotate-90 bg-white/30 shadow-inner text-white' 
                    : 'bg-white/10 hover:bg-white/20 text-white/90'
                }
           `}>
             <ChevronRight size={20} strokeWidth={3} />
           </div>
        </div>
      </div>

      {/* Expanded Content: Aggregated Payee List */}
      <div 
        className={`mt-0 overflow-hidden transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[1000px] opacity-100 pt-5' : 'max-h-0 opacity-0'}`}
      >
        <div className="bg-black/20 rounded-xl p-4 backdrop-blur-xl border border-white/10 shadow-inner relative z-10">
          <table className="w-full text-sm font-medium text-white/95">
             <tbody>
               {payeeStats.map((stat, index) => (
                 <tr key={index} className="border-b border-white/10 last:border-0 hover:bg-white/5 transition-colors">
                   <td className="py-2.5 pr-2 truncate max-w-[140px] opacity-90">{stat.name}</td>
                   <td className="py-2.5 text-right font-bold tabular-nums tracking-wide">{formatCurrency(stat.total)}</td>
                 </tr>
               ))}
             </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
