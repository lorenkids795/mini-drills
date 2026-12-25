// Admin password "lasts 12 hours": the key is kept for the whole browser (every tab, after closing it), ends after 12 hours or on sign-out,
// a page that only loads in the background never asks for it, and one password gives both the admin and the staff key.
// Real app, md-backend.js and server code, fake page. No network. Run: node tests/admin-key.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { boot, ROOT } = require('./app-harness.js');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('PASS ' + name); };
const HOOKS = 'adminApi:adminApi,staffApi:staffApi,keyGet:keyGet,keyPut:keyPut,get AD(){return AD},tab:function(x){TAB=x},setUnlock:function(f){staffUnlock=f},realUnlock:staffUnlock,run:staffUnlockRun,renderAdmin:renderAdmin,get STFQ(){return STFQ}';
const LOCK = { status: 401, body: { error: 'Your admin session ended.', needUnlock: true } };
const keyOf = (B, i) => B.W.calls[i].opt.headers['X-Admin-Key'];
function app(store) { const B = boot({ hooks: HOOKS }); Object.assign(B.store, store || {}); return B; }
const kept = (k, ms) => JSON.stringify({ k, x: Date.now() + (ms == null ? 1e6 : ms) });

(async () => {
  await t('kept 12 hours in localStorage: a new tab / reopened browser has it; ended = gone', async () => {
    const A = app(); A.T.keyPut('md-akey', 'K1'); const left = JSON.parse(A.store['md-akey']).x - Date.now(); assert.ok(left > 43190000 && left <= 43200000);
    const Z = app(); Z.T.keyPut('md-akey', 'K9'); delete Z.store['md-akey']; assert.strictEqual(Z.T.keyGet('md-akey'), '', 'signed out in another tab');
    const B = app({ 'md-akey': A.store['md-akey'] }); assert.strictEqual(B.T.keyGet('md-akey'), 'K1'); await B.T.adminApi('admin/users', {}); assert.strictEqual(keyOf(B, 0), 'K1');
    assert.strictEqual(app({ 'md-akey': kept('K1', -1) }).T.keyGet('md-akey'), ''); assert.strictEqual(app({ 'md-akey': 'broken{' }).T.keyGet('md-akey'), '');
  });
  await t('Classes loads the Sheet in the background: refused = no password box', async () => {
    const B = app(); let asked = 0; B.T.setUnlock(() => { asked++; }); B.W.reply = () => LOCK; B.T.showTab('asg'); await B.flush();
    assert.ok(B.W.calls.some((c) => /admin\/sheet/.test(c.url))); assert.strictEqual(asked, 0); B.T.adminApi('admin/kick', {}).catch(() => {}); await B.flush(); assert.strictEqual(asked, 1, 'a button the admin pressed does ask');
  });
  await t('refused key is dropped; a newer key from another tab is used without asking', async () => {
    const B = app({ 'md-akey': kept('OLD') }); B.T.tab('asg'); B.W.reply = (u, o) => { if (o.headers['X-Admin-Key'] === 'NEW') return { status: 200, body: { ok: true } }; B.store['md-akey'] = kept('NEW'); return LOCK; };
    await B.T.adminApi('admin/kick', {}); assert.strictEqual(keyOf(B, 1), 'NEW');
    const C = app({ 'md-akey': kept('OLD') }); C.T.tab('admin'); C.W.reply = () => LOCK; await C.T.adminApi('admin/users', {}).catch(() => {}); assert.ok(!('md-akey' in C.store)); assert.ok(C.T.AD.locked);
    C.store['md-akey'] = kept('NEW'); C.W.reply = () => ({ status: 200, body: { users: [] } }); C.T.showTab('admin'); assert.strictEqual(C.T.AD.locked, false, 'unlocked in another tab');
  });
  await t('one box for several waiting requests: every one of them goes on; Cancel answers all', async () => {
    const B = app(); B.T.tab('create'); const L = []; B.el('stfModal'); B.el('body').innerHTML = '<div id="stfModal"></div><input id="stfPw">';
    B.T.realUnlock(() => L.push('a'), null, true); B.T.realUnlock(() => L.push('b')); assert.strictEqual(B.T.STFQ.w.length, 2);
    B.W.reply = () => ({ status: 200, body: { adminKey: 'AK', staffKey: 'SK' } }); B.el('stfPw').value = 'pw'; B.T.run(null); await B.flush();
    assert.deepStrictEqual(L, ['a', 'b']); assert.strictEqual(B.T.keyGet('md-akey') + B.T.keyGet('md-skey'), 'AKSK', 'one password, both keys');
    B.T.realUnlock(() => L.push('x'), () => L.push('no1'), true); B.T.realUnlock(() => L.push('x'), () => L.push('no2')); B.press({ act: 'stf-cancel' }); assert.deepStrictEqual(L.slice(2), ['no1', 'no2']);
  });
  await t('Sign out forgets both keys (app and md-backend.js)', async () => {
    const B = app({ 'md-akey': kept('A'), 'md-skey': kept('S') }); B.press({ act: 'logout' }); assert.ok(!('md-akey' in B.store) && !('md-skey' in B.store)); assert.strictEqual(B.T.keyGet('md-akey'), '');
    const s = fs.readFileSync(path.join(ROOT, 'md-backend.js'), 'utf8'), i = s.indexOf('  function keyKeep('), code = s.slice(i, s.indexOf('  function enter(res)', i));
    const ls = {}, st = (o) => ({ setItem: (k, v) => { o[k] = v; }, removeItem: (k) => { delete o[k]; } }), ctx = vm.createContext({ localStorage: st(ls), sessionStorage: st({}), Date, JSON });
    vm.runInContext(code + ';keyKeep("md-akey","AK");keyKeep("md-skey","SK")', ctx); const C = app(ls); assert.strictEqual(C.T.keyGet('md-akey') + C.T.keyGet('md-skey'), 'AKSK', 'the app reads what the sign-in page wrote');
    vm.runInContext('keyKeep("md-akey",undefined)', ctx); assert.ok(!('md-akey' in ls), 'signing in as a teacher drops an old admin key'); vm.runInContext('keysForget()', ctx); assert.deepStrictEqual(Object.keys(ls), []);
    assert.strictEqual((s.match(/keysForget\(\);/g) || []).length, 3, 'ended session x2, sign-out'); assert.ok(!/sessionStorage\.setItem\('md-[as]key'/.test(s));
  });
  await t('server: unlock answers with both keys for the admin, only the staff key for a teacher; both live 12 hours', async () => {
    const SRC = fs.readFileSync(path.join(ROOT, 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, '').replace(/^import MDHW[^\n]*$/m, 'const MDHW = {};');
    const KV = {}, ttl = {}, env = { ADMIN_EMAIL: 'admin@x.com', TEACHERS: 't@x.com', MD_KV: { get: async (k, ty) => (k in KV ? (ty === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v, o) => { KV[k] = v; ttl[k] = o && o.expirationTtl; }, delete: async (k) => { delete KV[k]; } } };
    const ctx = vm.createContext({ console: { log() {} }, Response: class { constructor(b, o) { this.body = b; this.status = o.status; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa });
    vm.runInContext(SRC + ';this.T={adminUnlock,staffUnlock,savePassword,adminKeyOk};', ctx); const T = ctx.T; await T.savePassword(env, 'admin@x.com', 'adminpw'); await T.savePassword(env, 't@x.com', 'teachpw');
    const J = (r) => [r.status, JSON.parse(r.body)], a = J(await T.adminUnlock(env, { password: 'adminpw' }, 'ip')), s = J(await T.staffUnlock(env, { email: 'admin@x.com', password: 'adminpw' }, 'ip')), te = J(await T.staffUnlock(env, { email: 't@x.com', password: 'teachpw' }, 'ip'));
    assert.ok(a[1].adminKey && a[1].staffKey && s[1].adminKey && s[1].staffKey); assert.ok(te[1].staffKey && !te[1].adminKey);
    assert.strictEqual(ttl['adm:' + a[1].adminKey], 43200); assert.strictEqual(ttl['stf:' + a[1].staffKey], 43200); assert.ok(await T.adminKeyOk(env, { headers: { get: () => s[1].adminKey } })); assert.ok(!(await T.adminKeyOk(env, { headers: { get: () => te[1].staffKey } })));
    const w = J(await T.adminUnlock(env, { password: 'nope' }, 'ip')); assert.strictEqual(w[0], 401); assert.ok(!w[1].adminKey);
  });
  await t('sample homework never reaches the real site', () => { const B = boot({ hooks: 'allAsgs:allAsgs' }); assert.strictEqual(B.T.allAsgs().length, 0); assert.ok(boot({ demo: true, hooks: 'allAsgs:allAsgs' }).T.allAsgs().length > 0); });
  console.log('---- ' + n + '/7 passed');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
