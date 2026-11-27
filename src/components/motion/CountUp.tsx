import { animate, useMotionValue, useMotionValueEvent } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { COUNT_UP_MS, EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface CountUpProps {
  value: number;
  format: (n: number) => string;
  /** ms; dashboard uses 700 per spec, report totals use 200. */
  durationMs?: number;
  delayMs?: number;
  className?: string;
  /** Change to force a replay from 0 (e.g. after restore). */
  replayKey?: number;
}

/** Numbers that count make a total feel earned; tabular-nums keeps width fixed so nothing jitters. */
export function CountUp({ value, format, durationMs = COUNT_UP_MS, delayMs = 0, className, replayKey = 0 }: CountUpProps) {
  const reduced = useReducedMotion();
  const mv = useMotionValue(reduced ? value : 0);
  const [text, setText] = useState(() => format(reduced ? value : 0));
  const lastReplay = useRef(replayKey);

  useMotionValueEvent(mv, 'change', (v) => setText(format(Math.round(v))));

  useEffect(() => {
    if (reduced) {
      mv.set(value);
      setText(format(value));
      return;
    }
    if (lastReplay.current !== replayKey) {
      lastReplay.current = replayKey;
      mv.set(0);
    }
    // animate() retargets from the current value, so rapid changes never stack or tear.
    const controls = animate(mv, value, { duration: durationMs / 1000, ease: EASE.out, delay: delayMs / 1000 });
    return () => controls.stop();
  }, [value, reduced, durationMs, delayMs, replayKey, mv, format]);

  return <span className={cn('num tabular', className)}>{text}</span>;
}
