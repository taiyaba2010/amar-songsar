import type { Transaction } from '@/db/types';
import { bucketKey, inRange, type DateRange, type RangePreset } from './dates';

export interface Totals { income: number; expense: number; net: number }

export function totals(txs: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export const filterRange = (txs: Transaction[], r: DateRange): Transaction[] => txs.filter((t) => inRange(t.date, r));

export function byCategory(txs: Transaction[], type: Transaction['type']): { categoryId: string; total: number }[] {
  const m = new Map<string, number>();
  for (const t of txs) if (t.type === type) m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount);
  return [...m.entries()].map(([categoryId, total]) => ({ categoryId, total })).sort((a, b) => b.total - a.total);
}

export interface Bucket { key: string; income: number; expense: number }

export function buckets(txs: Transaction[], range: DateRange, preset: RangePreset): Bucket[] {
  const keys: string[] = [];
  if (preset === 'year') {
    const y = range.from.slice(0, 4);
    for (let m = 1; m <= 12; m++) keys.push(`${y}-${String(m).padStart(2, '0')}`);
  } else {
    const d = new Date(`${range.from}T00:00:00`);
    const end = new Date(`${range.to}T00:00:00`);
    while (d <= end && keys.length < 366) {
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
      d.setDate(d.getDate() + 1);
    }
  }
  const map = new Map<string, Bucket>(keys.map((k) => [k, { key: k, income: 0, expense: 0 }]));
  for (const t of txs) {
    const b = map.get(bucketKey(t.date, preset));
    if (b) b[t.type] += t.amount;
  }
  return keys.map((k) => map.get(k) as Bucket);
}

export function lastNDays(txs: Transaction[], n: number): { income: number[]; expense: number[] } {
  const income: number[] = new Array(n).fill(0);
  const expense: number[] = new Array(n).fill(0);
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  for (const t of txs) {
    const diff = Math.round((base - new Date(`${t.date}T00:00:00`).getTime()) / 86400000);
    if (diff >= 0 && diff < n) {
      const idx = n - 1 - diff;
      if (t.type === 'income') income[idx] += t.amount;
      else expense[idx] += t.amount;
    }
  }
  return { income, expense };
}
