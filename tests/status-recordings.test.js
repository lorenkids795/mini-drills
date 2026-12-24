// What the student is told about their work, and Speaking recordings that must not be lost (2026-12-24):
// pending work is not "done", "saved" only when the server says so, slow loading offers Reload, recordings are kept on the device
// until the server has the submission. Real app script in tests/app-harness.js, fake Firestore / IndexedDB / MediaRecorder.
// Run: node tests/status-recordings.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + e.message); } }

// every listener and write is kept so a test can answer it
function fakeDb() {
  const L = {}, W = [];
  const write = (path, data) => { const w = { path, data }; W.push(w); return new Promise((res, rej) => { w.ok = () => res({ id: path.split('/')[1] }); w.no = () => rej(new Error('refused')); }); };
  const q = (name, key) => ({ where: (f) => q(name, key + (f === 'kind' ? ':subs' : '')),
    onSnapshot: (opt, ok, err) => { L[key] = { snap: ok, err }; return () => {}; },
    add: (d) => write(name, d), doc: (id) => ({ set: (d) => write(name + '/' + id, d), get: () => Promise.resolve({ exists: false }) }) });
  return { L, W, db: { collection: (n) => q(n, n), doc: (p) => ({ set: (d) => write(p, d), update: (d) => write(p, d) }), runTransaction: () => Promise.resolve('ok') } };
}
// send(listener, docs, {cache, changes}) ; a doc with _p: true has a write the server has not confirmed
function send(l, docs, o) {
  o = o || {};
  l.snap({ metadata: { fromCache: !!o.cache, hasPendingWrites: (docs || []).some((d) => d._p) }, docChanges: () => o.changes || [{}],
    docs: (docs || []).map((d) => { const data = Object.assign({}, d); delete data._p; return { id: d.id, metadata: { hasPendingWrites: !!d._p }, data: () => data }; }) });
}
// IndexedDB: one object store, everything answers later; `disk` survives a "reload"; disk.full = every write is refused
function fakeIdb(disk) {
  return { open() {
    const rq = {}, db = { createObjectStore() {}, close() {}, transaction() {
      const tx = {}, run = (fn) => { const r = {}; setImmediate(() => { if (disk.full && r.write) return tx.onabort(); r.result = fn(); tx.oncomplete(); }); return r; };
      tx.objectStore = () => ({ put: (v) => { const r = run(() => { disk.rows[v.k] = v; }); r.write = true; return r; }, delete: (k) => run(() => { delete disk.rows[k]; }), getAll: () => run(() => Object.values(disk.rows)) });
      return tx; } };
    setImmediate(() => { rq.result = db; if (!disk.made) { disk.made = true; rq.onupgradeneeded(); } rq.onsuccess(); });
    return rq; } };
}
const HOOKS = 'homeworkHTML:homeworkHTML,asgState:asgState,submitSpeaking:submitSpeaking,renderPlayer:renderPlayer,recUnsaved:recUnsaved,netWatch:netWatch,get REC(){return REC},' +
  'stubUpload:function(f){audioUpload=f},setNav:function(ex,asg){NAV={book:null,test:null,skill:null,ex:ex,asg:asg||null};done=false;REC_EX=null},sameNav:function(asg){NAV.asg=asg}';
const AN = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, BINH = { name: 'Binh', email: 'binh@x.com', role: 'student', cls: '7h30' };
const KEYS = ['roster', 'exercises', 'assignments', 'hwdone', 'passes', 'attempts'];
const RID = 'sp_s1_0';

async function start(user, disk, opt) {
  opt = opt || {};
  const F = fakeDb(), B = boot({ hooks: HOOKS, db: F.db, user: user || AN, samples: true });
  const timers = []; const real = B.W.setTimeout;
  B.W.setTimeout = (f, ms) => { if (ms === 12000 || ms === 10000) { timers.push({ f, ms }); return timers.length; } return real(f, ms); };
  const cleared = []; B.W.clearTimeout = (n) => cleared.push(n);
  B.W.Blob = Blob; B.W.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
  if (disk) B.W.indexedDB = fakeIdb(disk);
  B.W.MediaRecorder = function () { this.state = 'recording'; this.mimeType = 'audio/webm'; this.start = () => {}; this.stop = () => { this.state = 'inactive'; this.ondataavailable({ data: new Blob(['abc']) }); this.onstop(); }; };
  B.W.navigator.mediaDevices = { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) };
  await B.flush();
  return Object.assign({ B, F, timers, cleared }, opt);
}
const load = async (x, docs) => { ['roster', 'exercises', 'assignments', 'hwdone', 'passes'].forEach((k) => send(x.F.L[k], (docs || {})[k])); send(x.F.L.attempts, (docs || {}).attempts); await x.B.flush(); };
function status(B) { const a = {}; B.el('status').setAttribute = (k, v) => { a[k] = v; }; B.el('status').getAttribute = (k) => (k in a ? a[k] : null); return a; }
async function open(x) {
  x.B.T.setNav('s1'); x.B.el('libBody').innerHTML = ''; x.B.T.renderPlayer(); await x.B.flush();
}
async function record(x) {
  x.B.press({ act: 'rec-start', rid: RID }); await x.B.flush(); x.B.press({ act: 'rec-stop', rid: RID }); await x.B.flush();
}
const inner = (x) => x.B.el('rec_' + RID).innerHTML;
const rows = (disk) => Object.values(disk.rows);
const disk = () => ({ rows: {} });
const ok = (x) => x.B.T.stubUpload(() => Promise.resolve({ id: 'A'.repeat(22), url: '/api/audio/' + 'A'.repeat(22), size: 3 }));
const bad = (x) => x.B.T.stubUpload(() => Promise.reject(new Error('Upload failed: no connection.')));

const NOW = Date.now();
const ASG = { id: 'a1', cls: '7h30', start: NOW - 864e5, due: NOW + 864e5, ex: ['l1'] };
const ATT = { id: 't1', email: 'an@x.com', ex: 'l1', score: 1, total: 1, answered: 1, required: 1, items: [{ i: 1, ok: 1 }], ts: NOW, asg: 'a1', sts: null };

(async () => {
  await t('D5: a pending attempt is not done ("Not sent yet"); the metadata-only confirmation makes it done', async () => {
    const x = await start(); await load(x, { assignments: [ASG], attempts: [Object.assign({ _p: true }, ATT)] });
    let S = x.B.T.asgState(ASG, 'an@x.com'); assert.strictEqual(S.done, 0); assert.strictEqual(S.fin, false); assert.strictEqual(S.wait.l1, 'sending');
    let h = x.B.T.homeworkHTML(); assert.ok(/class="pc wait"/.test(h) && /Not sent yet/.test(h) && /1 exercise not sent yet\. Keep this tab open/.test(h) && !/All done|data-act="imdone"/.test(h), h);
    send(x.F.L.attempts, [ATT], { changes: [] }); // nothing changed but the confirmation
    S = x.B.T.asgState(ASG, 'an@x.com'); assert.strictEqual(S.done, 1); assert.ok(!('l1' in S.wait));
    assert.ok(!/Not sent/.test(x.B.T.homeworkHTML()));
  });
  await t('D5: an unconfirmed "I\'m done" record does not count; the confirmed one before it stays', async () => {
    const x = await start(); const rec = { id: 'h1', email: 'an@x.com', asgId: 'a1', done: true, ts: NOW };
    await load(x, { assignments: [ASG], attempts: [ATT], hwdone: [Object.assign({ _p: true }, rec)] });
    assert.strictEqual(x.B.T.asgState(ASG, 'an@x.com').libSub, false);
    send(x.F.L.hwdone, [rec], { changes: [] }); assert.strictEqual(x.B.T.asgState(ASG, 'an@x.com').libSub, true);
    send(x.F.L.hwdone, [Object.assign({ _p: true }, rec)]); assert.strictEqual(x.B.T.asgState(ASG, 'an@x.com').libSub, true);
  });
  await t('D5: a write made while another is unconfirmed keeps everything (set() replaces the record)', async () => {
    const ext = Object.assign({}, ASG, { ext: [{ id: 'x1', src: 'S' }] }), shot = { url: '/api/image/' + 'B'.repeat(22), ts: NOW };
    const x = await start(); await load(x, { assignments: [ext], attempts: [ATT], hwdone: [{ _p: true, id: 'an-x-com_a1', email: 'an@x.com', asgId: 'a1', shots: { x1: shot }, ts: NOW }] });
    assert.ok(!x.B.T.asgState(ext, 'an@x.com').extFin, 'not shown as submitted yet');
    x.B.press({ act: 'imdone', asg: 'a1' }); await x.B.flush(); if (x.B.asking()) { x.B.ok(); await x.B.flush(); }
    const w = x.F.W.filter((q) => /^hwdone/.test(q.path)); assert.strictEqual(w.length, 1); assert.strictEqual(w[0].data.done, true); assert.ok(w[0].data.shots && w[0].data.shots.x1, 'the screenshot is still in the record');
  });
  await t('D5: a refused attempt is not promised to count later', async () => {
    const x = await start(); await load(x, { assignments: [ASG], attempts: [Object.assign({}, ATT, { id: 'local-1' })] });
    const h = x.B.T.homeworkHTML(); assert.ok(/1 exercise not saved\. Open it and try again/.test(h) && !/once it is sent/.test(h), h);
  });
  await t('D10: the login screen keeps its own Reload only', async () => {
    const x = await start(); x.B.T.netWatch(); x.B.el('v-login').getAttribute = (k) => (k === 'data-wait' ? 'slow' : null);
    x.timers.filter((q) => q.ms === 12000)[0].f(); assert.ok(x.B.el('netBar').hidden === true && !/Still loading/.test(x.B.el('netBar').innerHTML));
  });
  await t('D11: the label follows the snapshot: cache is never "saved"; sending; not sent yet; then saved', async () => {
    const x = await start(); const a = status(x.B);
    send(x.F.L.attempts, [ATT], { cache: true }); assert.strictEqual(a['data-s'], 'cache');
    send(x.F.L.hwdone, []); assert.strictEqual(a['data-s'], 'cache', 'another collection does not turn it into saved');
    send(x.F.L.attempts, [Object.assign({ _p: true }, ATT)], { changes: [] }); assert.strictEqual(a['data-s'], 'send');
    send(x.F.L.attempts, [Object.assign({ _p: true }, ATT)], { cache: true, changes: [] }); assert.strictEqual(a['data-s'], 'unsent');
    send(x.F.L.attempts, [ATT], { changes: [] }); assert.strictEqual(a['data-s'], 'saved');
    send(x.F.L.attempts, [ATT], { cache: true, changes: [] }); assert.strictEqual(a['data-s'], 'cache', 'connection gone after loading');
  });
  await t('D10: after 12 s without data: "Still loading" with Reload; it hides itself when the data arrives', async () => {
    const x = await start(); x.B.T.netWatch(); const tm = x.timers.filter((q) => q.ms === 12000); assert.strictEqual(tm.length, 1);
    const bar = x.B.el('netBar'); tm[0].f();
    assert.ok(!bar.hidden && /Still loading\. Check your internet\./.test(bar.innerHTML) && /data-act="ux-reload">Reload/.test(bar.innerHTML), bar.innerHTML);
    await load(x); assert.ok(!bar.hidden, 'wins, config… still missing');
    Object.keys(x.F.L).filter((k) => KEYS.indexOf(k) < 0).forEach((k) => send(x.F.L[k], []));
    assert.ok(bar.hidden && bar.innerHTML === '', bar.innerHTML);
  });
  await t('D10: data in time: the timer is cleared and nothing is shown', async () => {
    const x = await start(); x.B.T.netWatch(); Object.keys(x.F.L).forEach((k) => send(x.F.L[k], []));
    assert.ok(x.cleared.indexOf(1) >= 0, 'timer cleared'); x.timers[0].f(); assert.ok(x.B.el('netBar').hidden !== false || x.B.el('netBar').innerHTML === '');
  });

  await t('D6: kept as soon as recorded; upload fails; reload: still there, "Try again", not submitted by itself', async () => {
    const D = disk(), x = await start(AN, D); await load(x); await open(x); await record(x);
    assert.strictEqual(rows(D).length, 1); assert.strictEqual(rows(D)[0].email, 'an@x.com'); assert.strictEqual(rows(D)[0].rid, RID);
    assert.ok(/Kept on this device, not submitted yet\./.test(inner(x)) && /data-act="rec-del"/.test(inner(x)), inner(x));
    assert.strictEqual(x.B.T.recUnsaved(), false, 'kept: leaving loses nothing');
    bad(x); x.B.press({ act: 'rec-use', rid: RID }); await x.B.flush(); assert.ok(/>Try again</.test(inner(x)) && /Kept on this device/.test(inner(x)), inner(x));
    const y = await start(AN, D); await load(y); await open(y);
    assert.strictEqual(y.B.T.REC[RID].st, 'done'); assert.ok(/Recorded .*Kept on this device/.test(inner(y)), inner(y));
    assert.strictEqual(y.F.W.length, 0, 'nothing sent by itself');
  });
  await t('D6: another account on the same machine sees nothing', async () => {
    const D = disk(), x = await start(AN, D); await load(x); await open(x); await record(x);
    const y = await start(BINH, D); await load(y); await open(y);
    assert.strictEqual(y.B.T.REC[RID].st, 'idle'); assert.strictEqual(rows(D).length, 1, 'and it is not removed');
  });
  await t('D6: uploaded but not accepted: kept (restored as uploaded); accepted by the server: removed; one document', async () => {
    const D = disk(), x = await start(AN, D); await load(x); await open(x); await record(x);
    ok(x); x.B.press({ act: 'rec-use', rid: RID }); await x.B.flush(); assert.ok(/Uploaded ✓ Press "Submit recordings"/.test(inner(x)), inner(x));
    const y = await start(AN, D); await load(y); await open(y); assert.strictEqual(y.B.T.REC[RID].st, 'saved');
    y.B.T.submitSpeaking(); await y.B.flush(); assert.strictEqual(y.F.W.length, 1); assert.strictEqual(rows(D).length, 1, 'still kept while sending');
    y.F.W[0].no(); await y.B.flush(); assert.strictEqual(rows(D).length, 1, 'kept after a refusal');
    y.B.press({ act: 'sub-s' }); await y.B.flush(); assert.strictEqual(y.F.W[1].path, y.F.W[0].path, 'same document');
    y.F.W[1].ok(); await y.B.flush(); assert.strictEqual(rows(D).length, 0); assert.ok(!(RID in y.B.T.REC));
  });
  await t('D6: the submission arrived while the page was closed: the copy is removed, not offered again', async () => {
    const D = disk(), x = await start(AN, D); await load(x); await open(x); await record(x); ok(x); x.B.press({ act: 'rec-use', rid: RID }); await x.B.flush();
    const sub = { id: 'sub1', email: 'an@x.com', ex: 's1', kind: 'submission', ts: NOW, audio: [{ id: 'A'.repeat(22) }] };
    const y = await start(AN, D); await load(y, { attempts: [Object.assign({ _p: true }, sub)] }); assert.strictEqual(rows(D).length, 1, 'pending: keep');
    send(y.F.L.attempts, [sub], { changes: [] }); await y.B.flush(); assert.strictEqual(rows(D).length, 0);
  });
  await t('D6: Re-record keeps the old copy until the new one exists; Delete asks first', async () => {
    const D = disk(), x = await start(AN, D); await load(x); await open(x); await record(x);
    x.B.press({ act: 'rec-redo', rid: RID }); await x.B.flush(); assert.strictEqual(x.B.T.REC[RID].st, 'idle'); assert.strictEqual(rows(D).length, 1);
    await record(x); assert.strictEqual(rows(D).length, 1);
    x.B.press({ act: 'rec-del', rid: RID }); assert.strictEqual(x.B.asking(), 'Delete this recording?'); x.B.cancel(); await x.B.flush(); assert.strictEqual(rows(D).length, 1);
    x.B.press({ act: 'rec-del', rid: RID }); x.B.ok(); await x.B.flush(); assert.strictEqual(rows(D).length, 0); assert.strictEqual(x.B.T.REC[RID].st, 'idle');
  });
  await t('D6: a recording made for one assignment is not offered for another one', async () => {
    const two = [{ id: 'a1', cls: '7h30', start: NOW - 864e5, due: NOW + 864e5, ex: ['s1'] }, { id: 'a2', cls: '7h30', start: NOW - 864e5, due: NOW + 2 * 864e5, ex: ['s1'] }];
    const D = disk(), x = await start(AN, D); await load(x, { assignments: two });
    const go = async (asg) => { x.B.T.setNav('s1', asg); x.B.T.renderPlayer(); await x.B.flush(); };
    await go('a1'); await record(x); assert.strictEqual(rows(D)[0].asg, 'a1');
    x.B.T.sameNav('a2'); x.B.T.renderPlayer(); await x.B.flush(); assert.strictEqual(x.B.T.REC[RID].st, 'idle', 'switched in the same window');
    await record(x); assert.strictEqual(rows(D).length, 2, 'neither overwrites the other');
    await go('a1'); assert.strictEqual(x.B.T.REC[RID].st, 'done'); assert.strictEqual(x.B.T.REC[RID].kk, 'an@x.com|' + RID + '|a1');
  });
  await t('D6: same question, recording of assignment A: opening B does not show it, A stays; it is found and opened from B', async () => {
    const two = [{ id: 'a1', cls: '7h30', start: NOW - 864e5, due: NOW + 864e5, ex: ['s1'] }, { id: 'a2', cls: '7h30', start: NOW - 864e5, due: NOW + 2 * 864e5, ex: ['s1'] }];
    const D = disk(), x = await start(AN, D); await load(x, { assignments: two }); x.B.T.setNav('s1', 'a1'); x.B.T.renderPlayer(); await x.B.flush(); await record(x);
    const y = await start(AN, D); await load(y, { assignments: two }); y.B.T.setNav('s1', 'a2'); y.B.T.renderPlayer(); await y.B.flush();
    assert.strictEqual(y.B.T.REC[RID].st, 'idle', 'not shown in B'); assert.strictEqual(rows(D).length, 1); assert.strictEqual(rows(D)[0].asg, 'a1');
    const h = y.B.el('spKept').innerHTML; assert.ok(/A recording for <b>.+<\/b> on this device is not submitted/.test(h) && /data-act="sp-new"[^>]*data-asg="a1"[^>]*>Open the recording/.test(h), h);
    y.B.press({ act: 'sp-new', ex: 's1', asg: 'a1' }); await y.B.flush();
    assert.strictEqual(y.B.T.REC[RID].st, 'done', 'shown again in A'); assert.strictEqual(y.B.T.REC[RID].kk, 'an@x.com|' + RID + '|a1'); assert.strictEqual(y.B.el('spKept').innerHTML, '');
  });
  await t('D6: the assignment of a kept recording is closed: play and delete only', async () => {
    const two = [{ id: 'a1', cls: '7h30', start: NOW - 9 * 864e5, due: NOW - 864e5, ex: ['s1'] }, { id: 'a2', cls: '7h30', start: NOW - 864e5, due: NOW + 864e5, ex: ['s1'] }];
    const D = disk(); D.rows.k = { k: 'k', email: 'an@x.com', rid: RID, asg: 'a1', blob: new Blob(['a']), ts: NOW };
    const x = await start(AN, D); await load(x, { assignments: two }); await open(x);
    const h = x.B.el('spKept').innerHTML; assert.ok(/data-act="kept-del"/.test(h) && !/Open the recording/.test(h) && x.B.T.REC[RID].st === 'idle', h);
    x.B.press({ act: 'kept-del', k: 'k', ex: 's1' }); x.B.ok(); await x.B.flush(); assert.strictEqual(rows(D).length, 0); assert.strictEqual(x.B.el('spKept').innerHTML, '');
  });
  await t('D6: changing the assignment while recording is refused and the recording goes on', async () => {
    const two = [{ id: 'a1', cls: '7h30', start: NOW - 864e5, due: NOW + 864e5, ex: ['s1'] }, { id: 'a2', cls: '7h30', start: NOW - 864e5, due: NOW + 2 * 864e5, ex: ['s1'] }];
    const D = disk(), x = await start(AN, D); await load(x, { assignments: two }); x.B.T.setNav('s1', 'a1'); x.B.T.renderPlayer(); await x.B.flush();
    x.B.press({ act: 'rec-start', rid: RID }); await x.B.flush();
    x.B.press({ act: 'ctx-pick', asg: 'a2' }); await x.B.flush(); assert.strictEqual(x.B.toast(), 'Stop the recording first.'); assert.strictEqual(x.B.T.REC[RID].st, 'rec');
    x.B.press({ act: 'rec-stop', rid: RID }); await x.B.flush(); assert.strictEqual(rows(D)[0].asg, 'a1');
    x.B.press({ act: 'ctx-pick', asg: 'a2' }); await x.B.flush(); assert.strictEqual(x.B.T.REC[RID].st, 'idle', 'kept, so switching is allowed'); assert.strictEqual(rows(D).length, 1);
  });
  await t('server confirmation (metadata only): the label and Home change; a lesson or another tab is not redrawn', async () => {
    const x = await start(); const a = status(x.B); await load(x, { assignments: [ASG] });
    send(x.F.L.attempts, [Object.assign({ _p: true }, ATT)]); assert.strictEqual(a['data-s'], 'send');
    await open(x); const lib = x.B.el('libBody'); lib.innerHTML = 'typing here';
    send(x.F.L.attempts, [ATT], { changes: [] }); assert.strictEqual(a['data-s'], 'saved'); assert.strictEqual(lib.innerHTML, 'typing here');
    x.B.T.showTab('ranks'); send(x.F.L.attempts, [Object.assign({ _p: true }, ATT)]); x.B.el('v-ranks').innerHTML = 'as drawn';
    send(x.F.L.attempts, [ATT], { changes: [] }); assert.strictEqual(x.B.el('v-ranks').innerHTML, 'as drawn');
    const ASG2 = Object.assign({}, ASG, { id: 'a2', ex: ['l2'] }), NEW = Object.assign({}, ATT, { id: 't2', ex: 'l2', asg: 'a2' }); // t1 is already confirmed
    send(x.F.L.assignments, [ASG, ASG2]); send(x.F.L.attempts, [ATT, Object.assign({ _p: true }, NEW)]); x.B.T.setNav(null); x.B.T.showTab('library'); assert.ok(/Not sent yet/.test(lib.innerHTML));
    send(x.F.L.attempts, [ATT, NEW], { changes: [] }); assert.ok(!/Not sent yet/.test(lib.innerHTML), 'Home updated');
  });
  await t('D6: copies older than 30 days are removed', async () => {
    const D = disk(); D.rows.old = { k: 'old', email: 'an@x.com', rid: RID, asg: '', blob: new Blob(['a']), ts: NOW - 31 * 864e5 };
    const x = await start(AN, D); await load(x); await open(x); assert.strictEqual(rows(D).length, 0); assert.strictEqual(x.B.T.REC[RID].st, 'idle');
  });
  await t('D6: storage full or no IndexedDB: warned not to close the tab, leaving is guarded, upload still works', async () => {
    for (const D of [Object.assign(disk(), { full: true }), null]) {
      const x = await start(AN, D); await load(x); await open(x); await record(x);
      assert.ok(/role="alert">⚠ This device cannot keep the recording\. Do not close this tab/.test(inner(x)) && !/Kept on this device/.test(inner(x)), inner(x));
      assert.strictEqual(x.B.T.recUnsaved(), true);
      ok(x); x.B.press({ act: 'rec-use', rid: RID }); await x.B.flush(); assert.strictEqual(x.B.T.REC[RID].st, 'saved'); assert.strictEqual(x.B.T.recUnsaved(), true);
    }
  });
  await t('D6: submitted view says a recording on this device is not submitted', async () => {
    const D = disk(); D.rows.k = { k: 'k', email: 'an@x.com', rid: RID, asg: '', blob: new Blob(['a']), ts: Date.now() };
    const x = await start(AN, D); await load(x, { attempts: [{ id: 'sub1', email: 'an@x.com', ex: 's1', kind: 'submission', ts: NOW, audio: [] }] }); await open(x);
    assert.ok(/A recording on this device is not submitted\./.test(x.B.el('spKept').innerHTML) && /data-act="sp-new"[^>]*>Open the recording/.test(x.B.el('spKept').innerHTML), x.B.el('spKept').innerHTML);
  });
  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
