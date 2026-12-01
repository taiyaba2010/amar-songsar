import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'framer-motion';
import { Check, Minus, NotebookPen, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MorphButton, type MorphState } from '@/components/motion';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { adjustTransactionAmount } from '@/db/repo';
import { db } from '@/db/schema';
import type { Transaction } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { sleep } from '@/lib/utils';
import { useCategoryMap } from '@/stores/data';
import { useUI } from '@/stores/ui';

type Mode = 'add' | 'subtract';

const QUICK = [50, 100, 200, 500, 1000];

/** Same rules as the add/edit form: Bengali or English digits, max 2 decimals. */
const sanitize = (raw: string): string => {
  const ascii = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const cleaned = ascii.replace(/[^0-9.]/g, '');
  const [int, ...rest] = cleaned.split('.');
  const dec = rest.join('').slice(0, 2);
  return (int.replace(/^0+(?=\d)/, '').slice(0, 10) || (cleaned.startsWith('.') ? '0' : '')) + (cleaned.includes('.') ? `.${dec}` : '');
};

const round2 = (n: number): number => Math.round(n * 100) / 100;

const localISO = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function AdjustForm({ initial }: { initial: Transaction }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { money, digits, date } = useLang();
  const label = useCategoryLabel();
  const cats = useCategoryMap();
  const close = useUI((s) => s.closeAdjust);
  const pushToast = useUI((s) => s.pushToast);
  // Live row so the history and current amount are always fresh.
  const tx = useLiveQuery(() => db.transactions.get(initial.id), [initial.id]) ?? initial;
  const cat = cats.get(tx.categoryId);

  const [mode, setMode] = useState<Mode>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [state, setState] = useState<MorphState>('idle');

  const value = Number(amount) || 0;
  const delta = mode === 'add' ? value : -value;
  const next = round2(tx.amount + delta);
  const negative = next < 0;
  const sign = mode === 'add' ? '+' : '−';
  const num = (n: number): string => money(n, false);

  const bump = (n: number): void => setAmount(sanitize(String(round2(value + n))));

  const save = async (): Promise<void> => {
    if (value <= 0) return pushToast({ kind: 'error', message: t('adjust.amountRequired') });
    if (negative) return pushToast({ kind: 'error', message: t('adjust.negative') });
    setState('loading');
    try {
      const [res] = await Promise.all([adjustTransactionAmount(tx.id, delta, reason), sleep(reduced ? 0 : 280)]);
      if (!res.ok) {
        setState('idle');
        return pushToast({ kind: 'error', message: t(res.error === 'negative' ? 'adjust.negative' : res.error === 'notFound' ? 'adjust.notFound' : 'adjust.amountRequired') });
      }
      setState('success');
      await sleep(reduced ? 0 : 420);
      close();
      pushToast({ kind: 'success', message: t('adjust.saved') });
    } catch {
      setState('idle');
      pushToast({ kind: 'error', message: t('toast.error') });
    }
  };

  const history = [...(tx.adjustments ?? [])].reverse();
  const tr = reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {/* Category + current amount */}
      <div className="flex items-center gap-3 rounded-card border border-border bg-field px-3 py-3">
        <span className="shrink-0 scale-90">
          <CategoryIcon name={cat?.icon ?? 'Circle'} color={cat?.color ?? '#64748B'} size={18} />
        </span>
        <div className="min-w-0 flex-1 truncate text-sm text-muted">
          <span className="font-medium text-text">{label(cat)}</span> · {t('adjust.current')}
        </div>
        <div className={`num tabular shrink-0 text-lg font-bold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>{money(tx.amount)}</div>
      </div>

      {/* + / − toggle */}
      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t('adjust.title')}>
        {(['add', 'subtract'] as const).map((k) => {
          const on = mode === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setMode(k)}
              className={`flex h-12 items-center justify-center gap-1.5 rounded-btn text-base font-semibold transition-colors duration-micro active:scale-[0.98] ${
                on ? (k === 'add' ? 'btn-theme text-on-primary' : 'text-on-fill') : k === 'add' ? 'border border-border bg-field text-text' : 'border border-border bg-field text-expense'
              }`}
              style={on && k === 'subtract' ? { backgroundColor: 'var(--expense)' } : undefined}
            >
              {k === 'add' ? <Plus size={18} /> : <Minus size={18} />} {t(`adjust.${k}`)}
            </button>
          );
        })}
      </div>

      {/* Amount input */}
      <label className="flex h-20 items-center gap-3 rounded-card border-2 px-4" style={{ borderColor: 'color-mix(in srgb, var(--accent-2) 70%, transparent)', background: 'color-mix(in srgb, var(--bg) 55%, transparent)' }}>
        <span className="sr-only">{t('adjust.amount')}</span>
        <span className="text-2xl font-bold text-brand-primary">৳</span>
        <input
          autoFocus
          inputMode="decimal"
          autoComplete="off"
          value={digits(amount)}
          onChange={(e) => setAmount(sanitize(e.target.value))}
          placeholder={digits('0')}
          className="num min-w-0 flex-1 bg-transparent text-4xl font-bold text-text outline-none placeholder:text-muted/50"
          aria-label={t('adjust.amount')}
        />
        <span className="shrink-0 text-sm text-muted">{t(mode === 'add' ? 'adjust.willAdd' : 'adjust.willSubtract')}</span>
      </label>

      {/* Quick chips: tapping adds to the input */}
      <div className="flex flex-wrap gap-2">
        {QUICK.map((n) => (
          <motion.button
            key={n}
            type="button"
            onClick={() => bump(n)}
            whileTap={reduced ? undefined : { scale: 0.94 }}
            transition={tr}
            className={`num h-9 rounded-full border border-border bg-field px-3 text-sm font-medium ${mode === 'add' ? 'text-text' : 'text-expense'}`}
          >
            {sign}
            {digits(n)}
          </motion.button>
        ))}
      </div>

      {/* Optional reason */}
      <label className="flex h-12 items-center gap-2 rounded-btn border border-border bg-field px-3">
        <NotebookPen size={16} className="shrink-0 text-muted" aria-hidden />
        <span className="sr-only">{t('adjust.reason')}</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={`${t('adjust.reason')}: ${t('adjust.reasonPlaceholder')}`} maxLength={120} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      </label>

      {/* Live preview */}
      <div className="flex items-center justify-between gap-3 rounded-card border border-border px-4 py-3" style={{ background: 'color-mix(in srgb, var(--income) 8%, var(--field))' }} aria-live="polite">
        <span className="shrink-0 text-sm text-muted">{t('adjust.newTotal')}</span>
        <span className={`num tabular text-right text-base font-bold ${negative ? 'text-expense' : 'text-brand-primary'}`}>
          {money(tx.amount)} {sign} {num(value)} = {negative ? `−${money(Math.abs(next))}` : money(next)}
        </span>
      </div>
      {negative && <div className="-mt-2 text-sm font-medium text-expense" role="alert">{t('adjust.negative')}</div>}

      <MorphButton type="submit" state={state} onClick={() => undefined} className="h-14 text-lg" disabled={negative}>
        <span className="inline-flex items-center gap-2">
          <Check size={20} /> {t('adjust.save')}
        </span>
      </MorphButton>

      {history.length > 0 && (
        <div className="pt-1">
          <div className="mb-1 text-sm text-muted">{t('adjust.history')}</div>
          <ul className="divide-y divide-dashed divide-border border-y border-dashed border-border">
            {history.map((a) => (
              <li key={`${a.at}-${a.delta}`} className="flex items-center justify-between gap-3 py-2 text-xs text-muted">
                <span className="min-w-0 truncate">
                  {date(localISO(a.at))} · <span className={a.delta >= 0 ? 'text-income' : 'text-expense'}>{a.delta >= 0 ? '+' : '−'}{num(Math.abs(a.delta))}</span>
                  {a.note ? ` (${a.note})` : ''}
                </span>
                <span className="num shrink-0">
                  {money(a.before)} → {num(a.after)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

export function AdjustAmountSheet() {
  const { t } = useTranslation();
  const tx = useUI((s) => s.adjustTx);
  const close = useUI((s) => s.closeAdjust);
  const shown = useRef<Transaction | null>(null);
  if (tx) shown.current = tx; // keep content while the sheet animates out
  const current = tx ?? shown.current;
  return (
    <BottomSheet open={tx !== null} onClose={close} title={t('adjust.title')}>
      {current && <AdjustForm key={current.id} initial={current} />}
    </BottomSheet>
  );
}
