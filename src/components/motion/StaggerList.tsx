import { motion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE } from '@/lib/motion';

interface StaggerListProps {
  children: ReactNode;
  stagger: number;
  delay?: number;
  className?: string;
  as?: 'div' | 'ul';
}

/** Parent that cascades its children in so the eye reads top-to-bottom. */
export function StaggerList({ children, stagger, delay = 0, className, as = 'div' }: StaggerListProps) {
  const reduced = useReducedMotion();
  const variants: Variants = {
    hidden: {},
    show: { transition: reduced ? { duration: 0 } : { staggerChildren: stagger, delayChildren: delay } },
  };
  const Comp = as === 'ul' ? motion.ul : motion.div;
  return (
    <Comp className={className} variants={variants} initial={reduced ? false : 'hidden'} animate="show">
      {children}
    </Comp>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  x?: number;
  y?: number;
  duration?: number;
  as?: 'div' | 'li';
}

export function StaggerItem({ children, className, x = 0, y = 0, duration = DURATION.standard, as = 'div' }: StaggerItemProps) {
  const reduced = useReducedMotion();
  const variants: Variants = {
    hidden: { opacity: 0, x, y },
    show: { opacity: 1, x: 0, y: 0, transition: reduced ? { duration: 0 } : { duration, ease: EASE.out } },
  };
  const Comp = as === 'li' ? motion.li : motion.div;
  return (
    <Comp className={className} variants={variants}>
      {children}
    </Comp>
  );
}
