// Server reliability: atomic create-only commit, capped AI tries (failures use no quota), nosniff on audio, Firestore timeout.
// Runs the real functions/api/[[path]].js in Node with a fake Firestore, Gemini and KV. No network.
// Run: node tests/server-reliability.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(__dirname, '..', 'md-hw.js'), 'utf8'));
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const E = 'stu@x.com', ID = 'abcdefghij12';

// gemStatus: what the fake Gemini answers
function boot() {
  const KV = {}, S = { KV, gemini: 0, gemStatus: 403 };
  const fetch = async (url) => { if (/generativelanguage/.test(String(url))) S.gemini++; return { ok: false, status: S.gemStatus, json: async () => ({}), text: async () => '' }; };
  const env = { FIREBASE_PROJECT_ID: 'p1', FIREBASE_PRIVATE_KEY: 'x', ADMIN_EMAIL: 'admin@x.com', GEMINI_KEY: 'k', GEMINI_MODELS: 'gemini-3.8-flash', AI_DAILY_LIMIT: '2',
    MD_KV: { get: async (k) => (k in KV ? KV[k] : null), put: async (k, v) => { KV[k] = String(v); }, delete: async (k) => { delete KV[k]; } } };
  const ctx = vm.createContext({ fetch, console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; this.headers = (o && o.headers) || {}; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout, clearTimeout, Date, Math, JSON, AbortController, AbortSignal });
  vm.runInContext(SRC + '\n;this.T={onRequest,dayOf,fsCommitNew,audioServe,realFs:fs,setFs:function(f){fs=f},setWho:function(w){verifyIdToken=async function(){return w}},setToken:function(){accessToken=async function(){return "t"}},setAudio:function(a){audioGet=async function(){return a}}};', ctx, { filename: 'server.js' });
  ctx.T.setWho({ em: E, role: 'student', uid: 'u1' });
  S.T = ctx.T; S.env = env; S.ctx = ctx; S.day = ctx.T.dayOf().day;
  S.call = async (route, body) => { const r = await ctx.T.onRequest({ request: { url: 'https://x.test/api/' + route, method: 'POST', json: async () => body, headers: { get: () => null } }, env }); return { status: r.status, d: JSON.parse(r.body) }; };
  return S;
}
const doc = (obj) => ({ ok: true, status: 200, json: async () => ({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }])), updateTime: 'u1' }) });

(async () => {
  await t('fsCommitNew: one commit, create-only precondition on the first write only', async () => {
    const S = boot(); let seen; S.T.setFs(async (env, method, p, body) => { seen = { method, p, body }; return { ok: true }; });
    assert.strictEqual(await S.T.fsCommitNew(S.env, { col: 'dlSubs', id: 'k', obj: { a: 1 } }, [{ col: 'attempts', id: 'k', obj: { b: 'x' } }]), true);
    const w = JSON.parse(JSON.stringify(seen.body.writes));
    assert.strictEqual(seen.method + ' ' + seen.p, 'POST :commit');
    assert.deepStrictEqual(w.map((x) => x.update.name), ['projects/p1/databases/(default)/documents/dlSubs/k', 'projects/p1/databases/(default)/documents/attempts/k']);
    assert.deepStrictEqual(w.map((x) => x.currentDocument), [{ exists: false }, undefined]);
  });
  await t('fsCommitNew: already exists = false; contention, 429 and 500 throw', async () => {
    const S = boot(); const go = (status, name) => { S.T.setFs(async () => ({ ok: false, status, text: async () => JSON.stringify({ error: { status: name } }) })); return S.T.fsCommitNew(S.env, { col: 'dlSubs', id: 'k', obj: {} }, []); };
    assert.strictEqual(await go(409, 'ALREADY_EXISTS'), false); assert.strictEqual(await go(400, 'FAILED_PRECONDITION'), false);
    for (const [s, n] of [[409, 'ABORTED'], [429, 'RESOURCE_EXHAUSTED'], [500, 'INTERNAL'], [503, 'UNAVAILABLE']]) await assert.rejects(go(s, n), /firestore commit/);
  });
  await t('ai/correct: Gemini errors use no quota, tries stop at 3 x the daily limit; client tzo gives no new day', async () => {
    const S = boot(); S.T.setFs(async () => doc({ kind: 'submission', text: 'This is my essay text.', email: E, ts: Date.now() }));
    for (let i = 0; i < 6; i++) assert.strictEqual((await S.call('ai/correct', { attemptId: ID })).status, 502);
    for (const tzo of [undefined, 840, -840]) { const r = await S.call('ai/correct', { attemptId: ID, tzo }); assert.strictEqual(r.status, 429); assert.strictEqual(r.d.error, "You have used today's AI checks. Try again tomorrow."); }
    assert.strictEqual(S.gemini, 6); assert.ok(!Object.keys(S.KV).some((k) => k.startsWith('aiq:')), 'no successful-check quota used');
    assert.ok(Number(S.KV['aiqt:' + E + ':' + S.day]) >= 6); assert.ok(!('ai:' + ID in S.KV), 'no pending lock left');
  });
  await t('ai/practice: same cap (150 tries), the 50-a-day success quota is untouched', async () => {
    const S = boot(); S.T.setFs(async () => doc({ email: E, original: 'a', corrected: 'b', type: 'Grammar' }));
    S.KV['aipqt:' + E + ':' + S.day] = '149';
    assert.strictEqual((await S.call('ai/practice', { errorId: 'err_12345' })).status, 502);
    const r = await S.call('ai/practice', { errorId: 'err_12345' }); assert.strictEqual(r.status, 429); assert.strictEqual(r.d.error, "You have used today's AI exercises. Try again tomorrow.");
    assert.strictEqual(S.gemini, 1); assert.ok(!Object.keys(S.KV).some((k) => k.startsWith('aipq:')));
  });
  await t('audio: nosniff on full, range and 416 answers', async () => {
    const S = boot(); S.T.setAudio({ buf: new Uint8Array(10).buffer, meta: { type: 'audio/webm' } });
    for (const range of ['', 'bytes=0-1', 'bytes=99-']) { const r = await S.T.audioServe(S.env, { method: 'GET', headers: { get: () => range } }, 'x'); assert.strictEqual(r.headers['X-Content-Type-Options'], 'nosniff', range || 'full'); }
  });
  await t('Firestore calls carry a timeout signal; a timeout is a 500 JSON answer', async () => {
    const S = boot(); S.T.setToken(); let signal;
    S.ctx.fetch = async (url, opt) => { signal = opt.signal; throw new Error('The operation was aborted due to timeout'); };
    const r = await S.call('ai/correct', { attemptId: ID });
    assert.ok(signal instanceof AbortSignal); assert.strictEqual(r.status, 500); assert.strictEqual(r.d.code, 'server');
  });
  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
