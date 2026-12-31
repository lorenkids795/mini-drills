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
