// Exercise screens: title band with the skill icon and size, "x / y answered", word goal, one colour per skill; dark tokens equal in both dark blocks.
// Run: node tests/exercise-ui.test.js
'use strict';
const assert = require('assert'), vm = require('vm');
const { boot, html } = require('./app-harness.js');
const B = boot({ demo: true, samples: true, hooks: 'exHeadHTML:exHeadHTML,exProgHTML:exProgHTML,exOf:exOf,nav:function(id){NAV.ex=id;TAB="library";renderPlayer()}', user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' } });
const head = (id) => B.T.exHeadHTML(B.T.exOf(id));
assert.ok(/6 questions</.test(head('l1')) && /At least 150 words</.test(head('w1')) && /2 recordings</.test(head('s1')) && /1 recording</.test(head('ra1')));
assert.ok(/<span class="exic" aria-hidden="true">/.test(head('r1')));
const evil = B.T.exHeadHTML({ kind: 'qs', skill: 'reading', title: '<img src=x>', hint: '<b>h</b>', qs: [{}] });
assert.ok(!/<img|<b>h/.test(evil) && /1 question</.test(evil), 'title and hint are escaped');
assert.ok(!/undefined|NaN/.test(['l1', 'l2', 'l3', 'r1', 'r2', 'r3', 'w1', 's1', 'ra1'].map(head).join('')));
[['l1', 'pane single exl'], ['w1', 'pane single wwide'], ['s1', 'pane single exs'], ['r1', 'pane qpane']].forEach(([id, c]) => {
  B.T.nav(id); const h = B.el('libBody').innerHTML; assert.ok(h.includes('class="' + c + '"'), id); assert.strictEqual(/id="exFill"/.test(h), /^[lr]/.test(id), id + ' progress'); });
assert.strictEqual(B.T.exProgHTML({ qs: [] }), '');

// the counter: blank, "-1" (no match chosen) and spaces are not answers; after grading it stays
const i = html.indexOf('function exProg(){'), code = html.slice(i, html.indexOf("document.addEventListener('input'", i));
const el = () => ({ style: {}, value: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }), E = { '#exFill': el(), '#exCnt': el(), '#exBar': el() }, V = {}, rows = {};
const field = (id, v) => ({ value: v, closest: () => rows[id] || (rows[id] = { classList: { toggle(c, on) { rows[id].an = on; } } }) });
const ctx = vm.createContext({ Math, String, done: false, NAV: { ex: 'x' }, exOf: () => ({ qs: [{ id: 'a', type: 'gap' }, { id: 'b', type: 'match' }, { id: 'c', type: 'mcq' }, { id: 'd', type: 'gap' }] }),
  $: (s) => { if (E[s]) return E[s]; const id = /"(\w)"/.exec(s)[1]; return /:checked/.test(s) ? (V[id] != null ? field(id, V[id]) : null) : field(id, V[id] == null ? '' : V[id]); } });
vm.runInContext(code, ctx); const run = () => { vm.runInContext('exProg()', ctx); return E['#exCnt'].textContent; };
Object.assign(V, { a: '  ', b: '-1' }); assert.strictEqual(run(), '0 / 4 answered');
Object.assign(V, { a: 'cat', b: '0', c: '0' }); assert.strictEqual(run(), '3 / 4 answered'); assert.strictEqual(E['#exFill'].style.width, '75%'); assert.strictEqual(E['#exBar'].attrs['aria-valuenow'], 3);
assert.ok(rows.a.an && rows.b.an && rows.c.an && !rows.d.an);
ctx.done = true; V.d = 'x'; assert.strictEqual(run(), '3 / 4 answered');

// dark: the media block and the data-theme block hold the same values
const css = html.slice(0, html.indexOf('<script>\n(function(){')), grab = (re) => { const o = {}; css.replace(re, (m, b) => { b.replace(/--([\w-]+)\s*:\s*([^;}]+)/g, (x, k, v) => { o[k] = v.trim(); }); }); return o; };
assert.deepStrictEqual(grab(/:root:not\(\[data-theme="light"\]\)\{([^}]*)\}/g), grab(/:root\[data-theme="dark"\]\{([^}]*)\}/g));
['tn-1', 'tn-2', 'tn-b'].forEach((k) => assert.strictEqual((css.match(new RegExp('--' + k + ':\\d+%', 'g')) || []).length, 3, k + ' in 3 places'));
console.log('exercise-ui: OK');
