// External task numbers: one shared rule (md-hw.js extAssign) for the teacher form and the server. node tests/ext-ids.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const HW = require('../md-hw.js');
const { html, ROOT } = require('./app-harness.js');
const server = fs.readFileSync(path.join(ROOT, 'functions/api/[[path]].js'), 'utf8');
const t = (id, link) => ({ id, link: link || 'https://e.com/' + id });
const shot = (...ids) => [{ shots: ids.reduce((o, k) => Object.assign(o, { [k]: { url: 'https://e.com/a.png', ts: 1 } }), {}) }];
const run = (had, list, docs) => { const L = list.map((x) => Object.assign({}, x)); return HW.extAssign(had, L, docs) ? L.map((x) => x.id).join() : false; };
const all = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => 'x' + (from + i));
const is = (had, list, docs, want) => assert.strictEqual(run(had, list, docs), want);
// the teacher form: every task has an id
is([], [t('x1'), t('x2')], [], 'x1,x2');
is([t('x1'), t('x2')], [t('x1'), t('x3'), t('x4')], shot('x2'), 'x1,x3,x4');
is([t('x1')], [t('x1'), t('x2'), t('x3')], shot('x2'), 'x1,x4,x3'); // x2 has a screenshot of a removed task
is([t('x1')], [t('x1'), t('x1', 'https://e.com/b')], [], 'x1,x2'); // never the same id twice
is([t('x1')], [t('x1'), t('x1', 'https://e.com/b')], shot('x2'), 'x1,x3');
is([t('x999')], [t('x999'), t('x1000'), t('x1001')], shot('x1'), 'x999,x2,x3'); // past 999: the lowest free numbers
is([], all(1, 999).map((id) => t(id)).concat(t('x1000')), [], false); // none left
is([t('x0', 'https://e.com/a')], [t('x0', 'https://e.com/a'), t('x2')], shot('x0'), 'x0,x2'); // an older stored id stays
// without ids (older client)
is([t('x1'), t('x2'), t('x3')], [t('', 'https://e.com/x3'), t('', 'https://e.com/new'), t('', 'https://e.com/x1')], shot('x1', 'x2', 'x3'), 'x3,x2,x1');
is([], [t(''), t(''), t('')], [], 'x1,x2,x3');
assert.ok(server.includes('MDHW.extAssign(had, list, docs)') && !server.includes('hwaExtIds'));
assert.ok(html.includes("if(!MDHW.extAssign(old?old.ext:[],X,old&&!as?asgShots(f.id):[]))return say('No free number is left for another external task. Create a new assignment.');"));
assert.ok(!/x\.id='x'\+next\+\+/.test(html));
assert.ok(html.includes('md-hw.js?v=2027-01-02h'));
assert.ok(html.includes('@media (max-width:699px){#themeBtn .lt{display:none}'));
console.log('ext-ids: OK');
