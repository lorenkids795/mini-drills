/* Admin › Users › ⋯ › Edit class (back in the menu). Real app script (tests/app-harness.js). Run: node tests/edit-class.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }
const HOOKS = 'get AD(){return AD},renderAdmin:renderAdmin,adMenuItems:adMenuItems,classNorm:classNorm,seed:function(r){rosterDocs=r}';
const USER = () => ({ email: 'k@x.com', name: 'K', role: 'student', cls: '17h', course: 'Grade 11', status: 'active', hasPassword: true });

function app(answer) {
  const B = boot({ hooks: HOOKS, visible: true }); const AD = B.T.AD, sent = [];
  AD.sub = 'users'; AD.locked = false; AD.ver = 'x'; B.T.seed([{ email: 'k@x.com', name: 'K', role: 'student', cls: '17h' }]); AD.users = [{ email: 't1@x.com', name: 'Cô Nhi', role: 'teacher' }, { email: 't2@x.com', name: 'Ms. Lan', role: 'teacher' }, USER(), Object.assign(USER(), { email: 'm@x.com', name: 'M', cls: '15h' })]; B.T.showTab('admin');
  B.W.fetch = (url, opt) => { sent.push({ url: String(url), body: opt && opt.body ? JSON.parse(opt.body) : null });
    const a = /admin\/class$/.test(url) ? (answer || { status: 200, body: { ok: true, cls: JSON.parse(opt.body).cls } }) : { status: 200, body: { users: AD.users, ok: true } };
    return Promise.resolve({ ok: a.status < 300, status: a.status, json: () => Promise.resolve(a.body) }); };
  const open = () => { B.press({ act: 'ad-cls', email: 'k@x.com' }); B.el('adClsIn').value = '17h'; B.el('adCrsIn').value = 'Grade 11'; B.el('adTchIn').value = ''; };
  const calls = () => sent.filter((c) => /admin\/class$/.test(c.url));
  const msg = () => B.el('adMMsg').textContent;
  return { B, AD, open, calls, msg };
}

(async () => {
  await t('only students in Users have it, right after Change password', () => {
    const B = boot({ hooks: HOOKS }); const items = (o, ctx) => B.T.adMenuItems(Object.assign(USER(), o), ctx || 'users').map((x) => x[0]);
    assert.strictEqual(items({}).slice(0, 2).join(), 'ad-pw,ad-cls');
    assert.ok(items({ status: 'paused' }).includes('ad-cls') && items({ tester: true }).includes('ad-cls'));
    for (const o of [{ role: 'teacher' }, { role: 'assistant' }, { role: 'admin' }, { status: 'moved' }, { status: 'kicked' }]) assert.ok(!items(o).includes('ad-cls'), JSON.stringify(o));
    assert.ok(!items({}, 'teachers').includes('ad-cls'));
  });
  await t('save sends {email, cls, course, teacher} once, even pressed twice; the list is updated', async () => {
    const x = app(); x.open(); assert.ok(x.B.el('adModalRoot').innerHTML.includes('data-act="ad-ok"') && !x.B.el('adModalRoot').innerHTML.includes('class="btn pri hold"'), 'ordinary button');
    x.B.el('adClsIn').value = ' 15H '; x.B.press({ act: 'ad-ok' }); x.B.press({ act: 'ad-ok' }); await x.B.flush();
    assert.strictEqual(x.calls().length, 1); assert.deepStrictEqual(x.calls()[0].body, { email: 'k@x.com', cls: '15h', course: 'Grade 11', teacher: '' });
    assert.strictEqual(x.AD.users.filter((u) => u.email === 'k@x.com')[0].cls, '15h'); assert.strictEqual(x.AD.modal, null); assert.ok(/K moved to 15h\./.test(x.B.toast()), x.B.toast());
  });
  await t('blank or nothing changed: said in the box, no call', async () => {
    const x = app(); x.open(); x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.msg(), 'Nothing to change.');
    x.B.el('adClsIn').value = '17:00'; x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.msg(), 'Nothing to change.');
    x.B.el('adClsIn').value = '   '; x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.msg(), 'Choose a class.');
    assert.strictEqual(x.calls().length, 0); assert.ok(x.AD.modal);
    x.B.el('adClsIn').value = '17h'; x.B.el('adCrsIn').value = 'Grade 12'; x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.calls().length, 1, 'course alone can change');
  });
  await t('a class name nobody has is flagged while typing, and can still be saved', async () => {
    const x = app(); x.open(); const type = (v) => { x.B.el('adClsIn').value = v; x.B.input(x.B.el('adClsIn')); return x.B.el('adClsNew'); };
    assert.ok(x.B.el('adModalRoot').innerHTML.includes('id="adClsNew" role="status" hidden'));
    let w = type('18h'); assert.ok(!w.hidden && w.textContent.startsWith('New class: “18h”'), w.textContent);
    w = type('15H'); assert.ok(w.hidden && w.textContent === ''); w = type(''); assert.ok(w.hidden);
    type('18h'); x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.calls()[0].body.cls, '18h');
  });
  await t('teacher: suggested from the new class, not over the admin’s own pick, and a teacher change alone saves', async () => {
    const x = app(); x.B.T.seed([{ email: 'k@x.com', name: 'K', role: 'student', cls: '17h', teacher: 'Ms. Lan' }, { email: 'm@x.com', name: 'M', role: 'student', cls: '15h', teacher: 'Cô Nhi' }]);
    x.B.press({ act: 'ad-cls', email: 'k@x.com' }); const tc = x.B.el('adTchIn'), cls = x.B.el('adClsIn'); x.B.el('adCrsIn').value = 'Grade 11';
    const box = x.B.el('adModalRoot').innerHTML; assert.ok(box.includes('No teacher set') && box.includes('<option value="Cô Nhi">') && box.includes('<option value="Ms. Lan" selected>'), box);
    assert.strictEqual(tc.value, 'Ms. Lan');
    const type = (v) => { cls.value = v; x.B.input(cls); return tc.value; };
    assert.strictEqual(type('15h'), 'Cô Nhi'); assert.strictEqual(type('18h'), ''); assert.strictEqual(type('17h'), 'Ms. Lan');
    tc.value = 'Cô Nhi'; x.B.input(tc); assert.strictEqual(type('18h'), 'Cô Nhi', 'the admin’s pick is kept'); type('17h');
    x.B.press({ act: 'ad-ok' }); await x.B.flush();
    assert.deepStrictEqual(x.calls()[0].body, { email: 'k@x.com', cls: '17h', course: 'Grade 11', teacher: 'Cô Nhi' }); assert.strictEqual(x.B.toast(), 'Saved.');
  });
  await t('class list not loaded and teacher untouched: no teacher is sent, so the server keeps it', async () => {
    const x = app(); x.B.T.seed([]); x.open(); x.B.el('adClsIn').value = '15h'; x.B.press({ act: 'ad-ok' }); await x.B.flush();
    assert.deepStrictEqual(x.calls()[0].body, { email: 'k@x.com', cls: '15h', course: 'Grade 11' });
  });
  await t('a server error stays in the box; the list is unchanged; the button works again', async () => {
    const x = app({ status: 500, body: { error: 'Could not save. Try again.' } }); x.open(); x.B.el('adClsIn').value = '15h';
    x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.msg(), 'Could not save. Try again.'); assert.ok(x.AD.modal);
    assert.strictEqual(x.AD.users.filter((u) => u.email === 'k@x.com')[0].cls, '17h');
    x.B.press({ act: 'ad-ok' }); await x.B.flush(); assert.strictEqual(x.calls().length, 2);
  });
  await t('the box says what really happens; the Guide names the button', () => {
    const x = app(); x.open(); ['Their work, XP and flashcards stay.', 'does not count as missing', 'Their app changes by itself.', 'class and teacher in the Google Sheet'].forEach((w) => assert.ok(x.B.el('adModalRoot').innerHTML.includes(w), w));
    assert.ok(html.includes('Admin → People → Users → bấm ⋯ ở dòng học sinh → Edit class') && html.includes('App của học sinh tự đổi lớp'));
    const B = boot({ hooks: HOOKS }); [['15H', '15h'], ['15:00', '15h'], ['3pm', '15h'], ['7h30', '7h30'], ['Test', 'Test']].forEach(([a, b]) => assert.strictEqual(B.T.classNorm(a), b, a));
  });
  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
