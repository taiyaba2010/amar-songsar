import { Briefcase, Bus, Circle, Ellipsis, Gift, GraduationCap, HeartPulse, Home, Send, ShoppingBag, ShoppingBasket, Smartphone, Tag, Users, Wallet, Zap, type LucideIcon } from 'lucide-react';

/** Explicit map (not lucide's full `icons` export) keeps ~1MB of unused icons out of the bundle. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Briefcase, Bus, Circle, Ellipsis, Gift, GraduationCap, HeartPulse, Home, Send, ShoppingBag, ShoppingBasket, Smartphone, Tag, Users, Wallet, Zap,
};

export function CategoryIcon({ name, color, size = 18 }: { name: string; color: string; size?: number }) {
  const Icon = CATEGORY_ICONS[name] ?? Circle;
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn" style={{ backgroundColor: `${color}1F`, color }}>
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}
