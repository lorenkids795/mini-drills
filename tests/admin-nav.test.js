// Admin navigation: four group tabs and the pages of the open group; the current page is marked; every page reachable.
// Plus: admin/assistants is routed on the server, and a 404 from an older server names the versions. Real app + server code.
// Run: node tests/admin-nav.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { boot, ROOT } = require('./app-harness.js');
let pass = 0, fail = 0; const out = [];
function t(name, fn) { try { fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const HOOKS = 'get AD(){return AD},renderAdmin:renderAdmin,adNavHTML:adNavHTML,AD_NAV:AD_NAV';
const SUBS = [['guide', 'Guide'], ['users', 'Users'], ['teachers', 'Teachers'], ['students', 'CSV import'], ['sheet', 'Google Sheet'], ['xp', 'XP'], ['season', 'Season'], ['aitest', 'AI test'], ['rdcheck', 'Reading check'], ['samples', 'Library samples'], ['vouchers', 'Voucher check'], ['assist', 'Assistants'], ['me', 'My account']];
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const GROUPS = [['People', ['users', 'teachers', 'assist']], ['Class list', ['sheet', 'students']], ['Rewards', ['xp', 'season', '*prize']], ['Maintenance', ['aitest', 'rdcheck', 'samples', 'vouchers']]];
t('four group tabs; the pages of the open group in a segmented row; every page reachable', () => {
  const B = boot({ hooks: HOOKS });
  GROUPS.forEach(([name, pages]) => {
    B.T.AD.sub = pages[0]; const h = B.T.adNavHTML(SUBS);
    assert.strictEqual((h.match(/role="tab" /g) || []).length, 4);
    assert.ok(h.includes('aria-selected="true" data-act="ad-sub" data-v="' + pages[0] + '">' + name + '</button>'), name);
    pages.forEach((k) => assert.ok(h.includes(k === '*prize' ? 'data-act="tab" data-tab="prize" aria-pressed="false">Prizes<' : 'data-act="ad-sub" data-v="' + k + '" aria-pressed='), k));
  });
});
t('the current page is marked: its group tab and its button; Guide and My account sit in the page head', () => {
  const B = boot({ hooks: HOOKS }); B.T.AD.sub = 'assist'; let h = B.T.adNavHTML(SUBS);
  assert.ok(/data-v="assist" aria-pressed="true">Assistants</.test(h) && (h.match(/aria-pressed="true"/g) || []).length === 1);
  assert.strictEqual((h.match(/aria-selected="true"/g) || []).length, 1);
  B.T.AD.sub = 'guide'; B.T.renderAdmin(); h = B.el('v-admin').innerHTML;
  assert.ok(/<h1>Admin<\/h1><span class="meta"><button type="button" class="btn sm" data-act="ad-sub" data-v="guide" aria-current="page">Guide</.test(h) && /data-v="me">My account</.test(h));
  assert.ok(!/class="seg adsubs"/.test(h) && !/aria-selected="true"/.test(h));
});
t('a group tab returns to the page last viewed there; the page is remembered for reload', () => {
  const B = boot({ hooks: HOOKS });
  B.press({ act: 'ad-sub', v: 'teachers' }); assert.strictEqual(B.T.AD.sub, 'teachers'); assert.strictEqual(B.W.localStorage.getItem('md-adsub'), 'teachers');
  B.press({ act: 'ad-sub', v: 'xp' });
  assert.ok(/data-act="ad-sub" data-v="teachers">People</.test(B.el('v-admin').innerHTML));
  assert.ok(/var AD=\{sub:\(function\(\)\{var v='';try\{v=localStorage\.getItem\('md-adsub'\)/.test(html), 'restored on reload (only known pages)');
});
t('the old drop-down menus are gone', () => { assert.ok(!/ad-nav|adng|\.adnav/.test(html)); });
t('server: admin/assistants is routed behind the admin key (add / list / set / remove); the app shows both versions on a 404', () => {
  const srv = fs.readFileSync(path.join(ROOT, 'functions', 'api', '[[path]].js'), 'utf8');
  const i = srv.indexOf("if (route.indexOf('admin/') === 0) {"), j = srv.indexOf("if (route === 'admin/assistants') return await adminAssistants(env, body);");
  assert.ok(i > 0 && j > i && srv.slice(i, j).includes('adminKeyOk'), 'inside the admin-key block');
  ["op === 'list'", "op === 'add'", "op === 'set'", "op === 'remove'"].forEach((o) => assert.ok(srv.includes(o), o));
  assert.ok(/This email is already a Homework Assistant\.', 409/.test(srv), 'a retry never makes a second account');
  assert.ok(/The site runs server '\+\(AD\.ver\|\|'\(older, no version number\)'\)\+' and app '\+APP_VERSION/.test(html));
});

out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); if (fail) process.exitCode = 1;
