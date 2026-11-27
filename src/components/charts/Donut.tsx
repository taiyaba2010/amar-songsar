import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT, STAGGER } from '@/lib/motion';

export interface DonutSegment { id: string; value: number; color: string }

interface DonutProps { segments: DonutSegment[]; size?: number; delay?: number; center?: React.ReactNode; redrawKey?: string }

/** Segments draw one after another (50ms stagger) so proportions are read in order, largest first. */
export function Donut({ segments, size = 160, delay = 0, center, redrawKey = '' }: DonutProps) {
  const reduced = useReducedMotion();
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 42;
  const gap = segments.length > 1 ? 0.006 : 0;
  let acc = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth={12} />
        {total > 0 &&
          segments.map((seg, i) => {
            const frac = seg.value / total;
            const start = acc;
            acc += frac;
            return (
              <motion.circle
                key={`${redrawKey}-${seg.id}`}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth={12}
                style={{ rotate: start * 360, transformOrigin: '50px 50px' }}
                initial={{ pathLength: reduced ? Math.max(0, frac - gap) : 0 }}
                animate={{ pathLength: Math.max(0, frac - gap) }}
                transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out, delay: delay + i * STAGGER.donutSegments }}
              />
            );
          })}
      </svg>
      {center && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center}</div>}
    </div>
  );
}
