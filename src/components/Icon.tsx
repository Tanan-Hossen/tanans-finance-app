import React from 'react';
import {
  UtensilsCrossed,
  ShoppingCart,
  ShoppingBag,
  Car,
  Bus,
  Fuel,
  Home,
  Zap,
  Wifi,
  Smartphone,
  Pill,
  Heart,
  GraduationCap,
  BookOpen,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Coffee,
  Plane,
  Shirt,
  Tv,
  Music,
  Camera,
  PiggyBank,
  Wallet,
  CreditCard,
  Coins,
  Building2,
  MoreHorizontal,
  type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  UtensilsCrossed,
  ShoppingCart,
  ShoppingBag,
  Car,
  Bus,
  Fuel,
  Home,
  Zap,
  Wifi,
  Smartphone,
  Pill,
  Heart,
  GraduationCap,
  BookOpen,
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Coffee,
  Plane,
  Shirt,
  Tv,
  Music,
  Camera,
  PiggyBank,
  Wallet,
  CreditCard,
  Coins,
  Building2,
  MoreHorizontal,
};

export const CATEGORY_ICON_NAMES = Object.keys(ICON_MAP);

export const CATEGORY_COLORS = [
  '#10B981', '#059669', '#14B8A6', '#06B6D4', '#0EA5E9',
  '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#EC4899',
  '#F43F5E', '#EF4444', '#F97316', '#F59E0B', '#EAB308',
  '#64748B',
];

export function CategoryIcon({
  name,
  size = 20,
  className,
  strokeWidth = 2,
}: {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const IconComp = ICON_MAP[name] ?? MoreHorizontal;
  return <IconComp size={size} className={className} strokeWidth={strokeWidth} />;
}
