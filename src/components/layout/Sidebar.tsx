import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { HardDriveDownload } from 'lucide-react';
import { NavIndicator } from '@/components/motion';
import { Logo } from './Logo';
import { Fab } from './Fab';
import { NAV_ITEMS, isActive } from './navItems';

export function Sidebar() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const items = [...NAV_ITEMS, { to: '/backup', labelKey: 'nav.backup', icon: HardDriveDownload }];
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-6 border-r border-border glass-blur bg-[color-mix(in_srgb,var(--bg)_45%,transparent)] p-5 md:flex">
      <div className="flex items-center gap-3">
        <Logo height={56} />
      </div>
      <nav className="flex flex-col gap-1">
        {items.map((item) => {
          const active = isActive(pathname, item.to);
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={`relative isolate flex h-11 items-center gap-3 rounded-btn px-3 ${active ? 'text-brand-primary font-medium' : 'text-muted'}`}>
              {active && <NavIndicator layoutId="sidebar-pill" />}
              <Icon size={20} />
              {t(item.labelKey)}
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-auto flex justify-end">
        <Fab />
      </div>
    </aside>
  );
}
