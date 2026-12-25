// POST /api/changepw (a student changes their own password) and the tmp flag (password set by a teacher / admin -> whoami tmpPw).
// Runs the real functions/api/[[path]].js in Node with a fake Firestore REST API and a fake KV, and really signed ID tokens. No network.
// Run: node tests/change-password.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(__dirname, '..', 'md-hw.js'), 'utf8'));
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const BASE = 'projects/p1/databases/(default)/documents/';
const S = 'stu@x.com', OTHER = 'other@x.com', TE = 't@x.com', AS = 'as@x.com', AD = 'admin@x.com', TS = 'tester@x.com';

const alg = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
let KP, JWK;
const b64 = (x) => Buffer.from(x).toString('base64url');
async function token(em, claims) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64(JSON.stringify({ alg: 'RS256', kid: 'k1' })) + '.' + b64(JSON.stringify(Object.assign({ aud: 'p1', iss: 'https://securetoken.google.com/p1', sub: 'uid-1', iat: now - 5, exp: now + 3600, em, role: 'student' }, claims)));
  return h + '.' + b64(new Uint8Array(await globalThis.crypto.subtle.sign('RSASSA-PKCS1-v1_5', KP.privateKey, Buffer.from(h))));
}

function boot(kv) {
  const DB = { roster: { [S]: { email: S, name: 'Stu', role: 'student' }, [OTHER]: { email: OTHER, name: 'Other', role: 'student' }, [TS]: { email: TS, name: 'Tess', role: 'student' } } };
  const toV = (v) => ({ stringValue: String(v) });
  const doc = (col, id) => ({ name: BASE + col + '/' + id, fields: Object.fromEntries(Object.entries(DB[col][id]).map(([k, v]) => [k, toV(v)])), updateTime: '2026-01-01T00:00:00Z' });
  const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url) => {
    const m = /\/documents(.*)$/.exec(String(url)); if (!m) return res(404, {});
    const [, col, id] = m[1].split('?')[0].split('/').map(decodeURIComponent);
    if (id) return DB[col] && DB[col][id] ? res(200, doc(col, id)) : res(404, {});
    return res(200, { documents: Object.keys(DB[col] || {}).map((i) => doc(col, i)) });
  };
  const KV = Object.assign({ staff: JSON.stringify({ [TE]: { name: 'T' } }), assist: JSON.stringify({ [AS]: { name: 'A', classes: [] } }) }, kv || {});
  const F = { get: null, put: null }, reads = [];
  const env = { FIREBASE_PROJECT_ID: 'p1', FIREBASE_PRIVATE_KEY: 'x', ADMIN_EMAIL: AD, TEACHERS: '',
    MD_KV: { get: async (k, ty) => { reads.push(k); if (F.get && F.get(k)) throw new Error('kv down'); return k in KV ? (ty === 'json' ? JSON.parse(KV[k]) : KV[k]) : null; },
      put: async (k, v) => { if (F.put && F.put(k)) throw new Error('kv down'); KV[k] = v; }, delete: async (k) => { delete KV[k]; },
      list: async (o) => ({ keys: Object.keys(KV).filter((k) => k.indexOf(o.prefix) === 0).map((name) => ({ name })), list_complete: true }) } };
  const ctx = vm.createContext({ fetch, console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout, Date, Math, JSON });
  vm.runInContext(SRC + '\n;this.T={checkPassword,savePassword,onRequest,setKeys:function(k){FB_KEYS=k;FB_KEYS_AT=Date.now()}};accessToken=async()=>"tok";', ctx, { filename: 'server.js' });
  ctx.T.setKeys([JWK]);
  const post = async (route, body, tok) => {
    const h = { 'cf-connecting-ip': '1.1.1.1', authorization: tok ? 'Bearer ' + tok : null };
    const r = await ctx.T.onRequest({ request: { url: 'https://x.test/api/' + route, method: 'POST', json: async () => body, headers: { get: (k) => h[k.toLowerCase()] || null } }, env });
    return { status: r.status, body: JSON.parse(r.body) };
  };
  return { T: ctx.T, env, DB, KV, F, reads, post };
}
async function withAcct(email, pw, tmp, kv) { const B = boot(kv); await B.T.savePassword(B.env, email || S, pw || 'old-pass', tmp); return B; }
const acct = (B, em) => JSON.parse(B.KV['acct:' + (em || S)]);
const chg = async (B, body, em) => B.post('changepw', body, await token(em || S));
const is = async (B, pw, em) => B.T.checkPassword(B.env, em || S, pw, '9.9.9.9');
const OK = { oldPassword: 'old-pass', newPassword: 'new-pass' };

(async () => {
  KP = await globalThis.crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
  JWK = Object.assign(await globalThis.crypto.subtle.exportKey('jwk', KP.publicKey), { kid: 'k1' });

  await t('success: the new password works, the old one does not, tmp is gone', async () => {
    const B = await withAcct(S, 'old-pass', true); assert.strictEqual(acct(B).tmp, true);
    const r = await chg(B, OK); assert.deepStrictEqual(r, { status: 200, body: { ok: true } });
    assert.ok(!('tmp' in acct(B))); assert.strictEqual(await is(B, 'new-pass'), 'ok'); assert.strictEqual(await is(B, 'old-pass'), 'bad');
  });
  await t('a tester (a student in the roster) can change too', async () => {
    const B = await withAcct(TS); assert.strictEqual((await chg(B, OK, TS)).status, 200); assert.strictEqual(await is(B, 'new-pass', TS), 'ok');
  });
  await t('wrong old password: 403 code oldpw, nothing written; 10 wrong tries -> 429 even with the right one', async () => {
    const B = await withAcct(), before = B.KV['acct:' + S];
    for (let i = 0; i < 10; i++) { const r = await chg(B, { oldPassword: 'bad-pass', newPassword: 'new-pass' }); assert.strictEqual(r.status, 403); assert.strictEqual(r.body.code, 'oldpw'); }
    assert.strictEqual((await chg(B, OK)).status, 429); assert.strictEqual(B.KV['acct:' + S], before);
  });
  await t('no token, garbage token, forged email, expired token -> 401, nothing written', async () => {
    const B = await withAcct(), before = B.KV['acct:' + S];
    const good = (await token(OTHER)).split('.'); good[1] = b64(JSON.stringify({ aud: 'p1', iss: 'https://securetoken.google.com/p1', sub: 'x', iat: 1, exp: 9999999999, em: S }));
    for (const tok of [null, 'a.b.c', good.join('.'), await token(S, { exp: 1000 })]) assert.strictEqual((await B.post('changepw', OK, tok)).status, 401);
    assert.strictEqual(B.KV['acct:' + S], before);
  });
  await t('teacher, assistant, admin and an email not on the class list -> 403 (the role in the token claims is not trusted)', async () => {
    for (const em of [TE, AS, AD, 'gone@x.com']) {
      const B = await withAcct(em), before = B.KV['acct:' + em], r = await chg(B, OK, em);
      assert.strictEqual(r.status, 403, em); assert.ok(!r.body.code, em); assert.strictEqual(B.KV['acct:' + em], before, em);
    }
  });
  await t('paused / kicked / moved accounts -> 401, nothing written', async () => {
    for (const off of ['1', 'kicked', 'moved:n@x.com']) {
      const B = await withAcct(S, 'old-pass', false, { ['off:' + S]: off }), before = B.KV['acct:' + S];
      assert.strictEqual((await chg(B, OK)).status, 401, off); assert.strictEqual(B.KV['acct:' + S], before, off);
    }
  });
  await t('an email in the body has no effect: only the token account changes', async () => {
    const B = await withAcct(); await B.T.savePassword(B.env, OTHER, 'old-pass'); const before = B.KV['acct:' + OTHER];
    assert.strictEqual((await chg(B, Object.assign({ email: OTHER, target: OTHER, em: OTHER }, OK))).status, 200);
    assert.strictEqual(B.KV['acct:' + OTHER], before); assert.strictEqual(await is(B, 'new-pass'), 'ok');
  });
  await t('new = old, too short or missing -> 400 before any password check', async () => {
    const B = await withAcct(), before = B.KV['acct:' + S];
    for (const body of [{ oldPassword: 'old-pass', newPassword: 'old-pass' }, { oldPassword: 'old-pass', newPassword: '12345' }, {}, null]) assert.strictEqual((await chg(B, body)).status, 400, JSON.stringify(body));
    assert.strictEqual(B.KV['acct:' + S], before); assert.ok(!B.reads.some((k) => k.indexOf('rl') === 0 || k.indexOf('acct:') === 0), 'no lock counter or password read');
  });
  await t('/api/reset and admin/password mark a student tmp; a teacher password set by the admin is not tmp', async () => {
    const B = boot({ ['adm:' + 'k'.repeat(43)]: AD }); await B.T.savePassword(B.env, TE, 'teacher-pw');
    assert.strictEqual((await B.post('reset', { email: TE, password: 'teacher-pw', target: S, newPassword: 'first-pw' })).status, 200);
    assert.strictEqual(acct(B).tmp, true); assert.ok(!('tmp' in acct(B, TE)));
    const adminSet = async (em) => { const r = await B.T.onRequest({ request: { url: 'https://x.test/api/admin/password', method: 'POST', json: async () => ({ email: em, newPassword: 'first-pw2' }), headers: { get: (k) => (k === 'X-Admin-Key' ? 'k'.repeat(43) : null) } }, env: B.env }); assert.strictEqual(r.status, 200, em + ' ' + r.body); };
    for (const em of [OTHER, TE, AS]) await adminSet(em);
    assert.strictEqual(acct(B, OTHER).tmp, true); assert.ok(!('tmp' in acct(B, TE))); assert.ok(!('tmp' in acct(B, AS)));
    B.DB.roster.oldid = { email: 'legacy@x.com', name: 'L', role: 'student' }; await adminSet('legacy@x.com'); assert.strictEqual(acct(B, 'legacy@x.com').tmp, true, 'old class-list id');
  });
  await t('whoami: tmpPw only for a student whose password is tmp; old acct without the field, no acct and teachers have none', async () => {
    const B = await withAcct(S, 'old-pass', true);
    const who = async (em) => (await B.post('whoami', {}, await token(em))).body;
    assert.deepStrictEqual(await who(S), { role: 'student', adm: false, tmpPw: true });
    assert.deepStrictEqual(await who(OTHER), { role: 'student', adm: false }, 'no acct');
    B.KV['acct:' + OTHER] = JSON.stringify({ salt: 'aa', hash: 'bb', ts: 1 });
    assert.deepStrictEqual(await who(OTHER), { role: 'student', adm: false }, 'old acct');
    B.KV['acct:' + TE] = JSON.stringify({ tmp: true }); B.reads.length = 0;
    assert.deepStrictEqual(await who(TE), { role: 'teacher', adm: false }); assert.ok(!B.reads.some((k) => k.indexOf('acct:') === 0), 'no acct read for staff');
    B.reads.length = 0; await who(S); assert.strictEqual(B.reads.filter((k) => k.indexOf('acct:') === 0).length, 1);
    await chg(B, OK); assert.deepStrictEqual(await who(S), { role: 'student', adm: false }, 'after the change');
  });
  await t('whoami still answers when the acct read fails or the value is broken', async () => {
    const B = await withAcct(S, 'old-pass', true), tok = await token(S);
    B.F.get = (k) => k === 'acct:' + S; assert.deepStrictEqual(await B.post('whoami', {}, tok), { status: 200, body: { role: 'student', adm: false } });
    B.F.get = null; B.KV['acct:' + S] = '{broken'; assert.deepStrictEqual(await B.post('whoami', {}, tok), { status: 200, body: { role: 'student', adm: false } });
  });
  await t('a failed KV write never answers ok; the old password and tmp stay', async () => {
    const B = await withAcct(S, 'old-pass', true), before = B.KV['acct:' + S];
    B.F.put = (k) => k === 'acct:' + S;
    const r = await chg(B, OK); assert.strictEqual(r.status, 500); assert.ok(!r.body.ok && r.body.error); assert.strictEqual(B.KV['acct:' + S], before);
  });
  await t('API_VERSION bumped', () => { const m = /const API_VERSION = '(\d{4}-\d{2}-\d{2}[a-z]?)'/.exec(SRC); assert.ok(m && m[1] >= '2026-12-25a'); });

  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
