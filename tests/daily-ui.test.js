// Daily practice fills the screen: every task type draws a balanced .dyq pane, question word large, step bars, Next in a reserved row; text is escaped.
// Run: node tests/daily-ui.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
const B = boot({ demo: true, rand: 5, hooks: 'dyQHTML:dyQHTML,DKS:DKS,open:function(ty){TAB="library";NAV={daily:ty};DY=null;renderLib()},get DY(){return DY}', user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' } });
const page = () => B.el('libBody').innerHTML, bal = (h, m) => assert.strictEqual((h.match(/<div/g) || []).length, (h.match(/<\/div>/g) || []).length, m + ': every div closed');
const good = (m) => { const h = page(); bal(h, m); assert.ok(/class="pane single dyq" style="--ex:var\(--sk-[lrwspy]\)"/.test(h) && h.includes('class="dybd"') && !/undefined|NaN/.test(h), m); return h; };
B.T.DKS.forEach((ty) => { B.T.open(ty); good(ty); });
B.T.open('syn'); const n = B.T.DY.items.length; assert.strictEqual(n, 4);
for (let i = 0; i < n; i++) {
  let h = good('syn question ' + i); assert.ok(h.includes('<span>' + (i + 1) + ' / 4</span>') && (h.match(/<i aria-hidden="true"/g) || []).length === 4);
  assert.ok(/<p class="dyqt">Choose the word closest in meaning to <b>[a-z -]+<\/b><\/p>/.test(h)); assert.ok(h.includes('<div class="dyft"></div>'), 'room for Next is kept');
  B.press({ act: 'dpick', k: String(i % 2 ? B.T.DY.items[i].ans : (B.T.DY.items[i].ans + 1) % B.T.DY.items[i].opts.length) });
  h = good('syn answer ' + i); assert.ok(/class="opt good"/.test(h) && /data-act="dnext"/.test(h) && h.includes('class="' + (i % 2 ? 'ok' : 'no') + '"')); B.press({ act: 'dnext' });
}
assert.ok(/<b>2\/4<\/b>/.test(good('end')) && !/dyst/.test(page()));
['dict', 'dcl'].forEach((ty) => { B.T.open(ty); B.press({ act: ty === 'dict' ? 'dy-dcheck' : 'dy-gcheck' }); assert.ok(/data-act="dy-fin"/.test(good(ty + ' checked'))); B.press({ act: 'dy-fin' }); good(ty + ' end'); });
assert.strictEqual(B.T.dyQHTML('What does "<b>x" mean?'), '<p class="dyqt">What does <b>&lt;b&gt;x</b> mean?</p>'); assert.strictEqual(B.T.dyQHTML('a < b'), '<p class="dyqt">a &lt; b</p>');
// only min-heights in the fill rules: long content is never cut
const css = html.slice(html.indexOf('/* ---------- Fill the screen'), html.indexOf('/* Dark theme: a little colour')); assert.ok(css.length > 1000 && !/[;{](max-height|overflow:hidden)/.test(css) && /\.cpPvBody \.pane\{min-height:0\}/.test(css));
console.log('daily-ui: OK');
