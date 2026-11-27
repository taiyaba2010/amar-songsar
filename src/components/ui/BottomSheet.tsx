import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

interface BottomSheetProps { open: boolean; onClose: () => void; title: string; children: ReactNode; onExitComplete?: () => void }

/** Radix provides focus-trap/escape/aria; Framer owns the motion via forceMount. */
export function BottomSheet({ open, onClose, title, children, onExitComplete }: BottomSheetProps) {
  const reduced = useReducedMotion();
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-black"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="safe-bottom fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92vh] w-full max-w-lg overflow-y-auto glass glass-blur glass-solid rounded-b-none rounded-t-sheet border-b-0 p-5 outline-none"
                style={{ ['--safe-pad-b' as string]: '20px' }}
                initial={{ y: '100%' }}
                animate={{ y: 0, transition: reduced ? INSTANT : { duration: 0.32, ease: EASE.out } }}
                exit={{ y: '100%', transition: reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.in } }}
              >
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-muted/30" />
                <Dialog.Title className="font-display mb-4 text-lg">{title}</Dialog.Title>
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
