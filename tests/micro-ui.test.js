// Micro-interactions (docs/specs/2027-01-02-micro-interactions.md): toast stack, Undo, "is someone working?".
// Run: node tests/micro-ui.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0; const T = [], t = (n, f) => T.push([n, f]);
const HOOKS = 'toast:toast,undoToast:undoToast,adSay:adSay,uxBusy:uxBusy,dropDrafts:dropDrafts,get TQ(){return TQ},get AG(){return AG},get AS(){return AS},get MK(){return MK},'
  + 'classCfg:classCfg,allRoster:allRoster,classListAll:classListAll,saveClass:saveClass,openForm:openForm,pickIds:pickIds,wcInit:wcInit,wcAct:wcAct,wcCardsHTML:wcCardsHTML,'
  + 'dailyHTML:dailyHTML,myProf:myProf,liveState:liveState,glMid:glMid,adMenuShow:adMenuShow,adMenuClose:adMenuClose,get XED(){return XED},setXED:function(v){XED=v},get TAB(){return TAB},cmdPress:cmdPress,cmdItems:cmdItems,reorder:reorder,agSig:agSig,agSel:agSel,pickedHTML:pickedHTML,formHTML:formHTML,get localAsg(){return localAsg},recInner:recInner,get REC(){return REC},setNav:function(n,tab){NAV=n;TAB=tab||"library"}';
const STU = { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' };

function app(opt) {
  const B = boot(Object.assign({ demo: true, hooks: HOOKS }, opt));
  B.timers = []; B.W.setTimeout = (f, ms) => { B.timers.push({ f, ms }); return B.timers.length; }; B.W.clearTimeout = (i) => { if (B.timers[i - 1]) B.timers[i - 1].off = true; };
  B.run = (ms) => B.timers.filter((x) => !x.off && x.ms === ms).forEach((x) => { x.off = true; x.f(); });
  B.msgs = () => Array.from(B.T.TQ, (x) => x.msg);
  B.back = () => B.el('tbacks').innerHTML;
  return B;
}

t('stack: newest in #toast, an error is never covered or dropped, three messages at most, same words once', () => {
  const B = app(), el = B.el('toast');
  B.T.toast('Could not save. Try again.', true); B.T.toast('Saved.'); B.T.toast('Copied.'); B.T.toast('Class saved.');
  assert.strictEqual(B.toast(), 'Class saved.'); assert.deepStrictEqual(B.msgs(), ['Class saved.', 'Copied.', 'Could not save. Try again.']);
  assert.ok(/class="toast tback err">Could not save\. Try again\.<button type="button" class="toastx" data-act="toast-x"/.test(B.back()));
  B.T.toast('Copied.'); assert.deepStrictEqual(B.msgs(), ['Copied.', 'Class saved.', 'Could not save. Try again.']);
  B.run(3200); assert.deepStrictEqual(B.msgs(), ['Could not save. Try again.']); assert.strictEqual(B.toast(), 'Could not save. Try again.'); assert.strictEqual(el.hidden, false);
  B.press({ act: 'toast-x', id: String(B.T.TQ[0].id) }); assert.strictEqual(el.hidden, true); assert.strictEqual(B.back(), '');
  assert.ok(/\.toasts:not\(\.open\) \.tback:not\(\.err\)\{/.test(html), 'only non-errors fold away behind');
});
t('an Admin error behind another message goes when a later Admin save works; other errors stay', () => {
  const B = app();
  B.T.toast('Could not save your work.', true); B.T.adSay('Server says no.'); B.T.toast('Copied.');
  B.T.adSay(''); assert.deepStrictEqual(B.msgs(), ['Copied.', 'Could not save your work.']); assert.ok(!B.back().includes('Server says no.'));
});
t('Undo: counts down only while in front, then goes', () => {
  const B = app(); let n = 0; const x = B.T.undoToast('Alex removed.', () => n++);
  assert.strictEqual(B.toast(), 'Alex removed.'); B.run(1000); B.run(1000); assert.strictEqual(x.secs, 3);
  B.T.toast('Saved.'); B.run(1000); assert.strictEqual(x.secs, 3, 'hidden behind another message: the clock waits');
  B.run(3200); for (let i = 0; i < 3; i++) B.run(1000); assert.strictEqual(B.T.TQ.length, 0); assert.strictEqual(n, 0);
  B.press({ act: 'undo-go', id: String(x.id) }); assert.strictEqual(n, 0, 'too late');
});

function klass() {
  const B = app(); const c = B.T.classListAll()[0]; B.T.AG.cur = c; B.T.AG.sub = 'settings'; B.T.showTab('asg');
  const em = B.T.allRoster().filter((r) => r.role === 'student' && r.cls === c)[0].email;
  const gone = () => B.T.classCfg(c).removed.indexOf(em) >= 0;
  const undo = () => B.T.TQ.filter((q) => q.undo)[0];
  return { B, c, em, gone, undo };
}
t('remove a student: written at once, Undo brings them back', () => {
  const { B, em, gone, undo } = klass();
  B.press({ act: 'cs-rm', email: em }); assert.ok(gone()); assert.ok(/ removed from the class\.$/.test(B.toast()));
  B.press({ act: 'undo-go', id: String(undo().id) }); assert.ok(!gone());
});
t('a late Undo never overwrites newer changes', () => {
  const { B, c, em, gone, undo } = klass();
  B.press({ act: 'cs-rm', email: em }); const old = undo(); B.press({ act: 'cs-restore', email: em }); B.press({ act: 'cs-rm', email: em });
  const first = B.T.TQ.filter((q) => q.undo).pop(); assert.strictEqual(first.id, old.id);
  B.press({ act: 'undo-go', id: String(old.id) }); assert.ok(gone(), 'the newer removal stays'); assert.ok(/Nothing to undo/.test(B.toast()));
  B.T.saveClass(c, { title: 'Renamed' }); B.press({ act: 'undo-go', id: String(undo().id) }); assert.ok(!gone()); assert.strictEqual(B.T.classCfg(c).title, 'Renamed', 'later edits of the class are kept');
});
t('signing out drops every Undo', () => { const B = app(); B.T.undoToast('x', () => {}); B.T.toast('Keep', true); B.T.dropDrafts(); assert.deepStrictEqual(B.msgs(), ['Keep']); });

t('Unselect N shown: Undo ticks them again, not after the form changed', () => {
  const B = app(); const c = B.T.classListAll()[0]; B.T.AG.cur = c; B.T.showTab('asg'); B.T.openForm(c); B.T.AS.pk = { book: 'cam14', test: 'all', skill: 'all', q: '' };
  const ids = []; B.T.pickIds().forEach((g) => g.ids.forEach((i) => ids.push(i))); assert.ok(ids.length > 1);
  B.T.AS.sel[ids[0]] = 1; B.T.AS.sel[ids[1]] = 1; B.press({ act: 'pk-none' }); assert.strictEqual(B.toast(), 'Unselected 2 exercises.');
  B.press({ act: 'undo-go', id: String(B.T.TQ[0].id) }); assert.ok(B.T.AS.sel[ids[0]] && B.T.AS.sel[ids[1]] && !B.T.AS.sel[ids[2]]);
  B.press({ act: 'pk-none' }); const u = B.T.TQ[0]; B.T.openForm(c); B.press({ act: 'undo-go', id: String(u.id) }); assert.ok(!B.T.AS.sel[ids[0]]); assert.ok(/Nothing to undo/.test(B.toast()));
});

t('Writing comment: Undo puts it back in the same box only', () => {
  const B = app(), MK = B.T.MK, make = () => B.T.wcInit({ text: 'The chart shows how access changed a lot.', annotations: [{ start: 0, end: 9, type: 'ta', comment: 'c1', quote: 'The chart' }, { start: 10, end: 15, type: 'cc', comment: 'c2', quote: 'shows' }] });
  const W = MK.wc = make(); B.T.wcAct('wc-del', { dataset: { id: '2' } }); assert.strictEqual(W.A.length, 1); assert.ok(/Comment 2 deleted<\/span><button[^>]*data-act="wc-undo">Undo/.test(B.T.wcCardsHTML()));
  B.T.wcAct('wc-undo', {}); assert.strictEqual(W.A.length, 2); assert.strictEqual(W.A.filter((x) => x.c === 'c2').length, 1); assert.ok(!/wc-undo/.test(B.T.wcCardsHTML()));
  B.T.wcAct('wc-del', { dataset: { id: '1' } }); MK.wc = make(); B.T.wcAct('wc-undo', {}); assert.strictEqual(MK.wc.A.length, 2, 'another submission is not touched'); assert.strictEqual(W.A.length, 1);
  MK.wc = W; for (let i = 0; i < 5; i++) B.run(1000); assert.strictEqual(W.del, null, 'gone after five seconds');
});

t('uxBusy: signed out, a student inside a task, or a box on screen', () => {
  const B = app({ user: STU }); let box = null; const q = B.W.document.querySelector; B.W.document.querySelector = (s) => (/^\.modal/.test(s) ? box : q(s));
  B.T.setNav({}); assert.strictEqual(B.T.uxBusy(), false);
  B.T.setNav({ ex: 'r1' }); assert.strictEqual(B.T.uxBusy(), true); B.T.setNav({ daily: 'wotd' }); assert.strictEqual(B.T.uxBusy(), true);
  B.T.setNav({ ex: 'r1' }, 'ranks'); assert.strictEqual(B.T.uxBusy(), false, 'another tab');
  B.T.setNav({}); box = {}; assert.strictEqual(B.T.uxBusy(), true); box = null;
  B.T.setU(null); assert.strictEqual(B.T.uxBusy(), true);
  const S = app(); S.T.setNav({ ex: 'r1' }); assert.strictEqual(S.T.uxBusy(), false, 'staff preview');
});

t('Daily practice: seven days; flame and XP bar move only when the number has grown', () => {
  const B = app({ user: STU }), p = B.T.myProf(); p.streak = 2; p.xp = 100; p.days = {};
  const day = (i) => { const d = new Date(); d.setDate(d.getDate() - i); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  p.days[day(0)] = ['wotd']; p.days[day(3)] = ['wotd']; p.days[day(9)] = ['wotd'];
  let h = B.T.dailyHTML(); assert.ok(/aria-label="Practised 2 of the last 7 days"/.test(h)); assert.strictEqual((h.match(/<i class="on/g) || []).length, 2); assert.ok(/<i class="on today"><\/i><\/span>/.test(h));
  assert.ok(!/ lit|batt up/.test(h), 'first time: still'); assert.ok(!/ lit|batt up/.test(B.T.dailyHTML()), 'nothing new: still');
  p.streak = 3; p.xp = 150; h = B.T.dailyHTML(); assert.ok(/flame on lit/.test(h)); assert.ok(/class="prog batt up"><i style="width:[\d.]+%;--from:0\.\d+"/.test(h), h.match(/batt[^>]*><i[^>]*>/)[0]);
});
t('Recording: sound bars only with a real analyser and motion allowed', () => {
  const B = app({ user: STU }); B.T.REC.r = { st: 'rec', t0: Date.now(), opts: { max: 60 }, an: {} };
  assert.strictEqual((B.T.recInner('r').match(/<i><\/i>/g) || []).length, 24); B.T.REC.r.an = null; assert.ok(/class="recmeter"[^>]*><i id="recm_r">/.test(B.T.recInner('r')));
  B.T.REC.r.an = {}; B.W.matchMedia = () => ({ matches: true }); assert.ok(/id="recm_r"/.test(B.T.recInner('r')));
});
t('Tabs mark: covers both tabs halfway in a row or a column, not across rows', () => {
  const B = app(), r = (left, top, width) => ({ left: left + 'px', top: top + 'px', width: (width || 80) + 'px', height: '40px' });
  const row = B.T.glMid(r(0, 0), r(200, 0)); assert.strictEqual([row.left, row.width, row.offset].join(), '0px,280px,0.5');
  const col = B.T.glMid(r(0, 100), r(0, 0)); assert.strictEqual([col.top, col.height].join(), '0px,140px');
  assert.strictEqual(B.T.glMid(r(0, 0), r(90, 48)), null);
});

t('Search (Ctrl K): only what the role has a button for, eight at most, nothing that deletes or signs out', () => {
  const ask = (user, q) => Array.from(app({ user }).T.cmdItems(q));
  const acts = (L) => Array.from(new Set(L.map((x) => x.d.act))).sort().join();
  const stu = ask(STU, ''); assert.ok(stu.length && stu.length <= 8); assert.strictEqual(acts(stu), 'tab,theme');
  assert.ok(!stu.some((x) => /^(asg|mark|admin|create|dash|prize)$/.test(x.d.tab)), 'no teacher pages for a student');
  const ex = ask(STU, 'cam 14'); assert.ok(ex.some((x) => x.d.act === 'nav' && x.d.ex)); assert.ok(!ex.some((x) => x.d.act === 'cmd-cls' || x.d.act === 'cmd-user'));
  const tea = { name: 'T', email: 't@x.com', role: 'teacher' };
  assert.ok(ask(tea, 'class').some((x) => x.d.act === 'cmd-cls')); assert.ok(!ask(tea, 'class').some((x) => x.d.act === 'cmd-user'));
  const adm = ask({ name: 'A', email: 'a@x.com', role: 'teacher', adm: true }, 'zzz'); assert.strictEqual(adm.length, 1); assert.strictEqual(adm[0].d.act, 'cmd-user');
  const hwa = { name: 'H', email: 'h@x.com', role: 'assistant' };
  assert.strictEqual(acts(ask(hwa, '')), 'tab,theme'); assert.ok(ask(hwa, '').every((x) => x.d.act === 'theme' || /^hwa/.test(x.d.tab)));
  ['', 'a', 'class', 'cam'].forEach((q) => { const L = ask(tea, q); assert.ok(L.length <= 8); assert.ok(L.every((x) => /^(tab|nav|cmd-cls|theme)$/.test(x.d.act))); });
});

function form() {
  const B = app(); const c = B.T.classListAll()[0]; B.T.AG.cur = c; B.T.showTab('asg'); B.T.openForm(c);
  const ids = []; B.T.AS.pk = { book: 'cam14', test: 'all', skill: 'all', q: '' }; B.T.pickIds().forEach((g) => g.ids.forEach((i) => ids.push(i)));
  ids.slice(0, 3).forEach((i) => { B.T.AS.sel[i] = 1; });
  return { B, three: ids.slice(0, 3) };
}
t('reorder: chips and external tasks move, the form counts as changed, handles only from two on', () => {
  const { B, three } = form(); B.T.AG.form.sig = B.T.agSig();
  assert.strictEqual((B.T.pickedHTML().match(/class="draghd"/g) || []).length, 3);
  assert.strictEqual(B.T.reorder('ex', 2, 0), true); assert.strictEqual(B.T.agSel().join(), [three[2], three[0], three[1]].join()); assert.notStrictEqual(B.T.agSig(), B.T.AG.form.sig);
  assert.strictEqual(B.T.reorder('ex', 0, 3), false); assert.strictEqual(B.T.reorder('ex', 1, 1), false);
  B.T.AS.sel = {}; B.T.AS.sel[three[0]] = 1; assert.ok(!/draghd/.test(B.T.pickedHTML()), 'one chip: nothing to reorder');
  B.T.AG.form.ext = [{ id: 'x1', link: 'https://a.example', src: 'A', note: '' }, { id: 'x2', link: 'https://b.example', src: 'B', note: '' }];
  B.T.AG.form.live = false; assert.strictEqual(B.T.reorder('ext', 1, 0), true); assert.strictEqual(Array.from(B.T.AG.form.ext, (x) => x.id).join(), 'x2,x1');
  const now = Date.now(); assert.strictEqual(B.W.MDHW.asgRec({ cls: 'c', start: now, due: now + 864e5, ex: ['r1', 'l1', 'w1'], ext: [] }).rec.ex.join(), 'r1,l1,w1', 'saved in the order of the form');
});

t('a double click on Undo takes back one thing only; the keyboard still works', () => {
  const B = app(); let a = 0, b = 0; B.T.undoToast('first', () => a++); const second = B.T.undoToast('second', () => b++); const first = B.T.TQ[1];
  const click = (x, detail) => B.fire('click', { dataset: {}, closest: (s) => (s === '[data-act]' ? { tagName: 'BUTTON', dataset: { act: 'undo-go', id: String(x.id) }, closest: () => null } : null) }, { detail });
  click(second, 1); click(first, 2); assert.deepStrictEqual([a, b], [0, 1]); click(first, 0); assert.deepStrictEqual([a, b], [1, 1]);
});
t('many errors: two in sight, the others counted in one line, none dropped', () => {
  const B = app(); ['e1', 'e2', 'e3', 'e4', 'e5'].forEach((m) => B.T.toast(m, true));
  assert.deepStrictEqual(B.msgs(), ['e5', 'e4', 'e3', 'e2', 'e1']); assert.strictEqual(B.toast(), 'e5');
  assert.strictEqual((B.back().match(/ told"/g) || []).length, 3); assert.ok(!/ told">e4</.test(B.back())); assert.ok(/tmore">\+3 more not saved<\/div>$/.test(B.back()));
  assert.ok(html.includes('.toasts:not(.open) .told,.toasts.open .tmore{display:none}'));
  B.T.toast('Saved.'); assert.ok(/\+3 more not saved/.test(B.back()), 'a normal message on top changes nothing'); B.T.adSay(''); assert.strictEqual(B.T.TQ.length, 6);
  B.press({ act: 'toast-x', id: String(B.T.TQ[1].id) }); assert.ok(/\+2 more not saved/.test(B.back()));
});
t('Unselect Undo does nothing while the form is being saved', () => {
  const { B, three } = form(); B.press({ act: 'pk-none' }); const u = B.T.TQ[0]; B.T.AG.form.busy = true; B.press({ act: 'undo-go', id: String(u.id) });
  assert.ok(three.every((i) => !B.T.AS.sel[i])); assert.ok(/Nothing to undo/.test(B.toast()));
});

// every result of the search, with each kind of unfinished work: one question, "Stay" keeps everything, "OK" goes once
const ADM = { name: 'A', email: 'a@x.com', role: 'teacher', adm: true };
function pending(rec, dirty, xed) {
  const B = app({ user: ADM }); const c = B.T.classListAll()[0]; B.T.showTab('create');
  if (dirty) { B.T.AG.cur = c; B.T.openForm(c); B.T.AS.sel = { r1: 1 }; }
  if (rec) B.T.REC.q = { st: 'rec', opts: { max: 60 } };
  if (xed) B.T.setXED({ id: 'x', data: { title: 'changed' }, orig: '{"title":"A"}' }); /* with unsaved text */
  const go = (d) => B.press(Object.assign({ _in: ['#cmdGo'] }, d));
  const kept = () => (!rec || !!B.T.REC.q) && (!dirty || !!B.T.AG.form) && (!xed || !!B.T.XED) && B.T.TAB === 'create';
  return { B, c, go, kept };
}
t('search results ask before they lose a recording, the assignment form or an exercise being edited', () => {
  const items = (c) => ({ 'tab': { act: 'tab', tab: 'dash' }, 'cmd-cls': { act: 'cmd-cls', cls: c }, 'cmd-user': { act: 'cmd-user', q: 'an' }, 'nav': { act: 'nav', book: 'cam14', test: 't1', skill: 'reading', ex: 'r1' } });
  Object.keys(items('')).forEach((k) => {
    [[true, false, false], [true, true, false], [true, true, true], [false, true, false], [false, false, true]].forEach((st) => {
      const x = pending(st[0], st[1], st[2]), d = items(x.c)[k], tag = k + ' ' + st.join();
      const loses = st[0] || (st[1] && k === 'cmd-cls') || (st[2] && k === 'nav');
      x.go(d);
      if (!loses) { assert.strictEqual(x.B.asking(), '', tag); return; }
      assert.ok(x.B.asking(), 'asks: ' + tag); x.B.cancel(); assert.ok(x.kept(), 'Stay keeps all: ' + tag);
      x.go(d); x.B.ok(); assert.strictEqual(x.B.asking(), '', 'asked once only: ' + tag); assert.ok(!x.B.T.REC.q, tag);
      assert.strictEqual(x.B.T.TAB, { 'tab': 'dash', 'cmd-cls': 'asg', 'cmd-user': 'admin', 'nav': 'library' }[k], tag);
    });
  });
});
t('a kind of result added later asks too; the theme switch never does; a recording and a form are named together', () => {
  const x = pending(true, true, false); x.go({ act: 'cmd-something-new' }); assert.ok(x.B.asking()); x.B.cancel(); assert.ok(x.kept());
  x.go({ act: 'cmd-cls', cls: x.c }); assert.ok(/recording/.test(x.B.el('uiDlg').innerHTML) && /assignment you filled in is lost too/.test(x.B.el('uiDlg').innerHTML)); x.B.cancel();
  x.go({ act: 'theme' }); assert.strictEqual(x.B.asking(), ''); assert.ok(x.kept());
  assert.ok(/function cmdRun\(i\)\{var x=CMD&&CMD\.L\[i\];if\(!x\)return;cmdClose\(\);cmdPress\(x\.d\)\}/.test(html), 'every result goes through the one guarded press');
});
t('unsaved Writing marking: its box is open, so neither Ctrl K nor the long-press menu can start', () => {
  const B = app({ user: ADM }); const q = B.W.document.querySelector; B.W.document.querySelector = (s) => (/^\.modal/.test(s) ? {} : q(s)); assert.strictEqual(B.T.uxBusy(), true);
  assert.ok(html.includes('if(I.length&&!uxBusy())') && html.includes('if(CMD)return;if(SB.open)sbSet(false);if(uxBusy())return;') && html.includes("if(!row||uxBusy())return;"));
});

t('the long-press menu gives its button back as it was: aria-expanded kept, or none', () => {
  const B = app({ user: ADM });
  [['true'], ['false'], [null]].forEach(([was]) => {
    const a = was === null ? {} : { 'aria-expanded': was };
    const btn = { setAttribute: (k, v) => { a[k] = v; }, getAttribute: (k) => (k in a ? a[k] : null), removeAttribute: (k) => { delete a[k]; }, getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0 }), focus() {} };
    B.T.adMenuShow(btn, [['', 'Open', 0, null, () => {}]], 'Actions', ''); assert.strictEqual(a['aria-expanded'], 'true');
    B.T.adMenuClose(true); assert.strictEqual(a['aria-expanded'], was === null ? undefined : was);
  });
});
t('uxBusy: the feedback box and the phone sheets count too', () => {
  ['fbBox', 'mkSheet', 'rmSheet', 'vpop'].forEach((id) => {
    const B = app({ user: STU }); B.T.setNav({}, 'ranks'); assert.strictEqual(B.T.uxBusy(), false);
    const n = B.W.document.createElement('div'); n.id = id; B.W.document.body.appendChild(n); const g = B.W.document.getElementById;
    B.W.document.getElementById = (x) => (x === id ? n : g(x)); n.parentNode = null; assert.strictEqual(B.T.uxBusy(), true, id);
    n.hidden = true; assert.strictEqual(B.T.uxBusy(), false, id + ' hidden');
  });
});

(async () => {
  for (const [n, f] of T) { try { await f(); pass++; console.log('PASS ' + n); } catch (e) { fail++; console.log('FAIL ' + n + '\n  ' + (e && e.stack || e)); } }
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
