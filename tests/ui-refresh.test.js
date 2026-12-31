/* Flashcards / Inventory / Settings refresh (docs/specs/2026-12-31-settings-cards-inventory.md).
   The first test pins what must NOT change: review order, schedule, XP. Run: node tests/ui-refresh.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }
const DAY = 864e5;
const STUDENT = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const HOOKS = 'renderCards:renderCards,renderBag:renderBag,renderSettings:renderSettings,myProf:myProf,cardList:cardList,startReview:startReview,get CV(){return CV},xpv:xpv,' +
  'setCards:function(c){localCards=c},setRed:function(r){localRed=r},get BAG(){return BAG}';
const student = () => boot({ hooks: HOOKS, user: STUDENT });
const card = (id, box, ago) => ({ id, email: 'an@x.com', word: id, box, due: Date.now() - ago * DAY, data: { en: 'en ' + id, vi: 'vi ' + id } });
const deck = () => [card('aa', 0, 4), card('bb', 1, 3), card('cc', 2, 2), card('dd', 5, 1), card('ee', 1, -3)];
const state = (B) => B.T.cardList('an@x.com').map((c) => [c.id, c.box, c.rev || 0, Math.round((c.due - Date.now()) / DAY)]).sort();

t('same presses, same order, same schedule (1 / 3 / 7 days) and same XP as before', () => {
  const B = student(); B.T.setCards(deck()); B.T.renderCards(); B.press({ act: 'rv-start' });
  assert.strictEqual(B.T.CV.q.join(), 'aa,bb,cc,dd');
  ['rv-yes', 'rv-no', 'rv-yes', 'rv-yes'].forEach((a) => { B.press({ act: 'rv-flip' }); B.press({ act: a }); });
  assert.strictEqual(B.T.CV.ok, 3);
  assert.strictEqual(JSON.stringify(state(B)), JSON.stringify([['aa', 1, 1, 3], ['bb', 0, 1, 1], ['cc', 3, 1, 7], ['dd', 6, 1, 7], ['ee', 1, 0, 3]]));
  const D = student(); D.T.setCards(deck()); const xp = D.T.myProf().xp || 0; D.T.startReview('daily', 15);
  for (let i = 0; i < 4; i++) D.press({ act: 'rv-yes' });
  assert.strictEqual(D.T.myProf().xp - xp, D.T.xpv('review')); D.press({ act: 'rv-yes' }); assert.strictEqual(D.T.myProf().xp - xp, D.T.xpv('review'), 'paid once');
});
if (process.argv[2] === 'baseline') process.exit(failed ? 1 : 0);
const count = (h, s) => h.split(s).length - 1;

t('Flashcards: one Review button, due words once, the four numbers add up to all the words', () => {
  const B = student(); B.T.setCards(deck()); B.T.renderCards(); const h = B.el('v-cards').innerHTML;
  assert.ok(h.includes('Review due cards (4)') && count(h, 'data-act="rv-start"') === 1);
  assert.strictEqual(count(h, 'Due now'), 1); assert.ok(h.includes('Due now (4)') && h.includes('Later (1)'));
  assert.strictEqual((h.match(/<li class="m\d">[^<]*<b>(\d+)<\/b>/g) || []).reduce((a, x) => a + +x.match(/<b>(\d+)/)[1], 0), 5);
  assert.strictEqual(count(h, 'data-act="card-del"'), 5);
});
t('review: labels say what will happen, the end lists exactly the forgotten words', () => {
  const B = student(); B.T.setCards(deck()); B.T.renderCards(); B.press({ act: 'rv-start' }); const view = () => B.el('v-cards').innerHTML;
  assert.ok(view().includes('Card 1 of 4 · 0 remembered') && view().includes('class="fstack l2"') && view().includes(' turn"'));
  B.fire('click', { closest: (s) => (s === '.fface.turn' ? {} : null), dataset: {} }); assert.ok(view().includes('data-act="rv-yes"'), 'a tap on the card turns it'); B.press({ act: 'rv-end' }); B.press({ act: 'rv-start' });
  B.press({ act: 'rv-flip' }); assert.ok(view().includes('fface xcard flip') && view().includes('Got it<small>in 3 days</small>') && view().includes('Forgot<small>tomorrow</small>'));
  B.press({ act: 'rv-no' }); B.press({ act: 'rv-flip' }); assert.ok(view().includes('in 7 days</small>'));
  B.press({ act: 'rv-yes' }); assert.ok(view().includes('class="fstack l1"')); B.press({ act: 'rv-yes' }); assert.ok(view().includes('class="fstack"')); B.press({ act: 'rv-yes' });
  assert.ok(view().includes('You remembered <b>3</b> of 4 cards.') && view().includes('<li class="wc a">aa</li>') && count(view(), 'class="wc a"') === 1 && view().includes('--p:75'));
});
t('Inventory: every item in exactly one group; Open file only through safeLink', () => {
  const B = student(), p = B.T.myProf(), now = Date.now();
  p.inv = [{ id: 'm', kind: 'mat', tier: 1, text: 'Pack', url: 'https://x.test/a.pdf' }, { id: 'bad', kind: 'mat', tier: 1, text: 'Bad', url: 'javascript:alert(1)' },
    { id: 'w', kind: 'tea', tier: 3, used: true, claimedTs: now - 5000 }, { id: 'd', kind: 'mock20', tier: 4, used: true, claimedTs: now - 9 * DAY, code: 'AB1' },
    { id: 'u', kind: 'peek', tier: 1, used: true }, { id: 'r', kind: 'ext', tier: 2, retired: true }, { id: 'c', kind: 'tea', tier: 3 }];
  const red = (ts, kind, done) => ({ email: 'an@x.com', kind, ts, done, label: kind === 'tea' ? 'Bubble tea' : 'x' });
  B.T.renderBag(); const label = (id) => B.el('v-bag').innerHTML; label();
  const names = B.el('v-bag').innerHTML.match(/<b>[^<]*<\/b><small>/g); assert.ok(names);
  const tea = B.el('v-bag').innerHTML.match(/<span class="tb t3">[^<]*<\/span><b>([^<]*)<\/b>/)[1];
  const mock = B.el('v-bag').innerHTML.match(/<span class="tb t4">[^<]*<\/span><b>([^<]*)<\/b>/)[1];
  B.T.setRed([Object.assign(red(now - 6000, 'tea', false), { label: tea }), Object.assign(red(now - 9 * DAY - 1000, 'mock20', true), { label: mock })]); B.T.renderBag();
  const h = B.el('v-bag').innerHTML; assert.strictEqual(count(h, '<div class="item '), p.inv.length);
  assert.ok(h.includes('Ready to use (3)') && h.includes('With your teacher (1)') && h.includes('History (3)'), h.match(/(Ready to use|With your teacher|History) \(\d+\)/g));
  assert.ok(h.includes('>Received</span>') && h.includes('No longer valid') && h.includes('Code: <b>AB1</b>'));
  assert.strictEqual(count(h, 'Open file'), 1); assert.ok(h.includes('href="https://x.test/a.pdf" target="_blank" rel="noopener"') && !h.includes('javascript:'));
});
t('Settings: profile card, theme buttons, XP to the next level, typed text is marked unsaved', () => {
  const B = student(); B.T.renderSettings(); const h = B.el('v-set').innerHTML;
  assert.ok(h.includes('XP to the next level') && h.includes('data-act="st-theme" data-v="light" aria-pressed="true"') && h.includes('data-v="dark" aria-pressed="false"'));
  assert.ok(h.indexOf('<h3>Appearance</h3>') < h.indexOf('<h3>Account</h3>') && h.indexOf('data-act="st-save"') < h.indexOf('<h3>Appearance</h3>'));
  assert.strictEqual(count(h, 'class="btn pri"'), 1);
  B.el('stMsg'); B.input({ closest: (s) => (s === '.stform' ? {} : null), dataset: {} }); assert.strictEqual(B.el('stMsg').textContent, 'Not saved yet.');
  B.press({ act: 'st-theme', v: 'dark' }); assert.strictEqual(B.store['md-theme'], 'dark');
});

if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
console.log('All ui-refresh tests passed');
