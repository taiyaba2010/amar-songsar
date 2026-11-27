import { AnimatePresence, motion } from 'framer-motion';
import { HardDriveUpload } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { runBackup } from '@/backup';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { sleep } from '@/lib/utils';
import { useUI } from '@/stores/ui';

/** A dot orbits the icon while saving (work is happening *to* this item), then a check confirms it. */
export function BackupNowButton() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const pushToast = useUI((s) => s.pushToast);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');

  const go = async (): Promise<void> => {
    if (state !== 'idle') return;
    setState('busy');
    try {
      await Promise.all([runBackup({ download: true }), sleep(reduced ? 0 : 400)]);
      setState('done');
      pushToast({ kind: 'success', message: t('backup.success') });
      await sleep(1200);
    } catch {
      pushToast({ kind: 'error', message: t('backup.failed') });
    } finally {
      setState('idle');
    }
  };

  return (
    <button type="button" onClick={() => void go()} className="flex w-full items-center gap-3 py-3 text-left">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-btn text-brand-primary" style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 14%, transparent)' }}>
        <AnimatePresence mode="wait" initial={false}>
          {state === 'done' ? (
            <motion.svg key="ok" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }} />
            </motion.svg>
          ) : (
            <motion.span key="icon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={reduced ? INSTANT : { duration: DURATION.instant }}>
              <HardDriveUpload size={18} />
            </motion.span>
          )}
        </AnimatePresence>
        {state === 'busy' && !reduced && (
          <motion.span className="absolute inset-[-4px]" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.4, ease: 'linear' }}>
            <span className="absolute left-1/2 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-brand-accent" />
          </motion.span>
        )}
      </span>
      <span className="flex-1">{state === 'busy' ? t('backup.inProgress') : t('settings.backupNow')}</span>
    </button>
  );
}
