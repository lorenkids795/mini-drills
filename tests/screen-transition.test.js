// Change of screen: only new content fades in; unchanged parts and tab / step bars stay still, their buttons glide between colours.
// Run: node tests/screen-transition.test.js
'use strict';
const assert = require('assert');
const { html } = require('./app-harness.js');
const code = html.slice(html.indexOf('var SCR_ACT={'), html.indexOf('function curDark(){'));
// tiny elements: n(class, children or text, {color})
function n(cls, kids, o) {
  o = o || {}; const e = { cls: cls.split(' '), hidden: !!o.hidden, id: o.id || '', tag: o.tag || 'div', children: Array.isArray(kids) ? kids : [], text: Array.isArray(kids) ? '' : kids || '', col: o.col || 'grey', anim: [] };
  Object.defineProperty(e, 'outerHTML', { get: () => '<' + e.tag + ' ' + cls + ' ' + e.col + '>' + e.text + (o.words || '') + e.children.map((c) => c.outerHTML).join('') + '</>' });
  Object.defineProperty(e, 'textContent', { get: () => (e.tag === 'svg' ? '' : e.text + (o.words || '') + e.children.map((c) => c.textContent).join('')) });
  e.childNodes = e.children.concat(o.words ? [{ nodeType: 3, nodeValue: o.words }] : []); e.matches = (q) => q.split(',').some((x) => (x[0] === '.' ? e.cls.indexOf(x.slice(1)) >= 0 : e.tag === x)); e.animate = (k, t) => { e.anim.push([k, t]); };
  e.querySelectorAll = () => { const L = []; (function go(x) { x.children.forEach((c) => { if (/^(button|span|i)$/.test(c.tag)) L.push(c); go(c); }); })(e); return L; };
  return e;
}
function world(secs, o) {
  o = o || {}; const P = { secs, frames: [], stops: 0, dialog: false };
  const window = { matchMedia: true, getComputedStyle: true, requestAnimationFrame: true, addEventListener: (t, f, c) => { assert.ok(t === 'click' && c === true); P.on = f; } };
  Object.assign(P, new Function('window', 'matchMedia', '$', '$$', 'getComputedStyle', 'requestAnimationFrame', 'uxStop', 'PV', 'U', code + ';return {SCR_ACT:SCR_ACT,SCR_MS:SCR_MS,scrWatch:scrWatch}')(window, () => ({ matches: !!o.reduce }),
    () => (P.dialog ? {} : null), () => P.secs, (x) => ({ backgroundColor: 'none', color: x.col, borderTopColor: 'x', borderBottomColor: x.col }), (f) => P.frames.push(f), () => { P.stops++; }, null, {}));
  P.click = (act, x) => { const b = { dataset: { act }, closest: () => b }; const e = Object.assign({ target: b, preventDefault() { throw new Error('the click is never held'); }, stopImmediatePropagation() { throw new Error('the click is never held'); } }, x); P.on(e); };
  P.paint = () => P.frames.splice(0).forEach((f) => f());
  return P;
}
const tab = (t, on) => n('t', t, { tag: 'button', col: on ? 'blue' : 'grey' }), bar = (i) => n('subtabs', [tab('A', i === 0), tab('B', i === 1)]);
const moved = (e) => e.anim.length + e.children.reduce((a, c) => a + moved(c), 0);

// Library tabs: homework above and the bar stay, the list fades, two buttons change colour
let hw = () => n('hgrid', [n('hw', 'homework')]), body = n('body', [hw(), bar(0), n('list', 'books')]), S = n('sec', [body], { id: 'v-lib' }), P = world([S]);
P.click('lib-tab'); body.children = [hw(), bar(1), n('list', 'units')]; P.paint();
assert.deepStrictEqual(body.children.map((c) => c.anim.length), [0, 0, 1]); assert.strictEqual(moved(body.children[0]), 0);
const [A, Bt] = body.children[1].children; assert.deepStrictEqual([A.anim[0][0], Bt.anim[0][0]].map((k) => [k[0].color, k[1].color]), [['blue', 'grey'], ['grey', 'blue']]); assert.ok(!('opacity' in A.anim[0][0][0]), 'a tab never fades');
assert.ok(P.SCR_MS <= 200 && body.children[2].anim[0][1].duration === P.SCR_MS); assert.strictEqual(P.stops, 1, 'the older entrance animation does not run as well');
// next question: the frame and the title stay
const q = (t, s) => n('pane dyq', [n('back', 'Back'), n('dyhd', [n('s', s, { tag: 'i', col: s })]), n('dybd', t)]);
body.children = [q('one', 'grey')]; P.click('dnext'); body.children = [q('two', 'green')]; P.paint();
const pane = body.children[0]; assert.deepStrictEqual([pane.anim.length, pane.children[0].anim.length, pane.children[1].anim.length, pane.children[2].anim.length], [0, 0, 0, 1]); assert.strictEqual(pane.children[1].children[0].anim.length, 1);
// a card with an icon that was also there before, and a line with its own words beside an unchanged button: each fades as one piece
const ic = () => n('ico', '*'.repeat(200), { tag: 'svg' }), card = (t) => n('card', [n('pc', '0%'), n('b', t), n('h', [ic()])]), ipa = (w) => n('ipa', [n('spk', 'say', { tag: 'button' })], { words: w });
body.children = [card('one'), ipa('/a/'), bar(0)]; P.click('rv-yes'); body.children = [card('two'), ipa('/b/'), bar(0)]; P.paint();
assert.deepStrictEqual(body.children.map((c) => [c.anim.length, moved(c)]), [[1, 1], [1, 1], [0, 0]]);
body.children = [card('one'), ipa('/a/')]; body.anim = []; P.click('rv-yes'); body.children = [card('two'), ipa('/b/')]; P.paint(); assert.deepStrictEqual([body.anim.length, moved(body)], [1, 1], 'all new: one fade for the whole block');
// another section (sidebar tab): all of its content fades; nothing changed / a question opened: nothing moves
const S2 = n('sec', [n('pad', 'cards'), n('x', 'y', { hidden: true })], { id: 'v-cards' }); P.click('tab'); P.secs = [S2]; P.paint(); assert.deepStrictEqual(S2.children.map((c) => c.anim.length), [1, 0]);
P.click('tab'); P.paint(); assert.strictEqual(S2.children[0].anim.length, 1);
P.click('nav'); P.dialog = true; S2.children = [n('pad', 'other')]; P.paint(); assert.strictEqual(moved(S2), 0); P.dialog = false;
// other buttons, two presses in one frame, reduced motion
P.click('dpick'); assert.strictEqual(P.frames.length, 0); P.click('tab'); P.click('tab'); assert.strictEqual(P.frames.length, 1); P.paint();
const R = world([S], { reduce: true }); R.click('tab'); assert.strictEqual(R.frames.length, 0);
Object.keys(P.SCR_ACT).forEach((a) => assert.ok(html.includes("a==='" + a + "'") || html.includes("act==='" + a + "'"), a + ' has a handler'));
assert.ok(!/scrvt|scrGo/.test(html)); assert.strictEqual((html.match(/document\.startViewTransition\(/g) || []).length, 1, 'only the light / dark switch fades the whole page');
console.log('screen-transition: OK');
