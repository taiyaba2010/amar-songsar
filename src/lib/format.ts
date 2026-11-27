const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export type Lang = 'en' | 'bn';

export const toBanglaDigits = (s: string): string => s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);

export const localizeDigits = (s: string, lang: Lang): string => (lang === 'bn' ? toBanglaDigits(s) : s);

export function formatAmount(value: number, lang: Lang, opts: { currency?: string; decimals?: number } = {}): string {
  const decimals = opts.decimals ?? 0;
  const s = new Intl.NumberFormat('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  const withCur = opts.currency ? `${opts.currency} ${s}` : s;
  return localizeDigits(withCur, lang);
}

/** Parse 'YYYY-MM-DD' as a LOCAL date (new Date('YYYY-MM-DD') is UTC and can shift the day). */
const parseLocal = (iso: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(iso);
};

export function formatDate(iso: string, lang: Lang): string {
  const d = parseLocal(iso);
  const s = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
  return localizeDigits(s, lang);
}

/** Today's date in the DEVICE's local time zone. (toISOString() is UTC: in Riyadh, entries made
 * between 00:00 and 02:59 used to get yesterday's date and could fall out of the report.) */
export const todayISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
