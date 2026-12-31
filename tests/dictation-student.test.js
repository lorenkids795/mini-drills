// Dictation, student screens (index.html, real code, fake DOM): the submitted screen, Practise again (marked on the device,
// nothing sent or saved), the submit box, and an empty submission after the deadline. Run: node tests/dictation-student.test.js
'use strict';
const assert = require('assert'), path = require('path');
const { boot, ROOT } = require('./app-harness.js');
let pass = 0, fail = 0; const out = [];
const P = []; function t(name, fn) { P.push(Promise.resolve().then(fn).then(() => { pass++; out.push('PASS ' + name); }, (e) => { fail++; out.push('FAIL ' + name + ' -> ' + e.message); })); }
const HOOKS = 'seed:function(c,a,at){customDocs=c;asgDocs=a;attemptDocs=at;rebuildCustom()},dlw:function(){return DLW},dlResultHTML:dlResultHTML,dlDraftKey:dlDraftKey,dlKey:dlKey';
const ID = 'c_dl-a', NOW = Date.now(), DAY = 864e5, ME = 's@x.com', SCRIPT = 'I want the red bag and the blue bag.';
const DL = { id: 'dl-a', kind: 'dictation', dlId: 'a', dlVer: 1, dlMode: 'homework', title: 'Dicta', bookId: 'cam14', testId: 't1', part: 1, skill: 'listening', audio: '/api/audio/AAAAAAAAAAAAAAAAAAAAAA' };
const asg = (days) => [{ id: 'A', cls: 'C1', start: NOW - 9 * DAY, due: NOW + days * DAY, ex: [ID] }];
const att = (answered, ago) => ({ id: 'at1', email: ME, ex: ID, kind: 'dictation', asg: 'A', ts: NOW - ago, score: 0, total: 9, answered, required: 1 });
const SUBMITTED = { submitted: true, script: SCRIPT, summary: { pct: 0, passed: false, words: { right: 0, script: 9 } }, result: { empty: true, text: '', script: SCRIPT, pct: 0, passed: false, words: { right: 0, script: 9 } } };
async function app(asgs, atts, reply) {
  const B = boot({ hooks: HOOKS, user: { role: 'student', name: 'S', email: ME, cls: 'C1' } }); B.T.setU({ role: 'student', name: 'S', email: ME, cls: 'C1' });
  B.W.MD_DL = { audioPlayer: () => ({}), compareScript: (await import(require('url').pathToFileURL(path.join(ROOT, 'dictation', 'script.js')).href)).compareScript };
  B.T.seed([DL], asgs, atts || []); B.W.reply = () => ({ status: 200, body: reply }); return B;
}
const open = async (B, extra) => { B.press(Object.assign({ act: 'nav', ex: ID, book: 'cam14', test: 't1', skill: 'listening' }, extra)); await B.flush(); };
const main = (B) => B.el('dlMain').innerHTML;

t('an empty dictation is still readable after the deadline, from the Library and from the homework card (not "Locked")', async () => {
  for (const extra of [{}, { asg: 'A' }]) {
    const B = await app(asg(-1), [att(0, 2 * DAY)], SUBMITTED); await open(B, extra);
    assert.ok(!B.el('libBody').innerHTML.includes('Locked.'), 'not locked'); assert.ok(main(B).includes('✓ Submitted on ') && main(B).includes('You did not write anything.'), main(B).slice(0, 200));
  }
});
t('not submitted and past the deadline: still locked', async () => {
  const B = await app(asg(-1), [], {}); await open(B, { asg: 'A' }); assert.ok(B.el('libBody').innerHTML.includes('Locked.'));
});
t('Practise again: marked on the device, no request, no saved result, the homework draft untouched', async () => {
  const B = await app(asg(2), [att(1, 1000)], SUBMITTED); await open(B); assert.ok(main(B).includes('data-act="dl-practise"'));
  const n = B.W.calls.length, saved = () => JSON.stringify(B.store);
  B.store[B.T.dlKey(B.T.dlw().ex, 'A')] = 'homework draft';
  B.press({ act: 'dl-practise' }); assert.ok(main(B).includes('Practice only. Your mark stays the same.') && main(B).includes('id="dlText"'));
  assert.ok(!main(B).includes(SCRIPT), 'the script is not on the writing screen');
  B.el('dlText').value = 'I want the red bag'; B.input(Object.assign(B.el('dlText'), { id: 'dlText' }));
  assert.strictEqual(B.store[B.T.dlKey(B.T.dlw().ex, 'A', 'dlpr')], 'I want the red bag'); assert.strictEqual(B.store[B.T.dlKey(B.T.dlw().ex, 'A')], 'homework draft');
  const before = saved(); B.press({ act: 'dl-pcheck' }); await B.flush();
  assert.ok(main(B).includes('Words right') && main(B).includes('Write again') && main(B).includes('Back to my result'), main(B).slice(0, 300)); assert.ok(!main(B).includes('✓ Submitted') && !main(B).includes('Error Notebook'));
  assert.strictEqual(saved(), before, 'nothing saved by the check');
  B.press({ act: 'dl-again' }); assert.ok(main(B).includes('id="dlText"'));
  B.press({ act: 'dl-back' }); assert.ok(main(B).includes('✓ Submitted')); assert.strictEqual(B.W.calls.length, n, 'no request at all');
});
t('no Practise again without a script', async () => {
  const B = await app(asg(2), [att(1, 1000)], { submitted: true, summary: { pct: 80, passed: true } }); await open(B); assert.ok(!main(B).includes('dl-practise'));
});
t('the submit box states the word count and warns when under half', async () => {
  const B = await app(asg(2), [], { open: true, words: 9 }); await open(B);
  const box = (text) => { B.el('dlText').value = text; B.press({ act: 'dl-submit' }); const h = B.el('uiDlg').innerHTML; B.cancel(); return h; };
  const few = box('I want the'); assert.ok(few.includes('You wrote 3 of about 9 words. You can submit only once. That is very few: missing words score 0.') && few.includes('Keep writing'), few);
  const enough = box('I want the red bag and'); assert.ok(enough.includes('You wrote 6 of about 9 words.') && !enough.includes('very few'), enough);
});
const done = () => { out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0); }; Promise.all(P).then(done);
