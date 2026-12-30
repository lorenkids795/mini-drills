// TaskCompleted hook: a developer teammate cannot mark a task done while the static checks fail.
// Other roles (scout, architect, qa, docs, lead) are never held back by it.
'use strict';
const path = require('path'), cp = require('child_process');
let raw = '';
process.stdin.on('data', (d) => { raw += d; }).on('end', () => {
  let who = '';
  try { who = String(JSON.parse(raw).teammate_name || ''); } catch (e) { return; }
  if (!/^(frontend|backend|ai-prompt|pentester)/.test(who)) return;
  const root = path.join(__dirname, '..', '..');
  const r = cp.spawnSync(process.execPath, [path.join(root, 'tests', 'check.js')], { cwd: root, encoding: 'utf8', timeout: 60000 });
  if (r.status === 1) {
    console.log(JSON.stringify({ decision: 'block', reason: 'node tests/check.js FAIL. Fix your own files, then complete the task again. ' +
      'If the error is in a file you do not own, message its owner and the lead instead of editing it.\n' + String(r.stdout).slice(0, 1500) }));
  }
});
