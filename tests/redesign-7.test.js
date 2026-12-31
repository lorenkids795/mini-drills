/* Redesign batch 7: CSS clean-up. Keeps hand-written sizes from growing back and every var(--x) declared.
   A new rule should use --fs-* / --r-* / --sp-* (docs/DESIGN.md). Run: node tests/redesign-7.test.js */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { html, ROOT } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const at = html.indexOf('<style>', html.indexOf('<style>:root') + 10), CSS = html.slice(at, html.indexOf('</style>', at)).replace(/\/\*[\s\S]*?\*\//g, '');
const decls = (CSS.match(/[{;]\s*[a-z-]+\s*:[^;{}]*(?=[;}])/g) || []).map((d) => { const i = d.indexOf(':'); return [d.slice(1, i).trim(), d.slice(i + 1).trim()]; });
const count = (prop, value) => decls.filter((d) => prop.test(d[0]) && value.test(d[1])).length;
const SPACE = /^(padding|margin)(-[a-z-]+)?$|^(row-|column-)?gap$/, RADIUS = /^border(-(top|bottom)-(left|right))?-radius$/;
const NUM = /(^|[\s(])-?(\d*\.)?\d*[1-9]\d*(px|rem|em)/;

t('hand-written numbers do not grow back (limits = what was left after the clean-up)', () => {
  const n = { font: count(/^font-size$/, /^-?(\d*\.)?\d+(px|rem|em)/), space: count(SPACE, NUM), radius: count(RADIUS, /(^|\s)(\d*\.)?\d*[1-9]\d*px/) };
  assert.ok(n.font <= 118 && n.space <= 760 && n.radius <= 21, JSON.stringify(n));
});
t('a size that is exactly a token is written as the token', () => {
  const bad = decls.filter(([p, v]) => !/calc\(|env\(/.test(v) && ((SPACE.test(p) && /(^|\s)(4|8|12|16|24|32)px(\s|$|!)/.test(v)) || (RADIUS.test(p) && !v.includes('/') && /(^|\s)(4|8|12|16)px(\s|$|!)/.test(v)) || (p === 'font-size' && /^(\.8125|\.9375|1|1\.0625|1\.3125|1\.625|2)rem(\s*!important)?$/.test(v))));
  assert.deepStrictEqual(bad.slice(0, 5), []);
});
t('every var(--x) used in the styles is declared somewhere (CSS or the app)', () => {
  const src = [html].concat(fs.readdirSync(ROOT).filter((f) => /^(md|lm)-.*\.js$/.test(f)).map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'))).join('\n');
  const missing = [...new Set((CSS.match(/var\(\s*--[\w-]+(?=\s*\))/g) || []).map((m) => m.replace(/var\(\s*/, '')))].filter((v) => !new RegExp(v + "\\s*:|setProperty\\(\\s*['\"]" + v).test(src));
  assert.deepStrictEqual(missing, []);
});
t('the dead classes stay gone', () => {
  ['.strip', '.rt{', 'button.rt', '.ch text', '.ch .', '.tn{', '.miss{', '.lumod.det'].forEach((s) => assert.ok(!CSS.includes(s), s));
});
if (failed) process.exitCode = 1;
