// Admin > Maintenance > Diagnostics: the read-only "Check record IDs" button (POST /api/admin/idcheck).
// Real app script in tests/app-harness.js with a fake server. Run: node tests/idcheck-ui.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' -> ' + e.message); } }

const none = { ok: true, complete: true, problems: 0, profiles: { scanned: 5, bad: 0, sample: [] }, hwdone: { scanned: 7, bad: 0, sample: [] }, dupes: { scanned: 9, count: 0, sample: [] } };
function start(status, body) {
  const B = boot({ hooks: 'get AD(){return AD},renderAdmin:renderAdmin' });
  B.W.MD_ENV = { env: 'production', ok: true, problems: [] };
  B.W.reply = () => ({ status, body });
  B.T.AD.sub = 'diag'; B.T.renderAdmin();
  return B;
}
const view = (B) => B.el('v-admin').innerHTML;
const check = async (B) => { B.press({ act: 'ad-idc' }); await B.flush(); return view(B); };

(async () => {
  await t('the button is there; while running it is off and says Checking…; one request with an empty body', async () => {
    const B = start(200, none); assert.ok(/data-act="ad-idc">Check record IDs</.test(view(B)));
    B.press({ act: 'ad-idc' }); assert.ok(/data-act="ad-idc" disabled/.test(view(B)) && /role="status">Checking…/.test(view(B)), view(B));
    B.press({ act: 'ad-idc' }); await B.flush();
    const k = B.W.calls.filter((c) => c.url === '/api/admin/idcheck'); assert.strictEqual(k.length, 1); assert.strictEqual(k[0].opt.body, '{}');
  });
  await t('no problems', async () => {
    const h = await check(start(200, none)); assert.ok(/No problems found\./.test(h) && /Checked 5 profiles, 7 homework records, 9 class-list rows\./.test(h) && !/incomplete/.test(h), h);
  });
  await t('incomplete result never says "no problems"', async () => {
    const h = await check(start(200, Object.assign({}, none, { complete: false }))); assert.ok(/The check is incomplete/.test(h) && !/No problems found/.test(h), h);
  });
  await t('problems: the three lists, escaped, with no fix or delete button', async () => {
    const h = await check(start(200, Object.assign({}, none, { problems: 25,
      profiles: { scanned: 5, bad: 23, sample: [{ id: '<img src=x>', email: 'a@x.com', expected: '' }] },
      hwdone: { scanned: 7, bad: 1, sample: [{ id: 'h1', email: 'b@x.com', asgId: '<b>a1</b>', expected: 'b-x-com_a1' }] },
      dupes: { scanned: 9, count: 1, sample: [{ slug: 'a-b-x-com', emails: ['a.b@x.com', '"<i>@x.com'] }] } })));
    assert.ok(/25 problems found\./.test(h) && /XP profiles under the wrong id: 23<\/b> \(first 1 shown\)/.test(h) && /b-x-com_a1/.test(h) && /a-b-x-com/.test(h), h);
    assert.ok(h.indexOf('&lt;img src=x&gt;') > 0 && h.indexOf('<img src=x>') < 0 && h.indexOf('<b>a1</b>') < 0 && h.indexOf('<i>@x.com') < 0, 'escaped');
    assert.strictEqual((h.match(/data-act="ad-idc[^"]*"/g) || []).length, 1);
  });
  await t('error: the server sentence is shown and the button works again', async () => {
    const h = await check(start(502, { error: 'Could not read <the> records.' }));
    assert.ok(/role="alert">Could not read &lt;the&gt; records\./.test(h) && /data-act="ad-idc">/.test(h) && !/No problems/.test(h), h);
  });
  console.log('---- ' + pass + '/' + (pass + fail) + ' passed'); process.exit(fail ? 1 : 0);
})();
