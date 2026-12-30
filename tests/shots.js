// Screenshots of the DEMO app in a private headless Chrome (DevTools protocol, no packages). Not part of check.js.
// Run:  node tests/shots.js --src <folder with the site> --out <folder for pictures> [--only screens|effects|extra] [--extra checks.js] [--stable]
//       node tests/shots.js --compare <folder A> <folder B>   (differing pixels per picture; exit code 1 if any picture differs)
// --stable fixes the clock and seeds Math.random so two runs of the same code give the same pictures (use it for both sides).
// The site is copied into <out>/site and switched to demo:true THERE; the repository is never touched.
// Only localhost and Google Fonts can be reached (host-resolver rules), so nothing talks to Firebase or the live site.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SRC = path.resolve(arg('src', path.join(__dirname, '..')));
const OUT = path.resolve(arg('out', path.join(os.tmpdir(), 'md-shots')));
const ONLY = arg('only', '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SITE = path.join(OUT, 'site');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REPO = path.join(__dirname, '..');
const COMPARE = process.argv.indexOf('--compare'), STABLE = process.argv.includes('--stable');
if (OUT === REPO || OUT.startsWith(REPO + path.sep)) throw new Error('--out must be outside the repository');

function copySite() {
  fs.rmSync(SITE, { recursive: true, force: true }); fs.mkdirSync(SITE, { recursive: true });
  for (const f of fs.readdirSync(SRC)) if (/^(index\.html|md-[\w-]+\.js|lm-[\w-]+\.js|site\.webmanifest)$/.test(f)) fs.copyFileSync(path.join(SRC, f), path.join(SITE, f));
  for (const d of ['dictation', 'assets']) if (fs.existsSync(path.join(SRC, d))) fs.cpSync(path.join(SRC, d), path.join(SITE, d), { recursive: true });
  const cfg = path.join(SITE, 'md-config.js'), c = fs.readFileSync(cfg, 'utf8').replace(/^(\s*demo\s*:\s*)false/m, '$1true'); /* not the word in the comment */
  if (!/^\s*demo\s*:\s*true/m.test(c)) throw new Error('could not switch the copy to demo mode');
  fs.writeFileSync(cfg, c);
  // the demo has no Listening lesson: add the built-in example one, in the copy only
  const idx = path.join(SITE, 'index.html'), mark = "  add('rm1',JSON.parse(EXAMPLE_R));";
  const html = fs.readFileSync(idx, 'utf8');
  if (html.includes(mark)) fs.writeFileSync(idx, html.replace(mark, () => mark + "\n  try{var lx=parseLesson(JSON.parse(EXAMPLE_L));if(lx.data){EXS.lsx=Object.assign({id:'lsx',hint:''},lx.data);LIBMAP.cam14.t1.listening.push('lsx')}}catch(e){console.error('shots: listening lesson '+e.message)}"));
}

function serve() {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s)));
}

async function chrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-shots-profile-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-sync', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost, EXCLUDE fonts.googleapis.com, EXCLUDE fonts.gstatic.com', 'about:blank'], { stdio: 'ignore' });
  const pf = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !(fs.existsSync(pf) && fs.readFileSync(pf, 'utf8').includes('\n')); i++) await sleep(100);
  const port = fs.readFileSync(pf, 'utf8').split('\n')[0];
  const page = (await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), on = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const w = wait.get(d.id); wait.delete(d.id); if (w) d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } else if (on[d.method]) on[d.method](d.params); };
  const send = (method, params) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  const close = async () => {
    try { await Promise.race([send('Browser.close'), sleep(2000)]); } catch (e) { /* already closing */ }
    await sleep(500); try { proc.kill(); } catch (e) { /* gone */ }
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { /* temp folder, left behind */ }
  };
  return { send, on, close, pid: proc.pid };
}

/* two folders of pictures, counted pixel by pixel on a canvas in the same private Chrome */
async function compare(A, B) {
  const C = await chrome();
  const png = (d, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64');
  const list = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.png'));
  const fa = list(A), fb = list(B); let bad = 0;
  for (const f of Array.from(new Set(fa.concat(fb))).sort()) {
    if (!fa.includes(f) || !fb.includes(f)) { bad++; console.log(f + ' : only in ' + (fa.includes(f) ? 'A' : 'B')); continue; }
    const r = await C.send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: '(async function(a,b){var load=function(u){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=u})},x=await load(a),y=await load(b);if(x.width!==y.width||x.height!==y.height)return "size "+x.width+"x"+x.height+" -> "+y.width+"x"+y.height;var data=function(i){var c=document.createElement("canvas");c.width=i.width;c.height=i.height;var g=c.getContext("2d");g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height).data},p=data(x),q=data(y),n=0;for(var k=0;k<p.length;k+=4)if(p[k]!==q[k]||p[k+1]!==q[k+1]||p[k+2]!==q[k+2]||p[k+3]!==q[k+3])n++;return n})(' + JSON.stringify(png(A, f)) + ',' + JSON.stringify(png(B, f)) + ')' });
    const v = r.result.value; if (v !== 0) { bad++; console.log(f + ' : ' + (typeof v === 'number' ? v + ' pixels differ' : v)); }
  }
  console.log('compared ' + fa.length + ' / ' + fb.length + ' pictures, ' + bad + ' differ');
  await C.close(); process.exit(bad ? 1 : 0);
}
const FIXED = '(function(){var R=Date,t0=R.now(),base=new R(2026,11,31,9,0,0).getTime(),now=function(){return base+(R.now()-t0)},D=function(a,b,c,d,e,f,g){if(!(this instanceof D))return new R(now()).toString();var n=arguments.length;return n===0?new R(now()):n===1?new R(a):new R(a,b,n>2?c:1,d||0,e||0,f||0,g||0)};D.prototype=R.prototype;D.now=now;D.parse=R.parse;D.UTC=R.UTC;window.Date=D;var s=12345;Math.random=function(){s=(s*16807)%2147483647;return (s-1)/2147483646}})()';

if (COMPARE > 0) compare(path.resolve(process.argv[COMPARE + 1]), path.resolve(process.argv[COMPARE + 2])).catch((e) => { console.error(e); process.exit(1); });
else (async () => {
  copySite();
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/';
  const C = await chrome(), log = { errors: [], overflow: [], missing: [], shots: 0, effects: [] };
  let where = 'start';
  const err = (t) => { const s = where + ' :: ' + String(t).slice(0, 220); if (!log.errors.includes(s)) log.errors.push(s); };
  C.on['Runtime.exceptionThrown'] = (p) => err('exception ' + ((p.exceptionDetails.exception || {}).description || p.exceptionDetails.text) + ' ' + (p.exceptionDetails.url || '') + ':' + p.exceptionDetails.lineNumber);
  C.on['Runtime.consoleAPICalled'] = (p) => { if (p.type === 'error') err('console ' + p.args.map((a) => a.value || a.description || '').join(' ')); };
  C.on['Page.javascriptDialogOpening'] = () => { C.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); };
  await C.send('Page.enable'); await C.send('Runtime.enable'); await C.send('Emulation.setFocusEmulationEnabled', { enabled: true }); /* without it :focus never matches in headless */
  if (STABLE) await C.send('Page.addScriptToEvaluateOnNewDocument', { source: FIXED });
  const js = async (expression) => { const r = await C.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
  // press a data-act button that exists, or a stand-in with the same data (the app listens for clicks on the whole page)
  const act = (name, data) => js('(function(){var d=' + JSON.stringify(data || {}) + ',q=\'[data-act="' + name + '"]\';for(var k in d)q+=\'[data-\'+k+\'="\'+d[k]+\'"]\';var b=document.querySelector(q),own=!b;if(own){b=document.createElement("button");b.dataset.act="' + name + '";for(var k in d)b.dataset[k]=d[k];document.body.appendChild(b)}b.click();if(own)b.remove();window.scrollTo(0,0)})()');
  const first = (sel) => js('(function(){var b=document.querySelector(' + JSON.stringify(sel) + ');if(!b)return false;b.click();return true})()');

  async function open(email, width, theme, reduce) {
    const mobile = width < 700;
    await C.send('Emulation.setDeviceMetricsOverride', { width, height: mobile ? 844 : 800, deviceScaleFactor: 1, mobile });
    await C.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    await C.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
    // first load only to reach the origin; then set who is signed in and load again
    const load = async () => { await C.send('Page.navigate', { url }); await sleep(150); for (let i = 0; i < 60 && (await js('document.readyState').catch(() => '')) !== 'complete'; i++) await sleep(100); };
    await load();
    if (!(await js('!!window.MD_CONFIG && window.MD_CONFIG.demo === true'))) throw new Error('the copy is not in demo mode');
    await js('localStorage.clear();sessionStorage.clear();localStorage.setItem("md-theme","' + theme + '");' + (email ? 'localStorage.setItem("md-email","' + email + '");' : '') + '1');
    await load();
    await js('document.fonts.ready.then(function(){return 1})'); await sleep(250);
  }
  async function shot(file, clipSel) {
    const size = await js('({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,v:document.documentElement.clientWidth,H:innerHeight})');
    let clip;
    if (clipSel) { const r = await js('(function(){var e=document.querySelector(' + JSON.stringify(clipSel) + ');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height}})()'); if (!r || !r.width) return false; clip = Object.assign(r, { scale: 1 }); }
    const modal = await js('!!document.querySelector("#uiDlg .modal,#mkModal:not([hidden]),.modal:not([hidden])")');
    const p = { format: 'png' };
    if (clip) { p.clip = clip; p.captureBeyondViewport = true; } else if (!modal && size.h > size.H) { p.captureBeyondViewport = true; p.clip = { x: 0, y: 0, width: size.v, height: Math.min(size.h, 3200), scale: 1 }; }
    const r = await C.send('Page.captureScreenshot', p);
    fs.writeFileSync(path.join(OUT, file + '.png'), Buffer.from(r.data, 'base64')); log.shots++; return true;
  }
  async function overflow(width) {
    const o = await js('(function(W){var s=document.documentElement.scrollWidth;if(s<=W)return null;var L=[].filter.call(document.body.querySelectorAll("*"),function(e){var r=e.getBoundingClientRect();return r.width&&r.right>W+1&&!(e.parentNode!==document.body&&e.parentNode.getBoundingClientRect().right>W+1)});return {s:s,el:L.slice(0,3).map(function(e){return e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+(typeof e.className==="string"&&e.className?"."+e.className.trim().split(/\\s+/).join("."):"")})}})(' + width + ')');
    if (o) log.overflow.push(where + ' :: scrollWidth ' + o.s + ' > ' + width + ' ' + o.el.join(', '));
  }

  const nav = (skill, ex) => act('nav', { book: 'cam14', test: 't1', skill, ex });
  const tab = (t) => act('tab', { tab: t });
  const has = (sel) => js('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');return !!(e&&e.getClientRects().length)})()');
  // [name, role, steps, selector that must be visible afterwards]
  const STUDENT = 'minhanh@demo.vn', TEACHER = 'teacher@demo.vn', ADMIN = 'admin@demo.vn';
  const SCREENS = [
    ['01-signin', '', async () => {}, '#v-login'],
    ['02-home', STUDENT, async () => {}, '#v-lib'],
    /* the book list, not an exercise: the Library tab when the menu has one, then the Cam 14 card opens its panel */
    ['03-library', STUDENT, async () => { await first('[data-tab="books"]'); await sleep(200); await first('[data-act="lx"][data-l="book"][data-v="cam14"]'); await sleep(400); await js('window.scrollTo(0,0)'); }, '[data-act="lx"][data-l="book"][data-v="cam14"][aria-expanded="true"]'],
    ['04-reading', STUDENT, () => nav('reading', 'r1'), '#submit'],
    ['05-reading-lesson', STUDENT, () => nav('reading', 'rm1'), '.pane.rm,.rmtools'],
    ['06-listening-lesson', STUDENT, () => nav('listening', 'lsx'), '.lsbar,.lsw'],
    ['07-writing', STUDENT, async () => { await nav('writing', 'w2'); await js('(function(){var t=document.querySelector("#v-lib textarea");if(t){t.value="The chart shows how internet access changed between 2005 and 2020 in four countries. Overall, access rose in all of them.";t.dispatchEvent(new Event("input",{bubbles:true}))}})()'); }, '#v-lib textarea'],
    ['08-submit-confirm', STUDENT, async () => { await nav('reading', 'r1'); await first('#submit'); }, '#uiDlg .mbox'],
    ['09-result', STUDENT, async () => { await nav('reading', 'r1'); await first('#submit'); await sleep(200); await first('#uiDlg [data-act="ui-ok"]'); await sleep(600); await js('window.scrollTo(0,0)'); }, '#v-lib'],
    ['10-flashcards', STUDENT, () => tab('cards'), '#v-cards'],
    ['11-errors', STUDENT, () => tab('errors'), '#v-errors'],
    ['12-leaderboard', STUDENT, () => tab('ranks'), '#v-ranks'],
    ['13-settings', STUDENT, () => tab('set'), '#v-set'],
    ['14-classes', TEACHER, () => tab('asg'), '#v-asg'],
    ['15-class-open', TEACHER, async () => { await tab('asg'); await sleep(200); await first('[data-act="cls-open"]'); }, '#v-asg'],
    ['16-dashboard', TEACHER, () => tab('dash'), '#v-dash'],
    ['17-marking', TEACHER, () => tab('mark'), '#v-mark'],
    ['18-marking-box', TEACHER, async () => { await tab('mark'); await sleep(200); await js('(function(){var L=[].slice.call(document.querySelectorAll(\'[data-act="msel"]\')),w=L.filter(function(b){return /Task 1|internet|visitors/i.test(b.textContent)})[0]||L[0];if(w)w.click()})()'); }, '#mkModal'],
    ['19-create', ADMIN, () => tab('create'), '#v-create'],
    ['20-admin-users', ADMIN, () => tab('admin'), '#v-admin'],
    ['21-admin-prizes', ADMIN, () => tab('prize'), '#v-prize'],
  ];

  if (ONLY !== 'effects' && ONLY !== 'extra') for (const width of [390, 1280]) for (const theme of ['light', 'dark']) {
    for (const [name, email, steps, want] of SCREENS) {
      where = name + '-' + width + '-' + theme;
      try {
        await open(email, width, theme, true); await steps(); await sleep(400);
        if (!(await js('(function(){return [].some.call(document.querySelectorAll(' + JSON.stringify(want) + '),function(e){return e.getClientRects().length>0})})()'))) log.missing.push(where + ' :: ' + want + ' not visible');
        await overflow(width); await shot(where);
      } catch (e) { log.missing.push(where + ' :: ' + e.message.split('\n')[0]); }
    }
  }

  /* effects, with motion on: theme switch, hold button (dark), sliding tabs, search box */
  const note = (k, v) => log.effects.push(where + ' :: ' + k + ' = ' + JSON.stringify(v));
  const mouse = (type, x, y) => C.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const centre = (sel) => js('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()');
  if (ONLY !== 'screens' && ONLY !== 'extra') {
    for (const width of [1280, 390]) {
      try {
        where = 'fx-theme-' + width; await open(STUDENT, width, 'light', false);
        await shot(where + '-0', 'header'); await first('#themeBtn'); await sleep(120); await shot(where + '-mid', 'header'); await sleep(600); await shot(where + '-1', 'header');
        note('switch', await js('(function(){var b=document.querySelector("#themeBtn"),s=b.querySelector(".thsw");return {checked:b.getAttribute("aria-checked"),theme:document.documentElement.getAttribute("data-theme"),switchWidth:s?s.getBoundingClientRect().width:null,knob:s?getComputedStyle(s.firstChild).transform:null}})()'));

        where = 'fx-hold-' + width; await open(STUDENT, width, 'dark', false);
        await nav('reading', 'r1'); await sleep(300); await first('#submit'); await sleep(400);
        const b = await centre('#uiDlg [data-act="ui-ok"]');
        if (b) {
          note('button', await js('(function(){var e=document.querySelector(\'#uiDlg [data-act="ui-ok"]\'),s=getComputedStyle(e);return {text:e.textContent,cls:e.className,image:s.backgroundImage,bg:s.backgroundColor,ink:s.color}})()'));
          await shot(where + '-rest', '#uiDlg .mbox');
          if (width > 700) {
            await mouse('mousePressed', b.x, b.y); await sleep(450); await shot(where + '-filling', '#uiDlg .mbox'); await mouse('mouseReleased', b.x, b.y); await sleep(200);
            note('early release keeps the box', await has('#uiDlg .mbox'));
            await mouse('mousePressed', b.x, b.y); await sleep(250); await mouse('mouseMoved', b.x, b.y + 200); await sleep(700); await mouse('mouseMoved', b.x, b.y); await mouse('mouseReleased', b.x, b.y); await sleep(200);
            note('slide off, wait, come back, release keeps the box', await has('#uiDlg .mbox'));
            await mouse('mousePressed', b.x, b.y); await sleep(1200); await mouse('mouseReleased', b.x, b.y); await sleep(500);
            note('full hold closes the box', !(await has('#uiDlg .mbox')));
          } else {
            const touch = (type, pts) => C.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
            await touch('touchStart', [{ x: b.x, y: b.y }]); await sleep(300); await touch('touchEnd', []); await sleep(300);
            note('short touch keeps the box', await has('#uiDlg .mbox'));
            await touch('touchStart', [{ x: b.x, y: b.y }]); await sleep(1300); await touch('touchEnd', []); await sleep(500);
            note('full touch hold closes the box', !(await has('#uiDlg .mbox')));
          }
        } else note('button', 'no confirm box');

        where = 'fx-tabs-' + width; await open(STUDENT, width, 'light', false);
        const pick = await js('(function(){var L=[].filter.call(document.querySelectorAll("#v-lib .subtabs button,#v-lib .ltabs button"),function(x){return x.getClientRects().length&&x.getAttribute("aria-selected")!=="true"});if(!L.length)return false;L[L.length-1].id="shotTab";L[L.length-1].scrollIntoView({block:"center"});return true})()');
        if (pick) {
          await sleep(300); await first('#shotTab'); await sleep(80);
          note('mark gliding at 80 ms', await js('document.querySelectorAll(".glp").length')); await shot(where + '-mid'); await sleep(600);
          note('left after 680 ms', await js('({glp:document.querySelectorAll(".glp").length,gl:document.querySelectorAll(".gl0,.gl1,.gl2").length})')); await shot(where + '-end');
        } else note('tab', 'no other tab found');

        where = 'fx-search-' + width; await open(ADMIN, width, 'light', false);
        await tab('admin'); await sleep(600);
        if (await has('#adQ')) {
          await js('document.querySelector("#adQ").scrollIntoView({block:"center"})'); const w0 = (await centre('#adQ')).w; await shot(where + '-0', '.adtool');
          await js('document.querySelector("#adQ").focus()'); await sleep(500); const w1 = (await centre('#adQ')).w; await shot(where + '-1', '.adtool');
          note('search width before/after focus', [Math.round(w0), Math.round(w1)]);
        } else note('search', '#adQ not on the screen');
        note('uxMorph keyframes parsed', await js('[].some.call(document.styleSheets,function(s){try{return (function f(R){return [].some.call(R,function(r){return r.name==="uxMorph"||(r.cssRules&&f(r.cssRules))})})(s.cssRules)}catch(e){return false}})'));
      } catch (e) { log.missing.push(where + ' :: ' + e.message.split('\n')[0]); }
    }
  }

  /* one-off checks of a change: --extra <file.js> exporting async (tools) => {} */
  if (arg('extra', '')) try { await require(path.resolve(arg('extra')))({ C, open, shot, js, act, nav, tab, first, has, centre, mouse, overflow, sleep, note, at: (w) => { where = w; } }); }
  catch (e) { log.missing.push(where + ' :: ' + e.message.split('\n')[0]); }

  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(log, null, 1));
  console.log('pictures: ' + log.shots + ' in ' + OUT);
  for (const k of ['errors', 'overflow', 'missing', 'effects']) { console.log('--- ' + k + ' (' + log[k].length + ')'); log[k].slice(0, 60).forEach((l) => console.log(l)); }
  await C.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
