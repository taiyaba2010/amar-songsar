import * as XLSX from 'xlsx';
import type { TFunction } from 'i18next';
import { formatAmount, formatDate, type Lang } from '@/lib/format';
import type { ReportData } from './reportData';

/** Sheet 1 is human-readable (localized, Bangla numerals in bn); sheet 2 keeps raw numbers for formulas. */
export function buildXlsx(data: ReportData, lang: Lang, t: TFunction, currency: string): Blob {
  const money = (n: number): string => formatAmount(n, lang, { currency });
  const header = [
    [t('export.headerTitle')],
    [`${t('export.period')}: ${formatDate(data.range.from, lang)} – ${formatDate(data.range.to, lang)}`],
    [],
    [t('reports.totalIncome'), money(data.totals.income)],
    [t('reports.totalExpense'), money(data.totals.expense)],
    [t('reports.net'), money(data.totals.net)],
    [],
    [t('reports.date'), t('add.category'), t('type.income') + '/' + t('type.expense'), t('add.note'), t('add.amount')],
  ];
  const rows = data.rows.map((r) => [formatDate(r.date, lang), r.category, t(`type.${r.type}`), r.note, money(r.amount)]);
  const ws = XLSX.utils.aoa_to_sheet([...header, ...rows]);
  ws['!cols'] = [{ wch: 16 }, { wch: 22 }, { wch: 12 }, { wch: 32 }, { wch: 16 }];
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];

  const raw = XLSX.utils.json_to_sheet(data.rows.map((r) => ({ date: r.date, type: r.type, category: r.category, note: r.note, amount: r.amount })));
  const cats = XLSX.utils.json_to_sheet(data.byCategory.map((c) => ({ category: c.category, type: c.type, total: c.total })));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'report');
  XLSX.utils.book_append_sheet(wb, cats, 'by-category');
  XLSX.utils.book_append_sheet(wb, raw, 'data');
  const out: ArrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
