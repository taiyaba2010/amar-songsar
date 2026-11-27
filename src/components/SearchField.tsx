import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';

/** Focus is shown by the border thickening inward (no layout shift) and the magnifier turning to "look". */
export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const tr = reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out };
  return (
    <motion.label
      className="flex h-12 items-center gap-2 rounded-btn bg-surface px-3"
      initial={false}
      animate={{ boxShadow: focused ? 'inset 0 0 0 2px var(--brand-primary)' : 'inset 0 0 0 1px var(--border)' }}
      transition={tr}
    >
      <motion.span animate={{ rotate: focused ? 90 : 0 }} transition={tr} className={focused ? 'text-brand-primary' : 'text-muted'}>
        <Search size={20} />
      </motion.span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        className="h-full flex-1 bg-transparent outline-none placeholder:text-muted"
      />
    </motion.label>
  );
}
