// Edit class, server side (31/12/2026): POST /api/admin/class (class, course, teacher, move history) with the real server
// code and an in-memory Firestore. No network. Run: node tests/admin-class.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TNORM = /^export const tNorm = .*$/m.exec(read('dictation-server.js'))[0].replace('export ', '');

function server() {
  const SRC = read(path.join('functions', 'api', '[[path]].js')).replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, () => TNORM + ' const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => read('md-hw.js'));
  const KV = { staff: JSON.stringify({ 't1@example.test': { name: 'Cô Lan' }, 't2@example.test': { name: 'Mr. Binh' } }) }, DB = { roster: {} }, W = [], V = {};
  const env = { ADMIN_EMAIL: 'boss@example.test', MD_KV: { get: async (k, ty) => (k in KV ? (ty === 'json' ? JSON.parse(KV[k]) : KV[k]) : null), put: async (k, v) => { KV[k] = v; }, delete: async (k) => { delete KV[k]; } } };
  const ctx = vm.createContext({ console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; this.headers = (o && o.headers) || {}; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout });
  vm.runInContext(SRC + `;this.T={adminClass,onRequest,toFields,fromFields};
    var DB,W,V;this.set=function(d,w,v){DB=d;W=w;V=v};
    fsGet=async function(env,col,id){var c=DB[col]||{};return c[id]?{data:JSON.parse(JSON.stringify(c[id])),updateTime:'v'+(V[id]||0)}:null};
    fsPut=async function(env,col,id,o){(DB[col]=DB[col]||{})[id]=o};fsList=async function(env,col){var c=DB[col]||{};return Object.keys(c).map(function(k){return Object.assign({id:k},c[k])})};
    fsUpdate=async function(env,col,id,o,ut){if(ut&&ut!=='v'+(V[id]||0))return false;V[id]=(V[id]||0)+1;W.push({id:id,o:o,ut:ut});Object.assign(DB[col][id],fromFields(toFields(o)));return true};
    envGate=async function(){return {ok:true}};envScope=function(e){return e};`, ctx);
  ctx.set(DB, W, V);
  const call = async (body) => { const r = await ctx.T.adminClass(env, body); return { status: r.status, d: JSON.parse(r.body) }; };
  const add = (id, o) => { DB.roster[id] = Object.assign({ email: id, name: 'S', role: 'student', cls: '17h', course: 'C', teacher: 'Lan' }, o); return DB.roster[id]; };
  return { ctx, env, DB, W, V, call, add };
}
const A = 'a@example.test';

(async () => {
  await t('old parameters {email, cls, course}: saved, one move, teacher kept', async () => {
    const S = server(), r = S.add(A), before = Date.now();
    const x = await S.call({ email: A, cls: '15H', course: 'D' });
    assert.strictEqual(x.status, 200); assert.deepStrictEqual(x.d, { ok: true, cls: '15h', teacher: 'Lan', moved: true });
    assert.strictEqual(r.cls, '15h'); assert.strictEqual(r.course, 'D'); assert.strictEqual(r.teacher, 'Lan');
    assert.ok(r.moves.length === 1 && r.moves[0].from === '17h' && r.moves[0].to === '15h' && r.moves[0].at >= before && typeof r.moves[0].at === 'number');
    assert.ok(!('teacher' in S.W[0].o), 'teacher not in the update'); assert.strictEqual(S.W[0].ut, 'v0', 'saved only if unchanged since read');
  });
  await t('no move for course / teacher only, "17H" -> "17h", or saving twice', async () => {
    const S = server(), r = S.add(A, { cls: '17H' });
    let x = await S.call({ email: A, cls: '17h', course: 'D', teacher: 'Binh' });
    assert.strictEqual(x.d.moved, false); assert.ok(!('moves' in r)); assert.strictEqual(r.teacher, 'Binh');
    await S.call({ email: A, cls: '15h', course: 'D' }); await S.call({ email: A, cls: '15h', course: 'D' });
    assert.strictEqual(r.moves.length, 1);
  });
  await t('teacher: staff or class-list name accepted, "" saved, unknown refused with nothing written', async () => {
    const S = server(), r = S.add(A); S.add('b@example.test', { teacher: 'Thầy Sheet' });
    for (const name of ['Lan', '  Mr.   Binh ', 'sheet']) assert.strictEqual((await S.call({ email: A, cls: '17h', teacher: name })).status, 200, name);
    const n = S.W.length, bad = await S.call({ email: A, cls: '15h', course: 'Z', teacher: 'Nobody' });
    assert.strictEqual(bad.status, 400); assert.strictEqual(bad.d.error, 'Choose a teacher from the list.');
    assert.strictEqual((await S.call({ email: A, cls: '15h', teacher: 'Cô ' })).status, 400, 'a title alone is not a name');
    assert.strictEqual(S.W.length, n); assert.strictEqual(r.cls, '17h'); assert.ok(!('moves' in r));
    const x = await S.call({ email: A, cls: '17h', teacher: '' }); assert.strictEqual(x.d.teacher, ''); assert.strictEqual(r.teacher, '');
  });
  await t('history keeps the last 20, oldest first; damaged moves do not crash', async () => {
    const S = server(), r = S.add(A, { moves: Array.from({ length: 20 }, (_, i) => ({ from: 'x' + i, to: 'y', at: i + 1 })) });
    await S.call({ email: A, cls: '15h' });
    assert.strictEqual(r.moves.length, 20); assert.strictEqual(r.moves[0].from, 'x1'); assert.strictEqual(r.moves[19].from, '17h');
    for (const bad of ['oops', 7, null, { a: 1 }, [null, 'x']]) {
      const q = S.add('c@example.test', { moves: bad });
      assert.strictEqual((await S.call({ email: 'c@example.test', cls: '15h' })).status, 200);
      assert.strictEqual(q.moves.length, 1);
    }
  });
  await t('two saves at once: one is told to try again; old class-list id still protected', async () => {
    const S = server(); S.add('OLD-ID', { email: A });
    const [x, y] = await Promise.all([S.call({ email: A, cls: '15h' }), S.call({ email: A, cls: '9h' })]);
    assert.deepStrictEqual([x.status, y.status].sort(), [200, 500]); assert.strictEqual(S.DB.roster['OLD-ID'].moves.length, 1);
  });
  await t('not a student: 404, nothing written', async () => {
    const S = server(); S.add(A, { role: 'teacher' });
    assert.strictEqual((await S.call({ email: A, cls: '15h' })).status, 404);
    assert.strictEqual((await S.call({ email: 'no@example.test', cls: '15h' })).status, 404);
    assert.strictEqual(S.W.length, 0);
  });
  await t('a staff or assistant account is refused even with a class-list row; paused students and testers can be edited', async () => {
    const S = server();
    Object.assign(S.env, { TEACHERS: 'env@example.test' });
    await S.env.MD_KV.put('assist', JSON.stringify({ 'as@example.test': { name: 'As', classes: ['17h'] } }));
    for (const em of ['boss@example.test', 't1@example.test', 'env@example.test', 'as@example.test']) {
      S.add(em); assert.strictEqual((await S.call({ email: em, cls: '15h' })).status, 404, em);
    }
    assert.strictEqual(S.W.length, 0);
    S.add(A); await S.env.MD_KV.put('off:' + A, 'off'); assert.strictEqual((await S.call({ email: A, cls: '15h' })).status, 200);
    S.add('qa@example.test', { tester: true }); assert.strictEqual((await S.call({ email: 'qa@example.test', cls: '15h' })).status, 200);
  });
  await t('a row removed during the save is not written back', async () => {
    const S = server(); S.add('OLD-ID', { email: A });
    vm.runInContext("var g=fsGet;fsGet=async function(env,col,id){if(col==='roster'&&id==='OLD-ID')delete DB.roster[id];return g(env,col,id)};", S.ctx);
    const x = await S.call({ email: A, cls: '15h' });
    assert.strictEqual(x.status, 404); assert.strictEqual(S.W.length, 0); assert.ok(!('OLD-ID' in S.DB.roster));
  });
  await t('every write carries the updateTime of the row that was read', async () => {
    const S = server(); S.add(A); S.add('OLD-ID', { email: 'o@example.test' });
    await S.call({ email: A, cls: '15h' }); await S.call({ email: 'o@example.test', cls: '15h' });
    assert.ok(S.W.length === 2 && S.W.every((w) => w.ut));
  });
  await t('a new tester account gets the class written like every other class', async () => {
    const S = server(); vm.runInContext('seedTester=async function(){return 0};savePassword=async function(){};this.T.adminTester=adminTester;', S.ctx);
    const r = await S.ctx.T.adminTester(S.env, { op: 'create', email: 'n@example.test', password: 'secret1', cls: '15H' });
    assert.strictEqual(JSON.parse(r.body).cls, '15h');
  });
  await t('admin only: /api/admin/class without a valid admin key is refused', async () => {
    const S = server(); S.add(A);
    Object.assign(S.env, { FIREBASE_PROJECT_ID: 'p', FIREBASE_PRIVATE_KEY: 'k' });
    for (const key of ['', 'k'.repeat(43)]) {
      const res = await S.ctx.T.onRequest({ env: S.env, request: { method: 'POST', url: 'https://x.test/api/admin/class', headers: { get: (h) => (h === 'X-Admin-Key' ? key : null) }, text: async () => JSON.stringify({ email: A, cls: '15h' }), json: async () => ({ email: A, cls: '15h' }) } });
      assert.strictEqual(res.status, 401);
    }
    assert.strictEqual(S.W.length, 0);
  });
  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); if (fail) process.exitCode = 1;
})();
