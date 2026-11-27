import { Home, ListOrdered, PieChart, Settings as SettingsIcon, type LucideIcon } from 'lucide-react';

export interface NavItem { to: string; labelKey: string; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/transactions', labelKey: 'nav.transactions', icon: ListOrdered },
  { to: '/reports', labelKey: 'nav.reports', icon: PieChart },
  { to: '/settings', labelKey: 'nav.settings', icon: SettingsIcon },
];

export const isActive = (pathname: string, to: string): boolean => (to === '/' ? pathname === '/' : pathname.startsWith(to));
