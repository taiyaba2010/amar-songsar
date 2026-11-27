import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** One shared pill that physically travels between tabs, so "where am I" is never ambiguous. */
export function NavIndicator({ layoutId, className }: { layoutId: string; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      layoutId={reduced ? undefined : layoutId}
      transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
      className={cn('absolute inset-0 -z-10 rounded-btn bg-brand-primary/12', className)}
      style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 14%, transparent)' }}
    />
  );
}
