// Wide screens: Home in two columns, Writing with the task beside the answer; the HTML stays balanced.
// Run: node tests/wide-layout.test.js
'use strict';
const assert = require('assert');
const { boot, html } = require('./app-harness.js');
const HOOKS = 'renderLib:renderLib,EXOF:exOf,renderWriting:renderWriting,renderSubmittedWriting:renderSubmittedWriting,t1On:t1On,NAV:function(x){NAV.ex=x},setAsg:function(a){localAsg=a}';
const balanced = (h, m) => assert.strictEqual((h.match(/<div\b/g) || []).length, (h.match(/<\/div>/g) || []).length, m + ': div tags balanced');
const B = boot({ hooks: HOOKS, user: { name: 'An', email: 'an@x.com', role: 'student', cls: '7h30' }, samples: true });
B.T.renderLib(); let h = B.el('libBody').innerHTML; balanced(h, 'Home'); assert.ok(/class="hgrid/.test(h) && /class="hgw"/.test(h));
const ex = { id: 'wx', kind: 'writing', skill: 'writing', title: 'T', hint: '', prompt: 'Discuss both views.', minWords: 250 };
const plain = B.T.t1On(ex); assert.ok(!plain);
B.T.renderSubmittedWriting(ex, '', '', { id: 'a1', ex: 'wx', email: 'an@x.com', text: 'My essay', ts: 1 }, null); h = B.el('libBody').innerHTML; balanced(h, 'submitted Writing');
assert.ok(h.indexOf('class="wtsk"') < h.indexOf('Discuss both') && h.indexOf('Discuss both') < h.indexOf('class="wans"') && h.indexOf('class="wans"') < h.indexOf('My essay') && h.indexOf('My essay') < h.indexOf('id="fixes"'));
const src = html.slice(html.indexOf('function renderWriting('), html.indexOf('function updWords('));
assert.ok(/id="wText"/.test(src) && /class="wsplit"/.test(src));
const w = Object.keys(B.T).length && ['w1', 'w2', 'w3'].map((id) => { try { return B.T.EXOF(id); } catch (e) { return null; } }).filter((e) => e && e.kind === 'writing')[0];
if (w) { B.T.NAV(w.id); try { B.T.renderWriting(w, '', ''); } catch (e) { if (!/getElement|null/.test(String(e))) throw e; } h = B.el('libBody').innerHTML; balanced(h, 'Writing ' + w.id); assert.ok(h.includes('id="wText"')); console.log('checked', w.id, 'task 1 panel:', !!B.T.t1On(w)); }
assert.ok(/\.app\{max-width:1600px/.test(html));
assert.ok(/html:has\(body\.nav-on\)\{scrollbar-gutter:stable\}/.test(html), 'the sidebar does not move when a page has no scrollbar');
console.log('wide-layout: OK');
