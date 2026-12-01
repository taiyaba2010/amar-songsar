/**
 * Tiny, safe calculator for the amount field: "১০০+২০০+৩০০" or "1500+250-100".
 * Only digits, one '.' per number, '+' and '-' are understood. No eval, no other operators.
 * Sums are done in integer paisa so 0.1+0.2 is exactly 0.30.
 */

const BN = '০১২৩৪৫৬৭৮৯';
const MAX_LEN = 48;
const MAX_INT_DIGITS = 10;

/** Map one typed character to its canonical form ('0'-'9', '.', '+', '-'), or '' to drop it. */
export function canonicalChar(ch: string): string {
  if (ch >= '0' && ch <= '9') return ch;
  const bn = BN.indexOf(ch);
  if (bn >= 0) return String(bn);
  const code = ch.charCodeAt(0);
  if (code >= 0xff10 && code <= 0xff19) return String(code - 0xff10); // full-width digits
  if (ch === '+' || ch === '＋' || ch === '➕') return '+';
  if (ch === '-' || ch === '−' || ch === '–' || ch === '—' || ch === '－' || ch === '➖') return '-';
  if (ch === '.' || ch === '．' || ch === '٫') return '.';
  return ''; // spaces, commas, letters… are ignored
}

/** Clean raw input, keeping the caret at the same logical place. */
export function sanitizeExpr(raw: string, cursor: number = raw.length): { text: string; cursor: number } {
  let text = '';
  let caret = 0;
  const chars = Array.from(raw);
  let consumed = 0; // UTF-16 units consumed, to compare with the DOM caret
  for (const ch of chars) {
    const c = canonicalChar(ch);
    if (c && text.length < MAX_LEN) text += c;
    consumed += ch.length;
    if (consumed <= cursor) caret = text.length;
  }
  return { text, cursor: Math.min(caret, text.length) };
}

export type ExprResult =
  | { kind: 'empty'; hasOp: false }
  | { kind: 'ok'; value: number; hasOp: boolean }
  | { kind: 'nonPositive'; value: number; hasOp: boolean }
  | { kind: 'invalid'; hasOp: boolean };

/**
 * Evaluate a canonical expression. Grammar: [sign] number (op number)* [op]
 * A single trailing operator is tolerated while typing ("100+" → 100).
 */
export function evaluateExpr(input: string): ExprResult {
  const s = sanitizeExpr(input).text;
  if (s === '') return { kind: 'empty', hasOp: false };
  const hasOp = /[+-]/.test(s);
  let i = 0;
  let sign = 1;
  if (s[0] === '+' || s[0] === '-') {
    sign = s[0] === '-' ? -1 : 1;
    i = 1;
  }
  let total = 0; // in paisa (1/100)
  let terms = 0;
  for (;;) {
    // number
    const start = i;
    let dot = -1;
    while (i < s.length && (s[i] === '.' || (s[i] >= '0' && s[i] <= '9'))) {
      if (s[i] === '.') {
        if (dot >= 0) return { kind: 'invalid', hasOp };
        dot = i;
      }
      i++;
    }
    const num = s.slice(start, i);
    const intPart = dot >= 0 ? s.slice(start, dot) : num;
    const decPart = dot >= 0 ? s.slice(dot + 1, i) : '';
    if (intPart.length + decPart.length === 0) return { kind: 'invalid', hasOp };
    if (intPart.replace(/^0+(?=\d)/, '').length > MAX_INT_DIGITS || decPart.length > 2) return { kind: 'invalid', hasOp };
    const paisa = Number(intPart || '0') * 100 + Number((decPart + '00').slice(0, 2));
    total += sign * paisa;
    terms++;
    if (i >= s.length) break;
    // operator
    const op = s[i];
    if (op !== '+' && op !== '-') return { kind: 'invalid', hasOp };
    sign = op === '-' ? -1 : 1;
    i++;
    if (i >= s.length) break; // trailing operator while typing
  }
  if (terms === 0) return { kind: 'invalid', hasOp };
  const value = total / 100;
  if (value <= 0) return { kind: 'nonPositive', value, hasOp };
  return { kind: 'ok', value, hasOp };
}

/** Same-length display form: localized digits and a proper minus sign. Caret positions stay valid. */
export function displayExpr(text: string, bn: boolean): string {
  let out = '';
  for (const ch of text) {
    if (ch === '-') out += '−';
    else if (bn && ch >= '0' && ch <= '9') out += BN[Number(ch)];
    else out += ch;
  }
  return out;
}

/** Plain amount → field text (used when editing an existing transaction). */
export function amountToText(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '';
  return String(Math.round(n * 100) / 100);
}
