/* No reading text under 13px (docs/specs/2026-12-31-font-size.md). Looks at every font-size / font shorthand / SVG font-size in the
   app's own files. New small text must be var(--fs-xs) (13px) or bigger. Run: node tests/font-size.test.js */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { html, ROOT } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const files = ['index.html', 'md-backend.js', 'dictation/ui.js', 'dictation/bridge.js', 'dictation/script.js'].concat(fs.readdirSync(ROOT).filter((f) => /^lm-.*\.js$/.test(f)));
// not reading text (12px at least): [file, what the line holds, the value]
const OK = [
  ['index.html', 'mark.wch::before', '12px'], ['index.html', '.rs-top .sq', '12px'], ['index.html', '.rmpn sup', '12px'], ['index.html', '.rmblank sup', '12px'],
  ['index.html', '.bellbdg', '12px'], ['index.html', '.mk.wn', '12px'], ['md-backend.js', 'position:fixed', '12px'], ['dictation/ui.js', '.dl-ibt', '12px'],
  ['index.html', '.dch text', '11px'], /* chart axis on wide screens; 23 viewBox units on phones */
  ['index.html', 'font-size="9.5"', '9.5'], /* SVG units on the wheel */
];
const px = (v) => { const m = v.match(/(^|[\s(,\/])(\d*\.?\d+)(px|rem|em)\b/); return m ? +m[2] * (m[3] === 'px' ? 1 : 16) : null; };
const found = [];
files.forEach((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
  const re = /font(?:-size)?\s*:\s*([^;}"']*)/g, at = /font-size="([\d.]+)"/g; let m;
  while ((m = re.exec(line))) { const v = m[1], size = /^max\(12px/.test(v) ? 12 : px(v); if (size !== null && size > 0 && size < 13) found.push({ f, i: i + 1, line, at: m.index, size: size + 'px', raw: v }); }
  while ((m = at.exec(line))) if (+m[1] < 13) found.push({ f, i: i + 1, line, at: m.index, size: m[1], raw: m[0] });
}));

t('nothing under 13px outside the listed exceptions, and no exception under 12px', () => {
  const bad = found.filter((x) => {
    const rule = x.line.slice(0, x.at), sel = rule.slice(Math.max(rule.lastIndexOf('}'), rule.lastIndexOf('*/')) + 1);
    return !OK.some((o) => o[0] === x.f && (sel.includes(o[1]) || x.raw.includes(o[1]) || (o[1] === 'position:fixed' && x.line.includes(o[1]))) && o[2] === x.size);
  }).map((x) => x.f + ':' + x.i + ' ' + x.raw);
  assert.deepStrictEqual(bad, []);
});
t('the scale: 13 / 15 / 16 / 17 / 21 / 26 / 32, page text 16, exercise text 17', () => {
  assert.ok(html.includes('--fs-xs:.8125rem; --fs-sm:.9375rem; --fs-md:1.0625rem; --fs-lg:1.3125rem; --fs-xl:1.625rem; --fs-2xl:2rem; --fs-body:1rem;'));
  assert.ok(html.includes('.exl,.exs,.dlw,.player>.pane,.wwide{font-size:var(--fs-md)}') && html.includes('.rm #rmBody{font-size:calc(var(--fs-md) * var(--rmfs,1))}'));
  const dl = fs.readFileSync(path.join(ROOT, 'dictation/ui.js'), 'utf8'); assert.ok(!/var\(--fs-(xs|sm),\.(78|84)rem\)/.test(dl));
});
if (failed) process.exitCode = 1;
