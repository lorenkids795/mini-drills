// POST /api/ai/lookup (vocabulary popup): sign-in, word check, shared cache, daily limit, cleaned answer, AI errors.
// Runs the real functions/api/[[path]].js in Node with a fake Gemini and a fake KV. No network.
// Run: node tests/ai-lookup.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '[[path]].js'), 'utf8').replace(/^export async function onRequest/m, 'async function onRequest').replace(/^import BUILD from .*$/m, 'const BUILD = {};').replace(/^import \{ dlStaff[^\n]*$/m, 'const dlStaff = null, dlAdmin = null, dlPractice = null, dlHomework = null, dlRaw = null, dlReapMaybe = null, dlCheck = null;').replace(/^import MDHW from .*$/m, () => fs.readFileSync(path.join(__dirname, '..', 'md-hw.js'), 'utf8'));
let pass = 0, fail = 0; const out = [];
async function t(name, fn) { try { await fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const E = 'stu@x.com';
const GOOD = { ipa: '/test/', pos: 'noun', en: 'a way to check something', vi: 'bài kiểm tra', ex: 'We had a test.', syn: ['exam'], ant: [] };

// gem() → {status?, text?}; who = signed-in claims or null
function boot(gem, who, kv) {
  const KV = Object.assign({}, kv || {}), puts = [], calls = [];
  const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url, opt) => {
    if (!/generativelanguage/.test(String(url))) return res(404, {});
    calls.push(JSON.parse(opt.body));
    const g = gem ? gem() : {};
    return res(g.status || 200, { candidates: [{ content: { parts: [{ text: g.text === undefined ? JSON.stringify(GOOD) : g.text }] }, finishReason: 'STOP' }] });
  };
  const env = { FIREBASE_PROJECT_ID: 'p1', FIREBASE_PRIVATE_KEY: 'x', ADMIN_EMAIL: 'admin@x.com', GEMINI_KEY: 'k', GEMINI_MODELS: 'gemini-3.8-flash',
    MD_KV: { get: async (k) => (k in KV ? KV[k] : null), put: async (k, v, o) => { KV[k] = String(v); puts.push([k, o]); }, delete: async (k) => { delete KV[k]; } } };
  const ctx = vm.createContext({ fetch, console: { log() {}, error() {} }, Response: class { constructor(b, o) { this.body = b; this.status = (o && o.status) || 200; } }, URL, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa, setTimeout, clearTimeout, Date, Math, JSON, AbortController });
  vm.runInContext(SRC + '\n;this.T={onRequest,dayOf,setWho:function(w){verifyIdToken=async function(){return w}}};', ctx, { filename: 'server.js' });
  ctx.T.setWho(who === undefined ? { em: E, role: 'student', uid: 'u1' } : who);
  const call = async (body) => {
    const request = { url: 'https://x.test/api/ai/lookup', method: 'POST', json: async () => body, headers: { get: () => null } };
    const r = await ctx.T.onRequest({ request, env });
    return { status: r.status, d: JSON.parse(r.body) };
  };
  return { T: ctx.T, KV, puts, calls, call, qKey: 'ailu:' + E + ':' + ctx.T.dayOf().day };
}

(async () => {
  await t('not signed in: 401 code auth, no Gemini call', async () => {
    const S = boot(null, null), r = await S.call({ word: 'test' });
    assert.strictEqual(r.status, 401); assert.strictEqual(r.d.code, 'auth'); assert.strictEqual(S.calls.length, 0);
  });
  await t('paused account: 401', async () => {
    const S = boot(null, undefined, { ['off:' + E]: '1' });
    assert.strictEqual((await S.call({ word: 'test' })).status, 401); assert.strictEqual(S.calls.length, 0);
  });
  await t('bad words: 400, no Gemini call, no KV write', async () => {
    const S = boot();
    for (const word of ['', '   ', '123', 'a1', '-x', 'từ', 'word.', 'a\nb', 'a'.repeat(41), undefined, 5, { a: 1 }]) {
      const r = await S.call({ word });
      assert.strictEqual(r.status, 400, String(word)); assert.strictEqual(r.d.error, 'Enter one English word or short phrase.');
    }
    assert.strictEqual(S.calls.length, 0); assert.strictEqual(S.puts.length, 0);
  });
  await t('success: entry returned, cached 30 days, counted once; schema and word sent to Gemini', async () => {
    const S = boot(), r = await S.call({ word: '  Test ' });
    assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.d, { ok: true, entry: GOOD, left: 29 });
    assert.strictEqual(S.KV[S.qKey], '1'); assert.deepStrictEqual(JSON.parse(S.KV['ailuw:test']), GOOD);
    assert.strictEqual(S.puts.find((p) => p[0] === 'ailuw:test')[1].expirationTtl, 2592000);
    assert.strictEqual(S.puts.find((p) => p[0] === S.qKey)[1].expirationTtl, 172800);
    assert.deepStrictEqual(S.calls[0].generationConfig.responseSchema.required, ['en']);
    assert.ok(S.calls[0].contents[0].parts[0].text.endsWith('WORD: "test"'));
  });
  await t('curly apostrophe and double spaces are the same word', async () => {
    const S = boot(); assert.strictEqual((await S.call({ word: 'Don’t  Care' })).status, 200);
    assert.ok('ailuw:don\'t care' in S.KV);
  });
  await t('cache hit: no Gemini call, no quota used, still works when the limit is used up', async () => {
    const S = boot(null, undefined, { 'ailuw:test': JSON.stringify(GOOD) });
    assert.deepStrictEqual((await S.call({ word: 'TEST' })).d, { ok: true, entry: GOOD, left: 30 });
    S.KV[S.qKey] = '30';
    const r = await S.call({ word: 'test' });
    assert.strictEqual(r.status, 200); assert.strictEqual(r.d.left, 0);
    assert.strictEqual(S.calls.length, 0); assert.strictEqual(S.puts.length, 0);
  });
  await t('30 look-ups used: 429 for a new word, no Gemini call', async () => {
    const S = boot(); S.KV[S.qKey] = '29';
    assert.strictEqual((await S.call({ word: 'last' })).d.left, 0);
    const r = await S.call({ word: 'more' });
    assert.strictEqual(r.status, 429); assert.strictEqual(r.d.error, "You have used today's AI look-ups. Try again tomorrow.");
    assert.strictEqual(S.calls.length, 1); assert.strictEqual(S.KV[S.qKey], '30');
  });
  await t('long answer is cut on the server: strings, at most 4 synonyms of 30 characters', async () => {
    const x = 'x'.repeat(500), S = boot(() => ({ text: JSON.stringify({ ipa: x, pos: x, en: x, vi: x, ex: x, syn: [x, '', 7, 'b', 'c', 'd', 'e'], ant: 'no', extra: 1 }) }));
    const e = (await S.call({ word: 'long' })).d.entry;
    assert.deepStrictEqual([e.ipa.length, e.pos.length, e.en.length, e.vi.length, e.ex.length], [40, 40, 300, 200, 300]);
    assert.deepStrictEqual(e.syn, ['x'.repeat(30), 'b', 'c', 'd']); assert.deepStrictEqual(e.ant, []); assert.ok(!('extra' in e));
  });
  await t('Gemini error or no definition: 502, not cached, but the call is counted', async () => {
    for (const gem of [() => ({ status: 403 }), () => ({ text: 'not json' }), () => ({ text: '{"vi":"x"}' })]) {
      const S = boot(gem), r = await S.call({ word: 'test' });
      assert.strictEqual(r.status, 502); assert.strictEqual(r.d.error, 'AI is busy. Try again in a minute.');
      assert.strictEqual(S.KV[S.qKey], '1'); assert.strictEqual(S.puts.length, 1);
    }
  });
  await t('repeated failures stop at 30 Gemini calls; a client tzo does not give a new day', async () => {
    const S = boot(() => ({ status: 403 }));
    for (let i = 0; i < 30; i++) assert.strictEqual((await S.call({ word: 'test' })).status, 502);
    for (const tzo of [undefined, 840, -840]) assert.strictEqual((await S.call({ word: 'test', tzo })).status, 429);
    assert.strictEqual(S.calls.length, 30);
    assert.deepStrictEqual(Object.keys(S.KV), [S.qKey]);
  });

  out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
