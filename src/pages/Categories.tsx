import { AnimatePresence, motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { StaggerItem, StaggerList } from '@/components/motion';
import { Button } from '@/components/ui/Button';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { addCategory, deleteCategory } from '@/db/repo';
import type { TxType } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { EASE, INSTANT, STAGGER } from '@/lib/motion';
import { useCategories } from '@/stores/data';
import { useUI } from '@/stores/ui';

const PALETTE = ['#0F766E', '#F59E0B', '#E11D48', '#059669', '#6366F1', '#0EA5E9', '#EC4899', '#7C3AED', '#64748B'];

export default function Categories() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const label = useCategoryLabel();
  const categories = useCategories();
  const pushToast = useUI((s) => s.pushToast);
  const [name, setName] = useState('');
  const [type, setType] = useState<TxType>('expense');
  const [color, setColor] = useState(PALETTE[0]);

  const add = async (): Promise<void> => {
    if (!name.trim()) return;
    await addCategory({ type, name: name.trim(), color, icon: 'Tag' });
    setName('');
  };

  const remove = async (id: string): Promise<void> => {
    const ok = await deleteCategory(id);
    if (!ok) pushToast({ kind: 'error', message: t('toast.error') });
  };

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={t('categories.title')} back />
      <div className="space-y-4 px-4">
        <div className="card space-y-3 p-4">
          <div className="text-sm font-medium">{t('categories.add')}</div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('categories.name')} className="h-11 w-full rounded-btn border border-border bg-field px-3" maxLength={30} />
          <div className="flex items-center gap-2">
            {(['expense', 'income'] as const).map((k) => (
              <button key={k} type="button" onClick={() => setType(k)} className={`h-9 rounded-btn px-3 text-sm ${type === k ? (k === 'income' ? 'bg-income text-on-fill' : 'bg-expense text-on-fill') : 'bg-field text-muted'}`}>{t(`type.${k}`)}</button>
            ))}
            <div className="ml-auto flex gap-1">
              {PALETTE.map((c) => (
                <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className="h-6 w-6 rounded-full ring-offset-2 ring-offset-[var(--surface)]" style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px ${c}` : undefined }} />
              ))}
            </div>
          </div>
          <Button className="w-full" onClick={() => void add()}>{t('common.save')}</Button>
        </div>

        {(['expense', 'income'] as const).map((k) => (
          <div key={k} className="card px-4">
            <div className="pt-3 text-xs font-medium uppercase text-muted">{t(`type.${k}`)}</div>
            <StaggerList stagger={STAGGER.settingsRows} as="ul" className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {(categories ?? []).filter((c) => c.type === k).map((c) => (
                  <StaggerItem key={c.id} as="li" y={6}>
                    <motion.div className="flex items-center gap-3 py-3" exit={reduced ? undefined : { opacity: 0, height: 0 }} transition={reduced ? INSTANT : { duration: 0.25, ease: EASE.out }}>
                      <CategoryIcon name={c.icon} color={c.color} />
                      <span className="flex-1">{label(c)}</span>
                      {!c.builtIn && (
                        <button type="button" aria-label={t('common.delete')} onClick={() => void remove(c.id)} className="text-muted"><Trash2 size={18} /></button>
                      )}
                    </motion.div>
                  </StaggerItem>
                ))}
              </AnimatePresence>
            </StaggerList>
          </div>
        ))}
      </div>
    </div>
  );
}
