import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { cn } from '@/lib/utils';

/**
 * One shared indicator that physically travels between tabs, so "where am I" is never ambiguous.
 * 'pill' = soft gold wash behind the item (sidebar); 'bar' = glowing gold bar under the label (bottom nav).
 */
export function NavIndicator({ layoutId, className, variant = 'pill' }: { layoutId: string; className?: string; variant?: 'pill' | 'bar' }) {
  const reduced = useReducedMotion();
  const transition = reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out };
  if (variant === 'bar') {
    return (
      <motion.span
        layoutId={reduced ? undefined : layoutId}
        transition={transition}
        className={cn('nav-glow-bar absolute inset-x-0 bottom-1 mx-auto h-[3px] w-6 rounded-full', className)}
      />
    );
  }
  return (
    <motion.span
      layoutId={reduced ? undefined : layoutId}
      transition={transition}
      className={cn('absolute inset-0 -z-10 rounded-btn', className)}
      style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 14%, transparent)', boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--brand-primary) 30%, transparent)' }}
    />
  );
}
