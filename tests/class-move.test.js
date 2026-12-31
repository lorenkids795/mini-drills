/* A student moved to another class (31/12/2026): homework of the new class already past its deadline is not missing or locked,
   an open app follows the move without losing work, and CSV import keeps teacher / moves. Run: node tests/class-move.test.js */
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + (e && e.stack || e)); } }
const DAY = 864e5, NOW = Date.now();
const HOOKS = 'asgState:asgState,exCtx:exCtx,hwRows:hwRows,asgOwe:asgOwe,dashSt:dashSt,hwCompCell:hwCompCell,homeworkHTML:homeworkHTML,clsSync:clsSync,saveAttempt:saveAttempt,getU:function(){return U},' +
  'seed:function(r,a){rosterDocs=r;asgDocs=a;LIVE.roster=1},live:function(r){rosterDocs=r;clsSync()},setDb:function(d){dbh=d},bar:function(){return $("#netBar").innerHTML},importCSV:importCSV,locOf:locOf,showTab:showTab,pctx:function(v){PCTX=v}';
const ROW = (o) => Object.assign({ id: 'k@x.com', docId: 'k@x.com', email: 'k@x.com', name: 'K', role: 'student', cls: '15h', course: 'G' }, o);
const ASG = [
  { id: 'old', cls: '15h', start: NOW - 9 * DAY, due: NOW - 2 * DAY, ex: ['l1'] }, // past before the move
  { id: 'open', cls: '15h', start: NOW - DAY, due: NOW + 3 * DAY, ex: ['r1'] },
];
const MOVED = [{ from: '17h', to: '15h', at: NOW - DAY }];
function app(row, role) {
  const B = boot({ hooks: HOOKS, samples: true });
  B.T.seed([row], ASG); B.T.setU(role || { email: 'k@x.com', name: 'K', role: 'student', cls: row.cls, course: 'G' });
  return B;
}

(async () => {
  await t('moved: past work is not missing, not locked, not owed; open work is normal. No moves = as before', () => {
    const B = app(ROW({ moves: MOVED })), old = B.T.asgState(ASG[0], 'k@x.com'), open = B.T.asgState(ASG[1], 'k@x.com');
    assert.ok(old.out && old.st === 'none' && old.n === 0, JSON.stringify([old.st, old.n])); assert.ok(!open.out && open.st === 'pending');
    const C = B.T.exCtx('l1'); assert.ok(!C.lock && !C.ctx, 'free practice');
    assert.ok(!B.T.homeworkHTML().includes('Missing'));
    const P = app(ROW({})); assert.strictEqual(P.T.asgState(ASG[0], 'k@x.com').st, 'missing'); assert.ok(P.T.exCtx('l1').lock); assert.ok(P.T.homeworkHTML().includes('Missing'));
  });
  await t('teacher views: dash mark, matrix words, owed list', () => {
    const T = { email: 't@x.com', name: 'T', role: 'teacher', adm: true };
    const B = app(ROW({ moves: MOVED }), T), r = B.T.hwRows(ASG[0]).rows[0];
    assert.ok(r.out && r.cells.join() === '5' && B.T.dashSt(r, ASG[0]) === 5); assert.ok(B.T.hwCompCell(r).includes('Joined later'));
    const o = B.T.asgOwe(ASG[0]); assert.strictEqual(o.m, 0); assert.strictEqual(o.n, 0);
    const P = app(ROW({}), T); assert.strictEqual(P.T.hwRows(ASG[0]).rows[0].cells.join(), '0'); assert.strictEqual(P.T.asgOwe(ASG[0]).missing.join(), 'K');
  });
  await t('open app: the move is said once, applied in place; first load and course-only changes are silent', () => {
    const B = app(ROW({ cls: '17h' }));
    B.T.live([ROW({ cls: '17h', course: 'H' })]); assert.strictEqual(B.T.getU().course, 'H'); assert.ok(!B.T.bar().includes('You are now'));
    B.T.live([ROW({ moves: MOVED })]); assert.strictEqual(B.T.getU().cls, '15h'); assert.ok(B.T.bar().includes('You are now in') && B.T.bar().includes('role="status"'), B.T.bar());
    B.press({ act: 'cls-ok' }); assert.strictEqual(B.T.bar(), '');
    const F = app(ROW({ cls: '' })); F.T.live([ROW({})]); assert.ok(!F.T.bar().includes('You are now'), 'first load');
  });
  await t('an exercise open while moved: what is sent next counts for the new class’s homework', async () => {
    const B = app(ROW({ cls: '17h' })), writes = [], l = B.T.locOf('r1');
    B.T.seed([ROW({ cls: '17h' })], [{ id: 'a17', cls: '17h', start: NOW - DAY, due: NOW + 3 * DAY, ex: ['r1'] }, { id: 'a15', cls: '15h', start: NOW - DAY, due: NOW + 3 * DAY, ex: ['r1'] }]);
    B.T.setDb({ collection: () => ({ add: (r) => { writes.push(Object.assign({}, r)); return Promise.resolve({ id: 'z' }); } }) });
    B.T.showTab('library'); B.press({ act: 'nav', book: l.book, test: l.test, skill: l.skill, ex: 'r1', asg: 'a17' });
    const send = () => B.T.saveAttempt({ email: 'k@x.com', cls: B.T.getU().cls, ex: 'r1', score: 1, total: 5, ts: NOW });
    await send(); assert.strictEqual(writes[0].asg, 'a17');
    B.T.live([ROW({ moves: MOVED })]); await send(); assert.strictEqual(writes[1].asg, 'a15'); assert.strictEqual(writes[1].cls, '15h');
  });
  await t('a refused attempt is written once more for the new class, as free practice; other errors are not retried', async () => {
    const run = async (cls, code, asg) => {
      const B = app(ROW({ cls: '17h' })), writes = []; let reads = 0; B.T.pctx(asg);
      B.T.setDb({ collection: () => ({ add: (r) => { writes.push(Object.assign({}, r)); return writes.length === 1 ? Promise.reject({ code }) : Promise.resolve({ id: 'z' }); } }),
        doc: () => ({ get: () => { reads++; return Promise.resolve({ exists: true, data: () => ({ cls }) }); } }) });
      const how = await B.T.saveAttempt({ email: 'k@x.com', cls: '17h', ex: 'l1', score: 1, total: 1, ts: NOW });
      return { how, writes, reads };
    };
    const ok = await run('15h', 'permission-denied', 'x'); assert.strictEqual(ok.how, 'db'); assert.strictEqual(ok.writes.length, 2); assert.strictEqual(ok.writes[1].cls, '15h'); assert.strictEqual(ok.writes[1].asg, '');
    for (const [cls, code, asg] of [['17h', 'permission-denied', 'x'], ['15h', 'unavailable', 'x'], ['15h', 'permission-denied', '']]) {
      const r = await run(cls, code, asg); assert.strictEqual(r.writes.length, 1, cls + code + asg); assert.strictEqual(r.how, 'local');
    }
  });
  await t('CSV import merges (teacher, moves, level stay) and sends course only when the column exists', async () => {
    const run = async (csv) => {
      const B = app(ROW({}), { email: 't@x.com', name: 'T', role: 'teacher', adm: true }), sets = [];
      B.T.setDb({ doc: (p) => ({ set: (rec, o) => { sets.push({ p, rec, o }); return Promise.resolve(); }, delete: () => Promise.resolve() }) });
      B.el('csvIn').value = csv; B.T.importCSV(); await B.flush(); return sets.filter((x) => x.p === 'roster/k@x.com')[0];
    };
    const no = await run('name,email,class\nK,k@x.com,15h'); assert.ok(no.o && no.o.merge === true && !('course' in no.rec), JSON.stringify(no));
    const yes = await run('name,email,class,course\nK,k@x.com,15h,G2'); assert.strictEqual(yes.rec.course, 'G2');
  });
  if (failed) process.exitCode = 1;
})();
