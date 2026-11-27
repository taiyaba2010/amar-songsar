import { jsPDF } from 'jspdf';
import type { TFunction } from 'i18next';
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CATEGORY_ICONS } from '@/components/ui/CategoryIcon';
import { formatAmount, formatDate, localizeDigits, todayISO, type Lang } from '@/lib/format';
import { currentLook } from '@/styles/themes';
import type { ReportData } from './reportData';
import { ensureBanglaFont, fitText, textToImage } from './textImage';

/**
 * Compact report (approved design 2026-11-27, files/mockups/report_compact.html):
 * dark header band with accent stripe + app logo, three rounded summary cards, one rounded box per
 * transaction (header row repeats on every page), category expense cards with progress bars,
 * footer "তৈরি … · পৃষ্ঠা x / y". All text is shaped by the browser onto canvas (Bangla-safe).
 * Units are pt; the mockup's px × 0.75 = pt (794px page = A4 595pt).
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};
const lerp = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lighten = (c: RGB, t: number): RGB => lerp(c, [255, 255, 255], t);
const darken = (c: RGB, t: number): RGB => lerp(c, [0, 0, 0], t);

const C = {
  hd1: hex('#0d0d0f'),
  hd2: hex('#1d1a14'),
  hdText: '#F5E9C8',
  hdSub: '#bfae85',
  hdMeta: '#cdbb8c',
  text: '#2b2720',
  muted: '#8a826f',
  note: '#6b6453',
  num: '#a89f88',
  border: hex('#ece6d6'),
  card: hex('#fbf9f4'),
  rowA: hex('#fcfaf5'),
  rowB: hex('#ffffff'),
  tile: hex('#f6efdc'),
  track: hex('#f1ece0'),
  income: '#15803d',
  expense: '#c62828',
  footLine: hex('#e2dccb'),
  foot: '#9a917c',
};

async function imageDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Loads an image and returns it clipped to a rounded square (app-icon look). */
async function roundedPng(url: string, px = 192, radius = 0.26): Promise<string | null> {
  const src = await imageDataUrl(url);
  if (!src) return null;
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;
    const r = px * radius;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(px, 0, px, px, r);
    ctx.arcTo(px, px, 0, px, r);
    ctx.arcTo(0, px, 0, 0, r);
    ctx.arcTo(0, 0, px, 0, r);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, 0, 0, px, px);
    return canvas.toDataURL('image/png');
  } catch {
    return src;
  }
}

/** Renders a lucide category icon (the same ones the app shows) to a PNG data URL. */
async function iconPng(name: string, color: string, px = 48): Promise<string | null> {
  const Icon = CATEGORY_ICONS[name] ?? CATEGORY_ICONS.Circle;
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    flushSync(() => root.render(createElement(Icon, { size: px, color, strokeWidth: 2.2 })));
    let svg = host.innerHTML;
    if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    canvas.getContext('2d')?.drawImage(img, 0, 0, px, px);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    root.unmount();
  }
}

function periodPill(from: string, to: string, t: TFunction): string {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  const days = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  const monthEnd = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
  if (days === 1) return t('export.pillDay');
  if (days === 7) return t('export.pillWeek');
  if (a.getDate() === 1 && b.getMonth() === a.getMonth() && b.getDate() === monthEnd) return t('export.pillMonth');
  if (a.getMonth() === 0 && a.getDate() === 1 && b.getMonth() === 11 && b.getDate() === 31 && a.getFullYear() === b.getFullYear()) return t('export.pillYear');
  return t('export.pillCustom');
}

export async function buildPdf(data: ReportData, lang: Lang, t: TFunction, currency: string): Promise<Blob> {
  await ensureBanglaFont();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 24;
  const innerW = W - 2 * M;
  const look = currentLook();
  const accent: RGB = look.pdf.line;
  const accentLight = lighten(accent, 0.55);
  const accentDark = darken(accent, 0.3);
  const n = (v: number | string): string => localizeDigits(String(v), lang);
  const money = (v: number): string => formatAmount(v, lang, { currency });
  const shortDate = (iso: string): string => {
    const d = new Date(`${iso}T00:00:00`);
    const s = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
    return localizeDigits(s, lang);
  };

  /** Draws text vertically centred on y. align right → x is the right edge. */
  const text = (s: string, x: number, y: number, size: number, o: { color?: string; weight?: number; align?: 'left' | 'right'; maxW?: number } = {}): number => {
    if (!s) return 0;
    const weight = o.weight ?? 400;
    const str = o.maxW ? fitText(s, size, o.maxW, weight) : s;
    const img = textToImage(str, { sizePt: size, weight, color: o.color ?? C.text });
    const left = o.align === 'right' ? x - img.widthPt : x;
    doc.addImage(img.dataUrl, 'PNG', left, y - img.heightPt / 2, img.widthPt, img.heightPt, undefined, 'FAST');
    return img.widthPt;
  };
  const fill = (c: RGB): void => {
    doc.setFillColor(c[0], c[1], c[2]);
  };
  const stroke = (c: RGB, w = 0.75): void => {
    doc.setDrawColor(c[0], c[1], c[2]);
    doc.setLineWidth(w);
  };
  /** Horizontal gradient made of thin strips. */
  const hGrad = (x: number, y: number, w: number, h: number, stops: RGB[], steps = 48): void => {
    const sw = w / steps;
    for (let i = 0; i < steps; i++) {
      const p = (i / (steps - 1)) * (stops.length - 1);
      const k = Math.min(stops.length - 2, Math.floor(p));
      fill(lerp(stops[k], stops[k + 1], p - k));
      doc.rect(x + i * sw, y, sw + 0.4, h, 'F');
    }
  };
  /** Rounded progress bar with a gradient fill. */
  const bar = (x: number, y: number, w: number, h: number, ratio: number): void => {
    fill(C.track);
    doc.roundedRect(x, y, w, h, h / 2, h / 2, 'F');
    const fw = Math.max(h, w * Math.min(1, Math.max(0, ratio)));
    const r = h / 2;
    fill(accentDark);
    doc.circle(x + r, y + r, r, 'F');
    fill(accentLight);
    doc.circle(x + fw - r, y + r, r, 'F');
    if (fw > h) hGrad(x + r, y, fw - h, h, [accentDark, accent, accentLight], 24);
  };
  const sectionTitle = (title: string, y: number): void => {
    fill(accent);
    doc.roundedRect(M, y - 6, 3, 12, 1.5, 1.5, 'F');
    text(title, M + 9, y, 10, { weight: 700, color: '#3a352a' });
  };

  // ---------- assets ----------
  const logo = await roundedPng(`${import.meta.env.BASE_URL}brand/icon-192.png`);
  const iconKeys = new Map<string, string | null>();
  const keyOf = (icon: string, color: string): string => `${icon}|${color}`;
  for (const r of [...data.rows, ...data.byCategory]) {
    const k = keyOf(r.icon, r.color);
    if (!iconKeys.has(k)) iconKeys.set(k, await iconPng(r.icon, r.color));
  }
  const drawIcon = (icon: string, color: string, x: number, y: number, size: number, tile = true): void => {
    if (tile) {
      fill(C.tile);
      doc.roundedRect(x, y, size, size, size * 0.3, size * 0.3, 'F');
    }
    const png = iconKeys.get(keyOf(icon, color));
    const pad = tile ? size * 0.2 : 0;
    if (png) doc.addImage(png, 'PNG', x + pad, y + pad, size - 2 * pad, size - 2 * pad, undefined, 'FAST');
  };

  // ---------- header band ----------
  const HD = 72;
  hGrad(0, 0, W, HD, [C.hd1, C.hd2], 60);
  hGrad(0, HD, W, 3, [accentDark, accentLight, accent, accentDark], 60);
  if (logo) doc.addImage(logo, 'PNG', M, 13, 28, 28);
  text(t('export.appTitle'), M + 36, 21, 14, { weight: 700, color: look.pdf.title });
  text(t('export.subtitle'), M + 36, 35, 8.5, { color: C.hdSub });
  // pill
  const pill = periodPill(data.range.from, data.range.to, t);
  const pillW = textToImage(pill, { sizePt: 8.5 }).widthPt + 22;
  stroke(lerp(accent, C.hd2, 0.45), 0.75);
  doc.roundedRect(W - M - pillW, 17, pillW, 20, 10, 10, 'S');
  text(pill, W - M - pillW + 11, 27, 8.5, { color: look.pdf.title });
  const metaW = text(`${t('export.period')}: ${formatDate(data.range.from, lang)} – ${formatDate(data.range.to, lang)}`, M, 56, 8.5, { color: C.hdMeta });
  text(t('export.txCount', { n: n(data.rows.length) }), M + metaW + 18, 56, 8.5, { color: C.hdMeta });

  // ---------- summary cards ----------
  let y = HD + 3 + 14;
  const gap = 10;
  const cw = (innerW - 2 * gap) / 3;
  const ch = 44;
  const cards: { label: string; value: string; color: string; dark?: boolean }[] = [
    { label: t('reports.totalIncome'), value: money(data.totals.income), color: C.income },
    { label: t('reports.totalExpense'), value: money(data.totals.expense), color: C.expense },
    { label: t('export.netBalance'), value: money(data.totals.net), color: look.pdf.title, dark: true },
  ];
  cards.forEach((c, i) => {
    const x = M + i * (cw + gap);
    if (c.dark) {
      fill(C.hd2);
      doc.roundedRect(x, y, cw, ch, 10, 10, 'F');
    } else {
      fill(C.card);
      stroke(C.border);
      doc.roundedRect(x, y, cw, ch, 10, 10, 'FD');
    }
    text(c.label, x + 11, y + 13, 8.5, { color: c.dark ? C.hdMeta : '#7a7364' });
    text(c.value, x + 11, y + 30, 13.5, { weight: 700, color: c.color, maxW: cw - 22 });
  });
  y += ch + 20;

  // ---------- transaction list ----------
  const rowH = 22;
  const rowGap = 3;
  const padX = 9;
  const col = { no: padX, date: padX + 26, cat: padX + 98, note: padX + 232 };
  const noteW = innerW - col.note - padX - 100;
  const footerSpace = 46;
  const drawColHeader = (yy: number): void => {
    const s = 7.8;
    text(t('export.colNo'), M + col.no, yy, s, { color: C.muted });
    text(t('export.colDate'), M + col.date, yy, s, { color: C.muted });
    text(t('export.colCategory'), M + col.cat, yy, s, { color: C.muted });
    text(t('export.colNote'), M + col.note, yy, s, { color: C.muted });
    text(t('export.colAmount'), W - M - padX, yy, s, { color: C.muted, align: 'right' });
  };

  sectionTitle(t('export.listTitle'), y);
  y += 15;
  drawColHeader(y);
  y += 8;
  if (data.rows.length === 0) {
    fill(C.rowA);
    stroke(C.border);
    doc.roundedRect(M, y, innerW, 30, 7.5, 7.5, 'FD');
    text(t('export.noTx'), W / 2 - 60, y + 15, 9, { color: C.muted });
    y += 30 + rowGap;
  }
  data.rows.forEach((r, i) => {
    if (y + rowH > H - footerSpace) {
      doc.addPage();
      y = 30;
      drawColHeader(y);
      y += 8;
    }
    fill(i % 2 === 0 ? C.rowA : C.rowB);
    stroke(C.border);
    doc.roundedRect(M, y, innerW, rowH, 7.5, 7.5, 'FD');
    const cy = y + rowH / 2;
    text(n(i + 1), M + col.no, cy, 7.8, { color: C.num });
    text(shortDate(r.date), M + col.date, cy, 8.4, { color: C.text });
    drawIcon(r.icon, r.color, M + col.cat, cy - 7.5, 15);
    text(r.category, M + col.cat + 21, cy, 8.4, { weight: 600, color: C.text, maxW: col.note - col.cat - 27 });
    text(r.note, M + col.note, cy, 8.4, { color: C.note, maxW: noteW });
    const inc = r.type === 'income';
    const amtW = text(`${inc ? '+' : '−'} ${money(r.amount)}`, W - M - padX, cy, 8.6, { weight: 700, color: inc ? C.income : C.expense, align: 'right' });
    fill(hex(inc ? C.income : C.expense));
    doc.circle(W - M - padX - amtW - 5.5, cy, 2.6, 'F');
    y += rowH + rowGap;
  });

  // ---------- category expense cards ----------
  const exp = data.byCategory.filter((c) => c.type === 'expense');
  if (exp.length > 0) {
    const MAX = 8;
    const othersLabel = t('export.others');
    // The app's own "other" category folds into the Others card when the list is cut, so it never shows twice.
    const shown = exp.length > MAX ? exp.filter((c) => c.category !== othersLabel).slice(0, MAX - 1) : exp;
    const rest = exp.filter((c) => !shown.includes(c));
    const items = rest.length
      ? [...shown, { category: othersLabel, total: rest.reduce((s, c) => s + c.total, 0), icon: 'Ellipsis', color: '#64748B', type: 'expense' as const }]
      : shown;
    if (rest.length && !iconKeys.has(keyOf('Ellipsis', '#64748B'))) iconKeys.set(keyOf('Ellipsis', '#64748B'), await iconPng('Ellipsis', '#64748B'));
    const totalExp = data.totals.expense || 1;
    const per = 4;
    const g = 6;
    const bw = (innerW - (per - 1) * g) / per;
    const bh = 44;
    const rows = Math.ceil(items.length / per);
    const need = 14 + 16 + rows * (bh + g);
    y += 10;
    if (y + need > H - footerSpace) {
      doc.addPage();
      y = 34;
    }
    sectionTitle(t('export.byCategoryTitle'), y);
    y += 14;
    items.forEach((c, i) => {
      const x = M + (i % per) * (bw + g);
      const yy = y + Math.floor(i / per) * (bh + g);
      fill(C.rowB);
      stroke(C.border);
      doc.roundedRect(x, yy, bw, bh, 9, 9, 'FD');
      drawIcon(c.icon, c.color, x + 9, yy + 6, 11, false);
      text(c.category, x + 24, yy + 11.5, 8.4, { color: C.text, maxW: bw - 33 });
      const pct = Math.round((c.total / totalExp) * 100);
      text(`${money(c.total)} · ${n(pct)}%`, x + 9, yy + 24, 8.6, { weight: 700, color: C.text, maxW: bw - 18 });
      bar(x + 9, yy + 32, bw - 18, 6, c.total / totalExp);
    });
    y += rows * (bh + g);
  }

  // ---------- footer on every page ----------
  const pages = doc.getNumberOfPages();
  const footer = t('export.footer', { d: formatDate(todayISO(), lang) });
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    stroke(C.footLine, 0.75);
    doc.setLineDashPattern([2.5, 2.5], 0);
    doc.line(M, H - 32, W - M, H - 32);
    doc.setLineDashPattern([], 0);
    text(footer, M, H - 20, 8, { color: C.foot });
    text(t('export.page', { x: n(p), y: n(pages) }), W - M, H - 20, 8, { color: C.foot, align: 'right' });
  }

  return doc.output('blob');
}

