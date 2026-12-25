// Desktop sidebar = fixed icon rail that opens over the page and never changes the page layout.
// Run: node tests/sidebar-rail.test.js
'use strict';
const assert = require('assert');
const { html } = require('./app-harness.js');
const src = html.slice(html.indexOf('var SB={open:false};'), html.indexOf('(function(){var mq=window.matchMedia&&matchMedia(\'(min-width:1024px)\')'));
function page(wide) {
  const list = () => { const s = new Set(); return { s, contains: (c) => s.has(c), add: (c) => s.add(c), toggle: (c, on) => { if (on) s.add(c); else s.delete(c); } }; };
  const body = { classList: list() }, root = { classList: list() }, focus = [], bg = { hidden: true }, attrs = {};
  body.classList.add('nav-on');
  const btn = { setAttribute: (k, v) => { attrs[k] = v; }, focus: () => focus.push('btn') }, first = { focus: () => focus.push('tab') };
  const $ = (q) => ({ '#sbBtn': btn, '#sbBg': bg, '#tabs button': first })[q];
  const mm = () => ({ matches: wide });
  const api = new Function('document', 'window', 'matchMedia', '$', src + ';return {sbSet:sbSet,sbInit:sbInit,SB:SB}')({ body, documentElement: root, addEventListener: () => {} }, { matchMedia: mm }, mm, $);
  return { api, body: body.classList.s, bg, focus, attrs };
}
let p = page(true); p.api.sbInit(); assert.ok(!p.body.has('sb-open') && p.bg.hidden, 'starts as a rail');
p.api.sbSet(true, true); assert.ok(p.body.has('sb-open') && !p.bg.hidden && !p.body.has('sb-lock'), 'open: a click outside closes it, the page still scrolls');
assert.deepStrictEqual(p.focus, ['tab']); assert.strictEqual(p.attrs['aria-expanded'], 'true');
p.api.sbSet(false, true); assert.ok(p.bg.hidden); assert.deepStrictEqual(p.focus, ['tab', 'btn']);
p = page(false); p.api.sbSet(true, true); assert.ok(p.body.has('sb-lock') && !p.bg.hidden, 'phone: drawer with the page locked');
const css = html.slice(0, html.indexOf('</style>\n\n<div class="app">')).replace(/\/\*[\s\S]*?\*\//g, '');
assert.ok(/body\.nav-on\.sb-wide \.side\{position:fixed/.test(css));
assert.ok(!/sb-open[^{}]*\.(shell|mainc|app)\b/.test(css), 'opening never touches the page');
assert.ok(!/sbPref|md-sb/.test(html));
console.log('sidebar-rail: OK');
