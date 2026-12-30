/* Redesign batch 3: student Home (one "next" button, states), the Library menu item and when Learning Materials shows.
   Real app script (tests/app-harness.js). Run: node tests/redesign-3.test.js */
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'setAsg:function(a){localAsg=a},setRoster:function(r){rosterDocs=r},setAttempts:function(a){localAttempts=a},setHw:function(h){localHwdone=h},homeworkHTML:homeworkHTML,recentHTML:recentHTML,' +
  'dailyHTML:dailyHTML,allAsgs:allAsgs,asgState:asgState,nextStep:nextStep,exOf:exOf,locOf:locOf,libTabsHTML:libTabsHTML,lmData:lmData,setLibt:function(v){LIBT=v},get LIBV(){return LIBV},get NAV(){return NAV},get LIBT(){return LIBT}';
const DAY = 864e5, now = Date.now();
const STU = { name: 'Lan', email: 'lan@x.com', role: 'student', cls: '7h30' };
const stu = (extra) => { const B = boot({ samples: true, hooks: HOOKS, user: STU }); B.T.setRoster([Object.assign({ email: 'lan@x.com', name: 'Lan', cls: '7h30', role: 'student' }, extra)]); return B; };
const asg = (o) => Object.assign({ id: 'a1', cls: '7h30', start: now - DAY, due: now + 2 * DAY, ex: ['l1', 'r1'] }, o);
const att = (ex, o) => Object.assign({ id: 'at_' + ex, email: 'lan@x.com', ex, ts: now - 1000, score: 4, total: 4, blank: 0 }, o);
const next = (h) => h.match(/<button type="button" class="btn pri hwnext"[^>]*>[^<]*<\/button>/g) || [];
const solid = (h) => h.match(/class="btn (pri|done)[^"]*"/g) || [];

(async () => {
  await t('exercises left: one "Start next" button for the first one, opening that exercise for that homework', () => {
    const B = stu(); B.T.setAsg([asg(), asg({ id: 'a2', due: now + 5 * DAY })]); const h = B.T.homeworkHTML(), n = next(h);
    assert.strictEqual(n.length, 1); assert.strictEqual(solid(h).length, 1);
    assert.ok(n[0].includes('data-act="nav"') && n[0].includes('data-ex="l1" data-asg="a1">Start next: ' + B.T.exOf('l1').title), n[0]);
    assert.ok(h.indexOf('hwnext') < h.indexOf('class="lrows"'), 'above the rows');
    assert.ok(/class="btn more sec" data-act="needtime"/.test(h), '"I need more time" stays');
  });
  await t('a finished exercise is passed over', () => {
    const B = stu(); B.T.setAsg([asg()]); B.T.setAttempts([att('l1')]); const n = next(B.T.homeworkHTML());
    assert.ok(n.length === 1 && n[0].includes('data-ex="r1"') && />Start next: /.test(n[0]), n[0]);
  });
  await t('an exercise handed in with blanks says "Finish"', () => {
    const B = stu(); B.T.setAsg([asg()]); B.T.setAttempts([att('l1', { score: 2, answered: 2, required: 4 })]); const n = next(B.T.homeworkHTML());
    assert.ok(n.length === 1 && n[0].includes('data-ex="l1"') && n[0].includes('>Finish: '), n[0]);
  });
  await t('only the screenshot is missing: the button opens that task; once open, the row button is the only solid one', () => {
    const B = stu(); B.T.setAsg([asg({ ex: [], type: 'external', link: 'https://forms.example.com/a', src: 'Google Form' })]);
    let h = B.T.homeworkHTML(), n = next(h);
    assert.ok(n.length === 1 && n[0].includes('data-act="hw-xopen" data-k="a1|x1">Upload screenshot: Google Form'), n[0]);
    B.press({ act: 'hw-xopen', k: 'a1|x1' }); h = B.T.homeworkHTML();
    assert.strictEqual(next(h).length, 0); assert.strictEqual(solid(h).length, 1); assert.ok(/class="btn pri" type="button" data-act="hw-shot"/.test(h));
  });
  await t('everything done, not turned in: "I\'m done!" is the one button', () => {
    const B = stu(); B.T.setAsg([asg()]); B.T.setAttempts([att('l1'), att('r1')]); const h = B.T.homeworkHTML();
    assert.strictEqual(next(h).length, 0); assert.ok(/class="btn done" data-act="imdone"/.test(h));
  });
  await t('two homeworks ready: still one solid button', () => {
    const B = stu(); B.T.setAsg([asg(), asg({ id: 'a2', due: now + 5 * DAY, ex: ['l2', 'r2'] })]); B.T.setAttempts([att('l1'), att('r1'), att('l2'), att('r2')]); const h = B.T.homeworkHTML();
    assert.strictEqual(solid(h).length, 1); assert.strictEqual((h.match(/data-act="imdone"/g) || []).length, 2);
  });
  await t('confirming a late pass: the hold button is the only solid one', () => {
    const B = stu(); B.T.setAsg([asg()]); B.press({ act: 'needtime', asg: 'a1' }); assert.strictEqual(solid(B.T.homeworkHTML()).length, 1, 'picking a pass');
    B.press({ act: 'pass-ask', asg: 'a1', kind: 'day' }); const h = B.T.homeworkHTML();
    assert.ok(h.includes('data-act="pass-use"')); assert.strictEqual(solid(h).length, 1); assert.ok(h.includes('class="btn hwnext" data-act="nav"'));
  });
  await t('overdue only: "Missing", no next button', () => {
    const B = stu(); B.T.setAsg([asg({ start: now - 5 * DAY, due: now - DAY })]); const h = B.T.homeworkHTML();
    assert.ok(/Missing/.test(h)); assert.strictEqual(solid(h).length, 0);
  });
  await t('nothing left: "caught up" with the way to the Library; a new student gets a different line and no Recent block', () => {
    const B = stu(); B.T.setAsg([]); let h = B.T.homeworkHTML();
    assert.ok(h.includes('class="state"') && h.includes('You are all caught up') && h.includes('Homework from your teacher will appear here.'));
    assert.ok(/class="btn pri" type="button" data-act="tab" data-tab="books">Practise in Library</.test(h)); assert.strictEqual(B.T.recentHTML(), '');
    B.T.setAsg([asg({ start: now - 5 * DAY, due: now - DAY })]); B.T.setAttempts([att('l1', { ts: now - 3 * DAY }), att('r1', { ts: now - 3 * DAY })]);
    B.T.setHw([{ id: 'lan-x-com_a1', email: 'lan@x.com', asgId: 'a1', ts: now - 2 * DAY }]); h = B.T.homeworkHTML();
    assert.ok(h.includes('Nothing is due.'), h.slice(0, 300));
  });
  await t('Recent results: only the skills that have one', () => {
    const B = stu(); B.T.setAttempts([att('r1')]); const h = B.T.recentHTML();
    assert.ok(h.includes('<h2>Recent results</h2>') && h.includes('aria-label="Reading results"') && !/No \w+ results yet/.test(h) && !h.includes('aria-label="Listening results"'));
  });
  await t('loading and error: no "caught up", no next button, no zero streak', async () => {
    const L = {}; const q = (key) => ({ where: (f) => q(f === 'kind' ? key + ':subs' : key), orderBy() { return this; }, limit() { return this; },
      onSnapshot: (o, ok, err) => { L[key] = { ok: (d) => ok({ docs: d.map((x) => ({ id: x.id, data: () => x })) }), err }; return () => {}; }, get: () => Promise.resolve({ docs: [] }) });
    const B = boot({ hooks: HOOKS, user: STU, db: { collection: (n) => q(n), doc: () => ({ set: () => Promise.resolve() }) } }); await B.flush();
    let h = B.T.homeworkHTML(); assert.ok(h.includes('ux-skel') && !/caught up|hwnext/.test(h));
    const d = B.T.dailyHTML(); assert.ok(d.includes('<b>–</b><small>day streak</small>') && !/XP to /.test(d));
    L.assignments.err({ code: 'unavailable' }); h = B.T.homeworkHTML();
    assert.ok(h.includes('class="state"') && h.includes('Could not load your data') && /data-act="ux-reload">Try again/.test(h) && !/caught up|hwnext/.test(h), h);
  });
  await t('Daily practice: "day streak" and the XP still needed for the next rank', () => {
    const d = stu().T.dailyHTML(); assert.ok(/<small>day streak<\/small>/.test(d) && /<small>\d+ XP to [A-Z]\w+ I+<\/small>/.test(d), d.slice(0, 600));
  });
  await t('Home and Library are separate; an exercise keeps the view it was opened from', () => {
    const B = stu(); B.T.setAsg([asg()]); const page = () => B.el('libBody').innerHTML;
    B.T.showTab('library'); assert.ok(page().includes('class="lock"') && !page().includes('libtabs'), 'Home');
    B.press({ act: 'nav', book: 'cam14', test: 't1', skill: 'listening', ex: 'l1', asg: 'a1' }); assert.strictEqual(B.T.LIBV, 'home');
    assert.ok(/data-act="nav"[^>]*>Home</.test(B.el('crumbs').innerHTML));
    B.press({ act: 'nav' }); assert.ok(page().includes('class="lock"'));
    B.press({ act: 'tab', tab: 'books' }); assert.ok(page().includes('<h1>Library</h1>') && page().includes('libtabs') && !/class="lock"|class="daily"|class="recent"|class="hw[" ]/.test(page()), 'Library');
    B.press({ act: 'nav', book: 'cam14', test: 't1', skill: 'listening', ex: 'l1' }); assert.strictEqual(B.T.LIBV, 'lib');
    assert.ok(/data-act="tab" data-tab="books">Library</.test(B.el('crumbs').innerHTML));
    B.press({ act: 'nav', book: 'cam14', test: 't1' }); assert.strictEqual(B.T.LIBV, 'lib'); assert.ok(page().includes('<h1>Library</h1>'));
    B.press({ act: 'tab', tab: 'library' }); assert.strictEqual(B.T.LIBV, 'home'); assert.ok(page().includes('class="lock"'));
  });
  await t('the Reading back button goes to Home when the lesson was opened from Home', () => {
    const src = require('./app-harness.js').html;
    assert.ok(src.includes('data-act="nav"\'+(onHome()?\' aria-label="Back to Home"\''));
  });
  await t('Learning Materials: hidden for a student while nothing can be opened, shown to a tester and staff', () => {
    const B = stu(); assert.ok(!B.T.libTabsHTML().includes('Learning Materials'));
    B.T.setLibt('lm'); B.T.showTab('books'); assert.ok(/data-v="cam" aria-selected="true"/.test(B.el('libBody').innerHTML), 'falls back to Cambridge'); assert.strictEqual(B.T.LIBT, 'lm', 'the saved choice is kept');
    const tester = stu({ tester: true }); assert.ok(tester.T.libTabsHTML().includes('Learning Materials'));
    B.T.lmData().lessons.filter((l) => l.skill === 'writing')[0].status = 'published'; assert.ok(!B.T.libTabsHTML().includes('Learning Materials'), 'skills still locked for students (lmSkillLocked)');
    const staff = boot({ hooks: HOOKS }); assert.ok(staff.T.libTabsHTML().includes('Learning Materials'));
  });
  if (failed) { console.log(failed + ' failed'); process.exit(1); }
  console.log('All redesign-3 tests passed');
})();
