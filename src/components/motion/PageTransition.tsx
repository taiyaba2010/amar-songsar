import { motion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE } from '@/lib/motion';

export type NavDirection = 'deeper' | 'back' | 'sibling' | 'none';

/** Route depth decides direction: spatial model = deeper pages live to the right. */
export const ROUTE_DEPTH: Record<string, number> = {
  '/': 0,
  '/transactions': 1,
  '/reports': 1,
  '/settings': 1,
  '/backup': 2,
  '/categories': 2,
};

export function directionBetween(from: string, to: string): NavDirection {
  if (from === to) return 'none';
  const a = ROUTE_DEPTH[from] ?? 1;
  const b = ROUTE_DEPTH[to] ?? 1;
  if (b > a) return 'deeper';
  if (b < a) return 'back';
  return 'sibling';
}

const tr = { duration: DURATION.standard, ease: EASE.out };

const variants: Variants = {
  initial: (d: NavDirection) => (d === 'deeper' ? { x: '100%', opacity: 1 } : d === 'back' ? { x: '-30%', opacity: 0 } : { opacity: 0 }),
  animate: { x: 0, opacity: 1, scale: 1, transition: tr },
  exit: (d: NavDirection) =>
    d === 'deeper' ? { x: '-30%', opacity: 0, transition: tr } : d === 'back' ? { x: '100%', opacity: 1, transition: tr } : { opacity: 0, transition: tr },
};

interface PageTransitionProps { children: ReactNode; direction: NavDirection; exitScale?: boolean }

/**
 * Each page is absolutely positioned so exit and enter run in parallel without layout shift.
 * Framer retargets in-flight values, so a second tap mid-transition never tears.
 */
export function PageTransition({ children, direction, exitScale = false }: PageTransitionProps) {
  const reduced = useReducedMotion();
  if (reduced) return <div className="absolute inset-0 overflow-y-auto">{children}</div>;
  return (
    <motion.div
      className="absolute inset-0 overflow-y-auto bg-bg will-change-transform"
      custom={direction}
      variants={exitScale && direction === 'sibling' ? { ...variants, exit: { opacity: 0, scale: 0.98, transition: tr } } : variants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}
