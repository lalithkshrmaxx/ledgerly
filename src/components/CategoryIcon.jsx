import {
  Utensils,
  ShoppingCart,
  Car,
  Home,
  Zap,
  ShoppingBag,
  HeartPulse,
  Film,
  Plane,
  GraduationCap,
  Repeat,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Wallet,
} from 'lucide-react';

const ICON_MAP = {
  Utensils,
  ShoppingCart,
  Car,
  Home,
  Zap,
  ShoppingBag,
  HeartPulse,
  Film,
  Plane,
  GraduationCap,
  Repeat,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Wallet,
};

export function CategoryIcon({ name, size = 16, color }) {
  const Icon = ICON_MAP[name] || MoreHorizontal;
  return <Icon size={size} color={color} strokeWidth={2} />;
}
