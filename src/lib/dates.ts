export type RangePreset = 'day' | 'week' | 'month' | 'year' | 'custom';
export interface DateRange { from: string; to: string } // inclusive, YYYY-MM-DD

const iso = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export function rangeFor(preset: Exclude<RangePreset, 'custom'>, ref: Date = new Date()): DateRange {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  switch (preset) {
    case 'day':
      return { from: iso(d), to: iso(d) };
    case 'week': {
      const start = new Date(d);
      start.setDate(d.getDate() - ((d.getDay() + 1) % 7)); // week starts Saturday (BD/SA convention)
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return { from: iso(start), to: iso(end) };
    }
    case 'month':
      return { from: iso(new Date(d.getFullYear(), d.getMonth(), 1)), to: iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
    case 'year':
      return { from: `${d.getFullYear()}-01-01`, to: `${d.getFullYear()}-12-31` };
  }
}

export const inRange = (date: string, r: DateRange): boolean => date >= r.from && date <= r.to;

export function bucketKey(date: string, preset: RangePreset): string {
  if (preset === 'year') return date.slice(0, 7); // by month
  return date; // by day
}
