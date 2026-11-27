/**
 * Look registry. Each look is a pair of CSS-variable blocks in globals.css keyed by
 * [data-theme='<id>'] (light) and [data-theme='<id>'].dark (dark). Components never hard-code
 * colours, so adding a look = add its variable blocks + an entry here; nothing else changes.
 */
export interface Look {
  id: string;
  /** Name shown if a picker is added later. */
  label: { bn: string; en: string };
  /** Status/nav bar + WebView background behind the app (keep in sync with --bg). */
  bg: { light: string; dark: string };
  /** Picker swatch (main accent → deep). */
  swatch: [string, string];
  /** PDF report header: accent line, title colour, table-head text (header band stays near-black). */
  pdf: { line: [number, number, number]; title: string; headText: [number, number, number] };
}

export const LOOKS: Look[] = [
  { id: 'gold-glass', label: { bn: 'গোল্ড গ্লাস', en: 'Gold glass' }, bg: { light: '#FBF6EA', dark: '#070707' }, swatch: ['#FFE08A', '#9A7114'], pdf: { line: [212, 175, 55], title: '#E6BE5A', headText: [240, 210, 122] } },
  { id: 'aurora-violet', label: { bn: 'অরোরা বেগুনি', en: 'Aurora violet' }, bg: { light: '#FBF2FF', dark: '#070707' }, swatch: ['#E879F9', '#5B1A9E'], pdf: { line: [192, 132, 252], title: '#C084FC', headText: [243, 217, 255] } },
  { id: 'ice-cyan', label: { bn: 'আইস সায়ান', en: 'Ice cyan' }, bg: { light: '#F1FEFF', dark: '#070707' }, swatch: ['#67E8F9', '#0E4F66'], pdf: { line: [34, 211, 238], title: '#22D3EE', headText: [214, 251, 255] } },
  { id: 'rose-coral', label: { bn: 'রোজ কোরাল', en: 'Rose coral' }, bg: { light: '#FFF4F2', dark: '#070707' }, swatch: ['#FDA4AF', '#8A1538'], pdf: { line: [251, 113, 133], title: '#FB7185', headText: [255, 225, 218] } },
];

export const DEFAULT_LOOK = 'gold-glass';

export function lookById(id: string | undefined): Look {
  return LOOKS.find((l) => l.id === id) ?? LOOKS.find((l) => l.id === DEFAULT_LOOK)!;
}

/** Applies a look + light/dark to <html>, and keeps the browser theme-color meta in step. */
export function applyLook(id: string | undefined, dark: boolean): void {
  const look = lookById(id);
  const root = document.documentElement;
  root.dataset.theme = look.id;
  root.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? look.bg.dark : look.bg.light);
}

/** The look currently applied to <html> (used by exports). */
export function currentLook(): Look {
  return lookById(document.documentElement.dataset.theme);
}
