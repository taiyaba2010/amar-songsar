import { motion } from 'framer-motion';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Donut } from '@/components/charts/Donut';
import { Sparkline } from '@/components/charts/Sparkline';
import { Logo } from '@/components/layout/Logo';
import { CountUp, StaggerItem, StaggerList } from '@/components/motion';
import { TxRow } from '@/components/TxRow';
import { Card } from '@/components/ui/Card';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { byCategory, filterRange, lastNDays, totals } from '@/lib/aggregate';
import { rangeFor } from '@/lib/dates';
import { DURATION, EASE, INSTANT, STAGGER } from '@/lib/motion';
import { useCategoryMap, useTransactions } from '@/stores/data';
import { useUI } from '@/stores/ui';

/** Charts wait for the 3 cards: header (280) + 2×60ms stagger + card (280) ≈ 0.5s. */
const CHART_DELAY = DURATION.standard + 2 * STAGGER.dashboardCards + 0.1;

export default function Dashboard() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { money } = useLang();
  const label = useCategoryLabel();
  const txs = useTransactions();
  const cats = useCategoryMap();
  const replayKey = useUI((s) => s.replayKey);
  const openActions = useUI((s) => s.openActions);

  const month = useMemo(() => filterRange(txs ?? [], rangeFor('month')), [txs]);
  const all = useMemo(() => totals(txs ?? []), [txs]);
  const m = useMemo(() => totals(month), [month]);
  const trend = useMemo(() => lastNDays(txs ?? [], 14), [txs]);
  const spend = useMemo(() => byCategory(month, 'expense').slice(0, 5), [month]);
  const recent = (txs ?? []).slice(0, 6);
  const fmt = useCallback((n: number) => money(n), [money]);

  return (
    <div key={replayKey} className="mx-auto max-w-3xl px-4 pb-8">
      {/* Header slides down 8px — supporting motion for the count-up hero. */}
      <motion.header
        className="safe-top flex items-center gap-3 pb-4"
        initial={reduced ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }}
      >
        <Logo height={52} layoutId="app-logo" />
      </motion.header>

      <StaggerList stagger={STAGGER.dashboardCards} delay={reduced ? 0 : 0.08} className="grid grid-cols-2 gap-3">
        <StaggerItem y={16} className="col-span-2">
          <Card className="bg-brand-primary text-white" style={{ backgroundColor: 'var(--brand-primary)' }}>
            <div className="text-sm opacity-80">{t('dashboard.balance')}</div>
            {/* HERO: the balance counts up — the one number that matters most. */}
            <CountUp value={all.net} format={fmt} className="mt-1 block text-3xl font-bold" replayKey={replayKey} />
          </Card>
        </StaggerItem>
        <StaggerItem y={16}>
          <Card>
            <div className="text-xs text-muted">{t('dashboard.income')} · {t('dashboard.thisMonth')}</div>
            <CountUp value={m.income} format={fmt} className="mt-1 block text-lg font-semibold text-income" replayKey={replayKey} />
          </Card>
        </StaggerItem>
        <StaggerItem y={16}>
          <Card>
            <div className="text-xs text-muted">{t('dashboard.expense')} · {t('dashboard.thisMonth')}</div>
            <CountUp value={m.expense} format={fmt} className="mt-1 block text-lg font-semibold text-expense" replayKey={replayKey} />
          </Card>
        </StaggerItem>
      </StaggerList>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Card>
          <div className="mb-2 text-sm font-medium">{t('dashboard.trend')}</div>
          <Sparkline income={trend.income} expense={trend.expense} delay={CHART_DELAY} />
        </Card>
        <Card className="flex items-center gap-4">
          <Donut segments={spend.map((s) => ({ id: s.categoryId, value: s.total, color: cats.get(s.categoryId)?.color ?? '#64748B' }))} size={120} delay={CHART_DELAY} />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="text-sm font-medium">{t('dashboard.byCategory')}</div>
            {spend.map((s) => (
              <div key={s.categoryId} className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cats.get(s.categoryId)?.color }} />
                <span className="flex-1 truncate">{label(cats.get(s.categoryId))}</span>
                <span className="num tabular text-muted">{money(s.total, false)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-3">
        <div className="mb-1 flex items-center justify-between">
          <div className="text-sm font-medium">{t('dashboard.recent')}</div>
          <Link to="/transactions" className="text-sm text-brand-primary">{t('dashboard.seeAll')}</Link>
        </div>
        {recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{t('dashboard.empty')}</p>
        ) : (
          <StaggerList stagger={STAGGER.recentList} delay={reduced ? 0 : CHART_DELAY + 0.15} className="divide-y divide-border">
            {recent.map((tx) => (
              <StaggerItem key={tx.id} y={8}>
                <button type="button" className="block w-full text-left active:opacity-70" onClick={() => openActions(tx)}>
                  <TxRow tx={tx} category={cats.get(tx.categoryId)} actionable />
                </button>
              </StaggerItem>
            ))}
          </StaggerList>
        )}
      </Card>
    </div>
  );
}
