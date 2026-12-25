// The light/dark button fades (View Transitions, or the html.thfade class) and never loses the choice.
// Run: node tests/theme-fade.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = src.slice(src.indexOf("var THNEXT=''"), src.indexOf('// Admin: everything (Students and XP'));
assert.ok(code.includes('function themeFade') && code.includes('function curDark'));

function page(o) {
  let theme = 'light'; const cls = new Set(), timers = [], queue = [], applied = [];
  const document = { documentElement: { getAttribute: () => theme, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } } };
  if (o.vt) document.startViewTransition = (cb) => { queue.push(cb); return { ready: Promise.reject(new Error('skipped')) }; };
  const matchMedia = (q) => ({ matches: !!o.reduce && /reduced-motion/.test(q) });
  const applyTheme = (t) => { theme = t; applied.push(t); };
  const press = new Function('document', 'window', 'matchMedia', 'applyTheme', 'setTimeout', 'clearTimeout', code + ';return themeFade')(
    document, { matchMedia }, matchMedia, applyTheme, (f) => timers.push(f), () => {});
  return { press, cls, timers, queue, applied, get theme() { return theme; } };
}
let bad = 0; process.on('unhandledRejection', () => { bad++; });

let p = page({ vt: true }); p.press(); assert.strictEqual(p.theme, 'light', 'drawn by the transition'); p.queue.shift()(); assert.strictEqual(p.theme, 'dark');
p.press(); p.queue.shift()(); assert.strictEqual(p.theme, 'light');
p = page({ vt: true }); p.press(); p.press(); p.queue.forEach((f) => f()); assert.deepStrictEqual(p.applied, ['dark', 'light'], 'a quick second press goes back');
p = page({}); p.press(); assert.strictEqual(p.theme, 'dark'); assert.ok(p.cls.has('thfade')); p.timers[0](); assert.ok(!p.cls.has('thfade'), 'class removed after the fade');
p = page({ vt: true, reduce: true }); p.press(); assert.strictEqual(p.theme, 'dark'); assert.strictEqual(p.queue.length, 0); assert.ok(!p.cls.has('thfade'));
assert.ok(/if\(a==='theme'\)return themeFade\(\);/.test(src));
assert.ok(/::view-transition-old\(root\),::view-transition-new\(root\)\{animation-duration:\.45s/.test(src));
setTimeout(() => { assert.strictEqual(bad, 0, 'a skipped transition leaves no unhandled error'); console.log('theme-fade: OK'); }, 20);
