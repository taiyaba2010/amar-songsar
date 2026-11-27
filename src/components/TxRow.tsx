import { MoreVertical } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import type { Category, Transaction } from '@/db/types';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';

export function TxRow({ tx, category, actionable = false }: { tx: Transaction; category: Category | undefined; actionable?: boolean }) {
  const label = useCategoryLabel();
  const { money, date } = useLang();
  const isIncome = tx.type === 'income';
  return (
    <div className="flex items-center gap-3 py-3">
      <CategoryIcon name={category?.icon ?? 'Circle'} color={category?.color ?? '#64748B'} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{label(category)}</div>
        <div className="truncate text-xs text-muted">{tx.note ? `${tx.note} · ` : ''}{date(tx.date)}</div>
      </div>
      <div className={`num tabular text-right font-semibold ${isIncome ? 'text-income' : 'text-expense'}`}>
        {isIncome ? '+' : '−'}
        {money(tx.amount)}
      </div>
      {/* Visible affordance: tapping the row opens Edit / Delete. */}
      {actionable && <MoreVertical size={18} className="-mr-1 shrink-0 text-muted" aria-hidden />}
    </div>
  );
}
