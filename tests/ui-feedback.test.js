// UI specs of 2026-12-26 (docs/specs/2026-12-26-ui-student.md, -ui-teacher.md): the screen says what happened, near where the user is.
// Run: node tests/ui-feedback.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0; const T = [], t = (n, f) => T.push([n, f]);
const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const HOOKS = 'get HWA(){return HWA},get LIVE(){return LIVE},toast:toast,open:function(ty){TAB="library";NAV={daily:ty};DY=null;renderLib()},get DY(){return DY},cards:function(){return cardList(U.email)}';
function db(tx) {
  const L = {}; const q = (n) => ({ where: () => q(n), onSnapshot: (o, ok, err) => { L[n] = { ok: (d) => ok({ docs: (d || []).map((x) => ({ id: x.id, data: () => x })) }), err }; return () => {}; }, add: () => Promise.resolve({ id: 'n' }), doc: () => D });
  const D = { set: () => Promise.resolve(), update: () => Promise.resolve(), delete: () => Promise.resolve(), get: () => Promise.resolve({ exists: false }), onSnapshot: () => () => {} };
  return { L, db: { collection: q, doc: () => D, runTransaction: tx || (() => Promise.resolve('ok')) } };
}
async function stu(tx) { const F = db(tx), B = boot({ hooks: HOOKS, db: F.db, user: STU }); await B.flush(); return { B, F }; }

t('Flashcards, Error Notebook, Leaderboard: "Loading…" until the data is there, never "nothing yet" or 0 XP', async () => {
  const { B, F } = await stu(), h = (tab, id) => { B.T.showTab(tab); return B.el(id).innerHTML; };
  assert.ok(F.L.cards && F.L.errors && F.L.roster && F.L.profiles, 'a student listens to all four');
  [['cards', 'v-cards'], ['errors', 'v-errors'], ['ranks', 'v-ranks']].forEach(([a, b]) => { const x = h(a, b); assert.ok(/Loading…/.test(x) && !/No cards yet|No errors yet|No one on/.test(x), a); });
  F.L.roster.ok([{ id: STU.email, email: STU.email, name: 'An', cls: '7h30', role: 'student' }]); await B.flush(); assert.ok(/Loading…/.test(h('ranks', 'v-ranks')), 'names without XP are not a leaderboard');
  F.L.profiles.ok([]); F.L.cards.ok([]); F.L.errors.ok([]); await B.flush();
  const c = h('cards', 'v-cards'); assert.ok(/No cards yet/.test(c) && /Go to Home/.test(c) && !/Review due cards/.test(c)); assert.ok(/No errors yet/.test(h('errors', 'v-errors'))); assert.ok(!/Loading…/.test(h('ranks', 'v-ranks')));
});
t('Settings: "Saved." only after the server has answered; a refusal keeps the form', async () => {
  let ans; const { B, F } = await stu(() => new Promise((ok, no) => { ans = { ok: () => ok('ok'), no: () => no(new Error('offline')) }; }));
  F.L.roster.ok([{ id: STU.email, email: STU.email, name: 'An', cls: '7h30', role: 'student' }]); F.L.profiles.ok([]); await B.flush(); B.T.showTab('set'); B.el('stName').value = 'Annie';
  B.press({ act: 'st-save' }); assert.strictEqual(B.el('stMsg').textContent, 'Saving…'); assert.notStrictEqual(B.toast(), 'Saved.');
  ans.no(); await B.flush(); assert.ok(/^Not saved\./.test(B.el('stMsg').textContent)); assert.notStrictEqual(B.toast(), 'Saved.');
  B.press({ act: 'st-save' }); ans.ok(); await B.flush(); assert.strictEqual(B.toast(), 'Saved.');
});
t('Word of the Day: Save to flashcards becomes Saved', async () => {
  const B = boot({ demo: true, rand: 5, hooks: HOOKS, user: STU }); B.T.open('wotd'); const it = B.T.DY.items[0], page = () => B.el('libBody').innerHTML;
  B.press({ act: 'dpick', k: String((it.ans + 1) % it.opts.length) }); const had = B.T.cards().some((c) => c.word === it.learn.w);
  if (!had) { assert.ok(/data-act="dy-save"[^>]*><svg class="lqh"[\s\S]*?<\/svg>Save to flashcards</.test(page())); B.press({ act: 'dy-save' }); }
  assert.ok(/disabled><svg class="lqh on[\s\S]*?<\/svg>Saved ✓</.test(page()) && !/data-act="dy-save"/.test(page())); assert.ok(!html.includes('Save this word anyway'));
});
t('a message about something NOT saved stays until it is closed', async () => {
  const B = boot({ demo: true, hooks: HOOKS, user: STU }), el = B.el('toast'); let timers = 0, btn = ''; B.W.setTimeout = () => { timers++; return 1; }; el.insertAdjacentHTML = (p, h) => { btn = h; };
  B.T.toast('Could not save.', true); assert.strictEqual(timers, 0); assert.ok(/data-act="toast-x" aria-label="Dismiss message"/.test(btn)); assert.strictEqual(el.hidden, false); B.press({ act: 'toast-x' }); assert.strictEqual(el.hidden, true);
  B.T.toast('Saved.'); assert.strictEqual(timers, 1);
  assert.strictEqual((html.match(/toast\(SAVE_FAIL,true\)/g) || []).length, 2);
});
t('Assistant: "Open missing report" opens the report of that homework, after the deadline, for every status', async () => {
  const B = boot({ hooks: HOOKS, db: db().db, user: { name: 'As', email: 'as@x.com', role: 'assistant' } }); await B.flush(); const now = Date.now(), H = B.T.HWA;
  H.data = { now, from: now - 9e8, classes: ['7h30'], students: [{ key: 'k1', name: 'An', cls: '7h30' }], assignments: [{ id: 'a1', cls: '7h30', name: 'HW1', start: now - 5e8, due: now - 1e8, ex: ['w1'], ext: [], ts: now }], status: { a1: { k1: { st: 'missing', due: now - 1e8 } } }, notes: {} };
  H.rep.mode = 'reminder'; H.st = 'done'; B.press({ act: 'hwa-rep', id: 'a1' }); assert.deepStrictEqual([H.rep.asg, H.asg, H.rep.mode, H.st], ['a1', 'a1', 'overdue', 'owed']); assert.ok(/id="hwaRepH" tabindex="-1"/.test(B.el('v-hwa').innerHTML));
  assert.ok(html.includes('>Open missing report<') && !/btn sm bad" data-act="hwa-cancel"/.test(html));
});
t('where the code tells the result: exercise, lesson stage, Reading dock, forms', () => {
  const fn = (n) => html.slice(html.indexOf('function ' + n + '('), html.indexOf('\n}', html.indexOf('function ' + n + '(')));
  assert.ok(/showResult\(rb\);srSay\(/.test(fn('gradeNow'))); assert.ok(fn('gradeNow').indexOf('showResult(rb)') < fn('gradeNow').indexOf('if(PV||'));
  assert.ok(/next\(\);srSay/.test(fn('lsCheck')) && /rmGoQ\(miss\[0\],true\)/.test(fn('rmCheck')) && (fn('rmCheck').match(/rmTold\(/g) || []).length === 2);
  assert.ok(/Check answers<\/button><\/div><p class="err" id="rmMsg" role="alert"><\/p>'\)/.test(html), 'the message is inside the sticky bar');
  assert.ok(html.includes('id="srSay" role="status"') && html.includes('id="spErr" role="alert"') && html.includes('id="saveMsg" role="status"')); assert.ok(!/\.opt\.dim\{opacity/.test(html));
  ['asg-new', 'asg-edit', 'hwa-new', 'hwa-edit'].forEach((a) => assert.ok(new RegExp("a==='" + a + "'\\)\\{.*afReveal\\(\\)").test(html), a));
  assert.ok(html.indexOf('data-act="ad-close">Cancel</button><button class="btn\'+(m.danger') > 0, 'Cancel first, as in every other box');
});
t('Leaderboard: a student below the first three sees their own place at the top', async () => {
  const { B, F } = await stu(), P = (n) => Array.from({ length: n }, (_, i) => ({ id: 's' + i + '@x.com', email: 's' + i + '@x.com', name: 'S' + i, cls: '7h30', role: 'student' }));
  const go = async (n, mine) => { const R = P(n).concat([{ id: STU.email, email: STU.email, name: 'An', cls: '7h30', role: 'student' }]); F.L.roster.ok(R); F.L.profiles.ok(R.map((r, i) => ({ id: r.id, email: r.email, xp: r.email === STU.email ? mine : 500 + i, days: {}, inv: [] }))); await B.flush(); B.T.showTab('ranks'); return B.el('v-ranks').innerHTML; };
  const h = await go(5, 40); assert.ok(/class="lbyou"><b>You<\/b><span>#6 of 6<\/span><span><b>40<\/b> XP</.test(h), h.slice(0, 900)); assert.ok(h.indexOf('lbyou') < h.indexOf('lbhero')); assert.ok(!/lbyou/.test(await go(5, 9000)));
});
t('Admin › Students: search by name (with or without accents), email or class', async () => {
  const F = db(), B = boot({ hooks: HOOKS, db: F.db }); await B.flush();
  F.L.roster.ok([['Nghĩa Đỗ', 'n@x.com', '7h30'], ['Lan <b>', 'lan@x.com', '9h']].map((r) => ({ id: r[1], email: r[1], name: r[0], cls: r[2], role: 'student' }))); await B.flush(); B.T.showTab('admin'); B.press({ act: 'ad-sub', v: 'students' });
  assert.ok(/id="rstQ"/.test(B.el('rosterBody').innerHTML) && /2 students/.test(B.el('rosterBody').innerHTML)); const find = (v) => { B.input({ id: 'rstQ', value: v, dataset: {} }); return B.el('rstList').innerHTML; };
  [['nghia do', 'n@x.com'], ['LAN@', 'lan@x.com'], ['9h', 'lan@x.com']].forEach(([q, em]) => { const h = find(q); assert.ok(h.includes(em) && /1 of 2 students/.test(h), q); }); assert.ok(find('9h').includes('Lan &lt;b&gt;')); assert.ok(/No one matches/.test(find('zzz'))); assert.ok(/>2 students</.test(find('')));
});
// the pressed button is redrawn by its own action: its copy gets the focus, unless something else took it
t('focus stays on the pressed button after a redraw', () => {
  const code = html.slice(html.indexOf('function fcKeep('), html.indexOf('function actBtn(')); let on, frames = [];
  const doc = { body: {}, contains: () => false }; doc.activeElement = doc.body; const mk = (d, o) => Object.assign({ dataset: d, offsetParent: {}, focus() { doc.activeElement = this; } }, o);
  let list = []; new Function('window', 'document', 'requestAnimationFrame', '$$', code)({ requestAnimationFrame: 1, addEventListener: (a, f) => { on = f; } }, doc, (f) => frames.push(f), () => list);
  const old = mk({ act: 'asg-open', id: 'a2' }); old.closest = () => old; const go = () => { on({ target: old }); frames.splice(0).forEach((f) => f()); };
  list = [mk({ act: 'asg-open', id: 'a1' }), mk({ act: 'asg-open', id: 'a2' })]; go(); assert.strictEqual(doc.activeElement, list[1]);
  const box = {}; doc.activeElement = box; go(); assert.strictEqual(doc.activeElement, box, 'a dialog keeps it'); doc.activeElement = doc.body; list = [mk({ act: 'asg-open', id: 'a1' })]; go(); assert.strictEqual(doc.activeElement, doc.body);
});
(async () => { for (const [n, f] of T) { try { await f(); pass++; console.log('PASS ' + n); } catch (e) { fail++; console.log('FAIL ' + n + ' -> ' + String(e.stack || e).split('\n').slice(0, 4).join(' | ')); } } console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0); })();
