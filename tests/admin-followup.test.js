// Admin follow-up: passwords shown once are gone after leaving Admin; counts from the server are drawn as numbers.
// Real app code (tests/app-harness.js). Run: node tests/admin-followup.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let pass = 0, fail = 0; const out = [];
function t(name, fn) { try { fn(); pass++; out.push('PASS ' + name); } catch (e) { fail++; out.push('FAIL ' + name + ' -> ' + e.message); } }
const HOOKS = 'get AD(){return AD},renderAdmin:renderAdmin,showTab:showTab,adMade:adMade,get VCH(){return VCH},get STGS(){return STGS}';
const SECRET = 'Pw-once-7Qx';
const open = (sub) => { const B = boot({ hooks: HOOKS }); const AD = B.T.AD; AD.sub = sub; AD.locked = false; AD.ver = 'x'; AD.users = []; B.T.showTab('admin'); return B; };

t('new account password: on the page while Admin is open, gone from the page and the state after leaving', () => {
  const B = open('teachers'); B.T.adMade('new@x.com', SECRET); B.T.renderAdmin();
  assert.ok(B.el('v-admin').innerHTML.includes('value="' + SECRET + '"') && B.el('v-admin').innerHTML.includes('data-act="ad-copy"'));
  const box = B.el('adMade'); box.innerHTML = SECRET; B.el('adTcName').value = 'Half typed'; B.T.STGS.acc = [{ email: 'a@example.test', password: SECRET }];
  B.T.showTab('dash');
  assert.strictEqual(box.innerHTML, ''); assert.strictEqual(B.T.AD.made, null); assert.strictEqual(B.T.STGS.acc, null);
  assert.strictEqual(B.el('adTcName').value, 'Half typed', 'other forms are not touched');
  B.T.showTab('admin'); assert.ok(!B.el('v-admin').innerHTML.includes(SECRET));
});
t('an account that finishes after Admin was left keeps no password', () => {
  const B = open('teachers'); B.T.showTab('dash'); B.T.adMade('late@x.com', SECRET); assert.strictEqual(B.T.AD.made, null);
});
t('counts from the server are numbers in the page', () => {
  const B = open('diag'), bad = '<img src=x onerror=1>';
  B.T.AD.orph = { scanned: bad, truncated: false, orphans: [] }; B.T.renderAdmin();
  assert.ok(!B.el('v-admin').innerHTML.includes(bad) && B.el('v-admin').innerHTML.includes('0 results checked'));
  B.T.VCH.rows = [{ email: 'a@x.com', items: bad }]; B.T.AD.sub = 'vouchers'; B.T.renderAdmin();
  assert.ok(!B.el('v-admin').innerHTML.includes(bad) && B.el('v-admin').innerHTML.includes('<td class="mono">0</td>'));
});
out.forEach((l) => console.log(l)); console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
