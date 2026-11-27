import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MorphButton, RollingDigits, StaggerItem, StaggerList, type MorphState } from '@/components/motion';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Chip } from '@/components/ui/Chip';
import { addTransaction, updateTransaction } from '@/db/repo';
import type { TxType } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { todayISO } from '@/lib/format';
import { DURATION, EASE, INSTANT, STAGGER } from '@/lib/motion';
import { sleep } from '@/lib/utils';
import { useCategories } from '@/stores/data';
import { useSettings } from '@/stores/settings';
import { useUI } from '@/stores/ui';

const sanitize = (raw: string): string => {
  const ascii = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const cleaned = ascii.replace(/[^0-9.]/g, '');
  const [int, ...rest] = cleaned.split('.');
  const dec = rest.join('').slice(0, 2);
  return (int.replace(/^0+(?=\d)/, '').slice(0, 10) || (cleaned.startsWith('.') ? '0' : '')) + (cleaned.includes('.') ? `.${dec}` : '');
};

function TypeToggle({ value, onChange }: { value: TxType; onChange: (v: TxType) => void }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <div className="relative grid grid-cols-2 rounded-btn bg-bg p-1">
      {(['expense', 'income'] as const).map((k) => (
        <button key={k} type="button" onClick={() => onChange(k)} className={`relative z-10 h-10 rounded-[10px] text-sm font-medium ${value === k ? 'text-white' : 'text-muted'}`}>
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
  const { lang, digits } = useLang();
  const label = useCategoryLabel();
  const editing = useUI((s) => s.editing);
  const closeSheet = useUI((s) => s.closeSheet);
  const pushToast = useUI((s) => s.pushToast);
  const currency = useSettings((s) => s.settings.currency);
  const categories = useCategories();
  const inputRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<TxType>(editing?.type ?? 'expense');
  const [amount, setAmount] = useState<string>(editing ? String(editing.amount) : '');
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
    const value = Number(amount);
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

  const display = amount === '' ? '0' : amount;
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

      {/* HERO: the amount. Mounts with a springy scale, then each keystroke rolls like a mechanical counter. */}
      <motion.label
        className="relative flex h-20 cursor-text items-center justify-center"
        initial={reduced ? false : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={reduced ? INSTANT : { duration: DURATION.hero, ease: EASE.spring, delay: 0.12 }}
      >
        <span className="sr-only">{t('add.amount')}</span>
        <span className={`flex items-baseline gap-2 text-5xl font-bold ${color}`}>
          <span className="text-2xl text-muted">{currency}</span>
          <RollingDigits text={lang === 'bn' ? digits(display) : display} />
        </span>
        <input
          ref={inputRef}
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          onChange={(e) => setAmount(sanitize(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-text opacity-0"
          aria-label={t('add.amount')}
        />
      </motion.label>

      <div>
        <div className="mb-2 text-sm text-muted">{t('add.category')}</div>
        <StaggerList key={type} stagger={STAGGER.chips} className="flex flex-wrap gap-2">
          {visibleCats.map((c) => (
            <StaggerItem key={c.id} y={6} duration={DURATION.micro}>
              <Chip selected={c.id === categoryId} onClick={() => setCategoryId(c.id)} color={c.color} popScale={1.1}>
                <span className="-ml-1 scale-75">
                  <CategoryIcon name={c.icon} color={c.id === categoryId ? '#FFFFFF' : c.color} size={16} />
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
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="num h-11 w-full rounded-btn border border-border bg-bg px-3" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">{t('add.note')}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('add.notePlaceholder')} className="h-11 w-full rounded-btn border border-border bg-bg px-3" maxLength={120} />
        </label>
      </div>

      <MorphButton type="submit" state={state} onClick={() => undefined}>
        {t('common.save')}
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
