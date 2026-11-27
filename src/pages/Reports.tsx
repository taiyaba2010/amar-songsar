import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { FileSpreadsheet, FileText, Share2, Table2, BarChart3 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Donut } from '@/components/charts/Donut';
import { RevealBarChart } from '@/components/charts/RevealBarChart';
import { PageHeader } from '@/components/layout/PageHeader';
import { CountUp } from '@/components/motion';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { useCategoryLabel } from '@/hooks/useCategoryLabel';
import { useLang } from '@/hooks/useLang';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { buckets, byCategory, filterRange, totals } from '@/lib/aggregate';
import { rangeFor, type DateRange, type RangePreset } from '@/lib/dates';
import { DURATION, EASE, INSTANT, STAGGER } from '@/lib/motion';
import { useCategories, useCategoryMap, useTransactions } from '@/stores/data';
import { useSettings } from '@/stores/settings';
import { useUI } from '@/stores/ui';

const PRESETS: RangePreset[] = ['day', 'week', 'month', 'year', 'custom'];

export default function Reports() {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const { lang, money, date, digits } = useLang();
  const label = useCategoryLabel();
  const txs = useTransactions();
  const categories = useCategories();
  const cats = useCategoryMap();
  const currency = useSettings((s) => s.settings.currency);
  const pushToast = useUI((s) => s.pushToast);

  const [preset, setPreset] = useState<RangePreset>('month');
  const [custom, setCustom] = useState<DateRange>(rangeFor('month'));
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [busy, setBusy] = useState<'pdf' | 'xlsx' | 'share' | null>(null);

  const range = preset === 'custom' ? custom : rangeFor(preset);
  const rangeKey = `${range.from}_${range.to}`;
  const inRange = useMemo(() => filterRange(txs ?? [], range), [txs, rangeKey]);
  const scoped = useMemo(() => (selected.length ? inRange.filter((tx) => selected.includes(tx.categoryId)) : inRange), [inRange, selected]);
  const tot = useMemo(() => totals(scoped), [scoped]);
  const series = useMemo(() => buckets(scoped, range, preset), [scoped, rangeKey, preset]);
  const spend = useMemo(() => byCategory(scoped, 'expense'), [scoped]);
  const fmt = useCallback((n: number) => money(n), [money]);

  const labelFor = (key: string): string => (key.length === 7 ? digits(key.slice(5)) : digits(key.slice(8)));

  const toggleCat = (id: string): void => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const runExport = async (kind: 'pdf' | 'xlsx' | 'share'): Promise<void> => {
    if (scoped.length === 0) {
      pushToast({ kind: 'error', message: t('reports.noData') });
      return;
    }
    setBusy(kind);
    try {
      // Export libs (jsPDF, SheetJS) are heavy — load them only when the user exports.
      const { buildPdf, buildReportData, buildXlsx, exportFileName, saveExport, shareToWhatsApp } = await import('@/export');
      const data = buildReportData(scoped, cats, range, label);
      const ext = kind === 'xlsx' ? 'xlsx' : 'pdf';
      const blob = ext === 'pdf' ? await buildPdf(data, lang, t, currency) : buildXlsx(data, lang, t, currency);
      const fileName = exportFileName('report', range, ext);
      if (kind === 'share') {
        const text = t('export.shareText', { from: date(range.from), to: date(range.to), income: money(tot.income), expense: money(tot.expense), net: money(tot.net) });
        await shareToWhatsApp({ fileName, blob, text });
      } else {
        await saveExport(fileName, blob);
        pushToast({ kind: 'success', message: t('reports.exported', { file: fileName }) });
      }
    } catch (err) {
      console.error('export failed', err);
      pushToast({ kind: 'error', message: t('toast.error') });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl pb-8">
      <PageHeader title={t('reports.title')} />
      <div className="space-y-3 px-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {PRESETS.map((p) => (
            <Chip key={p} selected={preset === p} onClick={() => setPreset(p)}>
              {t(`reports.presets.${p}`)}
            </Chip>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-muted">
              {t('common.from')}
              <input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className="num mt-1 h-11 w-full rounded-btn border border-border bg-surface px-3 text-text" />
            </label>
            <label className="text-sm text-muted">
              {t('common.to')}
              <input type="date" value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className="num mt-1 h-11 w-full rounded-btn border border-border bg-surface px-3 text-text" />
            </label>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          {(
            [
              ['reports.totalIncome', tot.income, 'text-income'],
              ['reports.totalExpense', tot.expense, 'text-expense'],
              ['reports.net', tot.net, 'text-text'],
            ] as const
          ).map(([k, v, c]) => (
            <Card key={k} className="p-3">
              <div className="text-[11px] text-muted">{t(k)}</div>
              {/* Totals retarget in 200ms so they track the chart without stealing the hero. */}
              <CountUp value={v} format={fmt} durationMs={200} className={`mt-1 block text-sm font-semibold ${c}`} />
            </Card>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm font-medium">{date(range.from)} – {date(range.to)}</div>
          <div className="flex rounded-btn bg-surface p-1 shadow-soft">
            <button type="button" aria-label={t('reports.chart')} onClick={() => setView('chart')} className={`flex h-8 w-9 items-center justify-center rounded-[10px] ${view === 'chart' ? 'bg-brand-primary text-white' : 'text-muted'}`}><BarChart3 size={16} /></button>
            <button type="button" aria-label={t('reports.table')} onClick={() => setView('table')} className={`flex h-8 w-9 items-center justify-center rounded-[10px] ${view === 'table' ? 'bg-brand-primary text-white' : 'text-muted'}`}><Table2 size={16} /></button>
          </div>
        </div>

        <LayoutGroup>
          <AnimatePresence mode="popLayout" initial={false}>
            {view === 'chart' ? (
              <motion.div key="chart" layoutId={reduced ? undefined : 'report-surface'} className="card overflow-hidden p-4" transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }} exit={{ opacity: 0 }}>
                {/* HERO: the chart wipes in left→right on every preset change — time reads left to right. */}
                <motion.div
                  key={`${rangeKey}-${selected.join(',')}`}
                  initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }}
                  animate={{ clipPath: 'inset(0 0% 0 0)' }}
                  transition={reduced ? INSTANT : { duration: DURATION.max, ease: EASE.out }}
                >
                  {scoped.length === 0 ? <p className="py-16 text-center text-sm text-muted">{t('reports.noData')}</p> : <RevealBarChart data={series} labelFor={labelFor} money={fmt} incomeLabel={t('type.income')} expenseLabel={t('type.expense')} />}
                </motion.div>
              </motion.div>
            ) : (
              <motion.div key="table" layoutId={reduced ? undefined : 'report-surface'} className="card overflow-hidden" transition={reduced ? INSTANT : { duration: DURATION.standard, ease: EASE.out }} exit={{ opacity: 0 }}>
                <table className="w-full text-sm">
                  <thead className="bg-bg text-left text-xs text-muted">
                    <tr><th className="p-3">{t('reports.date')}</th><th className="p-3">{t('add.category')}</th><th className="p-3 text-right">{t('add.amount')}</th></tr>
                  </thead>
                  <tbody>
                    {scoped.slice(0, 200).map((tx, i) => (
                      <motion.tr
                        key={tx.id}
                        className="border-t border-border"
                        initial={reduced ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={reduced ? INSTANT : { duration: DURATION.micro, ease: EASE.out, delay: 0.12 + Math.min(i, 10) * STAGGER.transactions }}
                      >
                        <td className="num tabular p-3 text-muted">{date(tx.date)}</td>
                        <td className="p-3">{label(cats.get(tx.categoryId))}</td>
                        <td className={`num tabular p-3 text-right ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>{money(tx.amount)}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
                {scoped.length === 0 && <p className="py-10 text-center text-sm text-muted">{t('reports.noData')}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </LayoutGroup>

        <Card>
          <div className="mb-3 text-sm font-medium">{t('reports.categories')}</div>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <Donut
              redrawKey={selected.join(',') + rangeKey}
              segments={spend.map((s) => ({ id: s.categoryId, value: s.total, color: cats.get(s.categoryId)?.color ?? '#64748B' }))}
              center={<CountUp value={tot.expense} format={fmt} durationMs={200} className="text-xs font-semibold" />}
            />
            <div className="flex flex-1 flex-wrap gap-2">
              {(categories ?? []).filter((c) => c.type === 'expense').map((c) => (
                <Chip key={c.id} selected={selected.includes(c.id)} onClick={() => toggleCat(c.id)} color={c.color}>
                  {label(c)}
                </Chip>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div className="mb-3 text-sm font-medium">{t('reports.export')}</div>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" disabled={busy !== null} onClick={() => void runExport('pdf')}><FileText size={18} />{t('reports.exportPdf')}</Button>
            <Button variant="outline" disabled={busy !== null} onClick={() => void runExport('xlsx')}><FileSpreadsheet size={18} />{t('reports.exportXlsx')}</Button>
            <Button variant="primary" disabled={busy !== null} onClick={() => void runExport('share')}><Share2 size={18} /><span className="truncate">WhatsApp</span></Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
