import { AnimatePresence } from 'framer-motion';
import { useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { PageTransition, directionBetween, type NavDirection } from '@/components/motion';
import Dashboard from '@/pages/Dashboard';
import Transactions from '@/pages/Transactions';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import Backup from '@/pages/Backup';
import Categories from '@/pages/Categories';

export function AnimatedRoutes() {
  const location = useLocation();
  const prev = useRef(location.pathname);
  const dirRef = useRef<NavDirection>('none');
  if (prev.current !== location.pathname) {
    dirRef.current = directionBetween(prev.current, location.pathname);
    prev.current = location.pathname;
  }
  const direction = dirRef.current;

  const wrap = (node: JSX.Element, exitScale = false) => (
    <PageTransition direction={direction} exitScale={exitScale}>
      {node}
    </PageTransition>
  );

  return (
    <div className="relative h-full overflow-hidden">
      {/* custom= feeds the NEW direction to the exiting page so both move consistently, in parallel. */}
      <AnimatePresence initial={false} custom={direction}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={wrap(<Dashboard />, true)} />
          <Route path="/transactions" element={wrap(<Transactions />)} />
          <Route path="/reports" element={wrap(<Reports />)} />
          <Route path="/settings" element={wrap(<Settings />)} />
          <Route path="/backup" element={wrap(<Backup />)} />
          <Route path="/categories" element={wrap(<Categories />)} />
          <Route path="*" element={wrap(<Dashboard />, true)} />
        </Routes>
      </AnimatePresence>
    </div>
  );
}
