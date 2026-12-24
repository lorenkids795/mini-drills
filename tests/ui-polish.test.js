// UI polish + fixes of 2026-12-24: loading / error instead of "empty" before the first snapshot, offline bar, no redraw of the Library
// while typing, screen entrance class, focus of the app's own dialogs. Real app script in tests/app-harness.js with a fake Firestore.
// Run: node tests/ui-polish.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + e.message); } }

// every listener is kept so a test can answer it (ok) or refuse it (err)
function fakeDb() {
  const L = {};
  const q = (name, key) => ({ where: (f, op, v) => q(name, key + (f === 'kind' ? ':subs' : '')), orderBy() { return this; }, limit() { return this; },
    onSnapshot: (opt, ok, err) => { L[key] = { opt, snap: ok, ok: (docs) => ok({ docs: (docs || []).map((d) => ({ id: d.id, data: () => d })) }), err }; return () => {}; },
    get: () => Promise.resolve({ docs: [] }) });
  return { L, db: { collection: (n) => q(n, n), doc: () => ({ set: () => Promise.resolve() }) } };
}
const HOOKS = 'homeworkHTML:homeworkHTML,renderMark:renderMark,refreshLive:refreshLive,uxEnter:uxEnter,uxStop:uxStop,dlgSync:dlgSync,dlgNote:dlgNote';
const STU = { name: 'An', email: 'an@x.com', role: 'student' };
async function start(user, demo) { const F = fakeDb(); const B = boot({ hooks: HOOKS, db: F.db, user, demo }); await B.flush(); return { B, L: F.L }; }

(async () => {
  await t('student home: Loading until the first snapshots arrive, then "all caught up"', async () => {
    const { B, L } = await start(STU);
    let h = B.T.homeworkHTML(); assert.ok(/class="ux-skel" role="status"><p class="ux-load muted">Loading/.test(h) && !/caught up/.test(h), h);
    ['roster', 'exercises', 'assignments', 'hwdone', 'passes'].forEach((k) => L[k].ok([]));
    assert.ok(/ux-skel/.test(B.T.homeworkHTML()), 'still waiting for attempts');
    L.attempts.ok([]); assert.ok(/caught up/.test(B.T.homeworkHTML()));
  });
  await t('a listener error shows the reload bar and never "empty"', async () => {
    const { B, L } = await start(STU);
    ['roster', 'exercises', 'hwdone', 'passes', 'attempts'].forEach((k) => L[k].ok([])); L.assignments.err({ code: 'unavailable' });
    const h = B.T.homeworkHTML(); assert.ok(/Could not load your data/.test(h) && /data-act="ux-reload">Try again/.test(h) && !/caught up/.test(h), h);
    const bar = B.el('netBar'); assert.ok(!bar.hidden && /role="alert"/.test(bar.innerHTML) && /data-act="ux-reload"/.test(bar.innerHTML));
  });
  await t('attempts listener lost: offline alert with Reload, header says Offline', async () => {
    const { B, L } = await start(STU); const attrs = {}; B.el('status').setAttribute = (k, v) => { attrs[k] = v; };
    L.attempts.err({ code: 'permission-denied' });
    assert.ok(/<b>Offline\.<\/b>/.test(B.el('netBar').innerHTML)); assert.strictEqual(attrs['data-off'], '1');
  });
  await t('demo: no "Offline" label and no waiting', async () => {
    const B = boot({ hooks: HOOKS, demo: true, user: STU }); await B.flush();
    assert.ok(!/ux-skel/.test(B.T.homeworkHTML()));
    assert.ok(/data-off',s==='local'&&!DEMO\?'1':''/.test(html));
  });
  await t('teacher marking: Loading before the submissions arrive, then "No submissions yet"', async () => {
    const { B, L } = await start({ name: 'T', email: 't@x.com', role: 'teacher', adm: true });
    B.T.renderMark(); assert.ok(/ux-skel/.test(B.el('v-mark').innerHTML) && !/No submissions yet/.test(B.el('v-mark').innerHTML));
    L.roster.ok([]); L.attempts.ok([]); L['attempts:subs'].ok([]); B.T.renderMark(); assert.ok(/No submissions yet/.test(B.el('v-mark').innerHTML));
  });
  await t('live data does not redraw the Library while a field in it has focus; it redraws after the field is left', async () => {
    const { B } = await start(STU); const later = []; B.T.showTab('library');
    const lib = B.el('libBody'); lib.innerHTML = 'typing';
    B.W.document.activeElement = { tagName: 'INPUT', closest: (s) => (s === '#v-lib' ? lib : null) };
    B.T.refreshLive(); assert.strictEqual(lib.innerHTML, 'typing');
    B.W.setTimeout = (f) => { later.push(f); return 1; };
    B.W.document.activeElement = null;
    B.fire('focusout', { closest: () => null }); later.splice(0).forEach((f) => f());
    assert.notStrictEqual(lib.innerHTML, 'typing', 'redrawn once the field is left');
  });
  await t('screen entrance: class added once per screen, removed by a live redraw', async () => {
    const { B } = await start(STU); const on = new Set(); B.el('v-ranks').classList = { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c) };
    B.T.uxEnter('ranks', 'ranks'); assert.ok(on.has('ux-in')); B.T.refreshLive(); assert.ok(!on.has('ux-in'));
    B.T.uxEnter('ranks', 'ranks'); assert.ok(!on.has('ux-in'), 'same screen again: no replay');
  });
  await t('dialog focus: taken on open, not on redraw, given back on close', async () => {
    const { B } = await start(STU); const D = B.W.document, got = D.getElementById;
    const node = (name) => ({ name, parentNode: D.body, disabled: false, dataset: {}, getAttribute: () => null, focus() { D.activeElement = this; } });
    const opener = node('opener'), first = node('first'); let box = null; D.activeElement = opener; B.T.dlgNote(opener);
    D.getElementById = (id) => (id === 'fbBox' ? box : id === 'cpPv' ? null : got(id));
    box = { parentNode: D.body, setAttribute(k, v) { this[k] = v; }, querySelectorAll: () => [first] }; first.parentNode = box;
    B.T.dlgSync(); assert.strictEqual(D.activeElement, first); assert.strictEqual(box['aria-modal'], 'true');
    D.activeElement = D.body; B.T.dlgSync(); assert.strictEqual(D.activeElement, D.body, 'a redraw does not steal focus');
    box = null; B.T.dlgSync(); assert.strictEqual(D.activeElement, opener);
  });
  await t('dialog Tab trap works although #cpPv (hidden) is in the page; it stands back while the preview is open', async () => {
    const { B } = await start(STU); const D = B.W.document, got = D.getElementById;
    const node = () => ({ parentNode: D.body, disabled: false, dataset: {}, getAttribute: () => null, focus() { D.activeElement = this; } });
    const first = node(), last = node(), box = { parentNode: D.body, setAttribute() {}, querySelectorAll: () => [first, last] };
    D.getElementById = (id) => (id === 'fbBox' ? box : got(id)); first.parentNode = last.parentNode = box;
    const tab = () => { let stopped = false; B.fire('keydown', { closest: () => null }, { key: 'Tab', preventDefault() { stopped = true; } }); return stopped; };
    B.el('cpPv').hidden = true; D.activeElement = last; assert.ok(tab()); assert.strictEqual(D.activeElement, first);
    B.el('cpPv').hidden = false; D.activeElement = last; assert.ok(!tab()); assert.strictEqual(D.activeElement, last);
  });
  await t('offline: an empty answer from the cache is still Loading; the empty answer from the server is "all caught up"; metadata-only does not redraw', async () => {
    const { B, L } = await start(STU);
    const keys = ['roster', 'exercises', 'assignments', 'hwdone', 'passes', 'attempts'];
    const answer = (k, fromCache, changes) => L[k].snap({ docs: [], metadata: { fromCache }, docChanges: () => changes || [] });
    keys.forEach((k) => { assert.deepStrictEqual(Object.assign({}, L[k].opt), { includeMetadataChanges: true }, k); answer(k, true); });
    assert.ok(/ux-skel/.test(B.T.homeworkHTML()) && !/caught up/.test(B.T.homeworkHTML()));
    keys.forEach((k) => answer(k, false)); assert.ok(/caught up/.test(B.T.homeworkHTML()));
    B.T.showTab('library'); const lib = B.el('libBody'); lib.innerHTML = 'as drawn';
    keys.forEach((k) => { answer(k, true); answer(k, false); }); assert.strictEqual(lib.innerHTML, 'as drawn', 'metadata-only');
    answer('assignments', false, [{ type: 'added' }]); assert.notStrictEqual(lib.innerHTML, 'as drawn', 'a data change still redraws');
  });
  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
