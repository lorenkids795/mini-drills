// Create > Dictation: the one "Add" button (save -> approve -> publish), with a fake DOM and a fake API.
// Run: node tests/dictation-add.test.js
'use strict';
const assert = require('assert'); const path = require('path'); const { pathToFileURL } = require('url');

class Node_ {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.on = {}; this.className = ''; this.value = ''; this.checked = false; this.disabled = false; this.hidden = false; this.style = {}; }
  append(...k) { for (const c of k) this.children.push(c); }
  replaceChildren(...k) { this.children = k.filter((x) => x !== ''); }
  addEventListener(n, f) { (this.on[n] = this.on[n] || []).push(f); }
  removeEventListener() {}
  setAttribute(k, v) { this.attrs[k] = v; if (k === 'disabled') this.disabled = true; if (k === 'id') this.id = v; }
  getAttribute(k) { return this.attrs[k]; }
  focus() {} remove() {} contains() { return false; } querySelectorAll() { return []; } scrollIntoView() {}
  set textContent(v) { this.children = [String(v)]; }
  get textContent() { return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(''); }
}
global.Node = Node_;
global.window = {};
global.document = { head: new Node_('head'), body: new Node_('body'), activeElement: null, createElement: (t) => new Node_(t), createTextNode: (t) => String(t), getElementById: () => null, addEventListener() {}, removeEventListener() {} };

const all = (n, out = []) => { if (n && typeof n !== 'string') { out.push(n); n.children.forEach((c) => all(c, out)); } return out; };
const buttons = (n) => all(n).filter((x) => x.tagName === 'button');
const fire = (n, ev) => (n.on[ev] || []).map((f) => f({ target: n, currentTarget: n }));
const tick = () => new Promise((r) => setTimeout(r, 0));
const flush = async () => { for (let i = 0; i < 20; i++) await tick(); };

const AUDIO = '/api/audio/aaaaaaaaaaaaaaaaaaaaaa';
const SCRIPT = 'one two three four five six seven';

// a small server: lessons with their newest version; fail[x] = "before" (nothing done) or "after" (done, answer lost)
function server() {
  const S = { lessons: {}, calls: [], fail: {}, seq: 0, live: [] };
  const hit = (k, run) => { const f = S.fail[k]; delete S.fail[k]; if (f === 'before') return Promise.reject(new Error('Network error')); const r = run(); return f === 'after' ? Promise.reject(new Error('Network error')) : Promise.resolve(r); };
  S.staffApi = (p, b) => { S.calls.push(b.op); return hit(b.op, () => {
    if (b.op === 'list') return { lessons: Object.values(S.lessons).map((L) => ({ lid: L.lid, title: L.title, cur: L.n, published: L.published, approved: L.approved, approvedMode: L.mode, gate: L.audited ? 'SCRIPT_CHECKED' : 'SCRIPT_UNCHECKED', ts: 1 })) };
    if (b.op === 'get') { const L = S.lessons[b.lid]; return { version: { n: L.n, title: L.title, script: L.script, audio: L.audio, audited: L.audited } }; }
    const lid = b.lid || 'l' + (++S.seq); const L = S.lessons[lid] || { lid, n: 0, published: 0, approved: 0, mode: '' };
    Object.assign(L, { n: L.n + 1, title: b.title, script: b.script, audio: b.audio, audited: b.checked }); S.lessons[lid] = L;
    return { lid, n: L.n, audited: L.audited };
  }); };
  S.adminApi = (p, b) => { const k = b.dry ? 'dry' : b.op; S.calls.push(k); return hit(k, () => {
    if (b.dry) return { live: S.live };
    const L = S.lessons[b.lid];
    if (b.op === 'approve') { L.approved = b.n; L.mode = b.mode; return { ok: true }; }
    L.published = L.approved; L.slot = [b.bookId, b.testId, b.part]; return { ok: true, exId: 'dl-' + b.lid };
  }); };
  return S;
}
const count = (S, k) => S.calls.filter((x) => x === k).length;

(async () => {
  const UI = await import(pathToFileURL(path.join(__dirname, '..', 'dictation', 'ui.js')).href);
  async function app(S, o = {}) {
    const el = new Node_('div'), dock = new Node_('div'), list = new Node_('div'); const st = { audio: { url: AUDIO, id: 'a' }, slot: { ex: '', book: 'cam14', test: 't1', part: 2, label: 'Cam 14 · Test 1 · Part 2' }, published: [] };
    UI.mountAuthor(el, { dock, list, staffApi: S.staffApi, adminApi: S.adminApi, getAudio: () => st.audio, setAudio: (u) => { st.audio = u ? { url: u, id: 'a' } : null; }, onAudio() {}, getSlot: () => st.slot, ask() {}, toast() {}, onPublished: (x) => st.published.push(x), ...o });
    await flush();
    const byId = (id) => all(el).find((x) => x.id === id);
    const A = { st, el, dock, list, byId,
      type(id, v) { byId(id).value = v; fire(byId(id), 'input'); },
      tick(id, v = true) { byId(id).checked = v; fire(byId(id), 'change'); },
      btn: (t, where = dock) => buttons(where).find((b) => b.textContent.startsWith(t)),
      main: () => buttons(dock).find((b) => /\bpri\b/.test(b.className)),
      async press(b) { assert.ok(b, 'button not found: ' + dock.textContent); assert.ok(!b.disabled, 'button is off: ' + b.textContent); fire(b, 'click'); await flush(); },
      fill(checked = true) { A.type('dlTitle', 'Lesson A'); A.type('dlScript', SCRIPT); A.tick('dlAttest'); A.tick('dlChecked', checked); } };
    return A;
  }
  let failed = 0;
  const t = async (name, fn) => { try { await fn(); console.log('ok - ' + name); } catch (e) { failed++; console.log('FAIL - ' + name + '\n' + (e.stack || e)); } };

  await t('one press runs save, approve, publish', async () => {
    const S = server(), A = await app(S); A.fill(); assert.strictEqual(A.main().textContent, 'Add to Part 2'); await A.press(A.main());
    assert.deepStrictEqual(S.calls.filter((c) => c !== 'list'), ['save', 'approve', 'publish']); assert.strictEqual(S.lessons.l1.mode, 'homework');
    assert.deepStrictEqual(A.st.published, ['dl-l1']); assert.ok(A.dock.textContent.includes('Added to Cam 14') && A.btn('Assign it'));
  });
  await t('not checked: practice only, no Assign it', async () => {
    const S = server(), A = await app(S); A.fill(false); await A.press(A.main());
    assert.strictEqual(S.lessons.l1.mode, 'practice'); assert.ok(A.dock.textContent.includes('practice only') && !A.btn('Assign it'));
  });
  for (const [step, key, saves] of [[1, 'save', 2], [2, 'approve', 1], [3, 'publish', 1]]) {
    await t('failure at step ' + step + ', Try again continues from there', async () => {
      const S = server(); S.fail[key] = 'before'; const A = await app(S); A.fill(); await A.press(A.main());
      assert.ok(A.dock.textContent.includes('Step ' + step + ' of 3'), A.dock.textContent); assert.strictEqual(A.main().textContent, 'Try again');
      await A.press(A.main()); assert.strictEqual(count(S, 'save'), saves); assert.strictEqual(count(S, 'approve'), step === 3 ? 1 : step === 2 ? 2 : 1);
      assert.strictEqual(Object.keys(S.lessons).length, 1); assert.ok(A.st.published.length === 1);
    });
  }
  await t('lost answer of a new save: one match is used, nothing is saved again', async () => {
    const S = server(); S.fail.save = 'after'; const A = await app(S); A.fill(); await A.press(A.main()); await A.press(A.main());
    assert.strictEqual(count(S, 'save'), 1); assert.strictEqual(Object.keys(S.lessons).length, 1); assert.strictEqual(A.st.published.length, 1);
  });
  await t('lost answer, nothing matches (published lessons do not count): saved again', async () => {
    const S = server(); S.lessons.old = { lid: 'old', n: 1, title: 'Lesson A', script: SCRIPT, audio: AUDIO, audited: true, published: 1 };
    S.fail.save = 'before'; const A = await app(S); A.fill(); await A.press(A.main()); await A.press(A.main());
    assert.strictEqual(count(S, 'save'), 2); assert.strictEqual(S.lessons.old.n, 1); assert.deepStrictEqual(A.st.published, ['dl-l1']);
  });
  await t('lost answer, two matches: nothing is saved', async () => {
    const S = server(); S.fail.save = 'after'; const A = await app(S); A.fill(); await A.press(A.main());
    S.lessons.twin = Object.assign({}, S.lessons.l1, { lid: 'twin' }); await A.press(A.main());
    assert.strictEqual(count(S, 'save'), 1); assert.strictEqual(count(S, 'approve'), 0);
  });
  await t('lost answer and the list cannot be read: nothing is saved', async () => {
    const S = server(); S.fail.save = 'after'; const A = await app(S); A.fill(); await A.press(A.main());
    S.fail.list = 'before'; await A.press(A.main()); assert.strictEqual(count(S, 'save'), 1); assert.strictEqual(count(S, 'approve'), 0);
  });
  await t('Save draft after a lost answer does not make a second draft', async () => {
    const S = server(); S.fail.save = 'after'; const A = await app(S); A.fill(); await A.press(A.btn('Save draft')); await A.press(A.btn('Save'));
    assert.strictEqual(count(S, 'save'), 1); assert.strictEqual(Object.keys(S.lessons).length, 1);
  });
  await t('text changed after a lost or failed save: a new version of the same lesson, never a second one', async () => {
    const S = server(); S.fail.save = 'after'; const A = await app(S); A.fill(); await A.press(A.main());
    A.type('dlScript', SCRIPT + ' eight'); A.tick('dlChecked'); await A.press(A.main());
    assert.strictEqual(Object.keys(S.lessons).length, 1); assert.strictEqual(S.lessons.l1.n, 2); assert.strictEqual(S.lessons.l1.approved, 2);
    const S2 = server(); S2.fail.approve = 'before'; const B = await app(S2); B.fill(); await B.press(B.main()); B.type('dlTitle', 'Lesson B'); await B.press(B.main());
    assert.strictEqual(count(S2, 'save'), 2); assert.strictEqual(S2.lessons.l1.title, 'Lesson B'); assert.strictEqual(S2.lessons.l1.approved, 2);
  });
  await t('a slot that has another lesson: Add is off', async () => {
    const S = server(), A = await app(S); A.st.slot = Object.assign({}, A.st.slot, { ex: 'c_other' }); A.fill();
    assert.ok(A.main().disabled); assert.ok(A.dock.textContent.includes('already has a lesson'));
  });
  await t('a double press runs the chain once; Edit and Start new wait', async () => {
    const S = server(); S.lessons.b = { lid: 'b', n: 1, title: 'Lesson B', script: SCRIPT, audio: AUDIO, audited: false, published: 0, approved: 0 };
    const A = await app(S); A.fill(); const b = A.main(); const edit = A.btn('Edit', A.list); fire(b, 'click'); fire(b, 'click');
    assert.ok(A.btn('Edit', A.list).disabled, 'list is off while a step runs'); assert.ok(A.byId('dlScript').disabled);
    fire(edit, 'click'); /* a button drawn before the run */ await flush();
    assert.strictEqual(count(S, 'save'), 1); assert.strictEqual(count(S, 'publish'), 1); assert.strictEqual(S.lessons.b.n, 1); assert.strictEqual(A.byId('dlTitle').value, 'Lesson A');
    assert.ok(!A.btn('Edit', A.list).disabled && !A.byId('dlScript').disabled);
  });
  await t('Edit while a step runs does not change what is saved (QA case)', async () => {
    const S = server(); S.lessons.b = { lid: 'b', n: 1, title: 'Lesson B', script: 'b b b b b b', audio: AUDIO, audited: false, published: 0, approved: 0 };
    const A = await app(S); A.fill(); const edit = A.btn('Edit', A.list); fire(A.main(), 'click'); fire(edit, 'click'); await flush();
    await A.press(A.btn('Make another')); A.st.audio = { url: AUDIO, id: 'a' }; A.fill(); await A.press(A.btn('Save draft')); assert.strictEqual(S.lessons.b.n, 1); assert.strictEqual(S.lessons.b.script, 'b b b b b b');
  });
  await t('a late answer of Edit is dropped once the user moved on', async () => {
    const S = server(); S.lessons.b = { lid: 'b', n: 1, title: 'Lesson B', script: SCRIPT, audio: AUDIO, audited: false, published: 0, approved: 0 };
    let release; const api = S.staffApi; S.staffApi = (p, b) => (b.op === 'get' ? new Promise((ok) => { release = () => ok(api(p, b)); }) : api(p, b));
    const A = await app(S); fire(A.btn('Edit', A.list), 'click'); A.type('dlTitle', 'Something new'); release(); await flush();
    assert.strictEqual(A.byId('dlTitle').value, 'Something new'); A.fill(); await A.press(A.btn('Save draft')); assert.strictEqual(S.lessons.b.n, 1);
  });
  await t('saved list: a checked script is offered for homework first', async () => {
    const S = server(); S.lessons.b = { lid: 'b', n: 1, title: 'Lesson B', script: SCRIPT, audio: AUDIO, audited: true, published: 0, approved: 0 };
    const A = await app(S); const acts = all(A.list).find((x) => x.className === 'acts'); assert.strictEqual(buttons(acts)[0].textContent, 'Approve for homework');
  });
  if (failed) process.exitCode = 1;
})();
