// Sign-in page v2 (md-backend.js login UI): the real file run in Node with a tiny fake DOM.
// States: student login · first time · teacher · teacher first time; role switched by text links; same /api calls as before.
// Run: node tests/sign-in.test.js   (Node built-ins only)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }

function mkEl(tag) {
  const e = { tagName: String(tag).toUpperCase(), children: [], attrs: {}, hidden: false, disabled: false, value: '', textContent: '', listeners: {}, style: {}, parentNode: null };
  e.setAttribute = (k, v) => { e.attrs[k] = String(v); if (k === 'hidden') e.hidden = true; if (k === 'disabled') e.disabled = true; if (k === 'id') e.id = String(v); };
  e.getAttribute = (k) => (k in e.attrs ? e.attrs[k] : null);
  e.removeAttribute = (k) => { delete e.attrs[k]; if (k === 'hidden') e.hidden = false; };
  e.appendChild = (c) => { c.parentNode = e; e.children.push(c); if (e.tagName === 'SELECT' && e.children.length === 1) e.value = c.attrs.value || ''; return c; };
  e.insertBefore = (c, ref) => { c.parentNode = e; const i = ref ? e.children.indexOf(ref) : -1; if (i < 0) e.children.push(c); else e.children.splice(i, 0, c); return c; };
  e.addEventListener = (ty, f) => { (e.listeners[ty] = e.listeners[ty] || []).push(f); };
  Object.defineProperty(e, 'innerHTML', { set() { e.children = []; }, get() { return ''; } });
  return e;
}
const walk = (e, f) => { f(e); e.children.forEach((c) => walk(c, f)); };
const text = (e) => { let s = e.textContent || ''; e.children.forEach((c) => { s += text(c); }); return s; };

function boot(fetchFn, cfg, envReply, search) { // cfg = MD_CONFIG (default production), envReply = what GET /api/env answers
  const card = mkEl('div'), host = mkEl('form'); host.setAttribute('id', 'loginForm'); card.appendChild(host);
  const byId = (id) => { let f = null; walk(card, (e) => { if (!f && e.id === id) f = e; }); return f; };
  const doc = { readyState: 'complete', head: mkEl('head'), createElement: mkEl, createTextNode: (s) => { const n = mkEl('#text'); n.textContent = s; return n; },
    getElementById: byId, querySelector: (s) => (s === '#v-login .login' ? card : s === '#loginForm' ? host : null), addEventListener() {} };
  const calls = [];
  const W = { document: doc, console, Promise, JSON, Object, Array, String, Error, encodeURIComponent, setInterval: () => 0, location: { reload() {}, search: search || '' },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    MD_CONFIG: cfg || { demo: false, api: '/api', firebase: {} },
    fetch: (url, opt) => { if (url === '/api/env') return Promise.resolve({ ok: true, json: () => Promise.resolve(envReply || { env: 'production', ok: true, problems: [] }) }); calls.push({ url, opt }); return fetchFn ? fetchFn(url, opt) : new Promise(() => {}); } };
  W.window = W;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'md-backend.js'), 'utf8'), vm.createContext(W), { filename: 'md-backend.js' });
  const root = byId('mdAuth');
  const visible = () => { const v = []; root.children.forEach((c) => { if (!c.hidden) v.push(c); }); return v; };
  const btn = (label) => { let f = null; walk(root, (e) => { if (!f && e.tagName === 'BUTTON' && e.textContent === label) f = e; }); assert.ok(f, 'no button ' + label); return f; };
  const shown = () => visible().map((c) => (c.tagName === 'FORM' ? 'form:' + c.children.filter((x) => x.attrs.class === 'field').map((x) => x.children[0].textContent).join('|') : c.tagName === 'BUTTON' ? c.attrs.class + ':' + c.textContent : c.tagName));
  return { card, root, byId, btn, shown, calls, W, doc };
}
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

(async () => {
  await t('UI is inserted before #loginForm in the .login box', () => { const B = boot(); assert.ok(B.root); assert.strictEqual(B.card.children.indexOf(B.root), 0); });
  await t('no Student / Teacher tab buttons', () => { const B = boot(); let tabs = 0; walk(B.root, (e) => { if (e.tagName === 'BUTTON' && /^(Student|Teacher)$/.test(e.textContent)) tabs++; }); assert.strictEqual(tabs, 0); });
  await t('state 1 (default): Email, Password, Sign in, First time…, link Teacher sign in', () => {
    const B = boot(); assert.deepStrictEqual(B.shown(), ['form:Email|Password', 'P', 'lgalt:First time here? Create your password', 'lglink:Teacher sign in']);
    assert.strictEqual(B.byId('sPass').attrs.placeholder, ''); assert.strictEqual(B.byId('sEmail').attrs.placeholder, 'you@example.com');
  });
  await t('state 3 (teacher): Email, Password, Sign in, link Sign in as student; no teacher first-time link', () => {
    const B = boot(); B.btn('Teacher sign in').onclick();
    assert.deepStrictEqual(B.shown(), ['form:Email|Password', 'P', 'lglink:Sign in as student']);
    B.btn('Sign in as student').onclick(); assert.strictEqual(B.shown()[0], 'form:Email|Password'); assert.ok(B.shown().includes('lglink:Teacher sign in'));
  });
  await t('state 2 (first time): Class code, Your name, Your email, Choose a password, Create my password, I already have a password', () => {
    const B = boot(); B.btn('First time here? Create your password').onclick();
    assert.deepStrictEqual(B.shown(), ['form:Class code|Your name|Your email|Choose a password', 'P', 'lgalt:I already have a password']);
    assert.strictEqual(B.byId('rPass').attrs.placeholder, 'At least 6 characters');
    B.btn('I already have a password').onclick(); assert.strictEqual(B.shown()[0], 'form:Email|Password');
  });
  const NAMES = (url) => (url.indexOf('/api/names?code=') === 0 ? (url === '/api/names?code=AB2C3D4E' ? Promise.resolve({ ok: true, json: () => Promise.resolve({ cls: 'A', title: 'Class A', names: [{ id: 'n1', name: 'An' }, { id: 'n2', name: 'Bình' }] }) }) : Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'This class code is not valid.' }) })) : new Promise(() => {}));
  await t('name list: disabled "Find your class first" until Find succeeds; code is normalised; title shown', async () => {
    const B = boot(NAMES); B.btn('First time here? Create your password').onclick(); await flush();
    const n = B.byId('rName'); assert.strictEqual(n.disabled, true); assert.strictEqual(n.children[0].textContent, 'Find your class first');
    B.byId('rCode').value = 'ab2c-3d4e'; B.btn('Find my class').onclick(); await flush();
    assert.strictEqual(B.calls[0].url, '/api/names?code=AB2C3D4E'); assert.strictEqual(n.disabled, false);
    assert.deepStrictEqual(n.children.map((o) => o.textContent), ['Choose your name', 'An', 'Bình']); assert.strictEqual(B.byId('rCode').value, 'AB2C3D4E');
  });
  await t('Find with a server error shows the server message and keeps the name list off', async () => {
    const B = boot(NAMES); B.btn('First time here? Create your password').onclick();
    B.byId('rCode').value = 'ZZZZZZZZ'; B.btn('Find my class').onclick(); await flush();
    assert.strictEqual(B.byId('authMsg').textContent, 'This class code is not valid.'); assert.strictEqual(B.byId('rName').disabled, true);
  });
  // ---- student UI audit S13 / S20
  await t('each view names itself in the heading; Forgot password line under Password', () => {
    const B = boot(); const h1 = mkEl('h1'); B.card.querySelector = (q) => (q === 'h1' ? h1 : null);
    B.btn('First time here? Create your password').onclick(); assert.strictEqual(h1.textContent, 'Create your password');
    B.btn('I already have a password').onclick(); assert.strictEqual(h1.textContent, 'Sign in');
    B.btn('Teacher sign in').onclick(); assert.strictEqual(h1.textContent, 'Teacher sign in');
    assert.ok(text(B.root).includes('Forgot your password? Ask your teacher for a new one.'));
  });
  const typed = async (B, v) => { B.byId('rCode').value = v; (B.byId('rCode').listeners.change || []).forEach((f) => f()); await flush(); };
  const lookups = (B) => B.calls.filter((c) => c.url.indexOf('/api/names') === 0).length;
  await t('a full code is looked up by itself, once; then the name box gets the focus unless the person moved on', async () => {
    const B = boot(NAMES); B.btn('First time here? Create your password').onclick(); let got = 0; B.byId('rName').focus = () => got++;
    await typed(B, 'AB2C'); assert.strictEqual(lookups(B), 0);
    await typed(B, 'ab2c3d4e'); assert.strictEqual(lookups(B), 1); assert.strictEqual(got, 1);
    B.btn('Find my class').onclick(); await typed(B, 'AB2C3D4E'); assert.strictEqual(lookups(B), 1, 'once per code');
    await typed(B, 'ZZZZZZZZ'); await typed(B, 'ab2c3d4e'); assert.strictEqual(lookups(B), 2); assert.strictEqual(B.byId('rName').disabled, false);
    const C = boot(NAMES); C.btn('First time here? Create your password').onclick(); let stolen = 0; C.byId('rName').focus = () => stolen++; C.doc.activeElement = C.byId('rEmail');
    await typed(C, 'AB2C3D4E'); assert.strictEqual(stolen, 0);
  });
  await t('409 about the name: the list is loaded again once, email and password stay, the name must be chosen again; other errors load nothing', async () => {
    const go = async (status, error) => {
      const B = boot((url) => (url === '/api/register' ? Promise.resolve({ ok: false, status, json: () => Promise.resolve({ error }) }) : NAMES(url)));
      B.btn('First time here? Create your password').onclick(); B.byId('rCode').value = 'AB2C3D4E'; B.btn('Find my class').onclick(); await flush();
      B.byId('rName').value = 'n1'; B.byId('rEmail').value = 'me@x.com'; B.byId('rPass').value = 'secret12';
      B.root.children.filter((c) => c.tagName === 'FORM')[1].onsubmit({ preventDefault() {} }); await flush(); return B;
    };
    for (const e of ['That name was already taken. Pick it again from the list, or ask your teacher.', 'That name is no longer on the class list. Reload the page and pick again.', 'That name was just taken. Reload and pick again.']) {
      const B = await go(409, e);
      assert.strictEqual(lookups(B), 2, e); assert.strictEqual(B.byId('rEmail').value, 'me@x.com'); assert.strictEqual(B.byId('rPass').value, 'secret12');
      assert.strictEqual(B.byId('rName').disabled, false); assert.strictEqual(B.byId('rName').children[0].textContent, 'Choose your name');
      assert.strictEqual(B.byId('authMsg').textContent, 'That name is no longer available. Choose your name again.');
    }
    for (const [s, e] of [[409, 'We could not create this account. If you already have a password, use Sign in. If not, ask your teacher.'], [429, 'Too many sign-ups from this network. Try again later.'], [503, 'Could not read the class list. Try again in a minute.'], [400, 'Enter a valid email.']]) {
      const B = await go(s, e); assert.strictEqual(lookups(B), 1, e); assert.strictEqual(B.byId('authMsg').textContent, e);
    }
  });
  await t('after a failed sign-up, Find my class fetches a fresh name list', async () => {
    const B = boot((url) => (url === '/api/register' ? Promise.resolve({ ok: false, status: 409, json: () => Promise.resolve({ error: 'Name taken.' }) }) : NAMES(url)));
    B.btn('First time here? Create your password').onclick(); B.byId('rCode').value = 'AB2C3D4E'; B.btn('Find my class').onclick(); await flush();
    B.root.children.filter((c) => c.tagName === 'FORM')[1].onsubmit({ preventDefault() {} }); await flush();
    B.btn('Find my class').onclick(); await flush();
    assert.strictEqual(B.calls.filter((c) => c.url.indexOf('/api/names') === 0).length, 2);
  });
  // ---- environment guard (staging never reaches production)
  const STGCFG = (fb, err) => ({ demo: false, env: 'staging', api: '/api', teachers: [], firebase: fb, envError: err || '' });
  const FB = { apiKey: 'AIzaSyB000000000000000000000000000000', authDomain: 'md-stg.firebaseapp.com', projectId: 'md-stg', appId: '1:5:web:ab' };
  const tryLogin = async (B) => { B.byId('sEmail').value = 'a@b.c'; B.byId('sPass').value = 'secret1'; B.root.children.find((c) => c.tagName === 'FORM').onsubmit({ preventDefault() {} }); await flush(); };
  await t('staging without its own Firebase settings: Firebase never loads, sign-in refused with the reason, STAGING badge', async () => {
    const B = boot(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ token: 'x' }) }), STGCFG(null, 'missing Preview variable(s): FIREBASE_PROJECT_ID'), { env: 'staging', ok: false, problems: ['x'] });
    await flush(); assert.strictEqual(B.doc.head.children.length, 0, 'no Firebase script added');
    await tryLogin(B); assert.strictEqual(B.calls.filter((c) => c.url === '/api/login').length, 0, 'nothing posted');
    assert.ok(/STAGING site and it is not set up yet \(missing Preview variable/.test(B.byId('authMsg').textContent), B.byId('authMsg').textContent);
  });
  await t('staging app + a server that is production / another project / not ok → sign-in refused, nothing posted', async () => {
    for (const rep of [{ env: 'production', ok: true, problems: [] }, { env: 'staging', ok: true, serverProject: 'other', problems: [] }, { env: 'staging', ok: false, serverProject: 'md-stg', problems: ['the KV namespace already holds data and has no staging marker'] }]) {
      const B = boot(() => Promise.resolve({ ok: true, json: () => Promise.resolve({}) }), STGCFG(FB), rep); await tryLogin(B);
      assert.strictEqual(B.calls.filter((c) => c.url === '/api/login').length, 0, JSON.stringify(rep)); assert.ok(/Sign-in is off/.test(B.byId('authMsg').textContent));
    }
  });
  await t('staging app + safe staging server on the same project → sign-in works; production app refuses a staging server', async () => {
    let B = boot((url) => (url === '/api/login' ? Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Wrong email or password.' }) }) : new Promise(() => {})), STGCFG(FB), { env: 'staging', ok: true, serverProject: 'md-stg', problems: [] });
    await tryLogin(B); assert.strictEqual(B.calls.filter((c) => c.url === '/api/login').length, 1);
    B = boot(() => new Promise(() => {}), null, { env: 'staging', ok: true, serverProject: 'md-stg', problems: [] }); await tryLogin(B);
    assert.strictEqual(B.calls.filter((c) => c.url === '/api/login').length, 0); assert.ok(/set up for production but the server is a staging server/.test(B.byId('authMsg').textContent));
  });
  await t('sign in posts /api/login with email + password (unchanged)', async () => {
    const B = boot((url) => (url === '/api/login' ? Promise.resolve({ ok: false, json: () => Promise.resolve({ error: 'Wrong email or password.' }) }) : new Promise(() => {})));
    B.byId('sEmail').value = 'a@b.c'; B.byId('sPass').value = 'secret1';
    const f = B.root.children.find((c) => c.tagName === 'FORM'); f.onsubmit({ preventDefault() {} }); await flush();
    const k = B.calls.filter((c) => c.url === '/api/login'); assert.strictEqual(k.length, 1); assert.deepStrictEqual(JSON.parse(k[0].opt.body), { email: 'a@b.c', password: 'secret1' });
    assert.strictEqual(B.byId('authMsg').textContent, 'Wrong email or password.');
  });
  await t('sign in: the button stays off and says "Signing you in…" while waiting; an error gives it back', async () => {
    let answer; const B = boot((url) => (url === '/api/login' ? new Promise((r) => { answer = r; }) : new Promise(() => {})));
    B.byId('sEmail').value = 'a@b.c'; B.byId('sPass').value = 'secret1';
    const f = B.root.children.find((c) => c.tagName === 'FORM'), b = f.children.find((c) => c.tagName === 'BUTTON'); f.onsubmit({ preventDefault() {} }); await flush();
    assert.strictEqual(b.disabled, true); assert.strictEqual(B.byId('authMsg').textContent, 'Signing you in…');
    answer({ ok: false, json: () => Promise.resolve({ error: 'Wrong email or password.' }) }); await flush();
    assert.strictEqual(b.disabled, false); assert.strictEqual(B.byId('authMsg').textContent, 'Wrong email or password.');
  });
  const reg = (B) => B.root.children.filter((c) => c.tagName === 'FORM')[1];
  const fill = (B) => { B.byId('rName').value = 'n1'; B.byId('rEmail').value = 'a@b.c'; B.byId('rPass').value = 'secret1'; };
  await t('first time posts /api/register with nameId and the normalised class code; no "teacher added my email" path', async () => {
    const B = boot(NAMES); B.btn('First time here? Create your password').onclick();
    B.byId('rCode').value = 'ab2c-3d4e'; B.btn('Find my class').onclick(); await flush(); fill(B); B.byId('rCode').value = 'ab2c 3d4e';
    reg(B).onsubmit({ preventDefault() {} }); await flush();
    const k = B.calls.filter((c) => c.url === '/api/register'); assert.strictEqual(k.length, 1); assert.deepStrictEqual(JSON.parse(k[0].opt.body), { nameId: 'n1', code: 'AB2C3D4E', email: 'a@b.c', password: 'secret1' });
    assert.ok(!/My teacher already added my email|I have a class code/.test(text(B.root)));
    assert.ok(text(reg(B)).indexOf('Did your teacher add your email already? Ask them for your first password, then sign in.') >= 0);
    assert.strictEqual(B.byId('rCode').attrs.required, 'required'); assert.strictEqual(B.byId('rName').attrs.required, 'required');
  });
  await t('join link: the code of the link is sent with the sign-up', async () => {
    const B = boot((url) => (url.indexOf('/api/join?') === 0 ? Promise.resolve({ ok: true, json: () => Promise.resolve({ title: 'Class A' }) }) : NAMES(url)), null, null, '?join=ab2c3d4e');
    await flush(); fill(B); reg(B).onsubmit({ preventDefault() {} }); await flush();
    const k = B.calls.filter((c) => c.url === '/api/register'); assert.strictEqual(k.length, 1); assert.strictEqual(JSON.parse(k[0].opt.body).code, 'AB2C3D4E');
  });
  await t('a refused sign-up shows the server sentence, keeps what was typed and gives the button back', async () => {
    const MSG = 'We could not create this account. If you already have a password, use Sign in. If not, ask your teacher.';
    const B = boot((url) => (url === '/api/register' ? Promise.resolve({ ok: false, json: () => Promise.resolve({ error: MSG }) }) : NAMES(url)));
    B.btn('First time here? Create your password').onclick(); B.byId('rCode').value = 'AB2C3D4E'; B.btn('Find my class').onclick(); await flush(); fill(B);
    reg(B).onsubmit({ preventDefault() {} }); await flush();
    assert.strictEqual(B.byId('authMsg').textContent, MSG); assert.strictEqual(B.btn('Create my password').disabled, false);
    assert.deepStrictEqual(['rCode', 'rName', 'rEmail', 'rPass'].map((id) => B.byId(id).value), ['AB2C3D4E', 'n1', 'a@b.c', 'secret1']);
  });
  await t('no teacher self sign-up anywhere: no setup key field, no "Create your teacher password"; no subtitle; student first time still there', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'md-backend.js'), 'utf8'), html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
    assert.ok(!/setupKey|Setup key|Create your teacher password|Create teacher password/.test(src));
    assert.ok(!/Sign in to continue your learning journey/.test(html + src));
    const B = boot(); assert.ok(B.shown().includes('lgalt:First time here? Create your password'));
  });
  await t('server: a teacher email (TEACHERS or added by the admin) cannot create its own password, even with the old setup key', () => {
    const S = require('fs').readFileSync(require('path').join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8');
    assert.ok(/if \(teachers\(env\)\.indexOf\(email\) >= 0 \|\| \(await staffMap\(env\)\)\[email\] \|\| \(await assistMap\(env\)\)\[email\]\) return fail\(SIGNUP_NO, 409\);/.test(S));
    assert.ok(/if \(email === adminEmail\(env\) \|\|[^\n]*return fail\(SIGNUP_NO, 409\);/.test(S), 'the admin email too');
    assert.ok(!/body\.setupKey|ADMIN_SETUP_KEY\)\.length/.test(S), 'the setup-key route is gone');
  });
  await t('every input and select has an id and a name (autofill)', () => { const B = boot(); walk(B.root, (e) => { if (e.tagName === 'INPUT' || e.tagName === 'SELECT') { assert.ok(e.id, 'id'); assert.strictEqual(e.attrs.name, e.id); } }); });
  await t('index.html: brand panel, slogan, theme button, body.lg', () => {
    const h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(h.includes('<div class="lglogo">Mini<b>Drills</b></div>') && h.includes('<h2>A little practice a day keeps <mark>mistakes away</mark></h2>'));
    assert.ok(/class="lgtheme" type="button" data-act="theme" aria-label="Toggle dark mode"/.test(h)); assert.ok(h.includes("document.body.classList.add('lg')") && h.includes("document.body.classList.remove('lg')"));
    assert.ok(/@media \(prefers-reduced-motion:reduce\)\{\.lgart>\.lgshoot\{display:none\}\.lgart::after\{animation:none\}\}/.test(h));
    assert.ok(!/lgart[^{]*\{[^}]*ring/.test(h), 'no ring decoration');
  });
  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
