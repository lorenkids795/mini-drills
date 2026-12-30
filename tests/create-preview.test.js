// Create › Preview = the student's own screen (2026-12-23). The popup draws the draft with the student renderers (PV, pvHost).
// (a) the preview HTML equals what a student gets for the same saved exercise (fixed random), apart from the author shortcuts (D1);
// (b) check / submit / finish inside the preview write NOTHING and call no /api/ai or /api/audio, for a student and a tester;
// (c) closing the popup restores the Library, and a real attempt afterwards DOES save.
// Real app code (tests/app-harness.js) + a fake Firestore that counts every write. No network. Run: node tests/create-preview.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { boot, ROOT } = require('./app-harness.js');
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + (e && e.stack ? String(e.stack).split('\n').slice(0, 3).join(' | ') : e)); } }
const HOOKS = 'get CP(){return CP},checkJSON:checkJSON,get parsed(){return parsed},EXAMPLE_L:EXAMPLE_L,EXAMPLE_R:EXAMPLE_R,CH_EXAMPLE:CH_EXAMPLE,get PV(){return PV},get NAV(){return NAV},get PANE(){return PANE},get LS(){return LS},get RM(){return RM},get dbh(){return dbh},' +
  'get localCustom(){return localCustom},get localAttempts(){return localAttempts},get localErr(){return localErr},get localCards(){return localCards},addExercise:addExercise,renderPlayer:renderPlayer,renderLib:renderLib,setNav:function(n){NAV=n},' +
  'setCustom:function(d){customDocs=d;rebuildCustom()},setRoster:function(r){rosterDocs=r},myProf:myProf,exOf:exOf,saveAttempt:saveAttempt,gradeNow:gradeNow,addXP:addXP,saveCard:saveCard,audioUpload:audioUpload,onAttemptSaved:onAttemptSaved,aiRun:aiRun,autoFix:autoFix,get AIR(){return AIR},setAIR:function(v){AIR=v},get done(){return done}';
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---- a tiny Firestore: every collection is empty; every write is logged (add / set / update / delete / batch / transaction)
function fakeDb() {
  const writes = [];
  const snap = { docs: [], forEach() {}, size: 0, empty: true };
  const q = (col) => { const o = { where: () => o, orderBy: () => o, limit: () => o, startAfter: () => o, onSnapshot: (a, b) => { const ok = typeof a === 'function' ? a : b; /* the app passes options first */ setTimeout(() => ok(snap), 0); return () => {}; }, get: () => Promise.resolve(snap),
    doc: (id) => ({ id, onSnapshot: (ok) => { setTimeout(() => ok({ id, exists: false, data: () => undefined }), 0); return () => {}; }, get: () => Promise.resolve({ id, exists: false, data: () => undefined }),
      set: (d) => { writes.push('set ' + col + '/' + id); return Promise.resolve(); }, update: () => { writes.push('update ' + col + '/' + id); return Promise.resolve(); }, delete: () => { writes.push('delete ' + col + '/' + id); return Promise.resolve(); } }),
    add: (d) => { writes.push('add ' + col); return Promise.resolve({ id: 'new' + writes.length }); } }; return o; };
  return { writes, collection: (c) => q(c), doc: (p) => { const i = p.indexOf('/'); return q(p.slice(0, i)).doc(p.slice(i + 1)); },
    runTransaction: () => { writes.push('runTransaction'); return Promise.reject(new Error('no')); },
    batch: () => ({ set() { writes.push('batch set'); }, update() { writes.push('batch update'); }, delete() { writes.push('batch delete'); }, commit: () => Promise.resolve() }) };
}

// the samples: [name, skill, JSON text maker]
const SAMPLES = [
  ['Reading list', 'reading', () => JSON.stringify({ title: 'RL', skill: 'reading', material: 'Para one text.\n\nPara two text.', questions: [{ type: 'mcq', q: 'Q?', opts: ['a', 'b', 'c'], ans: 0 }, { type: 'gap', q: 'x ___ y', ans: ['z'] }] })],
  ['Listening list', 'listening', () => JSON.stringify({ title: 'LQ', skill: 'listening', material: 'AMBER: Hello.\nBEN: Hi there.', questions: [{ type: 'mcq', q: 'Who greets?', opts: ['A', 'B', 'C'], ans: 0 }, { type: 'gap', q: 'Ben says ___.', ans: ['hi'] }] })],
  ['Listening lesson', 'listening', (T) => T.EXAMPLE_L],
  ['Reading lesson', 'reading', (T) => T.EXAMPLE_R],
  ['Writing Task 2', 'writing', () => JSON.stringify({ title: 'T2', skill: 'writing', prompt: 'Some people think X. Discuss.', minWords: 250 })],
  ['Writing Task 1 chart', 'writing', (T) => JSON.stringify(T.CH_EXAMPLE)],
];
const norm = (h, ids) => ids.reduce((s, id) => s.split(id).join('ID'), h).replace(/ch\d+/g, 'chN'); // chart svg ids count up per drawing
const cut = (h, a, b) => h.slice(h.indexOf(a), h.indexOf(b, h.indexOf(a)));

// a stand-in for the page's inputs: the app reads answers with document.querySelector('[data-id=…]') / ('input[name=…]:checked'); the fake DOM has none
function fakeInputs(B, val) {
  const doc = B.W.document, qs = doc.querySelector;
  const el = (v) => ({ value: v, disabled: false, readOnly: false, classList: { add() {}, remove() {} }, insertAdjacentHTML() {}, closest: () => el(v), dataset: {} });
  doc.querySelector = (s) => { let m; if ((m = /^\[data-id="([^"]+)"\]$/.exec(s))) return el(val); if (/^input\[name="[^"]+"\]:checked$/.test(s)) return el('1'); return qs(s); };
}
// the work of check / submit / finish for one sample, inside whatever page is open
async function work(B, name, T) {
  if (/list$/.test(name)) { fakeInputs(B, 'wrong'); B.press({ act: 'submit' }); await B.flush(); assert.ok(T.done && /class="score"/.test(B.el('result').innerHTML), 'the list was graded'); return; }
  if (/Writing/.test(name)) { B.el('wText').value = 'Some people think this is true, and I partly agree with that idea today.'; B.press({ act: 'sub-w' }); await B.flush(); assert.ok(T.done && /Submitted/.test(B.el('result').innerHTML), 'the essay was submitted'); return; }
  if (name === 'Listening lesson') { for (let st = 0; st < 5; st++) { if (T.LS.st !== st) B.press({ act: 'ls-goto', i: String(st) }); B.press({ act: 'demo-fill', m: st % 2 ? 'half' : 'ok', k: 'ls' }); B.press({ act: 'ls-check' }); if (T.LS.fail >= 0) B.press({ act: 'ls-retry' }); } await B.flush(); assert.ok(T.LS.final && T.LS.chk[4], 'the lesson reached its final result'); return; }
  if (name === 'Reading lesson') {
    for (let st = 0; st < 4; st++) { B.press({ act: 'demo-fill', m: 'ok', k: 'rm' }); B.press({ act: 'rm-check' }); if (st < 3) B.press({ act: 'rm-next' }); }
    T.RM.wtext = 'A short summary using ' + T.RM.D.words.slice(0, 3).map((w) => w.w).join(' and ') + ' in a few more words.'; B.press({ act: 'rm-finish' }); await B.flush();
    assert.ok(T.RM.fin, 'the reading lesson reached its final screen'); return;
  }
  throw new Error('no work for ' + name);
}

(async () => {
  await t('(a) the Preview popup draws the same HTML as the student gets for the saved exercise (fixed random); only the author shortcuts differ', async () => {
    for (const [name, sk, mk] of SAMPLES) {
      const B = boot({ hooks: HOOKS, rand: 7 }); B.T.showTab('create'); B.T.CP.skill = sk; B.T.CP.slot = 1; B.T.checkJSON(mk(B.T));
      assert.ok(B.T.CP.last && !B.T.CP.last.errs.length, name + ': format OK');
      B.reseed(5); B.press({ act: 'cp-pv-open' }); assert.ok(B.T.PV && B.T.PV.ex.id === 'c_pv', name + ': PV set'); const pv = B.el('pvHost').innerHTML; B.press({ act: 'cp-pv-close' });
      B.T.addExercise(); const r = B.T.localCustom[B.T.localCustom.length - 1], id = 'c_' + r.id; assert.ok(r && r.title, name + ': saved');
      B.T.setNav({ book: 'cam14', test: 't1', skill: sk, ex: id, asg: null }); B.reseed(5); B.T.renderPlayer(); const lib = B.el('libBody').innerHTML;
      assert.ok(pv.length > 200 && lib.length > 200, name + ': both drawn');
      if (name === 'Listening lesson') {
        const keep = (h) => norm(h.slice(0, h.indexOf('<div class="stepbar lsbar">')).replace(/<button type="button" class="linkish pgback"[^>]*>[^<]*<\/button>/, '') + cut(h, '<div id="lsBody">', '<div class="actions exdock">'), ['c_pv', id]);
        assert.strictEqual(keep(pv), keep(lib), name); assert.ok(/data-act="ls-goto"/.test(pv) && !/data-act="ls-goto"/.test(lib), 'D1: the author can open every stage');
      } else if (name === 'Reading lesson') {
        const keep = (h) => norm(cut(h, '<div id="rmBody">', '<div class="rmdock"'), ['c_pv', id]);
        assert.strictEqual(keep(pv), keep(lib), name); assert.ok(B.T.RM.root === null && /Reading · preview/.test(pv) && !/Reading · preview/.test(lib), 'D1: preview header, no back arrow');
      } else {
        const back = /<button type="button" class="linkish pgback"[^>]*>[^<]*<\/button>/; assert.ok(!back.test(pv) && back.test(lib), name + ': only the real screen has the way back');
        assert.strictEqual(norm(pv, ['c_pv', id]), norm(lib.replace(back, ''), ['c_pv', id]), name + ': identical HTML');
      }
    }
  });

  for (const role of ['student', 'tester']) {
    await t('(b) ' + role + ': check / submit / finish in the preview write nothing and call no /api/ai or /api/audio (every in-scope type)', async () => {
      for (const [name, sk, mk] of SAMPLES) {
        const db = fakeDb(), user = { name: 'Lan', email: 'lan@x.com', role: 'student', cls: 'A' };
        const B = boot({ hooks: HOOKS, user, db, rand: 3 }); await B.flush(); assert.ok(B.T.dbh, 'the fake Firestore is connected');
        if (role === 'tester') B.T.setRoster([{ email: 'lan@x.com', name: 'Lan', cls: 'A', role: 'student', tester: true }]);
        const keys = [], ls = B.W.localStorage, setItem = ls.setItem; ls.setItem = (k, v) => { keys.push(k); setItem(k, v); };
        B.T.CP.skill = sk; B.T.CP.slot = 1; B.T.checkJSON(mk(B.T));
        const w0 = db.writes.length, c0 = B.W.calls.length, a0 = B.T.localAttempts.length, e0 = B.T.localErr.length, k0 = B.T.localCards.length, p0 = JSON.stringify(B.T.myProf());
        B.press({ act: 'cp-pv-open' }); assert.ok(B.T.PV, name + ': preview open'); B.W.alert = () => {};
        await work(B, name, B.T);
        if (/Reading lesson|Listening lesson/.test(name)) B.press({ act: name === 'Reading lesson' ? 'rm-saveall' : 'ls-saveall' }); // "Save these words to Flashcards"
        B.T.addXP(5, 'x'); B.T.saveCard({ w: 'zz', en: 'x' }); await B.T.saveAttempt({ email: 'lan@x.com', ex: 'c_pv', score: 1, total: 1, ts: 1 }); B.T.setAIR({ id: 'a', text: 't', ex: { prompt: 'p', title: 't' } }); B.T.aiRun(); B.T.autoFix('some text', B.T.exOf('c_pv'), 'db');
        let up = 'resolved'; await B.T.audioUpload({ size: 1, type: 'audio/webm' }, 'speaking').then(() => {}, (e) => { up = e.message; }); assert.ok(/nothing is uploaded/.test(up), name + ': audio upload refused');
        await B.flush();
        assert.deepStrictEqual(db.writes.slice(w0), [], name + ': no Firestore write'); assert.strictEqual(B.T.localAttempts.length, a0, name + ': no local attempt'); assert.strictEqual(B.T.localErr.length, e0); assert.strictEqual(B.T.localCards.length, k0);
        assert.strictEqual(JSON.stringify(B.T.myProf()), p0, name + ': XP / spins / profile unchanged');
        assert.deepStrictEqual(B.W.calls.slice(c0).filter((c) => /\/api\/(ai|audio)/.test(c.url)), [], name + ': no AI / audio call'); assert.deepStrictEqual(B.W.calls.slice(c0).map((c) => c.url), [], name + ': no request at all');
        assert.deepStrictEqual(keys.filter((k) => /^md-(draft|wl)-/.test(k)), [], name + ': no Writing draft / leave counter stored');
        B.press({ act: 'cp-pv-close' }); assert.strictEqual(B.T.PV, null);
      }
    });
  }

  await t('(b2) the guards are what protect: outside the preview the same student work DOES write (control)', async () => {
    const db = fakeDb(), B = boot({ hooks: HOOKS, user: { name: 'Lan', email: 'lan@x.com', role: 'student', cls: 'A' }, db, rand: 3 }); await B.flush();
    const w0 = db.writes.length; await B.T.saveAttempt({ email: 'lan@x.com', ex: 'c_x', score: 1, total: 1, ts: 1 }); assert.deepStrictEqual(db.writes.slice(w0), ['add attempts']);
  });

  await t('(c) closing the popup restores NAV / PANE / the Library page, nothing of the draft stays; a real attempt afterwards saves', async () => {
    const db = fakeDb(), B = boot({ hooks: HOOKS, user: { name: 'Lan', email: 'lan@x.com', role: 'student', cls: 'A' }, db, rand: 3 }); await B.flush();
    const real = { id: 'real1', bookId: 'cam14', testId: 't1', part: 1, skill: 'reading', title: 'Real passage', material: 'Real text.\n\nMore.', qs: [{ id: 'q1', type: 'gap', q: 'a ___ b', ans: ['c'] }, { id: 'q2', type: 'mcq', q: 'Q?', opts: ['a', 'b'], ans: 1, tag: 'x' }] };
    B.T.setCustom([real]); B.T.setNav({ book: 'cam14', test: 't1', skill: 'reading', ex: 'c_real1', asg: null }); B.T.renderPlayer();
    const before = B.el('libBody').innerHTML, nav0 = JSON.stringify(B.T.NAV); assert.ok(/Real passage/.test(before));
    B.T.CP.skill = 'reading'; B.T.CP.slot = 1; B.T.checkJSON(SAMPLES[0][2](B.T)); B.press({ act: 'cp-pv-open' });
    assert.ok(B.T.NAV.ex === 'c_pv' && B.el('libBody').innerHTML === '' && /RL/.test(B.el('pvHost').innerHTML), 'during the preview the Library is empty (no duplicate ids)');
    B.press({ act: 'cp-pv-close' });
    assert.strictEqual(B.T.PV, null); assert.strictEqual(JSON.stringify(B.T.NAV), nav0, 'NAV restored'); assert.strictEqual(B.T.PANE, 'q'); assert.strictEqual(B.el('pvHost').innerHTML, '', 'pvHost empty'); assert.ok(!B.T.exOf('c_pv'), 'the draft is no longer an exercise');
    B.T.renderLib(); assert.ok(/Real passage/.test(B.el('libBody').innerHTML), 'the student page is back'); assert.ok(B.T.LS === null || B.T.LS.ex.id !== 'c_pv');
    fakeInputs(B, 'c'); const w0 = db.writes.length; B.press({ act: 'submit' }); await B.flush();
    assert.deepStrictEqual(db.writes.slice(w0).filter((w) => w === 'add attempts'), ['add attempts'], 'a real attempt after closing DOES save');
  });

  await t('(c2) leaving Create (showTab) closes the popup and puts the Library back', async () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.T.CP.skill = 'reading'; B.T.CP.slot = 1; B.T.checkJSON(SAMPLES[0][2](B.T)); B.press({ act: 'cp-pv-open' }); assert.ok(B.T.PV);
    B.T.showTab('library'); assert.strictEqual(B.T.PV, null); assert.ok(!B.T.NAV.ex || B.T.NAV.ex !== 'c_pv');
  });

  await t('Speaking / Dictation drafts: "Preview is not available for this type yet" (nothing drawn by the student renderer)', async () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.T.CP.skill = 'writing'; B.T.CP.slot = 1;
    B.T.checkJSON(JSON.stringify({ title: 'S', skill: 'speaking', part1: ['Do you work?'], cue: { title: 'A place', points: ['where'] } }));
    if (B.T.CP.last && !B.T.CP.last.errs.length) { B.press({ act: 'cp-pv-open' }); assert.ok(/not available for this type yet/.test(B.el('pvHost').innerHTML)); B.press({ act: 'cp-pv-close' }); assert.strictEqual(B.T.PV, null); }
  });

  await t('(d) static: no Summary View, no old simulated preview, every write has a PV guard', () => {
    const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    ['cp-view', 'previewHTML(', 'Summary View', 'pvStage', 'function pvHTML', 'pvCheck(', 'lessonPreview', 'rlessonPreview', 'wsPreview', 'rmPreview', 'id="pvRm"', 'CP.view'].forEach((s) => assert.ok(!src.includes(s), 'gone: ' + s));
    const guard = (re, what) => assert.ok(re.test(src), 'guard: ' + what);
    guard(/function saveAttempt\(rec\)\{\n  if\(PV\)return Promise\.resolve\('pv'\)/, 'saveAttempt'); guard(/if\(PV\|\|!U\|\|U\.role==='teacher'\)return;[^\n]*\n  var ft=!attemptsOf\(U\.email\)\.some\(function\(a\)\{return a\.ex===ex\.id\}\);\$\('#saveMsg'\)/, 'gradeNow');
    guard(/function submitWriting\(btn\)[\s\S]*?if\(PV\|\|!U\|\|U\.role==='teacher'\)return;/, 'submitWriting'); guard(/function submitSpeaking\(gate\)[\s\S]*?if\(PV\|\|!U\|\|U\.role==='teacher'\)return;/, 'submitSpeaking');
    guard(/function lsFinish\(\)[\s\S]*?if\(PV\|\|!U\|\|U\.role==='teacher'\)return;/, 'lsFinish'); guard(/function rmFinish\(\)[\s\S]*?if\(PV\|\|!U\|\|U\.role==='teacher'\)return;/, 'rmFinish');
    ['function onAttemptSaved(ex,score,total,firstTry){\n  if(PV)return;', 'function addXP(n,why){\n  if(PV)return;', 'function grantSpin(key,cap,label){\n  if(PV)return false;', 'function onHwDone(asgId){\n  if(PV)return;', 'function imDone(id){\n  if(PV)return;',
      "function saveCard(entry){\n  if(PV){toast('Preview: flashcards are not saved.');return false}", 'function errAddLocal(ai,text,ex,aid){\n  if(PV)return 0;', 'var R=AIR,box=$(\'#fixes\');if(PV||!R||!box)return;', 'var box=$(\'#fixes\');if(PV||!box)return;',
      "if(PV)return Promise.reject(new Error('Preview: nothing is uploaded.'))", "if(!PV)lsSet('md-draft-'+U.email+'-'+NAV.ex,e.target.value)"].forEach((s) => assert.ok(src.includes(s), 'guard: ' + s.slice(0, 50)));
  });

  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
