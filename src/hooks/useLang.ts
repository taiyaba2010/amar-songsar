import { useTranslation } from 'react-i18next';
import type { Lang } from '@/lib/format';
import { formatAmount, formatDate, localizeDigits } from '@/lib/format';
import { useSettings } from '@/stores/settings';

export function useLang() {
  const { i18n } = useTranslation();
  const lang: Lang = i18n.language === 'en' ? 'en' : 'bn';
  const currency = useSettings((s) => s.settings.currency);
  return {
    lang,
    money: (n: number, withCurrency = true): string => formatAmount(n, lang, { currency: withCurrency ? currency : undefined }),
    date: (iso: string): string => formatDate(iso, lang),
    digits: (s: string | number): string => localizeDigits(String(s), lang),
  };
}
