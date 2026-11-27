import { motion, useAnimationControls } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { useUI } from '@/stores/ui';

/** Press → squash → overshoot → settle: a tactile "yes" before the sheet lifts. */
export function Fab({ className }: { className?: string }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const openAdd = useUI((s) => s.openAdd);

  const press = async (): Promise<void> => {
    if (!reduced) {
      controls.stop();
      await controls.start({ scale: 0.9, transition: { duration: 0.08, ease: EASE.in } });
      void controls.start({ scale: [0.9, 1.05, 1], transition: { duration: 0.3, times: [0, 0.67, 1], ease: EASE.spring } });
    }
    openAdd();
  };

  return (
    <motion.button
      type="button"
      aria-label={t('nav.add')}
      animate={controls}
      onClick={() => void press()}
      className={cn('fab-theme flex h-[60px] w-[60px] items-center justify-center rounded-full', className)}
    >
      <Plus size={30} strokeWidth={2.6} />
    </motion.button>
  );
}
