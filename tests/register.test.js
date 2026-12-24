// C5 sign-up (/api/register) and C4 read-only id check (/api/admin/idcheck).
// Runs the real functions/api/[[path]].js in Node with a fake Firestore REST API (with create / updateTime preconditions) and a fake KV.
// customToken and fetchSheet are replaced (no signing key, no network). Run: node tests/register.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(__dirname, '..', 'md-hw.js'), 'utf8'));
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const BASE = 'projects/p1/databases/(default)/documents/';
const BYMAIL = 'Ask your teacher for your first password, then use Sign in. New here? Enter your class code and choose your name.';
const NO = 'We could not create this account. If you already have a password, use Sign in. If not, ask your teacher.';

function boot(DB, kv, opt0) {
  opt0 = opt0 || {};
  const writes = [], queries = [], ver = {};
  const toV = (v) => (typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'boolean' ? { booleanValue: v } : { nullValue: null });
  const fromV = (v) => ('stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'booleanValue' in v ? v.booleanValue : null);
  const stamp = (col, id) => 'v' + (ver[col + '/' + id] || 0);
  const doc = (col, id) => ({ name: BASE + col + '/' + id, fields: Object.fromEntries(Object.entries(DB[col][id]).map(([k, v]) => [k, toV(v)])), updateTime: stamp(col, id) });
  const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url, opt) => {
    opt = opt || {};
    const u = new URL(String(url)), m = /\/documents(.*)$/.exec(u.pathname); if (!m) return res(404, {});
    const rest = m[1], method = opt.method || 'GET';
    if (rest === ':runQuery') {
      const q = JSON.parse(opt.body).structuredQuery, col = q.from[0].collectionId; queries.push(col);
      if (opt0.failQuery === col) return res(503, {});
      if (opt0.errorRow === col) return res(200, [{ error: { code: 14 } }]);
      const f = q.where && q.where.fieldFilter;
      return res(200, Object.keys(DB[col] || {}).filter((id) => !f || DB[col][id][f.field.fieldPath] === f.value.stringValue).map((id) => ({ document: doc(col, id) })).concat([{ readTime: 'x' }]));
    }
    const [, col, id] = rest.split('/').map(decodeURIComponent);
    if (method === 'GET' && id) return DB[col] && DB[col][id] ? res(200, doc(col, id)) : res(404, {});
    if (method === 'GET') return res(200, { documents: Object.keys(DB[col] || {}).filter((i) => !(col === 'roster' && opt0.unlisted === i)).map((i) => doc(col, i)) });
    writes.push(method + ' ' + col + '/' + id);
    if (method === 'DELETE') { delete DB[col][id]; return res(200, {}); }
    DB[col] = DB[col] || {};
    if (u.searchParams.get('currentDocument.exists') === 'false' && DB[col][id]) return res(409, {});
    const pre = u.searchParams.get('currentDocument.updateTime');
    if (pre && pre !== stamp(col, id)) return res(400, {});
    const fields = Object.fromEntries(Object.entries(JSON.parse(opt.body).fields).map(([k, v]) => [k, fromV(v)]));
    DB[col][id] = u.searchParams.get('updateMask.fieldPaths') ? Object.assign({}, DB[col][id], fields) : fields;
    ver[col + '/' + id] = (ver[col + '/' + id] || 0) + 1;
    return res(200, doc(col, id));
  };
  const KV = Object.assign({}, kv || {});
  const env = { FIREBASE_PROJECT_ID: 'p1', FIREBASE_PRIVATE_KEY: 'x', ADMIN_EMAIL: 'admin@x.com', TEACHERS: 'envt@x.com',
    MD_KV: { get: async (k, ty) => (k in KV ? (ty === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v) => { KV[k] = v; }, delete: async (k) => { delete KV[k]; } } };
  const ctx = vm.createContext({ fetch, console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout, Date, Math, JSON });
  vm.runInContext(SRC + '\n;this.T={register,adminKick,adminIdCheck,onRequest,setSheet:function(s){fetchSheet=async function(){return s}}};accessToken=async()=>"tok";customToken=async()=>"token";', ctx, { filename: 'server.js' });
  if (opt0.sheet) { ctx.T.setSheet({ rows: opt0.sheet, cols: {} }); KV.sheet = JSON.stringify({ url: 'u', csv: 'c' }); }
  const call = async (body, ip) => { const r = await ctx.T.register(env, body, ip || '1.1.1.1'); return { status: r.status, body: JSON.parse(r.body) }; };
  return { T: ctx.T, env, DB, KV, writes, queries, call };
}

const DATA = () => ({
  classes: { '17h': { cls: '17h', title: 'Evening', code: 'ABCD2345' }, '7h30': { cls: '7h30', code: 'WXYZ6789' }, old: { cls: 'old', code: 'ZZZZ2222', status: 'archived' } },
  names: { n1: { name: 'An', cls: '17h', course: 'IELTS', claimed: false }, n2: { name: 'Binh', cls: '17h', claimed: true }, n3: { name: 'Chi', cls: '7h30', claimed: false } },
  roster: { 'listed@x.com': { email: 'listed@x.com', name: 'L', cls: '17h', role: 'student' }, 'a.b@x.com': { email: 'a.b@x.com', name: 'AB', cls: '17h', role: 'student' } },
});
const KVS = () => ({ 'acct:haspw@x.com': '{}', 'acct:admin@x.com': '{}', staff: JSON.stringify({ 'kv-t@x.com': { name: 'T' } }), assist: JSON.stringify({ 'as@x.com': { name: 'A' } }), 'off:paused@x.com': '1', 'off:moved@x.com': 'moved:n@x.com' });
const req = (o) => Object.assign({ nameId: 'n1', code: 'abcd-2345', email: 'new@x.com', password: 'secret12' }, o);
const SHEET = () => [{ id: 's1', name: 'An', cls: '17h', course: 'IELTS', teacher: 'T' }, { id: 's2', name: 'Chi', cls: '7h30', course: 'X', teacher: 'T' }];
const snapshot = (B) => JSON.stringify([B.DB, Object.keys(B.KV).filter((k) => !/^reg:|^sheetcache$/.test(k)).sort()]);
const BAD_EMAILS = ['admin@x.com', 'envt@x.com', 'kv-t@x.com', 'as@x.com', 'paused@x.com', 'moved@x.com', 'haspw@x.com', 'listed@x.com', 'a_b@x.com', 'a-b@x.com'];

(async () => {
  await t('no nameId: the same 403 for every email (unknown, on the list, has a password, admin, teacher, paused); no look-up, nothing written', async () => {
    const B = boot(DATA(), KVS()), before = snapshot(B);
    for (const email of ['nobody@x.com', 'listed@x.com', 'haspw@x.com', 'admin@x.com', 'envt@x.com', 'paused@x.com']) {
      const r = await B.call({ email, password: 'secret12', code: 'ABCD2345' }); assert.strictEqual(r.status, 403, email); assert.deepStrictEqual(r.body, { error: BYMAIL }, email);
    }
    assert.strictEqual(snapshot(B), before); assert.deepStrictEqual(B.writes.concat(B.queries), []);
  });
  await t('missing / wrong / closed code and a name of another class are refused before any write; jn:<ip> is never counted', async () => {
    for (const sheet of [null, SHEET()]) {
      const B = boot(DATA(), KVS(), { sheet }), before = snapshot(B), id = sheet ? 's1' : 'n1', other = sheet ? 's2' : 'n3';
      const want = [[{ code: '' }, 400], [{ code: 'bad' }, 400], [{ code: 'HHHH8888' }, 404], [{ code: 'ZZZZ2222' }, 410], [{ code: 'WXYZ6789' }, 409], [{ nameId: other }, 409], [{ nameId: 'gone' }, 409]];
      for (const [o, status] of want) { const r = await B.call(req(Object.assign({ nameId: id }, o))); assert.strictEqual(r.status, status, JSON.stringify(o) + ' ' + JSON.stringify(r.body)); assert.ok(!r.body.token); }
      assert.ok(/^Enter your class code\./.test((await B.call(req({ code: '' }))).body.error));
      assert.strictEqual(snapshot(B), before); assert.deepStrictEqual(B.writes, []); assert.ok(!Object.keys(B.KV).some((k) => k.indexOf('jn:') === 0));
    }
  });
  await t('every email problem: one and the same 409, the name stays free, nothing written (with and without a Sheet)', async () => {
    for (const sheet of [null, SHEET()]) {
      const B = boot(DATA(), KVS(), { sheet }), before = snapshot(B);
      for (const email of BAD_EMAILS) { const r = await B.call(req({ email, nameId: sheet ? 's1' : 'n1' })); assert.strictEqual(r.status, 409, email); assert.deepStrictEqual(r.body, { error: NO }, email); }
      assert.strictEqual(snapshot(B), before, sheet ? 'sheet' : 'names'); assert.deepStrictEqual(B.writes, []);
    }
  });
  await t('a roster row that the list does not return (beyond the 3000 cap) is still refused; nothing written', async () => {
    for (const sheet of [null, SHEET()]) {
      const B = boot(DATA(), {}, { sheet, unlisted: 'listed@x.com' }), before = snapshot(B);
      const r = await B.call(req({ email: 'listed@x.com', nameId: sheet ? 's1' : 'n1' }));
      assert.strictEqual(r.status, 409); assert.deepStrictEqual(r.body, { error: NO }); assert.strictEqual(snapshot(B), before); assert.deepStrictEqual(B.writes, []);
    }
  });
  await t('a taken name is refused', async () => {
    const B = boot(DATA()), r = await B.call(req({ nameId: 'n2' })); assert.strictEqual(r.status, 409); assert.ok(/already taken/.test(r.body.error)); assert.deepStrictEqual(B.writes, []);
  });
  await t('sign-up without a Sheet: claims the name, writes roster, saves the password, returns a token', async () => {
    const B = boot(DATA()), r = await B.call(req());
    assert.strictEqual(r.status, 200, JSON.stringify(r.body)); assert.strictEqual(r.body.token, 'token'); assert.deepStrictEqual(r.body.user, { email: 'new@x.com', name: 'An', role: 'student' });
    assert.ok(B.DB.names.n1.claimed && B.DB.names.n1.email === 'new@x.com'); assert.strictEqual(B.DB.roster['new@x.com'].cls, '17h'); assert.ok(B.KV['acct:new@x.com']);
  });
  await t('sign-up with a Google Sheet: names/<id> is created, roster row has sid', async () => {
    const B = boot(DATA(), {}, { sheet: SHEET() }), r = await B.call(req({ nameId: 's1' }));
    assert.strictEqual(r.status, 200, JSON.stringify(r.body)); assert.strictEqual(B.DB.names.s1.claimed, true); assert.strictEqual(B.DB.roster['new@x.com'].sid, 's1'); assert.ok(B.KV['acct:new@x.com']);
  });
  await t('two requests for one name at the same time: exactly one succeeds (both paths)', async () => {
    for (const sheet of [null, SHEET()]) {
      const B = boot(DATA(), {}, { sheet }), id = sheet ? 's1' : 'n1';
      const rs = await Promise.all([B.call(req({ nameId: id, email: 'one@x.com' })), B.call(req({ nameId: id, email: 'two@x.com' }), '2.2.2.2')]);
      assert.deepStrictEqual(rs.map((r) => r.status).sort(), [200, 409], JSON.stringify(rs.map((r) => r.body)));
      assert.strictEqual(['one@x.com', 'two@x.com'].filter((e) => B.DB.roster[e]).length, 1); assert.strictEqual(['one@x.com', 'two@x.com'].filter((e) => B.KV['acct:' + e]).length, 1);
    }
  });
  await t('kicked, then signs up again with the code and the name: works and off:<email> is cleared', async () => {
    const DB = DATA(); DB.names.n1 = { name: 'An', cls: '17h', claimed: true, email: 'k@x.com' }; DB.roster['k@x.com'] = { email: 'k@x.com', name: 'An', cls: '17h', role: 'student' };
    const B = boot(DB, { 'acct:k@x.com': '{}' });
    await B.T.adminKick(B.env, { email: 'k@x.com' }); assert.strictEqual(B.KV['off:k@x.com'], 'kicked');
    const r = await B.call(req({ email: 'k@x.com' })); assert.strictEqual(r.status, 200, JSON.stringify(r.body)); assert.ok(!('off:k@x.com' in B.KV));
  });
  await t('30 sign-up tries per network per hour (reg:<ip>)', async () => {
    const B = boot(DATA(), { 'reg:1.1.1.1': '30' }); assert.strictEqual((await B.call(req())).status, 429);
  });

  // ---- /api/admin/idcheck (read only)
  const IDS = () => ({
    profiles: { 'an-le-1-x-com': { email: 'an.le+1@x.com' }, 's-x-com': { email: 'other@x.com' }, abc123: { xp: 5 } },
    hwdone: { 's-x-com_g1': { email: 's@x.com', asgId: 'g1' }, h1: { email: 's@x.com', asgId: 'g1' } },
    roster: { 'a.b@x.com': { email: 'a.b@x.com' }, 'a_b@x.com': { email: 'a_b@x.com' }, 's@x.com': { email: 's@x.com' }, 'S@x.com': { email: 's@x.com' }, 'a-b@x.com': { role: 'teacher' } },
  });
  const check = async (B) => { const r = await B.T.adminIdCheck(B.env); return { status: r.status, body: JSON.parse(r.body) }; };
  await t('idcheck counts wrong ids and same-slug emails, writes nothing, one query per collection', async () => {
    const B = boot(IDS()), before = JSON.stringify(B.DB), r = await check(B), d = r.body;
    assert.strictEqual(r.status, 200); assert.strictEqual(d.complete, true); assert.strictEqual(d.problems, 4);
    assert.deepStrictEqual([d.profiles.scanned, d.profiles.bad, d.hwdone.scanned, d.hwdone.bad, d.dupes.count], [3, 2, 2, 1, 1]);
    assert.deepStrictEqual(d.profiles.sample[0], { id: 's-x-com', email: 'other@x.com', expected: 'other-x-com' });
    assert.deepStrictEqual(d.hwdone.sample, [{ id: 'h1', email: 's@x.com', asgId: 'g1', expected: 's-x-com_g1' }]);
    assert.deepStrictEqual(d.dupes.sample, [{ slug: 'a-b-x-com', emails: ['a.b@x.com', 'a_b@x.com'] }]);
    assert.strictEqual(JSON.stringify(B.DB), before); assert.deepStrictEqual(B.writes, []); assert.deepStrictEqual(B.queries.sort(), ['hwdone', 'profiles', 'roster']);
  });
  await t('idcheck keeps the sample short (20)', async () => {
    const DB = { profiles: {} }; for (let i = 0; i < 45; i++) DB.profiles['bad' + i] = { email: 'u' + i + '@x.com' };
    const d = (await check(boot(DB))).body; assert.strictEqual(d.profiles.bad, 45); assert.strictEqual(d.profiles.sample.length, 20);
  });
  await t('idcheck: a failed or broken read is an error (502), never "0 problems"', async () => {
    for (const o of [{ failQuery: 'hwdone' }, { errorRow: 'profiles' }]) { const r = await check(boot(IDS(), {}, o)); assert.strictEqual(r.status, 502); assert.ok(r.body.error && !('problems' in r.body)); }
  });
  await t('idcheck needs the admin key', async () => {
    const B = boot(IDS()), r = await B.T.onRequest({ request: { url: 'https://x.test/api/admin/idcheck', method: 'POST', json: async () => ({}), headers: { get: () => null } }, env: B.env });
    assert.strictEqual(r.status, 401); assert.deepStrictEqual(B.queries, []);
    assert.ok(/route === 'admin\/idcheck'\) return await adminIdCheck\(env\)/.test(SRC));
  });
  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
