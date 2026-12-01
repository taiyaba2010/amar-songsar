import { AnimatePresence, motion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { displayExpr, evaluateExpr, sanitizeExpr, type ExprResult } from '@/lib/amountExpr';
import { formatAmount } from '@/lib/format';
import { DURATION, EASE, INSTANT } from '@/lib/motion';
import { useSettings } from '@/stores/settings';

export interface AmountExprState {
  text: string;
  setText: (t: string) => void;
  result: ExprResult;
  /** Evaluated total (0 when empty/invalid). */
  value: number;
  /** True when Save must be blocked because the expression is wrong. */
  blocked: boolean;
  inputRef: RefObject<HTMLInputElement>;
  inputProps: { value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; inputMode: 'decimal'; autoComplete: 'off'; enterKeyHint: 'done' };
  insert: (s: string) => void;
  backspace: () => void;
  clear: () => void;
}

/** Controlled amount field that understands "100+200-50", with a caret that never jumps. */
export function useAmountExpr(initial = ''): AmountExprState {
  const { lang } = useLang();
  const [text, setTextState] = useState(initial);
  const [tick, setTick] = useState(0);
  // Bumping tick re-runs the caret fix even when a dropped character left the text unchanged.
  const setTextRaw = (t: string): void => {
    setTextState(t);
    setTick((n) => n + 1);
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el && caret.current !== null && document.activeElement === el) el.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [tick]);

  const result = useMemo(() => evaluateExpr(text), [text]);
  const value = result.kind === 'ok' ? result.value : 0;
  const blocked = result.kind === 'invalid' || (result.kind === 'nonPositive' && result.hasOp);

  const setText = (t: string): void => {
    const s = sanitizeExpr(t);
    caret.current = s.cursor;
    setTextRaw(s.text);
  };

  const edit = (fn: (before: string, after: string) => [string, string]): void => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const [b, a] = fn(text.slice(0, start), text.slice(end));
    const s = sanitizeExpr(b + a, b.length);
    caret.current = s.cursor;
    setTextRaw(s.text);
    el?.focus();
  };

  return {
    text,
    setText,
    result,
    value,
    blocked,
    inputRef,
    inputProps: {
      value: displayExpr(text, lang === 'bn'),
      onChange: (e) => {
        const s = sanitizeExpr(e.target.value, e.target.selectionStart ?? e.target.value.length);
        caret.current = s.cursor;
        setTextRaw(s.text);
      },
      inputMode: 'decimal',
      autoComplete: 'off',
      enterKeyHint: 'done',
    },
    insert: (op) =>
      edit((b, a) => {
        // Replace an operator right before the caret instead of stacking "++".
        const bb = /[+-]$/.test(b) ? b.slice(0, -1) : b;
        const aa = /^[+-]/.test(a) ? a.slice(1) : a;
        return [bb + op, aa];
      }),
    backspace: () =>
      edit((b, a) => {
        const el = inputRef.current;
        const hadSelection = el && el.selectionStart !== el.selectionEnd;
        return [hadSelection ? b : b.slice(0, -1), a];
      }),
    clear: () => {
      caret.current = 0;
      setTextRaw('');
      inputRef.current?.focus();
    },
  };
}

/** Money with paisa only when there are paisa. */
export function useTotalFormat(): (n: number) => string {
  const { lang } = useLang();
  const currency = useSettings((s) => s.settings.currency);
  return (n: number) => formatAmount(n, lang, { currency, decimals: Number.isInteger(n) ? 0 : 2 });
}

/** "মোট = ৳ ৬০০" when there is an operator; a Bengali/English error when the sum is wrong. */
export function ExprResultRow({ expr, className = '' }: { expr: AmountExprState; className?: string }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const fmt = useTotalFormat();
  const r = expr.result;
  const error = r.kind === 'invalid' ? t('calc.invalid') : r.kind === 'nonPositive' && r.hasOp ? t('calc.nonPositive') : null;
  const show = error !== null || (r.kind === 'ok' && r.hasOp);
  const tr = reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out };
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="calc-row"
          initial={reduced ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduced ? undefined : { opacity: 0, height: 0 }}
          transition={tr}
          className={`overflow-hidden ${className}`}
          aria-live="polite"
        >
          {error ? (
            <div role="alert" className="flex items-center gap-2 rounded-card border px-4 py-3 text-sm font-medium text-expense" style={{ borderColor: 'color-mix(in srgb, var(--expense) 45%, transparent)', background: 'color-mix(in srgb, var(--expense) 10%, var(--field))' }}>
              {error}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-card border border-border px-4 py-3" style={{ background: 'color-mix(in srgb, var(--income) 8%, var(--field))' }}>
              <span className="text-sm text-muted">{t('calc.total')}</span>
              <span className="num tabular text-xl font-bold text-brand-primary">= {fmt(expr.value)}</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** ＋ − ⌫ C keys — phone number pads often have no + or −. They never steal focus from the field. */
export function ExprKeys({ expr, className = '' }: { expr: AmountExprState; className?: string }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const tr = reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out };
  const keys: { k: string; label: ReactNode; aria: string; run: () => void }[] = [
    { k: 'plus', label: '+', aria: t('calc.plus'), run: () => expr.insert('+') },
    { k: 'minus', label: '−', aria: t('calc.minus'), run: () => expr.insert('-') },
    { k: 'back', label: <Delete size={16} aria-hidden />, aria: t('calc.backspace'), run: expr.backspace },
    { k: 'clear', label: 'C', aria: t('calc.clear'), run: expr.clear },
  ];
  return (
    <div className={`flex gap-2 ${className}`}>
      {keys.map((key) => (
        <motion.button
          key={key.k}
          type="button"
          aria-label={key.aria}
          onPointerDown={(e) => e.preventDefault()} // keep the keyboard open
          onMouseDown={(e) => e.preventDefault()}
          onClick={key.run}
          whileTap={reduced ? undefined : { scale: 0.92 }}
          transition={tr}
          className="flex h-10 min-w-[3rem] items-center justify-center rounded-full border border-border bg-field px-4 text-lg font-semibold text-text"
        >
          {key.label}
        </motion.button>
      ))}
    </div>
  );
}
