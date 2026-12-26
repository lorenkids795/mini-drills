// Adapter: gives the app the same window.claude.use('db') API, backed by Firebase.
// Login is NOT Google. Everyone uses email + password through /api, which returns a Firebase custom token.
// window.MD_USER = { name, email, role, adm } comes from the token claims (the app takes the role from here).
// The admin also gets an adminKey at login, kept for its 12 hours in localStorage 'md-akey' {k, x} (same form as keyPut in index.html) for /api/admin/* (see adminApi in index.html).
// Every 10 minutes (and at start) it asks /api/status whether the account was paused or its email changed.
(function () {
  var C = window.MD_CONFIG || {};
  if (C.demo !== false) return;
  var V = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
  var API = C.api || '/api';
  /* ---------- environment guard (11/2026) ----------
     A STAGING site (a Cloudflare Preview build, C.env = 'staging', written by build.js) never uses production: without its own
     Firebase settings it does not load Firebase at all, and it signs nobody in unless the server (GET /api/env) says it is a
     correctly set up staging deployment on the SAME Firebase project. A production site refuses a server that says staging.
     ENVB = the reason sign-in is refused (shown on the sign-in page). */
  var ENVB = '', STG = C.env === 'staging';
  if (STG && (!C.firebase || C.envError)) ENVB = 'This is the STAGING site and it is not set up yet (' + (C.envError || 'no staging Firebase project') + '). Nothing runs here until the staging setup is finished.';
  var envOk = fetch(API + '/env', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
    window.MD_ENV = d;
    if (ENVB) return;
    if (STG && (d.env !== 'staging' || !d.ok || d.serverProject !== C.firebase.projectId)) ENVB = 'This is the STAGING site, but the server is not a safe staging server' + (d.problems && d.problems.length ? ': ' + d.problems.join('; ') : ' (environment ' + d.env + ', project ' + (d.serverProject || 'none') + ')') + '. Sign-in is off.';
    if (!STG && d.env === 'staging') ENVB = 'This site is set up for production but the server is a staging server. Sign-in is off.';
  }, function () { if (STG && !ENVB) ENVB = 'This is the STAGING site and its server could not be checked. Sign-in is off.'; })
    .then(function () { envShow(); });
  function envShow() {
    if (STG && document.body && !document.getElementById('mdStg')) {
      var b = document.createElement('div');
      b.id = 'mdStg'; b.setAttribute('role', 'status');
      b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:90;background:#8a5512;color:#fff;font:600 11px/1.4 system-ui,sans-serif;padding:4px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none;max-width:calc(100vw - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      document.body.style.paddingBottom = '40px'; // room under the page so the badge never covers a button or text
      b.textContent = 'STAGING · ' + ((C.firebase && C.firebase.projectId) || 'not set up') + ' · made-up test data only';
      document.body.appendChild(b);
    }
    var m = document.getElementById('authMsg');
    if (ENVB) waitOff();
    if (ENVB && m) { m.textContent = ENVB; m.setAttribute('role', 'alert'); }
  }
  /* ---------- waiting for sign-in ---------- */
  var busyBtn = null; // the Sign in button that stays off until the app opens or something fails
  function later(fn, ms) { return window.setTimeout ? window.setTimeout(fn, ms) : 0; }
  function waitOff() { var v = document.getElementById('v-login'); if (v && v.removeAttribute) v.removeAttribute('data-wait'); }
  function note(text, calm) {
    var m = document.getElementById('authMsg'); if (!m) return;
    m.textContent = text || ''; m.style.color = calm ? 'var(--muted)' : '';
  }
  function busyOff() { if (busyBtn) { busyBtn.disabled = false; busyBtn = null; } }
  // whoami did not answer in time: show the sign-in page again with a way to retry
  function signSlow(retry) {
    busyOff(); waitOff();
    note('The server is taking too long to sign you in. Check your internet and try again.');
    var m = document.getElementById('authMsg'); if (!m || !m.parentNode || document.getElementById('mdRetry')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'mdRetry'; b.className = 'lgalt'; b.textContent = 'Try again';
    b.onclick = function () { b.parentNode.removeChild(b); note('Signing you in…', true); retry(); };
    m.parentNode.insertBefore(b, m.nextSibling);
  }
  function load(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = base + src; s.onload = ok; s.onerror = no;
      document.head.appendChild(s);
    });
  }
  // a staging site without its own Firebase settings never loads Firebase (it waits for ever: nothing signs in, nothing is read)
  var ready = (STG && ENVB) ? new Promise(function () {}) : load('firebase-app-compat.js')
    .then(function () { return Promise.all([load('firebase-auth-compat.js'), load('firebase-firestore-compat.js')]); })
    .then(function () { firebase.initializeApp(C.firebase); return firebase; });

  var resolveDb, dbPromise = new Promise(function (r) { resolveDb = r; });
  window.claude = {
    use: function (name) {
      if (name === 'db') return dbPromise;
      return Promise.reject({ code: 'not_granted' });
    }
  };

  function post(path, body) {
    return envOk.then(function () { if (ENVB) throw new Error(ENVB); return postNow(path, body); });
  }
  function postNow(path, body) {
    return fetch(API + '/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var bad = new Error(d.error || 'Something went wrong. Try again.'); bad.status = r.status; throw bad; }
        return d;
      });
    }, function () { throw new Error('No connection. Check your internet and try again.'); });
  }
  // k = '' : forget it (sign-out, or an account without this key). The sessionStorage copies of older versions are removed too.
  function keyKeep(n, k) {
    try { sessionStorage.removeItem(n); } catch (e) {}
    try { if (k) localStorage.setItem(n, JSON.stringify({ k: k, x: Date.now() + 43200000 })); else localStorage.removeItem(n); } catch (e) {}
  }
  function keysForget() { keyKeep('md-akey', ''); keyKeep('md-skey', ''); }
  function enter(res) {
    keyKeep('md-akey', res.adminKey);
    // teachers and admin: staffKey for /api/audio (feedback, lesson) and the staff AI tools (see staffApi in index.html)
    keyKeep('md-skey', res.staffKey);
    return ready.then(function (fb) { return fb.auth().signInWithCustomToken(res.token); });
  }

  /* ---------- login UI ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function field(label, input) { return h('label', { 'class': 'field' }, [document.createTextNode(label), input]); }
  function inp(id, type, ph, ac) {
    return h('input', { id: id, name: id, type: type, placeholder: ph || '', autocomplete: ac || 'off', required: 'required' });
  }

  function ui() {
    var card = document.querySelector('#v-login .login');
    if (!card || document.getElementById('mdAuth')) return;
    // Sign-in v2: no Student / Teacher tabs; the role is switched by the text links (see the sign-in spec)
    var root = h('div', { id: 'mdAuth' });
    var msg = h('p', { 'class': 'msg', id: 'authMsg', 'aria-live': 'polite' });
    var say = function (t, ok) { msg.textContent = t || ''; msg.style.color = ok ? 'var(--good, #12703f)' : ''; };

    /* student: sign in */
    var sEmail = inp('sEmail', 'email', 'you@example.com', 'email');
    var sPass = inp('sPass', 'password', '', 'current-password');
    var sBtn = h('button', { type: 'submit', 'class': 'lgbtn', text: 'Sign in' });
    var sForgot = h('p', { 'class': 'h', text: 'Forgot your password? Ask your teacher for a new one.' });
    var formIn = h('form', {}, [field('Email', sEmail), field('Password', sPass), sForgot, sBtn]);
    var toReg = h('button', { type: 'button', 'class': 'lgalt', text: 'First time here? Create your password' });
    var toTeach = h('button', { type: 'button', 'class': 'lglink', text: 'Teacher sign in' });

    /* student: first time */
    var rCode = h('input', { id: 'rCode', name: 'rCode', type: 'text', placeholder: 'e.g. AB2C3D4E', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '12', required: 'required' });
    var rFind = h('button', { type: 'button', 'class': 'lgalt', text: 'Find my class' });
    var rHint = h('p', { 'class': 'h', text: 'Your teacher gives you this code or a join link.' });
    var rTitle = h('p', { 'class': 'h', 'aria-live': 'polite' });
    var rName = h('select', { id: 'rName', name: 'rName', required: 'required', disabled: 'disabled' }, [h('option', { value: '', text: 'Find your class first' })]);
    var rKnown = h('p', { 'class': 'h', text: 'Did your teacher add your email already? Ask them for your first password, then sign in.' });
    var codeBoxes = [field('Class code', rCode), rFind, rHint, rTitle, field('Your name', rName)];
    var rEmail = inp('rEmail', 'email', 'you@example.com', 'email');
    var rPass = inp('rPass', 'password', 'At least 6 characters', 'new-password');
    var rBtn = h('button', { type: 'submit', 'class': 'lgbtn', text: 'Create my password' });
    var formReg = h('form', { hidden: 'hidden' }, [
      codeBoxes[0], codeBoxes[1], codeBoxes[2], codeBoxes[3], codeBoxes[4], rKnown, field('Your email', rEmail), field('Choose a password', rPass), rBtn]);
    var toIn = h('button', { type: 'button', 'class': 'lgalt', hidden: 'hidden', text: 'I already have a password' });

    /* teacher: sign in */
    var tEmail = inp('tEmail', 'email', 'you@example.com', 'email');
    var tPass = inp('tPass', 'password', '', 'current-password');
    var tBtn = h('button', { type: 'submit', 'class': 'lgbtn', text: 'Sign in' });
    var formT = h('form', { hidden: 'hidden' }, [field('Email', tEmail), field('Password', tPass), tBtn]);
    var toStu = h('button', { type: 'button', 'class': 'lglink', hidden: 'hidden', text: 'Sign in as student' });
    // no teacher first-time form: teacher passwords are set by the admin (Admin › Teachers / Users), the server refuses teacher sign-ups

    [formIn, formReg, formT, msg, toReg, toIn, toTeach, toStu].forEach(function (x) { root.appendChild(x); });
    var host = document.querySelector('#loginForm');
    card.insertBefore(root, host || null);
    var vl = document.getElementById('v-login'); if (vl && vl.setAttribute) vl.setAttribute('data-ready', ''); // the box is complete: show it

    function normCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function resetNames(txt) {
      rName.innerHTML = ''; rName.appendChild(h('option', { value: '', text: txt })); rName.disabled = true;
    }
    // one look-up per code (the server limits them): the answer is kept; a failed or refused-for-now look-up may be tried again
    var seen = {};
    function fetchNames(code) {
      if (!seen[code]) seen[code] = fetch(API + '/names?code=' + encodeURIComponent(code)).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { d._ok = r.ok; if (!r.ok && (r.status === 429 || r.status >= 500)) delete seen[code]; return d; });
      }, function (e) { delete seen[code]; throw e; });
      return seen[code];
    }
    // the name list is ready: move on to it, unless the person is already somewhere else
    function toName() {
      var a = document.activeElement;
      if (rName.focus && (!a || a === rCode || a === rFind || a === document.body)) rName.focus();
    }
    var shownCode = '';
    function findClass() {
      var code = normCode(rCode.value); rCode.value = code;
      if (code.length < 6) { rTitle.textContent = ''; say('Type the class code from your teacher.'); return Promise.resolve(); }
      if (code === shownCode && !rName.disabled) return Promise.resolve(); // already listed: keep the chosen name
      shownCode = code; rTitle.textContent = ''; rFind.disabled = true; resetNames('Finding your class...'); say('');
      return fetchNames(code).then(function (d) {
        if (shownCode !== code) return; // another code was looked up meanwhile
        if (!d._ok) { resetNames('Find your class first'); say(d.error || 'This class code is not valid.'); return; }
        var list = Array.isArray(d.names) ? d.names : [];
        rTitle.textContent = 'Class: ' + (d.title || '');
        if (!list.length) { resetNames('No names left'); say('Everyone in ' + (d.title || 'this class') + ' already has an account. Sign in, or ask your teacher.'); return; }
        resetNames('Choose your name'); rName.disabled = false;
        list.forEach(function (n) { rName.appendChild(h('option', { value: n.id, text: n.name })); });
        say(''); toName();
      }, function () { if (shownCode !== code) return; resetNames('Find your class first'); say('Could not load the class list. Check your internet.'); })
        .then(function () { if (shownCode === code) rFind.disabled = false; });
    }
    rCode.addEventListener('change', function () { if (normCode(rCode.value).length >= 8) findClass(); });
    rFind.onclick = function () { findClass(); };
    rCode.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.keyCode === 13) { ev.preventDefault(); findClass(); } });

    function show(which) {
      formIn.hidden = which !== 'student'; toReg.hidden = which !== 'student'; toTeach.hidden = which !== 'student';
      formReg.hidden = which !== 'reg'; toIn.hidden = which !== 'reg';
      formT.hidden = which !== 'teacher'; toStu.hidden = which !== 'teacher';
      var h1 = card.querySelector && card.querySelector('h1');
      if (h1) h1.textContent = which === 'reg' ? 'Create your password' : which === 'teacher' ? 'Teacher sign in' : 'Sign in';
      say('');
    }
    toTeach.onclick = function () { show('teacher'); };
    toStu.onclick = function () { show('student'); };
    toReg.onclick = function () { show('reg'); };
    toIn.onclick = function () { show('student'); };
    show('student');
    // class join link (?join=CODE): keep the code for after sign-in, then open "First time here?" with the class chosen
    // (the student still picks their own name from the class list; an existing account just signs in)
    var jm = /[?&]join=([A-Za-z0-9]{6,12})/.exec(location.search || '');
    if (jm) {
      var jcode = jm[1].toUpperCase();
      try { sessionStorage.setItem('md-join', jcode); } catch (e) {}
      fetch(API + '/join?code=' + encodeURIComponent(jcode)).then(function (r) { return r.json().then(function (d) { d._ok = r.ok; return d; }); }).then(function (d) {
        if (!d._ok) { say(d.error || 'This join link is not valid.'); try { sessionStorage.removeItem('md-join'); } catch (e) {} return; }
        show('reg'); rCode.value = jcode;
        findClass().then(function () {
          if (!rName.disabled) say('Joining ' + d.title + ': choose your name, then create your password. Already have an account? Press "I already have a password".', true);
        });
      }, function () { say('Could not check the join link. Check your internet.'); });
    }
    // signed out by the status check: say why
    var ended = '';
    try { ended = sessionStorage.getItem('md-ended') || ''; sessionStorage.removeItem('md-ended'); } catch (e) {}
    if (ended === 'moved') say('Your email was changed by the admin. Sign in with your new email.');
    else if (ended === 'off') say('Your account is paused. Ask your teacher.');
    else if (ended === 'kicked') say('Your account was removed. To come back, choose "First time here? Create your password".');
    else if (ended === 'role') say('Your account type was changed by the admin. Sign in again to open the right workspace.');
    else if (ended === 'norole') say('This account is not set up yet. Ask the admin.');

    function run(btn, fn) {
      btn.disabled = true; busyBtn = btn; note('Signing you in…', true);
      fn().then(function () {
        // the app opens from onAuthStateChanged; if nothing happens, give the button back
        say('Signing you in…', true);
        later(function () { if (busyBtn !== btn) return; busyOff(); msg.style.color = ''; say('Taking longer than usual. Reload the page.'); }, 15000);
      }, function (e) { busyOff(); msg.style.color = ''; say(e && e.message || 'Something went wrong.'); });
    }
    formIn.onsubmit = function (ev) {
      ev.preventDefault();
      run(sBtn, function () { return post('login', { email: sEmail.value, password: sPass.value }).then(enter); });
    };
    formReg.onsubmit = function (ev) {
      ev.preventDefault();
      run(rBtn, function () {
        var code = normCode(rCode.value);
        return post('register', { nameId: rName.value, code: code, email: rEmail.value, password: rPass.value }).then(enter, function (e) {
          delete seen[code]; shownCode = ''; // the name may have just been taken: "Find my class" asks for a fresh list
          // 409 about the name itself ("That name ..."): fetch the list once now; email and password stay, the name is chosen again
          if (e.status !== 409 || !/^That name /.test(e.message) || normCode(rCode.value) !== code) throw e;
          return findClass().then(function () {
            throw new Error(rName.disabled ? msg.textContent || e.message : 'That name is no longer available. Choose your name again.');
          });
        });
      });
    };
    formT.onsubmit = function (ev) {
      ev.preventDefault();
      run(tBtn, function () { return post('login', { email: tEmail.value, password: tPass.value }).then(enter); });
    };
  }

  /* ---------- teacher: reset a student's password (inside the Students tab; the admin uses the Admin tab) ---------- */
  function resetUi() {
    var pad = document.querySelector('#v-roster .pad');
    if (!pad || document.getElementById('mdReset')) return;
    var tg = inp('rsTarget', 'email', 'student@example.com', 'off');
    var np = inp('rsNew', 'password', 'At least 6 characters', 'new-password');
    var ap = inp('rsMine', 'password', 'Your own password', 'current-password');
    var btn = h('button', { type: 'submit', 'class': 'btn pri', text: 'Set password' });
    var m = h('p', { 'class': 'saved', 'aria-live': 'polite' });
    var f = h('form', { id: 'mdReset', style: 'display:flex;flex-direction:column;gap:12px;max-width:420px;margin-top:22px' }, [
      h('h3', { text: 'Set a student password' }),
      h('p', { 'class': 'h', text: 'For a new student whose email you added, or one who forgot their password. Type the email and a password, then give it to them.' }),
      field('Student email', tg), field('Password for the student', np), field('Your own password (to confirm it is you)', ap), btn, m]);
    pad.appendChild(f);
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var me = (window.MD_USER && window.MD_USER.email) || '';
      btn.disabled = true; m.textContent = ''; m.style.color = '';
      post('reset', { email: me, password: ap.value, target: tg.value, newPassword: np.value }).then(function () {
        m.textContent = 'Done. ' + tg.value.trim().toLowerCase() + ' can sign in with this password.';
        tg.value = ''; np.value = ''; ap.value = '';
      }, function (e) { m.textContent = e && e.message || 'Something went wrong.'; m.style.color = 'var(--bad, #b42323)'; })
        .then(function () { btn.disabled = false; });
    };
  }

  /* ---------- a signed-in student changes their own password (the dialog is in index.html) ----------
     Rejects with {status, code, message}; status 0 = no answer from the server. Nothing is stored or logged. */
  function pwFail(status, code, message) { return { status: status, code: code || '', message: message || '' }; }
  window.MD_CHANGEPW = function (oldPassword, newPassword) {
    // 30 s without a full answer = status 0; the first of answer / time limit wins, a later answer changes nothing
    return new Promise(function (ok, no) {
      var over = false, ctl = window.AbortController ? new window.AbortController() : null;
      var timer = later(function () { over = true; if (ctl) ctl.abort(); no(pwFail(0)); }, 30000);
      var end = function (fn, v) { if (over) return; over = true; if (window.clearTimeout) window.clearTimeout(timer); fn(v); };
      var offline = function () { throw pwFail(0); };
      ready.then(function (fb) {
        var cu = fb.auth().currentUser; if (!cu) throw pwFail(401);
        return cu.getIdToken().then(function (tok) {
          if (over) return; // the time limit passed while waiting: send nothing
          return fetch(API + '/changepw', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ oldPassword: oldPassword, newPassword: newPassword }), signal: ctl ? ctl.signal : undefined })
            .then(function (r) {
              return r.json().catch(function () { return {}; }).then(function (d) {
                if (!r.ok || d.ok !== true) throw pwFail(r.status, d.code, d.error);
              });
            }, offline);
        }, offline);
      }).then(function () { if (!over && window.MD_USER) window.MD_USER.tmpPw = false; end(ok); },
        function (e) { end(no, e && e.status !== undefined ? e : pwFail(0)); });
    });
  };

  /* ---------- session ---------- */
  // Paused or moved (email changed by the admin): sign out and show why on the sign-in page.
  function checkStatus(fb, em) {
    var cu = fb.auth().currentUser; if (!cu) return;
    cu.getIdToken().then(function (tok) { return fetch(API + '/status', { headers: { Authorization: 'Bearer ' + tok } }); }).then(function (r) { return r.json(); }).then(function (d) {
      var why = d && d.moved ? 'moved' : d && d.off ? 'off' : d && d.kicked ? 'kicked' : '';
      if (!why) return;
      try { keysForget(); sessionStorage.setItem('md-ended', why); localStorage.removeItem('md-email'); } catch (e) {}
      fb.auth().signOut().then(function () { location.reload(); });
    }, function () { /* offline: try again next time */ });
  }
  function start() {
    ui();
    resetUi();
    envShow();
    // a saved session is only used once the environment check passed (staging: same project, safe server)
    Promise.all([ready, envOk]).then(function (r) { var fb = r[0];
      if (ENVB) { try { fb.auth().signOut(); } catch (e) {} envShow(); return; }
      var first = true, timer = null;
      fb.auth().onAuthStateChanged(function (u) {
        if (u) {
          u.getIdTokenResult().then(function (t) {
            var em = String(t.claims.em || '').toLowerCase();
            if (!em) { fb.auth().signOut(); return; }
            try { localStorage.setItem('md-email', em); } catch (e) {}
            // the role comes from the token, checked against the server (whoami): an old session (claims from before the admin changed
            // the account) or an unknown role never starts the app as a student; it signs out and says why
            var cr = String(t.claims.role || ''), KNOWN = { teacher: 1, assistant: 1, student: 1 };
            var end = function (why) {
              try { keysForget(); sessionStorage.setItem('md-ended', why); localStorage.removeItem('md-email'); } catch (e) {}
              fb.auth().signOut().then(function () { location.reload(); });
            };
            var go = function (tmpPw) {
              // tmpPw: the password was set by a teacher / the admin, so the app asks the student to change it
              window.MD_USER = { name: t.claims.nm || '', email: em, role: cr, adm: t.claims.adm === true, tmpPw: tmpPw === true };
              var rf = document.getElementById('mdReset');
              if (rf && window.MD_USER.adm) rf.hidden = true;
              resolveDb(fb.firestore());
              checkStatus(fb, em);
              if (!timer) timer = setInterval(function () { checkStatus(fb, em); }, 600000);
            };
            var check = function () {
              var over = false, slow = later(function () { over = true; signSlow(check); }, 15000);
              fetch(API + '/whoami', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t.token }, body: '{}' })
                .then(function (r) { return r.json().then(function (d) { d._ok = r.ok; return d; }); })
                .then(function (d) {
                  if (over) return; if (window.clearTimeout) window.clearTimeout(slow);
                  if (!d._ok) { if (KNOWN[cr]) go(); else end('norole'); return; } // server busy / old server: the token's role, if known
                  if (!d.role) { end('norole'); return; }
                  if (d.role !== cr || !!d.adm !== (t.claims.adm === true)) { end('role'); return; }
                  go(d.tmpPw);
                }, function () { if (over) return; if (window.clearTimeout) window.clearTimeout(slow); if (KNOWN[cr]) go(); else end('norole'); }); // offline: the token's role, if known
            };
            check();
          });
        } else if (first) {
          // no saved session: forget a stale local email once, then show the login page
          var had = '';
          try { had = localStorage.getItem('md-email') || ''; localStorage.removeItem('md-email'); } catch (e) {}
          if (had) waitOff(); // the sign-in page is already there, under the loading screen
        }
        first = false;
      });
      document.addEventListener('click', function (ev) {
        var t = ev.target.closest && ev.target.closest('[data-act="logout"],#btnLogout,.logout');
        if (t) {
          try { keysForget(); localStorage.removeItem('md-email'); } catch (e) {}
          var again = function () { location.reload(); };
          fb.auth().signOut().then(again, again);
        }
      }, true);
    }).catch(function () {
      var m = document.getElementById('authMsg');
      busyOff(); waitOff();
      if (m) m.textContent = 'Could not start sign-in. Check your internet and reload the page.';
    });
  }
  // the form is built at once (the page above this script is parsed), not after the large app script: no half-drawn sign-in page
  if (document.readyState === 'loading') { ui(); document.addEventListener('DOMContentLoaded', start); } else start();
})();
