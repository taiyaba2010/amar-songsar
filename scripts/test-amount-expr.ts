// Quick sanity check for the amount calculator: npx tsx scripts/test-amount-expr.ts (or esbuild + node)
import { displayExpr, evaluateExpr, sanitizeExpr } from '../src/lib/amountExpr';

const cases: [string, string, number?][] = [
  ['১০০+২০০+৩০০', 'ok', 600],
  ['1500+250-100', 'ok', 1650],
  ['১৫০০ + ২৫০ − ১০০', 'ok', 1650],
  ['100 ＋ 50', 'ok', 150],
  ['0.1+0.2', 'ok', 0.3],
  ['12.50+7.25', 'ok', 19.75],
  ['250', 'ok', 250],
  ['100+', 'ok', 100],
  ['', 'empty'],
  ['100++200', 'invalid'],
  ['1.2.3', 'invalid'],
  ['100+-50', 'invalid'],
  ['.', 'invalid'],
  ['1.234', 'invalid'],
  ['100-100', 'nonPositive', 0],
  ['50-100', 'nonPositive', -50],
  ['-100', 'nonPositive', -100],
  ['abc', 'empty'],
];
let fail = 0;
for (const [input, kind, value] of cases) {
  const r = evaluateExpr(input);
  const ok = r.kind === kind && (value === undefined || ('value' in r && Math.abs(r.value - value) < 1e-9));
  if (!ok) fail++;
  console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(input), '→', JSON.stringify(r));
}
const s = sanitizeExpr('১০০ + ২০০', 5);
const sOk = s.text === '100+200' && s.cursor === 4;
console.log(sOk ? 'PASS' : 'FAIL', 'sanitize caret', JSON.stringify(s));
if (!sOk) fail++;
const d = displayExpr('1500+250-100', true);
const dOk = d === '১৫০০+২৫০−১০০';
console.log(dOk ? 'PASS' : 'FAIL', 'display', d);
if (!dOk) fail++;
console.log(fail ? `${fail} FAILED` : 'ALL PASS');
process.exit(fail ? 1 : 0);
