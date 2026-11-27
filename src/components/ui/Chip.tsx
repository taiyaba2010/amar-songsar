import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface ChipProps { selected: boolean; onClick: () => void; children: ReactNode; color?: string; popScale?: number; className?: string }

/** Selection pops (1→peak→1) so the tap registers even in peripheral vision; background crossfades. */
export function Chip({ selected, onClick, children, color = 'var(--brand-primary)', popScale = 1.06, className }: ChipProps) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      animate={reduced ? undefined : selected ? { scale: [1, popScale, 1] } : { scale: 1 }}
      transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.spring }}
      className={cn('relative inline-flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-3 text-sm', selected ? 'border-transparent text-white' : 'border-border bg-surface text-text', className)}
    >
      <motion.span
        className="absolute inset-0 -z-0"
        style={{ backgroundColor: color }}
        initial={false}
        animate={{ opacity: selected ? 1 : 0 }}
        transition={reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </motion.button>
  );
}
