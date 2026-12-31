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
  'docRec:docRec,attMerge:attMerge,doneMap:doneMap,spNum:spNum,bagItemHTML:bagItemHTML,bagAct:bagAct,setAttLive:function(a){ATT.live=a},get attemptDocs(){return attemptDocs},' +
  'mkOpen:mkOpen,renderSubmittedWriting:renderSubmittedWriting,renderSubmittedSpeaking:renderSubmittedSpeaking,exOf:exOf,get MK(){return MK},' +
  'liveDraw:liveDraw,renderMark:renderMark,setLive:function(l){LIVE=l;DBON=true},setTab:function(t){TAB=t},' +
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

t('a blank saved score means no score', () => {
  const { B } = screens('teacher'), T = B.T, G = { f: [], l: [], g: [], p: [] };
  ['', '  ', null, undefined, 'x', [], false].forEach((v) => assert.strictEqual(T.spNum(v), null, String(v)));
  assert.strictEqual(T.spNum(0), 0); assert.strictEqual(T.spNum('6.5'), 6.5);
  const S = T.spInit({ scores: ['', '', '', ''], rubric: { override: { f: '' } }, stars: { manual: { f: '' } } });
  assert.strictEqual(T.spEff(S, 'f'), null); assert.strictEqual(T.spSEff(S, G, 'f'), null);
  assert.ok(!/Band <\/option>/.test(T.spRubricHTML(S)));
  assert.ok(T.rubHTML('TA', 0, { scores: [''] }, 9, 0.5).includes('data-unset'));
});
t('the document id is the record id; attempts and minimum words have one shape', () => {
  const { B } = screens('teacher'), T = B.T;
  const r = T.docRec({ id: 'real', data: () => ({ id: 'other', docId: 'other', n: 1 }) });
  assert.strictEqual([r.id, r.docId, r.n].join(), 'real,real,1');
  T.setAttLive([{ id: 'z', email: 'an@x.com', ex: 'l1', items: 'x', score: '<em>', total: '<em>', ts: 1 }]); T.attMerge();
  const a = T.attemptDocs[0]; assert.strictEqual([a.items.length, a.score, a.total].join(), '0,0,0');
  assert.strictEqual(T.exFromDoc({ id: 'w', kind: 'writing', skill: 'writing', minWords: '<em>' }).minWords, 150);
  assert.strictEqual(T.exFromDoc({ id: 'w', kind: 'writing', skill: 'writing', minWords: '200' }).minWords, 200);
});
t('inventory ids and tiers from a profile are shown as text', () => {
  const { B } = screens('student'), it = { id: 'a"<em>', kind: 'title', text: 'T', tier: '"<em>' };
  const h = B.T.bagItemHTML(it, B.T.bagAct(it, {}));
  assert.ok(h.includes('data-id="a&quot;&lt;em&gt;"') && !h.includes('<em>') && !h.includes('undefined'));
});

t('a valid stored attempt, old or new, is not changed; null and missing stay', () => {
  const { B } = screens('teacher'), T = B.T;
  const list = [
    { id: 'n', email: 'an@x.com', ex: 'l1', score: 3, total: 5, answered: 5, required: 5, items: [{ i: 'q1', ok: 1 }], ts: 6 },
    { id: 'o', email: 'an@x.com', ex: 'l1', score: 3, total: 5, ts: 5 },
    { id: 'w', email: 'an@x.com', ex: 'w1', score: 0, total: 0, items: [], kind: 'submission', text: 'a', ts: 4 },
    { id: 'u', email: 'an@x.com', ex: 'w1', score: null, total: null, items: null, kind: 'submission', ts: 3 },
    { id: 'm', email: 'an@x.com', ex: 'w1', kind: 'submission', ts: 2 }
  ], before = JSON.stringify(list);
  T.setAttLive(list); T.attMerge();
  assert.strictEqual(JSON.stringify(T.attemptDocs), before);
  const d = T.doneMap('an@x.com');
  assert.ok(!/null|NaN|undefined/.test([d.l1.best, d.l1.total, d.w1.best, d.w1.total].join('|')));
});

const EXW = { id: 'w', bookId: 'xtra', testId: 'k_w', skill: 'writing', kind: 'writing', title: 'W', prompt: 'p' }, EXS = { id: 's', bookId: 'xtra', testId: 'k_w', skill: 'speaking', kind: 'speaking', title: 'S', part1: ['q'] };
const sub = (id, ex, o) => Object.assign({ id, email: 'an@x.com', student: 'An', cls: 'A1', course: 'IELTS', ex, kind: 'submission', score: 0, total: 0, items: [], text: 'one two three', ts: 5 }, o);
function marking() {
  const x = screens('teacher'); x.B.T.setCustom([EXW, EXS]);
  x.B.T.setRoster([{ email: 'an@x.com', name: 'An', cls: 'A1', course: 'IELTS', role: 'student' }]);
  return x.B;
}
t('the marking box and the result page open for a record with values of the wrong type', () => {
  const odd = [{ ex: { toString: 1 } }, { ex: 7 }, { audio: 'x', link: '' }, { audio: [null, 'x', { id: 'r1', part: 'Part 1' }] }, { annotations: 'x' }, { annotations: {} }, { fixes: 'x' }, { fixes: [null, 1] }];
  ['c_w', 'c_s'].forEach((ex) => odd.forEach((o, i) => {
    const B = marking(), T = B.T, label = ex + ' ' + i + ' ' + Object.keys(o)[0];
    T.setAttLive([sub('m' + i, ex, o)]); T.attMerge();
    assert.doesNotThrow(() => T.mkOpen('m' + i), label);
    const a = T.attemptDocs[0], page = ex === 'c_w' ? T.renderSubmittedWriting : T.renderSubmittedSpeaking;
    B.el('libBody');
    assert.doesNotThrow(() => page(T.exOf(ex), '', '', a, '', [a]), label);
  }));
});
t('a valid writing or speaking submission passes through unchanged and opens', () => {
  const list = [
    sub('w1', 'c_w', { annotations: [{ start: 0, end: 3, quote: 'one', type: 'cc', comment: 'c' }], fixes: [{ from: 'two', to: '2' }], overallComment: 'ok' }),
    sub('s1', 'c_s', { audio: [{ part: 'Part 1', id: 'r1', url: 'https://x.test/a', dur: 4, type: 'audio/webm' }], link: '' }),
    sub('s2', 'c_s', { audio: null, annotations: null, fixes: [], ex: 'c_s' })
  ], before = JSON.stringify(list), B = marking(), T = B.T;
  T.setAttLive(list.slice()); T.attMerge();
  assert.strictEqual(JSON.stringify(T.attemptDocs), before);
  list.forEach((a) => { T.mkOpen(a.id); assert.strictEqual(T.MK.sel, a.id); });
});

t('the marking box waits for the exercises, and says removed only once they are loaded', () => {
  const B = marking(), T = B.T, box = () => B.el('v-mark').innerHTML;
  T.setCustom([]); T.setAttLive([sub('w9', 'c_w', {})]); T.attMerge(); T.setTab('mark');
  T.setLive({ roster: 1, att: 1, subs: 1 }); T.mkOpen('w9');
  assert.ok(/Loading…/.test(box()) && !/removed|Removed exercise · /.test(box().split('id="mkModal"')[1]));
  T.setLive({ roster: 1, att: 1, subs: 1, exercises: -1 }); T.liveDraw();
  assert.ok(/Could not load your data/.test(box()) && !/This exercise was removed/.test(box()));
  T.setLive({ roster: 1, att: 1, subs: 1, exercises: 1 }); T.setCustom([EXW]); T.liveDraw();
  assert.ok(box().includes('id="wcAns"') && /data-act="save-grade"/.test(box()));
  T.setCustom([]); T.mkOpen('w9');
  assert.ok(/This exercise was removed/.test(box()));
});

t('the marking list says Loading while the exercises load, then shows the title', () => {
  const B = marking(), T = B.T, box = () => B.el('v-mark').innerHTML;
  T.setCustom([]); T.setAttLive([sub('w8', 'c_w', {})]); T.attMerge(); T.setTab('mark'); T.MK.cls = 'all'; T.MK.f = 'all';
  T.setLive({ roster: 1, att: 1, subs: 1 }); T.renderMark();
  assert.ok(/class="mt">Loading…/.test(box()) && !/Removed exercise/.test(box()));
  T.setLive({ roster: 1, att: 1, subs: 1, exercises: 1 }); T.setCustom([EXW]); T.liveDraw();
  assert.ok(/class="mt">W</.test(box()));
  T.setCustom([]); T.renderMark();
  assert.ok(/class="mt">Removed exercise/.test(box()));
});

if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
console.log('All extra-esc tests passed');
