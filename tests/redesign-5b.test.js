/* Redesign batch 5b: each kind of exercise (Writing sent / task view, Reading on a phone, Speaking, widths, word chips).
   Real app script (tests/app-harness.js). Run: node tests/redesign-5b.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let failed = 0;
async function t(name, fn) { try { await fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'exOf:exOf,exIds:exIds,renderPlayer:renderPlayer,WL:WL,setNAV:function(n){NAV=n;LIBV="lib"},localAttempts:localAttempts,parseReading:parseReading,EXAMPLE_R:EXAMPLE_R,EXAMPLE_L:EXAMPLE_L,' +
  'parseLesson:parseLesson,renderLesson:renderLesson,renderRLesson:renderRLesson,get LS(){return LS},get RM(){return RM},get REC(){return REC},recInner:recInner,mySubs:mySubs';
const STUDENT = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const student = () => boot({ samples: true, hooks: HOOKS, user: STUDENT });
const CSS = html.slice(html.indexOf('<style'), html.lastIndexOf('</style>'));
const has = (s) => assert.ok(CSS.includes(s), 'missing CSS: ' + s);
// elements the fake DOM does not find by class
const stub = (B, map) => { const q = B.W.document.querySelector; B.W.document.querySelector = (s) => (s in map ? map[s] : q(s)); };
const cls = () => { const set = new Set(); return { set, add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c), toggle(c, on) { const v = on === undefined ? !set.has(c) : !!on; v ? set.add(c) : set.delete(c); return v; } }; };
const node = () => { const a = {}; return { a, classList: cls(), scrollTop: 0, focused: 0, setAttribute(k, v) { a[k] = String(v); }, getAttribute(k) { return k in a ? a[k] : null; }, removeAttribute(k) { delete a[k]; }, focus() { this.focused++; } }; };

function openWriting(B) {
  for (const test of ['t1', 't2']) { const id = B.T.exIds('cam14', test, 'writing')[0]; if (id) { B.T.setNAV({ book: 'cam14', test, skill: 'writing', ex: id, asg: null }); B.T.renderPlayer(); return id; } }
  throw new Error('no writing sample');
}
const reading = (B) => { const r = B.T.parseReading(JSON.parse(B.T.EXAMPLE_R)); B.T.renderRLesson({ id: 'r1', skill: 'reading', title: 'Cycling', kind: 'reading-ms', rl: r.data.rlesson, qs: r.data.qs }, '', '', null); return B.el('libBody').innerHTML; };

(async () => {
  await t('W03 just sent: the Submit button goes, "Write a new version" starts from the sent text and the sent one stays', async () => {
    const B = student(), id = openWriting(B), text = 'word '.repeat(200).trim();
    B.el('wText').value = text; B.press({ act: 'sub-w' });
    assert.ok(!/data-act="w-new"/.test(B.el('result').innerHTML), 'not offered before it is saved');
    await B.flush();
    const r = B.el('result').innerHTML;
    assert.ok(new RegExp('<button type="button" class="btn" data-act="w-new" data-ex="' + id + '">Write a new version</button></div>').test(r), r.slice(-400));
    assert.strictEqual(B.el('submit').hidden, true); has('#submit[hidden]{display:none}');
    B.press({ act: 'w-new', ex: id });
    assert.strictEqual(B.store['md-draft-an@x.com-' + id], text); assert.strictEqual(B.T.mySubs(id).length, 1); assert.strictEqual(B.T.mySubs(id)[0].text, text);
    assert.ok(B.el('libBody').innerHTML.includes('New version: your earlier submission is kept.'));
  });
  await t('W05 View task: opens over the page, Close and Esc give the focus back; the answer, draft and leave count are untouched', () => {
    const B = student(), id = openWriting(B), h = B.el('libBody').innerHTML;
    assert.ok(/<button type="button" class="btn sm wtaskx" data-act="w-task-x">Close<\/button><\/div><div class="wans"><div class="wlblrow"><label class="lbl" for="wText">Your answer<\/label><button type="button" class="btn sm wtaskbtn" data-act="w-task">View task<\/button><\/div>/.test(h));
    const w = node(), open = node(), close = node(), body = B.el('body'); body.classList = cls(); stub(B, { '#libBody .wtsk': w, '#libBody .wtaskbtn': open, '#libBody .wtaskx': close });
    const ta = B.el('wText'); ta.value = 'half a sentence';
    let at = null; B.W.scrollTo = (x, y) => { at = y; }; B.W.pageYOffset = 920;
    B.press({ act: 'w-task' }); B.W.pageYOffset = 374; B.press({ act: 'w-task-x' }); assert.strictEqual(at, 920, 'closing puts the page back where the student was writing');
    open.focused = 0; close.focused = 0;
    B.press({ act: 'w-task' });
    assert.ok(w.classList.contains('open') && body.classList.contains('wtaskopen') && w.a.role === 'dialog' && w.a['aria-modal'] === 'true' && close.focused === 1);
    B.fire('keydown', ta, { key: 'Escape' });
    assert.ok(!w.classList.contains('open') && !body.classList.contains('wtaskopen') && !('role' in w.a) && open.focused === 1);
    B.press({ act: 'w-task' }); B.press({ act: 'w-task-x' }); assert.ok(!w.classList.contains('open') && open.focused === 2);
    assert.strictEqual(ta.value, 'half a sentence'); assert.ok(B.T.WL.on && !('md-wl-an@x.com-' + id in B.store));
    B.press({ act: 'w-task' }); B.T.renderPlayer(); assert.ok(!body.classList.contains('wtaskopen'), 'a redraw never leaves the page unable to scroll');
    has('.wwide .wtsk.open{position:fixed;inset:0;z-index:71;');
    const big = CSS.slice(CSS.indexOf('@media (min-width:1024px){\n  .wsplit') >= 0 ? CSS.indexOf('@media (min-width:1024px){\n  .wsplit') : CSS.indexOf('@media (min-width:1024px){\r\n  .wsplit'));
    assert.ok(/^@media \(min-width:1024px\)\{\s+\.wsplit\{display:grid;[\s\S]{0,400}\.wtaskbtn\{display:none\}/.test(big), 'two columns and no button from 1024px');
  });
  await t('W04 Reading on a phone: tabs on Deep reading only; switching changes one attribute and keeps answers', () => {
    const B = student(), h = reading(B);
    assert.ok(/<div class="ptabs rmtabs" role="tablist"><button type="button" role="tab" data-act="rm-pane" data-pane="m" aria-selected="true">Passage<\/button>/.test(h));
    assert.ok(h.includes('<div class="rmdeep" data-pane="m"'));
    const d = node(); stub(B, { '.rm .rmdeep': d }); const RM = B.T.RM; RM.k[0] = 'bike';
    B.W.pageYOffset = 500; B.press({ act: 'rm-pane', pane: 'q' });
    assert.deepStrictEqual([d.a['data-pane'], RM.pane, RM.paneY.m, RM.k[0], B.el('libBody').innerHTML === h], ['q', 'q', 500, 'bike', true]);
    B.press({ act: 'rm-pane', pane: 'm' }); assert.strictEqual(d.a['data-pane'], 'm');
    B.press({ act: 'rm-qn', q: 'k0' }); assert.strictEqual(d.a['data-pane'], 'q', 'a question number opens Questions');
    has('.rm .rmdeep[data-pane="m"]>.rmqs,.rm .rmdeep[data-pane="q"]>.rmpsg{display:none}');
    assert.ok(html.includes("if(RM&&el.closest&&el.closest('.rm .rmqs'))rmPane('q',true);"), 'Review mistakes opens Questions too');
  });
  await t('first-time Reading tip is in the page at every width (no corner of a question under it)', () => {
    has('.rmtip{display:flex;flex-wrap:wrap;'); assert.ok(!/\.rmtip\{[^}]*position:(absolute|fixed)/.test(CSS));
    assert.ok(html.includes('((tip&&tip.offsetHeight)||0)') && html.includes('rmToolsDraw();rmFit();'), 'the two cards are measured with it, and again without it');
  });
  await t('Review mistakes lands on the question title, under the sticky bar', () => {
    const B = student(), got = [];
    const card = { offsetHeight: 200, setAttribute() {}, scrollIntoView(o) { got.push('card:' + o.block); }, focus() { got.push('focus'); } };
    const bad = { disabled: true, closest: (s) => (s.includes('.lsc') ? card : null) };
    const btn = { tagName: 'BUTTON', id: '', dataset: { act: 'ex-review' }, closest: (s) => (s === '[data-act]' ? btn : s === '.pane' ? { querySelector: () => bad } : null) };
    B.fire('click', btn, { isTrusted: false });
    assert.deepStrictEqual(got, ['card:start', 'focus']); has('.ls .lsc,.ls .qrow,.ls .gap,.ls .opt{scroll-margin-top:72px}');
  });
  await t('W13 Speaking: "Not uploaded yet" until the server has the recording', () => {
    const B = student(), pill = /<span class="pill pend">Not uploaded yet<\/span>/;
    const at = (st, extra) => { B.T.REC.x = Object.assign({ st, url: 'blob:1', opts: { max: 60 }, saved: { url: 'u', id: '1' } }, extra); return B.T.recInner('x'); };
    for (const st of ['done', 'up', 'err']) assert.ok(pill.test(at(st)), st);
    assert.ok(!pill.test(at('saved')) && !pill.test(at('idle', { url: '' })) && !pill.test(at('done', { opts: { max: 60, local: true } })));
  });
  await t('W10, W14, W16, W17: no second copy of the answer for the student; narrower page; flat question list; three choices in a row', () => {
    has('.wwide #fixes .aib>.essay,.wwide #fixes .aib>.cxnote{display:none}');
    has('.pane.single.exl,.pane.single.exs,.pane.single.dlw,.pane.single.dyq{max-width:1080px}.player .para{max-width:72ch}');
    has('.ls .lsc:not(.ok):not(.no),.rm .lsc:not(.ok):not(.no),.lucard .luq{border:0;border-top:1px solid var(--line);');
    has('.opts.h{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:var(--sp-2)}');
  });
  await t('word chips say whether they are chosen (aria-pressed)', () => {
    const B = student(), r = B.T.parseLesson(JSON.parse(B.T.EXAMPLE_L));
    B.T.renderLesson({ id: 'l1x', skill: 'listening', title: 'Bank', kind: 'lesson', lesson: r.data.lesson, qs: r.data.qs }, '', '');
    const a = {}; B.press({ act: 'ls-hw', i: '0', w: '1' }, {}); assert.ok(html.includes("t.setAttribute('aria-pressed',String(!!LS.hl[i][w]))"));
    assert.strictEqual(B.T.LS.hl[0][1], true); assert.ok(html.includes('role="button" tabindex="0" aria-pressed="\'+!!sel[x]+\'">\''), JSON.stringify(a));
  });

  await t('Listening dictation: Check keeps the same audio element; another stage gets a new one', () => {
    const B = student(), r = B.T.parseLesson(JSON.parse(B.T.EXAMPLE_L));
    B.T.renderLesson({ id: 'l1x', skill: 'listening', title: 'Bank', kind: 'lesson', lesson: r.data.lesson, qs: r.data.qs }, '', '');
    const mk = () => { const a = { src: '', currentTime: 0, duration: 90, paused: true, added: 0, addEventListener() { this.added++; }, pause() {} }; a.parentNode = { replaceChild: (n) => { live = n; } }; return a; };
    let live = null; const made = []; const q = B.W.document.querySelector, h = B.el('libBody');
    B.W.document.querySelector = (s) => (s === '#aud' ? live : q(s));
    let v = h.innerHTML; Object.defineProperty(h, 'innerHTML', { get: () => v, set: (x) => { v = x; live = x.includes('id="aud"') ? (made.push(mk()), made[made.length - 1]) : null; } });
    const LS = B.T.LS; LS.st = 2; B.press({ act: 'ls-retry' });
    const playing = live; assert.ok(playing.added > 0); playing.currentTime = 12.5; playing.paused = false;
    B.press({ act: 'ls-retry' });
    assert.ok(live === playing && live.currentTime === 12.5 && !live.paused && made.length === 2, 'the playing element is put back');
    assert.strictEqual(B.el('aPlay').textContent, '⏸');
    LS.st = 3; B.press({ act: 'ls-retry' }); assert.ok(live !== playing && live.added > 0, 'a new stage starts fresh');
  });

  await t('View task keeps Tab inside; review lands below the sticky bars (plain Listening, Reading on a laptop)', () => {
    const B = student(); openWriting(B);
    const w = node(), close = node(), data = node(); close.getClientRects = data.getClientRects = () => [1]; w.querySelectorAll = () => [close, data];
    const body = B.el('body'); body.classList = cls(); stub(B, { '#libBody .wtsk': w, '#libBody .wtaskbtn': node(), '#libBody .wtaskx': close });
    B.press({ act: 'w-task' });
    let stopped = 0; const tab = (extra) => B.fire('keydown', {}, Object.assign({ key: 'Tab', preventDefault() { stopped++; } }, extra));
    B.W.document.activeElement = null; tab(); assert.strictEqual(close.focused, 2);
    B.W.document.activeElement = data; tab(); assert.strictEqual(close.focused, 3, 'wraps from the last one');
    B.W.document.activeElement = close; tab({ shiftKey: true }); assert.ok(data.focused === 1 && stopped === 3);
    has('.exl .gap,.exl .msel,.exl .qrow,.exl .mq{scroll-margin-top:96px}'); has('@media (min-width:900px){.rm [data-rmq],.rm .lsc{scroll-margin-top:80px}}');
  });

  if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
  console.log('All redesign-5b tests passed');
})();
