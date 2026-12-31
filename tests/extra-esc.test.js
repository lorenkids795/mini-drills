/* Stored text and numbers are escaped or converted before they reach the page; keys and ids keep the expected shape.
   Real app code (tests/app-harness.js). Run: node tests/extra-esc.test.js */
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'xLibHTML:xLibHTML,treeHTML:treeHTML,renderXSlot:renderXSlot,crumbs:crumbs,locOf:locOf,xKey:xKey,get CP(){return CP},setAS:function(p){AS.pk=p},setNav:function(n){NAV=n},setLibx:function(x){LIBX=x},' +
  'exFromDoc:exFromDoc,gapInput:gapInput,wordsHTML:wordsHTML,rubHTML:rubHTML,gLabel:gLabel,actionsHTML:actionsHTML,' +
  'spEff:spEff,spSEff:spSEff,spSvHTML:spSvHTML,spRubricHTML:spRubricHTML,spInit:spInit,' +
  'renderDash:renderDash,setAtt:function(a){attemptDocs=a},setRoster:function(r){rosterDocs=r},' +
  'setCustom:function(d){localCustom=d;rebuildCustom()}';
const NAME = 'A & B "c" \'d\' <em>e</em>', SHOWN = 'A &amp; B &quot;c&quot; &#39;d&#39; &lt;em&gt;e&lt;/em&gt;', MARK = 'k_a"b\'<em>';
const doc = (id, testId, cat) => ({ id, bookId: 'xtra', testId, cat, part: 1, skill: 'reading', title: 'Title ' + id, material: 'x', qs: [] });

function screens(role) {
  const B = boot({ hooks: HOOKS, user: role === 'student' ? { name: 'An', email: 'an@x.com', role, cls: '7h30' } : undefined });
  B.T.setCustom([doc('a', 'k_a-b', NAME), doc('b', MARK, NAME), doc('c', 'k_plain', 'Grammar & Vocabulary')]);
  B.T.setLibx({ book: 'xtra', test: 'k_a-b', skill: 'reading' });
  const out = [B.T.xLibHTML({}, role === 'student')];
  B.T.setAS({ book: 'xtra', test: 'all', skill: 'all' }); out.push(B.T.treeHTML());
  B.T.setNav({ book: 'xtra', test: 'k_a-b', skill: 'reading', ex: null }); B.T.crumbs(); out.push(B.el('crumbs').innerHTML);
  if (role !== 'student') { B.T.CP.book = 'xtra'; B.T.CP.test = 'k_a-b'; B.el('cpTests'); B.el('cpSlots'); B.T.renderXSlot(); out.push(B.el('cpTests').innerHTML + B.el('cpSlots').innerHTML); }
  return { B, out };
}

['student', 'teacher'].forEach((role) => t(role + ': category names are escaped everywhere, ordinary names read as typed', () => {
  const { out } = screens(role);
  out.forEach((h, i) => {
    assert.ok(h.includes(SHOWN), 'screen ' + i + ': ' + h.slice(0, 300));
    assert.ok(!h.includes('<em>') && !h.includes('k_a"') && !h.includes('&amp;amp;'), 'screen ' + i);
  });
  assert.ok(out[0].includes('Grammar &amp; Vocabulary'));
}));
t('a test key of another shape is not used; keys made by the app are', () => {
  const { B } = screens('teacher');
  assert.strictEqual(B.T.locOf('c_b').test, '');
  ['Grammar', 'Exam tips 2', 'Từ vựng — chủ đề', 'x'.repeat(60), 'a'.repeat(39) + ' b'].forEach((n) => {
    const k = B.T.xKey(n); B.T.setCustom([doc('k', k, n)]); assert.strictEqual(B.T.locOf('c_k').test, k, n);
  });
  ['t1', 't4'].forEach((k) => { B.T.setCustom([Object.assign(doc('k', k, ''), { bookId: 'cam14' })]); assert.strictEqual(B.T.locOf('c_k').test, k); });
});

t('question ids, saved scores and marks come out in the expected form', () => {
  const { B } = screens('teacher'), T = B.T;
  const ids = T.exFromDoc({ id: 'q', kind: 'list', skill: 'reading', qs: [{ id: 'q1' }, { id: 'g0' }, { id: 'a"b' }] }).qs.map((q) => q.id);
  assert.strictEqual(ids.join(), 'q1,g0,x3');
  assert.ok(T.gapInput({ id: 'a"b', ans: ['x'] }).includes('data-id="a&quot;b"'));
  const w = T.wordsHTML('one two', { 0: 2, 1: '"><em>' });
  assert.ok(w.includes('class="w m2"') && !w.includes('<em>'));
  assert.ok(!T.rubHTML('TA', 0, { scores: ['"><em>'] }, 9, 0.5).includes('<em>'));
  assert.ok(!T.gLabel({ overall: '<em>', max: '<em>' }).includes('<em>'));
});
t('late pass and turn-in buttons escape the homework id', () => {
  const { B } = screens('student');
  const h = B.T.actionsHTML({ a: { id: 'a"<em>', due: Date.now() + 864e5 }, over: false, pr: { d: 1, t: 1 } });
  assert.ok(h.includes('data-asg="a&quot;&lt;em&gt;"') && !h.includes('<em>'));
});
t('a stored word count is always shown as a number', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!src.includes('(a.words||') && src.split('(+a.words||wordCount(').length === 4);
});

t('stored values are shown as text, valid speaking scores read as before', () => {
  const { B } = screens('teacher'), T = B.T;
  const bad = T.spInit({ rubric: { override: { f: '<em>' } }, stars: { manual: { f: '<em>' } } }), good = T.spInit({ rubric: { override: { f: 7 } }, stars: { manual: { f: '8' } } });
  const G = { f: [], l: [], g: [], p: [] };
  assert.strictEqual(T.spEff(good, 'f'), 7);
  assert.strictEqual(T.spSEff(good, G, 'f'), 8);
  assert.strictEqual(T.spSEff(bad, G, 'f'), null);
  assert.ok(!(T.spSvHTML('stars', bad, G) + T.spSvHTML('rubric', bad, G) + T.spRubricHTML(bad)).includes('<em>'));
});

t('the dashboard still draws when a stored attempt has no item list', () => {
  const { B } = screens('teacher'), at = (id, items) => ({ id, email: 'an@x.com', student: 'An', cls: 'A1', course: 'IELTS', ex: 'l1', score: 5, total: 10, items, ts: Date.now() });
  B.T.setRoster([{ email: 'an@x.com', name: 'An', cls: 'A1', course: 'IELTS', role: 'student' }]);
  B.T.setAtt([at('a', undefined), at('b', 'x'), at('c', [null]), at('d', [{ i: 'q1', ok: 1 }])]);
  B.T.renderDash();
  assert.ok(B.el('v-dash').innerHTML.includes('4 attempts'));
});

if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
console.log('All extra-esc tests passed');
