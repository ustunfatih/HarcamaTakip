import {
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
  PiggyBank,
  type LucideIcon,
} from 'lucide-react';

export const getCategoryIcon = (name: string): LucideIcon => {
  const value = name.toLowerCase();
  if (value.match(/market|gıda|bakkal/)) return ShoppingCart;
  if (value.match(/yemek|restoran|kafe|gurme/)) return UtensilsCrossed;
  if (value.includes('kahve')) return Coffee;
  if (value.match(/araba|yakıt|ulaşım|taksi/)) return Car;
  if (value.match(/kira|ev|aidat/)) return Home;
  if (value.match(/fatura|elektrik|su|gaz/)) return Zap;
  if (value.match(/internet|telefon|gsm/)) return Wifi;
  if (value.match(/sağlık|ilaç|hastane/)) return HeartPulse;
  if (value.match(/giyim|alışveriş|ayakkabı/)) return ShoppingBag;
  if (value.match(/teknoloji|elektronik|uygulama/)) return Smartphone;
  if (value.match(/tatil|seyahat|uçak/)) return Plane;
  if (value.match(/eğitim|okul|kitap/)) return GraduationCap;
  if (value.match(/hayvan|kedi|köpek/)) return PawPrint;
  if (value.match(/eğlence|oyun|sinema|hobi/)) return Gamepad2;
  if (value.match(/çocuk|bebek/)) return Baby;
  if (value.includes('hediye')) return Gift;
  if (value.match(/müzik|spotify/)) return Music;
  if (value.match(/iş|ofis/)) return Briefcase;
  if (value.match(/birikim|yatırım/)) return PiggyBank;
  if (value.match(/kredi|kart|borç/)) return CreditCard;
  return Wallet;
};
