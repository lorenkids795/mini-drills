// One dictation in several open assignments, and a lesson that became homework after it was practised (index.html, real code, fake DOM).
// Run: node tests/dictation-ctx.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let pass = 0, fail = 0; const out = [];
const P = []; function t(name, fn) { P.push(Promise.resolve().then(fn).then(() => { pass++; out.push('PASS ' + name); }, (e) => { fail++; out.push('FAIL ' + name + ' -> ' + e.message); })); }
const HOOKS = 'seed:function(c,a,at){customDocs=c;asgDocs=a;attemptDocs=at;rebuildCustom()},exCtx:exCtx,exOf:exOf,nav:function(){return NAV},dlw:function(){return DLW}';
const ID = 'c_dl-a', NOW = Date.now(), DAY = 864e5, ME = 's@x.com';
const DL = { id: 'dl-a', kind: 'dictation', dlId: 'a', dlVer: 1, dlMode: 'homework', title: 'Dicta', bookId: 'cam14', testId: 't1', part: 1, skill: 'listening' };
const asg = (id, days) => ({ id, cls: 'C1', start: NOW - DAY, due: NOW + days * DAY, ex: [ID] });
const sub = (a, ago) => Object.assign({ id: 'at' + ago, email: ME, ex: ID, kind: 'dictation', ts: NOW - ago * 1000, score: 1, total: 2, answered: 1, required: 1 }, a ? { asg: a } : {});
function app(asgs, atts) {
  const B = boot({ hooks: HOOKS, user: { role: 'student', name: 'S', email: ME, cls: 'C1' } }); B.T.setU({ role: 'student', name: 'S', email: ME, cls: 'C1' });
  B.T.seed([DL], asgs, atts || []); B.W.reply = () => ({ status: 200, body: { open: true, words: 3 } }); return B;
}
const bodies = (B) => B.W.calls.filter((c) => /dictation\//.test(c.url)).map((c) => ({ url: c.url, body: JSON.parse(c.opt.body) }));
const open = async (B, extra) => { B.press(Object.assign({ act: 'nav', ex: ID, book: 'cam14', test: 't1', skill: 'listening' }, extra)); await B.flush(); };
const two = [asg('A', 2), asg('B', 5)];

t('from the Library: the assignment still to submit wins over an earlier one already submitted', async () => {
  const B = app(two, [sub('A', 50)]); assert.strictEqual(B.T.exCtx(ID, null).ctx.id, 'B');
  await open(B); assert.deepStrictEqual(bodies(B).map((b) => b.body.asgId), ['B']);
});
t('from the Library: none submitted: nearest deadline; all submitted: the one submitted last, whatever the list order', () => {
  assert.strictEqual(app(two).T.exCtx(ID, null).ctx.id, 'A');
  assert.strictEqual(app(two, [sub('A', 10), sub('B', 500)]).T.exCtx(ID, null).ctx.id, 'A');
  assert.strictEqual(app(two, [sub('A', 500), sub('B', 10)]).T.exCtx(ID, null).ctx.id, 'B');
});
t('from a homework card: that assignment, submitted or not', async () => {
  const B = app(two, [sub('A', 50)]); await open(B, { asg: 'A' }); assert.deepStrictEqual(bodies(B).map((b) => b.body.asgId), ['A']);
});
t('after submitting, a redraw stays on the same assignment (it does not move to the next one)', async () => {
  const B = app(two); await open(B); assert.strictEqual(B.T.nav().asg, 'A');
  B.T.seed([DL], two, [sub('A', 1)]); assert.strictEqual(B.T.exCtx(ID, B.T.nav().asg).ctx.id, 'A');
});
t('other exercise types keep the nearest deadline', () => {
  const B = app([{ id: 'A', cls: 'C1', start: NOW - DAY, due: NOW + 2 * DAY, ex: ['l1'] }, { id: 'B', cls: 'C1', start: NOW - DAY, due: NOW + 5 * DAY, ex: ['l1'] }]);
  assert.strictEqual(B.T.exCtx('l1', null).ctx.id, 'A');
});
t('practised before it became homework, no assignment: no payload call, the "Open it from your homework list" line', async () => {
  const B = app([], [sub('', 50)]); await open(B); assert.strictEqual(bodies(B).length, 0);
  assert.ok(B.el('libBody').innerHTML.includes('This dictation is homework. Open it from your homework list'));
});
t('practised before it became homework, assignment open: that assignment is done, with its asgId', async () => {
  const B = app([asg('A', 2)], [sub('', 50)]); await open(B);
  assert.deepStrictEqual(bodies(B).map((b) => [b.url.split('dictation/')[1], b.body.asgId]), [['payload', 'A']]);
});
t('homework submitted, deadline past: the result of the homework submission is asked for, not of the practice one', async () => {
  const past = [{ id: 'A', cls: 'C1', start: NOW - 9 * DAY, due: NOW - DAY, ex: [ID] }];
  const B = app(past, [sub('A', 2 * 86400), sub('', 3 * 86400)]); await open(B); assert.deepStrictEqual(bodies(B).map((b) => b.body.asgId), ['A']);
});
const done = () => { out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0); }; Promise.all(P).then(done);
