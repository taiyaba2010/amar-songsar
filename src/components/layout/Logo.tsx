import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

const BASE = import.meta.env.BASE_URL;
const RATIO = 908 / 411; // wordmark artwork aspect, reserved up front so nothing shifts while it loads

/**
 * Brand wordmark (house + coin + "আমার সংসার" artwork). Two baked variants so the navy
 * lettering stays readable on the dark theme. layoutId lets the splash wordmark fly into the header.
 */
export function Logo({ height = 40, layoutId }: { height?: number; layoutId?: string }) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const style = { height, width: Math.round(height * RATIO) };
  return (
    <motion.div
      layoutId={reduced ? undefined : layoutId}
      transition={reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out }}
      style={style}
      className="shrink-0"
      role="img"
      aria-label={t('app.name')}
    >
      <img src={`${BASE}brand/wordmark-light.png`} alt="" draggable={false} className="h-full w-full object-contain dark:hidden" />
      <img src={`${BASE}brand/wordmark-dark.png`} alt="" draggable={false} className="hidden h-full w-full object-contain dark:block" />
    </motion.div>
  );
}
