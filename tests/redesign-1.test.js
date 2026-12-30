// Redesign batch 1 (2026-12-31): leave-page warning beside the Writing box (W02), blank answers asked before a Listening
// lesson is checked (W01), no default band when marking (F3).
// Run: node tests/redesign-1.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
const HOOKS = 'gLabel:gLabel,rsInfo:rsInfo,doneMap:doneMap,subStatusHTML:subStatusHTML,versionsHTML:versionsHTML,rubHTML:rubHTML,updBand:updBand,saveGrade:saveGrade,MK:MK,wModalHTML:wModalHTML,modalHTML:modalHTML,gradesLocal:gradesLocal,localAttempts:localAttempts,exOf:exOf,leaveEvt:leaveEvt,WL:WL,setNAV:function(n){NAV=n},lsGate:lsGate,lsCheck:lsCheck,lsAct:lsAct,setLS:function(v){LS=v},lsIds:lsIds,spInit:spInit,spGrade:spGrade,spOvHTML:spOvHTML,spRubricHTML:spRubricHTML';
// elements the fake DOM only finds once some markup carries their id
const have = (B, ids) => { B.el('fakeHost').innerHTML = ids.map((id) => 'id="' + id + '"').join(' '); return ids.map((id) => B.el(id)); };
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + e.stack.split('\n').slice(0, 8).join(' | ')); } };
const student = () => boot({ hooks: HOOKS, user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' } });

t('W02 leaving the Writing page warns right above the box and with a toast that stays; three strikes unchanged', () => {
  const B = student(), ta = B.el('wText'); ta.value = 'my essay'; have(B, ['wText', 'wWarn', 'wLock', 'wCount']);
  let focus = 0, scroll = 0; ta.focus = () => focus++; ta.scrollIntoView = () => scroll++; B.W.scrollTo = () => scroll++;
  B.T.setNAV({ ex: 'w1' }); B.T.WL.on = true;
  for (const n of [1, 2]) {
    B.T.WL.t = 0; B.T.leaveEvt(); const msg = 'You left the page (' + n + '/3). The 3rd time deletes your text.';
    assert.strictEqual(B.el('wWarn').textContent, msg); assert.strictEqual(B.el('wLock').textContent, msg); assert.strictEqual(B.toast(), msg); assert.strictEqual(ta.value, 'my essay');
  }
  B.T.WL.t = 0; B.T.leaveEvt(); assert.strictEqual(ta.value, ''); assert.ok(/3 times, so your text was deleted/.test(B.el('wWarn').textContent) && /deleted/.test(B.toast()));
  assert.strictEqual(focus + scroll, 0, 'no focus change, no scrolling');
  assert.ok(/<p class="err" id="wWarn" role="alert">'\+\(WL\.n\?wlLeft\(WL\.n\):''\)\+'<\/p>':''\)\+'<textarea class="wbox" id="wText"/.test(html));
});

const lesson = (ans) => {
  const v = { target_word: 'x', correct_option_index: 0, ccq: { correct_index: 0 } };
  return { ex: { id: 'l', qs: [] }, L: { stage_1_vocabulary: [v] }, st: 0, chk: [0, 0, 0, 0, 0], ans, res: {}, hl: {}, ord: {}, fail: -1, student: true };
};
t('W01 a blank answer is asked about before checking; Keep answering goes back to the first blank; nothing is graded', () => {
  const B = student(), ls = lesson({ v0g: 0 }); B.T.setLS(ls);
  let focused = ''; const blank = B.el('blank'); blank.focus = () => { focused = 'first blank'; };
  B.W.document.querySelector = ((q) => (s) => (s === '#lsBody input[name="v0c"]' ? blank : q(s)))(B.W.document.querySelector);
  B.press({ act: 'ls-check' });
  assert.strictEqual(B.asking(), 'Check with 1 blank answer?'); const box = B.el('uiDlg').innerHTML;
  assert.ok(/data-act="ui-cancel">Keep answering</.test(box) && /class="btn pri hold"[^>]*>Hold to check answers</.test(box));
  assert.deepStrictEqual([Object.keys(ls.res).length, ls.chk[0], ls.fail], [0, 0, -1], 'not graded');
  B.cancel(); assert.strictEqual(B.asking(), ''); assert.strictEqual(focused, 'first blank'); assert.strictEqual(ls.chk[0], 0);
});
t('W01 Try again and the 70% rule are unchanged', () => {
  assert.ok(html.includes("if(a==='ls-retry'){lsIds(LS.st).forEach(function(id){delete LS.ans[id];delete LS.res[id]});LS.fail=-1;lsDraw();pvTop();return true}"));
  assert.ok(html.includes('if(!PV&&!passPct(sc,ids.length))'));
});

const SUB = (ex, grade) => ({ id: 'local-1', email: 'an@x.com', student: 'An', cls: '7h30', ex, kind: 'submission', score: 0, total: 0, items: [], ts: Date.now(), text: 'a b', grade });
const slider = (i, value, unset) => { const a = unset ? { 'data-unset': '1' } : {}; return { value: String(value), dataset: { crit: String(i) }, closest: () => null, matches: () => false, getAttribute: (k) => (k in a ? a[k] : null), removeAttribute: (k) => { delete a[k]; } }; };
function marking(ex, grade, sliders) {
  const B = boot({ hooks: HOOKS }), a = SUB(ex, grade);
  B.T.setU({ name: 'T', email: 't@x.com', role: 'admin', adm: true, cls: '' }); /* sees every submission: the test account is on no class list */
  B.T.localAttempts.push(a); B.T.MK.sel = a.id; B.T.MK.open = true; B.T.MK.sticker = ''; B.T.MK.marks = {}; B.T.MK.wgt = false; B.T.MK.sp = null; B.T.MK.wc = null; B.T.MK.cls = 'all';
  const q = B.W.document.querySelectorAll; B.W.document.querySelectorAll = (s) => (s === '#v-mark [data-crit]' ? sliders : q(s));
  have(B, ['mkFb', 'mkLink', 'mkMsg', 'mkOverall']);
  return { B, a, saved: () => B.T.gradesLocal[a.id] || (grade ? undefined : a.grade), msg: () => B.el('mkMsg').textContent };
}
t('F3 nothing chosen: the box shows – (no 6) and saving keeps the note without any score', () => {
  const B = boot({ hooks: HOOKS }), h = B.T.rubHTML('Task', 0, null, 9, 1);
  assert.ok(/data-cv="0">–</.test(h) && /data-unset="1" aria-valuetext="Not chosen"/.test(h));
  assert.ok(!/data-unset/.test(B.T.rubHTML('Task', 0, { scores: [6] }, 9, 1)));
  const x = marking('ra1', undefined, [0, 1, 2].map((i) => slider(i, 6, true)));
  x.B.el('mkFb').value = 'Nice'; x.B.T.saveGrade(); const g = x.saved();
  assert.strictEqual(g.feedback, 'Nice'); assert.ok(!('overall' in g) && !('scores' in g) && !('max' in g));
  assert.strictEqual(x.B.T.gLabel(g), 'Marked'); assert.ok(!/NaN|\b6\b/.test(x.msg()), x.msg());
});
t('F3 a tap or a key on the bar chooses the value the thumb stands on; Tab does not', () => {
  const S = [0, 1, 2].map((i) => slider(i, 6, true)), x = marking('ra1', undefined, S);
  x.B.fire('keydown', S[0], { key: 'Tab' }); assert.ok(S[0].getAttribute('data-unset'));
  x.B.fire('click', S[0]); x.B.fire('keydown', S[1], { key: 'Enter' }); assert.strictEqual(x.B.el('mkOverall').textContent, '–');
  x.B.T.saveGrade(); assert.ok(!x.saved(), 'partly chosen: not saved'); assert.ok(/Still missing: /.test(x.msg()) && x.msg().split(',').length === 1, x.msg());
  x.B.fire('keydown', S[2], { key: 'ArrowRight' }); assert.strictEqual(x.B.el('mkOverall').textContent, '6'); x.B.T.saveGrade();
  assert.deepStrictEqual([x.saved().scores.join(), x.saved().overall, x.saved().max], ['6,6,6', 6, 10]);
});
t('F3 a tap on the thumb (pointer events only) chooses; a release that started elsewhere or a tap on the name does not', () => {
  const S = [0, 1, 2].map((i) => slider(i, 6, true)), x = marking('ra1', undefined, S);
  x.B.fire('pointerup', S[0]); assert.ok(S[0].getAttribute('data-unset'), 'press started elsewhere');
  x.B.fire('pointerdown', S[0]); x.B.fire('pointerup', S[0]); assert.ok(!S[0].getAttribute('data-unset'));
  let stopped = false; const label = { dataset: {}, closest: (q) => (q === '.rub>label' ? label : null) };
  x.B.fire('click', label, { preventDefault() { stopped = true; } }); assert.ok(stopped && S[1].getAttribute('data-unset'));
});
t('F3 a saved score opens as before and a note edit does not change it', () => {
  const old = { scores: [7, 6, 6, 7], overall: 6.5, feedback: 'old' }, x = marking('w1', old, old.scores.map((v, i) => slider(i, v, false)));
  x.B.el('mkFb').value = 'new note'; x.B.T.saveGrade();
  assert.deepStrictEqual([x.saved().scores.join(), x.saved().overall, x.saved().feedback], ['7,6,6,7', 6.5, 'new note']);
  const y = marking('w1', { overall: 6.5 }, [0, 1, 2, 3].map((i) => slider(i, 6, true))); y.B.el('mkFb').value = 'n'; y.B.T.saveGrade();
  assert.strictEqual(y.saved().overall, 6.5, 'a saved overall without per-criterion scores is kept');
});
t('F3 an old Speaking score with a half band opens as it was and a note edit keeps every number', () => {
  const old = { scores: [6, 6, 6.5, 6], overall: 6, feedback: 'old' }, open = () => { const B = boot({ hooks: HOOKS }); B.T.MK.sp = B.T.spInit(old); return B; };
  const B = open(), S = B.T.MK.sp, G = { f: [], l: [], g: [], p: [] };
  S.k = 'g'; assert.ok(/<option value="6\.5" selected>Band 6\.5</.test(B.T.spRubricHTML(S)));
  let g = B.T.spGrade({ ex: 's1' }); assert.deepStrictEqual([g.scores.join(), g.overall, g.mode], ['6,6,6.5,6', 6, 'rubric']);
  S.mode = 'stars'; g = B.T.spGrade({ ex: 's1' }); assert.deepStrictEqual([g.scores.join(), g.overall, g.mode, 'max' in g], ['6,6,6.5,6', 6, 'rubric', false], 'only looking at the Stars tab changes nothing');
  S.mode = 'rubric'; S.o.f = 8; g = B.T.spGrade({ ex: 's1' }); assert.deepStrictEqual([g.scores.join(), g.overall], ['8,6,6.5,6', 6.5], 'a changed criterion is computed again');
  S.o.f = 6; assert.ok(/>6</.test(B.T.spOvHTML(S, G)));
  // saved once in the new shape, then opened again: an overall that differs from the rounding rule still stays
  const again = { mode: 'rubric', overall: 7, scores: [6, 6, 6.5, 6], rubric: { override: { f: 6, l: 6, g: 6.5, p: 6 }, ticks: {} } };
  B.T.MK.sp = B.T.spInit(again); assert.strictEqual(B.T.spGrade({ ex: 's1' }).overall, 7);
});

t('F3 readers: a grade without a score is never 0, 6 or NaN, and the student sees the feedback', () => {
  const B = student(), g = { feedback: 'Well organised', by: 'T', ts: 1 }, a = Object.assign(SUB('w1', g), { id: 'a1' });
  B.T.localAttempts.push(a);
  const x = B.T.rsInfo(a); assert.deepStrictEqual([x.pct, x.band, x.pend, x.txt], [null, null, true, 'Feedback']);
  assert.strictEqual(B.T.doneMap('an@x.com', 0, 0).w1.band, null);
  const s = B.T.subStatusHTML(a); assert.ok(/Your teacher left feedback/.test(s) && /Well organised/.test(s) && /data-act="fb-open"/.test(s) && !/Band|Waiting|NaN/.test(s), s);
  const v = B.T.versionsHTML([a, Object.assign({}, a, { id: 'a0', grade: undefined })], a); assert.ok(/· Feedback</.test(v) && /· not marked yet</.test(v));
});

console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
