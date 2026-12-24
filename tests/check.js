// One command for the static checks (and, with --all, every tests/*.test.js, one after another).
//   node tests/check.js         syntax, ES5, md-config.js demo:false, no inline onclick (about 1 s)
//   node tests/check.js --all   the same + all Node tests (about 30 s)
// Do not run --all twice at the same time: site-build / staging tests write short-lived files in the repo root.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const bad = [];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const node = (args, ms) => cp.spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: ms || 120000 });
const tail = (r) => (String(r.stderr || '') + String(r.stdout || '') + (r.error ? r.error.message : '')).trim();

function syntax(label, file) {
  const r = node(['--check', file]);
  if (r.status !== 0) bad.push(label + ': syntax error\n' + tail(r).split('\n').slice(0, 5).join('\n'));
}
// Patterns that never appear in the ES5 files today, so a hit is a real one (not a word inside a text).
const ES6 = [[/=>/, 'arrow function'], [/\(\?<[=!]/, 'regex lookbehind'], [/\?\.[A-Za-z(\[]/, 'optional chaining'],
  [/^\s*(let|const)\s+[A-Za-z_$\[{]/, 'let/const'], [/[;{}(]\s*(let|const)\s+[A-Za-z_$\[{][^;]*=/, 'let/const'], [/\basync\s+function\b/, 'async']];
function es5(label, src, first) {
  src.split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    ES6.forEach(([re, what]) => { if (re.test(line)) bad.push(label + ':' + (i + first) + ' not ES5 (' + what + ')'); });
  });
}

const html = read('index.html');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'md-check-'));
// `node --check file.js` lets syntax errors through when the .js file uses import/export: check a .mjs copy instead.
function esm(f) { const c = path.join(tmp, f.replace(/[^\w.-]/g, '_') + '.mjs'); fs.writeFileSync(c, read(f)); syntax(f, c); }
try {
  const re = /<script>([\s\S]*?)<\/script>/g; let m, n = 0;
  while ((m = re.exec(html))) {
    const first = html.slice(0, m.index).split('\n').length, f = path.join(tmp, 'inline' + (n++) + '.js');
    fs.writeFileSync(f, '\n'.repeat(first - 1) + m[1]); // same line numbers as index.html
    syntax('index.html', f); es5('index.html', m[1], first);
  }
  if (!n) bad.push('index.html: no inline <script> found');
  ['functions/api/[[path]].js', 'dictation-server.js'].concat(fs.readdirSync(path.join(ROOT, 'dictation')).filter((f) => /\.js$/.test(f)).map((f) => 'dictation/' + f)).forEach(esm);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
fs.readdirSync(ROOT).filter((f) => /^(md|lm)-.*\.js$/.test(f)).forEach((f) => { syntax(f, f); es5(f, read(f), 1); });
syntax('build.js', 'build.js');
if (/<[^>]+\sonclick=/i.test(html)) bad.push('index.html: inline onclick (use data-act)');
if (!/demo\s*:\s*false/.test(read('md-config.js'))) bad.push('md-config.js: demo must be false');

if (process.argv.includes('--all')) {
  const files = fs.readdirSync(__dirname).filter((f) => /\.test\.js$/.test(f)).sort();
  let ok = 0;
  files.forEach((f) => {
    const r = node([path.join('tests', f)]);
    if (r.status === 0) { ok++; return; }
    const lines = tail(r).split('\n'), fails = lines.filter((l) => /^FAIL/.test(l));
    bad.push('tests/' + f + '\n  ' + (fails.length ? fails : lines.slice(-4)).slice(0, 6).join('\n  '));
  });
  console.log('tests: ' + ok + '/' + files.length + ' files passed');
}
if (bad.length) { console.log('CHECK FAIL (' + bad.length + ')\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('CHECK OK');
