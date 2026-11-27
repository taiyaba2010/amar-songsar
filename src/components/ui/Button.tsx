import { cva, type VariantProps } from 'class-variance-authority';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { forwardRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/utils';

const buttonVariants = cva('inline-flex items-center justify-center gap-2 rounded-btn font-medium transition-colors duration-micro ease-out disabled:opacity-50', {
  variants: {
    variant: {
      primary: 'bg-brand-primary text-white',
      accent: 'bg-brand-accent text-slate-900',
      ghost: 'bg-transparent text-text hover:bg-black/5 dark:hover:bg-white/5',
      outline: 'border border-border bg-surface text-text',
      danger: 'bg-expense text-white',
    },
    size: { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4', lg: 'h-12 px-5 text-base', icon: 'h-10 w-10' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export type ButtonProps = HTMLMotionProps<'button'> & VariantProps<typeof buttonVariants>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => {
  const reduced = useReducedMotion();
  return <motion.button ref={ref} whileTap={reduced ? undefined : { scale: 0.97 }} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = 'Button';
