import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExprKeys, ExprResultRow, useAmountExpr, useTotalFormat } from '@/components/AmountExpr';
import { MorphButton, StaggerItem, StaggerList, type MorphState } from '@/components/motion';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Chip } from '@/components/ui/Chip';
import { addTransaction, updateTransaction } from '@/db/repo';
import type { TxType } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { amountToText } from '@/lib/amountExpr';
import { todayISO } from '@/lib/format';
import { DURATION, EASE, INSTANT, STAGGER } from '@/lib/motion';
import { sleep } from '@/lib/utils';
import { useCategories } from '@/stores/data';
import { useSettings } from '@/stores/settings';
import { useUI } from '@/stores/ui';

function TypeToggle({ value, onChange }: { value: TxType; onChange: (v: TxType) => void }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <div className="relative grid grid-cols-2 rounded-btn bg-field p-1">
      {(['expense', 'income'] as const).map((k) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={`relative z-10 h-10 rounded-[10px] text-sm font-medium ${value === k ? 'text-on-fill' : 'text-muted'}`}>
          {value === k && (
            // Sliding pill (220ms) + emerald↔rose crossfade: the color *is* the type.
            <motion.span
              layoutId={reduced ? undefined : 'type-pill'}
              className="absolute inset-0 -z-10 rounded-[10px]"
              initial={false}
              animate={{ backgroundColor: k === 'income' ? 'var(--income)' : 'var(--expense)' }}
              transition={reduced ? INSTANT : { duration: 0.22, ease: EASE.out }}
            />
          )}
          {t(`type.${k}`)}
        </button>
      ))}
    </div>
  );
}

function AddTransactionForm() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { digits } = useLang();
  const fmtTotal = useTotalFormat();
  const label = useCategoryLabel();
  const editing = useUI((s) => s.editing);
  const closeSheet = useUI((s) => s.closeSheet);
  const pushToast = useUI((s) => s.pushToast);
  const currency = useSettings((s) => s.settings.currency);
  const categories = useCategories();

  const [type, setType] = useState<TxType>(editing?.type ?? 'expense');
  // The field may hold a sum like "100+200+300"; only the evaluated total is ever saved.
  const expr = useAmountExpr(editing ? amountToText(editing.amount) : '');
  const inputRef = expr.inputRef;
  const [categoryId, setCategoryId] = useState<string>(editing?.categoryId ?? '');
  const [date, setDate] = useState<string>(editing?.date ?? todayISO());
  const [note, setNote] = useState<string>(editing?.note ?? '');
  const [state, setState] = useState<MorphState>('idle');

  const visibleCats = useMemo(() => (categories ?? []).filter((c) => c.type === type), [categories, type]);

  // Clear the category only when the user flips Income/Expense — never while categories are
  // still loading (that used to wipe the category of a transaction being edited).
  useEffect(() => {
    if (categories === undefined) return;
    if (categoryId && !visibleCats.some((c) => c.id === categoryId)) setCategoryId('');
  }, [categories, visibleCats, categoryId]);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), reduced ? 0 : 320);
    return () => window.clearTimeout(id);
  }, [reduced]);

  const save = async (): Promise<void> => {
    if (expr.blocked) return pushToast({ kind: 'error', message: t(expr.result.kind === 'invalid' ? 'calc.invalid' : 'calc.nonPositive') });
    const value = expr.value;
    if (!value || value <= 0) return pushToast({ kind: 'error', message: t('add.amountRequired') });
    if (!categoryId) return pushToast({ kind: 'error', message: t('add.categoryRequired') });
    setState('loading');
    const input = { type, amount: value, categoryId, date, note: note.trim() };
    try {
      await Promise.all([editing ? updateTransaction(editing.id, input) : addTransaction(input), sleep(reduced ? 0 : 280)]);
      setState('success');
      await sleep(reduced ? 0 : 420);
      closeSheet();
    } catch {
      setState('idle');
      pushToast({ kind: 'error', message: t('toast.error') });
    }
  };

  const len = expr.text.length;
  const sizeClass = len <= 9 ? 'text-4xl' : len <= 15 ? 'text-3xl' : 'text-2xl';
  const color = type === 'income' ? 'text-income' : 'text-expense';

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <TypeToggle value={type} onChange={setType} />

      {/* HERO: the amount. Mounts with a springy scale. Accepts sums like ১০০+২০০+৩০০. */}
      <div>
        <motion.label
          className="flex h-20 cursor-text items-center gap-2 rounded-card border-2 px-4"
          style={{ borderColor: expr.blocked ? 'color-mix(in srgb, var(--expense) 70%, transparent)' : 'color-mix(in srgb, var(--accent-2) 70%, transparent)', background: 'color-mix(in srgb, var(--bg) 55%, transparent)' }}
          initial={reduced ? false : { scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={reduced ? INSTANT : { duration: DURATION.hero, ease: EASE.spring, delay: 0.12 }}
        >
          <span className={`shrink-0 text-2xl font-bold ${color}`}>{currency}</span>
          <input
            ref={inputRef}
            {...expr.inputProps}
            placeholder={digits('0')}
            className={`num min-w-0 flex-1 bg-transparent font-bold tracking-wide outline-none placeholder:text-muted/50 ${color} ${sizeClass}`}
            aria-label={t('add.amount')}
          />
        </motion.label>
        <ExprResultRow expr={expr} className="mt-3" />
        <ExprKeys expr={expr} className="mt-3" />
      </div>

      <div>
        <div className="mb-2 text-sm text-muted">{t('add.category')}</div>
        <StaggerList key={type} stagger={STAGGER.chips} className="flex flex-wrap gap-2">
          {visibleCats.map((c) => (
            <StaggerItem key={c.id} y={6} duration={DURATION.micro}>
              <Chip selected={c.id === categoryId} onClick={() => setCategoryId(c.id)} color={c.color} popScale={1.1} dot={false}>
                <span className="-ml-1 scale-75">
                  <CategoryIcon name={c.icon} color={c.color} size={16} />
                </span>
                {label(c)}
              </Chip>
            </StaggerItem>
          ))}
        </StaggerList>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm text-muted">{t('add.date')}</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="num h-11 w-full rounded-btn border border-border bg-field px-3" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">{t('add.note')}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('add.notePlaceholder')} className="h-11 w-full rounded-btn border border-border bg-field px-3" maxLength={120} />
        </label>
      </div>

      <MorphButton type="submit" state={state} onClick={() => undefined} disabled={expr.blocked} className={expr.blocked ? 'opacity-50' : undefined}>
        {expr.result.kind === 'ok' ? t('calc.saveTotal', { amount: fmtTotal(expr.value) }) : t('common.save')}
      </MorphButton>
    </form>
  );
}

export function AddTransactionSheet() {
  const { t } = useTranslation();
  const open = useUI((s) => s.sheetOpen);
  const editing = useUI((s) => s.editing);
  const closeSheet = useUI((s) => s.closeSheet);
  return (
    <BottomSheet open={open} onClose={closeSheet} title={editing ? t('add.titleEdit') : t('add.titleNew')}>
      {/* Keyed so each open starts with fresh form state and replays the hero. */}
      <AddTransactionForm key={editing?.id ?? 'new'} />
    </BottomSheet>
  );
}
