// Reload while signed in: loading screen from the first paint, never the sign-in page. Sign out is apart from the tabs.
// Run: node tests/boot-loading.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = /<section id="v-login">\s*<script>([\s\S]*?)<\/script>/.exec(html); assert.ok(m, 'the script is the first thing inside #v-login');
function run(store) {
  const root = {}, login = {}, el = (o) => ({ setAttribute: (k, v) => { o[k] = v; } });
  const ls = store ? { getItem: (k) => (k in store ? store[k] : null) } : { getItem: () => { throw new Error('blocked'); } };
  new Function('localStorage', 'document', m[1])(ls, { documentElement: el(root), getElementById: () => el(login) });
  return { root, login };
}
let x = run({ 'md-email': 'an@x.com', 'md-theme': 'dark' }); assert.deepStrictEqual(x, { root: { 'data-theme': 'dark' }, login: { 'data-wait': '' } });
x = run({}); assert.deepStrictEqual(x, { root: {}, login: {} }, 'nobody signed in: the sign-in page');
assert.ok(/else if\(LIVE\.roster===1&&!signIn\(lsGet\('md-email'\)\)\)/.test(html), 'an email that left the class list is never stuck on Loading');
run(null); // storage blocked: no crash
assert.ok(/#v-login\[data-wait\]\{position:fixed;inset:0/.test(html) && /#v-login\[data-wait\] \.lgart,/.test(html));
assert.ok(/body\.nav-on\.sb-wide \.sbout\{display:none\}/.test(html) && /id="logoutBtn"/.test(html));
console.log('boot-loading: OK');
