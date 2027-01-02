// md-ntf.js (in-app notifications): which line each role gets, and what counts as new. node tests/notifications.test.js
'use strict';
const assert = require('assert');
const N = require('../md-ntf.js');

const H = 36e5, D = 864e5, MIN = 6e4;
// Sunday 10 Jan 2027, 22:00 in Vietnam
const DUE = Date.UTC(2027, 0, 10, 15, 0), START = DUE - 7 * D, MADE = START - D;
const asg = (o) => Object.assign({ id: '7h30_' + MADE, name: 'HW 1', start: START, ts: MADE, due: DUE, n: 5, done: 2, fin: false, turned: false, over: false, out: false, pass: false, summary: '3 exercises' }, o || {});
const at = (now, o) => N.hwItem(asg(Object.assign({ over: now > DUE }, o)), now);
let n = 0;
const test = (name, f) => { f(); n++; };

test('one line per assignment: new, changed, 24 hours, 3 hours, missed', () => {
  const a = at(START + H);
  assert.strictEqual(a.type, 'hw_new'); assert.strictEqual(a.title, 'New homework: HW 1'); assert.strictEqual(a.ts, START);
  assert.strictEqual(a.line, 'Due Sun 10 Jan, 22:00 · 3 exercises');
  const u = at(START + 2 * D, { ts: START + D });
  assert.strictEqual(u.type, 'hw_upd'); assert.strictEqual(u.ts, START + D);
  assert.strictEqual(at(START + H, { ts: MADE + 5 * MIN }).type, 'hw_new'); // saved again within 10 minutes of creating it
  const sat = at(DUE - 23.5 * H);
  assert.strictEqual(sat.title, 'Due tomorrow: HW 1'); assert.strictEqual(sat.ts, DUE - D); assert.strictEqual(sat.line, '2 of 5 parts done. Due Sun 10 Jan, 22:00');
  const sun = at(DUE - 13 * H);
  assert.strictEqual(sun.title, 'Due today: HW 1'); assert.strictEqual(sun.ts, DUE - D, 'the new words do not make it new again');
  assert.strictEqual(at(DUE - 2 * H).title, 'Due soon: HW 1');
  const turn = at(DUE - 2 * H, { fin: true });
  assert.strictEqual(turn.title, 'Turn in your homework: HW 1'); assert.ok(turn.line.indexOf('"I\'m done!"') > 0);
  const miss = at(DUE + H);
  assert.strictEqual(miss.type, 'hw_miss'); assert.strictEqual(miss.title, 'Missed: HW 1'); assert.strictEqual(miss.ts, DUE);
  assert.strictEqual(miss.line, '2 of 5 parts done.');
  assert.ok(at(DUE + H, { pass: true }).line.indexOf('A late pass can still reopen it.') > 0);
  ['new', 'upd'].forEach(() => assert.strictEqual(at(DUE - 2 * H).id, 'hw:7h30_' + MADE));
});

test('a late pass moves the reminders with the deadline', () => {
  [1, 7].forEach((days) => {
    const due = DUE + days * D;
    assert.notStrictEqual(N.hwItem(asg({ due }), DUE + H).type, 'hw_miss');
    const s = N.hwItem(asg({ due }), due - 2 * H);
    assert.strictEqual(s.type, 'hw_soon'); assert.strictEqual(s.ts, due - 3 * H);
    assert.strictEqual(N.hwItem(asg({ due, over: true }), due + H).ts, due);
  });
});

test('nothing when turned in, finished late, not this class, empty, not sent yet, or long gone', () => {
  assert.strictEqual(at(START + H, { turned: true }), null);
  assert.strictEqual(at(DUE + H, { fin: true }), null);
  assert.strictEqual(at(DUE + H, { out: true }), null);
  assert.strictEqual(at(START + H, { n: 0 }), null);
  assert.strictEqual(at(START - H), null);
  assert.strictEqual(at(DUE + 15 * D), null);
});

const many = (count, now) => Array.from({ length: count }, (_, i) => ({ id: 'att' + i, title: 'Test ' + i, ts: now - (i + 1) * H, band: 6 }));

test('first use: everything older counts as seen; the list keeps 30, newest first', () => {
  const now = DUE, L = N.student({ now, graded: many(200, now) }), mark = N.clean({ from: now, seen: {}, off: {} });
  assert.strictEqual(L.length, 30); assert.strictEqual(L[0].id, 'gr:att0'); assert.strictEqual(L[0].line, 'Band 6');
  assert.strictEqual(N.unseen(L, mark, now).length, 0);
  assert.strictEqual(N.unseen(L, null, now).length, 0, 'no mark yet = no number');
});

test('a mark is per item: seeing one thing never swallows another that arrives late with an older time', () => {
  const now = DUE, mark = { from: now - 10 * D, seen: { 'gr:att0': now - H }, off: {} };
  const L = N.student({ now, graded: [{ id: 'att0', title: 'A', ts: now - H }, { id: 'old', title: 'B', ts: now - 3 * D }] });
  assert.deepStrictEqual(N.unseen(L, mark, now).map((i) => i.id), ['gr:old']);
  L[0].ts = now; // marked again
  assert.strictEqual(N.unseen(L, mark, now).length, 2);
  assert.strictEqual(N.unseen(L, { from: mark.from, seen: {}, off: { marks: 1 } }, now).length, 0);
});

test('a switched-off group is left out before the list is cut to 30', () => {
  const now = DUE, d = { now, graded: many(40, now), moves: [{ at: now - 50 * H, cls: '17h' }], off: { marks: 1 } };
  assert.deepStrictEqual(N.student(d).map((i) => i.type), ['class']);
});

test('a time in the future or a broken time is never new and never on top', () => {
  const now = DUE, mark = { from: now - D, seen: {}, off: {} };
  const L = N.student({ now, graded: [{ id: 'f', title: 'F', ts: now + D }, { id: 'x', title: 'X', ts: 'soon' }, { id: 'ok', title: 'OK', ts: now - H }] });
  assert.strictEqual(L[0].id, 'gr:ok');
  assert.deepStrictEqual(N.unseen(L, mark, now).map((i) => i.id), ['gr:ok']);
});

test('two devices: earliest start, everything seen on either, the newer switches', () => {
  const a = { from: 100, seen: { a: 5, b: 9 }, off: { marks: 1 }, ts: 50 }, b = { from: 200, seen: { a: 7 }, off: {}, ts: 60 };
  const m = N.merge(a, b);
  assert.strictEqual(m.from, 100); assert.deepStrictEqual(m.seen, { a: 7, b: 9 }); assert.deepStrictEqual(m.off, {}); assert.strictEqual(m.ts, 60);
  assert.deepStrictEqual(N.merge(null, a).seen, a.seen);
  assert.strictEqual(N.merge(null, undefined), null);
  assert.strictEqual(N.clean({ seen: {} }), null);
});

test('prune drops old and surplus keys, and a dropped key cannot turn new again', () => {
  const now = DUE, seen = { old: now - 61 * D };
  for (let i = 0; i < 250; i++) seen['k' + i] = now - i * MIN;
  const p = N.prune({ from: 1, seen, off: {} }, now);
  assert.strictEqual(Object.keys(p.seen).length, 200); assert.ok(!('old' in p.seen) && 'k0' in p.seen && !('k249' in p.seen));
  assert.strictEqual(N.unseen([{ id: 'old', type: 'graded', ts: now - 61 * D }], p, now).length, 0);
});

test('student: prize, season and class lines', () => {
  const now = DUE, L = N.student({ now, prizes: [{ id: 'r1', label: 'Voucher', ts: now - H }, { id: 'r0', label: 'Old claim' }], season: { id: 'S4', name: 'Season 4', start: now - D, rank: 'Learner I' }, moves: [{ at: now - 2 * D, cls: '17h' }] });
  assert.deepStrictEqual(L.map((i) => i.id), ['pz:r1', 'se:S4', 'cl:' + (now - 2 * D)]);
  assert.strictEqual(L[1].line, 'You start at Learner I.');
});

const NOW = DUE + H;
const sa = (o) => Object.assign({ id: 'a1', cls: '7h30', clsName: '7h30', name: 'HW 1', due: DUE, ts: MADE, by: 'teacher', owe: 4, of: 12 }, o || {});
const staffData = (o) => Object.assign({ now: NOW,
  subs: [{ cls: '7h30', clsName: '7h30', type: 'Writing', ts: NOW - 2 * H }, { cls: '7h30', clsName: '7h30', type: 'Speaking', ts: NOW - H }, { cls: '17h', clsName: '17h', type: 'Writing', ts: NOW - D }],
  asgs: [sa(), sa({ id: 'a2', cls: '17h', clsName: '17h', due: NOW + 5 * H, owe: 5 }), sa({ id: 'a3', owe: 0 }), sa({ id: 'a4', owe: null }), sa({ id: 'a5', due: NOW + 3 * D }), sa({ id: 'a6', by: 'assistant', ts: NOW - D, owe: 0 })],
  passes: [{ asgId: 'a1', ts: NOW - H }], joins: [{ cls: '7h30', clsName: '7h30', name: 'An', ts: NOW - 3 * H }, { cls: '7h30', clsName: '7h30', name: 'Binh', ts: NOW - H }, { cls: '7h30', clsName: '7h30', name: 'Chi', ts: NOW - 2 * H }, { cls: '7h30', clsName: '7h30', name: 'Long ago', ts: NOW - 40 * D }],
  claims: [{ student: 'An', label: 'Voucher', ts: NOW - H }, { student: 'Binh', label: 'Book', ts: NOW - D }], season: { id: 'S4', name: 'Season 4', start: NOW - 95 * D } }, o || {});

test('teacher: one line per class and per assignment', () => {
  const L = N.staff(staffData()), by = (id) => L.filter((i) => i.id === id)[0];
  assert.strictEqual(by('mk:7h30').title, '7h30: 2 to mark'); assert.strictEqual(by('mk:7h30').line, 'Writing 1 · Speaking 1'); assert.strictEqual(by('mk:7h30').ts, NOW - H);
  assert.strictEqual(by('as:a1').title, '7h30: 4 of 12 did not finish'); assert.strictEqual(by('as:a1').line, 'HW 1 closed Sun 10 Jan, 22:00');
  assert.strictEqual(by('as:a2').type, 'asg_soon'); assert.strictEqual(by('as:a2').title, '17h: 5 of 12 not finished yet');
  ['as:a3', 'as:a4', 'as:a5'].forEach((id) => assert.strictEqual(by(id), undefined, id));
  assert.strictEqual(by('ps:a1').title, '7h30: 1 late pass used');
  assert.strictEqual(by('jn:7h30').title, '7h30: 3 new students'); assert.strictEqual(by('jn:7h30').line, 'Binh, Chi and 1 more');
  assert.strictEqual(by('ha:a6').type, 'hwa');
  assert.ok(!L.some((i) => i.type === 'claim' || i.type === 'season_end'));
});

test('admin: the whole centre in a few lines, prizes and the season', () => {
  const L = N.staff(staffData({ all: true, owner: true })), by = (id) => L.filter((i) => i.id === id)[0];
  assert.strictEqual(by('mk:all').title, '3 submissions to mark'); assert.strictEqual(by('mk:all').line, 'In 2 classes');
  assert.strictEqual(by('ao:2027-01-10').title, '4 students did not finish'); assert.strictEqual(by('ao:2027-01-10').line, 'Homework closed in 1 class');
  assert.strictEqual(by('jn:all').title, '3 new students signed up');
  assert.strictEqual(by('cm:all').title, '2 prizes to deliver'); assert.strictEqual(by('cm:all').line, 'An · Voucher');
  assert.strictEqual(by('sx:S4').title, 'Time for a new season');
  assert.ok(!L.some((i) => /^(as|ps|ha):/.test(i.id)));
  assert.strictEqual(N.staff(staffData({ all: true })).filter((i) => i.id === 'cm:all').length, 0);
});

test('Homework Assistant: reminders only, opening the right mode', () => {
  const L = N.hwa({ now: NOW, asgs: [sa(), sa({ id: 'a2', due: NOW + 5 * H }), sa({ id: 'a3', owe: 0 }), sa({ id: 'a4', due: NOW - 20 * D })] });
  assert.deepStrictEqual(L.map((i) => i.id + ' ' + i.open.mode).sort(), ['as:a1 overdue', 'as:a2 reminder']);
});

console.log('notifications: ' + n + ' tests OK');
