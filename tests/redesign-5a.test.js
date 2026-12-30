/* Redesign batch 5a: the shared frame of the exercise screens (header, step bar, action bar, result, tip).
   Real app script (tests/app-harness.js). Run: node tests/redesign-5a.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let failed = 0;
function t(name, fn) { try { fn(); console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ': ' + e.message); } }

const HOOKS = 'exOf:exOf,exIds:exIds,renderPlayer:renderPlayer,leaveEvt:leaveEvt,WL:WL,setNAV:function(n){NAV=n;LIBV="lib"},localAttempts:localAttempts,parseReading:parseReading,EXAMPLE_R:EXAMPLE_R,EXAMPLE_L:EXAMPLE_L,' +
  'parseLesson:parseLesson,renderLesson:renderLesson,renderRLesson:renderRLesson,get LS(){return LS},get RM(){return RM},lsFinish:lsFinish,rmFinal:rmFinal,CSS:0';
const STUDENT = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };
const student = () => boot({ samples: true, hooks: HOOKS.replace(',CSS:0', ''), user: STUDENT });
const CSS = html.slice(html.indexOf('<style'), html.lastIndexOf('</style>'));
const has = (s) => assert.ok(CSS.includes(s), 'missing CSS: ' + s);

// an auto-graded reading exercise of the hidden samples
function pick(B, kindTest) {
  for (const test of ['t1', 't2']) for (const sk of ['reading', 'listening', 'writing']) for (const id of B.T.exIds('cam14', test, sk)) { const e = B.T.exOf(id); if (kindTest(e, sk)) return { id, test, sk, e }; }
  throw new Error('no sample');
}
function open(B, p) { B.T.setNAV({ book: 'cam14', test: p.test, skill: p.sk, ex: p.id, asg: null }); B.T.renderPlayer(); return B.el('libBody').innerHTML; }
const auto = (B) => pick(B, (e, sk) => sk === 'reading' && e.qs && e.qs.length > 1);
const click = (B, act, extra) => { let stopped = false; const btn = { closest: (s) => (s.includes('[data-act="' + act + '"]') || s === '[data-act]' ? btn : null), dataset: { act } };
  B.fire('click', btn, Object.assign({ isTrusted: true, detail: 1, stopImmediatePropagation() { stopped = true; this._stop = true; }, preventDefault() {} }, extra)); return stopped; };

t('header: one way back with the place it goes to; no chip; the breadcrumbs are hidden while an exercise is open', () => {
  const B = student(), p = auto(B); B.el('libBody').innerHTML = '<nav id="crumbs"></nav>';
  const h = open(B, p);
  assert.ok(/<div class="phead exhd pagehd"><button type="button" class="linkish pgback" data-act="nav" data-book="cam14" data-test="t\d" data-skill="reading">← Test \d · Reading<\/button>/.test(h), h.slice(0, 600));
  assert.ok(!/<span class="chip">/.test(h.slice(0, h.indexOf('class="rmdprog"'))) && B.el('crumbs').hidden === true);
  has('.exhd{flex-direction:row;flex-wrap:wrap;align-items:center;gap:var(--sp-2) var(--sp-3);background:none;border:0;'); has('.pgback{flex:1 1 100%;text-align:left;min-height:44px}');
});
t('Writing: the back button keeps the draft and the leave count; really leaving the page still counts', () => {
  const B = student(), p = pick(B, (e) => e.kind === 'writing'); const h = open(B, p);
  assert.ok(/class="linkish pgback" data-act="nav"/.test(h) && B.T.WL.on);
  const dk = 'md-draft-an@x.com-' + p.id, wk = 'md-wl-an@x.com-' + p.id; B.store[dk] = 'my essay so far';
  B.press({ act: 'nav', book: 'cam14', test: p.test, skill: p.sk });
  assert.strictEqual(B.asking(), '', 'no question: nothing is lost'); assert.strictEqual(B.T.WL.on, false);
  B.T.WL.t = 0; B.T.leaveEvt(); assert.ok(!(wk in B.store) && B.store[dk] === 'my essay so far');
  assert.ok(open(B, p).includes('my essay so far')); B.T.WL.t = 0; B.T.leaveEvt(); assert.strictEqual(B.store[wk], '1');
});
t('Submit: judged once; the bar is put away; "Review mistakes (N)" only when the answers are shown', () => {
  const B = student(), p = auto(B); open(B, p);
  const dock = { hidden: false }; B.el('submit').closest = (s) => (s === '.exdock' ? dock : null);
  const n = p.e.qs.length;
  B.press({ act: 'submit' }); if (B.asking()) B.ok();
  let r = B.el('result').innerHTML; assert.strictEqual(B.T.localAttempts.length, 1); assert.strictEqual(dock.hidden, true);
  assert.ok(r.includes('Answers stay hidden until you pass. Review and try again.') && !r.includes('ex-review'), 'failed: nothing revealed');
  assert.ok(click(B, 'retry'), 'the second press of a double click does not reach Try again');
  B.press({ act: 'submit' }); assert.strictEqual(B.T.localAttempts.length, 1, 'no second attempt'); assert.ok(n > 1);
  has('.exdock[hidden]{display:none}');
  const P = boot({ samples: true, hooks: HOOKS.replace(',CSS:0', '') }), q = auto(P); open(P, q); P.press({ act: 'submit' }); if (P.asking()) P.ok();
  assert.ok(P.el('result').innerHTML.includes('>Review mistakes (' + q.e.qs.length + ')</button>'), 'answers shown: the button counts the wrong ones');
});
t('the second-press guard: double click and the first half second only; scripted clicks and other buttons pass', () => {
  const B = student(), p = auto(B); open(B, p);
  assert.ok(!click(B, 'retry'), 'nothing judged yet'); assert.ok(click(B, 'ls-next', { detail: 2 }), 'second click of a double click');
  B.press({ act: 'submit' }); if (B.asking()) B.ok();
  assert.ok(click(B, 'rm-next') && click(B, 'ls-retry') && click(B, 'next'));
  assert.ok(!click(B, 'retry', { isTrusted: false }) && !click(B, 'pane'));
  const now = Date.now; Date.now = () => now() + 600; try { assert.ok(html.includes('if(!e.isTrusted||!(Date.now()-JUDGED<500||e.detail>1))return;')); } finally { Date.now = now; }
  let held = false; B.fire('keydown', { closest: (s) => (s === '.pane button' ? {} : null) }, { key: 'Enter', repeat: true, preventDefault() { held = true; } }); assert.ok(held, 'a held Enter does not press the next button');
});
t('exReview jumps to the first wrong answer; a locked control gives the focus to its question', () => {
  const B = student(), got = [];
  const block = { setAttribute(k, v) { got.push(k + '=' + v); }, scrollIntoView() { got.push('scroll'); }, focus() { got.push('focus'); } };
  const bad = { disabled: true, closest: () => block };
  B.press({ act: 'ex-review' }); // no pane: nothing happens
  const btn = { tagName: 'BUTTON', id: '', dataset: { act: 'ex-review' }, closest: (s) => (s === '[data-act]' ? btn : s === '.pane' ? { querySelector: () => bad } : null) };
  B.fire('click', btn, { isTrusted: false });
  assert.deepStrictEqual(got, ['tabindex=-1', 'scroll', 'focus']);
  assert.ok(html.includes('.rmpn.no,.opt.good input:not(:checked)'), 'a blank choice question is found too');
});
t('result: pass mark wording; Listening and Reading finals say Completed / Passed', () => {
  const B = student(); open(B, auto(B)); B.press({ act: 'submit' }); if (B.asking()) B.ok();
  assert.ok(html.includes('<span class="muted">Pass mark: \'+PASS_PCT+\'%.</span>') && !html.includes('correct to pass.'));
  assert.ok(html.includes("resultStateHTML(score,total,total,total)+'<p class=\"muted\"") && html.includes('resultStateHTML(sc,tot,tot,tot)+'));
  has('.result{margin-top:var(--sp-5);background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sp-4);');
});
t('Listening step bar: a student cannot jump; the current stage is named; "Traps"', () => {
  const B = student(), r = B.T.parseLesson(JSON.parse(B.T.EXAMPLE_L));
  B.T.renderLesson({ id: 'l1x', skill: 'listening', title: 'Bank', kind: 'lesson', lesson: r.data.lesson, qs: r.data.qs }, '', '');
  const h = B.el('libBody').innerHTML;
  assert.ok(h.includes('<div class="stepbar lsbar"><span class="stepbtn lsstep cur" aria-current="step" title="Vocabulary"><span class="mono">1</span> Vocabulary</span><span class="stepbtn lsstep" title="Traps"><span class="mono">2</span> Traps</span>'), h.slice(h.indexOf('stepbar'), h.indexOf('stepbar') + 300));
  assert.ok(!h.includes('data-act="ls-goto"') && h.includes('<div class="actions exdock">'));
  B.press({ act: 'ls-goto', i: '3' }); assert.strictEqual(B.T.LS.st, 0);
});
t('Reading step bar: shown, not clickable for a student; rm-step is ignored; no drop-down', () => {
  const B = student(), r = B.T.parseReading(JSON.parse(B.T.EXAMPLE_R));
  B.T.renderRLesson({ id: 'r1', skill: 'reading', title: 'Cycling', kind: 'reading-ms', rl: r.data.rlesson, qs: r.data.qs }, '', '', null);
  const h = B.el('libBody').innerHTML;
  assert.ok(h.includes('<div class="stepbar rmsteps"><span class="stepbtn" aria-current="step"') && !h.includes('rmStepSel') && !h.includes('data-act="rm-step"'));
  assert.ok(h.indexOf('class="rmhl"') < h.indexOf('rmsteps') && h.indexOf('rmsteps') < h.indexOf('class="rmtools"'));
  B.press({ act: 'rm-step', i: '2' }); assert.strictEqual(B.T.RM.st, 0);
});
t('phone: one row of steps, the current one in full', () => {
  has('.stepbtn:not([aria-current]){font-size:0;flex:1;padding:0}'); has('.stepbtn[aria-current]{flex:none;'); has('.lusteps.stepbar{flex-wrap:nowrap}'); has('button.stepbtn{min-height:44px}');
  assert.ok(!/\.lsstep\{[^}]*text-overflow/.test(CSS));
});

t('the first-time tip is part of the page (never over answers or buttons on a phone), also after Check; one "Got it!"', () => {
  const B = student(), r = B.T.parseReading(JSON.parse(B.T.EXAMPLE_R));
  B.T.renderRLesson({ id: 'r1', skill: 'reading', title: 'Cycling', kind: 'reading-ms', rl: r.data.rlesson, qs: r.data.qs }, '', '', null);
  const check = () => { const h = B.el('libBody').innerHTML, tools = h.slice(h.indexOf('class="rmtools"'), h.indexOf('id="rmTipW"')); return { h, ok: h.indexOf('class="rmtop"') < h.indexOf('<div class="rmtipw" id="rmTipW"><div class="rmtip') && h.indexOf('id="rmTipW"') < h.indexOf('id="rmBody"') && !tools.includes('role="dialog" aria-labelledby="rmTipH"') }; };
  assert.ok(check().ok, 'before Check');
  const RM = B.T.RM; for (let i = 0; i < 20; i++) { RM.k[i] = 'x'; RM.tf[i] = 0; RM.h[i] = 0; RM.mi[i] = 0; }
  B.press({ act: 'rm-check' });
  const c = check(); assert.ok(/data-act="rm-retry"/.test(c.h) && c.ok, 'after Check the tip is still in the page, above the passage');
  has('.rmtipw{height:auto}.rmtip{position:static;width:auto;margin:0 0 var(--sp-3)}'); assert.ok(!/\.rmtip\{position:fixed/.test(CSS));
  B.press({ act: 'rm-tipok' }); assert.ok(!RM.tipOpen && B.el('rmTipW').innerHTML === '');
});

if (failed) { console.log(failed + ' FAILED'); process.exit(1); }
console.log('All redesign-5a tests passed');
