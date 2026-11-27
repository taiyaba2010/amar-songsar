import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { FolderOpen, Upload, Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { applyBackup, chooseBackupFolder, downloadText, getBackupFolder, loadSnapshot, pickBackupFile, runBackup, type BackupFile, type BackupFolder, type ValidationResult } from '@/backup';
import { PageHeader } from '@/components/layout/PageHeader';
import { ShieldStatus, type ShieldState } from '@/components/ShieldStatus';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { IS_NATIVE } from '@/lib/platform';
import { sleep } from '@/lib/utils';
import { useBackupLogs, useSnapshots } from '@/stores/data';
import { useSettings } from '@/stores/settings';
import { useUI } from '@/stores/ui';

export default function Backup() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const { digits, date } = useLang();
  const logs = useBackupLogs();
  const snapshots = useSnapshots();
  const pushToast = useUI((s) => s.pushToast);
  const triggerRestoreReplay = useUI((s) => s.triggerRestoreReplay);
  const reloadSettings = useSettings((s) => s.load);

  const [folder, setFolder] = useState<BackupFolder | null>(null);
  const [shield, setShield] = useState<ShieldState>('idle');
  const [preview, setPreview] = useState<BackupFile | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    void getBackupFolder().then(setFolder);
  }, []);

  const backup = async (): Promise<void> => {
    if (shield === 'busy') return;
    setShield('busy');
    try {
      await Promise.all([runBackup({ download: true }), sleep(reduced ? 0 : 600)]);
      setShield('success');
      pushToast({ kind: 'success', message: t('backup.success') });
      window.setTimeout(() => setShield('idle'), 2200);
    } catch {
      setShield('idle');
      pushToast({ kind: 'error', message: t('backup.failed') });
    }
  };

  const handleResult = (res: ValidationResult | null): void => {
    if (!res) return;
    if (!res.ok) return pushToast({ kind: 'error', message: res.error === 'checksum' ? t('backup.checksum') : t('backup.invalid') });
    setPreview(res.file);
  };

  const confirmRestore = async (): Promise<void> => {
    if (!preview) return;
    setRestoring(true);
    try {
      await applyBackup(preview);
      await reloadSettings();
      setPreview(null);
      navigate('/');
      triggerRestoreReplay();
      pushToast({ kind: 'success', message: t('backup.restoreSuccess') });
    } catch {
      pushToast({ kind: 'error', message: t('toast.error') });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={t('backup.title')} back />
      <div className="space-y-4 px-4">
        <Card className="space-y-4 text-center">
          {/* HERO: the shield. Its state is the whole story of this screen. */}
          <ShieldStatus state={shield} />
          <p className="text-sm text-muted">{t('backup.subtitle')}</p>
          <Button className="w-full" size="lg" onClick={() => void backup()} disabled={shield === 'busy'}>
            {shield === 'busy' ? t('backup.inProgress') : t('backup.backupNow')}
          </Button>
          <p className="text-xs text-muted">{t('backup.keep')}</p>
        </Card>

        {IS_NATIVE && (
          <Card className="flex items-center gap-3">
            <FolderOpen className="text-brand-primary" size={22} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{t('backup.folder')}</div>
              <div className="truncate text-xs text-muted">{folder ? folder.name : t('backup.noFolder')}</div>
            </div>
            <Button size="sm" variant="outline" onClick={() => void chooseBackupFolder().then((f) => f && setFolder(f)).catch(() => undefined)}>
              {t('backup.chooseFolder')}
            </Button>
          </Card>
        )}

        <Button variant="outline" className="w-full" size="lg" onClick={() => void pickBackupFile().then(handleResult).catch(() => pushToast({ kind: 'error', message: t('backup.invalid') }))}>
          <Upload size={18} /> {t('backup.restore')}
        </Button>

        <Card>
          <div className="mb-2 text-sm font-medium">{t('backup.history')}</div>
          <ul className="divide-y divide-border text-sm">
            {(IS_NATIVE ? [] : snapshots ?? []).map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <span className="num flex-1 truncate text-xs">{s.fileName}</span>
                <button type="button" className="text-brand-primary" aria-label={t('backup.download')} onClick={() => downloadText(s.fileName, s.json, 'application/json')}><Download size={16} /></button>
                <button type="button" className="text-xs text-brand-primary" onClick={() => s.id !== undefined && void loadSnapshot(s.id).then(handleResult)}>{t('backup.restore')}</button>
              </li>
            ))}
            {IS_NATIVE &&
              (logs ?? []).map((l) => (
                <li key={l.id} className="flex items-center gap-2 py-2">
                  <span className={`h-2 w-2 rounded-full ${l.status === 'ok' ? 'bg-income' : 'bg-expense'}`} />
                  <span className="num flex-1 truncate text-xs">{l.fileName}</span>
                  <span className="text-xs text-muted">{t('backup.txCount', { n: digits(l.txCount) })}</span>
                </li>
              ))}
          </ul>
        </Card>
      </div>

      <Dialog.Root open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <AnimatePresence>
          {preview && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild forceMount>
                <motion.div className="fixed inset-0 z-40 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} exit={{ opacity: 0 }} transition={reduced ? INSTANT : { duration: DURATION.standard }} />
              </Dialog.Overlay>
              <Dialog.Content asChild forceMount aria-describedby={undefined}>
                {/* Preview scales in from 0.92 — a "look before you leap" moment, deliberately calm. */}
                <motion.div
                  className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-card bg-surface p-5 shadow-soft"
                  initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
                  style={{ x: '-50%', y: '-50%' }}
                >
                  <Dialog.Title className="font-display mb-3 text-lg">{t('backup.restorePreview')}</Dialog.Title>
                  <dl className="space-y-1 text-sm">
                    <div className="flex justify-between"><dt className="text-muted">{t('backup.createdAt')}</dt><dd className="num">{date(preview.createdAt)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">{t('backup.txCount', { n: '' }).trim()}</dt><dd className="num">{digits(preview.counts.transactions)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">{t('backup.catCount', { n: '' }).trim()}</dt><dd className="num">{digits(preview.counts.categories)}</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">{t('backup.version', { v: digits(preview.formatVersion) })}</dt><dd className="num text-xs text-muted">{preview.checksum.slice(0, 12)}…</dd></div>
                  </dl>
                  <p className="mt-3 rounded-btn bg-expense/10 p-3 text-sm text-expense" style={{ backgroundColor: 'color-mix(in srgb, var(--expense) 10%, transparent)' }}>{t('backup.restoreWarn')}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={() => setPreview(null)}>{t('common.cancel')}</Button>
                    {/* One pulse draws the eye to the irreversible action, then it holds still. */}
                    <Button variant="danger" disabled={restoring} onClick={() => void confirmRestore()} initial={false} animate={reduced ? undefined : { scale: [1, 1.05, 1] }} transition={{ duration: DURATION.max, ease: EASE.spring, delay: 0.3 }}>
                      {t('backup.restoreConfirm')}
                    </Button>
                  </div>
                </motion.div>
              </Dialog.Content>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </div>
  );
}
