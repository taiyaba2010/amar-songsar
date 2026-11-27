import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AddTransactionSheet } from '@/pages/AddTransaction';
import { TxActionsSheet } from '@/components/TxActionsSheet';
import { Toaster } from '@/components/ui/Toaster';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSettings } from '@/stores/settings';
import { AnimatedRoutes } from './AnimatedRoutes';
import { BottomNav } from './BottomNav';
import { RestoreOverlay } from './RestoreOverlay';
import { Sidebar } from './Sidebar';
import { Splash } from './Splash';

export function AppShell() {
  const reduced = useReducedMotion();
  const [splash, setSplash] = useState(true);
  const langFading = useSettings((s) => s.langFading);
  useEffect(() => {
    const id = window.setTimeout(() => setSplash(false), reduced ? 0 : 1100);
    return () => window.clearTimeout(id);
  }, [reduced]);

  return (
    <LayoutGroup>
      <div className="flex h-full bg-bg">
        <Sidebar />
        <motion.main
          className="relative h-full flex-1 pb-[calc(72px+env(safe-area-inset-bottom))] md:pb-0"
          animate={{ opacity: langFading ? 0 : 1 }}
          transition={{ duration: reduced ? 0 : 0.1 }}
        >
          {!splash && <AnimatedRoutes />}
        </motion.main>
        <BottomNav />
      </div>
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      <AddTransactionSheet />
      <TxActionsSheet />
      <Toaster />
      <RestoreOverlay />
    </LayoutGroup>
  );
}
