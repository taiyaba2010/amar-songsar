import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { NavIndicator } from '@/components/motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { Fab } from './Fab';
import { NAV_ITEMS, isActive } from './navItems';

export function BottomNav() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const left = NAV_ITEMS.slice(0, 2);
  const right = NAV_ITEMS.slice(2);

  const renderItem = (item: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(pathname, item.to);
    const Icon = item.icon;
    return (
      <NavLink key={item.to} to={item.to} className="relative isolate flex h-14 flex-1 flex-col items-center justify-center rounded-btn" aria-current={active ? 'page' : undefined}>
        {active && <NavIndicator layoutId="bottom-nav-pill" className="mx-1 my-1" />}
        <motion.span
          animate={reduced ? undefined : active ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={reduced ? INSTANT : { duration: 0.3, ease: EASE.spring }}
          className={active ? 'text-brand-primary' : 'text-muted'}
        >
          <Icon size={22} strokeWidth={active ? 2.4 : 2} />
        </motion.span>
        <span className="h-4">
          <AnimatePresence initial={false}>
            {active && (
              <motion.span
                key="label"
                className="block text-[11px] font-medium text-brand-primary"
                initial={{ opacity: 0, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out }}
              >
                {t(item.labelKey)}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </NavLink>
    );
  };

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg items-center px-2">
        {left.map(renderItem)}
        <div className="flex w-16 justify-center">
          <Fab className="-mt-7" />
        </div>
        {right.map(renderItem)}
      </div>
    </nav>
  );
}
