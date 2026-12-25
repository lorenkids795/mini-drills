// Every change of screen has a transition (SCR_ACT / scrGo): the click is held, sent again once, and never lost or doubled.
// Run: node tests/screen-transition.test.js
'use strict';
const assert = require('assert');
const { html } = require('./app-harness.js');
const code = html.slice(html.indexOf('var SCR_ACT={'), html.indexOf('function curDark(){'));
let bad = 0; process.on('unhandledRejection', () => { bad++; });
function page(o) {
  o = o || {}; const cls = () => { const s = new Set(); return { s, add: (c) => s.add(c), remove: (c) => s.delete(c) }; };
  const P = { ran: [], queue: [], timers: [], dialog: false, sec: { hidden: false, offsetWidth: 1, classList: cls() }, root: { classList: cls() }, inDoc: true, buttons: [] };
  const document = { documentElement: P.root, contains: () => P.inDoc };
  if (o.vt) document.startViewTransition = (f) => { P.queue.push(f); return { ready: Promise.reject(new Error('skipped')), finished: Promise.resolve() }; };
  const window = { matchMedia: true, addEventListener: (t, f, c) => { assert.ok(t === 'click' && c === true); P.on = f; } };
  const api = new Function('document', 'window', 'matchMedia', '$', '$$', 'setTimeout', 'clearTimeout', 'PV', 'U', code + ';return {SCR_ACT:SCR_ACT}')(document, window, (q) => ({ matches: !!o.reduce && /reduced-motion/.test(q) }),
    () => (P.dialog ? {} : null), (q) => (/^section/.test(q) ? [P.sec] : P.buttons), (f) => { P.timers.push(f); }, () => {}, null, o.out ? null : {});
  P.api = api;
  P.fire = (b, x) => { const e = Object.assign({ target: b, isTrusted: true, button: 0, preventDefault() {}, stopImmediatePropagation() { e.stopped = true; } }, x); P.on(e); if (!e.stopped && !b.disabled) P.ran.push(b.dataset.act); return e; };
  P.btn = (act, d) => { const b = { dataset: Object.assign({ act }, d), closest: () => b, click: () => P.fire(b, { isTrusted: false }) }; return b; };
  return P;
}
const has = (P, c) => P.sec.classList.s.has(c);
(async () => {
  let P = page({ vt: true }), b = P.btn('dstart'); P.fire(b); assert.deepStrictEqual(P.ran, [], 'held until the old screen is captured'); assert.ok(P.root.classList.s.has('scrvt'));
  P.queue.shift()(); assert.deepStrictEqual(P.ran, ['dstart'], 'sent once'); assert.ok(has(P, 'scr-in') && !has(P, 'scr-f') && !has(P, 'scr-b')); P.timers.pop()(); assert.ok(!has(P, 'scr-in')); await new Promise((r) => setTimeout(r, 5)); assert.ok(!P.root.classList.s.has('scrvt'));
  P = page(); P.fire(P.btn('dback')); assert.deepStrictEqual(P.ran, ['dback']); assert.ok(has(P, 'scr-in') && has(P, 'scr-f') && has(P, 'scr-b'), 'older browsers: the new screen fades in; back settles from above');
  P = page({ vt: true }); P.fire(P.btn('en-next')); assert.deepStrictEqual(P.ran, ['en-next'], 'Error Notebook is not held (iPhone keyboard)'); assert.ok(has(P, 'scr-f'));
  P = page(); P.fire(P.btn('nav')); assert.ok(has(P, 'scr-b')); P.fire(P.btn('nav', { ex: 'l1' })); assert.ok(!has(P, 'scr-b'));
  P = page({ vt: true }); P.fire(P.btn('dpick')); assert.deepStrictEqual(P.ran, ['dpick']); assert.strictEqual(P.queue.length, 0, 'other buttons act at once');
  P = page({ vt: true, reduce: true }); P.fire(P.btn('tab')); assert.deepStrictEqual(P.ran, ['tab']); assert.ok(!has(P, 'scr-in'), 'reduced motion: instant');
  P = page({ vt: true }); P.dialog = true; P.fire(P.btn('tab')); P.queue.shift()(); assert.deepStrictEqual(P.ran, ['tab']); assert.ok(!has(P, 'scr-in'), '"Leave this exercise?" does not move the page');
  P = page({ vt: true }); P.fire(P.btn('tab'), { isTrusted: false }); assert.deepStrictEqual(P.ran, ['tab'], 'the click after OK in a question runs at once (uiGate)'); assert.strictEqual(P.queue.length, 0); await null; await null; assert.ok(has(P, 'scr-f'));
  P = page({ vt: true }); b = P.btn('dnext'); P.fire(b); P.fire(b); P.queue.shift()(); P.inDoc = false; P.queue.shift()(); assert.deepStrictEqual(P.ran, ['dnext'], 'double press: Next is not pressed twice');
  P = page({ vt: true }); P.fire(P.btn('nav', { ex: 'r1' })); P.inDoc = false; P.buttons = [P.btn('nav', { ex: 'l1' }), P.btn('nav', { ex: 'r1' })]; P.queue.shift()(); assert.deepStrictEqual(P.ran, ['nav'], 'button redrawn by live data: its copy is pressed');
  P = page({ vt: true }); P.fire(P.btn('tab'), { ctrlKey: true }); assert.strictEqual(P.queue.length, 0); P = page({ vt: true, out: true }); P.fire(P.btn('tab')); assert.strictEqual(P.queue.length, 0, 'signed out: nothing is held');
  Object.keys(P.api.SCR_ACT).forEach((a) => assert.ok(html.includes("a==='" + a + "'") || html.includes("act==='" + a + "'"), a + ' has a handler'));
  const css = html.slice(html.indexOf('/* every change of screen (scrGo)'), html.indexOf('/* overlays drawn once')); assert.ok(/pointer-events:none/.test(css) && !/forwards|both/.test(css));
  await new Promise((r) => setTimeout(r, 10)); assert.strictEqual(bad, 0); console.log('screen-transition: OK');
})().catch((e) => { console.error(e); process.exit(1); });
