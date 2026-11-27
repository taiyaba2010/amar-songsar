/**
 * jsPDF has no complex-script shaping, so Bangla conjuncts and vowel signs break.
 * We let the browser's own text engine (HarfBuzz/Skia) shape Bangla onto a canvas,
 * then place the result in the PDF as a crisp 3× image.
 */
export interface TextImage { dataUrl: string; widthPt: number; heightPt: number }

const SCALE = 3;
const PX_PER_PT = 96 / 72;

export async function ensureBanglaFont(): Promise<void> {
  if ('fonts' in document) {
    await Promise.all([
      document.fonts.load('400 16px "Noto Sans Bengali"', 'অ'),
      document.fonts.load('600 16px "Noto Sans Bengali"', 'অ'),
      document.fonts.load('700 16px "Noto Sans Bengali"', 'অ'),
      document.fonts.load('400 16px Inter', 'A'),
      document.fonts.load('600 16px Inter', 'A'),
      document.fonts.load('700 16px Inter', 'A'),
    ]);
  }
}

const fontFor = (sizePt: number, weight: number): string => `${weight} ${sizePt * PX_PER_PT * SCALE}px "Noto Sans Bengali", Inter, sans-serif`;

let measureCtx: CanvasRenderingContext2D | null = null;
/** Width the text will occupy in the PDF, in pt. */
export function measureTextPt(text: string, sizePt: number, weight = 400): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return text.length * sizePt * 0.5;
  measureCtx.font = fontFor(sizePt, weight);
  return (measureCtx.measureText(text).width + 4) / SCALE / PX_PER_PT;
}

/** Cuts text with an ellipsis so it fits maxPt. */
export function fitText(text: string, sizePt: number, maxPt: number, weight = 400): string {
  if (measureTextPt(text, sizePt, weight) <= maxPt) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measureTextPt(`${text.slice(0, mid)}…`, sizePt, weight) <= maxPt) lo = mid;
    else hi = mid - 1;
  }
  return `${text.slice(0, lo).trimEnd()}…`;
}

export function textToImage(text: string, opts: { sizePt: number; bold?: boolean; weight?: number; color?: string }): TextImage {
  const sizePx = opts.sizePt * PX_PER_PT;
  const font = fontFor(opts.sizePt, opts.weight ?? (opts.bold ? 700 : 400));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 4;
  const h = Math.ceil(sizePx * SCALE * 1.5);
  canvas.width = Math.max(1, w);
  canvas.height = h;
  ctx.font = font;
  ctx.fillStyle = opts.color ?? '#0F172A';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 2, h / 2);
  return { dataUrl: canvas.toDataURL('image/png'), widthPt: w / SCALE / PX_PER_PT, heightPt: h / SCALE / PX_PER_PT };
}
