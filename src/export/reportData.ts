import type { Category, Transaction } from '@/db/types';
import { totals, type Totals } from '@/lib/aggregate';
import type { DateRange } from '@/lib/dates';

export interface ReportRow { date: string; type: Transaction['type']; category: string; note: string; amount: number }

export interface ReportData {
  range: DateRange;
  rows: ReportRow[];
  totals: Totals;
  byCategory: { category: string; type: Transaction['type']; total: number }[];
}

export function buildReportData(txs: Transaction[], cats: Map<string, Category>, range: DateRange, labelOf: (c: Category | undefined) => string): ReportData {
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => ({ date: t.date, type: t.type, category: labelOf(cats.get(t.categoryId)), note: t.note, amount: t.amount }));
  const m = new Map<string, { category: string; type: Transaction['type']; total: number }>();
  for (const r of rows) {
    const k = `${r.type}:${r.category}`;
    const cur = m.get(k) ?? { category: r.category, type: r.type, total: 0 };
    cur.total += r.amount;
    m.set(k, cur);
  }
  return { range, rows, totals: totals(txs), byCategory: [...m.values()].sort((a, b) => b.total - a.total) };
}

export const exportFileName = (kind: 'report', range: DateRange, ext: 'pdf' | 'xlsx'): string => `amar-songsar-${kind}-${range.from}_to_${range.to}.${ext}`;
