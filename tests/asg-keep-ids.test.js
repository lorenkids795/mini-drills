/* Saving an assignment never drops an exercise id this device does not know (assistant: no Library; teacher: not loaded yet).
   Only the × on its chip removes it. Run: node tests/asg-keep-ids.test.js */
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }
const DAY = 864e5, EX = ['c_zz2', 'l1', 'c_zz1'];
const rec = () => ({ id: 'a9', cls: '7h30', name: 'HW', start: Date.now() - DAY, due: Date.now() + 5 * DAY, type: 'mixed', ex: EX.slice(), ext: [{ id: 'x1', link: 'https://f.example.com/a', src: '', note: '' }] });
const HOOKS = 'openForm:openForm,renderAsg:renderAsg,saveAsg:saveAsg,agSel:agSel,AG:AG,AS:AS,asgState:asgState,allAsgs:allAsgs,setHwa:function(f){hwaApi=f;hwaLoad=function(){}},setDb:function(d){dbh=d},local:function(){return localAsg},get HWA(){return HWA},cls:function(){classList=function(){return ["7h30"]};return "7h30"}';
function start(role) {
  const B = boot({ hooks: HOOKS, user: { role: role, name: 'T', email: 't@x.com', cls: '' } });
  B.T.setU({ role: role, name: 'T', email: 't@x.com' });
  B.role = role; return B;
}
function edit(B, a) {
  if (B.T.HWA && B.role === 'assistant') { B.T.HWA.data = { now: Date.now(), from: Date.now(), classes: ['7h30'], assignments: [], students: [], status: {}, library: [] }; B.T.HWA.view = 'assign'; }
  else { a.cls = B.T.cls(); B.T.AG.cur = a.cls; }
  B.T.openForm(a.cls, a); B.T.renderAsg();
}
const set = (B, id, v) => { B.el(id).value = v; };
// the harness does not fill inputs from innerHTML: copy the form values the way a browser would
function fill(B) { const f = B.T.AG.form; set(B, 'fSd', f.sd); set(B, 'fDd', f.dd); set(B, 'fDt', f.dt); set(B, 'fNm', f.nm); f.ext.forEach((x, i) => { set(B, 'fXl' + i, x.link); set(B, 'fXs' + i, x.src); set(B, 'fXn' + i, x.note); }); }
const html = (B) => B.el(B.role === 'assistant' ? 'v-hwa' : 'v-asg').innerHTML;

(async () => {
  await t('assistant changes only the deadline: the Library part is saved complete and in order', async () => {
    const B = start('assistant'); let sent = null;
    B.T.setHwa((p, body) => { sent = body; return Promise.resolve({}); });
    edit(B, rec()); fill(B);
    const d = new Date(Date.now() + 9 * DAY); set(B, 'fDd', d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
    B.T.saveAsg(); await B.flush();
    assert.ok(sent, 'saved'); assert.strictEqual(sent.rec.ex.join(), EX.join()); assert.strictEqual(sent.rec.type, 'mixed');
  });
  await t('teacher while exercises are not loaded: chips, count, and the same ids written', async () => {
    const B = start('teacher'); let saved = null;
    B.T.setDb({ doc: () => ({ set: (r) => { saved = r; return Promise.resolve(); } }) });
    edit(B, rec()); fill(B);
    assert.strictEqual(B.T.agSel().join(), EX.join());
    assert.strictEqual((html(B).match(/Exercise not available here<button/g) || []).length, 2);
    assert.ok(html(B).includes('3 selected') || B.el('afLibN').textContent === '3 selected');
    B.T.saveAsg(); await B.flush();
    assert.strictEqual(saved.ex.join(), EX.join());
  });
  await t('only the × removes an unknown exercise; an id with markup is escaped', async () => {
    const B = start('teacher'); let saved = null;
    B.T.setDb({ doc: () => ({ set: (r) => { saved = r; return Promise.resolve(); } }) });
    const a = rec(); a.ex.push('"><img>'); edit(B, a); fill(B);
    assert.ok(!html(B).includes('"><img>'));
    B.press({ act: 'pk-rm', id: 'c_zz2' }); B.press({ act: 'pk-rm', id: '"><img>' }); fill(B);
    B.T.saveAsg(); await B.flush();
    assert.strictEqual(saved.ex.join(), 'l1,c_zz1');
  });
  await t('local fallback and status with unknown ids: nothing dropped, nothing breaks', async () => {
    const B = start('teacher'); edit(B, rec()); fill(B); B.T.saveAsg();
    const l = B.T.local().filter((x) => x.id === 'a9')[0]; assert.ok(l, 'saved on this device'); assert.strictEqual(l.ex.join(), EX.join());
    assert.doesNotThrow(() => B.T.asgState(l, 'minhanh@demo.vn'));
  });
  await t('a new assignment starts empty and saves only what was chosen', async () => {
    const B = start('teacher'); B.T.openForm('7h30');
    assert.strictEqual(B.T.agSel().length, 0); B.T.AS.sel.l1 = 1; B.T.AS.sel.r1 = 0;
    assert.strictEqual(B.T.agSel().join(), 'l1');
  });
  if (failed) process.exitCode = 1;
})();
