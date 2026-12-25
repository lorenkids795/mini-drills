// Dashboard: honest numbers (loading, work not loaded, filters) and the new layout. Real app script, fake page.
// Run: node tests/dashboard.test.js
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
const HOOKS = 'renderDash:renderDash,get F(){return F},get ATT(){return ATT},setRoster:function(r){rosterDocs=r},setAtt:function(a){attemptDocs=a},setAsg:function(a){asgDocs=a},setClasses:function(c){classDocs=c},' +
  'setLive:function(l,on){LIVE=l;DBON=on},exOf:exOf,dScore:dScore,weekStartDate:weekStartDate,tab:function(t){TAB=t}';
const now = Date.now(), DAY = 864e5, ALL = { roster: 1, exercises: 1, asg: 1, hwdone: 1, passes: 1, att: 1 };
const ROSTER = [['an', 'A1'], ['binh', 'A1'], ['chi', 'B2']].map(([n, c]) => ({ email: n + '@x.com', name: n.toUpperCase(), cls: c, course: 'IELTS', role: 'student' }));
let id = 0; const at = (n, cls, ex, score, ts) => ({ id: 'a' + (++id), email: n + '@x.com', student: n, cls, course: 'IELTS', ex, score, total: 10, items: [], ts });
function admin(att, asg) {
  const B = boot({ hooks: HOOKS }); B.T.setRoster(ROSTER); B.T.setAtt(att || []); B.T.setAsg(asg || []); B.T.setLive(Object.assign({}, ALL), true); B.T.tab('dash');
  const draw = (o) => { Object.assign(B.T.F, { course: 'all', cls: 'all', stu: 'all', month: 'all', year: 'all', tab: 'overview' }, o || {}); B.T.renderDash(); const h = B.el('v-dash').innerHTML;
    assert.strictEqual((h.match(/<div\b/g) || []).length, (h.match(/<\/div>/g) || []).length, 'balanced: ' + JSON.stringify(o)); assert.ok(!/undefined|NaN/.test(h), JSON.stringify(o)); return h; };
  return { B, draw };
}
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS ' + name); };

t('loading and a failed connection are said, never shown as 0 or missed', () => {
  const x = admin([at('an', 'A1', 'l1', 5, now)]); x.B.T.setLive(Object.assign({}, ALL, { att: 0 }), true); let h = x.draw(); assert.ok(/Loading…/.test(h) && !/dring/.test(h));
  x.B.T.setLive(Object.assign({}, ALL, { att: -1 }), true); h = x.draw(); assert.ok(/Could not load/.test(h) && !/dring/.test(h));
  x.B.T.setLive(Object.assign({}, ALL, { passes: -1 }), true); h = x.draw(); assert.ok(/dring/.test(h) && /Could not load/.test(h), 'scores stay, only homework waits');
});
t('average, attempts, active students, class filter and Clear filters', () => {
  const x = admin([at('an', 'A1', 'l1', 4, now), at('an', 'A1', 'l1', 8, now), at('chi', 'B2', 'l1', 9, now)]); let h = x.draw();
  assert.ok(/<b>70%<\/b>/.test(h) && />3 attempts</.test(h) && />2 of 3 students active</.test(h)); assert.ok(!/data-act="dclr"/.test(h));
  h = x.draw({ cls: 'A1' }); assert.ok(/<b>60%<\/b>/.test(h) && />1 of 2 students active</.test(h) && /data-act="dclr"/.test(h));
  x.B.press({ act: 'dcls', k: 'B2', t: 'hw' }); assert.strictEqual(x.B.T.F.cls + x.B.T.F.tab, 'B2hw'); x.B.press({ act: 'dclr' }); assert.strictEqual(x.B.T.F.cls, 'all');
  x.draw({ cls: 'gone-class' }); assert.strictEqual(x.B.T.F.cls, 'all', 'a class that is gone is not a hidden filter');
});
t('an older month: the weekly chart ends in that month', () => {
  const old = now - 100 * DAY, d = new Date(old), m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); const x = admin([at('an', 'A1', 'l1', 6, old)]);
  assert.strictEqual((x.draw({ month: m }).match(/class="pt"/g) || []).length, 1); assert.strictEqual((x.draw().match(/class="pt"/g) || []).length, 0);
});
const asg = (o) => Object.assign({ id: 'h' + (++id), cls: 'A1', name: 'HW', start: now - 9 * DAY, due: now - 2 * DAY, ex: ['l1'] }, o);
t('homework: missed only when the work of that time is loaded; nothing to do = not counted', () => {
  const x = admin([], [asg({ name: 'Old', start: now - 90 * DAY, due: now - 80 * DAY }), asg({ name: 'New' }), asg({ name: 'Empty', ex: ['c_gone'] })]);
  Object.assign(x.B.T.ATT, { db: {}, more: true, lo: now - 60 * DAY, busy: false }); const h = x.draw({ tab: 'hw', cls: 'A1' });
  assert.ok(!/>Empty</.test(h) && />Old</.test(h)); const an = h.slice(h.indexOf('<td>AN</td>'), h.indexOf('</tr>', h.indexOf('<td>AN</td>')));
  assert.strictEqual((an.match(/aria-label="Not done"/g) || []).length, 1); assert.strictEqual((an.match(/aria-label="Not loaded"/g) || []).length, 1); assert.ok(/>0\/1</.test(an)); assert.ok(/data-act="att-older"/.test(h));
  x.B.T.setAsg([asg({ name: 'Old', start: now - 90 * DAY, due: now - 80 * DAY })]); const o = x.draw(); assert.ok(/2 not loaded/.test(o) && (o.match(/data-act="att-older"/g) || []).length === 1, 'Overview offers the same button');
});
t('homework follows the student and month filters', () => {
  const x = admin([], [asg({ name: 'HWA' }), asg({ name: 'HWB', cls: 'B2' })]); let h = x.draw({ stu: 'an@x.com' }); assert.ok(/HWA/.test(h) && !/HWB/.test(h) && />1 missed</.test(h));
  h = x.draw({ tab: 'hw', year: '2001' }); assert.ok(/No homework in this period/.test(h) && !/HWA/.test(h));
});
t('students: who has no results, same limits as the rest of the app, removed exercises never "hardest"', () => {
  const g = [1, 2, 3].map(() => at('an', 'A1', 'c_gone', 1, now)), x = admin(g.concat(at('an', 'A1', 'l1', 7, now))); let h = x.draw({ tab: 'students' });
  assert.ok(/No results yet \(2\)/.test(h) && /BINH/.test(h) && /CHI/.test(h) && /id="dDet"/.test(h)); assert.ok(/<small style="display:inline">1\//.test(h), 'only exercises that exist are counted');
  h = x.draw({ tab: 'mistakes' }); assert.ok(!/Removed exercise|\?/.test(h.replace(/<select[\s\S]*?<\/select>/g, '')), 'no removed / unknown');
  assert.ok(/ g"/.test(x.B.T.dScore(70)) && / w"/.test(x.B.T.dScore(69)) && / r"/.test(x.B.T.dScore(49)));
});
t('the Dashboard tabs and names answer to a click (a local "var F" in the click handler used to hide the filter state)', () => {
  const x = admin([at('an', 'A1', 'l1', 5, now), at('chi', 'B2', 'l1', 9, now)]); x.draw();
  ['hw', 'students', 'mistakes', 'overview'].forEach((k) => { x.B.press({ act: 'dtab', t: k }); assert.strictEqual(x.B.T.F.tab, k); assert.ok(x.B.el('v-dash').innerHTML.includes('data-t="' + k + '" aria-selected="true"')); });
  x.B.press({ act: 'dtab', t: 'students' }); x.B.press({ act: 'stu', k: 'chi@x.com' }); assert.ok(/CHI · /.test(x.B.el('v-dash').innerHTML.split('id="dDet"')[1]));
});
t('one student with two spellings of the email = one person', () => {
  const big = at('an', 'A1', 'l1', 5, now); big.email = 'An@X.com'; const x = admin([at('an', 'A1', 'l1', 7, now), big]); let h = x.draw(); assert.ok(/>1 of 3 students active</.test(h));
  h = x.draw({ stu: 'an@x.com' }); assert.ok(/>2 attempts</.test(h)); h = x.draw({ tab: 'students' }); assert.strictEqual((h.match(/<tr data-act="stu"/g) || []).length, 1);
});
t('an external task needs no attempts: missed is certain even when old work is not loaded', () => {
  const x = admin([], [asg({ name: 'Ext', ex: [], ext: [{ id: 'x1', link: 'https://a.b/c' }], start: now - 90 * DAY, due: now - 80 * DAY })]);
  Object.assign(x.B.T.ATT, { db: {}, more: true, lo: now - 60 * DAY, busy: false }); const h = x.draw({ tab: 'hw', cls: 'A1' }), an = h.slice(h.indexOf('<td>AN</td>')); assert.ok(/aria-label="Not done"/.test(an) && !/aria-label="Not loaded"/.test(an) && !/att-older/.test(h));
});
t('a big centre (200 students, 120 assignments, 8000 attempts) draws the Homework tab in under 3 s, and nothing stays cached', () => {
  const R = [], A = [], H = []; for (let i = 0; i < 200; i++) R.push({ email: 's' + i + '@x.com', name: 'S' + i, cls: 'C' + (i % 12), course: 'IELTS', role: 'student' });
  for (let i = 0; i < 8000; i++) A.push(at('s' + (i % 200), 'C' + ((i % 200) % 12), ['l1', 'l2', 'r1'][i % 3], 5, now - i * 6e5));
  for (let c = 0; c < 12; c++) for (let k = 0; k < 10; k++) H.push(asg({ cls: 'C' + c, name: 'H' + k, start: now - (k + 1) * 7 * DAY, due: now - k * 7 * DAY - DAY, ex: ['l1', 'l2'] }));
  const x = admin(A, H); x.B.T.setRoster(R); const s = Date.now(); x.draw({ tab: 'hw' }); const ms = Date.now() - s; console.log('  homework tab: ' + ms + ' ms'); assert.ok(ms < 3000, ms + ' ms');
  x.B.T.setAtt([]); x.B.T.setRoster(ROSTER); assert.ok(/>0 attempts</.test(x.draw()));
});
console.log(n + '/10 passed');
