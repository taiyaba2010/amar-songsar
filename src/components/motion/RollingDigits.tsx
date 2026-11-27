import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

/**
 * Mechanical-counter display: each character slot keys on (index, char) so only the
 * changed digit rolls — old slides up and out, new slides in from below.
 */
export function RollingDigits({ text, className }: { text: string; className?: string }) {
  const reduced = useReducedMotion();
  const chars = text.split('');
  return (
    <span className={`num tabular inline-flex overflow-hidden py-[0.12em] leading-[1.3] ${className ?? ''}`} aria-live="polite" aria-label={text}>
      {chars.map((ch, i) => (
        <span key={i} className="relative inline-block" style={{ minWidth: ch === ',' || ch === '.' ? '0.3em' : '0.6em', textAlign: 'center' }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={`${i}-${ch}`}
              className="inline-block"
              initial={reduced ? false : { y: '70%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? undefined : { y: '-70%', opacity: 0 }}
              transition={reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
