/* md-hw.js — ONE set of homework rules (11/2026, D3 + D4), used by the app (teacher, admin, student) and by the server
   (Homework Assistant, functions/api/[[path]].js imports this file). ES5, no DOM. Change a rule here and both sides change.

   One attempt (attState):
     'complete'   = every required question answered and submitted (new attempts record answered / required),
                    or a Writing / Speaking submission (handed in; marking is a separate thing),
                    or an older attempt that proves it: full score (every answer right), or a multi-stage Reading lesson
                    (the app made the student answer every item before moving on);
     'incomplete' = submitted with blank required questions ("Submitted · Incomplete (3/5 answered)");
     'unverified' = an older attempt (before answered / required were saved) that cannot prove every question was answered
                    ("Legacy · Unverified"). Never counted as complete; nothing old is rewritten.
   One part of an assignment (a Library exercise, or an external task with its screenshot):
     'done' (complete on time) · 'late' (complete after the deadline, still counted, shown apart) · 'incomplete' ·
     'unverified' · 'none' (nothing yet). Only attempts made on or after the send date count, so an older attempt of the
     same exercise never counts for a newer assignment. The deadline includes a late pass (day / week).
   (11/2026, assignment-scoped) Each assignment occurrence has its own window [send date, deadline + late pass]:
     - an attempt made from an assignment carries asg = that assignment's id: it counts for THAT assignment only;
     - its time = sts (server time written by Firestore, rules: sts == request.time) when present, else ts (older attempts);
     - complete by the deadline = 'done'; complete after the deadline but inside the late-pass extension = 'late';
     - after the window: never credited (rules refuse new linked attempts; an older unlinked one is flagged 'unverified');
     - an attempt without asg (older, or free practice) counts only inside the window, and only when no other assignment
       of the same class with the same exercise (o.sib) was open at that time; otherwise it is flagged, never guessed.
   (31/12/2026, class change) roster.moves = [{from, to, at}] (written by the server only). The class a student was in at
   time t = `from` of the first move after t, else the current class. An assignment whose deadline passed while the student
   was in another class is not counted as missing (asgEval o.out); work that is complete still counts.
   Separate from all this: Passed (score >= 70%, PASS_PCT in index.html) and the personal goal. Completed ≠ Passed. */
(function (root) {
  'use strict';
  var PASS_DAYS = { day: 1, week: 7 };
  function num(x) { x = Number(x); return isFinite(x) ? x : 0; }
  function nEm(e) { return String(e || '').trim().toLowerCase(); }

  function attState(a) {
    if (!a) return 'none';
    if (a.kind === 'submission') return 'complete';
    if (a.required != null && num(a.required) > 0) return num(a.answered) >= num(a.required) ? 'complete' : 'incomplete';
    var t = num(a.total);
    if (t > 0 && num(a.score) >= t) return 'complete';
    if (a.stages && a.stages.length) return 'complete';
    return 'unverified';
  }
  // a time in ms: number, Firestore Timestamp (toMillis / seconds), or an ISO string (REST timestampValue)
  function ms(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v === 'object' && v.seconds != null) return num(v.seconds) * 1000 + Math.floor(num(v.nanoseconds) / 1e6);
    var t = Date.parse(String(v)); return isFinite(t) ? t : num(v);
  }
  function tOf(a) { var s = ms(a && a.sts); return s > 0 ? s : num(a && a.ts); }
  function byTs(x, y) { return tOf(x) - tOf(y); }
  function dueOf(a, pass) { var k = pass && (pass.kind || pass); return num(a.due) + (PASS_DAYS[k] ? PASS_DAYS[k] * 864e5 : 0); }

  // does attempt x belong to this assignment occurrence? 'credit' | 'flag' (shown as unverified, never counted) | 'skip'
  // w = {id, start, base (deadline), due (deadline + pass), sib: other assignments [{id, start, due, ex[]}] of the same class}
  function linkOf(x, id, w) {
    var t = tOf(x), asg = x.asg == null ? '' : String(x.asg);
    if (x.ex !== id || t < w.start) return 'skip';
    if (asg) return asg !== String(w.id == null ? '' : w.id) ? 'skip' : (t <= w.due ? 'credit' : 'flag');
    var other = (w.sib || []).some(function (s) { return s && String(s.id) !== String(w.id == null ? '' : w.id) && (s.ex || []).indexOf(id) >= 0 && t >= num(s.start) && t <= num(s.due); });
    if (t <= w.due) return other ? 'flag' : 'credit';
    return other || ms(x.sts) > 0 ? 'skip' : 'flag'; // after the window: another assignment's work, new free practice, or an older late attempt (flagged)
  }
  // one Library exercise: attempts = this student's attempts (any exercise). w as in linkOf; numbers = an old caller (start, due)
  function exPart(id, attempts, w, due) {
    if (typeof w !== 'object' || !w) w = { id: '', start: num(w), base: num(due), due: num(due), sib: [] };
    var base = w.base == null ? w.due : w.base, C = [], F = [], i, s;
    (attempts || []).forEach(function (a) { if (!a) return; var k = linkOf(a, id, w); if (k === 'credit') C.push(a); else if (k === 'flag') F.push(a); });
    C.sort(byTs); F.sort(byTs);
    if (!C.length && !F.length) return { kind: 'ex', id: id, st: 'none' };
    for (i = 0; i < C.length; i++) if (attState(C[i]) === 'complete') return { kind: 'ex', id: id, st: tOf(C[i]) <= base ? 'done' : 'late', at: tOf(C[i]) };
    var best = null;
    for (i = 0; i < C.length; i++) { s = attState(C[i]); if (s === 'incomplete' && (!best || num(C[i].answered) >= num(best.answered))) best = C[i]; }
    if (best) return { kind: 'ex', id: id, st: 'incomplete', at: tOf(best), answered: num(best.answered), required: num(best.required) };
    var L = C.concat(F).sort(byTs);
    return { kind: 'ex', id: id, st: 'unverified', at: tOf(L[L.length - 1]), why: C.length ? 'legacy' : 'outside' };
  }
  // screenshots of one hwdone record by task id (old records: "shot" = task x1)
  function shots(hw) {
    var o = {}, ok = function (x) { return !!(x && (x.url || num(x.ts))); };
    if (hw && ok(hw.shot)) o.x1 = hw.shot;
    if (hw && hw.shots && typeof hw.shots === 'object') Object.keys(hw.shots).forEach(function (k) { if (ok(hw.shots[k])) o[k] = hw.shots[k]; });
    return o;
  }
  // base = the deadline, due = deadline + late pass. A screenshot after the window (older data) is flagged, never counted.
  function extPart(x, sh, due, base) {
    var s = sh[x.id] || null, t = s ? ms(s.ts) : 0;
    if (base == null) base = due;
    if (!s) return { kind: 'ext', id: x.id, st: 'none' };
    var r = { kind: 'ext', id: x.id, st: !t || t <= base ? 'done' : t <= due ? 'late' : 'unverified', at: t, shot: s };
    if (t > due) r.why = 'outside';
    return r;
  }
  function ok(p) { return p.st === 'done' || p.st === 'late'; }

  // the class the student was in at time t, from the move history; null = no move after t (the current class)
  function clsWas(moves, t) {
    var best = null;
    (Array.isArray(moves) ? moves : []).forEach(function (m) {
      if (m && typeof m.from === 'string' && num(m.at) > t && (!best || num(m.at) < num(best.at))) best = m;
    });
    return best ? best.from : null;
  }
  // true = the student was not in this assignment's class at its deadline (pass to asgEval as o.out)
  function notMine(moves, a) {
    var c = clsWas(moves, num(a && a.due));
    return c !== null && c.trim().toLowerCase() !== String(a.cls || '').trim().toLowerCase();
  }

  // assignments still using any of these exercise ids (as in a.ex): deadline + the longest late pass not over yet,
  // not-yet-sent ones included. -> [{id, cls, name, due}], earliest deadline first
  function liveUse(asgs, ids, now) {
    var t = now || Date.now(), want = ids || [];
    return (asgs || []).filter(function (a) {
      return a && num(a.due) + PASS_DAYS.week * 864e5 > t && (a.ex || []).some(function (x) { return want.indexOf(x) >= 0; });
    }).map(function (a) { return { id: a.id, cls: String(a.cls || ''), name: String(a.name || ''), due: num(a.due) }; }).sort(function (x, y) { return x.due - y.due; });
  }

  // the number for a NEW external task (id 'x' + n): above every id in use and every id that already has a screenshot, so a
  // new task never inherits the screenshot of a removed one. hwdones = the hwdone records of this assignment (all students).
  // Ids are x1..x999 (other keys are ignored): past 999 the lowest number still free is taken; 0 = none left.
  function extNext(ext, hwdones) {
    var max = 0, n, used = {}, see = function (id) { var m = /^x([1-9]\d{0,2})$/.exec(String(id || '')); if (m) { used[m[1]] = 1; max = Math.max(max, num(m[1])); } };
    (ext || []).forEach(function (x) { if (x) see(x.id); });
    (hwdones || []).forEach(function (hw) { Object.keys(shots(hw)).forEach(see); });
    if (max < 999) return max + 1;
    for (n = 1; n <= 999; n++) if (!used[n]) return n;
    return 0;
  }
  // gives every external task of `list` its id, in place (the ONE rule, used by the teacher form and the server). had = the saved
  // tasks, docs = the hwdone records of this assignment. Ids are x1..x999; a stored id of an older form is kept as long as its
  // task is there. Stored ids are all given out first, then new numbers, so the order of the list does not matter; the same id
  // is never given twice. A task sent without an id takes the saved task with the same link, else the saved task at its place.
  // A new number is never one of another task or of a screenshot already sent (also for a removed task). false = none left.
  function extAssign(had, list, docs) {
    var shot = {}, taken = {}, got = [];
    var link = function (x) { return String((x && x.link) || '').trim(); };
    var sent = function (x) { return String(x.id || ''); };
    var old = function (v) { return had.some(function (o) { return o.id === v; }); };
    var take = function (i, id) { if (!got[i] && !taken[id]) { got[i] = id; taken[id] = 1; } };
    (docs || []).forEach(function (d) { Object.keys(shots(d)).forEach(function (k) { shot[k] = 1; }); });
    list.forEach(function (x, i) { if (old(sent(x))) take(i, sent(x)); });
    list.forEach(function (x, i) { if (/^x[1-9]\d{0,2}$/.test(sent(x)) && !shot[sent(x)]) take(i, sent(x)); });
    list.forEach(function (x, i) { if (!sent(x)) had.some(function (o) { if (taken[o.id] || link(o) !== link(x)) return false; take(i, o.id); return true; }); });
    list.forEach(function (x, i) { if (!sent(x) && old('x' + (i + 1))) take(i, 'x' + (i + 1)); });
    list.forEach(function (x, i) { if (got[i]) x.id = got[i]; });
    return list.every(function (x, i) {
      if (got[i]) return true;
      // numbers already given out and the saved ones; what was sent for a task still waiting for its number does not count
      var n = extNext(had.concat(list.filter(function (y, j) { return !!got[j]; })), docs);
      if (!n) return false;
      x.id = got[i] = 'x' + n;
      return true;
    });
  }
  // what saving `rec` over `old` can take away from students (both with start, due, ex, ext). Times within a minute = the same
  function extIds(a) { return Array.isArray(a.ext) ? a.ext.map(function (x, i) { return String((x && x.id) || 'x' + (i + 1)); }) : (a.type === 'external' ? ['x1'] : []); }
  function asgDiff(old, rec) {
    if (!old || !rec) return { startLater: false, dueEarlier: false, exGone: [], extGone: [] };
    var ex = rec.ex || [], ids = extIds(rec);
    return {
      startLater: num(rec.start) - num(old.start) >= 60000,
      dueEarlier: num(old.due) - num(rec.due) >= 60000,
      exGone: (old.ex || []).filter(function (x) { return ex.indexOf(x) < 0; }),
      extGone: extIds(old).filter(function (x) { return ids.indexOf(x) < 0; })
    };
  }

  // ONE set of rules for saving an assignment (teacher form and /api/hwa/asg).
  // inp = {cls, name, start, due, ex[], ext[{id, link, src, note}]}; old = the saved record (start, due, ex, ext) or null;
  // ctx = {now, exOf(id) -> {title, skill, kind, audio | hasAudio | dl, dlMode} or null}. -> {rec, err, at}
  // rec has no ts / by. at = 'due' | 'name' | 'ex' | 'ext' | 'ext<index>'. What the old record already holds is never refused
  // (long name, many parts, long link, a lesson without a recording), so an older assignment can still be edited and saved.
  var MAX_NAME = 80, MAX_EX = 40, MAX_EXT = 10, MAX_LINK = 500, MAX_AHEAD = 366 * 864e5, FAR = 'Choose a deadline within one year.';
  function asgRec(inp, old, ctx) {
    var r = inp || {}, o = old || null, now = (ctx && ctx.now) || Date.now(), exOf = (ctx && ctx.exOf) || function () { return null; };
    var no = function (err, at) { return { rec: null, err: err, at: at }; };
    var trim = function (v) { return String(v == null ? '' : v).trim(); };
    var start = num(r.start), due = num(r.due), name = trim(r.name), hadEx = (o && o.ex) || [], hadExt = (o && Array.isArray(o.ext) && o.ext) || [];
    if (!isFinite(Number(r.start)) || !isFinite(Number(r.due))) return no(FAR, 'due');
    if (!(start > 0 && due > start)) return no('The deadline must be after the send date.', 'due');
    if (due > now + MAX_AHEAD && (!o || Math.abs(due - num(o.due)) >= 60000)) return no(FAR, 'due');
    if (due < now && (!o || Math.abs(due - num(o.due)) >= 60000)) return no('This deadline has already passed. Pick a later date or time.', 'due');
    if (name.length > MAX_NAME && name !== trim(o && o.name)) return no('The name can have at most ' + MAX_NAME + ' characters.', 'name');
    var ex = [], seen = {}, i, id, e;
    for (i = 0; i < (r.ex || []).length; i++) {
      id = String(r.ex[i] || '');
      if (!id || seen[id]) continue;
      if (hadEx.indexOf(id) < 0) {
        if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return no('One exercise could not be read. Remove it and add it again.', 'ex');
        e = /^c_/.test(id) ? exOf(id) : null; // built-in exercises have their own audio
        if (e && e.kind === 'dictation' && !(e.dl ? e.dl.homework : e.dlMode === 'homework')) return no('“' + (e.title || id) + '” is a practice Dictation, so it cannot be given as homework.', 'ex');
        if (e && e.skill === 'listening' && !(e.hasAudio === true || trim(e.audio || (e.dl && e.dl.audio)))) return no('“' + (e.title || id) + '” has no recording, so it cannot be given as homework.', 'ex');
      }
      seen[id] = 1; ex.push(id);
    }
    if (ex.length > MAX_EX && ex.length > hadEx.length) return no('At most ' + MAX_EX + ' exercises in one assignment.', 'ex');
    var L = r.ext || [], ext = [], used = {};
    if (L.length > MAX_EXT && L.length > hadExt.length) return no('At most ' + MAX_EXT + ' external tasks in one assignment.', 'ext');
    for (i = 0; i < L.length; i++) {
      var x = L[i] || {}, link = trim(x.link), xid = /^x\d{1,3}$/.test(String(x.id || '')) ? String(x.id) : 'x' + (i + 1);
      var kept = hadExt.some(function (h) { return h && h.link === link; });
      if (!/^https?:\/\/[^\s<>"']+$/i.test(link)) return no('External task ' + (i + 1) + ': paste the full link, starting with https://', 'ext' + i);
      if (link.length > MAX_LINK && !kept) return no('External task ' + (i + 1) + ': this link is too long (' + MAX_LINK + ' characters at most).', 'ext' + i);
      while (used[xid]) xid = 'x' + (Number(xid.slice(1)) + 1);
      used[xid] = 1;
      ext.push({ id: xid, link: link, src: trim(x.src).slice(0, 40), note: trim(x.note).slice(0, 600) });
    }
    if (!ex.length && !ext.length) return no('Add at least one exercise from the Library or one external task.', 'ex');
    var rec = { cls: String(r.cls || ''), name: name, start: start, due: due, ex: ex, ext: ext, type: ext.length ? (ex.length ? 'mixed' : 'external') : 'mini' };
    if (ext.length) { rec.link = ext[0].link; rec.src = ext[0].src; rec.note = ext[0].note; } // the first task also at the top level, for older app versions
    return { rec: rec, err: '', at: '' };
  }

  // one student, one assignment. o = {attempts, hw (hwdone record), pass (record or kind), now, ex (exercise ids to count),
  // out (notMine: joined the class after the deadline; once over and not finished: st 'none', n 0, out true)}
  // st: 'upcoming' (not sent yet) · 'none' (nothing to do) · 'done' · 'late' (all parts in, at least one late) ·
  //     'unverified' (all parts in, some only legacy-unverified) · 'incomplete' (every part has work, some not complete) ·
  //     'pending' (before the deadline) · 'missing' (after the deadline)
  function asgEval(a, o) {
    o = o || {};
    var now = o.now || Date.now(), start = num(a.start), due = dueOf(a, o.pass), base = num(a.due), ids = o.ex || a.ex || [], X = a.ext || [], sh = shots(o.hw);
    var w = { id: a.id == null ? '' : a.id, start: start, base: base, due: due, sib: o.sib || [] };
    var P = ids.map(function (id) { return exPart(id, o.attempts, w); }).concat(X.map(function (x) { return extPart(x, sh, due, base); }));
    var n = P.length, done = P.filter(ok).length, late = P.some(function (p) { return p.st === 'late'; });
    var unv = P.filter(function (p) { return p.st === 'unverified'; }).length, inc = P.filter(function (p) { return p.st === 'incomplete'; }).length;
    var none = P.filter(function (p) { return p.st === 'none'; }).length, at = 0;
    P.forEach(function (p) { if (ok(p)) at = Math.max(at, p.at || 0); });
    var st;
    if (start > now) st = 'upcoming';
    else if (!n) st = 'none';
    else if (done === n) st = late ? 'late' : 'done';
    else if (!none && !inc) st = 'unverified';
    else if (!none) st = 'incomplete';
    else st = now > due ? 'missing' : 'pending';
    if (o.out && now > due && st !== 'upcoming' && n > 0 && done < n) return { st: 'none', due: due, over: true, parts: P, n: 0, done: 0, late: false, unverified: 0, incomplete: 0, fin: false, at: 0, out: true };
    return { st: st, due: due, over: now > due, parts: P, n: n, done: done, late: late, unverified: unv, incomplete: inc, fin: n > 0 && done === n, at: done === n ? at : 0 };
  }

  // exercises written in index.html (EXS) that a real assignment can use; custom exercises are 'c_' + their id
  var BUILTIN = ['l1', 'l2', 'l3', 'r1', 'r2', 'r3', 'w1', 's1', 'ra1'];
  // the exercise ids of an assignment that still exist (a deleted exercise is not a part anyone can do)
  function liveEx(ids, has) { return (ids || []).filter(function (id) { return has(id); }); }

  // the window of each assignment for one student, to pass as o.sib: list = assignments of the student's class, passOf(id) = pass
  function sibOf(list, passOf) { return (list || []).map(function (a) { return { id: a.id, start: num(a.start), due: dueOf(a, passOf ? passOf(a.id) : null), ex: a.ex || [] }; }); }
  var H = { BUILTIN: BUILTIN, liveEx: liveEx, PASS_DAYS: PASS_DAYS, attState: attState, exPart: exPart, extPart: extPart, shots: shots, asgEval: asgEval, dueOf: dueOf, nEm: nEm, ms: ms, tOf: tOf, linkOf: linkOf, sibOf: sibOf, clsWas: clsWas, notMine: notMine, liveUse: liveUse, extNext: extNext, extAssign: extAssign, asgDiff: asgDiff, asgRec: asgRec };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else root.MDHW = H;
})(typeof self !== 'undefined' ? self : this);
