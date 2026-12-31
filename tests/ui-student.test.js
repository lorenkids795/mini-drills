// Student UI audit (docs/specs/2026-12-25-ui-audit-student.md, S1-S20). Real app script in tests/app-harness.js.
// Run: node tests/ui-student.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { boot, html, ROOT } = require('./app-harness.js');
let pass = 0, fail = 0;
const T = [], t = (name, fn) => T.push([name, fn]);

const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, TEA = { name: 'T', email: 't@x.com', role: 'teacher', adm: true };
const HOOKS = 'showTab:showTab,renderPlayer:renderPlayer,renderLib:renderLib,workDraft:workDraft,nextBtns:nextBtns,exOf:exOf,locOf:locOf,get NAV(){return NAV},get TAB(){return TAB},get done(){return done},' +
  'savedMsg:savedMsg,submitWriting:submitWriting,homeworkHTML:homeworkHTML,renderCards:renderCards,renderBag:renderBag,renderSettings:renderSettings,renderErrors:renderErrors,redrawSettings:redrawSettings,gradeNow:gradeNow,' +
  'setAsg:function(a){localAsg=a},setPend:function(id){PENDSUB[subKey(id)]={busy:true,rec:{ts:Date.now()}}},addAttempt:function(a){localAttempts.push(a)}';
// answered = the question fields the fake page has filled in
function app(user) {
  const B = boot({ hooks: HOOKS, user: user || STU, samples: true });
  const scrolls = []; B.W.scrollTo = (x, y) => { scrolls.push(y); B.W.pageYOffset = y; };
  const filled = {}, plain = B.W.document.querySelector;
  B.W.document.querySelector = (s) => {
    const m = /^\[data-id="([^"]+)"\]$/.exec(s) || /^input\[name="([^"]+)"\]:checked$/.exec(s);
    if (m) return m[1] in filled ? { value: filled[m[1]] } : null;
    return plain(s);
  };
  const open = (ex) => { const l = B.T.locOf(ex); B.press({ act: 'nav', book: l.book, test: l.test, skill: l.skill, ex }); };
  const answer = () => { filled[B.T.exOf(B.T.NAV.ex).qs[0].id] = '1'; };
  return { B, open, answer, filled, scrolls };
}

// ---- S1 / S2
t('S1 Home while inside an exercise goes to Home', () => {
  const x = app(); x.open('r1'); assert.strictEqual(x.B.T.NAV.ex, 'r1'); x.B.press({ act: 'tab', tab: 'library' });
  assert.strictEqual(x.B.asking(), '', 'nothing answered = no question'); assert.strictEqual(x.B.T.NAV.ex, null); assert.ok(/Library/.test(x.B.el('libBody').innerHTML));
});
t('S2 with an answer on screen, Home / another tab / the back arrow ask once; Stay keeps the exercise and the scroll', () => {
  const x = app(); x.open('r1'); x.answer(); assert.ok(x.B.T.workDraft()); const page = x.B.el('libBody').innerHTML; x.B.W.pageYOffset = 300; const n = x.scrolls.length;
  for (const act of [{ act: 'tab', tab: 'library' }, { act: 'tab', tab: 'cards' }, { act: 'nav' }]) {
    x.B.press(act); assert.strictEqual(x.B.asking(), 'Leave this exercise?', act.act); x.B.cancel();
    assert.strictEqual(x.B.T.NAV.ex, 'r1'); assert.strictEqual(x.B.el('libBody').innerHTML, page); assert.strictEqual(x.scrolls.length, n);
  }
  x.B.press({ act: 'nav' }); x.B.ok(); assert.strictEqual(x.B.asking(), '', 'asked once'); assert.strictEqual(x.B.T.NAV.ex, null);
});
t('S2 teachers and submitted work are never asked; sign out and closing the page count it too', () => {
  const x = app(TEA); x.open('r1'); x.answer(); assert.ok(!x.B.T.workDraft()); x.B.press({ act: 'nav' }); assert.strictEqual(x.B.asking(), '');
  const y = app(); y.open('r1'); y.answer(); y.B.press({ act: 'submit' }); if (y.B.asking()) assert.ok(/blank/.test(y.B.asking()));
  assert.ok(/busy=recUnsaved\(\)\|\|workDraft\(\)/.test(html)); assert.ok(/beforeunload',function\(e\)\{if\(!OUT&&workDraft\(\)\)/.test(html));
  assert.ok(/ex\.kind==='lesson'\)return !!LS&&LS\.ex\.id===NAV\.ex&&!LS\.final/.test(html) && /RM\.ex\.id!==NAV\.ex\|\|RM\.fin\|\|RM\.root/.test(html));
});

// ---- S3
function hw(extra) {
  const x = app(), now = Date.now(), DAY = 864e5;
  x.B.T.setAsg([Object.assign({ id: 'a1', cls: '7h30', name: 'HW', start: now - DAY, due: now + DAY, ex: ['r1', 'r2'], ext: [] }, extra)]);
  x.open('r1'); return x;
}
t('S3 Next homework is the next unfinished exercise of the same assignment; then Back to Home', () => {
  const x = hw(); let h = x.B.T.nextBtns(); assert.ok(/data-ex="r2" data-asg="a1"[^>]*>Next homework: /.test(h), h);
  x.B.press({ act: 'nav', book: 'x', test: 'y', skill: 'reading', ex: 'r2', asg: 'a1' }); assert.strictEqual(x.B.T.NAV.asg, 'a1');
  h = x.B.T.nextBtns(); assert.ok(/data-ex="r1"/.test(h), 'wraps round');
});
t('S3 an exercise still being sent is not offered again', () => {
  const x = hw(); x.B.T.setPend('r2'); const h = x.B.T.nextBtns(); assert.ok(/>Back to Home</.test(h) && !/Next homework/.test(h), h);
});

// ---- S4
t('S4 opening starts at the top, going back returns to the place in the list', () => {
  const x = app(); x.B.W.pageYOffset = 640; x.open('r1'); assert.strictEqual(x.scrolls[x.scrolls.length - 1], 0);
  x.B.W.pageYOffset = 90; x.B.press({ act: 'nav' }); assert.strictEqual(x.scrolls[x.scrolls.length - 1], 640);
  x.B.W.pageYOffset = 200; x.B.press({ act: 'tab', tab: 'library' }); assert.strictEqual(x.scrolls[x.scrolls.length - 1], 0);
  x.open('r1'); x.B.W.pageYOffset = 500; x.B.press({ act: 'retry' }); assert.strictEqual(x.scrolls[x.scrolls.length - 1], 0);
});

// ---- S5 - S20
const css = (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join('');
t('S5 a result that was not written says so, as an error; a written one keeps the old line', () => {
  const x = app(); x.B.el('libBody').innerHTML = '<span id="saveMsg"></span>'; const m = x.B.el('saveMsg'); const at = {}; m.setAttribute = (k, v) => { at[k] = v; };
  x.B.T.savedMsg('local'); assert.ok(/^Not saved\. Check your internet/.test(m.textContent)); assert.strictEqual(m.className, 'err'); assert.strictEqual(at.role, 'alert');
  x.B.T.savedMsg('db'); assert.strictEqual(m.textContent, 'Saved to your class history.'); assert.ok(!/no data store/.test(html));
});
t('S6 opening a book brings its panel into view; S7 S8 sticky tabs and player', () => {
  const x = app(); let moved = 0, kept = 0; const q = x.B.W.document.querySelector; x.B.W.innerHeight = 700;
  x.B.W.document.querySelector = (s) => (/\.lpanel$/.test(s) ? { getBoundingClientRect: () => ({ top: 900 }), scrollIntoView: () => moved++ } : /data-l="book"/.test(s) ? { focus: () => kept++ } : q(s));
  x.B.press({ act: 'lx', l: 'book', v: 'cam14' }); assert.strictEqual(moved, 1); assert.strictEqual(kept, 1);
  assert.ok(/\.ptabs\{display:flex;position:sticky;/.test(css) && /\.dlw:has\(#dlText\) \.dlaud\{position:sticky/.test(css));
});
t('S7 each Reading pane comes back to where it was left', () => {
  const x = app(); x.open('r1'); x.B.W.pageYOffset = 800; x.B.press({ act: 'pane', pane: 'm' }); x.B.W.pageYOffset = 120; x.B.press({ act: 'pane', pane: 'q' });
  assert.strictEqual(x.scrolls[x.scrolls.length - 1], 800);
});
t('S9 a short essay asks before it is sent, and one press sends once', async () => {
  const x = app(); x.open('w1'); x.B.el('libBody').innerHTML = '<textarea id="wText"></textarea><button id="submit"></button><span id="saveMsg"></span><div id="result"></div>';
  x.B.el('wText').value = 'Only a few words here.'; const btn = x.B.press({ act: 'sub-w' }); assert.strictEqual(x.B.asking(), 'Submit with 5 words?'); assert.ok(!x.B.T.done);
  x.B.cancel(); assert.strictEqual(x.B.el('wText').value, 'Only a few words here.'); btn.click(); x.B.ok(); assert.ok(x.B.T.done); btn.click(); assert.strictEqual(x.B.asking(), '');
});
t('S10 the leave rule says the text is deleted', () => {
  assert.ok(/Switching to another app or tab 3 times deletes your text\./.test(html) && /The 3rd time deletes your text\./.test(html) && /so your text was deleted\. Start again\./.test(html));
  assert.ok(!/exercise restarts/.test(html));
});
t('S11 only "I\'m done!" is solid; S12 the stage score is a pill', () => {
  const x = app(), now = Date.now(); x.B.T.setAsg([{ id: 'a1', cls: '7h30', name: 'HW', start: now - 864e5, due: now + 864e5, ex: ['r1'], ext: [] }]);
  x.B.T.addAttempt({ id: 'z', email: STU.email, ex: 'r1', score: 3, total: 3, answered: 3, required: 3, asg: 'a1', ts: now - 1000 });
  const h = x.B.T.homeworkHTML(); assert.ok(/All exercises done\. Turn in your homework:<\/span><button class="btn done"/.test(h), h); assert.ok(/class="btn more sec"/.test(h) && !/class="btn more"/.test(h));
  assert.ok(!/btn pri lsscore/.test(html) && /<span class="pill lsscore">/.test(html));
});
t('S14 Remove on a flashcard asks; S15 no Wheel words for students without the Wheel', () => {
  const x = app(); x.B.T.renderCards(); x.B.press({ act: 'card-del', id: 'c1' }); assert.strictEqual(x.B.asking(), 'Remove this word?'); x.B.cancel();
  x.B.T.renderBag(); const h = x.B.el('v-bag').innerHTML; assert.ok(!/Lucky Wheel|Spins/.test(h), h); assert.ok(/Prizes you receive show up here|class="inv"/.test(h));
  assert.ok(/\.wtile\{[^}]*min-width:0;overflow-wrap:anywhere/.test(css) && !/color:var\(--more\)">Due now/.test(html));
});
t('S17 changing the photo keeps what was typed; S18 S19 wording and the delete link', () => {
  const x = app(); x.B.T.showTab('set'); x.B.el('stName').value = 'Typed name'; x.B.el('stPhone').value = '090'; x.B.press({ act: 'st-avclr' });
  assert.strictEqual(x.B.el('stName').value, 'Typed name'); assert.strictEqual(x.B.el('stPhone').value, '090');
  assert.ok(/class="linkish endel" data-act="en-clear"[^>]*>Delete all errors</.test(html) && !/Spaced Repetition System/.test(html) && /hidden until you pass\./.test(html));
});
t('S16 touch: header buttons 44px wide, keyboard shortcuts hidden; ui.js version bumped', () => {
  const ui = fs.readFileSync(path.join(ROOT, 'dictation', 'ui.js'), 'utf8'), br = fs.readFileSync(path.join(ROOT, 'dictation', 'bridge.js'), 'utf8');
  assert.ok(/@media \(pointer:coarse\)\{#themeBtn,#logoutBtn\{min-width:44px\}\}/.test(css) && /@media \(pointer:coarse\)\{\.dl-keys\{display:none\}\}/.test(ui) && /ui\.js\?v=2026-12-31zh/.test(br));
});

t('sweep: a claim uses the item up only after the teacher copy is saved', async () => {
  const F = {}, W = [];
  const write = (path) => new Promise((res, rej) => W.push({ path, ok: () => res({ id: 'x' }), no: () => rej(new Error('no')) }));
  const q = (n) => ({ where: () => q(n), onSnapshot: (o, ok) => { F[n] = (d) => ok({ docs: d.map((v) => ({ id: v.id, data: () => v })) }); return () => {}; }, add: () => write(n), doc: (id) => db.doc(n + '/' + id) });
  const db = { collection: q, doc: (p) => ({ set: () => write(p), update: () => write(p), delete: () => write(p), get: () => Promise.resolve({ exists: false }) }), runTransaction: () => Promise.resolve('ok') };
  const B = boot({ hooks: 'myProf:myProf', db, user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, samples: true });
  await B.flush(); B.T.myProf().inv.push({ id: 'i1', kind: 'tea', tier: 3 }); B.T.showTab('bag');
  const item = () => B.T.myProf().inv.filter((i) => i.id === 'i1')[0];
  B.press({ act: 'bag-use', id: 'i1' }); B.press({ act: 'bag-use', id: 'i1' }); assert.strictEqual(W.filter((w) => w.path === 'redeems').length, 1, 'one write');
  assert.ok(!item().used); W.filter((w) => w.path === 'redeems')[0].no(); await B.flush(); assert.ok(!item().used); assert.ok(/^Could not save/.test(B.toast()));
  B.press({ act: 'bag-use', id: 'i1' }); W.filter((w) => w.path === 'redeems')[1].ok(); await B.flush(); assert.ok(item().used); assert.strictEqual(B.toast(), 'Sent to your teacher.');
});

t('S21 S24 the player sticks only while writing and shrinks while typing; the Reading dock lets go', () => {
  assert.ok(/\.dlw:has\(#dlText:focus\) \.dlaud :is\(\.dl-keys,\.dl-hint,\.dl-spw\),\.dlw:has\(#dlText:focus\) \.dlaud \.dl-loop:not\(:has\(\.on\)\)\{display:none\}/.test(css));
  assert.ok(!/\.dlw \.dlaud\{position:sticky/.test(css));
  assert.ok(/\.rm:has\(input\[type=text\]:focus,input:not\(\[type\]\):focus,textarea:focus\)>\.rmdock\{position:static\}/.test(css));
  const B = boot({ user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, samples: true });
  const tap = (focus, inPlayer) => { let kept = false; B.W.document.activeElement = focus; B.fire('mousedown', { closest: (s) => (inPlayer && s === '.dlaud button' ? {} : null) }, { preventDefault() { kept = true; } }); return kept; };
  assert.ok(tap({ id: 'dlText' }, true), 'Play / back keep the focus in the text'); assert.ok(!tap({ id: 'dlText' }, false)); assert.ok(!tap({ id: 'other' }, true));
});
t('S22 S23 wiring: Back to Home on a locked exercise, the late-pass hint only when one can still be used, the chosen homework does nothing', () => {
  assert.ok(/U\.role==='student'\?'<button class="btn" data-act="nav" type="button">Back to Home<\/button>'/.test(html));
  assert.ok(/\(canAskPass\(C\.lock\)\?' Ask for one with “I need more time” on Home\.':''\)/.test(html));
  assert.ok(/if\(t\.dataset\.asg&&t\.dataset\.asg===PCTX\)return;/.test(html));
});

async function withHw(asgs, passes) {
  const F = {};
  const q = (n) => ({ where: () => q(n), onSnapshot: (o, ok) => { F[n] = (d) => ok({ docs: d.map((v) => ({ id: v.id, data: () => v })) }); return () => {}; }, add: () => new Promise(() => {}), doc: (id) => db.doc(n + '/' + id) });
  const db = { collection: q, doc: () => ({ set: () => new Promise(() => {}), update: () => new Promise(() => {}), delete: () => new Promise(() => {}), get: () => Promise.resolve({ exists: false }) }), runTransaction: () => Promise.resolve('ok') };
  const B = boot({ db, user: STU, samples: true }); await B.flush();
  F.assignments(asgs); if (passes) F.passes(passes); await B.flush();
  return { B, page: () => B.el('libBody').innerHTML };
}
const DAY = 864e5, HW = (id, due) => ({ id, cls: '7h30', name: id, start: Date.now() - 20 * DAY, due: Date.now() + due, ex: ['w1'], ext: [], ts: 1 });
t('S22 a locked exercise sends the student Home; the pass hint shows only while a pass can still reopen it', async () => {
  const open = async (due, passes) => { const x = await withHw([HW('a1', due)], passes); x.B.press({ act: 'nav', ex: 'w1', asg: 'a1' }); assert.ok(/ctxlock/.test(x.page())); assert.ok(/data-act="nav" type="button">Back to Home/.test(x.page())); return /Ask for one with/.test(x.page()); };
  assert.strictEqual(await open(-3600e3), true);
  assert.strictEqual(await open(-10 * DAY), false, 'too late for both passes');
  const used = ['day', 'week'].map((kind, i) => ({ id: 'p' + i, email: 'an@x.com', asgId: 'other' + i, kind, month: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 7), ts: Date.now() }));
  assert.strictEqual(await open(-3600e3, used), false, 'both used this month');
});
t('S23 pressing the homework that is already chosen redraws nothing and asks nothing', async () => {
  const x = await withHw([HW('a1', DAY), HW('a2', 2 * DAY)]); x.B.press({ act: 'nav', ex: 'w1' }); assert.ok(/ctxseg/.test(x.page()));
  x.B.el('libBody').innerHTML = 'kept'; x.B.press({ act: 'ctx-pick', asg: 'a1' }); assert.strictEqual(x.page(), 'kept'); assert.strictEqual(x.B.asking(), '');
  x.B.press({ act: 'ctx-pick', asg: 'a2' }); assert.notStrictEqual(x.page(), 'kept');
});

(async () => {
  for (const [name, fn] of T) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); } }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
