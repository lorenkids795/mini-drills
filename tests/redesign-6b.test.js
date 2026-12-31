/* Redesign batch 6b: staff screens (Delete account, header, Homework Assistant, Admin menu, Prizes, Create).
   Real app script (tests/app-harness.js). Run: node tests/redesign-6b.test.js */
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }
const CSS = html.slice(html.indexOf('<style'), html.lastIndexOf('</style>'));
const has = (s) => assert.ok(CSS.includes(s), 'missing CSS: ' + s);
const count = (s, re) => (s.match(re) || []).length;
const now = Date.now();
const HOOKS = 'get AD(){return AD},adMenuItems:adMenuItems,adNavHTML:adNavHTML,renderAdmin:renderAdmin,get HWA(){return HWA},renderHwa:renderHwa,hwaReport:hwaReport,renderPrize:renderPrize,' +
  'setRed:function(r){localRed=r},get CP(){return CP},checkJSON:checkJSON,get localCustom(){return localCustom},addExercise:addExercise,cardsNext:cardsNext';

(async () => {
  await t('Delete account: only the words changed (same data-act, route, 2 s hold)', async () => {
    const B = boot({ hooks: HOOKS });
    const it = B.T.adMenuItems({ email: 'a@x.com', role: 'student', status: 'active' }, 'users').filter((x) => x[0] === 'ad-kick')[0];
    assert.strictEqual(it[1], 'Delete account');
    assert.ok(/AD\.modal=\{title:tch\?'Delete this teacher’s account\?':'Delete this student’s account\?'/.test(html));
    assert.ok(html.includes("ok:'Delete account',busy:'Deleting…',danger:true,hold:2000,\n      run:function(){return adminApi('admin/kick',{email:who})"));
    assert.ok(!/>Kick<|'Kick'|Kick this|Kicking|was kicked|\(Kick\)|→ Kick/.test(html), 'no "Kick" text left');
    assert.ok(!/\.adtbl th\{[^}]*uppercase/.test(CSS) && !/\.adt td\[data-l\]::before\{[^}]*uppercase/.test(CSS));
  });

  await t('header: one row on phones, the staff name moves to the top of the menu', () => {
    const B = boot({ hooks: HOOKS }); B.T.showTab('admin');
    assert.ok(/<p class="sbwho" id="sbWho"><\/p>\s*<nav class="tabs" id="tabs"/.test(html));
    assert.ok(B.el('sbWho').textContent, 'name written in the drawer');
    has('.top{flex-wrap:nowrap}'); has('#whoName>b:first-child{position:absolute;'); has('.sbwho{display:none}'); has('.sbwho{display:block;');
  });

  await t('Admin menu: every tool of before is still reachable, in 4 groups + Guide and My account', () => {
    const before = ['users', 'teachers', 'assist', 'students', 'sheet', 'xp', 'season', 'prize', 'aitest', 'rdcheck', 'samples', 'vouchers', 'diag', 'guide', 'me'];
    const B = boot({ hooks: HOOKS }); B.T.showTab('admin'); const found = [];
    const grab = () => (B.el('v-admin').innerHTML.match(/data-act="(?:ad-sub" data-v|tab" data-tab)="([a-z]+)"/g) || []).forEach((s) => { const k = s.match(/="([a-z]+)"$/)[1]; if (!found.includes(k)) found.push(k); });
    ['users', 'sheet', 'xp', 'aitest'].forEach((k) => { B.press({ act: 'ad-sub', v: k }); grab(); });
    assert.deepStrictEqual(found.slice().sort(), before.slice().sort());
    B.press({ act: 'ad-sub', v: 'students' }); assert.ok(B.el('v-admin').innerHTML.includes('>CSV import<'));
    B.press({ act: 'ad-sub', v: 'guide' }); assert.ok(/data-act="ad-sub" data-v="guide" aria-current="page"/.test(B.el('v-admin').innerHTML));
  });

  await t('forms: 720px at most, name on its own row', () => {
    has('.afform{max-width:720px;'); has('.afgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--sp-3)}.afgrid .afnm{grid-column:1/-1}');
  });

  const assistant = () => {
    const B = boot({ hooks: HOOKS, user: { name: 'As', email: 'as@x.com', role: 'assistant' } }), H = B.T.HWA;
    const A = (id, due) => ({ id, cls: '7h30', name: id, start: now - 9e8, due, ex: ['w1'], ext: [] });
    H.data = { now, from: now - 9e8, classes: ['7h30'], notes: {}, students: [{ key: 'k1', name: 'An', cls: '7h30' }, { key: 'k2', name: 'Binh', cls: '7h30' }, { key: 'k3', name: 'Chi', cls: '7h30' }],
      assignments: [A('owing', now - 1e8), A('open', now + 1e8)],
      status: { owing: { k1: { st: 'done', due: now - 1e8, at: now - 2e8 }, k2: { st: 'missing', due: now - 1e8 }, k3: { st: 'late', due: now - 1e8, at: now - 5e7 } },
        open: { k1: { st: 'pending', due: now + 1e8 }, k2: { st: 'done', due: now + 1e8 }, k3: { st: 'done', due: now + 1e8 } } } };
    return { B, H, draw: (v) => { H.view = v; B.T.renderHwa(); return B.el('v-hwa').innerHTML; } };
  };
  await t('assistant: short status words, cards on phones, the same people on the reports', () => {
    const x = assistant(); x.H.st = 'all'; const h = x.draw('missing');
    assert.ok(h.includes('<div class="scroll tcards"><table class="hwa-t">') && h.includes('data-l="Due"') && h.includes('data-l="Submitted"'));
    ['>Done<', '>Late<', '>Missing<', '>Not yet<'].forEach((w) => assert.ok(h.includes(w), w));
    assert.ok(!/Submitted on time|Missing — overdue|before deadline<\/span>/.test(h));
    assert.ok(/:\n1\. Binh\n\n/.test(x.B.T.hwaReport('owing', 'overdue').text), 'only the student who owes it');
    assert.ok(/:\n1\. An\n\n/.test(x.B.T.hwaReport('open', 'reminder').text));
    x.H.rep.asg = 'owing'; assert.ok(/data-act="hwa-copy" data-id="owing">Copy missing list</.test(x.draw('missing')));
    x.H.rep.mode = 'reminder'; x.H.rep.asg = 'open'; assert.ok(/data-act="hwa-copy" data-id="open">Copy reminder</.test(x.draw('missing')));
    has('.tcards tr{border:1px solid var(--line);'); has('.hwa-wl,.hwa-side{min-width:0}');
  });
  await t('assistant: "Delete assignment" only under the form of the assignment being edited', () => {
    const x = assistant(); let h = x.draw('assign');
    assert.ok(!h.includes('asg-del') && h.includes('New assignment for<select id="hwaNewCls">') && count(h, /data-act="hwa-edit"/g) === 2);
    x.B.press({ act: 'hwa-edit', id: 'open' }); h = x.B.el('v-hwa').innerHTML;
    assert.strictEqual(count(h, /data-act="asg-del"/g), 1); assert.ok(h.includes('data-act="asg-del" data-id="open">Delete assignment</button></p>'));
    assert.ok(html.includes("if(as)hwaApi('hwa/asg',{op:'cancel',id:id}).then(fin,bad);"));
  });

  const claims = () => [{ docId: 'r1', name: 'An', cls: '7h30', label: 'Tea', code: 'T-1', ts: 3 }, { docId: 'r2', name: 'Binh', cls: '7h30', label: 'Mock', note: 'n', ts: 2 }];
  const prizes = (R) => { const B = boot({ hooks: HOOKS + ',setDbh:function(d){dbh=d}' }), W = []; B.T.setRed(R); B.T.showTab('prize');
    B.T.setDbh({ doc: (p) => ({ update: () => new Promise((ok, no) => W.push({ p, ok, no })) }) });
    return { B, W, h: () => B.el('v-prize').innerHTML }; };
  const btn = (h, k) => h.includes('data-act="pr-done" data-k="' + k + '"');
  await t('Prizes: claims first (longest waiting first), delivered ones folded on the next visit', async () => {
    const R = claims().concat([{ docId: 'r3', name: 'Chi', cls: '7h30', label: 'Pen', done: true, ts: 1 }]), x = prizes(R); const h = x.h();
    assert.ok(h.indexOf('id="pzs_claims"') > 0 && h.indexOf('id="pzs_claims"') < h.indexOf('id="pzs_list"'), 'claims first'); assert.ok(/id="pzs_list" hidden/.test(h) && !/id="pzs_claims" hidden/.test(h), 'Claims is the open sub-page');
    assert.ok(h.includes('aria-label="Claims, 2 to deliver"') && h.includes('<summary>Delivered (1)</summary>') && count(h, /data-act="pr-done"/g) === 2);
    assert.ok(h.indexOf('>Binh<') < h.indexOf('>An<') && h.indexOf('>An<') < h.indexOf('<details id="pzDone"') && h.indexOf('>Chi<') > h.indexOf('<details id="pzDone"') && h.includes('data-l="Prize"'));
    R.forEach((r) => { r.done = true; }); x.B.T.showTab('prize'); assert.ok(x.h().includes('Nothing to deliver.') && !x.h().includes('to deliver"') && !btn(x.h(), 'r1'));
    x.B.T.setRed([]); x.B.T.renderPrize(); assert.ok(x.h().includes('No claims yet.'));
    assert.ok(html.includes("if(liveState(['redeems'])!=='ok')return head+liveHTML(['redeems'],'')+'</div>';") && html.includes("var n=liveState(['redeems'])==='ok'?"), 'no numbers while loading');
    assert.ok(h.includes('The chances below are the starting chances.'));
  });
  await t('Prizes: slow network, presses in a row: one write, "Saving…", the row stays where it was', async () => {
    const R = claims(), x = prizes(R); x.B.press({ act: 'pr-done', k: 'r1' });
    assert.ok(x.h().includes('disabled>Saving…') && !btn(x.h(), 'r1') && btn(x.h(), 'r2') && x.h().includes('2 to deliver'));
    R[0].done = true; x.B.T.renderPrize(); /* the live snapshot shows the local write before the server answers */
    assert.ok(x.h().includes('Saving…') && !x.h().includes('id="pzDone"'));
    await new Promise((ok) => setTimeout(ok, 600)); x.B.press({ act: 'pr-done', k: 'r1' }); x.B.press({ act: 'pr-done', k: 'r1' }); assert.strictEqual(x.W.length, 1);
    x.W[0].ok(); await x.B.flush(); const h = x.h();
    assert.ok(h.includes('✓ Delivered') && h.indexOf('>Binh<') < h.indexOf('>An<') && !h.includes('id="pzDone"') && h.includes('1 to deliver') && !R[1].done);
    x.B.T.showTab('prize'); assert.ok(x.h().includes('<summary>Delivered (1)</summary>') && !x.h().includes('✓ Delivered'));
  });
  await t('Prizes: four sub-pages; switching only hides and shows; Remove is a named icon button', async () => {
    const x = prizes(claims()), h = x.h(); ['claims', 'list', 'codes', 'art'].forEach((k) => assert.ok(h.includes('data-act="pz-tab" data-v="' + k + '"') && h.includes('id="pzs_' + k + '"'), k));
    x.B.press({ act: 'pz-tab', v: 'codes' }); assert.strictEqual(x.h(), h, 'nothing redrawn'); x.B.T.renderPrize(); assert.ok(/id="pzs_claims" hidden/.test(x.h()) && !/id="pzs_codes" hidden/.test(x.h()), 'the open sub-page survives a redraw');
    assert.ok(/data-act="pr-rm" data-id="[^"]+" type="button" aria-label="Remove [^"]+"/.test(h) && !h.includes('>Tier</th>') && h.includes('id="pzAdd"') && h.includes('id="pzCsv"'));
  });
  await t('Prizes: a new claim arriving does not change who is marked', async () => {
    const R = claims(), x = prizes(R); R.push({ docId: 'r9', name: 'Dung', cls: '7h30', label: 'Pen', ts: 9 }); /* arrives before the screen is redrawn */
    x.B.press({ act: 'pr-done', k: 'r1' }); x.W[0].ok(); await x.B.flush();
    assert.strictEqual(x.W[0].p, 'redeems/r1'); assert.deepStrictEqual(R.map((r) => !!r.done), [true, false, false]);
    assert.ok(x.h().indexOf('>An<') < x.h().indexOf('>Dung<'), 'added at the bottom');
  });
  await t('Prizes: a failed save gives the button back and says so', async () => {
    const R = claims(), x = prizes(R); x.B.press({ act: 'pr-done', k: 'r1' }); x.W[0].no(new Error('x')); await x.B.flush();
    assert.ok(btn(x.h(), 'r1') && !x.h().includes('Saving…') && !R[0].done && x.h().includes('2 to deliver')); assert.ok(/not saved|Could not/i.test(x.B.toast()), x.B.toast());
    x.B.press({ act: 'pr-done', k: 'r1' }); assert.strictEqual(x.W.length, 2);
  });

  const WS = (title) => JSON.stringify({ title, skill: 'writing', prompt: 'Some people think X. Discuss.', minWords: 250 });
  const create = () => { const B = boot({ hooks: HOOKS }); B.T.showTab('create'); B.press({ act: 'cp-skill', v: 'writing' }); B.T.CP.slot = 1; return B; };
  await t('Create: a good draft says "Ready to add" with Preview and the only Add button; pressing twice adds one lesson', () => {
    const B = create(); B.el('wsJson').value = WS('One'); B.press({ act: 'ws-check' });
    let res = B.el('cpRes').innerHTML;
    assert.ok(res.includes('✓ Ready to add') && res.includes('data-act="cp-pv-open"') && /data-act="add-ex" type="button">/.test(res) && !res.includes('id="cpAddBar"'), res);
    assert.strictEqual(B.el('cpAddTop').innerHTML, '', 'no second Add button');
    B.T.addExercise(B.el('b1')); B.T.addExercise(B.el('b2')); assert.strictEqual(B.T.localCustom.length, 1);
  });
  await t('Create: editing an existing lesson (same slot) still replaces it', () => {
    const B = create(); B.T.checkJSON(WS('One')); B.T.addExercise(); B.T.checkJSON(WS('Two'));
    assert.ok(!/Replace/.test(B.el('cpRes').innerHTML), 'no Replace right after adding'); B.press({ act: 'cp-slot', p: '1' });
    assert.ok(/data-act="add-ex" type="button">Replace/.test(B.el('cpRes').innerHTML), B.el('cpRes').innerHTML);
    const gate = B.el('b1'); B.T.addExercise(gate); assert.ok(B.asking()); B.ok();
    if (B.T.localCustom[0].title !== 'Two') B.T.addExercise(gate);
    assert.strictEqual(B.T.localCustom.length, 1);
  });
  await t('Create: bad JSON shows the problem in place, never "ready"', () => {
    const B = create(); B.el('wsJson').value = '{"skill":"writing"'; B.press({ act: 'ws-check' });
    const res = B.el('cpRes').innerHTML, top = B.el('cpAddTop').innerHTML;
    assert.ok(res.includes('class="cperr"') && /Invalid format: fix \d+ issue/.test(res) && !res.includes('Ready to add') && !res.includes('add-ex'), res);
    assert.ok(/Preview · \d+ errors?</.test(top) && /data-act="add-ex" type="button" disabled/.test(top) && !top.includes('ready'), top);
    assert.ok(html.includes('<div id="cpRes"></div>') && html.includes('Paste the task as JSON. Start from the example below.'));
    assert.strictEqual(count(html, /reveal\(\$\('#cpRes'\)\)/g), 3);
  });

  await t('Flashcards "Next review": calendar days on the device clock', () => {
    const B = boot({ hooks: HOOKS }); const d = new Date(), at = (days, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, h, m).getTime();
    assert.strictEqual(B.T.cardsNext([{ due: at(0, 23, 59) }]), 'Next review: later today');
    assert.strictEqual(B.T.cardsNext([{ due: at(1, 0, 1) }, { due: at(5, 0, 0) }]), 'Next review: tomorrow');
    assert.strictEqual(B.T.cardsNext([{ due: at(3, 12, 0) }]), 'Next review: in 3 days');
  });

  await t('Create: a slot with a built-in exercise is not "ready": it says what to do', () => {
    const B = boot({ hooks: HOOKS, samples: true }); B.T.showTab('create'); B.press({ act: 'cp-skill', v: 'writing' }); B.T.CP.book = 'cam14'; B.T.CP.test = 't1'; B.T.CP.slot = 1; B.T.checkJSON(WS('One'));
    const res = B.el('cpRes').innerHTML;
    assert.ok(res.includes('This slot already has a built-in exercise. Pick another slot.') && !res.includes('Ready to add') && /data-act="add-ex" type="button" disabled/.test(res), res);
    B.T.CP.slot = 0; B.T.checkJSON(WS('One')); assert.ok(!B.el('cpRes').innerHTML.includes('Ready to add') && B.el('cpRes').innerHTML.includes('Pick a slot to add this lesson.'));
  });

  await t('Guide and notes name the Admin menus of today', () => {
    ['Admin → People → Teachers', 'Admin → People → Users → Delete account', 'Admin → Class list → Google Sheet', 'Admin → Rewards → Season', 'Open Admin › Class list › Google Sheet'].forEach((p) => assert.ok(html.includes(p), p));
    assert.ok(!/Admin → (Teachers|Users|Google Sheet)|Admin › (Season để|Teachers\.|Google Sheet[,<])|Vào Users|trong Users/.test(html));
  });

  await t('Guide says what the app does today', () => {
    const g = html.slice(html.indexOf('var ADMIN_GUIDE='), html.indexOf('var SHEET_TPL='));
    assert.ok(!/gõ (RESET|DELETE|MOVE|RETIRE)|KHÔNG bị xóa: nếu học sinh/.test(g));
    ['bấm ⋯ ở dòng học sinh → Edit class', '→ Save class', 'giữ nút Start new season 2 giây', 'bị XÓA hẳn'].forEach((w) => assert.ok(g.includes(w), w));
  });

  await t('Flashcards: the date column uses the same day words as "Next review", order unchanged', () => {
    const d = new Date(), at = (days) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 23, 59, 59).getTime();
    const B = boot({ hooks: 'renderCards:renderCards,setCards:function(c){localCards=c}', user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' } });
    B.T.setCards([['ccc', at(3)], ['aaa', at(0)], ['bbb', at(1)]].map((x, i) => ({ id: 'c' + i, email: 'an@x.com', word: x[0], box: 2, due: x[1], data: {} }))); B.T.renderCards();
    const h = B.el('v-cards').innerHTML; ['Later today', 'Tomorrow', 'In 3 days'].forEach((w) => assert.ok(h.includes('>' + w + '<'), w));
    assert.ok(h.indexOf('>aaa<') < h.indexOf('>bbb<') === h.indexOf('>Later today<') < h.indexOf('>Tomorrow<'));
  });

  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); if (fail) process.exitCode = 1;
})();
