// Staff UI audit (docs/specs/2026-12-25-ui-audit-staff.md, T1-T16). Real app script (tests/app-harness.js) with a fake Firestore
// whose writes are answered by hand. Run: node tests/ui-staff.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0;
const T = [], t = (name, fn) => T.push([name, fn]);

function fakeDb() {
  const L = {}, W = []; // W = every write, waiting: ok() / no()
  const write = (path, data) => { const w = { path, data }; W.push(w); return new Promise((res, rej) => { w.ok = () => res({ id: 'x' + W.length }); w.no = () => rej(Object.assign(new Error('refused'), { code: 'permission-denied' })); }); };
  const doc = (p) => ({ set: (d) => write(p, d), update: (d) => write(p, d), delete: () => write('delete ' + p), get: () => Promise.resolve({ exists: false, data: () => undefined }) });
  const q = (name, key) => ({ where: (f) => q(name, key + (f === 'kind' ? ':subs' : '')),
    onSnapshot: (opt, ok, err) => { L[key] = { ok: (docs) => ok({ docs: (docs || []).map((d) => ({ id: d.id, data: () => d })) }), err }; return () => {}; },
    add: (d) => write(name, d), doc: (id) => doc(name + '/' + id) });
  return { L, W, db: { collection: (n) => q(n, n), doc, runTransaction: () => Promise.resolve('ok') } };
}
const TEA = { name: 'T', email: 't@x.com', role: 'teacher', adm: true };
const ASST = { name: 'As', email: 'as@x.com', role: 'assistant' };
const ROSTER = [{ id: 'an@x.com', email: 'an@x.com', name: 'An', cls: '7h30', role: 'student' }, { id: 'binh@x.com', email: 'binh@x.com', name: 'Binh', cls: '7h30', role: 'student' }, { id: 'chi@x.com', email: 'chi@x.com', name: 'Chi', cls: '7h30', role: 'student' }];
const HOOKS = 'get AG(){return AG},get AS(){return AS},get MK(){return MK},get CP(){return CP},get HWA(){return HWA},get AD(){return AD},mkDirty:mkDirty,get XED(){return XED},asgOweHTML:asgOweHTML,get LIVE(){return LIVE},allAsgs:allAsgs,checkJSON:checkJSON,addExercise:addExercise,openForm:openForm,renderAsg:renderAsg,saveAsg:saveAsg,refreshLive:refreshLive,signIn:signIn';
async function app(user, opt) {
  opt = opt || {};
  const F = fakeDb(), B = boot({ hooks: HOOKS, db: F.db, user: user || TEA, samples: true });
  await B.flush();
  if (F.L.roster) F.L.roster.ok(opt.roster || ROSTER);
  await B.flush();
  return { B, F, W: F.W };
}
const answerAll = async (x, how) => { for (const w of x.W) if (!w.done) { w.done = 1; w[how](); } await x.B.flush(); };

// ---- T1
const SUB = (id, ex, extra) => Object.assign({ id, email: 'an@x.com', student: 'An', cls: '7h30', ex, kind: 'submission', score: 0, total: 0, items: [], ts: Date.now() }, extra);
async function marking() {
  const x = await app(); const { B, F } = x;
  const docs = [SUB('w', 'w1', { text: 'One two three four.' }), SUB('r', 'ra1', { link: 'https://vocaroo.com/abc' }), SUB('s', 's1', { link: 'https://vocaroo.com/abd' })];
  F.L.attempts.ok(docs); if (F.L['attempts:subs']) F.L['attempts:subs'].ok(docs); await B.flush();
  B.T.showTab('mark');
  x.open = (id) => B.press({ act: 'msel', id });
  x.isOpen = () => B.T.MK.open && /id="mkModal"/.test(B.el('v-mark').innerHTML);
  x.type = (id, v) => { B.el(id).value = v; B.input({ id, value: v, dataset: {} }); };
  x.backdrop = () => B.fire('click', B.el('mkModal'));
  x.esc = () => B.fire('keydown', B.el('mkFb'), { key: 'Escape' });
  return x;
}
t('T1 nothing changed: backdrop, Close and Esc close at once', async () => {
  const x = await marking();
  for (const how of [() => x.backdrop(), () => x.B.press({ act: 'mclose' }), () => x.esc()]) { x.open('w'); assert.ok(x.isOpen()); how(); assert.strictEqual(x.B.asking(), ''); assert.ok(!x.isOpen()); }
});
t('T1 a typed note (writing, read-aloud, speaking) makes backdrop, Close and Esc ask first', async () => {
  const x = await marking();
  for (const id of ['w', 'r', 's']) {
    for (const how of [() => x.backdrop(), () => x.B.press({ act: 'mclose' }), () => x.esc()]) {
      x.open(id); x.type('mkFb', 'Good work'); how();
      assert.strictEqual(x.B.asking(), 'Close without saving your marking?', id); assert.ok(x.isOpen());
      x.B.cancel(); assert.ok(x.isOpen(), 'Keep marking'); x.B.T.MK.open = false;
    }
  }
  x.open('w'); x.type('mkFb', 'x'); x.backdrop(); x.B.ok(); assert.ok(!x.isOpen(), 'confirmed = closed');
});
t('T1 marked words and link count as changes; a saved grade is clean again', async () => {
  const x = await marking(); x.open('r'); x.B.T.MK.pw = 1; x.B.press({ act: 'mk-set', t: '1' }); assert.ok(x.B.T.mkDirty());
  x.open('r'); assert.ok(!x.B.T.mkDirty()); x.type('mkLink', 'https://vocaroo.com/zz'); assert.ok(x.B.T.mkDirty());
  x.B.el('mkLink').value = ''; x.type('mkFb', 'Good'); x.B.press({ act: 'save-grade' }); /* a note: a blank first save is refused */ assert.ok(x.B.T.mkDirty(), 'still unsaved while waiting');
  await answerAll(x, 'ok'); assert.ok(!x.B.T.mkDirty());
  assert.ok(/beforeunload',function\(e\)\{if\(!OUT&&MK\.open&&mkDirty\(\)\)/.test(html));
});

t('T1 a slow save that returns after another box was opened leaves that box (and its dirty state) alone', async () => {
  const x = await marking(); x.open('w'); x.B.press({ act: 'save-grade' }); x.B.T.MK.open = false;
  x.open('r'); x.type('mkFb', 'Second'); const before = x.B.el('v-mark').innerHTML; await answerAll(x, 'ok');
  assert.ok(x.B.T.mkDirty()); assert.strictEqual(x.B.el('v-mark').innerHTML, before);
});

// ---- T2
async function csv() {
  const x = await app(); const { B } = x; B.T.showTab('admin');
  x.imp = (text) => { B.el('csvIn').value = text; B.press({ act: 'import-csv' }); };
  return x;
}
t('T2 a CSV that leaves students out asks first (number, names, danger); Cancel writes nothing', async () => {
  const x = await csv(); x.imp('name,class,email\nAn,7h30,an@x.com');
  assert.strictEqual(x.B.asking(), 'Replace the class list?');
  const d = x.B.el('uiDlg').innerHTML; assert.ok(/2 students not in this CSV/.test(d) && /Binh, Chi/.test(d) && /can no longer sign in/.test(d) && /work is kept/.test(d), d); assert.ok(/btn bad/.test(d));
  x.B.cancel(); assert.strictEqual(x.W.length, 0);
});
t('T2 removal only after every add / update is saved; then "Imported"', async () => {
  const x = await csv(); x.imp('name,class,email\nAn,7h30,an@x.com'); x.B.ok(); await x.B.flush();
  assert.deepStrictEqual(x.W.map((w) => w.path), ['roster/an@x.com']); assert.ok(!/Imported/.test(x.B.el('rMsg').textContent));
  x.imp('name,class,email\nAn,7h30,an@x.com'); assert.strictEqual(x.W.length, 1, 'no second run while saving');
  await answerAll(x, 'ok'); assert.deepStrictEqual(x.W.slice(1).map((w) => w.path), ['delete roster/binh@x.com', 'delete roster/chi@x.com']);
  await answerAll(x, 'ok'); assert.ok(/^Imported 1 students/.test(x.B.el('rMsg').textContent));
});
t('T2 a failed write: nothing removed, never "Imported", the CSV stays', async () => {
  const x = await csv(); x.imp('name,class,email\nAn,7h30,an@x.com'); x.B.ok(); await answerAll(x, 'no');
  assert.ok(!x.W.some((w) => /^delete/.test(w.path))); const m = x.B.el('rMsg').textContent;
  assert.ok(/Part of the list may be saved/.test(m) && !/Imported/.test(m), m); assert.ok(/an@x\.com/.test(x.B.el('csvIn').value));
  assert.ok(/Importing replaces the whole list/.test(html));
});

// ---- T3
const EX = JSON.stringify({ title: 'Prepositions', skill: 'reading', material: 'We meet on Monday.', questions: [{ type: 'gap', q: 'We meet ___ Monday.', ans: ['on'] }] });
t('T3 a refused new exercise is not "Added"; Add works again', async () => {
  const x = await app(); const { B } = x; B.T.showTab('create'); B.T.CP.skill = 'reading'; B.change({ id: 'cBook', value: 'xtra' }); B.el('cpXCat').value = 'Tips'; B.press({ act: 'cp-xcat' });
  B.T.checkJSON(EX); B.T.addExercise(); assert.strictEqual(B.T.CP.adding, true); await answerAll(x, 'no');
  assert.ok(!/Added/.test(B.T.CP.msg), B.T.CP.msg); assert.strictEqual(B.T.CP.adding, false); assert.ok(/Could not save/.test(B.toast()));
  B.T.addExercise(); await answerAll(x, 'ok'); assert.ok(/Added/.test(B.T.CP.msg));
});

// ---- T4
async function refusedThenOk(x, press, good) {
  const n = x.W.length; press(); await x.B.flush(); assert.ok(x.W.length > n, 'a write was made'); assert.notStrictEqual(x.B.toast(), good, 'no success before the answer');
  await answerAll(x, 'no'); assert.ok(/Could not save/.test(x.B.toast()), x.B.toast());
  x.B.el('toast').textContent = ''; press(); await answerAll(x, 'ok'); assert.strictEqual(x.B.toast(), good);
}
t('T4 class status, join code, name / colour: told only after the write', async () => {
  const x = await app(); const { B } = x; B.T.showTab('asg'); B.press({ act: 'cls-set', cls: '7h30' });
  B.el('csStatus').value = 'archived'; await refusedThenOk(x, () => B.press({ act: 'cs-status' }), 'Status saved.');
  await refusedThenOk(x, () => { B.press({ act: 'cs-code' }); if (B.asking()) B.ok(); }, 'Join link ready. Copy it and send it to the class.');
  B.el('csName').value = 'Evening'; await refusedThenOk(x, () => B.press({ act: 'cs-save' }), 'Class saved.');
});
t('T4 prizes, codes: told only after the write', async () => {
  const x = await app(); const { B } = x; B.T.showTab('prize');
  await refusedThenOk(x, () => { B.press({ act: 'pr-reset' }); assert.strictEqual(B.asking(), 'Reset the prize list?'); B.ok(); }, 'Prizes saved.');
  const n = x.W.length; B.press({ act: 'pr-reset' }); B.cancel(); B.press({ act: 'xp-reset' }); assert.strictEqual(B.asking(), 'Reset all XP values?'); B.cancel(); await B.flush(); assert.strictEqual(x.W.length, n, 'Keep = nothing is written');
  B.el('prCode').value = 'ABC'; B.el('prKind').value = 'mat'; await refusedThenOk(x, () => B.press({ act: 'pr-code' }), 'Code added.');
});

t('T4 a slow class save keeps a name typed meanwhile', async () => {
  const x = await app(); const { B } = x; B.T.showTab('asg'); B.press({ act: 'cls-set', cls: '7h30' });
  B.press({ act: 'cs-code' }); if (B.asking()) B.ok(); const n = B.el('csName'); n.defaultValue = '7h30'; n.value = 'Evening'; await answerAll(x, 'ok'); assert.strictEqual(B.el('csName').value, 'Evening');
});

// ---- T5
const HWD = () => ({ now: Date.now(), from: Date.now() - 864e5, classes: ['7h30'], students: [{ key: 'k1', name: 'An', cls: '7h30' }, { key: 'k2', name: 'Binh', cls: '7h30' }], assignments: [], status: {}, notes: {} });
async function hwa() {
  const x = await app(ASST); const { B } = x; B.T.HWA.data = HWD(); B.T.showTab('hwa-watch'); B.press({ act: 'hwa-stu', k: 'k1' });
  x.note = () => (B.el('v-hwa').innerHTML.match(/<textarea id="hwaNote"[^>]*>([^<]*)</) || [])[1];
  x.write = (v) => { B.el('hwaNote').value = v; B.input({ id: 'hwaNote', value: v, getAttribute: () => 'k1' }); };
  return x;
}
t('T5 a typed note survives a redraw and belongs to its student only', async () => {
  const x = await hwa(); x.write('Called the parent'); x.B.T.showTab('hwa'); x.B.T.showTab('hwa-watch'); assert.strictEqual(x.note(), 'Called the parent');
  x.B.press({ act: 'hwa-stu', k: 'k2' }); assert.strictEqual(x.note(), ''); x.B.press({ act: 'hwa-stu', k: 'k1' }); assert.strictEqual(x.note(), 'Called the parent');
  x.B.press({ act: 'logout' }); assert.deepStrictEqual(Object.keys(x.B.T.HWA.draft), []);
});
t('T5 a failed Save note keeps the text and says why; success empties it; one request at a time', async () => {
  const x = await hwa(); const { B } = x; let status = 500; B.W.reply = () => ({ status, body: status < 400 ? { status: 'none', notes: [] } : { error: 'Server is busy.' } });
  x.write('Called'); B.press({ act: 'hwa-note', k: 'k1' }); B.press({ act: 'hwa-note', k: 'k1' }); await B.flush();
  assert.strictEqual(B.W.calls.filter((c) => /hwa\/note/.test(c.url)).length, 1); assert.strictEqual(x.note(), 'Called'); assert.strictEqual(B.toast(), 'Server is busy.');
  status = 200; B.press({ act: 'hwa-note', k: 'k1' }); await B.flush(); assert.strictEqual(x.note(), ''); assert.strictEqual(B.toast(), 'Note saved.');
});

// ---- T6 / T11
async function classAsg() {
  const x = await app(); const { B, F } = x, now = Date.now(), DAY = 864e5;
  F.L.assignments.ok([{ id: 'a1', cls: '7h30', name: 'HW1', start: now - 5 * DAY, due: now - DAY, ex: ['w1'], ext: [], ts: now }]);
  F.L.passes && F.L.passes.ok([{ id: 'p1', email: 'binh@x.com', asgId: 'a1', kind: 'week', ts: now }]);
  const docs = [SUB('w', 'w1', { email: 'chi@x.com', student: 'Chi', text: 'x', ts: now - 2 * DAY })];
  F.L.attempts.ok(docs); if (F.L['attempts:subs']) F.L['attempts:subs'].ok(docs); F.L.hwdone.ok([]); await B.flush();
  B.T.showTab('asg'); B.press({ act: 'cls-open', cls: '7h30' }); B.press({ act: 'asg-open', id: 'a1' });
  x.h = () => B.el('v-asg').innerHTML;
  return x;
}
t('T6 count, unfinished first, and a copied list with names only; a late pass is not "missing"', async () => {
  const x = await classAsg(); const { B } = x, h = x.h(); let copied = '';
  B.W.navigator.clipboard = { writeText: (s) => { copied = s; return Promise.resolve(); } };
  assert.ok(/2 of 3 not finished/.test(h), h.slice(h.indexOf('asgowe'), h.indexOf('asgowe') + 200));
  assert.ok(h.indexOf('<td>Chi') > h.indexOf('<td>Binh') && h.indexOf('<td>Chi') > h.indexOf('<td>An'), 'finished last');
  B.press({ act: 'asg-copy', id: 'a1' }); await B.flush();
  const missing = copied.split('Nhắc trước hạn')[0];
  assert.ok(/thiếu bài:\n1\. An/.test(missing) && !/Binh/.test(missing), copied); assert.ok(/1\. Binh \(được gia hạn\)/.test(copied));
  assert.ok(!/Chi|@|\d%/.test(copied), copied); assert.ok(/^Copied/.test(B.toast()));
});
t('T6 copy blocked: the text is shown to select; T11 the name column is sticky', async () => {
  const x = await classAsg(); x.B.W.navigator.clipboard = { writeText: () => Promise.reject(new Error('no')) };
  x.B.press({ act: 'asg-copy', id: 'a1' }); await x.B.flush(); assert.ok(/<textarea[^>]*readonly[^>]*>LỚP 7H30/.test(x.h()));
  assert.ok(/\.hmx th:first-child,\.hmx td:first-child\{position:sticky;left:0;background:var\(--surface\)/.test(html));
});

// ---- T7
t('T7 "To mark" counts down and "Next unmarked" opens the next one without closing the box', async () => {
  const x = await marking(); const { B } = x, v = () => B.el('v-mark').innerHTML;
  assert.ok(/To mark \(3\)/.test(v())); B.press({ act: 'mk-filter', v: 'todo' }); assert.strictEqual((v().match(/class="mtile"/g) || []).length, 3);
  x.open('w'); assert.ok(!/data-act="mk-next"/.test(v()));
  const seen = [B.T.MK.sel];
  for (let n = 2; n >= 0; n--) {
    x.type('mkFb', 'Good'); B.press({ act: 'save-grade' }); await answerAll(x, 'ok');
    const d = x.F.L.attempts;
    const docs = [SUB('w', 'w1', { text: 'One two three four.' }), SUB('r', 'ra1', { link: 'https://vocaroo.com/abc' }), SUB('s', 's1', { link: 'https://vocaroo.com/abd' })].map((a) => (seen.indexOf(a.id) >= 0 ? Object.assign(a, { grade: { overall: 6, scores: [6, 6, 6, 6] } }) : a));
    d.ok(docs); if (x.F.L['attempts:subs']) x.F.L['attempts:subs'].ok(docs); B.press({ act: 'mk-filter', v: 'todo' });
    assert.ok(new RegExp('To mark \\(' + n + '\\)').test(v()), 'left ' + n);
    if (!n) { assert.ok(/All marked/.test(v())); break; }
    assert.ok(/data-act="mk-next"/.test(v())); B.press({ act: 'mk-next' }); assert.ok(x.isOpen() && seen.indexOf(B.T.MK.sel) < 0); seen.push(B.T.MK.sel);
  }
});
t('T7 To mark: longest wait first, and Next unmarked follows it; All: newest first', async () => {
  const x = await app(); const { B, F } = x, now = Date.now(), D = (g) => [SUB('new', 'w1', { text: 'a b', ts: now - 1e6 }), SUB('old', 'ra1', { link: 'https://vocaroo.com/a', ts: now - 9e8, grade: g }), SUB('mid', 's1', { link: 'https://vocaroo.com/b', ts: now - 5e8 })];
  const send = (g) => { F.L.attempts.ok(D(g)); if (F.L['attempts:subs']) F.L['attempts:subs'].ok(D(g)); }, ids = () => (B.el('v-mark').innerHTML.match(/data-act="msel" data-id="(\w+)"/g) || []).map((m) => m.match(/id="(\w+)"/)[1]).join();
  send(); await B.flush(); B.T.showTab('mark'); B.press({ act: 'mk-filter', v: 'all' }); assert.strictEqual(ids(), 'new,mid,old'); B.press({ act: 'mk-filter', v: 'todo' }); assert.strictEqual(ids(), 'old,mid,new'); assert.ok(/longest wait first/.test(B.el('v-mark').innerHTML));
  B.press({ act: 'msel', id: 'old' }); B.press({ act: 'save-grade' }); await answerAll(x, 'ok'); send({ overall: 6, scores: [6, 6, 6] }); B.press({ act: 'mk-filter', v: 'todo' }); B.press({ act: 'mk-next' }); assert.strictEqual(B.T.MK.sel, 'mid');
});

// ---- T8 / T9 / T13
async function form() {
  const x = await app(); const { B } = x; x.F.L.exercises.ok([]); B.T.showTab('asg'); B.press({ act: 'cls-open', cls: '7h30' }); B.press({ act: 'asg-new', cls: '7h30' });
  x.sync = () => { const f = B.T.AG.form; B.el('fSd').value = f.sd; B.el('fDd').value = f.dd; B.el('fDt').value = f.dt; B.el('fNm').value = f.nm; };
  x.sync(); return x;
}
t('T8 the open class and assignment are still there after another tab', async () => {
  const x = await classAsg(); x.B.T.showTab('mark'); x.B.T.showTab('asg'); assert.strictEqual(x.B.T.AG.cur, '7h30'); assert.strictEqual(x.B.T.AG.open, 'a1'); assert.ok(/class="adet"/.test(x.h()));
});
t('T9 an untouched form closes at once; a filled one asks, and survives a tab change', async () => {
  const x = await form(); const { B } = x;
  B.press({ act: 'asg-cancel' }); assert.strictEqual(B.asking(), ''); assert.strictEqual(B.T.AG.form, null);
  B.press({ act: 'asg-new', cls: '7h30' }); x.sync(); B.el('fNm').value = 'Week 3'; B.T.showTab('mark'); B.T.showTab('asg'); assert.strictEqual(B.T.AG.form.nm, 'Week 3');
  for (const act of [{ act: 'asg-cancel' }, { act: 'cls-back' }, { act: 'cls-set', cls: '7h30' }, { act: 'asg-new', cls: '7h30' }]) {
    B.press(act); assert.strictEqual(B.asking(), 'Discard this assignment?', act.act); B.cancel(); assert.strictEqual(B.T.AG.form.nm, 'Week 3');
  }
  B.press({ act: 'asg-cancel' }); B.ok(); assert.strictEqual(B.T.AG.form, null);
  B.press({ act: 'asg-new', cls: '7h30' }); B.press({ act: 'logout' }); assert.strictEqual(B.T.AG.form, null); assert.strictEqual(B.T.AG.cur, null);
});
t('T13 a saved assignment says so', async () => {
  const x = await form(); const { B } = x; B.T.AS.sel = { w1: 1 }; B.T.saveAsg(); assert.notStrictEqual(B.toast(), 'Assignment saved.'); await answerAll(x, 'ok'); assert.strictEqual(B.toast(), 'Assignment saved.');
});

// ---- T10 / T14
async function admin(sub) {
  const x = await app(); const { B } = x; x.status = 200;
  B.W.reply = (url) => ({ status: x.status, body: x.status < 400 ? { users: [], ok: true } : { error: 'Server says no.' } });
  B.T.AD.sub = sub; B.T.showTab('admin'); await B.flush();
  x.page = () => B.el('v-admin').innerHTML;
  return x;
}
t('T10 the new password stays readable after adding a teacher / assistant, and goes when the page is left', async () => {
  for (const [sub, fields, act] of [['teachers', { adTcName: 'Lan', adTcEmail: 'lan@x.com', adTcPw: 'sun-42-tea' }, 'ad-teacher-add'], ['assist', { asName: 'Lan', asEmail: 'lan@x.com', asPw: 'sun-42-tea' }, 'ad-as-add']]) {
    const x = await admin(sub); const { B } = x; Object.keys(fields).forEach((id) => { B.el(id).value = fields[id]; });
    B.press({ act }); await B.flush(); assert.ok(/id="adMadePw"[^>]*value="sun-42-tea"/.test(x.page()), sub); assert.ok(/data-act="ad-copy" data-for="adMadePw"/.test(x.page()));
    B.press({ act: 'ad-sub', v: 'guide' }); assert.ok(!/sun-42-tea/.test(x.page())); assert.strictEqual(B.T.AD.made, null);
    B.press({ act: 'ad-sub', v: sub }); assert.ok(!/sun-42-tea/.test(x.page()));
  }
});
t('T10 assistant is not added twice; T14 an Admin error is also a toast', async () => {
  const x = await admin('assist'); const { B } = x; x.status = 400; B.el('asName').value = 'Lan';
  const btn = B.press({ act: 'ad-as-add' }); btn.click(); await B.flush(); assert.strictEqual(B.W.calls.filter((c) => /assistants/.test(c.url)).length, 1);
  assert.strictEqual(B.toast(), 'Server says no.'); assert.strictEqual(btn.disabled, false); assert.ok(!B.T.AD.made);
});

// ---- T12 / T15 / T16
t('T12 live data does not redraw the Dashboard while a filter has the focus', async () => {
  const x = await app(); const { B } = x; B.T.showTab('dash'); B.el('v-dash').innerHTML = 'kept';
  B.W.document.activeElement = { tagName: 'SELECT', closest: (s) => (s === '#v-dash' ? {} : null) }; B.T.refreshLive(); assert.strictEqual(B.el('v-dash').innerHTML, 'kept');
  B.W.document.activeElement = null; B.T.refreshLive(); assert.notStrictEqual(B.el('v-dash').innerHTML, 'kept');
});
t('T12 data that arrived while a filter was open is drawn when the filter is left', async () => {
  const x = await app(); const { B } = x; B.W.setTimeout = (f) => { f(); return 1; }; B.T.showTab('dash'); B.el('v-dash').innerHTML = 'kept';
  const sel = { tagName: 'SELECT', closest: (s) => (s === '#v-dash' ? {} : null) }; B.W.document.activeElement = sel; B.T.refreshLive();
  B.fire('focusout', sel); assert.strictEqual(B.el('v-dash').innerHTML, 'kept', 'still on the filter');
  B.W.document.activeElement = null; B.fire('focusout', sel); assert.notStrictEqual(B.el('v-dash').innerHTML, 'kept');
  B.el('v-dash').innerHTML = 'kept'; B.fire('focusout', sel); assert.strictEqual(B.el('v-dash').innerHTML, 'kept', 'drawn once');
});
t('T15 small targets are 44px on touch screens', () => {
  assert.ok(/@media \(pointer:coarse\)\{\.cgear,\.xchip button,\.cslv\{min-width:44px;min-height:44px\}/.test(html));
});
t('T16 removing a prize asks first, by name', async () => {
  const x = await app(); const { B } = x; B.T.showTab('prize'); const id = (B.el('v-prize').innerHTML.match(/data-act="pr-rm" data-id="([^"]+)"/) || [])[1]; assert.ok(id);
  B.press({ act: 'pr-rm', id }); assert.ok(/^Remove the prize “.+”\?$/.test(B.asking()), B.asking()); B.cancel(); assert.strictEqual(x.W.length, 0);
  B.press({ act: 'pr-rm', id }); B.ok(); assert.strictEqual(x.W.length, 1);
});

// ---- T17-T22
const SAVE_ERR = /^Could not save/;
const ZED = { id: 'zz', bookId: 'xtra', testId: 't', skill: 'writing', kind: 'writing', title: 'Zed task', prompt: 'Describe the chart in at least 150 words.', hint: '', minWords: 150, qs: [], material: '', ts: 1 };
t('T17 editing an exercise: a refused save keeps the editor and says only that it failed; typing during a save stays', async () => {
  const x = await app(); const { B, F } = x; F.L.exercises.ok([ZED]); F.L.assignments.ok([]); await B.flush(); B.T.showTab('library'); B.press({ act: 'ex-edit', ex: 'c_zz' });
  B.press({ act: 'xed-save' }); assert.strictEqual(x.W.length, 1, B.el('xerr').innerHTML); await answerAll(x, 'no');
  assert.ok(B.T.XED); assert.ok(SAVE_ERR.test(B.toast()), B.toast());
  B.press({ act: 'xed-save' }); B.T.XED.data.title = 'Typed later'; await answerAll(x, 'ok'); assert.strictEqual(B.T.XED.data.title, 'Typed later'); assert.ok(/press Save again/.test(B.toast()));
  B.press({ act: 'xed-save' }); await answerAll(x, 'ok'); assert.strictEqual(B.T.XED, null); assert.strictEqual(B.toast(), 'Exercise updated.');
});
t('T18 delete exercise, XP values, frame removal and frame settings report success only after the write', async () => {
  const x = await app(); const { B, F } = x;
  F.L.exercises.ok([ZED]); F.L.assignments.ok([]);
  F.L.config.ok([{ id: 'images', map: { frame0: 'data:image/png;base64,AA' } }]); await B.flush();
  B.T.showTab('library'); const del = () => { B.press({ act: 'ex-del', ex: 'c_zz' }); B.press({ act: 'ex-del', ex: 'c_zz' }); };
  const n = x.W.length; del(); assert.strictEqual(x.W.length, n + 1); assert.notStrictEqual(B.toast(), 'Exercise deleted.'); await answerAll(x, 'no'); assert.ok(SAVE_ERR.test(B.toast()));
  del(); await answerAll(x, 'ok'); assert.strictEqual(B.toast(), 'Exercise deleted.');
  B.el('xpbox').innerHTML = '<i id="xpMsg"></i>'; B.press({ act: 'xp-save' }); assert.notStrictEqual(B.el('xpMsg').textContent, 'Saved.'); await answerAll(x, 'no'); assert.ok(SAVE_ERR.test(B.el('xpMsg').textContent));
  B.press({ act: 'xp-save' }); await answerAll(x, 'ok'); assert.strictEqual(B.el('xpMsg').textContent, 'Saved.');
  B.T.showTab('prize'); B.press({ act: 'rf-del' }); B.ok(); assert.notStrictEqual(B.toast(), 'Frame removed.'); await answerAll(x, 'no'); assert.ok(SAVE_ERR.test(B.toast()));
  B.press({ act: 'rf-del' }); B.ok(); await answerAll(x, 'ok'); assert.strictEqual(B.toast(), 'Frame removed.');
  B.press({ act: 'rf-save' }); await answerAll(x, 'no'); assert.ok(SAVE_ERR.test(B.toast()), B.toast());
  assert.ok(!/\.then\(done,done\)|then\(function\(\)\{\},function\(\)\{\}\);renderPrize|config\/xp'\)\.set\(\{vals:v\}\)\.then/.test(html));
});
t('T19 no "Copy missing list" until roster, work and ticks have loaded', async () => {
  const x = await classAsg(); const a = x.B.T.allAsgs().filter((y) => y.id === 'a1')[0];
  assert.ok(/asg-copy/.test(x.B.T.asgOweHTML(a)));
  for (const k of ['att', 'hwdone', 'roster']) for (const v of [-1, 0]) { const was = x.B.T.LIVE[k]; x.B.T.LIVE[k] = v; assert.strictEqual(x.B.T.asgOweHTML(a), '', k + ' ' + v); x.B.T.LIVE[k] = was; }
});
t('T20 a prize weight saved while another weight box is being typed in does not redraw', async () => {
  const x = await app(); const { B } = x; B.T.showTab('prize'); const id = (B.el('v-prize').innerHTML.match(/data-act="pr-rm" data-id="([^"]+)"/) || [])[1];
  B.press({ act: 'pr-rm', id }); B.ok(); B.el('v-prize').innerHTML = 'typing'; B.W.document.activeElement = { className: 'pzw' }; await answerAll(x, 'ok');
  assert.strictEqual(B.el('v-prize').innerHTML, 'typing'); assert.strictEqual(B.toast(), 'Prizes saved.');
});
t('T21 text typed during "Saving\u2026" stays and still counts as unsaved (read aloud, speaking, writing)', async () => {
  const x = await marking(); const { B } = x;
  for (const id of ['r', 's', 'w']) {
    x.open(id); x.type('mkFb', 'First'); B.press({ act: 'save-grade' }); x.type('mkFb', 'First and more'); const box = B.el('v-mark').innerHTML;
    await answerAll(x, 'ok'); assert.strictEqual(B.el('v-mark').innerHTML, box, id + ' not redrawn'); assert.ok(B.T.mkDirty(), id); assert.ok(/Press Save again/.test(B.el('mkMsg').textContent), id);
    B.press({ act: 'save-grade' }); await answerAll(x, 'ok'); assert.ok(!B.T.mkDirty(), id + ' second save'); assert.ok(/^Saved\. /.test(B.el('mkMsg').textContent) || /saved/i.test(B.el('mkMsg').textContent));
    B.T.MK.open = false;
  }
});
t('T22 the To mark / All switch is 44px on touch screens', () => {
  assert.ok(/@media \(pointer:coarse\)\{[^\n]*\.filters \.seg button\{min-height:44px\}/.test(html));
});

(async () => {
  for (const [name, fn] of T) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); } }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
