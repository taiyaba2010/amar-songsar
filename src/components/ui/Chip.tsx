import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface ChipProps { selected: boolean; onClick: () => void; children: ReactNode; color?: string; popScale?: number; className?: string; dot?: boolean }

/** Selection pops (1→peak→1) so the tap registers even in peripheral vision; background crossfades. */
export function Chip({ selected, onClick, children, color = 'var(--brand-primary)', popScale = 1.06, className, dot = true }: ChipProps) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      animate={reduced ? undefined : selected ? { scale: [1, popScale, 1] } : { scale: 1 }}
      transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.spring }}
      className={cn('relative inline-flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-3 text-sm', selected ? 'border-transparent font-semibold text-on-primary' : 'border-border bg-field text-text', className)}
    >
      <motion.span
        className="absolute inset-0 -z-0"
        style={{ background: 'var(--chip-on)' }}
        initial={false}
        animate={{ opacity: selected ? 1 : 0 }}
        transition={reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {/* Gold is the selection colour; a custom colour (a category's) stays visible as a small dot. */}
        {dot && color !== 'var(--brand-primary)' && <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color, boxShadow: '0 0 0 1px rgba(0,0,0,0.15)' }} aria-hidden />}
        {children}
      </span>
    </motion.button>
  );
}
