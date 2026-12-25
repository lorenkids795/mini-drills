// A student changes their own password: Settings row, reminder on Home, #pwModal (index.html) and MD_CHANGEPW / tmpPw (md-backend.js).
// Run: node tests/change-password-ui.test.js   (Node built-ins only)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { boot, html, ROOT } = require('./app-harness');
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const flush = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };

const UNSURE = 'We could not confirm the change. Check your internet and try again. If your current password no longer works, use the new one.';
const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: 'IELTS A' };
function app(user, opt) {
  opt = opt || {};
  const B = boot({ user: user || STU, demo: !!opt.demo, hooks: 'refreshLive:refreshLive' });
  const W = B.W, kept = {}, sent = [];
  W.sessionStorage = { getItem: (k) => (k in kept ? kept[k] : null), setItem: (k, v) => { kept[k] = String(v); }, removeItem: (k) => { delete kept[k]; } };
  W.document.body.insertAdjacentHTML = (pos, h) => {
    ['pwCur', 'pwN1', 'pwN2', 'pwOk', 'pwMsg', 'pwCurErr', 'pwN1Err', 'pwN2Err'].forEach((id) => { const e = B.el(id); e.value = ''; e.textContent = ''; e.disabled = false; e.readOnly = false; });
    B.el('pwOk').textContent = 'Change password';
    const m = B.el('pwModal'); m.innerHTML = h; m.remove = () => { m.innerHTML = ''; };
  };
  if (opt.tmp) W.MD_USER.tmpPw = true;
  // the server answer is settled by the test: ok() / no({status, code, message})
  if (!opt.demo) W.MD_CHANGEPW = (a, b) => new Promise((ok, no) => { sent.push({ a, b, ok: () => { W.MD_USER.tmpPw = false; ok(); }, no }); });
  const open = () => !!B.el('pwModal').innerHTML;
  const fill = (cur, n1, n2) => { B.el('pwCur').value = cur; B.el('pwN1').value = n1; B.el('pwN2').value = n2; };
  const text = (id) => B.el(id).textContent;
  const home = () => { B.T.showTab('library'); return B.el('libBody').innerHTML; };
  const send = () => B.press({ act: 'pw-ok' });
  return { B, W, sent, kept, open, fill, text, home, send };
}
const openBox = (opt) => { const A = app(STU, opt); A.B.press({ act: 'pw-open' }); assert.ok(A.open(), 'dialog is open'); return A; };

(async () => {
  await t('Settings has the Password row; the dialog has three password fields with the right autocomplete', () => {
    const A = app(); A.B.T.showTab('set');
    assert.ok(/data-act="pw-open">Change password</.test(A.B.el('v-set').innerHTML));
    A.B.press({ act: 'pw-open' }); const h = A.B.el('pwModal').innerHTML;
    assert.ok(/id="pwCur" type="password" autocomplete="current-password"/.test(h));
    assert.strictEqual((h.match(/autocomplete="new-password"/g) || []).length, 2);
    assert.ok(/var DLG_IDS=\['pwModal',/.test(html), 'focus is kept inside the box');
  });
  await t('success: one request, told only after the server said ok, box closed, fields emptied, reminder gone, still signed in', async () => {
    const A = app(STU, { tmp: true }); assert.ok(A.home().includes('pwnote')); A.B.press({ act: 'pw-open' });
    A.fill('oldpass1', 'newpass1', 'newpass1'); A.send();
    assert.deepStrictEqual([A.sent.length, A.sent[0].a, A.sent[0].b], [1, 'oldpass1', 'newpass1']);
    assert.strictEqual(A.B.el('pwOk').disabled, true); assert.strictEqual(A.text('pwOk'), 'Saving…'); assert.strictEqual(A.B.el('pwN1').readOnly, true);
    await flush(); assert.ok(A.open()); assert.ok(!/Password changed/.test(A.B.toast()));
    A.sent[0].ok(); await flush();
    assert.ok(!A.open()); assert.strictEqual(A.B.toast(), 'Password changed. Use the new one next time you sign in.');
    ['pwCur', 'pwN1', 'pwN2'].forEach((id) => assert.strictEqual(A.B.el(id).value, ''));
    assert.ok(!A.B.el('libBody').innerHTML.includes('pwnote')); assert.ok(!A.home().includes('pwnote'));
    assert.strictEqual(A.B.el('v-login').hidden, true);
  });
  await t('checks before sending: empty, too short, same as current, the two new ones differ', () => {
    const A = openBox();
    [['', 'newpass1', 'newpass1', 'pwCurErr', 'Enter your current password.'], ['oldpass1', '12345', '12345', 'pwN1Err', 'Use at least 6 characters.'],
      ['oldpass1', 'oldpass1', 'oldpass1', 'pwN1Err', 'Choose a password different from your current one.'], ['oldpass1', 'newpass1', 'newpass2', 'pwN2Err', 'The two new passwords are not the same.']]
      .forEach((c) => { A.fill(c[0], c[1], c[2]); A.send(); assert.strictEqual(A.text(c[3]), c[4]); });
    assert.strictEqual(A.sent.length, 0);
  });
  const failing = async (err, id, want) => {
    const A = openBox({ tmp: true }); A.fill('oldpass1', 'newpass1', 'newpass1'); A.send(); A.sent[0].no(err); await flush();
    assert.ok(A.open()); assert.strictEqual(A.text(id), want); assert.strictEqual(A.B.el('pwN1').value, 'newpass1', 'what was typed stays');
    assert.strictEqual(A.B.el('pwOk').disabled, false); assert.strictEqual(A.B.el('pwN1').readOnly, false);
    assert.ok(!/Password changed/.test(A.B.toast())); assert.ok(A.home().includes('pwnote'), 'still reminded');
  };
  await t('wrong current password', () => failing({ status: 403, code: 'oldpw', message: 'x' }, 'pwCurErr', 'Your current password is wrong.'));
  await t('429', () => failing({ status: 429, message: 'Too many tries. Wait 15 minutes and try again.' }, 'pwMsg', 'Too many tries. Wait 15 minutes and try again.'));
  await t('network failure', () => failing({ status: 0 }, 'pwMsg', UNSURE));
  await t('200 with a broken body, or a 5xx without {error}: not confirmed, never "not changed"', async () => {
    await failing({ status: 200, message: '' }, 'pwMsg', UNSURE); await failing({ status: 502, message: '' }, 'pwMsg', UNSURE);
    const A = openBox(); A.fill('oldpass1', 'newpass1', 'newpass1'); A.send(); A.B.press({ act: 'pw-close' }); A.sent[0].no({ status: 200 }); await flush();
    assert.strictEqual(A.B.toast(), 'The password change is not confirmed.');
  });
  await t('a server error with {error} keeps the server sentence', () => failing({ status: 500, message: 'Server says no.' }, 'pwMsg', 'Server says no.'));
  await t('× on the reminder moves focus to Home', () => {
    const A = app(STU, { tmp: true }); A.home(); let got = 0; const h2 = { setAttribute(k, v) { this[k] = v; }, focus() { got++; } };
    A.B.el('libBody').querySelector = (s) => (s === 'h2' ? h2 : null);
    A.B.press({ act: 'pw-later' }); assert.strictEqual(got, 1); assert.strictEqual(h2.tabindex, '-1');
  });
  await t('session ended (401)', () => failing({ status: 401 }, 'pwMsg', 'Your session ended. Sign out, sign in again, then change your password.'));
  await t('pressing twice sends one request, also after closing and opening again', async () => {
    const A = openBox(); A.fill('oldpass1', 'newpass1', 'newpass1'); A.send(); A.send(); assert.strictEqual(A.sent.length, 1);
    A.B.press({ act: 'pw-close' }); assert.ok(!A.open()); assert.strictEqual(A.B.el('pwN1').value, '');
    A.B.press({ act: 'pw-open' }); assert.ok(!A.open()); assert.strictEqual(A.sent.length, 1);
    A.sent[0].no({ status: 0 }); await flush(); assert.strictEqual(A.B.toast(), 'The password change is not confirmed.');
    A.B.press({ act: 'pw-open' }); assert.ok(A.open());
  });
  await t('Esc closes and empties; Enter sends', () => {
    const A = openBox(); A.fill('oldpass1', 'newpass1', 'newpass1'); A.B.fire('keydown', A.B.el('pwN2'), { key: 'Enter' }); assert.strictEqual(A.sent.length, 1);
    A.B.fire('keydown', A.B.el('pwN2'), { key: 'Escape' }); assert.ok(!A.open()); assert.strictEqual(A.B.el('pwCur').value, '');
  });
  await t('a live redraw keeps the box and what is typed', () => {
    const A = openBox(); A.fill('oldpass1', 'newp', ''); const before = A.B.el('pwModal').innerHTML; A.B.T.refreshLive();
    assert.strictEqual(A.B.el('pwModal').innerHTML, before); assert.strictEqual(A.B.el('pwN1').value, 'newp');
  });
  await t('reminder: only with tmpPw, appears on a redraw when whoami answers late, × hides it for this session only', () => {
    const A = app(); assert.ok(!A.home().includes('pwnote'));
    A.W.MD_USER.tmpPw = true; A.B.T.refreshLive(); assert.ok(A.B.el('libBody').innerHTML.includes('data-act="pw-later"'));
    A.B.press({ act: 'pw-later' }); assert.ok(!A.B.el('libBody').innerHTML.includes('pwnote')); assert.strictEqual(A.kept['md-pwlater'], STU.email);
    delete A.kept['md-pwlater']; assert.ok(A.home().includes('pwnote'), 'a new session reminds again');
  });
  await t('teachers and admin see neither the row nor the reminder, and cannot open the box', () => {
    [{ name: 'T', email: 't@x.com', role: 'teacher' }, { name: 'Admin', email: 'admin@x.com', role: 'teacher', adm: true }].forEach((u) => {
      const A = app(u, { tmp: true }); assert.ok(!A.home().includes('pwnote'));
      A.B.T.showTab('set'); assert.ok(!A.B.el('v-set').innerHTML.includes('pw-open'));
      A.B.press({ act: 'pw-open' }); assert.ok(!A.open());
    });
  });
  await t('demo: no API call', async () => {
    const A = openBox({ demo: true }); const n = A.W.calls.length; A.fill('oldpass1', 'newpass1', 'newpass1'); A.send(); await flush();
    assert.strictEqual(A.W.calls.length, n); assert.ok(!A.open()); assert.strictEqual(A.B.toast(), 'Demo: nothing was saved.');
  });

  // ---- md-backend.js: the real file with a tiny fake Firebase
  async function backend(answer, whoami) {
    const timers = [], calls = [], doc = { readyState: 'complete', head: { appendChild: (s) => setImmediate(s.onload) }, createElement: () => ({}), getElementById: () => null, querySelector: () => null, addEventListener() {} };
    let onUser;
    const user = { getIdToken: () => Promise.resolve('tok'), getIdTokenResult: () => Promise.resolve({ token: 'tok', claims: { em: 'an@x.com', role: 'student', nm: 'An' } }) };
    const auth = { currentUser: user, onAuthStateChanged: (f) => { onUser = f; }, signOut: () => Promise.resolve() };
    const res = (status, body) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
    const W = { document: doc, console, Promise, setTimeout: (f, ms) => timers.push({ f, ms }), clearTimeout: (n) => { if (timers[n - 1]) timers[n - 1].off = true; }, setInterval: () => 0, location: { reload() {}, search: '' }, MD_CONFIG: { demo: false, api: '/api', firebase: {} },
      firebase: { initializeApp() {}, auth: () => auth, firestore: () => ({}) }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      fetch: (url, o) => { calls.push({ url, o }); if (url === '/api/changepw') return answer(res); if (url === '/api/whoami') return res(200, Object.assign({ role: 'student' }, whoami)); return res(200, { env: 'production', ok: true }); } };
    W.window = W;
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'md-backend.js'), 'utf8'), vm.createContext(W));
    await flush(); onUser(user); await flush();
    return { W, calls, timers };
  }
  await t('whoami tmpPw reaches MD_USER', async () => {
    assert.strictEqual((await backend(null, { tmpPw: true })).W.MD_USER.tmpPw, true);
    assert.strictEqual((await backend(null, {})).W.MD_USER.tmpPw, false);
  });
  await t('MD_CHANGEPW: Bearer token and body; resolves only on {ok:true}', async () => {
    const B = await backend((res) => res(200, { ok: true }), { tmpPw: true }); await B.W.MD_CHANGEPW('a1', 'b2');
    const c = B.calls.filter((x) => x.url === '/api/changepw')[0];
    assert.strictEqual(c.o.method, 'POST'); assert.strictEqual(c.o.headers.Authorization, 'Bearer tok');
    assert.deepStrictEqual(JSON.parse(c.o.body), { oldPassword: 'a1', newPassword: 'b2' }); assert.strictEqual(B.W.MD_USER.tmpPw, false);
  });
  await t('MD_CHANGEPW: errors carry status / code; no answer = status 0', async () => {
    const got = async (answer) => { const B = await backend(answer, { tmpPw: true }); try { await B.W.MD_CHANGEPW('a', 'b'); } catch (e) { assert.strictEqual(B.W.MD_USER.tmpPw, true); return [e.status, e.code]; } return 'resolved'; };
    assert.deepStrictEqual(await got((res) => res(403, { error: 'no', code: 'oldpw' })), [403, 'oldpw']);
    assert.deepStrictEqual(await got((res) => res(200, {})), [200, '']);
    assert.deepStrictEqual(await got(() => Promise.reject(new Error('net'))), [0, '']);
  });
  await t('MD_CHANGEPW: 30 s time limit = status 0; a late answer changes nothing', async () => {
    let late; const B = await backend((res) => new Promise((r) => { late = () => r(res(200, { ok: true })); }), { tmpPw: true });
    const seen = []; B.W.MD_CHANGEPW('a', 'b').then(() => seen.push('ok'), (e) => seen.push(e.status)); await flush();
    const timer = B.timers.filter((x) => x.ms === 30000)[0]; assert.ok(timer && !timer.off); timer.f(); await flush();
    assert.deepStrictEqual(seen, [0]); late(); await flush();
    assert.deepStrictEqual(seen, [0]); assert.strictEqual(B.W.MD_USER.tmpPw, true);
  });
  await t('passwords are never stored or logged', () => {
    const a = html.indexOf('var PW=null,PWBUSY'), block = html.slice(a, html.indexOf('/* ---------- Shell ---------- */', a));
    assert.ok(a > 0); assert.ok(!/console\.|localStorage|lsSet/.test(block)); assert.strictEqual((block.match(/sessionStorage\.setItem\('[^']*',[^)]*\)/g) || []).join(), "sessionStorage.setItem('md-pwlater',U.email)");
  });
  console.log(out.join('\n')); console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
