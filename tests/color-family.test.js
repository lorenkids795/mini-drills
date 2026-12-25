// Colour family --sk-*: declared for light + dark media + dark theme, every sidebar tab has an icon, labels unchanged.
// Run: node tests/color-family.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
['l', 'r', 'w', 's', 'p', 'y'].forEach((k) => assert.strictEqual((html.match(new RegExp('--sk-' + k + ':#[0-9a-f]{6}', 'g')) || []).length, 3, '--sk-' + k + ' in 3 places'));
const HOOKS = 'tabsFor:tabsFor,tabsDraw:tabsDraw,hwCardHTML:hwCardHTML,dicoHTML:dicoHTML';
[{ role: 'student' }, { role: 'teacher' }, { role: 'teacher', adm: true }, { role: 'assistant' }].forEach((r) => {
  const B = boot({ hooks: HOOKS, user: Object.assign({ name: 'An', email: 'an@x.com', cls: '7h30' }, r) }), L = B.T.tabsFor();
  B.T.tabsDraw(L[0][0]); const h = B.el('tabs').innerHTML;
  assert.strictEqual((h.match(/data-tab="[^"]+" style="--c:var\(--sk-[lrwspy]\)" aria-selected="(true|false)"><span class="tbi" aria-hidden="true"/g) || []).length, L.length, JSON.stringify(r) + ': one icon per tab');
  L.forEach((x) => assert.ok(h.includes('<span>' + x[1] + '</span></button>'), x[1]));
  assert.ok(!/undefined|NaN/.test(h));
  assert.ok(/--sk-s/.test(B.T.dicoHTML('mic')) && !/--c/.test(B.T.dicoHTML('check')), 'a finished task stays green');
});
assert.ok(!/--nav-mark/.test(html));
console.log('color-family: OK');
