/* Create / assign, batch 1 (31/12/2026, docs/specs/2026-12-31-create-assign-logic.md): L1 the assistant sees the Library, L3 a Dictation
   slot is never replaced, L19 no Add bar for Dictation, U3 no "Replace" right after adding, L5 + L18 delete / remove in Library.
   Run: node tests/assign-flow.test.js */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { boot, ROOT } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + (e && e.stack || e)); } }
const DAY = 864e5, NOW = Date.now();
const HOOKS = 'get CP(){return CP},checkJSON:checkJSON,addExercise:addExercise,get localCustom(){return localCustom},renderAddTop:renderAddTop,cpSlotInfo:cpSlotInfo,exOf:exOf,openForm:openForm,pickIds:pickIds,' +
  'setHwa:function(f){hwaApi=f},hwaLoad:hwaLoad,useText:useText,showTab:showTab,seed:function(e,a){customDocs=e;asgDocs=a;rebuildCustom()},docs:function(){return customDocs},setDb:function(d){dbh=d}';
const WS = (title) => JSON.stringify({ title, skill: 'writing', prompt: 'Some people think X. Discuss.', minWords: 250 });
const DL = { id: 'dl-a', kind: 'dictation', dlId: 'a', dlVer: 1, dlMode: 'homework', title: 'Dicta', bookId: 'cam14', testId: 't1', part: 1, skill: 'listening' };
const LS = { id: 'zz', skill: 'writing', kind: 'writing', title: 'Essay', bookId: 'cam14', testId: 't1', part: 1, prompt: 'p' };
const ASG = (ex) => ({ id: 'a1', cls: '15h', name: '', start: NOW - DAY, due: NOW + 3 * DAY, ex });
const ADM = { email: 't@x.com', name: 'T', role: 'teacher', adm: true };

(async () => {
  await t('L1: the assistant’s Library comes from hwa/data, so picking and saving works', async () => {
    const B = boot({ hooks: HOOKS, user: { role: 'assistant', name: 'A', email: 'as@x.com' } }); B.T.setU({ role: 'assistant', name: 'A', email: 'as@x.com' });
    B.T.setHwa(() => Promise.resolve({ now: NOW, from: NOW, classes: ['15h'], assignments: [], students: [], status: {}, library: [{ id: 'zz', title: 'Essay', skill: 'writing', bookId: 'cam14', testId: 't1', cat: '', part: 1, kind: 'writing', dlMode: '' }, { id: 'dl-a', title: 'Dicta', skill: 'listening', bookId: 'cam14', testId: 't1', part: 1, kind: 'dictation', dlMode: 'practice' }] }));
    B.T.hwaLoad(); await B.flush();
    assert.strictEqual(B.T.exOf('c_zz').title, 'Essay'); assert.ok(B.T.exOf('c_dl-a').kind === 'dictation' && B.T.exOf('c_dl-a').dl.homework === false);
  });
  await t('L3: a slot holding a Dictation lesson cannot be replaced and says what to do', () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.T.seed([DL], []); B.T.CP.skill = 'listening'; B.T.CP.book = 'cam14'; B.T.CP.test = 't1'; B.T.CP.slot = 1;
    const o = B.T.cpSlotInfo(); assert.ok(o.dl && !o.ok);
    assert.ok(/o\.dl\?'Remove the Dictation lesson from Library first\.'/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
  });
  await t('L19: Dictation mode draws no Add bar and adds nothing', () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.press({ act: 'cp-skill', v: 'writing' }); B.T.CP.slot = 1; B.T.checkJSON(WS('One'));
    B.T.CP.skill = 'listening'; B.T.CP.ltype = 'dl'; B.T.renderAddTop(); assert.strictEqual(B.el('cpAddTop').innerHTML, ''); assert.strictEqual(B.el('cpRes').innerHTML, '');
    B.T.addExercise(); assert.strictEqual(B.T.localCustom.length, 0);
  });
  await t('U3: right after adding there is no "Replace"; an Extra practice lesson is not added twice', () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.press({ act: 'cp-skill', v: 'writing' }); B.T.CP.slot = 1; B.T.checkJSON(WS('One')); B.T.addExercise();
    assert.strictEqual(B.T.CP.slot, null); assert.ok(!B.el('cpAddTop').innerHTML.includes('Replace') && !B.el('cpRes').innerHTML.includes('Replace'));
    B.T.addExercise(); assert.strictEqual(B.T.localCustom.length, 1);
  });
  await t('L18: a Dictation entry has no edit / delete in Library, only the admin’s way to Create', () => {
    const B = boot({ hooks: HOOKS }); B.T.setU(ADM); B.T.seed([DL, LS], []); B.T.showTab('library');
    B.press({ act: 'lx', l: 'book', v: 'cam14' }); B.press({ act: 'lx', l: 'test', v: 't1' }); B.press({ act: 'lx', l: 'skill', v: 'listening' });
    const h = B.el('libBody').innerHTML; assert.ok(h.includes('data-act="ex-dl"'), h.slice(0, 400)); assert.ok(!h.includes('data-ex="c_dl-a" type="button" aria-label="Edit') && !/data-act="ex-del" data-ex="c_dl-a"/.test(h));
    B.press({ act: 'ex-del', ex: 'c_dl-a' }); B.press({ act: 'ex-del', ex: 'c_dl-a' }); assert.strictEqual(B.T.docs().length, 2);
  });
  await t('L5: deleting an assigned exercise names the class and needs the held confirm; an unassigned one is as before', () => {
    const run = (asg) => { const B = boot({ hooks: HOOKS }); B.T.setU(ADM); B.T.seed([LS], asg); B.T.showTab('library'); B.press({ act: 'ex-del', ex: 'c_zz' }); return B; };
    let B = run([ASG(['c_zz'])]); const box = B.el('uiDlg').innerHTML; assert.ok(B.asking() && box.includes('open homework for') && box.includes('15h') && box.includes('(due '), box); assert.strictEqual(B.T.docs().length, 1); B.cancel(); assert.strictEqual(B.T.docs().length, 1);
    B = run([]); assert.strictEqual(B.asking(), ''); B.press({ act: 'ex-del', ex: 'c_zz' }); assert.strictEqual(B.T.docs().length, 0);
  });
  await t('Dictation labels: Add to / Remove from Library; removing runs a dry run first', () => {
    const ui = fs.readFileSync(path.join(ROOT, 'dictation/ui.js'), 'utf8');
    assert.ok(ui.includes('btn("Add to Library"') && ui.includes('btn("Remove from Library"') && !/btn\("(Publish|Unpublish)"/.test(ui));
    assert.ok(ui.includes('op: "unpublish", lid: L.lid, dry: true') && ui.includes('hold: live.length ? 2000'));
  });
  if (failed) process.exitCode = 1;
})();

/* ---------- batch 2 (L6–L11, labels) ---------- */
(async () => {
  const H2 = HOOKS + ',saveAsg:saveAsg,AG:AG,AS:AS,renderAsg:renderAsg,treeHTML:treeHTML,xids:pickIds,hwdone:function(d){hwdoneDocs=d},local:function(){return localAsg},setAsg:function(a){localAsg=a},cls:function(){classList=function(){return ["15h"]}},aud:function(a){CP.aud=a},renderAudBox:renderAudBox';
  const EX = (id) => ({ id: 'e1', cls: '15h', name: 'HW', start: NOW - DAY, due: NOW + 9 * DAY, ex: ['l1', 'r1'], ext: [{ id: 'x1', link: 'https://a.example.com', src: '', note: '' }, { id: 'x2', link: 'https://b.example.com', src: '', note: '' }] });
  const inDay = (n) => { const d = new Date(NOW + n * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const app = (asg) => { const B = boot({ hooks: H2, samples: true }); B.T.setU(ADM); B.T.cls(); B.T.setAsg(asg || []); return B; };
  const edit = (B) => { B.T.AG.cur = '15h'; B.T.openForm('15h', B.T.local()[0]); B.T.renderAsg(); fill(B); };
  const fill = (B) => { const f = B.T.AG.form; B.el('fSd').value = f.sd; B.el('fDd').value = f.dd; B.el('fDt').value = f.dt; B.el('fNm').value = f.nm; f.ext.forEach((x, i) => { B.el('fXl' + i).value = x.link; B.el('fXs' + i).value = x.src; B.el('fXn' + i).value = x.note; }); };
  const save = (B) => B.press({ act: 'save-asg' });

  await t('L6: a new task never takes the number of one that has a screenshot', () => {
    const B = app([Object.assign(EX(), { ext: [{ id: 'x1', link: 'https://a.example.com', src: '', note: '' }] })]);
    B.T.hwdone([{ asgId: 'e1', email: 'a@x.com', shots: { x2: { id: 'a'.repeat(22), url: '/api/image/' + 'a'.repeat(22), ts: NOW } } }]);
    edit(B); assert.strictEqual(B.T.AG.form.nid, 3);
  });
  await t('L7: a harmful change is asked about first; an unchanged save is not', () => {
    let B = app([EX()]); edit(B); save(B); assert.strictEqual(B.asking(), '', 'nothing changed');
    B = app([EX()]); edit(B); B.el('fDd').value = inDay(2); B.press({ act: 'pk-rm', id: 'r1' }); fill(B); B.el('fDd').value = inDay(2); save(B);
    assert.strictEqual(B.asking(), 'Save these changes?'); const box = B.el('uiDlg').innerHTML; assert.ok(box.includes('deadline is earlier') && box.includes('1 exercise removed'), box);
    assert.strictEqual(B.T.local()[0].ex.length, 2, 'not saved yet');
  });
  await t('L9: the same exercise in another open homework of the class is said', () => {
    const B = app([EX()]); B.T.AG.cur = '15h'; B.T.openForm('15h'); B.T.renderAsg(); B.T.AS.sel.l1 = 1; fill(B); save(B);
    assert.strictEqual(B.asking(), 'Assign it again?'); assert.ok(B.el('uiDlg').innerHTML.includes('counts for one of them only')); assert.strictEqual(B.T.local().length, 1);
  });
  await t('L8: Delete assignment says what happens, needs the held confirm, and keeps students’ work', () => {
    const B = app([EX()]); edit(B); assert.ok(B.el('v-asg').innerHTML.includes('data-act="asg-del"'));
    B.press({ act: 'asg-del' }); const box = B.el('uiDlg').innerHTML; assert.ok(/are kept, but no longer count as homework/.test(box) && box.includes('data-hold="2000"'), box);
    B.cancel(); assert.strictEqual(B.T.local().length, 1); B.press({ act: 'asg-del' }); B.ok(); assert.strictEqual(B.T.local().length, 0);
  });
  await t('L10: replacing or editing an assigned exercise names the class (held)', () => {
    const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(src.includes("if(use.length)rq.hold=2000;") && src.includes("title:'Save changes to “'"));
  });
  await t('L11 + L13: the used recording is dropped after Add; a changed script or audio unticks "checked"', () => {
    const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), ui = fs.readFileSync(path.join(ROOT, 'dictation/ui.js'), 'utf8');
    assert.ok(src.includes("rec.audio===CP.aud.url){CP.aud=null;lsSet('md-craud','');recReset('cr_aud');renderAudBox()}"));
    assert.strictEqual(ui.split('checked.checked = false; /*').length - 1, 2);
  });
  await t('labels: Practice only is shown locked; New assignment / Choose exercises / Try an answer; built-ins have no dead buttons', () => {
    const B = app(); B.T.seed([Object.assign({}, DL, { dlMode: 'practice' })], []); B.T.AG.cur = '15h'; B.T.openForm('15h'); B.T.AS.pk = { book: 'cam14', test: 't1', skill: 'listening' };
    const h = B.T.treeHTML(); assert.ok(/data-ck="c_dl-a" disabled/.test(h) && h.includes('Practice only'), h.slice(0, 500));
    assert.ok(!B.T.xids().some((g) => g.ids.includes('c_dl-a')), 'select all never takes it');
    const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), ui = fs.readFileSync(path.join(ROOT, 'dictation/ui.js'), 'utf8');
    assert.ok(!src.includes('>Create assignment</button>') && !src.includes("'Add exercises'") && ui.includes('btn("Try an answer"') && ui.includes('"Add to Library" + (slot ? " · " + slot.label : "")') && !src.includes('it cannot be edited or deleted"\'):'));
    B.T.showTab('library'); B.press({ act: 'lx', l: 'book', v: 'cam14' }); B.press({ act: 'lx', l: 'test', v: 't1' }); B.press({ act: 'lx', l: 'skill', v: 'listening' });
    assert.ok(B.el('libBody').innerHTML.includes('>Built-in</small>'));
  });
  if (failed) process.exitCode = 1;
})();

/* ---------- batch 3: the new assign screen (What, Who, When) ---------- */
(async () => {
  const H3 = HOOKS + ',saveAsg:saveAsg,AG:AG,AS:AS,renderAsg:renderAsg,formHTML:formHTML,treeHTML:treeHTML,pkLock:pkLock,pickedHTML:pickedHTML,libBtn:asgBtn,local:function(){return localAsg},setAsg:function(a){localAsg=a},' +
    'cls:function(){classList=function(){return ["15h","17h"]};clsStatus=function(){return "active"}}';
  const EX = [LS, { id: 'na', skill: 'listening', title: 'Silent', bookId: 'cam14', testId: 't1', part: 2, qs: [], material: 'x' }, { id: 'au', skill: 'listening', title: 'Loud', bookId: 'cam14', testId: 't1', part: 3, qs: [], audio: 'https://a.example.com/x.mp3' }];
  const app = (asg) => { const B = boot({ hooks: H3 }); B.T.setU(ADM); B.T.cls(); B.T.seed(EX, []); B.T.setAsg(asg || []); return B; };
  const fill = (B) => { const f = B.T.AG.form; B.el('fSd').value = f.sd; B.el('fDd').value = f.dd; B.el('fDt').value = f.dt; B.el('fNm').value = f.nm; f.ext.forEach((x, i) => { B.el('fXl' + i).value = x.link; B.el('fXs' + i).value = x.src; B.el('fXn' + i).value = x.note; }); };
  const open = (B) => { B.T.AG.cur = '15h'; B.press({ act: 'asg-new', cls: '15h' }); fill(B); };

  await t('one class: the saved record has exactly the same fields and values as before', () => {
    const B = app(); open(B); B.T.AS.sel = { c_zz: 1 }; B.press({ act: 'ax-add' }); fill(B); B.el('fXl0').value = 'https://f.example.com/1'; B.el('fXs0').value = ' Form '; B.el('fXn0').value = 'Do it'; B.el('fNm').value = ' Week 1 ';
    B.el('fSd').value = '2027-11-01'; B.el('fDd').value = '2027-11-07'; B.press({ act: 'save-asg' });
    const L = B.T.local(); assert.strictEqual(L.length, 1); const r = JSON.parse(JSON.stringify(L[0]));
    assert.ok(/^15h_\d+$/.test(r.id) && r.ts > 0); delete r.id; delete r.ts;
    assert.deepStrictEqual(r, { cls: '15h', name: 'Week 1', start: new Date(2027, 10, 1).getTime(), due: new Date(2027, 10, 7, 22, 0).getTime(), ex: ['c_zz'], ext: [{ id: 'x1', link: 'https://f.example.com/1', src: 'Form', note: 'Do it' }], type: 'mixed', link: 'https://f.example.com/1', src: 'Form', note: 'Do it' });
    assert.ok(B.el('v-asg').innerHTML.includes('Assigned to 15h') && !B.el('v-asg').innerHTML.includes('data-act="asg-new"'), 'result screen, nothing behind it');
    B.press({ act: 'af-done' }); assert.ok(!B.T.AG.done && B.el('v-asg').innerHTML.includes('data-act="asg-new"'));
  });
  await t('two classes: one record each; a failure names both and the retry saves only the missing one, under the same id', async () => {
    const B = app(); const got = []; let fail = true;
    B.T.setDb({ doc: (p) => ({ set: (r) => { got.push([p, r.cls]); return fail && r.cls === '17h' ? Promise.reject(new Error('x')) : Promise.resolve(); } }) });
    open(B); B.T.AS.sel = { c_zz: 1 }; B.press({ act: 'af-cls', v: '17h' }); assert.strictEqual(B.T.AG.form.classes.join(), '15h,17h'); fill(B);
    B.press({ act: 'save-asg' }); await B.flush();
    assert.strictEqual(got.length, 2); assert.ok(B.el('asgMsg').textContent.includes('Saved for 15h. Could not save for 17h.'), B.el('asgMsg').textContent);
    assert.ok(B.T.AG.form && B.T.AG.form.saved.join() === '15h');
    fail = false; fill(B); B.press({ act: 'save-asg' }); await B.flush();
    assert.strictEqual(got.length, 3); assert.strictEqual(got[2][0], got[1][0], 'same document'); assert.ok(!B.T.AG.form && B.T.AG.done.classes.join() === '15h,17h');
  });
  await t('leaving asks only when something was filled in; choosing a class counts', () => {
    const B = app(); open(B); B.press({ act: 'asg-cancel' }); assert.ok(!B.asking() && !B.T.AG.form);
    open(B); B.press({ act: 'af-cls', v: '17h' }); fill(B); B.press({ act: 'asg-cancel' }); assert.strictEqual(B.asking(), 'Discard this assignment?');
  });
  await t('Listening without a recording is locked with the reason, in the picker and in the Library', () => {
    const B = app(); open(B); assert.strictEqual(B.T.pkLock('c_na'), 'No recording'); assert.strictEqual(B.T.pkLock('c_au'), '');
    const h = B.T.treeHTML(); assert.ok(/data-ck="c_na" disabled/.test(h) && h.includes('>No recording<'));
    assert.ok(/data-ex="c_na"[^>]* disabled/.test(B.T.libBtn('c_na', B.T.exOf('c_na'))) && !/ disabled/.test(B.T.libBtn('c_au', B.T.exOf('c_au'))));
  });
  await t('"Assign" in the Library opens the screen with that exercise chosen; "Assign again" copies exercises and tasks with new dates', () => {
    let B = app(); B.press({ act: 'asg-from', ex: 'c_zz' });
    assert.ok(B.T.AG.form && Object.keys(B.T.AS.sel).join() === 'c_zz' && B.T.AG.form.from === 'library' && B.el('v-asg').innerHTML.includes('Back to Library'));
    B = app([{ id: 'old', cls: '17h', name: 'HW', start: NOW - 30 * DAY, due: NOW - 20 * DAY, ex: ['c_zz'], ext: [{ id: 'x1', link: 'https://a.example.com', src: '', note: '' }] }]);
    B.press({ act: 'asg-again', id: 'old' }); const f = B.T.AG.form; assert.ok(f && f.id === null && f.classes.join() === '17h' && f.ext.length === 1 && Object.keys(B.T.AS.sel).join() === 'c_zz');
    fill(B); B.press({ act: 'save-asg' }); if (B.asking()) B.ok(); assert.strictEqual(B.T.local().length, 2);
  });
  await t('assistant: hasAudio from hwa/data is kept, so a Listening lesson can be given', async () => {
    const B = boot({ hooks: H3, user: { role: 'assistant', name: 'A', email: 'as@x.com' } }); B.T.setU({ role: 'assistant', name: 'A', email: 'as@x.com' });
    B.T.setHwa(() => Promise.resolve({ now: NOW, from: NOW, classes: ['15h'], assignments: [], students: [], status: {}, library: [{ id: 'au', title: 'Loud', skill: 'listening', bookId: 'cam14', testId: 't1', part: 1, hasAudio: true }, { id: 'na', title: 'Silent', skill: 'listening', bookId: 'cam14', testId: 't1', part: 2, hasAudio: false }] }));
    B.T.hwaLoad(); await B.flush(); assert.strictEqual(B.T.pkLock('c_au'), ''); assert.strictEqual(B.T.pkLock('c_na'), 'No recording');
  });
  if (failed) process.exitCode = 1;
})();

(async () => {
  await t('assistant: the same screen, its own classes only; two classes send two saves and end on the result', async () => {
    const B = boot({ hooks: HOOKS + ',renderHwa:renderHwa,HWA:HWA,AG:AG,AS:AS', user: { role: 'assistant', name: 'A', email: 'as@x.com' } });
    B.T.setU({ role: 'assistant', name: 'A', email: 'as@x.com' }); B.T.seed([LS], []);
    const sent = []; B.T.setHwa((p, body) => { if (p === 'hwa/asg') { sent.push(body); return Promise.resolve({}); } return Promise.resolve({ now: NOW, from: NOW, classes: ['15h', '17h'], assignments: [], students: [], status: {}, library: [] }); });
    B.T.hwaLoad(); await B.flush(); B.T.HWA.view = 'assign'; B.T.renderHwa(); B.el('hwaNewCls').value = '15h'; B.press({ act: 'hwa-new' });
    let h = B.el('v-hwa').innerHTML; assert.ok(h.includes('>Assign to 1 class<') && h.includes('data-v="17h"') && !h.includes('hwa-asgs') && !h.includes('id="hwaNewCls"'), h.slice(0, 300));
    const f = B.T.AG.form; B.el('fSd').value = f.sd; B.el('fDd').value = f.dd; B.el('fDt').value = f.dt; B.el('fNm').value = ''; B.T.AS.sel = { c_zz: 1 }; B.press({ act: 'af-cls', v: '17h' }); B.press({ act: 'save-asg' }); await B.flush();
    assert.strictEqual(sent.map((x) => x.op + ':' + x.rec.cls).join(), 'save:15h,save:17h'); assert.notStrictEqual(sent[0].id, sent[1].id);
    assert.ok(B.el('v-hwa').innerHTML.includes('Assigned to 15h and 17h'), B.el('v-hwa').innerHTML.slice(0, 300));
  });
  if (failed) process.exitCode = 1;
})();

/* ---------- E6 (exercises not here yet) and editing a late assignment ---------- */
(async () => {
  const H6 = HOOKS + ',renderAsg:renderAsg,AG:AG,AS:AS,LIVE:LIVE,dbon:function(){DBON=true},local:function(){return localAsg},setAsg:function(a){localAsg=a},cls:function(){classList=function(){return ["15h"]}}';
  const fill = (B) => { const f = B.T.AG.form; B.el('fSd').value = f.sd; B.el('fDd').value = f.dd; B.el('fDt').value = f.dt; B.el('fNm').value = f.nm; f.ext.forEach((x, i) => { B.el('fXl' + i).value = x.link; B.el('fXs' + i).value = x.src; B.el('fXn' + i).value = x.note; }); };
  await t('E6: while the exercises load (or failed) the form says so and nothing is saved', () => {
    const B = boot({ hooks: H6 }); B.T.setU(ADM); B.T.cls(); B.T.seed([LS], []); B.T.dbon(); B.T.AG.cur = '15h';
    B.press({ act: 'asg-new', cls: '15h' }); fill(B); let h = B.el('v-asg').innerHTML;
    assert.ok(h.includes('Loading the exercises…') && !h.includes('id="pkList"') && /data-act="save-asg"[^>]*aria-disabled="true"/.test(h));
    B.T.AS.sel = { c_zz: 1 }; B.press({ act: 'save-asg' }); assert.strictEqual(B.el('asgMsg').textContent, 'Wait until the exercises have loaded.'); assert.ok(B.T.AG.form);
    B.T.LIVE.exercises = -1; B.T.renderAsg(); h = B.el('v-asg').innerHTML; assert.ok(h.includes('Could not load the exercises') && h.includes('data-act="ux-reload"'));
    B.T.LIVE.exercises = 1; fill(B); B.T.renderAsg(); assert.ok(B.el('v-asg').innerHTML.includes('id="pkList"'));
  });
  await t('a late assignment can be renamed and its task note changed: same times, no question', () => {
    const B = boot({ hooks: H6 }); B.T.setU(ADM); B.T.cls(); B.T.seed([LS], []);
    const old = { id: 'late', cls: '15h', name: 'Old', start: NOW - 20 * DAY, due: NOW - 10 * DAY + 12345, ex: ['c_zz'], ext: [{ id: 'x1', link: 'https://a.example.com', src: '', note: 'a' }] };
    B.T.setAsg([old]); B.T.AG.cur = '15h'; B.press({ act: 'asg-edit', id: 'late' }); fill(B); B.el('fNm').value = 'New name'; B.el('fXn0').value = 'b'; B.press({ act: 'save-asg' });
    assert.strictEqual(B.asking(), ''); const r = B.T.local()[0]; assert.ok(r.name === 'New name' && r.ext[0].note === 'b' && r.due === old.due && r.start === old.start, B.el('asgMsg').textContent);
  });
  if (failed) process.exitCode = 1;
})();

(async () => {
  await t('a homework with an impossible date is left out; the others still draw; old weekStart records stay', () => {
    const B = boot({ hooks: HOOKS + ',allAsgs:allAsgs,renderAsg:renderAsg,AG:AG,setAsg:function(a){asgDocs=a},cls:function(){classList=function(){return ["15h"]}}' }); B.T.setU(ADM); B.T.cls();
    const ok = { id: 'ok', cls: '15h', name: 'Good', start: NOW - DAY, due: NOW + DAY, ex: ['l1'] };
    const bad = [{ start: NaN }, { due: Infinity }, { due: 9e15 }, { start: '2026-01-01' }, { due: null }, { start: undefined }].map((x, i) => Object.assign({}, ok, { id: 'b' + i, name: 'Bad' }, x));
    B.T.setAsg(bad.concat([ok, { id: 'wk', cls: '15h', weekStart: '2026-01-05', ex: ['l1'] }, { id: 'wkbad', cls: '15h', weekStart: 7, ex: [] }]));
    assert.strictEqual(B.T.allAsgs().map((a) => a.id).join(), 'ok,wk');
    B.T.AG.cur = '15h'; B.T.renderAsg(); const h = B.el('v-asg').innerHTML; assert.ok(h.includes('Good') && !h.includes('>Bad<'));
  });
  if (failed) process.exitCode = 1;
})();

(async () => {
  await t('two classes, the same repeat: each class is named, the closing sentence is said once', () => {
    const B = boot({ hooks: HOOKS + ',AS:AS,setAsg:function(a){localAsg=a},cls:function(){classList=function(){return ["15h","17h"]};clsStatus=function(){return "active"}}' }); B.T.setU(ADM); B.T.cls(); B.T.seed([LS], []);
    B.T.setAsg(['15h', '17h'].map((c) => ({ id: 'o' + c, cls: c, name: 'Old', start: NOW - DAY, due: NOW + 9 * DAY, ex: ['c_zz'] })));
    B.press({ act: 'asg-new', cls: '15h' }); const f = B.T; B.press({ act: 'af-cls', v: '17h' }); f.AS.sel = { c_zz: 1 };
    const d = new Date(NOW + 5 * DAY), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    B.el('fSd').value = iso; B.el('fDd').value = iso; B.el('fDt').value = '22:00'; B.el('fNm').value = ''; B.press({ act: 'save-asg' });
    const box = B.el('uiDlg').innerHTML; assert.strictEqual(B.asking(), 'Assign it again?', box);
    assert.ok(box.includes('15h: ') && box.includes('17h: ')); assert.strictEqual(box.split('Work on it counts for one of them only.').length, 2); assert.ok(!/h: Work on it/.test(box));
  });
  if (failed) process.exitCode = 1;
})();
