/* Redesign batch 4: teacher screens and the Homework Assistant. Real app script (tests/app-harness.js).
   Run: node tests/redesign-4.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'setAsg:function(a){localAsg=a},setRoster:function(r){rosterDocs=r},setAttempts:function(a){localAttempts=a},classCard:classCard,asgRow:asgRow,asgOweText:asgOweText,asgOwe:asgOwe,' +
  'mkTodo:mkTodo,mkFootHTML:mkFootHTML,renderMark:renderMark,renderDash:renderDash,renderAsg:renderAsg,renderHwa:renderHwa,tabsCount:tabsCount,subsAll:subsAll,get MK(){return MK},get F(){return F},get HWA(){return HWA}';
const DAY = 864e5, now = Date.now();
const ROSTER = [{ email: 'lan@x.com', name: 'Lan', cls: '7h30', role: 'student' }, { email: 'minh@x.com', name: 'Minh', cls: '7h30', role: 'student' }];
const W1 = { id: 'w', email: 'lan@x.com', student: 'Lan', ex: 'w1', cls: '7h30', kind: 'submission', ts: now - 1000, text: 'One two three.', score: 0, total: 0, items: [] };
const W2 = Object.assign({}, W1, { id: 'v', email: 'minh@x.com', student: 'Minh', ts: now - 2000 });
const tea = (extra) => { const B = boot(Object.assign({ samples: true, hooks: HOOKS }, extra)); B.T.setRoster(ROSTER); B.T.setAttempts([Object.assign({}, W1), Object.assign({}, W2)]); return B; };
const asg = (o) => Object.assign({ id: 'a1', cls: '7h30', name: 'HW SUN', start: now - 5 * DAY, due: now + 2 * DAY, ex: ['l1'] }, o);
const foot = (h) => (h.match(/data-act="(save-grade|mk-next)"[^>]*>[^<]*/g) || []).join(' | ');

(async () => {
  await t('to mark: counted like Marking; null (not 0) while the lists are loading', async () => {
    assert.strictEqual(tea().T.mkTodo(), 2);
    const q = () => ({ where() { return q(); }, orderBy() { return this; }, limit() { return this; }, onSnapshot: () => () => {}, get: () => Promise.resolve({ docs: [] }) });
    const B = boot({ hooks: HOOKS, db: { collection: q, doc: () => ({ set: () => Promise.resolve() }) } }); await B.flush();
    assert.strictEqual(B.T.mkTodo(), null);
    B.T.showTab('mark'); const h = B.el('v-mark').innerHTML; assert.ok(/>To mark<\/button>/.test(h) && !/To mark \(|submitted ·/.test(h), h.slice(0, 500));
    B.T.showTab('dash'); assert.ok(!/todocard|Nothing to mark|Everyone has finished/.test(B.el('v-dash').innerHTML));
  });
  await t('Marking opens on "To mark" while something waits, on "All" when nothing does', () => {
    const B = tea(); B.T.showTab('mark'); assert.strictEqual(B.T.MK.f, 'todo'); assert.ok(/To mark \(2\)/.test(B.el('v-mark').innerHTML));
    const E = boot({ hooks: HOOKS }); E.T.setRoster(ROSTER); E.T.showTab('mark'); assert.strictEqual(E.T.MK.f, 'all');
  });
  await t('the count on the Marking menu item follows the list, and goes away at 0', () => {
    const B = tea(), attrs = {}, btn = { innerHTML: '', setAttribute(k, v) { attrs[k] = v; }, getAttribute(k) { return k in attrs ? attrs[k] : null; }, removeAttribute(k) { delete attrs[k]; } };
    const qs = B.W.document.querySelector; B.W.document.querySelector = (s) => (s === '#tabs [data-tab="mark"]' ? btn : qs(s));
    B.T.tabsCount(); assert.ok(/<b class="pill ncount" aria-hidden="true">2<\/b>/.test(btn.innerHTML)); assert.strictEqual(attrs['aria-label'], 'Marking, 2 to mark');
    B.T.setAttempts([]); B.T.tabsCount(); assert.ok(!btn.innerHTML.includes('ncount') && !('aria-label' in attrs));
  });
  await t('Save grade, then "Next submission" only once saved; an edit brings Save back', () => {
    const B = tea(); B.T.showTab('mark'); B.press({ act: 'msel', id: 'v' }); const box = () => B.el('v-mark').innerHTML;
    assert.ok(foot(box()) === 'data-act="save-grade" type="button">Save grade', foot(box()));
    B.el('mkFb').value = 'Good'; B.press({ act: 'save-grade' });
    assert.strictEqual(foot(box()), 'data-act="save-grade" type="button">Update grade | data-act="mk-next">Next submission', foot(box()));
    assert.ok(/class="btn" data-act="save-grade"/.test(box()) && /class="btn pri" type="button" data-act="mk-next"/.test(box()));
    B.T.MK.dirty = true; B.fire('input', { id: 'x', closest: () => null, matches: () => false });
    assert.strictEqual(B.T.MK.saved, null); assert.ok(!B.el('mkFoot').innerHTML.includes('mk-next') && /class="btn pri" data-act="save-grade"/.test(B.el('mkFoot').innerHTML));
  });
  await t('a double press does not reach the next box: no save, no jump, no close for half a second', () => {
    const B = tea(); B.T.showTab('mark'); B.press({ act: 'msel', id: 'v' }); const saved = () => B.T.MK.saved;
    const at = (sel) => ({ id: '', tagName: 'BUTTON', dataset: { act: sel }, disabled: false, getAttribute: () => null, matches: () => false, closest(q) { return q.indexOf('"' + sel + '"') >= 0 || q === '[data-act]' ? this : null; } });
    const real = (sel, extra) => { const n = at(sel); B.fire('pointerdown', n); B.fire('click', n, Object.assign({ isTrusted: true, detail: 1 }, extra)); };
    real('save-grade'); assert.strictEqual(saved(), null, 'ignored right after opening');
    B.T.MK.at = 0; B.el('mkFb').value = 'Good'; real('save-grade'); assert.strictEqual(saved(), 'v'); real('mk-next'); assert.strictEqual(B.T.MK.sel, 'v', 'ignored right after saving');
    B.T.MK.at = 0; real('mk-next'); assert.strictEqual(B.T.MK.sel, 'w'); B.el('mkFb').value = ''; real('save-grade'); assert.strictEqual(saved(), null, 'the next one stays unmarked'); assert.strictEqual(B.T.mkTodo(), 1);
  });
  await t('a class whose missing work cannot be counted hides the to-do cards', () => {
    assert.ok(html.includes('!hwBad&&!noOwe){') && !/var owe=0,unk/.test(html));
  });
  await t('presses: a second click, a click that began elsewhere and a held Enter are refused', () => {
    const B = tea(); B.T.showTab('mark'); B.press({ act: 'msel', id: 'v' }); B.el('mkFb').value = 'Good'; B.T.MK.at = 0;
    const node = () => ({ id: '', tagName: 'BUTTON', dataset: { act: 'save-grade', id: 'v' }, getAttribute: () => null, matches: () => false, closest(q) { return q.indexOf('save-grade') >= 0 || q === '[data-act]' || q === '#mkModal button' ? this : null; } });
    const click = (n, extra) => B.fire('click', n, Object.assign({ isTrusted: true, detail: 1 }, extra));
    let n = node(); click(n); assert.strictEqual(B.T.MK.saved, null, 'no press began on it');
    B.fire('pointerdown', node()); click(n); assert.strictEqual(B.T.MK.saved, null, 'the press began on the old button');
    B.fire('pointerdown', n); click(n, { detail: 2 }); assert.strictEqual(B.T.MK.saved, null, 'second click of a double click');
    let stopped = false; B.fire('keydown', n, { key: 'Enter', repeat: true, preventDefault() { stopped = true; } }); assert.ok(stopped, 'held Enter');
    B.fire('keydown', n, { key: 'Enter' }); click(n, { detail: 0 }); assert.strictEqual(B.T.MK.saved, 'v', 'a single Enter works');
  });
  await t('a button saves only the work it was drawn for', () => {
    const B = tea(); B.T.showTab('mark'); B.press({ act: 'msel', id: 'w' }); B.el('mkFb').value = 'Good';
    B.press({ act: 'save-grade', id: 'v' }); assert.strictEqual(B.T.MK.saved, null); assert.strictEqual(B.T.mkTodo(), 2);
  });
  await t('first marking with nothing put in saves nothing: Writing, Speaking, Read aloud', () => {
    ['w1', 's1', 'ra1'].forEach((ex) => {
      const B = tea(); B.T.setAttempts([Object.assign({}, W1, { ex, link: 'https://vocaroo.com/abc' })]); B.T.showTab('mark'); B.press({ act: 'msel', id: 'w' }); B.press({ act: 'save-grade' });
      assert.strictEqual(B.el('mkMsg').textContent, 'Add a band or a comment first.', ex); assert.strictEqual(B.T.mkTodo(), 1, ex);
      B.el('mkFb').value = 'Good'; B.press({ act: 'save-grade' }); assert.strictEqual(B.T.mkTodo(), 0, ex + ' with a note');
    });
  });
  await t('"All marked" only when the open work really has a mark', () => {
    const B = tea(); B.T.setAttempts([Object.assign({}, W1)]); B.T.showTab('mark'); B.press({ act: 'msel', id: 'w' });
    B.T.MK.wc.ov = 'private'; B.press({ act: 'save-grade' }); assert.strictEqual(B.T.MK.saved, 'w'); assert.ok(!B.el('v-mark').innerHTML.includes('All marked'));
  });
  await t('white text reads on every book cover, 7 to 21', () => {
    const lum = (h, l) => { const s = .65, a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(0) + .7152 * f(8) + .0722 * f(4); };
    assert.ok(html.includes('l=h<40?39:h<=190?29:h<=215?39:46;'));
    for (let n = 7; n <= 21; n++) { const h = n * 47 % 360, l = h < 40 ? 39 : h <= 190 ? 29 : h <= 215 ? 39 : 46, r = 1.05 / (lum(h, l / 100) + .05); assert.ok(r >= 4.5, 'Cam ' + n + ' ' + r.toFixed(2)); }
  });
  // Library: covers for every role, only books with exercises (the admin also sees empty ones)
  await t('Library by role: covers, progress for students, empty books only for the admin', () => {
    const lib = (user, rost) => { const B = boot({ samples: true, hooks: HOOKS, user }); if (rost) B.T.setRoster(rost); B.T.showTab(user && user.role === 'student' ? 'books' : 'library'); return B; };
    const S = { name: 'Lan', email: 'lan@x.com', role: 'student', cls: '7h30' }, covers = (h) => h.match(/<button class="bk[^>]*>/g) || [];
    const st = lib(S, ROSTER); let h = st.el('libBody').innerHTML;
    assert.strictEqual(covers(h).length, 1); assert.ok(/aria-label="Cambridge IELTS 14, \d+ exercises, 0% completed"/.test(h) && /class="bkp"[\s\S]*?0% done/.test(h) && !/class="tile/.test(h), h.slice(0, 900));
    st.press({ act: 'lx', l: 'book', v: 'cam14' }); assert.ok(st.el('libBody').innerHTML.includes('class="lpanel"'));
    const tc = lib({ name: 'T', email: 't@x.com', role: 'teacher' }); h = tc.el('libBody').innerHTML; assert.ok(covers(h).length === 1 && !/class="bk e|class="bkp"/.test(h));
    const ad = lib(); assert.ok(/class="bk e/.test(ad.el('libBody').innerHTML) && covers(ad.el('libBody').innerHTML).length > 1);
    const none = boot({ hooks: HOOKS, user: { name: 'T', email: 't@x.com', role: 'teacher' } }); none.T.showTab('library');
    assert.ok(none.el('libBody').innerHTML.includes('No Cambridge books yet.') && !covers(none.el('libBody').innerHTML).length);
  });
  await t('the marking box: close is "×", comments say they are private', () => {
    const B = tea(); B.T.showTab('mark'); B.press({ act: 'msel', id: 'v' }); const h = B.el('v-mark').innerHTML;
    assert.ok(/aria-label="Close the marking box">×<\/button>/.test(h));
    assert.ok(/<details class="sec wcgrade" open><summary>Band and feedback · the student sees this/.test(h) && h.indexOf('wcgrade') < h.indexOf('Private comments (optional)'));
    assert.ok(h.includes('Private · students do not see these.') && h.includes('Private overall comment (optional)') && h.includes('<summary>Sticker, voice note or link</summary>'));
  });
  await t('class card: running, closed within 14 days (with the missing list), older one gone', () => {
    const B = tea(); B.T.setAsg([asg()]); assert.ok(/Active: HW SUN/.test(B.T.classCard('7h30')));
    B.T.setAsg([asg({ due: now - DAY })]); const c = B.T.classCard('7h30');
    assert.ok(c.includes('Closed: HW SUN') && c.includes('2 of 2 not finished') && c.includes('data-act="asg-copy"'), c);
    assert.ok(c.indexOf('</button><button class="cgear"') > 0 && c.indexOf('asgowe') > c.indexOf('cgear'), 'not inside another button');
    B.T.setAsg([asg({ start: now - 30 * DAY, due: now - 20 * DAY })]); assert.ok(/No active assignment/.test(B.T.classCard('7h30')));
  });
  await t('missing list: only the students who still owe work', () => {
    const B = tea(), a = asg({ due: now - DAY });
    B.T.setAttempts([{ id: 'l', email: 'lan@x.com', ex: 'l1', ts: now - 2 * DAY, score: 6, total: 6, answered: 6, required: 6, blank: 0, items: [] }]); B.T.setAsg([a]);
    const txt = B.T.asgOweText(a); assert.ok(/1\. Minh/.test(txt) && !/Lan/.test(txt), txt);
    assert.ok(B.T.asgRow(a).includes(' · 1 not finished'));
  });
  await t('Dashboard: the two things to do come first, then the homework of each class', () => {
    const B = tea(); B.T.setAsg([asg()]); B.T.showTab('dash'); const h = B.el('v-dash').innerHTML;
    assert.ok(/<b class="mono">2<\/b><span>submissions to mark/.test(h) && /<b class="mono">2<\/b><span>students not finished/.test(h), h.slice(0, 1200));
    assert.ok(h.indexOf('todocard') < h.indexOf('Homework, current or latest per class') && h.indexOf('Homework, current or latest per class') < h.indexOf('dhero'));
    assert.ok(/<button id="fMore"[^>]*aria-expanded="false">More filters</.test(h) && (h.match(/class="field fx"/g) || []).length === 4);
    B.press({ act: 'dmore' }); assert.ok(B.el('v-dash').innerHTML.includes('class="filters open"'));
  });
  await t('assistant: "Still owed" first, the report above the table, reminder for an open deadline', () => {
    const B = boot({ hooks: HOOKS, user: { name: 'As', email: 'as@x.com', role: 'assistant' } }), H = B.T.HWA; assert.strictEqual(H.st, 'owed');
    H.data = { now, from: now - 9e8, classes: ['7h30'], students: [{ key: 'k1', name: 'An', cls: '7h30' }, { key: 'k2', name: 'Binh', cls: '7h30' }], notes: {},
      assignments: [{ id: 'a1', cls: '7h30', name: 'HW1', start: now - 5e8, due: now + 1e8, ex: ['w1'], ext: [] }], status: { a1: { k1: { st: 'done', due: now + 1e8 }, k2: { st: 'pending', due: now + 1e8 } } } };
    H.view = 'missing'; B.T.renderHwa(); let h = B.el('v-hwa').innerHTML;
    assert.ok(/<option value="owed" selected>Still owed/.test(h) && /<td>Binh /.test(h) && !/<td>An /.test(h)); assert.ok(h.indexOf('hwa-rep') < h.indexOf('class="hwa-t"'));
    H.data.status.a1.k2.st = 'done'; B.T.renderHwa(); assert.ok(B.el('v-hwa').innerHTML.includes('Nobody owes homework here.'));
    H.data.status.a1.k2.st = 'pending'; H.view = 'overview'; B.T.renderHwa(); h = B.el('v-hwa').innerHTML;
    assert.ok(h.includes('>Open reminder<') && /data-act="hwa-go" data-tab="hwa-miss"/.test(h) && !h.includes('One piece'));
  });
  await t('assistant: the report opens on a homework that has someone to list', () => {
    const B = boot({ hooks: HOOKS, user: { name: 'As', email: 'as@x.com', role: 'assistant' } }), H = B.T.HWA;
    const A = (id, due) => ({ id, cls: '7h30', name: id, start: now - 9e8, due, ex: ['w1'], ext: [] }), S = (st, due) => ({ k1: { st, due } });
    H.data = { now, from: now - 9e8, classes: ['7h30'], students: [{ key: 'k1', name: 'An', cls: '7h30' }], notes: {}, assignments: [A('open', now + 1e8), A('later', now + 5e8), A('clean', now - 1e8), A('owing', now - 5e8)],
      status: { open: S('pending', now + 1e8), later: S('pending', now + 5e8), clean: S('done', now - 1e8), owing: S('missing', now - 5e8) } };
    H.view = 'missing'; const draw = () => { B.T.renderHwa(); return B.el('v-hwa').innerHTML; }, picked = (h) => (h.match(/id="hwaRepAsg">[\s\S]*?<option value="(\w+)" selected/) || [])[1];
    assert.strictEqual(picked(draw()), 'owing'); H.rep.mode = 'reminder'; assert.strictEqual(picked(draw()), 'open');
    H.rep.asg = 'clean'; assert.strictEqual(picked(draw()), 'clean'); H.rep.asg = 'gone'; assert.strictEqual(picked(draw()), 'open');
    assert.ok(/id="hwaRepTxt" class="hwa-txt" rows="7"/.test(draw()));
  });
  await t('small things: last chart label, "Taken" slot, "Pick a slot", Admin phone layout', () => {
    assert.ok(html.includes("text-anchor=\"'+(j===wks.length-1?'end':'middle')+'\">'") && html.includes("(id?' · Taken':' · Empty')") && !html.includes('Pick a free slot'));
    assert.ok(html.includes('.adt.people td[data-l]::before{content:none}'));
    const B = boot({ hooks: HOOKS }); B.T.showTab('admin'); assert.ok(/<h1>Admin<\/h1>/.test(B.el('v-admin').innerHTML) && /aria-pressed="true">Users</.test(B.el('v-admin').innerHTML));
  });
  if (failed) { console.log(failed + ' failed'); process.exit(1); }
  console.log('All redesign-4 tests passed');
})();
