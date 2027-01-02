// The server reads records that students' browsers write (attempts, homework, passes, claims, profiles). A field with an
// unexpected type must not stop a route; well-formed values stay as they were; numbers written back are safe integers.
// The REAL server code runs against an in-memory Firestore that speaks the REST value format. Node built-ins only.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'functions/api/[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest')
  .replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff=null,dlAdmin=null,dlPractice=null,dlHomework=null,dlRaw=null,dlReapMaybe=null,dlCheck=null,tNorm=null;')
  .replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(ROOT, 'md-hw.js'), 'utf8'));
const DAY = 864e5, now = Date.now(), EM = 's@x.com';

function server() {
  const KV = { assist: JSON.stringify({ 'as@x.com': { name: 'T', classes: ['7h'] } }) };
  const env = { ADMIN_EMAIL: 'a@x.com', FIREBASE_PROJECT_ID: 'demo', MD_KV: { get: async (k, t) => (k in KV ? (t === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v) => { KV[k] = v; }, delete: async (k) => { delete KV[k]; }, list: async () => ({ keys: [], list_complete: true }) } };
  const c = vm.createContext({ console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout });
  vm.runInContext(SRC + `
    var WHO = null, DB = null, WRITES = [];
    this.T = { hwaData, hwaAsg, adminSeason, adminOrphans, adminVouchers, adminIdCheck, adminExtLegacy, adminPassMarkers, spinWheel, fsGet, fsList, fromFields, toValue };
    this.set = function (w, d) { WHO = w; DB = d; WRITES = []; }; this.writes = function () { return WRITES; };
    idUser = async function () { return WHO; };
    var doc = function (col, id) { return { name: 'p/documents/' + col + '/' + id, updateTime: 't', fields: DB[col][id] }; };
    var all = function (col) { return Object.keys(DB[col] || {}).map(function (id) { return doc(col, id); }); };
    fs = async function (env, method, path, body) {
      var ok = function (d, status) { return { ok: !status, status: status || 200, json: async function () { return d; }, text: async function () { return ''; } }; };
      var parts = path.split('?')[0].split('/'), col = parts[1], id = parts[2] && decodeURIComponent(parts[2]);
      if (method === 'GET' && id) return (DB[col] || {})[id] ? ok(doc(col, id)) : ok({}, 404);
      if (method === 'GET') return ok({ documents: all(col) });
      if (path === ':runQuery') { var q = body.structuredQuery, f = q.where && q.where.fieldFilter;
        return ok(all(q.from[0].collectionId).filter(function (d) { return !f || (d.fields[f.field.fieldPath] || {}).stringValue === f.value.stringValue; }).map(function (d) { return { document: d }; })); }
      WRITES.push({ path: path, body: body });
      return ok({ status: ((body && body.writes) || []).map(function () { return {}; }) });
    };`, c);
  return { c, env };
}

// plain value -> REST value, as a browser SDK stores it; {raw} = a REST value taken as it is
function rv(v) {
  if (v && v.raw) return v.raw;
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(rv) } };
  const f = {}; Object.keys(v).forEach((k) => { f[k] = rv(v[k]); }); return { mapValue: { fields: f } };
}
const db = () => ({
  roster: { [EM]: { email: EM, name: 'An', cls: '7h', role: 'student' } }, classes: {}, exercises: {}, hwnotes: {}, names: {}, errors: {}, codes: {}, extitems: {},
  assignments: { a1: { cls: '7h', name: 'A', start: now - 5 * DAY, due: now + DAY, ex: ['l1'], ext: [{ id: 'x1', link: 'l', src: 's', note: '' }] } },
  config: { season: { id: 'S1', name: 'S', start: 1 } },
  attempts: { t1: { email: EM, cls: '7h', student: 'An', ex: 'l1', score: 3, total: 5, answered: 5, required: 5, asg: 'a1', kind: '', ts: now - DAY, stages: [1] }, t9: { email: 'gone@x.com', student: 'G', cls: '7h', ex: 'l1', ts: 5 } },
  hwdone: { h1: { email: EM, asgId: 'a1', ts: now - DAY, updatedAt: now - DAY, status: 'submitted', done: true, shot: { url: '/u', ts: 1 }, shots: { x1: { url: '/api/image/' + 'a'.repeat(22), ts: now - DAY } } }, h2: { email: EM, asgId: 'a1', ts: now - 2 * DAY } },
  passes: { p1: { email: EM, asgId: 'a1', kind: 'day', month: 'm', ts: now, item: true } }, redeems: { r1: { email: EM, label: 'l', name: 'n', ts: now, kind: 'ext' } },
  profiles: { 's-x-com': { email: EM, xp: 900, xpLife: 900, peakXp: 900, peakIdx: 3, season: 'S1', seasons: [{ id: 'S0', name: 'x' }], inv: [{ id: 'i1', kind: 'ext', used: false, ts: now }], spins: 1, freezes: 0, dname: 'An', pity: { rl: 1, tp: 1 }, extra: { keep: 'me' } } },
});
const rest = (plain) => { const o = {}; Object.keys(plain).forEach((col) => { o[col] = {}; Object.keys(plain[col]).forEach((id) => { const m = rv(plain[col][id]).mapValue; o[col][id] = m.fields; }); }); return o; };

const WHOS = { admin: { em: 'a@x.com', role: 'teacher', adm: true }, assistant: { em: 'as@x.com', role: 'assistant' }, student: { em: EM, role: 'student' } };
const CALLS = [['hwa/data', 'assistant', (T, env) => T.hwaData(env, {}, { days: 60 })],
  ['hwa/asg', 'assistant', (T, env) => T.hwaAsg(env, {}, { op: 'save', id: 'a1', rec: { cls: '7h', name: 'A', start: now - 5 * DAY, due: now + DAY, ex: ['l1'], ext: [{ id: 'x1', link: 'https://e.com' }, { link: 'https://f.com' }] } })],
  ['season preview', 'admin', (T, env) => T.adminSeason(env, { op: 'preview', id: 'S2' })], ['season start', 'admin', (T, env) => T.adminSeason(env, { op: 'start', id: 'S2' })],
  ['orphans', 'admin', (T, env) => T.adminOrphans(env, { op: 'preview' })], ['vouchers', 'admin', (T, env) => T.adminVouchers(env, { op: 'preview' })], ['idcheck', 'admin', (T, env) => T.adminIdCheck(env)],
  ['extlegacy', 'admin', (T, env) => T.adminExtLegacy(env, { op: 'apply', confirm: 'RETIRE' })], ['passmarkers', 'admin', (T, env) => T.adminPassMarkers(env, { op: 'preview' })],
  ['spin', 'student', (T, env) => T.spinWheel(env, {}, { rid: 'rid' + Math.random().toString(36).slice(2, 10) })]];

// every integer the server sends to the database is a safe integer
const unsafe = (x) => (x && typeof x === 'object' ? ('integerValue' in x ? !Number.isSafeInteger(Number(x.integerValue)) : Object.values(x).some(unsafe)) : false);
const S = server();
async function call(entry, data) {
  S.c.set(WHOS[entry[1]], data);
  const r = await entry[2](S.c.T, S.env);
  assert.ok(!S.c.writes().some((w) => unsafe(w.body)), 'unsafe integer written by ' + entry[0]);
  return r;
}
const paths = (x, pre, o) => { Object.keys(x).forEach((k) => { const p = pre.concat(k); o.push(p); if (x[k] && typeof x[k] === 'object') paths(x[k], p, o); }); return o; };
const ODD_MAP = { raw: { mapValue: { fields: { toString: { integerValue: '1' }, valueOf: { integerValue: '1' } } } } };
const ODD = [['map', ODD_MAP], ['null', null], ['number', 5], ['text', 'x'], ['list', { raw: { arrayValue: { values: [ODD_MAP.raw] } } }],
  ['very large', { raw: { integerValue: '1e+300' } }], ['large double', { raw: { doubleValue: 1e300 } }], ['not a number', { raw: { doubleValue: 'NaN' } }]];

(async () => {
  let pass = 0, fail = 0;
  const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + (e && e.message || e)); } };

  await t('well-formed records are read exactly as stored', async () => {
    const plain = db(); S.c.set(WHOS.admin, rest(plain));
    for (const col of ['attempts', 'hwdone', 'passes', 'redeems', 'profiles']) for (const row of await S.c.T.fsList(S.env, col)) {
      const got = Object.assign({}, row); delete got.id;
      assert.strictEqual(JSON.stringify(got), JSON.stringify(plain[col][row.id]), col + '/' + row.id);
    }
  });

  await t('odd types are turned into the expected ones', async () => {
    S.c.set(WHOS.admin, rest({ attempts: { a: { ts: 'x', student: 7, cls: ODD_MAP, items: 'x', grade: 5, unknown: 'kept' } }, hwdone: { h: { updatedAt: ODD_MAP, shots: { x1: { url: 5, ts: 'x' }, x2: 3 } } }, profiles: { p: { xp: { raw: { integerValue: '1e+300' } }, inv: [1, { id: ODD_MAP }] } } }));
    const a = (await S.c.T.fsGet(S.env, 'attempts', 'a')).data, h = (await S.c.T.fsGet(S.env, 'hwdone', 'h')).data, p = (await S.c.T.fsGet(S.env, 'profiles', 'p')).data;
    assert.strictEqual(JSON.stringify(a), JSON.stringify({ ts: 0, student: '7', cls: '', unknown: 'kept' }));
    assert.strictEqual(JSON.stringify(h), JSON.stringify({ updatedAt: 0, shots: { x1: { url: '5', ts: 0 } } }));
    assert.strictEqual(p.xp, 8.64e15); assert.strictEqual(JSON.stringify(p.inv), '[{"id":{}}]');
    assert.strictEqual(S.c.T.toValue(1e300).integerValue, String(Number.MAX_SAFE_INTEGER));
  });

  await t('a number field holding a Timestamp is read as milliseconds', async () => {
    const at = '2026-12-30T03:04:05.123456Z', ts = { raw: { timestampValue: at } };
    S.c.set(WHOS.admin, rest({ attempts: { a: { ts, score: '2026-12-30', total: '30 December 2026 10:00' } }, hwdone: { h: { updatedAt: ts, shots: { x1: { url: 'u', ts } } } } }));
    const a = (await S.c.T.fsGet(S.env, 'attempts', 'a')).data, h = (await S.c.T.fsGet(S.env, 'hwdone', 'h')).data;
    assert.strictEqual(a.ts, Date.parse(at)); assert.strictEqual(h.updatedAt, Date.parse(at)); assert.strictEqual(h.shots.x1.ts, Date.parse(at));
    assert.strictEqual(a.score, 0); assert.strictEqual(a.total, 0); // no time of day, or not that form
  });

  for (const entry of CALLS) await t(entry[0] + ': one odd field never stops the whole call', async () => {
    const base = (await call(entry, rest(db()))).status;
    assert.ok(base < 500, 'base ' + base);
    const bad = [];
    for (const col of ['attempts', 'hwdone', 'passes', 'redeems', 'profiles']) for (const id of Object.keys(db()[col])) for (const p of paths(db()[col][id], [], [])) {
      if (p.join() === 'email') continue;
      for (const [label, v] of ODD) {
        const d = db(); let q = d[col][id]; p.slice(0, -1).forEach((k) => { q = q[k]; }); q[p[p.length - 1]] = v;
        try { const r = await call(entry, rest(d)); if (r.status >= 500) bad.push(col + '.' + p.join('.') + ' ' + label + ' ' + r.status); } catch (e) { bad.push(col + '.' + p.join('.') + ' ' + label + ': ' + e.message); }
      }
    }
    assert.strictEqual(bad.length, 0, bad.slice(0, 5).join(' | ') + ' (' + bad.length + ')');
  });

  await t('season start: a very large number is kept in range, unknown fields are not rewritten', async () => {
    const d = db(); d.profiles['s-x-com'].xp = { raw: { integerValue: '1e+300' } };
    const r = await call(CALLS[3], rest(d)), out = JSON.parse(r.body);
    assert.strictEqual(out.reset, 1); assert.strictEqual(out.failed, 0);
    const w = S.c.writes().find((x) => x.path === ':batchWrite').body.writes[0];
    assert.ok(!('extra' in w.update.fields) && w.updateMask.fieldPaths.indexOf('extra') < 0);
  });

  console.log('---- ' + pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})();
