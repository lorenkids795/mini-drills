// Ten small transitions: hold to confirm, theme switch, upload bar, heart, shared loading shape, motion rules.
// Run: node tests/transitions.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
(async () => {
  // hold to confirm: too short = nothing, long enough = once, a plain press (screen reader) still works
  const src = html.slice(html.indexOf('var HOLD={'), html.indexOf('// Esc closes the box first'));
  const H = {}, timers = []; let clicks = 0;
  const msg = { textContent: '' };
  const cl = new Set(), btn = { disabled: false, classList: { add: (c) => cl.add(c), remove: (c) => cl.delete(c) }, contains: (x) => x === btn, closest: (q) => (q === '.btn.hold' ? btn : q === '.mbox' ? { querySelector: () => msg } : null), click: () => fire('click') };
  const document = { contains: () => true, addEventListener: (t, f) => { (H[t] = H[t] || []).push(f); } };
  const fire = (t, o) => { let stop = false, prevented = false; const e = Object.assign({ target: btn, preventDefault() { prevented = true; }, stopImmediatePropagation() { stop = true; } }, o); (H[t] || []).forEach((f) => { if (!stop) f(e); }); if (t === 'click' && !stop) clicks++; return prevented; };
  const lbl = new Function('document', '$', 'setTimeout', 'clearTimeout', src + ';return holdLbl')(document, () => msg, (f, ms) => { timers.push({ f, ms }); return timers.length; }, (i) => { if (timers[i - 1]) timers[i - 1].off = true; });
  const run = (ms) => timers.filter((t) => t.ms === ms && !t.off && !t.done).forEach((t) => { t.done = true; t.f(); });
  assert.strictEqual(lbl('Delete recording'), 'Hold to delete recording');
  fire('pointerdown', { button: 0 }); assert.ok(cl.has('on')); fire('pointerup'); fire('click'); run(900);
  assert.strictEqual(clicks, 0); assert.ok(/Keep holding/.test(msg.textContent) && !cl.has('on'));
  fire('pointerdown', { button: 0 }); run(900); fire('pointerup'); assert.strictEqual(clicks, 1);
  fire('click'); run(0); assert.strictEqual(clicks, 1, 'the release after a full hold does not press again');
  fire('click'); assert.strictEqual(clicks, 2, 'a press without a hold (assistive technology)');
  assert.ok(fire('keydown', { key: 'Enter' }), 'Enter does not press at once'); fire('keyup', { key: 'Enter' }); run(900); assert.strictEqual(clicks, 2);
  fire('keydown', { key: ' ' }); run(900); assert.strictEqual(clicks, 3); assert.ok(fire('keydown', { key: ' ', repeat: true }), 'the key still down does not press the next button'); fire('keyup', { key: ' ' });
  fire('pointerdown', { button: 0 }); btn.disabled = true; fire('pointerup'); btn.disabled = false; run(900); assert.strictEqual(clicks, 3);
  fire('pointerdown', { button: 0 }); fire('keydown', { key: 'Escape' }); run(900); fire('pointerup'); assert.strictEqual(clicks, 3, 'Esc cancels a hold');
  // cancelled by sliding off or leaving the window: a release much later still does nothing
  btn.getAttribute = () => null;
  for (const cancel of [() => fire('pointerout', { relatedTarget: null }), () => fire('keyup', { key: 'Tab' })]) {
    fire('pointerdown', { button: 0 }); cancel(); run(400); run(900); fire('pointerup'); fire('click'); run(0); assert.strictEqual(clicks, 3, 'released after a cancelled hold');
  }
  fire('keydown', { key: 'Enter' }); fire('keydown', { key: 'Escape' }); fire('keyup', { key: 'Enter' }); fire('click'); assert.strictEqual(clicks, 4, 'a cancelled key hold leaves no flag that eats the next press'); clicks = 3;
  // a longer hold (delete a class / category / lesson): 2 s, once; let go early, Esc = nothing
  btn.getAttribute = (k) => (k === 'data-hold' ? '2000' : null);
  fire('pointerdown', { button: 0 }); run(900); assert.strictEqual(clicks, 3, 'not yet at 0.9 s'); fire('pointerup'); fire('click'); run(2000); assert.strictEqual(clicks, 3, 'let go early');
  fire('pointerdown', { button: 0 }); fire('keydown', { key: 'Escape' }); run(2000); fire('pointerup'); assert.strictEqual(clicks, 3, 'Esc');
  fire('pointerdown', { button: 0 }); run(2000); fire('pointerup'); fire('click'); run(0); run(2000); assert.strictEqual(clicks, 4, 'once');
  // every confirmation is held: no typed word anywhere, the big ones for 2 s
  assert.ok(!/must:|uiIn|seaOk|Type (RESET|MOVE|RETIRE|DELETE)/.test(html));
  assert.strictEqual((html.match(/hold:2000[,}]/g) || []).length, 12, 'class, category, data, season, 3 x MOVE/RETIRE, kick, teacher, delete / edit an assigned exercise, delete an assignment');
  assert.ok(/data-act="ad-ok"'\+holdAttr\(m\.hold\)/.test(html) && /ok:'Unlink',danger:true,hold:true/.test(html));
  assert.ok(!/ok:'Save (class|password)'[^\n]*hold:/.test(html), 'forms are pressed, not held');
  assert.ok(/class="btn pri sm hold" data-act="pass-use"/.test(html) && /class="btn sm hold" data-act="bag-extgo"/.test(html) && /class="btn pri sm hold" data-act="bag-vipgo"/.test(html));
  assert.ok(!/ok:'(OK|Yes)',(danger|onOk)/.test(html), 'labels read after "Hold to"');
  // Error Notebook "delete all": held, with its own line for the reminder
  assert.ok(/class="btn bad hold" data-act="en-clear-go"[^>]*>Hold to delete all<\/button><\/div><p class="err holdmsg" aria-live="polite">/.test(html) && /querySelector\('#uiErr,#adMMsg,\.holdmsg'\)/.test(html));
  // reduced motion: the colour deepens over the hold time instead of a bar that is full at once
  assert.ok(/@media \(prefers-reduced-motion:reduce\)\{\.btn\.hold::before\{transform:none;background:transparent\}[^\n]*transition:background-color var\(--hold,\.9s\) linear!important/.test(html));
  // "Save these words": an empty heart before, a full one and "Saved ✓" once every word is a card
  const S = boot({ user: { name: 'An', email: 'an@x.com', role: 'student' }, hooks: 'saveCard:saveCard,saveAllHTML:saveAllHTML,saveAllDone:saveAllDone' });
  const words = ['alpha', 'beta'], sb = { disabled: false, innerHTML: '' };
  assert.ok(!/lqw|disabled/.test(S.T.saveAllHTML('ls-saveall', 'ls', words))); S.T.saveAllDone(sb, 'ls', words); assert.ok(!sb.disabled && !sb.innerHTML);
  words.forEach((w) => S.T.saveCard({ w, ipa: '', pos: '', en: 'x', vi: '', ex: '', syn: [], ant: [] }));
  S.T.saveAllDone(sb, 'ls', words); assert.ok(sb.disabled && /class="lqh on now"/.test(sb.innerHTML) && /Saved ✓/.test(sb.innerHTML));
  assert.ok(/ disabled>/.test(S.T.saveAllHTML('ls-saveall', 'ls', words)) && /class="lqw"/.test(S.T.saveAllHTML('ls-saveall', 'ls', words)));
  const B = boot({ user: { name: 'An', email: 'an@x.com', role: 'student' }, hooks: 'uiAsk:uiAsk,upBarHTML:upBarHTML,heartHTML:heartHTML,skHTML:skHTML,liveHTML:liveHTML,setThemeLbl:setThemeLbl' });
  let ok = 0; B.T.uiAsk({ title: 'Remove?', ok: 'Remove', danger: true, hold: true, onOk: () => { ok++; } });
  assert.ok(/class="btn bad hold"[^>]*>Hold to remove</.test(B.el('uiDlg').innerHTML)); B.ok(); assert.strictEqual(ok, 1);
  B.T.uiAsk({ title: 'Delete all of it?', ok: 'Delete class', danger: true, hold: 2000, onOk() {} });
  assert.ok(/class="btn bad hold"[^>]*data-hold="2000" style="--hold:2s">Hold to delete class</.test(B.el('uiDlg').innerHTML)); B.cancel();
  B.T.uiAsk({ title: 'Leave?', ok: 'Leave', danger: true, onOk() {} }); assert.ok(/class="btn bad hold"[^>]*>Hold to leave</.test(B.el('uiDlg').innerHTML)); B.cancel();
  B.T.uiAsk({ title: 'Submit?', ok: 'Submit', onOk() {} }); assert.ok(/class="btn pri hold"[^>]*>Hold to submit</.test(B.el('uiDlg').innerHTML)); B.cancel();
  B.T.uiAsk({ title: 'Class link', ok: 'OK' }); assert.ok(!/hold/i.test(B.el('uiDlg').innerHTML), 'information only'); B.cancel();
  // upload bar: real values for screen readers, the id is escaped
  const u = B.T.upBarHTML('a"|x1', 40); assert.ok(/role="progressbar"/.test(u) && /aria-valuenow="40"/.test(u) && /width:40%/.test(u) && !/data-up="a"\|/.test(u));
  assert.ok(!/class="lqw"/.test(B.T.heartHTML('a', false)) && /class="lqw"/.test(B.T.heartHTML('a', true)) && !/ now"/.test(B.T.heartHTML('a', true)));
  assert.ok(/id="themeBtn"[^>]*role="switch" aria-checked="false" aria-label="Dark mode"/.test(html));
  assert.ok(/ux-skel/.test(B.T.skHTML()) && !/<p class="(muted|saved|banner) ux-load"/.test(html), 'one loading shape everywhere');
  // every new keyframe lives inside "no-preference"; none is held after it ends
  assert.ok(/\n\s*@keyframes uxMorph\{|\}\s*@keyframes uxMorph\{/.test(html), 'uxMorph has no selector in front');
  assert.ok(/\.btn\.hold\{[^}]*background-image:none!important;/.test(html), 'the dark brand gradient of .btn.pri must not cover a hold button (ink text on it is 1.8:1)');
  const css = html.slice(html.indexOf('/* ---------- ten small transitions'), html.indexOf('</style>', html.indexOf('/* ---------- ten small transitions')));
  const at = css.indexOf('@media (prefers-reduced-motion:no-preference)'); assert.ok(at > 0 && !/@keyframes|animation:|transition:(?!none)/.test(css.slice(0, at)) && !/forwards|\bboth\b/.test(css));
  console.log('transitions: OK');
})().catch((e) => { console.error(e); process.exit(1); });
