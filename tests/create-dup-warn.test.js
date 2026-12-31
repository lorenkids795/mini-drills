/* Create: right after Add, the lesson on screen must not warn about its own copy; another lesson with that title still does.
   Run: node tests/create-dup-warn.test.js */
'use strict';
const assert = require('assert');
const { boot } = require('./app-harness.js');
const HOOKS = 'get CP(){return CP},get parsed(){return parsed},checkJSON:checkJSON,addExercise:addExercise,cpWarnHTML:cpWarnHTML,setCustom:function(d){localCustom=d;rebuildCustom()},get localCustom(){return localCustom}';
const WARN = 'already exists';
const B = boot({ hooks: HOOKS });
B.T.showTab('create');
const CP = B.T.CP;
Object.assign(CP, { skill: 'reading', book: 'cam14', test: 't2', slot: 1 });
const DRAFT = JSON.stringify({ title: 'Twice', skill: 'reading', material: 'Para one.\n\nPara two.', questions: [{ type: 'gap', q: 'x ___ y', ans: ['z'] }] });
B.T.checkJSON(DRAFT); assert.ok(B.T.parsed, 'draft parsed');
B.T.addExercise(); assert.strictEqual(B.T.localCustom.length, 1, 'added');
assert.ok(!B.T.cpWarnHTML().includes(WARN), 'its own copy: ' + B.T.cpWarnHTML());
CP.slot = 1; assert.ok(!B.T.cpWarnHTML().includes(WARN), 'its own slot picked again');
CP.slot = 2; assert.ok(B.T.cpWarnHTML().includes(WARN), 'adding it a second time still warns');
B.T.setCustom(B.T.localCustom.concat([{ id: 'other', bookId: 'cam14', testId: 't3', part: 1, skill: 'reading', title: 'Twice', material: 'a', qs: [] }])); CP.slot = null;
let h = B.T.cpWarnHTML(); assert.ok(h.includes(WARN) && h.includes('Test 3'), 'another lesson with this title: ' + h);

// Extra practice: the same rule inside a category
Object.assign(CP, { book: 'xtra', test: 'k_x1', slot: null, addedAt: { b: 'xtra', t: 'k_x1', k: 'reading', p: 1 } });
const x = (id, part) => ({ id, bookId: 'xtra', testId: 'k_x1', part, skill: 'reading', title: 'Twice', material: 'a', qs: [] });
B.T.setCustom([x('a', 1)]); assert.strictEqual(B.T.cpWarnHTML(), '');
B.T.setCustom([x('a', 1), x('b', 2)]); assert.ok(B.T.cpWarnHTML().includes('already in'));
console.log('All create-dup-warn tests passed');
