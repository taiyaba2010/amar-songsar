import type { Borders, Fill, Font, Worksheet } from 'exceljs';
import type { TFunction } from 'i18next';
import { formatDate, type Lang } from '@/lib/format';
import type { ReportData } from './reportData';

/**
 * Styled workbook (approved 2026-11-27): summary at the top, then a clean table with a dark header
 * row, thin borders, alternating row fill and green/red amounts. Amounts are real numbers with a
 * currency number format, so sums/filters work. ExcelJS is lazy-loaded with the export module.
 */
const DARK = 'FF1D1A14';
const GOLD = 'FFFFE08A';
const BORDER = 'FFECE6D6';
const ROW_A = 'FFFCFAF5';
const ROW_B = 'FFFFFFFF';
const INCOME = 'FF15803D';
const EXPENSE = 'FFC62828';
const MUTED = 'FF7A7364';

const solid = (argb: string): Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const thin: Borders = {
  top: { style: 'thin', color: { argb: BORDER } },
  left: { style: 'thin', color: { argb: BORDER } },
  bottom: { style: 'thin', color: { argb: BORDER } },
  right: { style: 'thin', color: { argb: BORDER } },
  diagonal: {},
};
const font = (f: Partial<Font>): Partial<Font> => ({ name: 'Noto Sans Bengali', size: 11, ...f });

function styleHeader(ws: Worksheet, rowNo: number, cols: number): void {
  const row = ws.getRow(rowNo);
  row.height = 22;
  for (let c = 1; c <= cols; c++) {
    const cell = row.getCell(c);
    cell.fill = solid(DARK);
    cell.font = font({ bold: true, color: { argb: GOLD } });
    cell.border = thin;
    cell.alignment = { vertical: 'middle', horizontal: c === cols ? 'right' : 'left' };
  }
}

export async function buildXlsx(data: ReportData, lang: Lang, t: TFunction, currency: string): Promise<Blob> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'আমার সংসার';
  wb.created = new Date();
  const cur = currency.replace(/"/g, '');
  const numFmt = `"${cur} "#,##0.00;-"${cur} "#,##0.00`;
  const signedFmt = `"+ ${cur} "#,##0.00;"− ${cur} "#,##0.00;"${cur} "0.00`;

  // ---------- report ----------
  const ws = wb.addWorksheet('report', { views: [{ state: 'frozen', ySplit: 9, showGridLines: false }] });
  ws.columns = [{ width: 6 }, { width: 16 }, { width: 22 }, { width: 11 }, { width: 34 }, { width: 16 }];
  const COLS = 6;

  ws.mergeCells(1, 1, 1, COLS);
  const title = ws.getCell(1, 1);
  title.value = `${t('export.appTitle')} — ${t('export.subtitle')}`;
  title.font = font({ size: 15, bold: true, color: { argb: GOLD } });
  title.fill = solid(DARK);
  title.alignment = { vertical: 'middle' };
  ws.getRow(1).height = 30;
  ws.mergeCells(2, 1, 2, COLS);
  const period = ws.getCell(2, 1);
  period.value = `${t('export.period')}: ${formatDate(data.range.from, lang)} – ${formatDate(data.range.to, lang)}   ·   ${t('export.txCount', { n: data.rows.length })}`;
  period.font = font({ size: 10, color: { argb: 'FFCDBB8C' } });
  period.fill = solid(DARK);
  ws.getRow(2).height = 20;

  const summary: [string, number, string][] = [
    [t('reports.totalIncome'), data.totals.income, INCOME],
    [t('reports.totalExpense'), data.totals.expense, EXPENSE],
    [t('export.netBalance'), data.totals.net, 'FF9A7114'],
  ];
  summary.forEach(([label, value, color], i) => {
    const r = 4 + i;
    ws.mergeCells(r, 1, r, 3);
    const l = ws.getCell(r, 1);
    l.value = label;
    l.font = font({ color: { argb: MUTED } });
    l.fill = solid('FFFBF9F4');
    l.border = thin;
    const v = ws.getCell(r, 4);
    ws.mergeCells(r, 4, r, 5);
    v.value = value;
    v.numFmt = numFmt;
    v.font = font({ bold: true, size: 12, color: { argb: color } });
    v.fill = solid('FFFBF9F4');
    v.border = thin;
    v.alignment = { horizontal: 'left' };
  });

  const H = 9;
  ws.getRow(H).values = [t('export.colNo'), t('export.colDate'), t('export.colCategory'), t('export.type'), t('export.colNote'), t('export.colAmount')];
  styleHeader(ws, H, COLS);
  ws.autoFilter = { from: { row: H, column: 1 }, to: { row: H, column: COLS } };

  data.rows.forEach((r, i) => {
    const rowNo = H + 1 + i;
    const inc = r.type === 'income';
    const row = ws.getRow(rowNo);
    row.values = [i + 1, formatDate(r.date, lang), r.category, t(`type.${r.type}`), r.note, inc ? r.amount : -r.amount];
    for (let c = 1; c <= COLS; c++) {
      const cell = row.getCell(c);
      cell.fill = solid(i % 2 === 0 ? ROW_A : ROW_B);
      cell.border = thin;
      cell.font = font({ size: 10.5, color: { argb: c === 1 ? 'FFA89F88' : 'FF2B2720' } });
      cell.alignment = { vertical: 'middle' };
    }
    const amt = row.getCell(COLS);
    amt.numFmt = signedFmt;
    amt.font = font({ size: 10.5, bold: true, color: { argb: inc ? INCOME : EXPENSE } });
    amt.alignment = { horizontal: 'right' };
    row.getCell(4).font = font({ size: 10, color: { argb: inc ? INCOME : EXPENSE } });
  });

  // ---------- by-category ----------
  const wc = wb.addWorksheet('by-category', { views: [{ state: 'frozen', ySplit: 1, showGridLines: false }] });
  wc.columns = [{ width: 26 }, { width: 12 }, { width: 16 }, { width: 10 }];
  wc.getRow(1).values = [t('export.colCategory'), t('export.type'), t('export.colAmount'), '%'];
  styleHeader(wc, 1, 4);
  data.byCategory.forEach((c, i) => {
    const base = c.type === 'income' ? data.totals.income : data.totals.expense;
    const row = wc.getRow(2 + i);
    row.values = [c.category, t(`type.${c.type}`), c.total, base ? c.total / base : 0];
    for (let k = 1; k <= 4; k++) {
      const cell = row.getCell(k);
      cell.fill = solid(i % 2 === 0 ? ROW_A : ROW_B);
      cell.border = thin;
      cell.font = font({ size: 10.5 });
    }
    row.getCell(3).numFmt = numFmt;
    row.getCell(3).font = font({ size: 10.5, bold: true, color: { argb: c.type === 'income' ? INCOME : EXPENSE } });
    row.getCell(4).numFmt = '0%';
  });

  // ---------- data (raw, for formulas / import) ----------
  const wd = wb.addWorksheet('data', { views: [{ state: 'frozen', ySplit: 1 }] });
  wd.columns = [
    { header: 'date', key: 'date', width: 12 },
    { header: 'type', key: 'type', width: 10 },
    { header: 'category', key: 'category', width: 24 },
    { header: 'note', key: 'note', width: 34 },
    { header: 'amount', key: 'amount', width: 14 },
  ];
  data.rows.forEach((r) => wd.addRow({ date: r.date, type: r.type, category: r.category, note: r.note, amount: r.amount }));
  styleHeader(wd, 1, 5);

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
