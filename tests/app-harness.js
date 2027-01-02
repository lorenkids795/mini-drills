// Shared test harness: runs the REAL app script of index.html in Node with a small fake DOM.
// boot({user, hooks, demo}) → {W, T, el, press, change, input, flush}. T = the internal functions named in `hooks`.
// opt.rand = seed for a repeatable Math.random (then B.reseed(n) restarts it). Node built-ins only. Used by tests/reading.test.js (admin-kick.test.js keeps its own copy).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const a0 = html.indexOf("<script>\n(function(){"), b0 = html.indexOf('</script>', a0);
const BASE = html.slice(a0 + 8, b0), END = BASE.lastIndexOf('})();');
const STATIC_IDS = new Set((html.slice(0, a0).match(/id="([\w-]+)"/g) || []).map((m) => m.slice(4, -1)));

function boot(opt) {
  opt = opt || {};
  const hooks = opt.hooks || '';
  // opt.samples: the 8 hidden Cambridge 14 samples are back in the Library (UI tests that need exercises to pick)
  const SRC = BASE.slice(0, END) + ';' + (opt.samples ? 'LIB_HIDE=[];' : '') + 'window.__T={setU:function(u){U=u},showTab:showTab' + (hooks ? ',' + hooks : '') + '};\n' + BASE.slice(END);
  const els = {}, handlers = {}, store = {};
  const el = (id) => els[id] || (els[id] = { id, innerHTML: '', textContent: '', hidden: false, value: '', style: { setProperty() {} }, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, getAttribute() { return null; }, removeAttribute() {}, appendChild() {}, remove() {},
    focus() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, options: [], scrollIntoView() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), insertAdjacentHTML() {} });
  const exists = (id) => STATIC_IDS.has(id) || Object.keys(els).some((k) => String(els[k].innerHTML).indexOf('id="' + id + '"') >= 0);
  const body = el('body'); body.appendChild = (n) => { n.parentNode = body; if (n.id) els[n.id] = n; return n; };
  const doc = { readyState: 'complete', documentElement: el('html'), body, head: el('head'), getElementById: (id) => (exists(id) ? el(id) : null),
    querySelector: (s) => (/^#[\w-]+$/.test(s) ? (exists(s.slice(1)) ? el(s.slice(1)) : null) : null), querySelectorAll: () => [],
    createElement: () => el('tmp' + Math.random()), addEventListener: (ty, f, c) => { (handlers[ty] = handlers[ty] || []).push({ f, c: !!c }); }, removeEventListener() {}, hidden: false, visibilityState: 'visible', elementFromPoint: () => null };
  const user = opt.user || { name: 'Admin', email: 'admin@x.com', role: 'teacher', adm: true };
  const W = { document: doc, console: { log() {}, error() {}, warn() {} }, setTimeout: (f, ms) => (ms === 250 || ms === 600 ? setTimeout(f, 0) : 0), clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }, key: () => null, length: 0 },
    sessionStorage: { getItem: () => 'key', setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }), addEventListener() {},
    location: { reload() {}, hash: '', search: '' }, navigator: { userAgent: 'node' }, confirm: () => true, alert() {}, prompt: () => null, scrollTo() {}, scrollY: 0, innerWidth: 1280, innerHeight: 800, getComputedStyle: () => ({}),
    MD_CONFIG: { demo: !!opt.demo, teachers: [], api: '/api' }, MD_USER: { name: user.name, email: user.email, role: user.role, adm: !!user.adm }, claude: { use: () => (opt.db ? Promise.resolve(opt.db) : new Promise(() => {})) } }; // opt.db = a fake Firestore (tests/attempts-scope.test.js)
  W.window = W; W.calls = []; W.reply = () => ({ status: 200, body: { ok: true } });
  W.fetch = (url, o) => { W.calls.push({ url, opt: o }); const r = W.reply(url, o); return Promise.resolve({ ok: r.status < 400, status: r.status, json: () => Promise.resolve(JSON.parse(JSON.stringify(r.body))) }); };
  const ctx = vm.createContext(W);
  // opt.rand = a seed: Math.random becomes a repeatable generator (answer options are shuffled with it), so two drawings of the same exercise can be compared;
  // the returned reseed(n) restarts the sequence. Without opt.rand nothing changes.
  if (opt.rand != null) vm.runInContext('var __rs=' + (opt.rand >>> 0) + ';Math.random=function(){__rs=(Math.imul(__rs,1664525)+1013904223)>>>0;return __rs/4294967296};', ctx);
  ['md-chart.js', 'md-hw.js', 'md-ntf.js', 'lm-content.js', 'lm-engine.js', 'lm-unit2.js', 'lm-unit0.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx));
  vm.runInContext(SRC, ctx, { filename: 'index.html#app' });
  const T = W.__T; T.setU(Object.assign({ cls: '' }, user));
  // press({act, ...}) = a click on a button with these data-*; btn.click() clicks it again (used by the app's confirm box, uiGate)
  const clickOn = (btn) => { const ev = { target: btn, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { ev._stop = true; } }; (handlers.click || []).forEach((h) => { if (!ev._stop) h.f(ev); }); };
  const press = (dataset, attrs) => { const btn = { tagName: 'BUTTON', id: '', dataset, disabled: false, attrs: Object.assign({}, attrs), setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] || null; }, getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }), focus() {}, closest(s) { return s === '[data-act]' || (dataset._in && String(s).split(',').some((x) => dataset._in.indexOf(x.trim()) >= 0)) ? this : null; } }; // dataset._in = selectors the button is inside (e.g. ['.adnav'])
    btn.click = () => clickOn(btn); clickOn(btn); return btn; };
  const fire = (ty) => (target, extra) => { const ev = Object.assign({ target, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { ev._stop = true; } }, extra); (handlers[ty] || []).forEach((h) => { if (!ev._stop) h.f(ev); }); };
  const flush = async () => { for (let k = 0; k < 3; k++) { await new Promise((r) => setTimeout(r, 5)); for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); } };
  // the app's confirm box (uiAsk / uiGate): asking() = the open question or '', ok() / cancel() answer it
  const asking = () => { const r = els.uiDlg; return r && r.parentNode && /data-act="ui-ok"/.test(r.innerHTML) ? (r.innerHTML.match(/<h3 id="uiDT">([^<]*)/) || [])[1] || '?' : ''; };
  return { W, T, el, store, press, reseed: (n) => vm.runInContext('__rs=' + (n >>> 0) + ';', ctx), change: fire('change'), input: fire('input'), fire: (ty, target, extra) => fire(ty)(target, extra), flush, toast: () => el('toast').textContent, asking, ok: () => press({ act: 'ui-ok' }), cancel: () => press({ act: 'ui-cancel' }) };
}
module.exports = { boot, html, ROOT };
