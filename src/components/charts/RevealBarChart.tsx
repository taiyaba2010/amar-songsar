import { motion } from 'framer-motion';
import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, type TooltipProps } from 'recharts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EASE, INSTANT } from '@/lib/motion';
import type { Bucket } from '@/lib/aggregate';

interface BarShapeProps { x?: number; y?: number; width?: number; height?: number; fill?: string; index?: number }

interface RevealBarChartProps { data: Bucket[]; labelFor: (key: string) => string; money: (n: number) => string; incomeLabel: string; expenseLabel: string }

/** Tooltip rises 12px into place so the value appears to come *from* the bar. */
function SlideTooltip({ active, payload, label, money, labelFor, reduced }: TooltipProps<number, string> & { money: (n: number) => string; labelFor: (k: string) => string; reduced: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <motion.div
      key={String(label)}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? INSTANT : { duration: 0.15, ease: EASE.out }}
      className="card px-3 py-2 text-xs"
    >
      <div className="mb-1 font-medium">{labelFor(String(label))}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="num tabular" style={{ color: p.color }}>
          {p.name}: {money(Number(p.value ?? 0))}
        </div>
      ))}
    </motion.div>
  );
}

export function RevealBarChart({ data, labelFor, money, incomeLabel, expenseLabel }: RevealBarChartProps) {
  const reduced = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  // Hovered/tapped bar grows 4px so the selection is unmistakable.
  const shape = (props: unknown) => {
    const p = props as BarShapeProps;
    const lift = hover === p.index && !reduced ? 4 : 0;
    const h = Math.max(0, (p.height ?? 0) + lift);
    return (
      <motion.rect
        x={p.x}
        width={p.width}
        rx={4}
        fill={p.fill}
        initial={false}
        animate={{ y: (p.y ?? 0) - lift, height: h }}
        transition={reduced ? INSTANT : { duration: 0.15, ease: EASE.out }}
      />
    );
  };

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} onMouseMove={(s) => setHover(typeof s.activeTooltipIndex === 'number' ? s.activeTooltipIndex : null)} onMouseLeave={() => setHover(null)} barGap={2}>
        <XAxis dataKey="key" tickFormatter={labelFor} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={16} />
        <Tooltip cursor={{ fill: 'transparent' }} content={<SlideTooltip money={money} labelFor={labelFor} reduced={reduced} />} isAnimationActive={false} />
        <Bar dataKey="income" name={incomeLabel} fill="var(--income)" shape={shape} isAnimationActive={false} />
        <Bar dataKey="expense" name={expenseLabel} fill="var(--expense)" shape={shape} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
