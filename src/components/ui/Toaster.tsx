import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { useUI, type Toast } from '@/stores/ui';

/** Undo countdown ring: a progress indicator, not decoration, so it intentionally spans the full 5s window. */
function UndoRing({ durationMs }: { durationMs: number }) {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 -rotate-90">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={2.5} />
      <motion.circle
        cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"
        initial={{ pathLength: 1 }}
        animate={{ pathLength: reduced ? 1 : 0 }}
        transition={reduced ? INSTANT : { duration: durationMs / 1000, ease: 'linear' }}
      />
    </svg>
  );
}

function ToastView({ toast }: { toast: Toast }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const dismiss = useUI((s) => s.dismissToast);
  const isError = toast.kind === 'error';
  return (
    <motion.div
      layout={!reduced}
      role={isError ? 'alert' : 'status'}
      className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-card bg-slate-900 px-4 py-3 text-white shadow-soft dark:bg-slate-100 dark:text-slate-900"
      initial={reduced ? false : { y: 16, opacity: 0 }}
      animate={
        reduced
          ? { y: 0, opacity: 1 }
          : isError
            ? { y: 0, opacity: 1, x: [0, -4, 4, -2, 0], transition: { y: { duration: DURATION.standard, ease: EASE.out }, opacity: { duration: DURATION.micro }, x: { duration: 0.25, delay: DURATION.micro } } }
            : { y: 0, opacity: 1, transition: { duration: DURATION.standard, ease: EASE.out } }
      }
      exit={reduced ? { opacity: 0, transition: INSTANT } : { y: 16, opacity: 0, transition: { duration: 0.25, ease: EASE.in } }}
    >
      {toast.kind === 'success' && <CheckCircle2 size={20} className="text-income" />}
      {isError && <AlertCircle size={20} className="text-expense" />}
      <span className="flex-1 text-sm">{toast.message}</span>
      {toast.kind === 'undo' && toast.onUndo && (
        <button
          type="button"
          className="flex items-center gap-2 text-sm font-semibold text-brand-accent"
          onClick={() => {
            toast.onUndo?.();
            dismiss(toast.id);
          }}
        >
          <UndoRing durationMs={toast.durationMs} />
          {t('common.undo')}
        </button>
      )}
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastView key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
