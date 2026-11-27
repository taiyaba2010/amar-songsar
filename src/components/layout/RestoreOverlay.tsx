import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useUI } from '@/stores/ui';
import { Logo } from './Logo';

/** Full-screen "fresh start" beat after restore so the user knows the whole app changed. */
export function RestoreOverlay() {
  const reduced = useReducedMotion();
  const show = useUI((s) => s.restoreOverlay);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-bg"
          initial={{ opacity: reduced ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.3 }}
        >
          <Logo height={96} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
