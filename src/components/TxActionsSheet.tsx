import { motion } from 'framer-motion';
import { Pencil, PlusCircle, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TxRow } from '@/components/TxRow';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { deleteTransaction, restoreTransaction } from '@/db/repo';
import type { Transaction } from '@/db/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EASE, INSTANT, STAGGER, DURATION } from '@/lib/motion';
import { useCategoryMap } from '@/stores/data';
import { useUI } from '@/stores/ui';

/**
 * Tap-a-row action sheet: the discoverable path to Add/Subtract amount, Edit, Delete (swipe stays as a shortcut).
 * The edit/adjust sheet opens only after this one has fully exited, so two sheets never overlap.
 */
export function TxActionsSheet() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const tx = useUI((s) => s.actionTx);
  const close = useUI((s) => s.closeActions);
  const openEdit = useUI((s) => s.openEdit);
  const openAdjust = useUI((s) => s.openAdjust);
  const pushToast = useUI((s) => s.pushToast);
  const cats = useCategoryMap();
  const pending = useRef<{ kind: 'edit' | 'adjust'; tx: Transaction } | null>(null);
  const shown = useRef<Transaction | null>(null);
  if (tx) shown.current = tx; // keep content rendered while the sheet animates out

  const edit = (): void => {
    if (tx) pending.current = { kind: 'edit', tx };
    close();
  };

  const adjust = (): void => {
    if (tx) pending.current = { kind: 'adjust', tx };
    close();
  };

  const remove = async (): Promise<void> => {
    if (!tx) return;
    close();
    const removed = await deleteTransaction(tx.id);
    if (removed) pushToast({ kind: 'undo', message: t('tx.deleted'), onUndo: () => void restoreTransaction(removed) });
  };

  const onExitComplete = (): void => {
    const p = pending.current;
    if (p) (p.kind === 'edit' ? openEdit : openAdjust)(p.tx);
    pending.current = null;
  };

  const current = tx ?? shown.current;
  const item = (i: number) => ({
    initial: reduced ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out, delay: 0.12 + i * STAGGER.chips * 2 },
  });

  return (
    <BottomSheet open={tx !== null} onClose={close} title={t('tx.actionsTitle')} onExitComplete={onExitComplete}>
      {current && (
        <div className="space-y-3">
          <div className="rounded-card bg-field px-3">
            <TxRow tx={current} category={cats.get(current.categoryId)} />
          </div>
          <motion.button
            {...item(0)}
            type="button"
            onClick={adjust}
            className="theme-tile flex h-14 w-full items-center gap-3 rounded-btn px-4 text-base font-semibold text-brand-primary active:scale-[0.98]"
            style={{ borderWidth: 1.5, boxShadow: '0 0 18px -6px var(--glow-soft)' }}
          >
            <PlusCircle size={20} />
            <span className="flex-1 text-left">{t('adjust.action')}</span>
            <span className="btn-theme rounded-full px-2 py-0.5 text-xs font-bold text-on-primary">{t('adjust.new')}</span>
          </motion.button>
          <motion.button {...item(1)} type="button" onClick={edit} className="flex h-14 w-full items-center gap-3 rounded-btn border border-border bg-field px-4 text-base font-medium text-text active:scale-[0.98]">
            <Pencil size={20} /> {t('common.edit')}
          </motion.button>
          <motion.button {...item(2)} type="button" onClick={() => void remove()} className="flex h-14 w-full items-center gap-3 rounded-btn border border-border bg-field px-4 text-base font-medium text-expense active:scale-[0.98]">
            <Trash2 size={20} /> {t('common.delete')}
          </motion.button>
          <motion.button {...item(3)} type="button" onClick={close} className="h-12 w-full rounded-btn border border-border text-muted">
            {t('common.cancel')}
          </motion.button>
        </div>
      )}
    </BottomSheet>
  );
}
