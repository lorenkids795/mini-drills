// Nothing is reported as saved (and nothing the user typed is dropped) unless the database accepted it: writing / speaking submissions,
// marking, assignments, "I'm done". Real app script in tests/app-harness.js with a fake Firestore whose writes are answered by hand.
// Run: node tests/save-safety.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + e.message); } }

function fakeDb() {
  const L = {}, W = [], SERVER = {}; // W = every write, waiting: ok() / no(); SERVER = documents doc().get() finds
  const write = (path, data) => { const w = { path, data }; W.push(w); return new Promise((res, rej) => { w.ok = () => res({ id: path.split('/')[1] || 'auto' + W.length }); w.no = () => rej(Object.assign(new Error('refused'), { code: 'permission-denied' })); }); };
  const q = (name, key) => ({ where: (f) => q(name, key + (f === 'kind' ? ':subs' : '')),
    onSnapshot: (opt, ok, err) => { L[key] = { opt, snap: ok, ok: (docs) => ok({ docs: (docs || []).map((d) => ({ id: d.id, data: () => d })) }), err }; return () => {}; },
    add: (d) => write(name, d), doc: (id) => ({ set: (d) => write(name + '/' + id, d), get: () => Promise.resolve({ exists: !!SERVER[name + '/' + id], data: () => SERVER[name + '/' + id] }) }) });
  return { L, W, SERVER, db: { collection: (n) => q(n, n), doc: (p) => ({ set: (d) => write(p, d), update: (d) => write(p, d) }), runTransaction: () => Promise.resolve('ok') } };
}
const HOOKS = 'submitWriting:submitWriting,submitSpeaking:submitSpeaking,saveGrade:saveGrade,saveAsg:saveAsg,imDone:imDone,openForm:openForm,renderAsg:renderAsg,homeworkHTML:homeworkHTML,' +
  'get done(){return done},get AG(){return AG},get AS(){return AS},get MK(){return MK},get gradesLocal(){return gradesLocal},get localHwdone(){return localHwdone},get DONEMSG(){return DONEMSG},mySubs:mySubs,renderPlayer:renderPlayer,setNav:function(ex){NAV={book:null,test:null,skill:null,ex:ex};done=false}';
// setU comes with the harness
const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, TEA = { name: 'T', email: 't@x.com', role: 'teacher', adm: true };
const ROSTER = [{ id: 'an@x.com', email: 'an@x.com', name: 'An', cls: '7h30', role: 'student' }];
const TEXT = 'Some people think this is true and I partly agree with that idea today.';
const DKEY = 'md-draft-an@x.com-w1';
async function start(user) { const F = fakeDb(); const B = boot({ hooks: HOOKS, db: F.db, user, samples: true }); await B.flush(); return { B, F, W: F.W }; }
const subs = (W) => W.filter((w) => /^attempts/.test(w.path));
async function writing() {
  const x = await start(STU), { B } = x, timers = [];
  B.W.setTimeout = (f, ms) => { timers.push({ f, ms }); return timers.length; };
  B.T.setNav('w1'); B.el('libBody').innerHTML = '<textarea id="wText"></textarea><button id="submit"></button><span id="saveMsg"></span><div id="result"></div><div id="fixes"></div>';
  B.el('wText').value = TEXT; B.W.localStorage.setItem(DKEY, TEXT);
  return Object.assign(x, { timers, result: () => B.el('result').innerHTML });
}

(async () => {
  await t('writing: "Sending…" until the database answers; the draft stays; then "Submitted."', async () => {
    const { B, W, result } = await writing(); B.T.submitWriting(); await B.flush();
    assert.ok(/Sending…/.test(result()) && !/Submitted\./.test(result()), result()); assert.strictEqual(B.W.localStorage.getItem(DKEY), TEXT);
    subs(W)[0].ok(); await B.flush(); assert.ok(/Submitted\./.test(result())); assert.strictEqual(B.W.localStorage.getItem(DKEY), '');
  });
  await t('writing refused: draft kept, box open again, Try again writes the same document', async () => {
    const { B, W, result } = await writing(); B.T.submitWriting(); await B.flush(); subs(W)[0].no(); await B.flush();
    assert.ok(/Could not send/.test(result()) && /data-act="sub-w">Try again/.test(result()) && !/Submitted\./.test(result()), result());
    assert.strictEqual(B.W.localStorage.getItem(DKEY), TEXT); assert.strictEqual(B.el('wText').readOnly, false); assert.strictEqual(B.T.done, false);
    B.press({ act: 'sub-w' }); await B.flush(); const w = subs(W); assert.strictEqual(w.length, 2); assert.ok(/^attempts\/.+/.test(w[0].path)); assert.strictEqual(w[1].path, w[0].path);
  });
  await t('writing hangs (offline): "Not sent yet" after 10 s, no second write, and a late answer still counts', async () => {
    const { B, W, timers, result } = await writing(); B.T.submitWriting(); await B.flush();
    const slow = timers.filter((x) => x.ms === 10000); assert.strictEqual(slow.length, 1); slow[0].f();
    assert.ok(/Not sent yet/.test(result()) && !/Try again/.test(result()), result()); assert.strictEqual(B.W.localStorage.getItem(DKEY), TEXT);
    B.T.setNav('w1'); B.T.submitWriting(); await B.flush(); assert.strictEqual(subs(W).length, 1, 'no second document while the first is pending');
    subs(W)[0].ok(); await B.flush(); assert.strictEqual(B.W.localStorage.getItem(DKEY), '');
  });
  await t('writing answered after the student moved on: the other screen is not touched', async () => {
    const { B, W, result } = await writing(); B.T.submitWriting(); await B.flush(); B.T.setNav('r1'); B.el('result').innerHTML = 'another exercise';
    subs(W)[0].no(); await B.flush(); assert.strictEqual(result(), 'another exercise'); assert.ok(/still saved on this device/.test(B.toast())); assert.strictEqual(B.W.localStorage.getItem(DKEY), TEXT);
  });
  await t('speaking refused: not "Submitted", Try again offered, same document id', async () => {
    const { B, W } = await start(STU); B.T.setNav('s1'); B.el('libBody').innerHTML = '<input id="spLink"><button id="submit"></button><p id="spErr"></p><span id="saveMsg"></span><div id="result"></div>';
    B.el('spLink').value = 'https://vocaroo.com/abc123'; B.T.submitSpeaking(); await B.flush(); assert.ok(/Sending…/.test(B.el('result').innerHTML));
    subs(W)[0].no(); await B.flush(); assert.ok(/Could not send/.test(B.el('result').innerHTML) && !/Submitted\./.test(B.el('result').innerHTML)); assert.strictEqual(B.el('spLink').readOnly, false);
    B.T.submitSpeaking(); await B.flush(); assert.strictEqual(subs(W)[1].path, subs(W)[0].path);
  });
  await t('writing still pending: opening the lesson again does not show it as submitted; a late yes redraws', async () => {
    const { B, F, W } = await writing(); B.T.showTab('library'); B.T.setNav('w1'); B.T.submitWriting(); await B.flush();
    const w = subs(W)[0], id = w.path.split('/')[1];
    F.L.attempts.ok([Object.assign({ id }, w.data)]); // latency compensation: the pending document is in the snapshot
    assert.strictEqual(B.T.mySubs('w1').length, 0, 'pending is not submitted');
    B.T.renderPlayer(); B.el('wText').value = 'a newer draft'; B.W.localStorage.setItem(DKEY, 'a newer draft');
    w.no(); await B.flush(); assert.strictEqual(B.W.localStorage.getItem(DKEY), 'a newer draft', 'a newer draft is not overwritten');
    B.T.setNav('w1'); B.T.submitWriting(); await B.flush(); B.T.renderPlayer(); subs(W)[1].ok(); await B.flush();
    assert.strictEqual(B.T.mySubs('w1').length, 1); assert.ok(/id="wSub"/.test(B.el('libBody').innerHTML), 'redrawn as submitted');
  });
  await t('a refused write that the server already holds counts as sent', async () => {
    const { B, F, W, result } = await writing(); B.T.submitWriting(); await B.flush(); const w = subs(W)[0];
    F.SERVER[w.path] = w.data; w.no(); await B.flush(); assert.ok(/Submitted\./.test(result()), result()); assert.strictEqual(B.W.localStorage.getItem(DKEY), '');
  });
  const OTHER = { name: 'Binh', email: 'binh@x.com', role: 'student', cls: '7h30' };
  await t('signed out or another account while a writing / speaking submission is sending: no error, no XP, only the old draft is cleared', async () => {
    for (const who of [null, OTHER]) for (const answer of ['ok', 'no']) {
      const { B, W } = await writing(); B.T.submitWriting(); await B.flush(); B.T.setU(who); const n = W.length; subs(W)[0][answer](); await B.flush();
      assert.strictEqual(W.length, n, 'nothing written for ' + (who ? who.email : 'nobody')); assert.strictEqual(B.W.localStorage.getItem(DKEY), answer === 'ok' ? '' : TEXT);
      const S = await start(STU); S.B.T.setNav('s1'); S.B.el('libBody').innerHTML = '<input id="spLink"><button id="submit"></button><p id="spErr"></p><span id="saveMsg"></span><div id="result"></div>';
      S.B.el('spLink').value = 'https://vocaroo.com/abc123'; S.B.T.submitSpeaking(); await S.B.flush(); S.B.T.setU(who); const m = S.W.length; subs(S.W)[0][answer](); await S.B.flush(); assert.strictEqual(S.W.length, m);
    }
  });
  await t('signed out or another account while "I\'m done" is saving: no error, no XP or spin, the button is not stuck', async () => {
    for (const who of [null, OTHER]) for (const answer of ['ok', 'no']) {
      const { B, W, F } = await start(STU); const now = Date.now();
      F.L.assignments.ok([{ id: 'h1', cls: '7h30', name: 'HW', start: now - 864e5, due: now + 864e5, ex: ['l1'] }]);
      F.L.attempts.ok([{ id: 'a1', email: 'an@x.com', ex: 'l1', score: 8, total: 10, answered: 10, required: 10, ts: now }]);
      B.T.imDone('h1'); B.T.setU(who); const n = W.length; W.filter((w) => /^hwdone\//.test(w.path))[0][answer](); await B.flush();
      assert.strictEqual(W.length, n); assert.ok(!B.T.DONEMSG.h1);
    }
  });
  await t('speaking resend: a failed resend offers resend again; the offer is also on the submitted screen', async () => {
    const { B, F, W } = await start(STU); B.T.showTab('library'); B.T.setNav('s1');
    B.el('libBody').innerHTML = '<input id="spLink"><button id="submit"></button><p id="spErr"></p><span id="saveMsg"></span><div id="result"></div>';
    B.el('spLink').value = 'https://vocaroo.com/abc123'; B.T.submitSpeaking(); await B.flush(); subs(W)[0].no(); await B.flush();
    F.L.attempts.ok([{ id: 'old', email: 'an@x.com', ex: 's1', kind: 'submission', link: 'https://vocaroo.com/old999', ts: 1 }]);
    B.T.setNav('s1'); B.T.renderPlayer(); const h = B.el('libBody').innerHTML; assert.ok(/data-act="sp-resend"/.test(h) && /id="result"/.test(h) && /Record a new version/.test(h), h);
    B.press({ act: 'sp-resend', ex: 's1' }); await B.flush(); subs(W)[1].no(); await B.flush();
    assert.ok(/data-act="sp-resend" data-ex="s1">Try again/.test(B.el('result').innerHTML), B.el('result').innerHTML);
  });
  await t('marking refused: no "Saved", nothing kept as a local grade, the box stays', async () => {
    const { B, W, F } = await start(TEA);
    F.L.roster.ok(ROSTER); F.L['attempts:subs'].ok([{ id: 'sub1', email: 'an@x.com', student: 'An', ex: 'w1', kind: 'submission', text: TEXT, ts: Date.now() }]);
    B.el('v-mark').innerHTML = '<input id="mkLink"><textarea id="mkFb"></textarea><p id="mkMsg"></p>'; B.T.MK.sel = 'sub1'; B.el('mkFb').value = 'Good work';
    B.T.saveGrade(); const w = W.filter((x) => x.path === 'attempts/sub1'); assert.strictEqual(w.length, 1); w[0].no(); await B.flush();
    assert.strictEqual(B.el('mkMsg').textContent, 'Could not save. Try again.'); assert.ok(!B.T.gradesLocal.sub1); assert.strictEqual(B.el('mkFb').value, 'Good work');
  });
  const form = async () => {
    const x = await start(TEA), { B } = x; x.F.L.roster.ok(ROSTER); x.F.L.exercises.ok([]); B.T.AG.cur = '7h30'; B.T.openForm('7h30'); B.T.renderAsg();
    B.el('fSd').value = '2027-11-01'; B.el('fDd').value = '2027-11-08'; B.el('fDt').value = '22:00'; B.el('fNm').value = 'HW'; B.T.AS.sel = { l1: 1 };
    return Object.assign(x, { asg: () => x.W.filter((w) => /^assignments\//.test(w.path)) });
  };
  await t('assignment: two presses make one write; a refusal keeps the form and says so; the retry uses the same id', async () => {
    const { B, asg } = await form(); B.T.saveAsg(); B.T.saveAsg(); assert.strictEqual(asg().length, 1);
    asg()[0].no(); await B.flush(); assert.ok(B.T.AG.form, 'form stays open'); assert.ok(/Could not save/.test(B.el('asgMsg').textContent));
    B.T.saveAsg(); assert.strictEqual(asg().length, 2); assert.strictEqual(asg()[1].path, asg()[0].path); asg()[1].ok(); await B.flush(); assert.strictEqual(B.T.AG.form, null);
  });
  await t('new assignment with a deadline in the past is refused', async () => {
    const { B, asg } = await form(); B.el('fSd').value = '2020-01-01'; B.el('fDd').value = '2020-01-08'; B.T.saveAsg();
    assert.strictEqual(asg().length, 0); assert.ok(/already passed/.test(B.el('asgMsg').textContent));
  });
  await t('a new form on Sunday after 22:00 defaults to next Sunday', async () => {
    const { B } = await start(TEA); const Real = B.W.Date;
    const vm = require('vm'); const at = new Date(2026, 11, 27, 22, 30).getTime(); // a Sunday
    vm.runInContext('var __D=Date;Date=function(a,b,c,d,e){if(!arguments.length)return new __D(' + at + ');if(arguments.length===1)return new __D(a);return new __D(a,b,c||1,d||0,e||0)};Date.now=function(){return ' + at + '};', B.W);
    B.T.openForm('7h30'); assert.strictEqual(B.T.AG.form.dd, '2027-01-03');
    B.W.Date = Real;
  });
  await t('"I\'m done" refused: not marked done, an error is shown; accepted: marked once', async () => {
    const { B, W, F } = await start(STU); const now = Date.now();
    F.L.assignments.ok([{ id: 'h1', cls: '7h30', name: 'HW', start: now - 864e5, due: now + 864e5, ex: ['l1'] }]);
    F.L.attempts.ok([{ id: 'a1', email: 'an@x.com', ex: 'l1', score: 8, total: 10, answered: 10, required: 10, ts: now }]);
    const hw = () => W.filter((w) => /^hwdone\//.test(w.path));
    B.T.imDone('h1'); B.T.imDone('h1'); assert.strictEqual(hw().length, 1); hw()[0].no(); await B.flush();
    assert.strictEqual(B.T.localHwdone.length, 0); assert.ok(/Could not save/.test(B.T.DONEMSG.h1));
    B.T.imDone('h1'); hw()[1].ok(); await B.flush(); assert.strictEqual(B.T.localHwdone.length, 1);
  });
  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
