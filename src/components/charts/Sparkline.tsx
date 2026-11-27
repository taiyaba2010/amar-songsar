import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

interface SparklineProps { income: number[]; expense: number[]; height?: number; delay?: number }

function toPath(values: number[], max: number, w: number, h: number): string {
  if (values.length === 0) return '';
  const step = values.length > 1 ? w / (values.length - 1) : w;
  return values
    .map((v, i) => {
      const x = i * step;
      const y = h - (max === 0 ? 0 : (v / max) * (h - 6)) - 3;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/** Lines draw on (pathLength 0→1) after the cards settle, guiding the eye from totals to trend. */
export function Sparkline({ income, expense, height = 120, delay = 0 }: SparklineProps) {
  const reduced = useReducedMotion();
  const w = 320;
  const max = Math.max(1, ...income, ...expense);
  const paths = useMemo(() => ({ inc: toPath(income, max, w, height), exp: toPath(expense, max, w, height) }), [income, expense, max, height]);
  const tr = (d: number) => (reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out, delay: d });
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="h-[120px] w-full" preserveAspectRatio="none" aria-hidden>
      <motion.path d={paths.inc} fill="none" stroke="var(--income)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={tr(delay)} />
      <motion.path d={paths.exp} fill="none" stroke="var(--expense)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={tr(delay + 0.06)} />
    </svg>
  );
}
