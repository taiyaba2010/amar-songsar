import type { Transition } from 'framer-motion';

/** Duration tokens in seconds (Framer) — mirror tailwind transitionDuration. */
export const DURATION = {
  instant: 0.1,
  micro: 0.18,
  standard: 0.28,
  hero: 0.36,
  /** Hard cap from motion rule #2 — no transition may exceed this. */
  max: 0.4,
} as const;

/** Count-ups are a numeric tween, not a layout animation; spec fixes them at 700ms. */
export const COUNT_UP_MS = 700;

export type CubicBezier = [number, number, number, number];

export const EASE: { out: CubicBezier; in: CubicBezier; spring: CubicBezier } = {
  out: [0.22, 1, 0.36, 1],
  in: [0.55, 0, 1, 0.45],
  spring: [0.34, 1.56, 0.64, 1],
};

export const STAGGER = {
  dashboardCards: 0.06,
  recentList: 0.04,
  transactions: 0.03,
  chips: 0.025,
  settingsRows: 0.03,
  donutSegments: 0.05,
} as const;

/** Clamp any duration to the 400ms ceiling. */
export const clampDuration = (s: number): number => Math.min(s, DURATION.max);

export const t = (duration: number, ease: CubicBezier = EASE.out, delay = 0): Transition => ({
  duration: clampDuration(duration),
  ease,
  delay,
});

/** Physical springs, tuned so they settle inside the 400ms budget. */
export const SPRING = {
  pop: { type: 'spring', stiffness: 520, damping: 22, mass: 0.7 } as Transition,
  thumb: { type: 'spring', stiffness: 700, damping: 34, duration: 0.2 } as Transition,
  snapBack: { type: 'spring', stiffness: 600, damping: 38 } as Transition,
};

/** Transition used when reduced motion is on: everything renders instantly. */
export const INSTANT: Transition = { duration: 0 };
