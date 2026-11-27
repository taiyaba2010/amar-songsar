import type { Category, Transaction } from '@/db/types';
import { totals, type Totals } from '@/lib/aggregate';
import type { DateRange } from '@/lib/dates';

export interface ReportRow { date: string; type: Transaction['type']; category: string; note: string; amount: number; icon: string; color: string }

export interface ReportData {
  range: DateRange;
  rows: ReportRow[];
  totals: Totals;
  byCategory: { category: string; type: Transaction['type']; total: number; icon: string; color: string }[];
}

export function buildReportData(txs: Transaction[], cats: Map<string, Category>, range: DateRange, labelOf: (c: Category | undefined) => string): ReportData {
  const rows = [...txs]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((t) => {
      const c = cats.get(t.categoryId);
      return { date: t.date, type: t.type, category: labelOf(c), note: t.note, amount: t.amount, icon: c?.icon ?? 'Circle', color: c?.color ?? '#64748B' };
    });
  const m = new Map<string, ReportData['byCategory'][number]>();
  for (const r of rows) {
    const k = `${r.type}:${r.category}`;
    const cur = m.get(k) ?? { category: r.category, type: r.type, total: 0, icon: r.icon, color: r.color };
    cur.total += r.amount;
    m.set(k, cur);
  }
  return { range, rows, totals: totals(txs), byCategory: [...m.values()].sort((a, b) => b.total - a.total) };
}

export const exportFileName = (kind: 'report', range: DateRange, ext: 'pdf' | 'xlsx'): string => `amar-songsar-${kind}-${range.from}_to_${range.to}.${ext}`;
