import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { cn } from '@/lib/utils';

export type MorphState = 'idle' | 'loading' | 'success';

interface MorphButtonProps {
  state: MorphState;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
}

/** The button becomes its own progress indicator, so the user's eye never has to move. */
export function MorphButton({ state, onClick, children, className, disabled, type = 'button' }: MorphButtonProps) {
  const reduced = useReducedMotion();
  const tr = reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out };
  const compact = state !== 'idle';
  return (
    <div className="flex justify-center">
      <motion.button
        type={type}
        layout={!reduced}
        transition={tr}
        onClick={onClick}
        disabled={disabled || state !== 'idle'}
        aria-busy={state === 'loading'}
        className={cn(
          'relative flex h-12 items-center justify-center overflow-hidden btn-theme font-semibold text-on-primary disabled:opacity-90',
          compact ? 'w-12 rounded-full' : 'w-full rounded-btn',
          className,
        )}
        whileTap={reduced || compact ? undefined : { scale: 0.97 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {state === 'idle' && (
            <motion.span key="label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduced ? INSTANT : { duration: DURATION.micro }}>
              {children}
            </motion.span>
          )}
          {state === 'loading' && (
            <motion.span
              key="spin"
              className="block h-5 w-5 rounded-full border-2 border-white/40 border-t-white"
              initial={{ opacity: 0 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, rotate: 360 }}
              exit={{ opacity: 0 }}
              transition={reduced ? INSTANT : { rotate: { repeat: Infinity, ease: 'linear', duration: 0.4 }, opacity: { duration: DURATION.micro } }}
            />
          )}
          {state === 'success' && (
            <motion.svg key="check" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }} />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
