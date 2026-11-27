import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { SearchField } from '@/components/SearchField';
import { SwipeRow } from '@/components/SwipeRow';
import { TxRow } from '@/components/TxRow';
import { Chip } from '@/components/ui/Chip';
import { deleteTransaction, restoreTransaction } from '@/db/repo';
import type { TxType } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EASE, INSTANT, STAGGER, DURATION } from '@/lib/motion';
import { useCategoryMap, useTransactions } from '@/stores/data';
import { useUI } from '@/stores/ui';

type Filter = 'all' | TxType;

export default function Transactions() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const txs = useTransactions();
  const cats = useCategoryMap();
  const label = useCategoryLabel();
  const openEdit = useUI((s) => s.openEdit);
  const openActions = useUI((s) => s.openActions);
  const pushToast = useUI((s) => s.pushToast);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  // Items that were present at first paint stagger in; later ones (undo) just appear.
  const [mounted] = useState(() => Date.now());

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (txs ?? []).filter((tx) => {
      if (filter !== 'all' && tx.type !== filter) return false;
      if (!needle) return true;
      return tx.note.toLowerCase().includes(needle) || label(cats.get(tx.categoryId)).toLowerCase().includes(needle);
    });
  }, [txs, filter, q, cats, label]);

  const remove = async (id: string): Promise<void> => {
    const removed = await deleteTransaction(id);
    if (removed) pushToast({ kind: 'undo', message: t('tx.deleted'), onUndo: () => void restoreTransaction(removed) });
  };

  return (
    <div className="mx-auto max-w-3xl pb-8">
      <PageHeader title={t('tx.title')} />
      <div className="space-y-3 px-4">
        <SearchField value={q} onChange={setQ} placeholder={t('tx.searchPlaceholder')} />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(['all', 'expense', 'income'] as const).map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)} color={f === 'income' ? 'var(--income)' : f === 'expense' ? 'var(--expense)' : 'var(--brand-primary)'}>
              {f === 'all' ? t('common.all') : t(`type.${f}`)}
            </Chip>
          ))}
        </div>
        <p className="text-xs text-muted">{t('tx.swipeHint')}</p>
      </div>

      <div className="card mx-4 mt-3 overflow-hidden">
        {list.length === 0 && txs !== undefined && <p className="py-10 text-center text-sm text-muted">{t('tx.empty')}</p>}
        <ul className="divide-y divide-border">
          <AnimatePresence initial={false}>
            {list.map((tx, i) => {
              const firstPaint = tx.createdAt <= mounted;
              return (
                <motion.li
                  key={tx.id}
                  layout={reduced ? false : 'position'}
                  initial={reduced || !firstPaint ? false : { opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0, height: 'auto' }}
                  // Collapse to 0 so the gap closes smoothly instead of the list jumping.
                  exit={reduced ? { opacity: 0, transition: INSTANT } : { height: 0, opacity: 0, transition: { duration: 0.25, ease: EASE.out } }}
                  transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out, delay: Math.min(i, 12) * STAGGER.transactions }}
                  className="overflow-hidden"
                >
                  <SwipeRow onDelete={() => void remove(tx.id)} onEdit={() => openEdit(tx)} onTap={() => openActions(tx)} deleteLabel={t('common.delete')} editLabel={t('common.edit')}>
                    <TxRow tx={tx} category={cats.get(tx.categoryId)} actionable />
                  </SwipeRow>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  );
}
