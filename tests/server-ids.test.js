// Server: a listed record's id is its document id; ids of external tasks stay within x1..x999 and never reuse one that is
// taken; POST /api/audio saves a recording. The REAL server code, in-memory Firestore (REST format) and KV. Node built-ins only.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), H = require(path.join(ROOT, 'md-hw.js'));
const SRC = fs.readFileSync(path.join(ROOT, 'functions/api/[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest')
  .replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff=null,dlAdmin=null,dlPractice=null,dlHomework=null,dlRaw=null,dlReapMaybe=null,dlCheck=null,tNorm=null;')
  .replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(ROOT, 'md-hw.js'), 'utf8'));
const DAY = 864e5, now = Date.now();

function rv(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isSafeInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(rv) } };
  const f = {}; Object.keys(v).forEach((k) => { f[k] = rv(v[k]); }); return { mapValue: { fields: f } };
}
function server() {
  const KV = { assist: JSON.stringify({ 'as@x.com': { name: 'T', classes: ['7h'] } }) }, META = {}, DB = {};
  const env = { ADMIN_EMAIL: 'a@x.com', MD_KV: { get: async (k, t) => (k in KV ? (t === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v, o) => { KV[k] = v; META[k] = o; }, delete: async (k) => { delete KV[k]; }, getWithMetadata: async (k) => (k in KV ? { value: KV[k], metadata: META[k] && META[k].metadata } : { value: null, metadata: null }), list: async () => ({ keys: [], list_complete: true }) } };
  const c = vm.createContext({ console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; this.headers = (o && o.headers) || {}; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout });
  c.DB = DB; c.rv = (o) => rv(o).mapValue.fields;
  vm.runInContext(SRC + `
    var WHO = null, STAFF = '', PUTS = [];
    this.T = { hwaData, hwaAsg, adminExtLegacy, fsList, fsQueryDocs, audioUpload, audioServe };
    this.who = function (w, staff) { WHO = w; STAFF = staff || ''; }; this.puts = PUTS;
    idUser = async function () { return WHO; }; staffEmail = async function () { return STAFF; };
    var doc = function (col, id) { return { name: 'p/documents/' + col + '/' + id, updateTime: 't', fields: rv(DB[col][id]) }; };
    var all = function (col) { return Object.keys(DB[col] || {}).map(function (id) { return doc(col, id); }); };
    fs = async function (env, method, path, body) {
      var ok = function (d, status) { return { ok: !status, status: status || 200, json: async function () { return d; }, text: async function () { return ''; } }; };
      var parts = path.split('?')[0].split('/'), col = parts[1], id = parts[2] && decodeURIComponent(parts[2]);
      if (method === 'GET' && id) return (DB[col] || {})[id] ? ok(doc(col, id)) : ok({}, 404);
      if (method === 'GET') return ok({ documents: all(col) });
      if (path === ':runQuery') { var q = body.structuredQuery, f = q.where && q.where.fieldFilter;
        return ok(all(q.from[0].collectionId).filter(function (d) { return !f || (d.fields[f.field.fieldPath] || {}).stringValue === f.value.stringValue; }).map(function (d) { return { document: d }; })); }
      if (method === 'PATCH' && DB.broken === col + '/' + id.split('_')[1]) return ok({}, 500);
      if (method === 'PATCH') PUTS.push({ col: col, id: id, data: fromFields(body.fields) });
      return ok({});
    };`, c);
  return { c, env, DB, KV };
}

const task = (id, link) => (id ? { id, link: 'https://f.example.com/' + link } : { link: 'https://f.example.com/' + link });
const asg = (ext) => ({ cls: '7h', name: 'A', start: now - DAY, due: now + DAY, ex: [], ext });
const shot = (ids) => ({ email: 's@x.com', asgId: 'a1', shots: Object.fromEntries(ids.map((i) => [i, { url: 'u', ts: 1 }])) });
async function save(oldExt, ext, shots) {
  const S = server();
  S.DB.assignments = { a1: asg(oldExt) }; S.DB.hwdone = { h1: shot(shots) };
  S.c.who({ em: 'as@x.com', role: 'assistant' });
  const r = await S.c.T.hwaAsg(S.env, {}, { op: 'save', id: 'a1', rec: asg(ext) });
  assert.strictEqual(r.status, 200, r.body);
  return S.c.puts.find((p) => p.col === 'assignments').data.ext.map((x) => x.id).join(' ');
}

(async () => {
  let pass = 0, fail = 0;
  const t = async (name, fn) => { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + (e && e.message || e)); } };

  await t('records: the document id wins over a field called id; other tables are read as before', async () => {
    const S = server();
    for (const col of ['attempts', 'hwdone', 'passes', 'redeems', 'cards', 'errors', 'profiles', 'exercises']) {
      S.DB[col] = { real: { id: 'other', email: 's@x.com' }, plain: { email: 's@x.com' } };
      const want = col === 'exercises' ? 'other plain' : 'real plain';
      assert.strictEqual((await S.c.T.fsList(S.env, col)).map((r) => r.id).join(' '), want, col);
      assert.strictEqual((await S.c.T.fsQueryDocs(S.env, col, 'email', 's@x.com')).map((r) => r.id).join(' '), want, col);
    }
  });

  await t('next external task number: stays within x1..x999, takes a free one past 999, ignores other keys', () => {
    assert.strictEqual(H.extNext([{ id: 'x998' }], []), 999);
    assert.strictEqual(H.extNext([{ id: 'x999' }], [shot(['x1', 'x3'])]), 2);
    assert.strictEqual(H.extNext([{ id: 'x2' }], [shot(['x999', 'x1'])]), 3);
    assert.strictEqual(H.extNext([{ id: 'x2' }], [shot(['x1000', 'x0', 'x05', 'note'])]), 3);
    assert.strictEqual(H.extNext(Array.from({ length: 999 }, (_, i) => ({ id: 'x' + (i + 1) })), []), 0);
  });

  await t('saving: kept tasks keep their id, a new task gets one nobody has used', async () => {
    const old = [task('x1', 'a'), task('x2', 'b')];
    assert.strictEqual(await save(old, [task('x1', 'a'), task('x3', 'c')], ['x2', 'x3']), 'x1 x4');
    assert.strictEqual(await save(old, [task('x2', 'b'), task('x1000', 'c')], ['x1']), 'x2 x3');
    assert.strictEqual(await save(old, [task('x1', 'a'), task('x1', 'c'), task(null, 'd')], []), 'x1 x3 x4');
    assert.strictEqual(await save(old, [task(null, 'a'), task(null, 'b')], ['x1', 'x2']), 'x1 x2');
  });

  await t('saving past 999: free numbers only, never one with a screenshot', async () => {
    const old = [task('x999', 'a')];
    assert.strictEqual(await save(old, [task('x999', 'a'), task('x1000', 'b'), task('x1001', 'c')], ['x1', 'x2', 'x4']), 'x999 x3 x5');
    assert.strictEqual(await save(old, [task('x999', 'a'), task('x1', 'b')], ['x1']), 'x999 x2');
  });

  const three = [task('x1', 'a'), task('x2', 'b'), task('x3', 'c')], bare = (l) => task(null, l);
  await t('without ids: a changed link keeps the id of the task at that place', async () => {
    assert.strictEqual(await save([task('x1', 'a')], [bare('new')], ['x1']), 'x1');
    assert.strictEqual(await save(three, [bare('a'), bare('new'), bare('c')], ['x1', 'x2', 'x3']), 'x1 x2 x3');
  });
  await t('without ids: tasks moved or removed are found by their link', async () => {
    assert.strictEqual(await save(three, [bare('c'), bare('a'), bare('b')], ['x1', 'x2', 'x3']), 'x3 x1 x2');
    assert.strictEqual(await save(three, [bare('b'), bare('c')], ['x1', 'x2', 'x3']), 'x2 x3');
    assert.strictEqual(await save(three, [bare('new'), bare('a')], ['x1', 'x2', 'x3']), 'x4 x1');
    assert.strictEqual(await save([task('x1', 'a'), task('x2', 'a')], [bare('a'), bare('a')], ['x1']), 'x1 x2');
  });
  await t('stored ids are given out before new numbers, wherever they are in the list', async () => {
    assert.strictEqual(await save(three, [bare('new'), task('x1', 'a')], []), 'x4 x1'); // place 1 is taken by the task that has the id; x2, x3 were stored
    assert.strictEqual(await save([task('x1', 'a')], [bare('new'), task('x1', 'a')], []), 'x2 x1');
    assert.strictEqual(await save([task('x1', 'a')], [task('x1000', 'new'), task('x1', 'a')], []), 'x2 x1');
  });
  await t('a stored id of an older form is kept while its task is there', async () => {
    assert.strictEqual(await save([task('x0', 'a')], [task('x0', 'a'), bare('new')], ['x0']), 'x0 x1');
    assert.strictEqual(await save([task('x0', 'a')], [bare('a')], ['x0']), 'x0');
    assert.strictEqual(await save([task('x1', 'a')], [task('x1', 'a'), task('x0', 'new')], []), 'x1 x2');
  });
  await t('a new assignment without ids gets x1, x2, x3 in order', async () => {
    const S = server(); S.c.who({ em: 'as@x.com', role: 'assistant' });
    const r = await S.c.T.hwaAsg(S.env, {}, { op: 'save', rec: asg([bare('a'), bare('b'), bare('c')]) });
    assert.strictEqual(r.status, 200, r.body);
    assert.strictEqual(S.c.puts.find((p) => p.col === 'assignments').data.ext.map((x) => x.id).join(' '), 'x1 x2 x3');
  });

  await t('one id sent for two tasks: the second gets a number without a screenshot', async () => {
    assert.strictEqual(await save([task('x1', 'a')], [task('x1', 'a'), task('x1', 'b')], ['x2']), 'x1 x3');
  });

  const ext = (id) => ({ id, kind: 'ext', used: false });
  const profiles = () => ({ p1: { email: 'a@x.com', inv: [ext('i1')] }, p2: { email: 'b@x.com', inv: [ext('i2')] }, p3: { email: 'c@x.com', inv: [ext('i3')] } });
  const retire = async (S) => { const r = await S.c.T.adminExtLegacy(S.env, { op: 'apply', confirm: 'RETIRE' }); return { status: r.status, d: JSON.parse(r.body), wrote: S.c.puts.filter((p) => p.col === 'profiles').map((p) => p.id).join(' ') }; };
  for (const [what, broken] of [['backup', 'audit/p2'], ['write', 'profiles/bad']]) await t('extlegacy apply: a failed ' + what + ' is listed and the next profiles are still done', async () => {
    const S = server(); S.DB.profiles = profiles();
    if (what === 'write') S.DB.profiles = { p1: profiles().p1, p_bad: profiles().p2, p3: profiles().p3 };
    S.DB.broken = broken;
    const r = await retire(S);
    assert.strictEqual(r.status, 200); assert.strictEqual(r.d.profilesChanged, 2); assert.strictEqual(r.d.failed.length, 1); assert.strictEqual(r.wrote, 'p1 p3');
  });

  await t('extlegacy apply: a list that reaches the row limit stops before anything is written', async () => {
    const S = server(); S.DB.profiles = profiles(); S.DB.extitems = {};
    for (let i = 0; i < 3000; i++) S.DB.extitems['e' + i] = { email: 'z@x.com' };
    const r = await retire(S);
    assert.strictEqual(r.status, 409); assert.ok(/nothing was changed/.test(r.d.error)); assert.strictEqual(S.c.puts.length, 0);
    assert.strictEqual((await S.c.T.adminExtLegacy(S.env, { op: 'preview' })).status, 200);
  });

  const req = (type, n) => ({ headers: { get: (h) => (h === 'Content-Type' ? type : h === 'Content-Length' ? String(n) : null) }, arrayBuffer: async () => new Uint8Array(n).buffer, method: 'GET' });
  await t('POST /api/audio: a student saves a speaking recording and it can be played', async () => {
    const S = server(); S.c.who({ em: 's@x.com', role: 'student' });
    const r = await S.c.T.audioUpload(S.env, req('audio/webm;codecs=opus', 5000), new URL('https://x/api/audio?kind=speaking'), '1.1.1.1'), d = JSON.parse(r.body);
    assert.strictEqual(r.status, 200); assert.strictEqual(d.size, 5000); assert.ok(/^\/api\/audio\/[A-Za-z0-9_-]{22}$/.test(d.url) && d.url.endsWith(d.id));
    const g = await S.c.T.audioServe(S.env, req('', 0), d.id);
    assert.strictEqual(g.status, 200); assert.strictEqual(g.headers['Content-Type'], 'audio/webm'); assert.strictEqual(g.body.byteLength, 5000);
  });

  await t('POST /api/audio: a teacher saves a lesson recording', async () => {
    const S = server(); S.c.who(null, 't@x.com');
    const kind = vm.runInContext('AUDIO_KINDS', S.c).find((k) => k !== 'speaking');
    const r = await S.c.T.audioUpload(S.env, req('audio/mpeg', 5000), new URL('https://x/api/audio?kind=' + kind), '1.1.1.1');
    assert.strictEqual(r.status, 200, r.body); assert.strictEqual(JSON.parse(r.body).size, 5000);
  });

  console.log('---- ' + pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})();
