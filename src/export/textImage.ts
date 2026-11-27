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
    await Promise.all([document.fonts.load('400 16px "Noto Sans Bengali"'), document.fonts.load('700 16px "Noto Sans Bengali"')]);
  }
}

export function textToImage(text: string, opts: { sizePt: number; bold?: boolean; color?: string }): TextImage {
  const sizePx = opts.sizePt * PX_PER_PT;
  const font = `${opts.bold ? 700 : 400} ${sizePx * SCALE}px "Noto Sans Bengali", sans-serif`;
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
