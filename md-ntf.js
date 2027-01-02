/* md-ntf.js — in-app notifications (01/2027). Nothing is stored as a "notification": every list is worked out from data the
   app has already loaded, so it never disagrees with it (a deleted assignment takes its line with it). The only thing saved
   is what the reader has seen (a "mark"). ES5, no DOM, no clock of its own (every function takes `now`).
   An item = {id, type, title, line, ts, read, open: {to, id, cls}}. Texts are plain data: the app escapes them when it draws.
   The app picks what the reader may see (own classes, no tester work) before it calls student() / staff() / hwa(). */
(function (root) {
  'use strict';
  var HOUR = 36e5, DAY = 864e5, MAX = 30, SKEW = 10 * 60000, KEEP = 60 * DAY, KEEP_N = 200, RECENT = 14 * DAY, SEASON_LEN = 91 * DAY;
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /* which switch in Notification settings covers a type */
  var GROUP = { hw_new: 'hw', hw_upd: 'hw', hw_soon: 'hw', hw_miss: 'hw', 'class': 'hw', asg_soon: 'hw', asg_over: 'hw', hwa: 'hw', graded: 'marks', prize: 'prizes', season: 'prizes', claim: 'prizes', season_end: 'prizes', mark: 'marking', pass: 'pass', join: 'join' };

  function num(x) { x = Number(x); return isFinite(x) ? x : 0; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); }
  /* Vietnam time (UTC+7), the same for every reader */
  function vn(t) { return new Date(num(t) + 7 * HOUR); }
  function vnDay(t) { var d = vn(t); return d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()); }
  function when(t) { var d = vn(t); return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ', ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()); }

  /* when an assignment was created: the 13 digits at the end of its id, else its last save */
  function made(a) { var m = /_(\d{13})x*$/.exec(String((a && a.id) || '')); return m ? Number(m[1]) : num(a && a.ts); }

  function item(id, type, title, line, ts, open) { return { id: id, type: type, title: title, line: line || '', ts: ts, read: true, open: open }; }

  /* one assignment of one student -> one line or null. x = {id, name, start, ts (last save), due (with the late pass), n (parts),
     done, fin, turned, over, out (was in another class), pass (a late pass can still be used), summary} */
  function hwItem(x, now) {
    if (!x || x.out || !num(x.n) || x.turned || (x.over && x.fin)) return null;
    var due = num(x.due), start = num(x.start), born = made(x), saved = num(x.ts), C = [], best = null;
    if (x.over && now - due > RECENT) return null;
    C.push(['new', Math.max(start, born)]);
    if (saved > start && saved - born > SKEW) C.push(['upd', saved]);
    if (x.over) C.push(['miss', due]);
    else C.push(['soon', due - DAY], ['last', due - 3 * HOUR]);
    C.forEach(function (c) { if (c[1] <= now && (!best || c[1] >= best[1])) best = c; });
    if (!best || now < start) return null;
    var k = best[0], id = 'hw:' + x.id, open = { to: 'hw', id: String(x.id) }, name = String(x.name || ''), at = 'Due ' + when(due),
      parts = num(x.done) + ' of ' + plural(num(x.n), 'part') + ' done. ';
    if (k === 'new') return item(id, 'hw_new', 'New homework: ' + name, at + (x.summary ? ' · ' + x.summary : ''), best[1], open);
    if (k === 'upd') return item(id, 'hw_upd', 'Homework changed: ' + name, 'Check the tasks and the deadline. ' + at, best[1], open);
    if (k === 'miss') return item(id, 'hw_miss', 'Missed: ' + name, (parts + (x.pass ? 'A late pass can still reopen it.' : '')).trim(), best[1], open);
    if (x.fin) return item(id, 'hw_soon', 'Turn in your homework: ' + name, 'Everything is finished. Press "I\'m done!" before ' + when(due) + '.', best[1], open);
    var head = k === 'last' ? 'Due soon: ' : vnDay(due) === vnDay(now) ? 'Due today: ' : 'Due tomorrow: ';
    return item(id, 'hw_soon', head + name, parts + at, best[1], open);
  }

  /* newest first, at most MAX. A time in the future (a wrong or forged clock) counts as "no time": never new, never on top */
  function finish(list, now, off) { /* a switched-off group is left out before the cut, so it never takes a line from another */
    var out = list.filter(function (i) { return !!i && !(off && off[GROUP[i.type]]); });
    out.forEach(function (i) { var t = typeof i.ts === 'number' && isFinite(i.ts) ? i.ts : 0; i.ts = t > now + SKEW || t < 0 ? 0 : t; });
    out.sort(function (a, b) { return b.ts - a.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    return out.slice(0, MAX);
  }

  /* d = {now, asgs: [hwItem x], graded: [{id, title, ts, band}], prizes: [{id, label, ts}], season: {id, name, start, rank},
     moves: [{at, cls (title)}], off: the switched-off groups of the mark (all three builders take it)} */
  function student(d) {
    var now = d.now, L = (d.asgs || []).map(function (x) { return hwItem(x, now); }), s = d.season;
    (d.graded || []).forEach(function (g) {
      L.push(item('gr:' + g.id, 'graded', 'Your teacher marked ' + g.title, g.band != null && g.band !== '' ? 'Band ' + g.band : 'Your feedback is ready', num(g.ts), { to: 'graded', id: String(g.id) }));
    });
    (d.prizes || []).forEach(function (p) {
      if (num(p.ts)) L.push(item('pz:' + p.id, 'prize', 'Prize delivered: ' + p.label, 'Your teacher marked it as delivered.', num(p.ts), { to: 'inventory' }));
    });
    if (s && s.id && num(s.start) && num(s.start) <= now) L.push(item('se:' + s.id, 'season', 'New season: ' + (s.name || s.id), 'You start at ' + s.rank + '.', num(s.start), { to: 'settings' }));
    (d.moves || []).forEach(function (m) {
      if (num(m.at) && m.cls) L.push(item('cl:' + m.at, 'class', 'You are now in ' + m.cls, 'Home shows the homework of this class.', num(m.at), { to: 'home' }));
    });
    return finish(L, now, d.off);
  }

  /* group rows by key, keeping the order they arrive in */
  function by(list, key) {
    var m = {}, order = [];
    (list || []).forEach(function (r) { var k = key(r); if (!m['$' + k]) { m['$' + k] = []; order.push(k); } m['$' + k].push(r); });
    return order.map(function (k) { return { key: k, rows: m['$' + k] }; });
  }
  function latest(rows) { return rows.reduce(function (t, r) { return Math.max(t, num(r.ts)); }, 0); }
  function clsKey(r) { return r.cls; }

  /* d = {now, all (true = every class, grouped for the whole centre), owner (admin: prizes and season),
       subs: [{cls, clsName, type: 'Writing'|'Speaking', ts}] not marked yet,
       asgs: [{id, cls, clsName, name, due, ts, by, owe (students not finished, null = unknown), of}],
       passes: [{asgId, ts}], joins: [{cls, clsName, name, ts}], claims: [{student, label, ts}], season: {id, name, start}} */
  function staff(d) {
    var now = d.now, L = [], asgs = d.asgs || [];
    var fresh = function (r) { var t = num(r.ts); return t > now - RECENT && t <= now + SKEW; };
    var subs = (d.subs || []).filter(function (r) { return num(r.ts) <= now + SKEW; }), joins = (d.joins || []).filter(fresh);
    var owing = asgs.filter(function (a) { var due = num(a.due); return a.owe > 0 && due > now - RECENT && due - DAY <= now; });
    if (d.all) {
      if (subs.length) L.push(item('mk:all', 'mark', plural(subs.length, 'submission') + ' to mark', 'In ' + plural(by(subs, clsKey).length, 'class', 'classes'), latest(subs), { to: 'mark', cls: 'all' }));
      by(owing.filter(function (a) { return num(a.due) <= now; }), function (a) { return vnDay(a.due); }).forEach(function (g) {
        var n = g.rows.reduce(function (s, a) { return s + num(a.owe); }, 0);
        L.push(item('ao:' + g.key, 'asg_over', plural(n, 'student') + ' did not finish', 'Homework closed in ' + plural(by(g.rows, clsKey).length, 'class', 'classes'),
          g.rows.reduce(function (t, a) { return Math.max(t, num(a.due)); }, 0), { to: 'dash' }));
      });
      if (joins.length) L.push(item('jn:all', 'join', plural(joins.length, 'new student') + ' signed up', by(joins, clsKey).map(function (g) { return g.rows[0].clsName; }).join(', '), latest(joins), { to: 'classes' }));
    } else {
      by(subs, clsKey).forEach(function (g) {
        var types = ['Writing', 'Speaking'].map(function (t) { var n = g.rows.filter(function (r) { return r.type === t; }).length; return n ? t + ' ' + n : ''; }).filter(Boolean).join(' · ');
        L.push(item('mk:' + g.key, 'mark', g.rows[0].clsName + ': ' + g.rows.length + ' to mark', types, latest(g.rows), { to: 'mark', cls: g.key }));
      });
      owing.forEach(function (a) {
        var due = num(a.due), over = due <= now;
        L.push(item('as:' + a.id, over ? 'asg_over' : 'asg_soon', a.clsName + ': ' + a.owe + ' of ' + a.of + (over ? ' did not finish' : ' not finished yet'),
          a.name + (over ? ' closed ' : ' is due ') + when(due), over ? due : due - DAY, { to: 'asg', id: String(a.id), cls: a.cls }));
      });
      by((d.passes || []).filter(fresh), function (p) { return p.asgId; }).forEach(function (g) {
        var a = asgs.filter(function (x) { return String(x.id) === String(g.key); })[0];
        if (a) L.push(item('ps:' + a.id, 'pass', a.clsName + ': ' + plural(g.rows.length, 'late pass', 'late passes') + ' used', a.name, latest(g.rows), { to: 'asg', id: String(a.id), cls: a.cls }));
      });
      by(joins, clsKey).forEach(function (g) {
        var names = g.rows.slice().sort(function (a, b) { return num(b.ts) - num(a.ts); }).map(function (r) { return r.name; });
        L.push(item('jn:' + g.key, 'join', g.rows[0].clsName + ': ' + plural(g.rows.length, 'new student'),
          names.length > 2 ? names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more' : names.join(', '), latest(g.rows), { to: 'join', cls: g.key }));
      });
      asgs.forEach(function (a) {
        if (a.by === 'assistant' && fresh(a)) L.push(item('ha:' + a.id, 'hwa', a.clsName + ': homework from the assistant', a.name + ' · due ' + when(a.due), num(a.ts), { to: 'asg', id: String(a.id), cls: a.cls }));
      });
    }
    if (d.owner) {
      var claims = (d.claims || []).filter(function (r) { return num(r.ts) <= now + SKEW; }).slice().sort(function (a, b) { return num(b.ts) - num(a.ts); });
      if (claims.length) L.push(item('cm:all', 'claim', plural(claims.length, 'prize') + ' to deliver', claims[0].student + ' · ' + claims[0].label, latest(claims), { to: 'claims' }));
      var s = d.season;
      if (s && s.id && num(s.start) && now - num(s.start) >= SEASON_LEN) L.push(item('sx:' + s.id, 'season_end', 'Time for a new season', (s.name || s.id) + ' has run for about 3 months.', num(s.start) + SEASON_LEN, { to: 'season' }));
    }
    return finish(L, now, d.off);
  }

  /* Homework Assistant: d = {now, asgs: [{id, cls, name, due, owe, of}]} from the data already on screen */
  function hwa(d) {
    var now = d.now;
    return finish((d.asgs || []).map(function (a) {
      var due = num(a.due), over = due <= now;
      if (!(a.owe > 0) || due <= now - RECENT || due - DAY > now) return null;
      return item('as:' + a.id, over ? 'asg_over' : 'asg_soon', a.cls + ': ' + a.owe + ' of ' + a.of + (over ? ' did not finish' : ' not finished yet'),
        a.name + (over ? ' closed ' : ' is due ') + when(due), over ? due : due - DAY, { to: 'hwa', id: String(a.id), mode: over ? 'overdue' : 'reminder' });
    }), now, d.off);
  }

  /* a saved mark, whatever is in it -> {from, seen, off, ts}; null = there is none */
  function clean(m) {
    if (!m || typeof m !== 'object' || !(num(m.from) > 0)) return null;
    var seen = {}, off = {};
    if (m.seen && typeof m.seen === 'object') Object.keys(m.seen).forEach(function (k) { if (num(m.seen[k]) > 0) seen[k] = num(m.seen[k]); });
    if (m.off && typeof m.off === 'object') Object.keys(m.off).forEach(function (k) { if (m.off[k]) off[k] = 1; });
    return { from: num(m.from), seen: seen, off: off, ts: num(m.ts) };
  }
  /* two copies (this device, the server, another device): the earliest start, everything seen on either, the newer switches */
  function merge(a, b) {
    a = clean(a); b = clean(b);
    if (!a || !b) return a || b;
    var seen = {};
    [a.seen, b.seen].forEach(function (s) { Object.keys(s).forEach(function (k) { if (!(seen[k] >= s[k])) seen[k] = s[k]; }); });
    return { from: Math.min(a.from, b.from), seen: seen, off: (b.ts > a.ts ? b : a).off, ts: Math.max(a.ts, b.ts) };
  }
  /* forget what is older than 60 days (unseen() counts such items as seen) and keep the 200 newest */
  function prune(mark, now) {
    var m = clean(mark);
    if (!m) return m;
    var seen = {};
    Object.keys(m.seen).filter(function (k) { return m.seen[k] > now - KEEP; }).sort(function (a, b) { return m.seen[b] - m.seen[a]; }).slice(0, KEEP_N)
      .forEach(function (k) { seen[k] = m.seen[k]; });
    m.seen = seen;
    return m;
  }
  function unseen(items, mark, now) {
    if (!mark) return [];
    var t = now || Date.now(), seen = mark.seen || {}, off = mark.off || {};
    return (items || []).filter(function (i) { return i.ts > mark.from && i.ts > t - KEEP && !(seen[i.id] >= i.ts) && !off[GROUP[i.type]]; });
  }

  var API = { MAX: MAX, GROUP: GROUP, made: made, when: when, vnDay: vnDay, hwItem: hwItem, student: student, staff: staff, hwa: hwa, clean: clean, merge: merge, prune: prune, unseen: unseen };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.MDNTF = API;
})(typeof window !== 'undefined' ? window : this);
