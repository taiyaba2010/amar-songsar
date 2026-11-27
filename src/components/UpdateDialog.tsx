import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, ShieldCheck, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { grantInstallPermission, snoozeUpdate, startUpdate, useUpdate } from '@/update/updater';

/** Glass dialog for the in-app updater: offer → download progress → (permission explainer) → system installer. */
export function UpdateDialog() {
  const { t, i18n } = useTranslation();
  const { digits } = useLang();
  const reduced = useReducedMotion();
  const { open, manifest, phase, progress, error, installed } = useUpdate();
  const busy = phase === 'downloading' || phase === 'installing';
  const notes = manifest ? (i18n.language === 'en' ? manifest.notesEn ?? manifest.notes : manifest.notes) : '';

  const close = (): void => {
    if (busy) return;
    void snoozeUpdate();
  };

  return (
    <Dialog.Root open={open && manifest !== null} onOpenChange={(o) => !o && close()}>
      <AnimatePresence>
        {open && manifest && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[60] bg-black" initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} exit={{ opacity: 0 }} transition={reduced ? INSTANT : { duration: DURATION.standard }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="glass glass-blur glass-solid glass-hero fixed left-1/2 top-1/2 z-[61] w-[min(92vw,400px)] rounded-card p-5"
                initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
                style={{ x: '-50%', y: '-50%' }}
              >
                <div className="mb-3 flex items-center gap-3">
                  <span className="fab-theme flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ animation: 'none' }}>
                    <Sparkles size={22} />
                  </span>
                  <div className="min-w-0">
                    <Dialog.Title className="font-display theme-text text-xl">{t('update.title')}</Dialog.Title>
                    <div className="num text-xs text-muted">
                      {installed ? `${digits(installed.versionName)} → ` : ''}
                      {digits(manifest.versionName)}
                    </div>
                  </div>
                </div>

                {notes && <p className="mb-3 whitespace-pre-line text-sm">{notes}</p>}

                {phase === 'permission' ? (
                  <div className="space-y-3">
                    <p className="rounded-btn bg-field p-3 text-sm">
                      <ShieldCheck size={16} className="mr-1 inline text-brand-primary" />
                      {t('update.permissionExplain')}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" onClick={close}>{t('update.later')}</Button>
                      <Button onClick={() => void grantInstallPermission()}>{t('update.allow')}</Button>
                    </div>
                  </div>
                ) : busy ? (
                  <div className="space-y-2">
                    <div className="h-2.5 overflow-hidden rounded-full bg-field">
                      <motion.div className="btn-theme h-full rounded-full" initial={false} animate={{ width: `${Math.round((phase === 'installing' ? 1 : progress) * 100)}%` }} transition={reduced ? INSTANT : { duration: 0.2 }} />
                    </div>
                    <div className="num text-center text-xs text-muted">
                      {phase === 'installing' ? t('update.installing') : t('update.downloading', { p: digits(Math.round(progress * 100)) })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {phase === 'error' && <p className="text-sm text-expense">{t(error === 'checksum' ? 'update.errorChecksum' : 'update.errorNetwork')}</p>}
                    <p className="text-xs text-muted">{t('update.installHint')}</p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Button variant="outline" onClick={close}>{t('update.later')}</Button>
                      <Button onClick={() => void startUpdate()}>
                        <Download size={18} /> {t('update.now')}
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
