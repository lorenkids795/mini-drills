// The bell in index.html: when it counts, what it writes, who sees what, and that a notification never throws work away.
// node tests/notifications-ui.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');

const H = 36e5, D = 864e5, NOW = Date.now();
const STU = { name: 'Minh Anh', email: 's@x.com', role: 'student', cls: '7h30' };
const TEA = { name: 'Lan', email: 't@x.com', role: 'teacher', adm: false };
const ADM = { name: 'Admin', email: 'a@x.com', role: 'teacher', adm: true };
const KEYS = ['roster', 'exercises', 'asg', 'hwdone', 'passes', 'att', 'subs', 'cls', 'cards', 'redeems', 'config', 'profiles'];
const asg = (id, cls, o) => Object.assign({ id: id + '_' + (NOW - 3 * D), docId: id, cls, name: 'Week ' + id, start: NOW - 3 * D, due: NOW + 3 * D, ex: ['r1'], ext: [], ts: NOW - 3 * D }, o);
const roster = [
  { email: 's@x.com', name: 'Minh Anh', role: 'student', cls: '7h30', teacher: 'Lan' },
  { email: 'b@x.com', name: 'Binh', role: 'student', cls: '17h', teacher: 'Hoa' },
  { email: 'test@x.com', name: 'Tester', role: 'student', cls: '7h30', teacher: 'Lan', tester: true },
];
const sub = (id, email, cls) => ({ id, email, student: email, cls, ex: 'w1', kind: 'submission', text: 'words', ts: NOW - H, score: 0, total: 0, items: [] });

function world(user, data, live) {
  const B = boot({ user, hooks: 'ev:function(x){return eval(x)}' });
  const { W, T, el } = B;
  W.writes = []; W.data = Object.assign({ roster, asg: [], att: [], cards: [], passes: [] }, data);
  W.db = { doc: (p) => ({ set: (rec) => { W.writes.push([p, JSON.parse(JSON.stringify(rec))]); return Promise.resolve(); }, update: () => Promise.resolve() }), collection: () => ({ add: () => Promise.resolve() }) };
  W.LIVEKEYS = live || KEYS;
  const attr = {};
  const bell = el('bellBtn'); bell.setAttribute = (k, v) => { attr[k] = String(v); }; bell.querySelector = () => el('bellBadge');
  W.document.body.insertAdjacentHTML = (p, h) => { el('holder').innerHTML += h; };
  T.setU(Object.assign({ cls: '' }, user));
  T.ev('dbh=window.db;DBON=true;LIVE={};window.LIVEKEYS.forEach(function(k){LIVE[k]=1});rosterDocs=window.data.roster;asgDocs=window.data.asg;ATT.live=window.data.att;attemptDocs=window.data.att;cardDocs=window.data.cards;passDocs=window.data.passes;redDocs=window.data.redeems||[]');
  return Object.assign(B, { attr, run: () => T.ev('ntfRun()'), NTF: () => T.ev('NTF'), label: () => attr['aria-label'], open: () => B.press({ act: 'ntf-open' }), panel: () => el('ntfBox').innerHTML });
}
const marks = (w) => w.W.writes.filter((x) => x[0].indexOf('cards/') === 0);

let n = 0;
const test = (name, f) => { f(); n++; };

test('nothing is computed or written until every needed collection has arrived', () => {
  KEYS.slice(0, 6).concat('cards').forEach((k) => {
    const w = world(STU, { asg: [asg('1', '7h30', { due: NOW - H })] }, KEYS.filter((x) => x !== k));
    w.run();
    assert.ok(!w.NTF().count, k);
    assert.strictEqual(marks(w).length, k === 'cards' ? 0 : 1, k + ': only the "from now" mark, and only once the saved one could have arrived');
    if (k !== 'cards') assert.strictEqual(w.NTF().items, null, k + ': no "Missed" from half loaded data');
  });
});

test('student: first use counts 0 and writes once; later news counts, opening writes once', () => {
  const w = world(STU, { asg: [asg('1', '7h30'), asg('2', '17h')] });
  w.run();
  assert.strictEqual(w.label(), 'Notifications');
  assert.strictEqual(marks(w).length, 1);
  const rec = marks(w)[0][1];
  assert.strictEqual(marks(w)[0][0], 'cards/s-x-com_ntf');
  assert.strictEqual([rec.email, rec.kind, rec.word, rec.box, rec.rev, rec.due].join(), 's@x.com,ntf,,0,0,4102444800000');
  assert.strictEqual(w.NTF().items.length, 1, 'only this class');
  w.run(); w.run();
  assert.strictEqual(marks(w).length, 1, 'a snapshot never writes');

  // an older mark: the assignment is new to this reader
  w.W.data.cards.push({ id: 's-x-com_ntf', email: 's@x.com', kind: 'ntf', from: NOW - 30 * D, seen: {}, off: {}, ts: NOW });
  w.NTF().mem = null; delete w.store['md-ntf:s@x.com'];
  w.run();
  assert.strictEqual(w.label(), 'Notifications, 1 new');
  w.open();
  assert.strictEqual(w.label(), 'Notifications');
  assert.strictEqual(marks(w).length, 2);
  assert.ok(/class="ntfm new"[\s\S]*ntfnew">New/.test(w.panel()));
  w.run();
  assert.ok(w.panel().indexOf('ntfnew">New') > 0, 'New stays until the panel is closed');
  w.press({ act: 'ntf-close', _in: ['#ntfBox'] });
  w.el('holder').innerHTML = ''; w.open();
  assert.ok(w.panel().indexOf('ntfnew">New') < 0);
  assert.strictEqual(marks(w).length, 2, 'nothing new = no write');
});

test('a server copy that has seen it (another device) brings the number to 0 without a write', () => {
  const w = world(STU, { asg: [asg('1', '7h30')], cards: [{ email: 's@x.com', kind: 'ntf', from: NOW - 30 * D, seen: {}, off: {}, ts: 1 }] });
  w.run(); assert.strictEqual(w.NTF().count, 1);
  const id = w.NTF().items[0].id;
  w.T.ev('cardDocs=[{email:"s@x.com",kind:"ntf",from:' + (NOW - 30 * D) + ',seen:{"' + id + '":' + NOW + '},off:{},ts:2}]');
  w.run(); assert.strictEqual(w.NTF().count, 0); assert.strictEqual(marks(w).length, 0);
});

test('the mark is never a flashcard', () => {
  const w = world(STU, { cards: [{ email: 's@x.com', kind: 'ntf', word: '', due: 4102444800000 }, { email: 's@x.com', word: 'cat', due: 1, id: 'c1' }] });
  assert.strictEqual(w.T.ev('cardList("s@x.com").length'), 1);
  assert.strictEqual(html.split('cardDocs,localCards)').length, 2, 'one place reads the cards');
});

test('names are escaped', () => {
  const w = world(STU, { asg: [asg('1', '7h30', { name: '<img src=x onerror=1>' })] });
  w.run(); w.open();
  assert.ok(w.panel().indexOf('<img') < 0 && w.panel().indexOf('&lt;img') >= 0);
});

test('another account starts clean', () => {
  const w = world(STU, { asg: [asg('1', '7h30')] });
  w.run(); w.open();
  w.T.ev('dropDrafts()');
  assert.strictEqual([w.NTF().items, w.NTF().mem, w.NTF().count, w.NTF().open].join(), ',,,false');
  w.T.setU(Object.assign({}, roster[1]));
  w.run();
  assert.strictEqual(w.NTF().items.length, 0);
  assert.strictEqual(marks(w).pop()[0], 'cards/b-x-com_ntf');
});

test('teacher: own class only, no tester work; admin: the centre in one line', () => {
  const data = { att: [sub('a', 's@x.com', '7h30'), sub('b', 'b@x.com', '17h'), sub('c', 'test@x.com', '7h30')], asg: [asg('1', '7h30', { due: NOW - H }), asg('2', '17h', { due: NOW - H })] };
  const t = world(TEA, data); t.run();
  assert.deepStrictEqual(t.NTF().items.map((i) => i.id).filter((i) => /^mk:/.test(i)).join(), 'mk:7h30');
  assert.strictEqual(t.NTF().items.filter((i) => i.id === 'mk:7h30')[0].title.replace(/^.*: /, ''), '1 to mark');
  assert.strictEqual(t.NTF().items.filter((i) => /^asg_/.test(i.type)).map((i) => i.open.cls).join(), '7h30');
  assert.ok(/: 1 of 1 did not finish$/.test(t.NTF().items.filter((i) => i.type === 'asg_over')[0].title));
  const a = world(ADM, data); a.run();
  assert.strictEqual(a.NTF().items.filter((i) => i.id === 'mk:all')[0].title, '2 submissions to mark');
  assert.strictEqual(a.NTF().items.filter((i) => i.type === 'asg_over')[0].title, '2 students did not finish');
  a.open();
  assert.ok(a.panel().indexOf('data-act="ntf-prefs"') > 0);
  a.press({ act: 'ntf-prefs', _in: ['#ntfBox'] });
  assert.strictEqual((a.panel().match(/role="switch"/g) || []).length, 4);
  assert.ok(a.panel().indexOf('Late passes') < 0, 'admin gets no late pass lines, so no switch for them');
  a.press({ act: 'ntf-set', v: 'marking', _in: ['#ntfBox'] });
  assert.strictEqual(marks(a).pop()[1].off.marking, 1);
  assert.ok(/aria-checked="false"/.test(a.panel()));
});

test('a switched-off kind leaves the panel; switched on again it comes back as already seen', () => {
  const w = world(ADM, { att: [sub('a', 's@x.com', '7h30')], cards: [{ email: 'a@x.com', kind: 'ntf', from: NOW - 30 * D, seen: {}, off: { marking: 1 }, ts: 1 }] });
  w.run(); w.open();
  assert.ok(w.panel().indexOf('to mark') < 0);
  assert.strictEqual(w.label(), 'Notifications');
  w.press({ act: 'ntf-prefs', _in: ['#ntfBox'] });
  w.press({ act: 'ntf-set', v: 'marking', _in: ['#ntfBox'] });
  assert.strictEqual(w.label(), 'Notifications', 'no jump in the number');
  assert.strictEqual(w.NTF().items.filter((i) => i.id === 'mk:all').length, 1);
  assert.ok(marks(w).pop()[1].seen['mk:all'] > 0);
  w.press({ act: 'ntf-prefs', v: 'list', _in: ['#ntfBox'] });
  assert.ok(w.panel().indexOf('1 submission to mark') > 0 && w.panel().indexOf('ntfnew">New') < 0);
});

test('Homework Assistant: its own screen data only, nothing on Firestore', () => {
  const w = world({ name: 'HWA', email: 'h@x.com', role: 'assistant' }, {});
  w.W.data.hwa = { now: NOW, assignments: [asg('1', '7h30', { due: NOW - H })], status: {} };
  w.W.data.hwa.status[w.W.data.hwa.assignments[0].id] = { k1: { st: 'missing', done: 0, n: 1 }, k2: { st: 'done', done: 1, n: 1 } };
  const calls = w.W.calls.length;
  w.T.ev('HWA.data=window.data.hwa');
  w.run(); w.open();
  assert.ok(/1 of 2 did not finish/.test(w.panel()));
  assert.ok(w.panel().indexOf('ntf-prefs') < 0, 'no settings');
  assert.strictEqual(w.W.writes.length, 0);
  assert.strictEqual(w.W.calls.length, calls, 'no extra /api/hwa/data');
  assert.ok(w.store['md-ntf:h@x.com']);
});

test('loading, error and empty states', () => {
  const load = world(STU, {}, KEYS.filter((k) => k !== 'att'));
  load.run(); load.open(); assert.ok(load.panel().indexOf('ux-skel') > 0);
  const bad = world(STU, {}, KEYS.filter((k) => k !== 'att'));
  bad.T.ev('LIVE.att=-1'); bad.run(); bad.open(); assert.ok(bad.panel().indexOf('Could not load notifications') > 0);
  const none = world(STU, {});
  none.run(); none.open(); assert.ok(none.panel().indexOf('No notifications yet') > 0 && none.panel().indexOf('new homework show up here') > 0);
});

test('opening from a notification: same question as the quick search, and the screen it names', () => {
  const w = world(STU, { asg: [asg('1', '7h30')] });
  w.run();
  const id = w.NTF().items[0].id;
  w.T.ev('recUnsaved=function(){return true}');
  w.press({ act: 'ntf-go', id, go: '1' });
  assert.strictEqual(w.asking(), 'Leave without saving the recording?');
  w.T.ev('recUnsaved=function(){return false};TAB="cards"');
  w.cancel();
  assert.strictEqual(w.T.ev('TAB'), 'cards', 'Stay = stay');
  w.press({ act: 'ntf-go', id, go: '1' });
  assert.strictEqual(w.T.ev('TAB'), 'library');
  // the teacher with a half filled assignment form is asked before another class replaces it
  const t = world(ADM, { roster: roster.concat({ email: 'n@x.com', name: 'New', role: 'student', cls: '17h', self: true, ts: NOW - H }) });
  t.run();
  assert.ok(t.NTF().items.some((i) => i.id === 'jn:all'));
  t.T.ev('agDirty=function(){return true}');
  t.press({ act: 'ntf-go', id: 'jn:all', go: '1' });
  assert.strictEqual(t.asking(), 'Discard this assignment?');
});

test('wiring: delivered time, one data-act each, bell hidden when signed out, flashcard filter', () => {
  assert.ok(html.includes("update({done:true,doneTs:Date.now()})"));
  assert.ok(/id="bellBtn" data-act="ntf-open"[^>]* hidden>/.test(html));
  assert.ok(html.includes('#themeBtn .thsw{view-transition-name:thsw}'));
  assert.ok(html.includes('md-ntf.js?v='));
});

test('the bell shakes only when the number grows, and not during an exercise', () => {
  const w = world(STU, { asg: [asg('1', '7h30')], cards: [{ email: 's@x.com', kind: 'ntf', from: NOW - 30 * D, seen: {}, off: {}, ts: 1 }] });
  const got = []; w.el('bellBtn').classList = { add: (c) => got.push(c), remove() {}, toggle() {}, contains: () => false };
  w.run(); assert.strictEqual(got.length, 0, 'first count of the visit');
  w.T.ev('uxBusy=function(){return false};asgDocs.push(' + JSON.stringify(asg('2', '7h30')) + ')');
  w.run(); w.run(); assert.strictEqual(got.join(), 'ring');
  w.T.ev('uxBusy=function(){return true};asgDocs.push(' + JSON.stringify(asg('3', '7h30')) + ')');
  w.run(); assert.strictEqual(got.join(), 'ring'); assert.strictEqual(w.label(), 'Notifications, 3 new');
});

test('quick search: the exercise editor is asked about only when text changed and would be lost', () => {
  const edit = (w, changed) => w.T.ev('XED={id:"x",data:{title:"A"},orig:JSON.stringify({title:"A"})};' + (changed ? 'XED.data.title="B";' : '') + 'TAB="library"');
  const go = (w, d) => w.press(Object.assign({ _in: ['#cmdGo'] }, d));
  let w = world(ADM, {}); edit(w, false); go(w, { act: 'nav' }); assert.strictEqual(w.asking(), '', 'nothing changed');
  w = world(ADM, {}); edit(w, true); go(w, { act: 'tab', tab: 'dash' }); assert.strictEqual(w.asking(), '', 'the exercise is still there');
  assert.strictEqual(w.T.ev('!!XED'), true);
  w = world(ADM, {}); edit(w, true); go(w, { act: 'tab', tab: 'library' }); assert.strictEqual(w.asking(), 'Discard your changes to this exercise?');
  w = world(ADM, {}); edit(w, true); w.T.ev('recUnsaved=function(){return true}'); go(w, { act: 'nav' });
  assert.strictEqual(w.asking(), 'Leave without saving the recording?');
  assert.ok(w.el('uiDlg').innerHTML.indexOf('exercise you are editing are lost too') > 0);
});

console.log('notifications-ui: ' + n + ' tests OK');
{
  // marked work opens the version that was marked, not the newest one
  const old = { id: 'v1', email: 's@x.com', cls: '7h30', ex: 'w1', kind: 'submission', text: 'first', ts: NOW - 2 * D, score: 0, total: 0, items: [], overallComment: 'ok', grade: { ts: NOW - H, overall: 6 } };
  const w = world(STU, { att: [old, Object.assign({}, old, { id: 'v2', text: 'second', ts: NOW - D, overallComment: '', grade: undefined })] });
  w.run();
  w.T.ev('locOf=function(){return {book:"cam14",test:"t1",skill:"writing"}}');
  w.press({ act: 'ntf-go', id: 'gr:v1', go: '1' });
  assert.strictEqual(w.T.ev('WVER&&WVER.id'), 'v1');

  // signed up by themself after a deadline: nothing about that homework, and the teacher does not count them for it
  const late = roster.map((r) => (r.email === 's@x.com' ? Object.assign({}, r, { self: true, ts: NOW - H }) : r));
  const past = [asg('1', '7h30', { due: NOW - 2 * H })];
  const s = world(STU, { roster: late, asg: past }); s.run(); assert.strictEqual(s.NTF().items.filter((i) => /^hw_/.test(i.type)).length, 0);
  const t = world(TEA, { roster: late, asg: past }); t.run(); assert.strictEqual(t.NTF().items.filter((i) => i.type === 'asg_over').length, 0);
  const t2 = world(TEA, { asg: past }); t2.run(); assert.strictEqual(t2.NTF().items.filter((i) => i.type === 'asg_over').length, 1);

  // the minute tick waits for the next moment a line can change
  const k = world(STU, { asg: [asg('1', '7h30')] }); k.run();
  assert.ok(k.NTF().next > Date.now() && k.NTF().next <= Date.now() + H + 1000);
  assert.ok(html.includes('setInterval(ntfTick,60000)') && html.includes("redDocs=toDocs(s,'redeems');ntfSoon();"));
  console.log('notifications-ui: marked version, late sign-up, minute tick OK');
}
