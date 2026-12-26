// Sign out: one change of screen (app -> sign-in page), no half-drawn sign-in page, nobody signed in again by a late refusal.
// Run: node tests/sign-out.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { boot, html, ROOT } = require('./app-harness.js');
const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const back = fs.readFileSync(path.join(ROOT, 'md-backend.js'), 'utf8');
const HOOKS = 'signIn:signIn,get U(){return U},get OUT(){return OUT}';
(async () => {
  // real site: the app screen stays until the reload; a slow sign-out shows "Signing out…", then a Reload button
  let L = {}; const q = (n) => ({ where: () => q(n), onSnapshot: (o, ok, err) => { L[n] = { ok, err }; return () => {}; }, doc: () => ({ get: () => Promise.resolve({ exists: false }), onSnapshot: () => () => {} }) });
  const B = boot({ hooks: HOOKS, user: STU, db: { collection: q, doc: () => q('d').doc() } }); await B.flush();
  L.roster.ok({ docs: [{ id: STU.email, data: () => ({ email: STU.email, name: 'An', cls: '7h30', role: 'student' }) }] }); await B.flush();
  B.T.showTab('ranks'); const later = []; B.W.setTimeout = (f, ms) => { later.push([ms, f]); return 1; };
  const attr = {}; B.el('v-login').setAttribute = (k, v) => { attr[k] = v; }; B.el('v-login').hidden = true;
  B.press({ act: 'logout' });
  assert.strictEqual(B.T.U, null); assert.strictEqual(B.T.OUT, true); assert.strictEqual(B.store['md-email'], '');
  assert.strictEqual(B.el('v-login').hidden, true, 'the sign-in page is not drawn before the reload'); assert.strictEqual(B.el('v-ranks').hidden, false);
  Object.keys(L).forEach((k) => { if (L[k].err) L[k].err(new Error('permission-denied')); }); await B.flush();
  assert.ok(!/Connection lost/.test(B.toast()), 'no error message for a sign-out');
  assert.strictEqual(B.T.U, null, 'a late refusal does not sign in again'); assert.strictEqual(B.store['md-email'], '', 'or the next load would show Loading…');
  assert.strictEqual(B.T.signIn(STU.email), false); assert.strictEqual(B.el('v-ranks').hidden, false);
  later.find((x) => x[0] === 700)[1](); assert.strictEqual(attr['data-wait'], 'out'); assert.strictEqual(B.el('v-login').hidden, false);
  later.find((x) => x[0] === 8000)[1](); assert.strictEqual(attr['data-wait'], 'slow');
  // demo: no reload, the sign-in page at once
  const D = boot({ demo: true, hooks: HOOKS, user: STU }); D.T.showTab('library'); D.press({ act: 'logout' }); assert.strictEqual(D.T.OUT, false); assert.strictEqual(D.el('v-login').hidden, false);
  // first paint of the sign-in page: no top bar, no demo form, the box only when complete
  assert.ok(html.includes('<body class="lg">') && html.includes('<form id="loginForm" hidden>') && html.includes('<div class="demo-ids" hidden>'));
  assert.ok(html.includes('#v-login:not([data-wait]):not([data-ready]) .login{visibility:hidden}'));
  assert.strictEqual((html.match(/addEventListener\('beforeunload',function\(e\)\{if\(!OUT&&/g) || []).length, (html.match(/addEventListener\('beforeunload'/g) || []).length, 'no "Leave site?" after a confirmed sign-out');
  // md-backend.js: the form is built while the page is still loading; sign out reloads once, even if signOut fails; a stale email needs no reload
  for (const fail of [false, true]) {
    const made = [], on = {}, login = { a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } }; let reloads = 0, onUser;
    const el = (tag) => ({ tagName: tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; if (k === 'id') this.id = v; }, appendChild(c) { made.push(c); if (c.src) setImmediate(() => c.onload()); }, insertBefore(c) { made.push(c); }, addEventListener() {}, querySelector: () => null });
    const card = el('div'), ls = { 'md-email': 'old@x.com' };
    const doc = { readyState: 'loading', head: el('head'), createElement: el, createTextNode: () => el('#t'), querySelector: (s) => (s === '#v-login .login' ? card : null), getElementById: (id) => (id === 'v-login' ? login : made.find((x) => x.id === id) || null), addEventListener: (t, f) => { on[t] = f; } };
    const auth = { onAuthStateChanged: (f) => { onUser = f; }, signOut: () => (fail ? Promise.reject(new Error('x')) : Promise.resolve()) };
    const W = { document: doc, console, setInterval: () => 0, location: { search: '', reload() { reloads++; } }, firebase: { initializeApp() {}, auth: () => auth }, MD_CONFIG: { demo: false, api: '/api', firebase: {} },
      sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, localStorage: { getItem: (k) => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } },
      fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ env: 'production', ok: true, problems: [] }) }) };
    W.window = W; vm.runInContext(back, vm.createContext(W));
    assert.ok(made.some((x) => x.id === 'mdAuth') && login.a['data-ready'] === '', 'built before DOMContentLoaded');
    on.DOMContentLoaded(); for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
    assert.strictEqual(made.filter((x) => x.id === 'mdAuth').length, 1);
    login.a['data-wait'] = ''; onUser(null); assert.strictEqual(reloads, 0); assert.ok(!('data-wait' in login.a) && !ls['md-email']);
    on.click({ target: { closest: () => ({}) } }); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); assert.strictEqual(reloads, 1);
  }
  console.log('sign-out: OK');
})().catch((e) => { console.error(e); process.exit(1); });
