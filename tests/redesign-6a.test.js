/* Redesign batch 6a: the other student screens (Flashcards, Error Notebook, Leaderboard, Settings, prizes, sign-in).
   Real app script (tests/app-harness.js). Run: node tests/redesign-6a.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'renderCards:renderCards,renderErrors:renderErrors,renderRanks:renderRanks,renderSettings:renderSettings,renderBag:renderBag,renderWheel:renderWheel,myProf:myProf,setCards:function(c){localCards=c},' +
  'setErr:function(e){localErr=e},get EN(){return EN},setRoster:function(r){rosterDocs=r},SPIN_XP:SPIN_XP';
const STUDENT = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const student = (extra) => boot(Object.assign({ hooks: HOOKS, user: STUDENT }, extra));
const CSS = html.slice(html.indexOf('<style'), html.lastIndexOf('</style>'));
const has = (s) => assert.ok(CSS.includes(s), 'missing CSS: ' + s);
const DAY = 864e5, now = Date.now();
const card = (o) => Object.assign({ id: 'c1', email: 'an@x.com', word: 'borrow', box: 2, due: now + 3 * DAY - 1000, data: { en: 'take for a while' } }, o);
const err = (o) => Object.assign({ id: 'e1', email: 'an@x.com', type: 'Verb Tense', category: 'grammar', from: 'is write', to: 'wrote', why: 'x', box: 1, due: now - DAY, sentence: 'I is write', ts: now - DAY }, o);

t('Flashcards: numbers are not boxes; every card says n/3; nothing due says when the next one comes', () => {
  const B = student(); B.T.setCards([card(), card({ id: 'c2', word: 'lend', box: 7, due: now + 5 * DAY })]); B.T.renderCards();
  const h = B.el('v-cards').innerHTML;
  assert.ok(h.includes('<span class="cdots" aria-hidden="true">') && h.includes('<span class="mono"> 2/3</span>') && h.includes('<span class="mono"> 3/3</span>'), h.slice(-900));
  assert.ok(h.includes('<span class="saved">Next review: in 3 days</span>') && /data-act="rv-start" type="button" disabled>Review due cards \(0\)/.test(h));
  B.T.setCards([card({ due: now + 1000 })]); B.T.renderCards(); assert.ok(B.el('v-cards').innerHTML.includes('Next review: ' + (new Date(Date.now() + 1000).getDate() === new Date().getDate() ? 'later today' : 'tomorrow')));
  B.T.setCards([card({ due: now - 1000 })]); B.T.renderCards(); assert.ok(B.el('v-cards').innerHTML.includes('Reviews come back after 1 day'));
  B.T.setCards([]); B.T.renderCards(); assert.ok(B.el('v-cards').innerHTML.includes('<div class="state"><h3>No cards yet</h3>'));
  has('.cstats{display:flex;flex-wrap:wrap;gap:var(--sp-3) var(--sp-6);'); has('.cstats div{display:flex;flex-direction:column}'); assert.ok(!/\.cstats div[,{][^}]*background/.test(CSS));
  has('.cdots i{width:8px;height:8px;border-radius:50%;background:var(--line-2);');
});
t('Error Notebook: while practising only the question is drawn; leaving brings the list back where it was', () => {
  const B = student(); B.T.setErr([err(), err({ id: 'e2', from: 'peoples', to: 'people', type: 'Plural Nouns' })]);
  B.T.renderErrors(); let h = B.el('v-errors').innerHTML;
  assert.ok(h.includes('class="enstats"') && h.includes('class="linkish endel" data-act="en-clear"'));
  let at = null; B.W.scrollTo = (x, y) => { at = y; }; B.W.pageYOffset = 640;
  B.press({ act: 'en-rv' }); h = B.el('v-errors').innerHTML;
  assert.ok(h.includes('id="enRv"') && !/class="enstats"|data-act="en-rv"|data-act="en-clear"|class="eng1"|data-act="en-open"/.test(h), 'nothing else on screen');
  assert.strictEqual(B.T.EN.y, 640);
  B.W.pageYOffset = 0; B.press({ act: 'en-rvend' }); assert.strictEqual(at, 640); assert.ok(B.el('v-errors').innerHTML.includes('class="enstats"'));
  has('.linkish.endel{color:var(--bad)}');
});
t('Error Notebook empty: one message, no three zeros', () => {
  const B = student(); B.T.setErr([]); B.T.renderErrors(); const h = B.el('v-errors').innerHTML;
  assert.ok(h.includes('<div class="state"><h3>No errors yet</h3>') && !h.includes('class="enstats"'));
});
t('Leaderboard and Settings: no repeated words; Save sits under the form, then Account, ranks "from N XP", seasons', () => {
  const B = student(); B.T.setRoster([{ email: 'an@x.com', name: 'An', cls: '7h30', role: 'student' }]); B.T.renderRanks();
  const r = B.el('v-ranks').innerHTML; assert.ok(!r.includes('Ranked by') && !r.includes('Top of the leaderboard') && r.includes('<span class="lbchip">Champion</span>'));
  B.T.renderSettings(); const h = B.el('v-set').innerHTML, at = (s) => { const i = h.indexOf(s); assert.ok(i >= 0, s); return i; };
  const order = ['Photo saves right away.', 'class="stform"', 'data-act="st-save"', '<h3>Account</h3>', 'data-act="pw-open"', '<h3>Ranks and avatar frames</h3>', '<small>from 0 XP</small>', '<h3>Seasons</h3>'].map(at);
  assert.deepStrictEqual(order, order.slice().sort((a, b) => a - b)); assert.ok(!/margin-top:2[26]px/.test(h)); has('#v-set .sec{margin-top:var(--sp-5)}');
});
t('prizes: a used one stays readable; the empty box is a state; the wheel says why it is locked', () => {
  has('.item.used{background:var(--bg);box-shadow:none}'); has('.tb{display:inline-block;font-size:var(--fs-xs);');
  const B = student({ user: Object.assign({}, STUDENT, { name: 'Te' }) });
  B.T.setRoster([{ email: 'an@x.com', name: 'An', cls: '7h30', role: 'student', tester: true }]);
  const p = B.T.myProf(); p.inv = []; B.T.renderBag(); assert.ok(B.el('v-bag').innerHTML.includes('<div class="state"><h3>Nothing here yet</h3>'));
  const wheel = () => { B.T.renderWheel(); return B.el('v-wheel').innerHTML; };
  p.spins = 0; p.xp = 0; assert.ok(wheel().includes('<p class="saved">No spins left. Earn one below.</p>'));
  p.spins = 1; p.xp = B.T.SPIN_XP - 30; assert.ok(wheel().includes('You need 30 more XP to buy a spin.'));
  p.xp = B.T.SPIN_XP; assert.ok(!/No spins left|more XP to buy/.test(wheel()));
  assert.strictEqual(p.spins, 1, 'drawing spends nothing');
});
t('sign-in: sizes from the scale, a visible second button, a 44px link', () => {
  has('.lgform .login h1{margin:0 0 var(--sp-5);font-size:var(--fs-2xl);'); has('border:1px solid var(--line-2);background:transparent'); has('.lglink{display:block;margin:18px auto 0;min-height:44px;');
});

if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
console.log('All redesign-6a tests passed');
