// MD-5 (lockout per email + IP, clearLocks) and MD-6 (/api/status only for the signed-in user, /api/names needs a class code).
// Runs the real functions/api/[[path]].js in Node with a fake Firestore REST API and a fake KV. No network.
// Not covered here: a full successful /api/login (needs the service-account signing key); the lock logic is tested through checkPassword,
// which login / staff unlock / admin unlock / reset / admin password / change password all call with the client IP.
// Run: node tests/auth-hardening.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(__dirname, '..', 'md-hw.js'), 'utf8'));
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const BASE = 'projects/p1/databases/(default)/documents/';

function boot(DB, kv, pageSize) {
  const toV = (v) => (typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { nullValue: null });
  const doc = (col, id) => ({ name: BASE + col + '/' + id, fields: Object.fromEntries(Object.entries(DB[col][id]).map(([k, v]) => [k, toV(v)])), updateTime: '2026-01-01T00:00:00Z' });
  const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url, opt) => {
    opt = opt || {};
    const m = /\/documents(.*)$/.exec(String(url)); if (!m) return res(404, {});
    const rest = m[1].split('?')[0];
    if (rest === ':runQuery') {
      const q = JSON.parse(opt.body).structuredQuery, col = q.from[0].collectionId, f = q.where.fieldFilter;
      return res(200, Object.keys(DB[col] || {}).filter((id) => DB[col][id][f.field.fieldPath] === f.value.stringValue).map((id) => ({ document: doc(col, id) })).concat([{ readTime: 'x' }]));
    }
    const [, col, id] = rest.split('/').map(decodeURIComponent);
    if ((opt.method || 'GET') === 'GET' && id) return DB[col] && DB[col][id] ? res(200, doc(col, id)) : res(404, {});
    if ((opt.method || 'GET') === 'GET') return res(200, { documents: Object.keys(DB[col] || {}).map((i) => doc(col, i)) });
    return res(200, {});
  };
  const KV = Object.assign({}, kv || {}), puts = [];
  const env = { FIREBASE_PROJECT_ID: 'p1', FIREBASE_PRIVATE_KEY: 'x', ADMIN_EMAIL: 'admin@x.com', TEACHERS: '',
    MD_KV: { get: async (k, ty) => (k in KV ? (ty === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v, o) => { KV[k] = v; puts.push([k, o]); }, delete: async (k) => { delete KV[k]; },
      list: async (o) => { const all = Object.keys(KV).filter((k) => k.indexOf(o.prefix) === 0).sort().filter((k) => !o.cursor || k > o.cursor), ps = pageSize || 1000, page = all.slice(0, ps);
        return { keys: page.map((name) => ({ name })), list_complete: all.length <= ps, cursor: page.length ? page[page.length - 1] : undefined }; } } };
  const ctx = vm.createContext({ fetch, console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout, Date, Math, JSON });
  vm.runInContext(SRC + '\n;this.T={idUser,checkPassword,clearLocks,savePassword,onRequest,resetPassword,adminPassword,setWho:function(w){verifyIdToken=async function(){return w}},setKeys:function(k){FB_KEYS=k;FB_KEYS_AT=Date.now()}};accessToken=async()=>"tok";', ctx, { filename: 'server.js' });
  return { T: ctx.T, env, DB, KV, puts, parse: (r) => JSON.parse(r.body) };
}
const req = (url, headers) => ({ url: 'https://x.test' + url, method: 'GET', headers: { get: (k) => (headers && headers[k]) || null } });
const call = async (B, url, headers) => { const r = await B.T.onRequest({ request: req(url, headers), env: B.env }); return { status: r.status, body: JSON.parse(r.body) }; };
const wrong = async (B, em, ip, n) => { for (let i = 0; i < n; i++) await B.T.checkPassword(B.env, em, 'bad-pw', ip); };

(async () => {
  const E = 'stu@x.com';
  async function withAcct(DB, kv) { const B = boot(DB || {}, kv); await B.T.savePassword(B.env, E, 'right-pw'); return B; }

  await t('10 wrong from IP A lock the pair A+email (even the right password); IP B can still sign in', async () => {
    const B = await withAcct();
    await wrong(B, E, '1.1.1.1', 10);
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '1.1.1.1'), 'locked');
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '2.2.2.2'), 'ok');
    assert.strictEqual(B.KV['rl:' + E + ':1.1.1.1'], '10'); assert.ok(!('rl:' + E in B.KV), 'legacy key is not written');
  });
  await t('9 wrong tries do not lock; a wrong password counts on all three counters with the right TTLs', async () => {
    const B = await withAcct(); await wrong(B, E, '3.3.3.3', 9);
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '3.3.3.3'), 'ok');
    assert.deepStrictEqual([B.KV['rlip:3.3.3.3'], B.KV['rlg:' + E]], ['9', '9']);
    const ttl = (k) => B.puts.filter((p) => p[0] === k).pop()[1].expirationTtl;
    assert.deepStrictEqual([ttl('rl:' + E + ':3.3.3.3'), ttl('rlip:3.3.3.3'), ttl('rlg:' + E)], [900, 3600, 3600]);
  });
  await t('success clears only the pair counter, not rlip / rlg', async () => {
    const B = await withAcct(); await wrong(B, E, '4.4.4.4', 3);
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '4.4.4.4'), 'ok');
    assert.ok(!('rl:' + E + ':4.4.4.4' in B.KV)); assert.strictEqual(B.KV['rlip:4.4.4.4'], '3'); assert.strictEqual(B.KV['rlg:' + E], '3');
  });
  await t('50 wrong tries from one IP (spread over many emails) lock that IP for every email', async () => {
    const B = await withAcct(); await B.T.savePassword(B.env, 'o@x.com', 'pw-other');
    for (let i = 0; i < 50; i++) await B.T.checkPassword(B.env, 'x' + i + '@x.com', 'bad', '5.5.5.5');
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '5.5.5.5'), 'locked');
    assert.strictEqual(await B.T.checkPassword(B.env, 'o@x.com', 'pw-other', '5.5.5.5'), 'locked');
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '6.6.6.6'), 'ok');
  });
  await t('100 wrong tries on one email from many IPs lock that email from every IP', async () => {
    const B = await withAcct(); B.KV['rlg:' + E] = '99';
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '7.7.7.7'), 'ok', '99 is still fine');
    B.KV['rlg:' + E] = '100';
    assert.strictEqual(await B.T.checkPassword(B.env, E, 'right-pw', '8.8.8.8'), 'locked');
  });
  await t('missing ip defaults to "x"', async () => {
    const B = await withAcct(); await B.T.checkPassword(B.env, E, 'bad'); assert.strictEqual(B.KV['rl:' + E + ':x'], '1'); assert.strictEqual(B.KV['rlip:x'], '1');
  });
  await t('clearLocks removes rlg, legacy rl, and every pair key (several list pages); other emails and rlip stay', async () => {
    const B = boot({}, { ['rlg:' + E]: '5', ['rl:' + E]: '2', ['rl:' + E + ':1.1.1.1']: '10', ['rl:' + E + ':2.2.2.2']: '3', ['rl:' + E + ':a:b::1']: '4',
      'rl:other@x.com:1.1.1.1': '7', 'rlg:other@x.com': '7', 'rlip:1.1.1.1': '9', 'rl:stu@x.co.uk:1.1.1.1': '2' }, 2);
    await B.T.clearLocks(B.env, E);
    assert.deepStrictEqual(Object.keys(B.KV).sort(), ['rl:other@x.com:1.1.1.1', 'rl:stu@x.co.uk:1.1.1.1', 'rlg:other@x.com', 'rlip:1.1.1.1']);
  });
  await t('every old rl:<email> delete is now clearLocks (and the callers pass ip)', () => {
    assert.strictEqual((SRC.match(/MD_KV\.delete\('rl:'/g) || []).length, 1, 'only clearLocks itself deletes the legacy key'); assert.strictEqual((SRC.match(/await clearLocks\(env, /g) || []).length, 5);
    assert.strictEqual((SRC.match(/checkPassword\(env, [^\n]*, ip\);/g) || []).length, 6);
    ['login(env, body, ip)', 'resetPassword(env, body, ip)', 'adminUnlock(env, body, ip)', 'staffUnlock(env, body, ip)', 'adminPassword(env, body, ip)', 'changePassword(env, request, body, ip)'].forEach((c) => assert.ok(SRC.indexOf('return await ' + c) >= 0, c));
  });

  // ---- MD-6a /api/status
  await t('status without a token: { ok } and the ?em= value is ignored (kicked email is not revealed)', async () => {
    const B = boot({}, { 'off:k@x.com': 'kicked' });
    const r = await call(B, '/api/status?em=k@x.com'); assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.body, { ok: true });
  });
  await t('status with a token: the token email decides, ?em= of someone else is ignored; kicked / moved / paused / ok shapes', async () => {
    const B = boot({}, { 'off:k@x.com': 'kicked', 'off:m@x.com': 'moved:new@x.com', 'off:p@x.com': '1' });
    const st = async (who, q) => { B.T.setWho(who); return (await call(B, '/api/status' + q, { Authorization: 'Bearer a.b.c' })).body; };
    assert.deepStrictEqual(await st({ em: 'k@x.com' }, '?em=ok@x.com'), { kicked: true });
    assert.deepStrictEqual(await st({ em: 'm@x.com' }, ''), { moved: true });
    assert.deepStrictEqual(await st({ em: 'p@x.com' }, '?em=k@x.com'), { off: true });
    assert.deepStrictEqual(await st({ em: 'fine@x.com' }, '?em=k@x.com'), { ok: true });
    B.T.setWho(null); assert.deepStrictEqual((await call(B, '/api/status?em=k@x.com', { Authorization: 'Bearer bad' })).body, { ok: true });
  });
  await t('verifyIdToken (used by status) does not look at off: state, idUser still refuses off accounts', () => {
    const v = /async function verifyIdToken[\s\S]*?\r?\n}\r?\n/.exec(SRC)[0]; assert.ok(!/offState/.test(v));
    assert.ok(/async function idUser[\s\S]*?offState\(env, em\)\)\) return null/.test(SRC));
  });

  // ---- MD-6b /api/names
  const NAMES = () => ({ classes: { '17h': { cls: '17h', title: 'Evening 17h', code: 'ABCD2345' }, old: { cls: 'old', title: 'Old', code: 'ZZZZ2222', status: 'archived' } },
    names: { n1: { name: 'An', cls: '17h', course: 'IELTS', claimed: false }, n2: { name: 'Binh', cls: '17h', course: 'IELTS', claimed: true }, n3: { name: 'Chi', cls: '7h30', course: 'X', claimed: false }, n4: { name: 'Dung', cls: '17h', claimed: false } }, roster: {} });
  await t('names without a code -> 400 with the "Enter your class code" text; nothing else is returned', async () => {
    const B = boot(NAMES()), r = await call(B, '/api/names');
    assert.strictEqual(r.status, 400); assert.strictEqual(r.body.error, 'Enter your class code. Your teacher has it (Class settings \u203a Join link).'); assert.ok(!r.body.names);
  });
  await t('names with a valid code -> only unclaimed names of THAT class, { id, name } only (no cls per row, no course)', async () => {
    const B = boot(NAMES()), r = await call(B, '/api/names?code=abcd-2345');
    assert.strictEqual(r.status, 200); assert.strictEqual(r.body.cls, '17h'); assert.strictEqual(r.body.title, 'Evening 17h');
    assert.deepStrictEqual(r.body.names.map((n) => n.name).sort(), ['An', 'Dung']); r.body.names.forEach((n) => assert.deepStrictEqual(Object.keys(n).sort(), ['id', 'name']));
    assert.ok(!/course|IELTS|Chi/.test(JSON.stringify(r.body)));
  });
  await t('names: unknown code 404, archived class 410, shares the jn:<ip> limit (60/hour) with /api/join', async () => {
    const B = boot(NAMES());
    assert.strictEqual((await call(B, '/api/names?code=HHHH8888')).status, 404); assert.strictEqual((await call(B, '/api/names?code=ZZZZ2222')).status, 410);
    assert.strictEqual((await call(B, '/api/join?code=HHHH8888', { 'CF-Connecting-IP': '9.9.9.9' })).status, 404);
    assert.strictEqual(B.KV['jn:x'], '2'); assert.strictEqual(B.KV['jn:9.9.9.9'], '1');
    B.KV['jn:x'] = '60'; assert.strictEqual((await call(B, '/api/names?code=ABCD2345')).status, 429);
    assert.strictEqual((await call(B, '/api/names?code=bad')).status, 400);
  });
  // ---- idUser for real: a signed token goes through verifyIdToken + idUser + the route (the other tests replace one of them)
  await t('a real signed ID token: whoami answers with the role, idUser returns { em, role, uid }; paused, expired and forged tokens get 401', async () => {
    const S = globalThis.crypto.subtle, alg = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
    const kp = await S.generateKey(alg, true, ['sign', 'verify']), jwk = Object.assign(await S.exportKey('jwk', kp.publicKey), { kid: 'k1' });
    const b64 = (x) => Buffer.from(x).toString('base64url'), now = Math.floor(Date.now() / 1000);
    const token = async (claims) => {
      const h = b64(JSON.stringify({ alg: 'RS256', kid: 'k1' })) + '.' + b64(JSON.stringify(Object.assign({ aud: 'p1', iss: 'https://securetoken.google.com/p1', sub: 'uid-1', iat: now - 5, exp: now + 3600 }, claims)));
      return h + '.' + b64(new Uint8Array(await S.sign('RSASSA-PKCS1-v1_5', kp.privateKey, Buffer.from(h))));
    };
    const post = (tok) => ({ url: 'https://x.test/api/whoami', method: 'POST', json: async () => ({}), text: async () => '{}', headers: { get: (k) => ({ authorization: 'Bearer ' + tok, 'content-type': 'application/json' }[k.toLowerCase()] || null) } });
    const B = boot({ roster: { [E]: { email: E, name: 'Stu', cls: '17h' } } }, { 'off:p@x.com': '1' }); B.T.setKeys([jwk]);
    const who = async (tok) => { const r = await B.T.onRequest({ request: post(tok), env: B.env }); return { status: r.status, body: JSON.parse(r.body) }; };
    const good = await token({ em: E, role: 'student' });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(await B.T.idUser(B.env, post(good)))), { em: E, role: 'student', uid: 'uid-1' });
    assert.deepStrictEqual(await who(good), { status: 200, body: { role: 'student', adm: false } });
    assert.deepStrictEqual((await who(await token({ em: 'admin@x.com', role: 'teacher' }))).body, { role: 'teacher', adm: true });
    assert.strictEqual((await who(await token({ em: 'p@x.com', role: 'student' }))).status, 401, 'paused');
    assert.strictEqual((await who(await token({ em: E, exp: now - 100 }))).status, 401, 'expired');
    const p = good.split('.'); p[1] = b64(JSON.stringify({ aud: 'p1', iss: 'https://securetoken.google.com/p1', sub: 'x', iat: now, exp: now + 3600, em: 'admin@x.com' }));
    assert.strictEqual((await who(p.join('.'))).status, 401, 'forged');
  });
  // ---- a password set by a teacher / admin lifts off:=kicked (student added again by CSV), never paused / moved
  await t('reset and admin/password clear off:<email>=kicked of a listed student, keep paused / moved', async () => {
    const DB = () => ({ roster: { [E]: { email: E, name: 'Stu', cls: '17h', role: 'student' } } });
    for (const how of ['reset', 'admin']) {
      for (const [off, left] of [['kicked', undefined], ['1', '1'], ['moved:n@x.com', 'moved:n@x.com']]) {
        const B = boot(DB(), { 'off:stu@x.com': off, staff: JSON.stringify({ 't@x.com': { name: 'T' } }) });
        await B.T.savePassword(B.env, 't@x.com', 'teacher-pw');
        const r = how === 'reset' ? await B.T.resetPassword(B.env, { email: 't@x.com', password: 'teacher-pw', target: E, newPassword: 'first-pw' }, '1.1.1.1')
          : await B.T.adminPassword(B.env, { email: E, newPassword: 'first-pw' }, '1.1.1.1');
        assert.strictEqual(r.status, 200, how + ' ' + off + ' ' + r.body); assert.strictEqual(B.KV['off:stu@x.com'], left, how + ' ' + off);
        assert.strictEqual(await B.T.checkPassword(B.env, E, 'first-pw', '1.1.1.1'), 'ok');
      }
    }
  });
  await t('API_VERSION bumped', () => { { const m = /const API_VERSION = '(\d{4}-\d{2}-\d{2}[a-z]?)'/.exec(SRC); assert.ok(m && m[1] >= '2026-12-23a', 'API_VERSION at least 2026-12-23a'); }; });

  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
