import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

export type ShieldState = 'idle' | 'busy' | 'success';

const SHIELD = 'M32 6 52 14v16c0 13-8.5 22.5-20 28C20.5 52.5 12 43 12 30V14z';

/**
 * The shield is the metaphor for "your data is safe":
 * busy = a ring draws around it; success = the shield re-draws itself + one green glow.
 */
export function ShieldStatus({ state }: { state: ShieldState }) {
  const reduced = useReducedMotion();
  return (
    <div className="relative mx-auto h-28 w-28">
      {state === 'success' && !reduced && (
        // Single glow pulse (600ms per spec) — a one-off celebration, not looping motion.
        <motion.span className="absolute inset-0 rounded-full" style={{ backgroundColor: 'var(--income)' }} initial={{ opacity: 0.35, scale: 0.8 }} animate={{ opacity: 0, scale: 1.35 }} transition={{ duration: 0.6, ease: EASE.out }} />
      )}
      <svg viewBox="0 0 64 64" className="relative h-full w-full">
        <circle cx="32" cy="32" r="30" fill="none" stroke="var(--border)" strokeWidth="2" />
        {state === 'busy' && (
          <motion.circle
            cx="32" cy="32" r="30" fill="none" stroke="var(--brand-primary)" strokeWidth="2.5" strokeLinecap="round"
            style={{ rotate: -90, transformOrigin: '32px 32px' }}
            initial={{ pathLength: 0 }}
            animate={reduced ? { pathLength: 1 } : { pathLength: [0, 1], rotate: [-90, 270] }}
            transition={reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out, repeat: Infinity, repeatType: 'loop' }}
          />
        )}
        <motion.path
          key={state}
          d={SHIELD}
          fill={state === 'success' ? 'color-mix(in srgb, var(--income) 14%, transparent)' : 'none'}
          stroke={state === 'success' ? 'var(--income)' : 'var(--brand-primary)'}
          strokeWidth="3"
          strokeLinejoin="round"
          initial={{ pathLength: state === 'success' && !reduced ? 0 : 1 }}
          animate={{ pathLength: 1 }}
          transition={reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out }}
        />
        {state === 'success' && (
          <motion.path d="M23 32l6 6 12-12" fill="none" stroke="var(--income)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out, delay: 0.2 }} />
        )}
      </svg>
    </div>
  );
}
