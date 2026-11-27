import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { INSTANT, SPRING } from '@/lib/motion';

/** Thumb springs (200ms) so the switch feels physical; track color crossfades in 150ms via CSS. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-7 w-12 shrink-0 rounded-full transition-colors ease-out"
      style={{ transitionDuration: reduced ? '0ms' : '150ms', backgroundColor: checked ? 'var(--brand-primary)' : 'color-mix(in srgb, var(--text-muted) 35%, transparent)' }}
    >
      <motion.span
        className="absolute top-1 h-5 w-5 rounded-full bg-white shadow"
        animate={{ left: checked ? 24 : 4 }}
        initial={false}
        transition={reduced ? INSTANT : SPRING.thumb}
      />
    </button>
  );
}
