// Saved records with an unexpected field type: every tab of every role is still drawn and the other records still show.
// node tests/records.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');

const H = 36e5, D = 864e5, NOW = Date.now();
const USERS = {
  teacher: { name: 'Lan', email: 't@x.com', role: 'teacher', adm: false },
  admin: { name: 'Admin', email: 'a@x.com', role: 'teacher', adm: true },
  student: { name: 'An', email: 's@x.com', role: 'student', cls: '7h' },
};
const roster = [
  { email: 's@x.com', name: 'An', role: 'student', cls: '7h', teacher: 'Lan' },
  { email: 'b@x.com', name: 'Binh Good', role: 'student', cls: '7h', teacher: 'Lan' },
];
const stamp = (t) => ({ toMillis: () => t });
const asg = { id: 'w_' + (NOW - 3 * D), docId: 'w_' + (NOW - 3 * D), cls: '7h', name: 'Week good', start: NOW - 3 * D, due: NOW + D / 2, ex: ['r1', 'w1'], ext: [{ id: 'x1', link: 'https://e.com', src: 'S', note: 'n' }], ts: NOW - 3 * D };
const good = (email) => ({
  attempts: { email, student: email, course: 'F', cls: '7h', ex: 'w1', kind: 'submission', text: 'some words', notes: '', asg: asg.id, score: 0, total: 0, items: [{ i: 1, ok: 1 }], ts: NOW - H, sts: stamp(NOW - H) },
  hwdone: { email, asgId: asg.id, ts: NOW - H, updatedAt: NOW - H, status: 'submitted', done: true, shots: { x1: { url: 'https://e.com/a.png', ts: NOW - H } } },
  passes: { email, asgId: asg.id, kind: 'day', month: '2027-01', ts: NOW - H },
  passq: { email, asgId: asg.id, kind: 'day', month: '2027-01', ts: NOW - H },
  redeems: { email, name: 'Name ' + email, cls: '7h', kind: 'voucher', label: 'Gift of ' + email, code: '', note: '', ts: NOW - H, done: false },
  cards: { email, word: 'word-' + email, data: { en: 'x', vi: 'y', syn: [], ant: [] }, box: 0, rev: 0, due: NOW - H, last: NOW - D },
  errors: { email, student: email, cls: '7h', original: 'orig ' + email, corrected: 'fixed', category: 'Grammar', explanation: 'why', explanation_vi: '', type: 'grammar', context: 'ctx', practice: [], attemptId: 'a', ex: 'w1', exTitle: 'W', box: 1, due: NOW - H, reviews: 0, lapses: 0, mastered: false, createdAt: NOW - D, lastPractice: 0 },
  profiles: { email, xp: 100, xpLife: 100, xpAt: NOW, streak: 2, best: 3, last: '2027-01-01', freezes: 0, spins: 0, peek: 0, earn: {}, awarded: {}, days: {}, exdone: {}, inv: [], seasons: [], title: '', notify: false, season: '' },
});
const VAR = { attempts: 'ATT.live', hwdone: 'hwdoneDocs', passes: 'passDocs', redeems: 'redDocs', cards: 'cardDocs', errors: 'errorDocs', profiles: 'profDocs' };
const ODD = { object: { toString: 1, valueOf: 1 }, array: [{ toString: 1, valueOf: 1 }], nothing: null, huge: 1e300, plain: 5, text: 'zzz' };

// one app per role, reused: only the collections are replaced, through the same reader the live listeners use
function world(role) {
  const B = boot({ user: USERS[role], hooks: 'ev:function(x){return eval(x)}' });
  const { W, T, el } = B;
  W.document.body.insertAdjacentHTML = (p, h) => { el('holder').innerHTML += h; };
  W.data = { roster, asg: [asg] };
  T.setU(Object.assign({ cls: '' }, USERS[role]));
  T.ev('DBON=true;["roster","exercises","asg","hwdone","passes","att","subs","cls","cards","redeems","config","profiles","errors","codes","wins"].forEach(function(k){LIVE[k]=1});rosterDocs=window.data.roster;asgDocs=window.data.asg');
  return Object.assign(B, { role });
}
function load(w, recs) {
  w.W.recs = recs;
  w.T.ev('Object.keys(window.recs).forEach(function(col){window.out=window.recs[col].map(function(r,i){return docRec({id:r.__id||col+i,data:function(){var o={},k;for(k in r)if(k!=="__id")o[k]=r[k];return o}},col)});' +
    Object.keys(VAR).map((c) => 'if(col==="' + c + '")' + VAR[c] + '=window.out;').join('') + '});attemptDocs=ATT.live;localProf={}');
}
function draw(w, what) {
  const tabs = w.T.ev('tabsFor().map(function(x){return x[0]})').concat(w.role === 'student' ? ['books', 'set'] : []);
  tabs.forEach((tab) => {
    try { w.T.showTab(tab); w.T.ev('liveDraw()'); } catch (e) { throw new Error(what + ' / ' + w.role + ' / ' + tab + ': ' + e.stack.split('\n').slice(0, 4).join(' | ')); }
  });
  try { w.T.ev('NTF.items=null;ntfRun()'); } catch (e) { throw new Error(what + ' / ' + w.role + ' / bell: ' + e.message); }
  assert.ok(w.T.ev('!!NTF.items'), what + ' / ' + w.role + ': the bell still has its list');
}
const snapshot = (w) => { Object.keys(w.el).length; return tabsHtml(w); };
function tabsHtml(w) {
  const seen = [];
  const tabs = w.T.ev('tabsFor().map(function(x){return x[0]})');
  tabs.forEach((tab) => { w.T.showTab(tab); ['v-lib', 'libBody', 'v-cards', 'v-errors', 'v-ranks', 'v-dash', 'v-asg', 'v-mark', 'v-prize', 'v-bag'].forEach((id) => seen.push(w.el(id).innerHTML)); });
  return seen.join('\n');
}

let n = 0;
const worlds = Object.keys(USERS).map(world);
const base = () => { const out = {}; Object.keys(good('s@x.com')).forEach((c) => { if (VAR[c]) out[c] = [good('s@x.com')[c], good('b@x.com')[c]]; }); return out; };

// well-formed records come through exactly as they were, the very same nested objects included
{
  const w = worlds[1];
  Object.keys(good('s@x.com')).forEach((col) => {
    const r = Object.assign({ unknownField: { deep: [1, 'two', null] } }, good('s@x.com')[col]);
    const before = JSON.stringify(r), sts = r.sts, items = r.items;
    w.W.one = r; w.W.col = col;
    const out = w.T.ev('safeRec(window.col,window.one)');
    assert.strictEqual(JSON.stringify(out), before, col);
    assert.strictEqual(out.sts, sts, col + ': Timestamp kept'); assert.strictEqual(out.items, items, col + ': list kept');
    n++;
  });
}
worlds.forEach((w) => { load(w, base()); draw(w, 'well-formed'); });

Object.keys(good('s@x.com')).forEach((col) => {
  Object.keys(good('s@x.com')[col]).forEach((field) => {
    Object.keys(ODD).forEach((kind) => {
      worlds.forEach((w) => {
        const recs = base(), target = VAR[col] ? col : null;
        if (!target) { w.W.one = Object.assign({}, good('s@x.com')[col], { [field]: ODD[kind] }); w.W.col = col; w.T.ev('safeRec(window.col,window.one)'); return; }
        const bad = Object.assign({}, good('s@x.com')[col], { [field]: JSON.parse(JSON.stringify(ODD[kind])) });
        recs[col] = [bad, good('b@x.com')[col]];
        load(w, recs);
        draw(w, col + '.' + field + ' = ' + kind);
        n++;
      });
    });
  });
});

// the other records are still on the page
{
  const t = worlds[1];
  const recs = base(); recs.redeems[0] = Object.assign({}, recs.redeems[0], { label: ODD.object, ts: ODD.object });
  recs.attempts[0] = Object.assign({}, recs.attempts[0], { ts: ODD.object, student: ODD.object });
  load(t, recs);
  t.T.showTab('prize'); assert.ok(t.el('v-prize').innerHTML.indexOf('Gift of b@x.com') >= 0, 'prizes');
  t.T.showTab('mark'); assert.ok(t.el('v-mark').innerHTML.indexOf('Binh Good') >= 0, 'marking');
  n++;
}
console.log('records: ' + n + ' checks OK');
