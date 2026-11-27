import { jsPDF } from 'jspdf';
import autoTable, { type CellHookData } from 'jspdf-autotable';
import type { TFunction } from 'i18next';
import { formatAmount, formatDate, localizeDigits, todayISO, type Lang } from '@/lib/format';
import type { ReportData } from './reportData';
import { ensureBanglaFont, textToImage } from './textImage';

const BRAND: [number, number, number] = [15, 118, 110];

export async function buildPdf(data: ReportData, lang: Lang, t: TFunction, currency: string): Promise<Blob> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const bn = lang === 'bn';
  if (bn) await ensureBanglaFont();
  const margin = 40;
  const pageW = doc.internal.pageSize.getWidth();

  const drawText = (text: string, x: number, y: number, sizePt: number, bold = false, color = '#0F172A'): void => {
    if (bn) {
      const img = textToImage(text, { sizePt, bold, color });
      doc.addImage(img.dataUrl, 'PNG', x, y - img.heightPt / 2, img.widthPt, img.heightPt);
    } else {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(sizePt);
      doc.setTextColor(color);
      doc.text(text, x, y, { baseline: 'middle' });
    }
  };

  // Header band with localized app name.
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageW, 72, 'F');
  drawText(t('export.headerTitle'), margin, 30, 18, true, '#FFFFFF');
  drawText(`${t('export.period')}: ${formatDate(data.range.from, lang)} – ${formatDate(data.range.to, lang)}`, margin, 54, 10, false, '#E2F3F1');

  const money = (n: number): string => formatAmount(n, lang, { currency });
  drawText(t('export.summary'), margin, 98, 12, true);
  drawText(`${t('reports.totalIncome')}: ${money(data.totals.income)}`, margin, 118, 10, false, '#059669');
  drawText(`${t('reports.totalExpense')}: ${money(data.totals.expense)}`, margin + 180, 118, 10, false, '#E11D48');
  drawText(`${t('reports.net')}: ${money(data.totals.net)}`, margin + 360, 118, 10, true);

  const head = [[t('reports.date'), t('add.category'), t('add.note'), t('add.amount')]];
  const body = data.rows.map((r) => [formatDate(r.date, lang), `${t(`type.${r.type}`)} · ${r.category}`, r.note, `${r.type === 'income' ? '+' : '−'}${money(r.amount)}`]);

  // In Bangla we blank the cell text and paint shaped images instead (see textImage.ts).
  const imageCell = (hook: CellHookData): void => {
    if (!bn) return;
    const raw = hook.cell.raw;
    const text = typeof raw === 'string' ? raw : '';
    if (!text) return;
    const isHead = hook.section === 'head';
    const img = textToImage(text, { sizePt: 9, bold: isHead, color: isHead ? '#FFFFFF' : '#0F172A' });
    const maxW = hook.cell.width - 8;
    const scale = Math.min(1, maxW / img.widthPt);
    const isAmount = hook.column.index === 3;
    const x = isAmount ? hook.cell.x + hook.cell.width - 4 - img.widthPt * scale : hook.cell.x + 4;
    doc.addImage(img.dataUrl, 'PNG', x, hook.cell.y + (hook.cell.height - img.heightPt * scale) / 2, img.widthPt * scale, img.heightPt * scale);
  };

  autoTable(doc, {
    startY: 140,
    head,
    body,
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 5, minCellHeight: 20, textColor: bn ? [255, 255, 255] : [15, 23, 42] },
    headStyles: { fillColor: BRAND, textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [253, 252, 247] },
    columnStyles: { 3: { halign: 'right' } },
    willDrawCell: (hook) => {
      if (bn) hook.cell.text = [];
    },
    didDrawCell: imageCell,
    didDrawPage: () => {
      const page = doc.getNumberOfPages();
      const footer = `${t('export.generated')}: ${formatDate(todayISO(), lang)} · ${localizeDigits(String(page), lang)}`;
      drawText(footer, margin, doc.internal.pageSize.getHeight() - 20, 8, false, '#64748B');
    },
  });

  return doc.output('blob');
}
