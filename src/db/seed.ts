import type { Category } from './types';

const c = (id: string, type: Category['type'], icon: string, color: string, order: number): Category => ({
  id, type, nameKey: `categories.${id}`, icon, color, builtIn: true, order,
});

export const DEFAULT_CATEGORIES: Category[] = [
  c('food', 'expense', 'ShoppingBasket', '#E11D48', 0),
  c('rent', 'expense', 'Home', '#7C3AED', 1),
  c('utilities', 'expense', 'Zap', '#F59E0B', 2),
  c('transport', 'expense', 'Bus', '#0EA5E9', 3),
  c('education', 'expense', 'GraduationCap', '#6366F1', 4),
  c('health', 'expense', 'HeartPulse', '#EF4444', 5),
  c('shopping', 'expense', 'ShoppingBag', '#EC4899', 6),
  c('family', 'expense', 'Users', '#0F766E', 7),
  c('mobile', 'expense', 'Smartphone', '#14B8A6', 8),
  c('other', 'expense', 'Ellipsis', '#64748B', 9),
  c('salary', 'income', 'Wallet', '#059669', 0),
  c('business', 'income', 'Briefcase', '#0D9488', 1),
  c('remittance', 'income', 'Send', '#10B981', 2),
  c('gift', 'income', 'Gift', '#F59E0B', 3),
];
