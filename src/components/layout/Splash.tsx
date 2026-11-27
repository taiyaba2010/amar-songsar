import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { Logo } from './Logo';

export function Splash() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <motion.div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-bg" exit={{ opacity: 0, transition: reduced ? INSTANT : { duration: DURATION.standard } }}>
      <motion.div initial={reduced ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out }}>
        <Logo height={110} layoutId="app-logo" />
      </motion.div>
      <motion.p className="text-muted" initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={reduced ? INSTANT : { duration: DURATION.standard, delay: 0.2 }}>
        {t('app.tagline')}
      </motion.p>
    </motion.div>
  );
}
