// Dictation Lab UI (contract v1.1). ES module, loaded only on the Dictation screen through bridge.js (O-1).
// Every string from a lesson, a student or the server is written with textContent: nothing is parsed as HTML (SAF-001..003).
// There is no Hint, no Reveal and no answer preview. Practice: Check, then Review of that item. Homework: no Check; Submit; the
// result and review come only from the server's acknowledgement.
import { compareScript } from "./script.js";
import { createRun, DictationRun, HomeworkClient } from "./engine/index.js";
import { validateDictationJson, validateDictationDocument } from "./validator/index.js";
import SCHEMA from "./validator/schema.js";
import { buildTranscriptDoc } from "./transcript.js";

const LV = { answerSpotter: "Answer Spotter · listen and answer", level1: "Level 1 · Build the sentence", level2: "Level 2 · Fill the gaps", level3: "Level 3 · Write the sentence", level4: "Level 4 · Write the passage", review: "Transcript review" };
const ORDER = ["answerSpotter", "level1", "level2", "level3", "level4", "review"];
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (v === false || v == null) continue; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : String(v)); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
/* the app's loading shape (index.html .ux-skel) */
const skel = () => h("div", { class: "ux-skel", role: "status" }, h("p", { class: "ux-load dl-muted", text: "Loading…" }), h("i"), h("i"));
const btn = (label, on, cls = "btn", extra = {}) => h("button", { type: "button", class: cls, onclick: on, ...extra }, label);
const pct = (f) => (f && f.den ? Math.round((100 * f.num) / f.den) + "%" : "–");
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

function css() {
  if (document.getElementById("dl-css")) return;
  document.head.append(h("style", { id: "dl-css", text: `
.dl{display:grid;gap:14px}.dl-sec h3{font-size:var(--fs-md,1.0625rem);margin:8px 0 6px}.dl-item{border-top:1px solid var(--line);padding:12px 0;display:grid;gap:8px}
.dl-item h4{margin:0;font-size:var(--fs-body,1rem);color:var(--muted)}.dl-prompt{margin:0}.dl textarea,.dl input[type=text]{width:100%;box-sizing:border-box;min-height:44px;font:inherit;padding:8px 10px;border:1px solid var(--line-2,var(--line));border-radius:var(--r-sm,8px);background:var(--surface);color:var(--ink)}
.dl textarea{min-height:72px;resize:vertical;line-height:1.6}.dl-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.dl-fb{margin:0;font-size:var(--fs-sm,.9375rem)}.dl-ok{color:var(--good);font-weight:700}.dl-bad{color:var(--bad);font-weight:700}
.dl-muted{color:var(--muted);font-size:var(--fs-sm,.9375rem)}.dl-review{border-left:3px solid var(--accent);padding:6px 10px;background:var(--surface-2,transparent);border-radius:0 var(--r-sm,8px) var(--r-sm,8px) 0;line-height:1.7}
.dl-tiles{display:flex;flex-wrap:wrap;gap:6px;min-height:44px;padding:6px;border:1px dashed var(--line-2,var(--line));border-radius:var(--r-sm,8px)}.dl-tile{min-height:40px;padding:0 12px;border:1px solid var(--line-2,var(--line));border-radius:var(--r-sm,8px);background:var(--surface);color:var(--ink);font:inherit;cursor:pointer}
.dl-tile:focus-visible,.dl button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}.dl .dl-gap{display:inline-block;width:9em;max-width:calc(100% - 8px);min-height:36px!important;margin:2px 4px;vertical-align:middle}.dl-sent{line-height:2.2}
.dl-warn{padding:10px 12px;border-radius:var(--r-sm,8px);background:var(--hl-soft,#fff7d6);color:var(--ink)}.dl-err,.dl p.dl-err{color:var(--bad)}.dl-opt{display:flex;gap:8px;align-items:center;min-height:44px}
@media (pointer:coarse){.dl-keys{display:none}}.dl-player{display:grid;gap:10px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--r-lg,16px);background:var(--surface)}.dl-prow{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.dl-pp{width:52px;height:52px;border-radius:50%;border:0;background:var(--ex,var(--accent));color:var(--surface);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.dl-ib{position:relative;width:44px;height:44px;border-radius:50%;border:1px solid var(--line-2,var(--line));background:var(--surface);color:var(--ink);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.dl-ibt{position:absolute;font-size:12px;font-weight:800;line-height:1;top:50%;left:50%;transform:translate(-50%,-38%)}.dl-time{display:flex;justify-content:space-between;font-family:var(--mono,monospace);font-size:var(--fs-xs,.8125rem);color:var(--muted)}.dl-seg{display:inline-flex;border:1px solid var(--line-2,var(--line));border-radius:999px;overflow:hidden}.dl-sp{min-height:36px;min-width:52px;padding:0 10px;border:0;background:transparent;color:var(--ink);font:inherit;font-size:var(--fs-sm,.9375rem);cursor:pointer}.dl-sp+.dl-sp{border-left:1px solid var(--line-2,var(--line))}.dl-sp[aria-pressed=true]{background:var(--accent);color:var(--accent-ink,#fff);font-weight:700}.dl-track{position:relative;display:flex;align-items:center;height:28px}.dl-track input[type=range]{position:relative;width:100%;margin:0;accent-color:var(--accent);background:transparent;z-index:1}.dl-band{position:absolute;top:50%;height:12px;transform:translateY(-50%);border-radius:6px;background:color-mix(in srgb,var(--accent) 28%,transparent);border:1px solid var(--accent)}.dl-loop{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:44px}.dl-lb{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line-2,var(--line));background:var(--surface);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}.dl-lb.on{border-color:var(--accent);background:var(--accent);color:var(--accent-ink,#fff)}.dl-lb svg{flex:none}.dl-lk{min-height:40px;padding:0 6px;border:0;background:transparent;color:var(--accent);font:inherit;font-weight:600;text-decoration:underline;cursor:pointer}.dl-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;background:var(--surface-2,var(--bg));border:1px solid var(--line);font-family:var(--mono,monospace);font-size:var(--fs-sm,.9375rem)}.dl-chip.on{border-color:var(--accent);color:var(--accent)}.dl-keys{color:var(--muted);font-size:var(--fs-xs,.8125rem)}.dl-keys summary{cursor:pointer;width:max-content;min-height:28px;display:flex;align-items:center}.dl-keys ul{list-style:none;margin:6px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px 14px}.dl-keys li{display:flex;align-items:center;gap:4px}.dl-keys li span{margin-left:6px}.dl-keys kbd{font-family:var(--mono,monospace);font-size:var(--fs-xs,.8125rem);padding:1px 6px;border:1px solid var(--line-2,var(--line));border-bottom-width:2px;border-radius:4px;background:var(--surface-2,var(--bg));color:var(--ink)}.dl-pp:focus-visible,.dl-ib:focus-visible,.dl-sp:focus-visible,.dl-lb:focus-visible,.dl-lk:focus-visible{outline:3px solid var(--accent);outline-offset:2px}.dl-ib:hover,.dl-lb:hover{border-color:var(--accent)}.dl-prow{justify-content:flex-start;gap:8px 16px}.dl-row2{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}.dl-main{display:flex;align-items:center;gap:10px}.dl-spw{display:flex;align-items:center;gap:8px}.dl-lbl{color:var(--muted);font-size:var(--fs-sm,.9375rem)}.dl-bar{display:grid;gap:2px;flex:1 1 220px}.dl-hint{color:var(--muted);font-size:var(--fs-sm,.9375rem)}.dl-lb span{white-space:nowrap}@media (pointer:coarse){.dl-sp{min-height:44px}.dl-lb,.dl-lk{min-height:44px}}@media (max-width:640px){.dl-player{gap:6px;padding:10px 12px}.dl-prow{justify-content:center}.dl-keys{display:none}.dl-bar{order:-1;flex-basis:100%}.dl-row2{justify-content:center;gap:6px 8px}.dl-lbl,.dl-loop .dl-lb:not(.on)+.dl-hint{display:none}.dl-loop .dl-lb:not(.on){width:44px;justify-content:center;padding:0}.dl-loop .dl-lb:not(.on) span{display:none}}
.dl-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.dl-sum div{border:1px solid var(--line);border-radius:var(--r-sm,8px);padding:8px 10px}.dl-sum b{display:block;font-size:var(--fs-lg,1.3125rem)}
.dl *{min-width:0}.dl select{min-height:44px;max-width:100%;font:inherit;padding:8px 10px;border:1px solid var(--line-2,var(--line));border-radius:var(--r-sm,8px);background:var(--surface);color:var(--ink)}.dl input[type=file]{max-width:100%;font:inherit}
.dl-chk{display:flex;align-items:flex-start;gap:10px;min-height:44px;padding:4px 0;cursor:pointer;line-height:1.5;overflow-wrap:anywhere}.dl-chk input{flex:none;width:20px;height:20px;margin:2px 0 0;accent-color:var(--accent)}
/* author card (Create > Dictation): the frame comes from the app (.xcard .cardhd .fgrid .rowlist .dockbar .cpPv) */
.dl-author .dl-script{min-height:220px;resize:vertical}.dl-author .dl-under{justify-content:space-between;margin:var(--sp-2,8px) 0}.dl-author .dl-under p{margin:0}.dl-author .dl-under .linkish{min-height:44px}
.dl-editing{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--sp-2,8px);margin-bottom:var(--sp-3,12px);font-weight:600}.dl-editing[hidden]{display:none}.dl-editing .linkish{min-height:44px}
.dl .btn:disabled{opacity:var(--dis-op,.5);cursor:not-allowed}.dl-pvbody{display:grid;gap:var(--sp-4,16px);align-content:start}
` }));
}

/* ---------- audio player: full uncut source, ±3 s, speed, A-B loop, keyboard (not answer hints) ---------- */
const ICO = {
  play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 3 3 9 9 9"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/></svg>',
  loop: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
};
const icoBtn = (svg, label, cls, on, text) => { const b = h("button", { type: "button", class: cls, "aria-label": label, title: label, onclick: on }); b.innerHTML = svg + (text ? '<span class="dl-ibt">' + text + "</span>" : ""); return b; };
// keyboard shortcuts, folded (they are extras: everything has a button)
function keysHelp() { const k = (x) => h("kbd", {}, x); const row = (keys, what) => h("li", {}, ...keys.flatMap((x, i) => (i ? [" + ", k(x)] : [k(x)])), h("span", {}, what));
  return h("details", { class: "dl-keys" }, h("summary", {}, "Keyboard shortcuts"), h("ul", {}, row(["Ctrl", "Space"], "Play / pause"), row(["Ctrl", ","], "Back 3 seconds"), row(["Ctrl", "."], "Forward 3 seconds"), row(["Ctrl", ";"], "Repeat a part"))); }
/** The audio player of the Dictation screens: play / pause, back / forward 3 s, speed, a seek bar, and "Repeat a part"
 *  (mark the start, mark the end, it loops until "Stop repeating"). Keyboard: Ctrl+Space, Ctrl+, / Ctrl+. (3 s), Ctrl+; (repeat). */
export function audioPlayer(url) {
  css(); // also used alone on the student screen (index.html)
  if (!url) return h("p", { class: "dl-muted", text: "No audio file is attached to this lesson." });
  const a = h("audio", { preload: "metadata", src: url }); let A = null, B = null;
  const fmt = (s) => (isFinite(s) && s >= 0 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00");
  const cur = h("span", {}, "0:00"), tot = h("span", {}, "0:00"); const time = h("div", { class: "dl-time", "aria-live": "off" }, cur, tot);
  const seek = h("input", { type: "range", min: "0", max: "1000", value: "0", "aria-label": "Position in the audio" });
  const band = h("span", { class: "dl-band", "aria-hidden": "true" });
  const play = icoBtn(ICO.play, "Play (Ctrl+Space)", "dl-pp", () => (a.paused ? a.play().catch(() => {}) : a.pause()));
  const back = icoBtn(ICO.back, "Back 3 seconds (Ctrl+,)", "dl-ib", () => { a.currentTime = Math.max(0, a.currentTime - 3); }, "3");
  const fwd = icoBtn(ICO.fwd, "Forward 3 seconds (Ctrl+.)", "dl-ib", () => { a.currentTime = Math.min(a.duration || a.currentTime + 3, a.currentTime + 3); }, "3");
  const speeds = [0.75, 1, 1.25].map((v) => { const b = h("button", { type: "button", class: "dl-sp", "aria-pressed": String(v === 1), onclick: () => { a.playbackRate = v; speeds.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); } }, v + "×"); return b; });
  const speed = h("div", { class: "dl-seg", role: "group", "aria-label": "Speed" }, ...speeds);
  const loop = h("div", { class: "dl-loop", "aria-live": "polite" });
  // "Repeat a part" in 3 clear steps instead of the old Set A / Set B / Clear loop
  function drawLoop() {
    const dur = a.duration || 0;
    if (A !== null && B !== null && dur) { band.style.left = (A / dur) * 100 + "%"; band.style.width = ((B - A) / dur) * 100 + "%"; band.hidden = false; } else band.hidden = true;
    if (A === null) { const lb = h("button", { type: "button", class: "dl-lb", "aria-label": "Repeat a part", title: "Repeat a part (Ctrl+;)", onclick: markStart }); lb.innerHTML = ICO.loop + "<span>Repeat a part</span>"; loop.replaceChildren(lb, h("span", { class: "dl-hint" }, "Play to where the part starts, then press it.")); }
    else if (B === null) loop.replaceChildren(h("span", { class: "dl-chip" }, "Start " + fmt(A)), h("button", { type: "button", class: "dl-lb on", onclick: markEnd }, "Mark the end here"), h("button", { type: "button", class: "dl-lk", onclick: stop }, "Cancel"), h("span", { class: "dl-hint" }, "Let it play to the end of the part."));
    else { const chip = h("span", { class: "dl-chip on" }); chip.innerHTML = ICO.loop; chip.append("Repeating " + fmt(A) + " – " + fmt(B)); loop.replaceChildren(chip, h("button", { type: "button", class: "dl-lk", onclick: stop }, "Stop repeating")); }
  }
  function markStart() { A = a.currentTime; B = null; drawLoop(); }
  function markEnd() { B = Math.max(A + 0.5, a.currentTime); if (a.currentTime >= B || a.currentTime < A) a.currentTime = A; drawLoop(); if (a.paused) a.play().catch(() => {}); }
  function stop() { A = B = null; drawLoop(); }
  const loopKey = () => (A === null ? markStart() : B === null ? markEnd() : stop());
  a.addEventListener("play", () => { play.innerHTML = ICO.pause; play.setAttribute("aria-label", "Pause (Ctrl+Space)"); play.title = "Pause (Ctrl+Space)"; });
  a.addEventListener("pause", () => { play.innerHTML = ICO.play; play.setAttribute("aria-label", "Play (Ctrl+Space)"); play.title = "Play (Ctrl+Space)"; });
  a.addEventListener("loadedmetadata", () => { tot.textContent = fmt(a.duration); drawLoop(); });
  a.addEventListener("timeupdate", () => { if (B !== null && a.currentTime >= B) a.currentTime = A; cur.textContent = fmt(a.currentTime); tot.textContent = fmt(a.duration); if (a.duration) seek.value = String(Math.round((a.currentTime / a.duration) * 1000)); });
  seek.addEventListener("input", () => { if (a.duration) a.currentTime = (Number(seek.value) / 1000) * a.duration; });
  const box = h("div", { class: "dl-player", role: "group", "aria-label": "Audio" }, a,
    h("div", { class: "dl-prow" }, h("div", { class: "dl-main" }, back, play, fwd), h("div", { class: "dl-bar" }, h("div", { class: "dl-track" }, band, seek), time)),
    h("div", { class: "dl-row2" }, h("div", { class: "dl-spw" }, h("span", { class: "dl-lbl" }, "Speed"), speed), loop), keysHelp());
  box.keys = (e) => { if (!e.ctrlKey) return; if (e.code === "Space") { e.preventDefault(); play.click(); } else if (e.key === ",") { e.preventDefault(); back.click(); } else if (e.key === ".") { e.preventDefault(); fwd.click(); } else if (e.key === ";") { e.preventDefault(); loopKey(); } };
  // shortcuts work anywhere on the page while this player is shown (e.g. while typing in the text box); gone with the player
  const onKey = (e) => { if (!box.isConnected) { document.removeEventListener("keydown", onKey); return; } box.keys(e); };
  document.addEventListener("keydown", onKey);
  drawLoop();
  return box;
}

/* ---------- input controls per level (shared by practice and homework) ---------- */
function control(p, value, onChange, disabled) {
  if (p.level === "level1") {
    const placed = Array.isArray(value?.placedIds) ? [...value.placedIds] : []; const byId = new Map(p.tiles.map((t) => [t.id, t.text]));
    const row = h("div", { class: "dl-tiles", "aria-label": "Your sentence (click a word to send it back)" }), bank = h("div", { class: "dl-tiles", "aria-label": "Words to use" });
    const draw = () => { row.replaceChildren(...placed.map((id, i) => h("button", { type: "button", class: "dl-tile", disabled, onclick: () => { placed.splice(i, 1); draw(); onChange({ placedIds: [...placed] }); } }, byId.get(id))));
      bank.replaceChildren(...p.tiles.filter((t) => !placed.includes(t.id)).map((t) => h("button", { type: "button", class: "dl-tile", disabled, onclick: () => { placed.push(t.id); draw(); onChange({ placedIds: [...placed] }); } }, t.text))); };
    draw(); return h("div", {}, row, bank);
  }
  if (p.level === "level2") {
    const ans = Array.isArray(value?.answers) ? [...value.answers] : Array(p.blanks).fill("");
    return h("p", { class: "dl-sent" }, ...p.segments.map((s) => s.text !== undefined ? s.text : h("input", { type: "text", class: "dl-gap", value: ans[s.blank] ?? "", disabled, "aria-label": "Blank " + (s.blank + 1), autocomplete: "off", spellcheck: "false", oninput: (e) => { ans[s.blank] = e.target.value; onChange({ answers: [...ans] }); } })));
  }
  if (p.level === "level3" || p.level === "level4") return h("textarea", { rows: p.level === "level4" ? 6 : 2, disabled, spellcheck: "false", autocomplete: "off", "aria-label": p.level === "level4" ? "Write the passage you hear" : "Write the sentence you hear", oninput: (e) => onChange({ answer: e.target.value }) }, value?.answer ?? "");
  if (p.responseMode === "choose_option") return h("div", { role: "radiogroup", "aria-label": "Choose one answer" }, ...p.options.map((o) => h("label", { class: "dl-opt" }, h("input", { type: "radio", name: "o-" + p.id, value: o, checked: value?.chosen === o, disabled, onchange: () => onChange({ chosen: o }) }), o)));
  return h("input", { type: "text", value: value?.text ?? "", disabled, autocomplete: "off", spellcheck: "false", "aria-label": "Your answer" + (p.answerFormat?.label ? " (" + p.answerFormat.label + ")" : ""), oninput: (e) => onChange({ text: e.target.value }) });
}
function fbText(s) {
  if (s.correct !== undefined) return s.correct ? "Correct." : s.rejected === "exceeds_word_limit" ? "Not correct: too many words." : s.rejected === "number_not_allowed" ? "Not correct: a number is not allowed here." : "Not correct.";
  return (s.exact ? "Fully correct." : "Not fully correct yet.") + " " + s.num + " of " + s.den + " words in the right order" + (s.missing !== undefined ? " · missing " + s.missing + " · extra " + s.extra : "") + (s.criticalTargetErrors ? " · " + s.criticalTargetErrors + " important word(s) wrong (number, price, date or answer)" : "");
}
function reviewEl(r) {
  if (!r) return null; const kids = [];
  if (r.text) kids.push(h("div", {}, h("b", {}, "Transcript: "), r.text));
  if (r.blanks) kids.push(h("div", {}, h("b", {}, "Missing words: "), r.blanks.join(" · ")));
  if (r.answers) kids.push(h("div", {}, h("b", {}, "Accepted answer: "), r.answers.join(" / ")), r.sourceLabel ? h("div", { class: "dl-muted" }, r.sourceLabel) : null);
  if (r.explanation) kids.push(h("div", { class: "dl-muted" }, r.explanation));
  if (r.transcript) kids.push(h("div", {}, h("b", {}, "Transcript: "), r.transcript.map((t) => t.text).join(" ")));
  return h("div", { class: "dl-review" }, ...kids);
}
const label = (it) => (it.kind === "review" ? "review" : it.level);
function groups(items) { const g = new Map(); for (const it of items) { const k = label(it); if (!g.has(k)) g.set(k, []); g.get(k).push(it); } return ORDER.filter((k) => g.has(k)).map((k) => [k, g.get(k)]); }

/* ---------- Free Practice ---------- */
export function mountPractice(el, o) {
  css(); const key = o.storeKey || null; const opts = { doc: o.doc, validation: o.validation, version: o.version, seed: o.seed ?? 0, deselected: o.deselected ?? [] };
  let run; try { const log = key ? store.get(key) : null; run = log ? DictationRun.replay(opts, log) : createRun(opts); } catch { run = createRun(opts); }
  const draft = {}; const fb = {}; const shown = {};
  const save = () => { if (key) store.set(key, run.exportLog()); };
  const root = h("div", { class: "dl" }); el.replaceChildren(root); const player = audioPlayer(o.audio);
  const draw = () => {
    const items = run.items(); const sum = run.summary(); const scored = items.filter((i) => i.kind === "scored"); const done = scored.filter((i) => sum.items[i.id]?.attempted).length; const exact = scored.filter((i) => sum.items[i.id]?.firstAttempt?.exact).length;
    const head = [h("div", { class: "dl-row" }, h("span", { class: "pill" }, "Free practice"), o.preview ? h("span", { class: "pill" }, "Teacher preview · nothing is saved") : null, h("span", { class: "dl-muted" }, "Checked " + done + " of " + scored.length + " · first try fully correct: " + exact))];
    if (run.content.label === "unverified_transcript") head.push(h("p", { class: "dl-warn", role: "note" }, "Unverified transcript: a teacher has not checked this transcript against the audio yet. Use it for practice only."));
    head.push(h("p", { class: "dl-muted" }, "Listen first. Press Check to see your result; then you can open Review for that item. Practise again as often as you like: your first try is kept."));
    root.replaceChildren(...head, player, ...groups(items).map(([k, list]) => h("section", { class: "dl-sec" }, h("h3", {}, LV[k]), ...list.map((it) => card(it)))));
  };
  const card = (it) => {
    const id = it.id; const pr = run.present(id); const box = h("div", { class: "dl-item", "data-dl-item": id }, h("h4", {}, id));
    if (pr.status === "locked") { box.append(h("p", { class: "dl-muted" }, pr.reason === "check_paired_item_first" ? "Answer its question first: " + pr.waitFor.join(", ") + "." : "To keep the listening questions fair, answer these first: " + pr.waitFor.join(", ") + ".")); return box; }
    const p = pr.payload; if (p.prompt) box.append(h("p", { class: "dl-prompt" }, p.prompt));
    if (it.kind === "review") { box.append(reviewEl({ transcript: p.transcript }), h("p", { class: "dl-muted" }, "Type the answers you can find in the transcript, separated by commas.")); }
    const ctl = it.kind === "review" ? h("input", { type: "text", "aria-label": "Answers you found", value: draft[id]?.text ?? "", oninput: (e) => { draft[id] = { text: e.target.value }; } }) : control(p, draft[id], (v) => { draft[id] = v; }, false);
    const f = h("p", { class: "dl-fb", "aria-live": "polite" }); const st = fb[id]; if (st) { f.textContent = st.text; f.className = "dl-fb " + (st.cls || ""); }
    const actions = h("div", { class: "dl-row" }, btn("Check", () => {
      const resp = it.kind === "review" ? { selected: String(draft[id]?.text ?? "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean) } : draft[id] ?? {};
      const r = run.check(id, resp); save();
      if (r.status === "empty_answer") fb[id] = { text: "Write an answer first. An empty Check does not count and does not open Review.", cls: "dl-muted" };
      else if (r.status === "rejected") fb[id] = { text: r.rejected === "answer_too_long" ? "Too long: 4000 characters at most." : "This answer cannot be checked.", cls: "dl-bad" };
      else if (r.status === "locked") fb[id] = { text: "Answer these first: " + (r.waitFor || []).join(", ") + ".", cls: "dl-muted" };
      else if (r.status === "reviewed") fb[id] = { text: "Found " + r.score.reviewMatches + " of " + r.score.reviewDen + ". (Review only: no score.)" };
      else if (r.score) fb[id] = { text: fbText(r.score) + (r.status === "duplicate_ignored" ? " Same answer as before: not counted again." : "") + (r.reviewAvailable ? "" : " Review opens after: " + (r.reviewWaitsFor || []).join(", ") + "."), cls: r.score.exact || r.score.correct ? "dl-ok" : "dl-bad" };
      draw(); const item = root.querySelector('[data-dl-item="' + CSS.escape(id) + '"]'); item?.querySelector(".btn.pri")?.focus({ preventScroll: true });
      // write the result into the (already present, empty) live region a moment later, so screen readers announce it
      const live = item?.querySelector(".dl-fb"); if (live) { const text = live.textContent; live.textContent = ""; setTimeout(() => { live.textContent = text; }, 80); }
    }, "btn pri"));
    if (it.kind !== "review" && run.reviewGate(id).open) actions.append(btn(shown[id] ? "Hide review" : "Review", () => { shown[id] = !shown[id]; if (shown[id]) run.review(id); save(); draw(); }));
    box.append(ctl, actions, f); if (shown[id] && it.kind !== "review") { const rv = run.review(id); if (rv.status === "ok") box.append(reviewEl(rv.review)); }
    return box;
  };
  draw(); return { run, reset: () => { if (key) store.del(key); run = createRun(opts); draw(); } };
}

/* ---------- Homework (server-scored) ---------- */
export async function mountHomework(el, o) {
  css(); const root = h("div", { class: "dl" }); el.replaceChildren(root, skel());
  const dkey = "md-dlhw:" + (o.email || "") + ":" + o.asgId + ":" + o.exId; const call = (path, extra) => o.api("dictation/" + path, Object.assign({ exId: o.exId, asgId: o.asgId }, extra || {}));
  let res; try { res = await call("payload"); } catch (e) { el.replaceChildren(h("p", { class: "dl-err", text: "Could not load this homework: " + (e.message || e) })); return; }
  el.replaceChildren(root); const player = audioPlayer(o.audio);
  // the student's own copy of their final answers on THIS device follows the same 90-day limit as the server (P-05); older copies are dropped
  const mineOf = () => { const d = store.get(dkey + ":done"); if (d && d.t && Date.now() - d.t < 90 * 864e5) return d.r; if (d) store.del(dkey + ":done"); return null; };
  if (res.submitted) return result(res.result, mineOf());
  if (res.status !== "ok" || !res.payload) { root.replaceChildren(h("p", { class: "dl-err", text: res.error || "This homework is not available." })); return; }
  let k = 0; const c = new HomeworkClient(res.payload, { makeKey: () => "k" + Date.now().toString(36) + (++k), transport: { lockPhase: (req) => call("lock", { req }), submit: (req) => call("submit", { req }) } });
  for (const [id, v] of Object.entries(res.locked || {})) { c.responses[id] = v; if (c.session.S.items[id]) c.session.S.items[id].answered = true; } // saved on the server, read-only
  for (const [id, v] of Object.entries(store.get(dkey) || {})) c.answer(id, v);
  const saveDraft = () => store.set(dkey, c.responses);
  function draw(msg) {
    const v = c.view(); const pending = c.session.S.sub === "submit_pending"; const blanks = v.filter((i) => !c.session.S.items[i.id]?.answered && !c.locked.has(i.id)).length;
    const head = [h("div", { class: "dl-row" }, h("span", { class: "pill" }, "Homework"), c.p.phases > 1 ? h("span", { class: "pill" }, "Part " + c.phase + " of " + c.p.phases) : null, h("span", { class: "dl-muted" }, v.length - blanks + " of " + v.length + " answered"))];
    head.push(h("p", { class: "dl-muted" }, "Answers are checked only after you submit. You can change them until then." + (c.p.phases > 1 && c.morePhases ? " Part 1 answers are saved and locked when you continue to part 2." : "")));
    if (!res.open) head.push(h("p", { class: "dl-err" }, "The deadline has passed. This homework can no longer be submitted."));
    if (msg) head.push(h("p", { class: msg.cls || "dl-muted", role: "status" }, msg.text));
    const byLevel = groups(v.map((i) => ({ ...i, kind: "scored" })));
    const go = c.morePhases ? btn("Save part 1 and continue", () => o.ask({ title: "Continue to part 2?", text: "Your part 1 answers will be saved and cannot be changed afterwards.", ok: "Continue", onOk: async () => { const r = await c.continueToNextPhase(); saveDraft(); draw(r.status === "ok" ? null : { text: "Could not save: " + (r.error || r.status) + ". Try again.", cls: "dl-err" }); } }), "btn pri", { disabled: !res.open })
      : btn(pending ? "Submitting…" : "Submit homework · " + v.length + " items", () => submit(false), "btn pri", { disabled: !res.open || pending, "aria-busy": pending ? "true" : "false" });
    root.replaceChildren(...head, player, ...byLevel.map(([lv, list]) => h("section", { class: "dl-sec" }, h("h3", {}, LV[lv]), ...list.map((it) => h("div", { class: "dl-item" }, h("h4", {}, it.id), it.prompt ? h("p", { class: "dl-prompt" }, it.prompt) : null,
      control(it, it.response, (val) => { const r = c.answer(it.id, val); if (r.status === "draft_updated") saveDraft(); else if (r.status === "rejected") draw({ text: it.id + ": " + (r.rejected === "answer_too_long" ? "too long (4000 characters at most)." : "this answer cannot be used."), cls: "dl-err" }); }, it.readOnly), it.readOnly ? h("p", { class: "dl-muted" }, "Saved and locked.") : null)))), h("div", { class: "dl-row" }, go));
  }
  async function submit(confirmed) {
    // E-5: the session is 'submit_pending' as soon as submit() starts: every answer is read-only and Submit is off until the server answers
    const p = c.submit({ confirmIncomplete: confirmed });
    if (c.session.S.sub === "submit_pending") draw({ text: "Submitting… your answers are frozen until the server confirms. Keep this page open.", cls: "dl-muted" });
    const r = await p;
    if (r.status.startsWith("needs_confirmation:")) { const n = r.status.split(":")[1]; return o.ask({ title: "Submit with " + n + " blank answer(s)?", text: "Blank answers score 0 and the homework will be marked Incomplete. You cannot change your answers after submitting.", ok: "Submit anyway", cancel: "Keep working", danger: true, onOk: () => submit(true) }); }
    if (r.status === "submit_pending" || r.status === "already_pending") return;
    if (r.status === "submitted" || r.status === "already_submitted") { store.set(dkey + ":done", { t: Date.now(), r: c.responses }); store.del(dkey); return result(c.review(), c.responses); }
    draw({ text: "Not submitted yet (" + (r.reason || r.error || r.status) + "). Your answers are kept: try again.", cls: "dl-err" });
  }
  function result(R, mine) {
    if (!R || !R.aggregate) { root.replaceChildren(h("p", { class: "dl-ok", text: "Submitted." })); return; }
    const a = R.aggregate; const ids = Object.keys(R.items || {});
    root.replaceChildren(h("div", { class: "dl-row" }, h("span", { class: "pill" }, "Homework · submitted")),
      h("div", { class: "dl-sum" }, h("div", {}, h("b", {}, pct(a.overall?.itemWeightedAssignmentScore)), "Score (whole homework, blanks count 0)"), h("div", {}, h("b", {}, a.result?.passed ? "Passed" : "Not passed"), "70% needed"),
        h("div", {}, h("b", {}, a.result?.completed ? "Completed" : "Incomplete"), (a.attemptedItems ?? 0) + " of " + (a.totalItems ?? ids.length) + " answered"), h("div", {}, h("b", {}, pct(a.attemptedAccuracy)), "Accuracy on answered items")),
      h("p", { class: "dl-muted" }, "This is your official result; it cannot change. Practising again later does not change it."), player,
      ...ids.map((id) => { const it = R.items[id]; const f = it.first; return h("div", { class: "dl-item" }, h("h4", {}, id + " · " + (LV[it.level] || it.level)),
        h("p", { class: "dl-fb " + (f?.exact ? "dl-ok" : "dl-bad") }, it.state !== "attempted" ? "Blank: 0" : f.exact ? "Fully correct." : f.num + " of " + f.den + (it.level === "answerSpotter" ? "" : " words in the right order") + " · not fully correct"),
        mine && mine[id] ? h("div", { class: "dl-muted" }, "Your answer: " + answerText(mine[id])) : null, reviewEl(R.review?.[id])); }));
  }
  draw();
}
const answerText = (r) => (r.answer ?? r.text ?? r.chosen ?? (Array.isArray(r.answers) ? r.answers.join(" · ") : Array.isArray(r.placedIds) ? "(word order)" : ""));

/* ---------- Teacher / admin authoring ---------- */
// original, made-up dialogue for the "Fill in a sample transcript" button (no audio: preview only)
const SAMPLE = "ANNA: Hello, I would like to join the photography club.\n\nTOM: Great. We meet on Thursday evenings at seven o'clock.\n\nANNA: Is there a membership fee?\n\nTOM: Yes, it costs twenty pounds a year, and new members get a free map of the city.";
export function mountAuthor(el, o) {
  // (11/2026, owner) "write the script" lessons: the teacher pastes the script of the recording; students write it all; the server marks it.
  // Same frame as the other lesson types on Create: audio card (drawn by the app), this "Script" card, then the dock (o.dock) with
  // the one Add button, which runs save -> approve -> publish. Saved lessons are listed under the dock (o.list).
  css();
  const S = { lid: "", lessons: [], loaded: false, failed: "", words: 0, ttl: "", n: 0, msg: null, busy: "", run: null, lost: null, done: null, shownLid: "", seq: 0 };
  const audio = () => (o.getAudio && o.getAudio()) || null;
  const title = h("input", { type: "text", id: "dlTitle", maxlength: "200", autocomplete: "off" });
  const src = h("textarea", { rows: 9, id: "dlScript", class: "dl-script", spellcheck: "false", placeholder: "Paste the script. One paragraph per speaker turn." });
  const attest = h("input", { type: "checkbox", id: "dlAttest" }), checked = h("input", { type: "checkbox", id: "dlChecked" });
  const wc = h("p", { class: "saved", id: "dlAuthWc" }), errBox = h("div", { "aria-live": "polite" });
  const editBar = h("div", { class: "dl-editing", hidden: true });
  const trn = btn("Transcribe from audio (AI)", () => transcribe(), "btn sm");
  const saveM = btn("Save draft", () => saveDraft(), "btn msave");
  const list = o.list || h("div", {});
  const dock = o.dock || h("div", { class: "dockbar" });
  let pvEl = null, pvKey = null, pvOpener = null, pvOv = "";
  const slotNow = () => (o.getSlot ? o.getSlot() : null);
  const say = (text, cls) => { S.msg = text ? { text, cls } : null; drawDock(); };
  const fail = (text) => { errBox.replaceChildren(text ? h("div", { class: "cperr", role: "alert", text }) : ""); };
  const changed = () => { S.seq++; /* a late answer of Edit must not overwrite what is on screen now */ S.done = null; S.msg = null; fail(""); if (S.run) S.run.failed = ""; S.words = compareScript(src.value, "").words.script; if (o.onTitle) o.onTitle(title.value.trim(), S.lid); drawDock(); };
  src.addEventListener("input", () => { checked.checked = false; /* the tick was for the earlier script */ changed(); });
  title.addEventListener("input", changed);
  attest.addEventListener("change", changed); checked.addEventListener("change", changed);
  if (o.onAudio) o.onAudio(() => { checked.checked = false; /* and for the earlier audio */ changed(); });

  /* ---- the dock: what is missing, then Save draft / Preview / Add ---- */
  function missing(slot) {
    if (!slot) return "Pick a slot";
    if (slot.ex && slot.ex !== "c_dl-" + S.lid) return "This part already has a lesson: pick another one";
    if (!title.value.trim()) return "Add a title";
    if (o.audioPending && o.audioPending()) return "Press “Use this recording” first";
    if (!audio()) return "Add the audio";
    if (S.words < 5) return "Write the script (5 words at least)";
    if (!attest.checked) return "Tick “I may use this recording and script”";
    return "";
  }
  function addLabel(slot) {
    if (S.run && !S.busy && S.run.failed) return "Try again";
    if (!slot) return "Add";
    const where = slot.book === "xtra" ? slot.cat : "Part " + slot.part;
    return (S.lid && slot.ex === "c_dl-" + S.lid ? "Update " : "Add to ") + where;
  }
  function drawDock() {
    const busy = !!S.busy; title.disabled = src.disabled = attest.disabled = checked.disabled = busy;
    if (S.wasBusy !== busy) { S.wasBusy = busy; drawList(); } /* the saved list cannot be used while a step runs */
    wc.textContent = S.words + " words";
    const has = !!audio() && S.words >= 5, few = S.words < 5;
    trn.disabled = !!S.busy || !audio(); trn.title = audio() ? "" : "Upload or record the audio first (Audio box above).";
    saveM.hidden = few; saveM.disabled = !!S.busy;
    saveM.textContent = S.lid ? "Save new version" : "Save draft";
    editBar.hidden = !S.lid; if (S.lid) editBar.replaceChildren(h("span", {}, "Editing: " + (S.ttl || title.value || "lesson") + (S.n ? " · v " + S.n : "")), btn("Start new", newLesson, "linkish", S.busy ? { disabled: true } : {}));
    if (o.active && !o.active()) return; /* another lesson type owns the dock now */
    const slot = slotNow();
    if (S.done) {
      const kids = [h("p", { class: "okmsg", role: "status", text: S.done.homework ? "Added to " + S.done.label + "." : "Added to " + S.done.label + " as practice only. Students cannot get it as homework. To assign it: Edit, tick “Script checked against the audio”, then add it again." })];
      kids.push(btn("Make another", newLesson, S.done.homework ? "btn" : "btn pri"));
      if (S.done.homework) kids.push(h("button", { type: "button", class: "btn pri", "data-act": "asg-from", "data-ex": "c_" + S.done.exId, "data-from": "create" }, "Assign it"));
      dock.replaceChildren(...kids); return;
    }
    const miss = missing(slot);
    const bad = !S.busy && S.run && S.run.failed;
    const text = S.busy || bad || (S.msg && S.msg.text) || miss || (checked.checked ? "Homework → " : "Practice only → ") + slot.label;
    const kids = [h("p", { class: bad ? "saved bad" : S.msg && !S.busy ? S.msg.cls || "saved" : "saved", role: "status", "aria-live": "polite", text })];
    const off = (on) => (on ? {} : { disabled: true });
    if (has) kids.push(btn(S.lid ? "Save new version" : "Save draft", () => saveDraft(), "btn dsave", off(!S.busy)), btn("Preview", previewIt, "btn", off(!S.busy)), btn(addLabel(slot), () => addNow(), "btn pri", off(!S.busy && !miss)));
    dock.replaceChildren(...kids);
  }

  /* ---- save, approve, publish ---- */
  const sig = () => JSON.stringify([title.value.trim(), src.value, (audio() || {}).url || "", checked.checked]);
  const doSave = () => o.staffApi("dictation/staff", { op: "save", lid: S.lid || undefined, title: title.value, script: src.value, checked: checked.checked, audio: (audio() || {}).url || "" });
  const saved = (r) => { S.lid = r.lid; S.ttl = title.value; S.n = r.n; if (o.onTitle) o.onTitle(title.value.trim(), S.lid); };
  /* The answer to the save of a NEW lesson can be lost: before saving again, look whether it is there.
     The same title, recording and script, not in the Library = that lesson. A failed look-up saves nothing. */
  const norm = (t) => String(t || "").replace(/\r\n?/g, "\n").replace(/\s+/g, " ").trim();
  async function findLost(lost) {
    const r = await o.staffApi("dictation/staff", { op: "list" });
    const near = (r.lessons || []).filter((L) => !L.published && norm(L.title) === norm(lost.title));
    const hit = [];
    for (const L of near) { const g = await o.staffApi("dictation/staff", { op: "get", lid: L.lid }); const v = g.version || {}; if ((v.audio || "") === lost.audio && norm(v.script) === norm(lost.script)) hit.push({ lid: L.lid, n: v.n, audited: !!v.audited }); }
    return hit;
  }
  async function saveOnce(now) {
    if (S.lost && !S.lid) {
      const hit = await findLost(S.lost);
      if (hit.length > 1) { loadList(); throw new Error("It looks saved more than once. Open the right draft below, then add it"); }
      if (hit.length === 1) { const same = S.lost.sig === now; S.lid = hit[0].lid; S.lost = null; if (same) return hit[0]; }
    }
    if (!S.lid) S.lost = { sig: now, title: title.value, script: src.value, audio: (audio() || {}).url || "" };
    const r = await doSave(); S.lost = null; return { lid: r.lid, n: r.n, audited: !!r.audited };
  }
  async function saveDraft() {
    if (S.busy) return;
    if (!attest.checked) return say("Tick “I may use this recording and script” first.", "cperr");
    S.busy = "Saving…"; S.run = null; fail(""); drawDock();
    try { const r = await saveOnce(sig()); saved(r); S.busy = ""; say("Draft saved (v " + r.n + ").", "okmsg"); loadList(); }
    catch (e) { S.busy = ""; fail("Not saved: " + (e.message || e)); drawDock(); }
  }
  async function addNow() {
    if (S.busy) return;
    const slot = slotNow(); if (missing(slot)) return drawDock();
    const step = (n, text) => { S.busy = text + " " + n + "/3"; drawDock(); };
    const now = sig(); if (S.run && S.run.sig !== now) S.run = null;
    let at = "save"; fail(""); S.msg = null;
    try {
      const L = S.lessons.filter((x) => x.lid === S.lid)[0];
      if (!checked.checked && L && L.published && L.approvedMode === "homework") { /* it would be refused at the last step: say so first */
        S.busy = "Checking…"; drawDock();
        const dry = await o.adminApi("admin/dictation", { op: "unpublish", lid: S.lid, dry: true });
        if (dry && dry.live && dry.live.length) { S.busy = ""; fail("This dictation is homework that is still assigned, so it cannot become practice only. Tick “Script checked against the audio”."); return drawDock(); }
      }
      let run = S.run && S.run.n ? S.run : null;
      if (!run) {
        step(1, "Saving");
        run = await saveOnce(now);
        saved({ lid: run.lid, n: run.n }); run.sig = now; S.run = run;
      }
      run.failed = "";
      const homework = checked.checked && run.audited;
      const mode = homework ? "homework" : "practice";
      if (run.approved !== mode) { at = "approve"; step(2, "Approving"); await o.adminApi("admin/dictation", { op: "approve", lid: run.lid, n: run.n, mode }); run.approved = mode; }
      at = "add"; step(3, "Adding");
      const pub = await o.adminApi("admin/dictation", { op: "publish", lid: run.lid, bookId: slot.book, testId: slot.test, part: slot.part, cat: slot.cat || "" });
      S.busy = ""; S.run = null; S.done = { exId: pub.exId, homework, label: slot.label };
      if (o.onPublished) o.onPublished(pub.exId);
      drawDock(); loadList();
    } catch (e) {
      const no = { save: 1, approve: 2, add: 3 }[at], m = String((e && e.message) || e).replace(/\.?$/, ".");
      S.busy = ""; if (!S.run) S.run = { sig: now }; S.run.failed = "✗ Step " + no + " of 3 (" + at + ") failed";
      fail("Step " + no + " of 3 (" + at + ") failed: " + m + (at === "save" ? "" : " The lesson is saved as a draft.")); loadList(); drawDock();
    }
  }
  function transcribe() {
    const a = audio(); if (!a || S.busy) return;
    const go = async () => {
      S.busy = "Transcribing the audio… this can take up to a minute."; fail(""); drawDock();
      try { const d = await o.staffApi("ai/transcribe", { audioId: a.id, tzo: new Date().getTimezoneOffset() }); S.busy = ""; src.value = d.transcript || ""; checked.checked = false; changed(); say("Transcript ready. Check it against the audio.", "saved"); }
      catch (e) { S.busy = ""; fail("Could not transcribe: " + (e.message || e)); drawDock(); }
    };
    if (src.value.trim()) o.ask({ title: "Replace the script?", text: "The text in the Script box will be replaced.", ok: "Replace", onOk: go }); else go();
  }
  // the student screen in the same popup as the other previews, marked here on the device (no AI, nothing saved)
  function closePv() {
    if (!pvEl) return; document.removeEventListener("keydown", pvKey, true); pvEl.remove(); pvEl = null; document.body.style.overflow = pvOv;
    const op = pvOpener; pvOpener = null; if (op && op.isConnected) op.focus();
  }
  function previewIt() {
    if (pvEl) return;
    pvOpener = document.activeElement; pvOv = document.body.style.overflow;
    const box = h("textarea", { rows: 9, spellcheck: "false", autocomplete: "off", "aria-label": "Write what you hear (preview)" }); const res = h("div", { "aria-live": "polite" });
    const au = audio();
    const body = h("div", { class: "cpPvBody dl dl-pvbody", tabindex: "-1" }, h("p", { class: "dl-muted" }, "Student view · preview only, nothing is saved."), au ? audioPlayer(au.url) : h("p", { class: "dl-muted" }, "No audio yet."), box, res);
    const xb = btn("✕", closePv, "btn sm cpPvX", { "aria-label": "Close preview" });
    const slot = slotNow(), miss = missing(slot);
    const foot = h("div", { class: "cpPvFt" }, h("p", { class: "saved", text: miss || (checked.checked ? "Homework → " : "Practice only → ") + slot.label }), btn("Try an answer", () => { const r = compareScript(src.value, box.value); r.script = src.value; r.ai = { corrections: r.corrections, vocabulary_upgrades: [] }; if (o.renderResult) o.renderResult(res, r); else res.textContent = r.pct + "%"; }, "btn"), btn(addLabel(slot), () => { closePv(); addNow(); }, "btn pri", miss || S.busy ? { disabled: true } : {}));
    const modal = h("div", { class: "modal cpPv", role: "dialog", "aria-modal": "true", "aria-labelledby": "dlPvT" }, h("div", { class: "mbox cpPvBox" }, h("div", { class: "cpPvHd" }, h("h3", { id: "dlPvT" }, "Preview — " + (title.value.trim() || "Untitled")), xb), body, foot));
    modal.addEventListener("click", (e) => { if (e.target === modal) closePv(); });
    pvKey = (e) => {
      const dlg = document.getElementById("uiDlg"); if (dlg && !dlg.hidden) return; /* a confirm box on top owns Esc and Tab */
      if (e.key === "Escape") { e.preventDefault(); closePv(); return; }
      if (e.key !== "Tab") return;
      const f = [...modal.querySelectorAll('button:not([disabled]),textarea,a[href],audio[controls],input,[tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null || x === document.activeElement); if (!f.length) return;
      const first = f[0], last = f[f.length - 1], act = document.activeElement;
      if (e.shiftKey && (act === first || !modal.contains(act))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && (act === last || !modal.contains(act))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", pvKey, true); document.body.style.overflow = "hidden"; document.body.append(modal); pvEl = modal; xb.focus();
  }
  function newLesson() { if (S.busy) return; S.seq++; S.lid = ""; S.ttl = ""; S.n = 0; S.words = 0; S.run = null; S.lost = null; S.done = null; title.value = ""; src.value = ""; attest.checked = false; checked.checked = false; closePv(); fail(""); if (o.setAudio) o.setAudio(""); if (o.onTitle) o.onTitle("", ""); S.msg = null; drawDock(); drawList(); }
  const adm = (body, q, ok) => o.ask({ title: q, ok, onOk: async () => { try { await o.adminApi("admin/dictation", body); o.toast && o.toast("Done."); loadList(); } catch (e) { const m = String(e.message || e); say(m, "cperr"); o.toast && o.toast(m, true); /* the line above can be off screen on a phone */ } } });
  /* Delete (admin, soft): dry run -> confirm (hold 2 s via window.uiAsk when reachable, else o.ask with danger, else confirm) -> delete */
  async function delLesson(L, bt) {
    if (bt) bt.disabled = true;
    try {
      const dry = await o.adminApi("admin/dictation", { op: "delete", lid: L.lid, dry: true });
      const live = Number(dry && dry.liveHw) || 0;
      const text = "Delete “" + L.title + "”? It disappears from Lessons" + (dry && dry.published ? ", and is removed from the Library" : "") + ". Students' submitted work is kept." + (dry && dry.live && dry.live.length && o.useText ? " " + o.useText(dry.live) : live > 0 ? " Warning: " + live + " homework still open uses it — students will not be able to open it." : "");
      const go = async () => { try { await o.adminApi("admin/dictation", { op: "delete", lid: L.lid }); if (S.lid === L.lid) newLesson(); else closePv(); say("Deleted.", "okmsg"); o.toast && o.toast("Deleted."); loadList(); } catch (e) { say(String(e.message || e), "cperr"); if (bt) bt.disabled = false; } };
      const cfg = { title: "Delete lesson", text, ok: "Delete", danger: true, hold: 2000, onOk: go, onCancel: () => { if (bt) bt.disabled = false; } };
      if (typeof window.uiAsk === "function") window.uiAsk(cfg);
      else if (o.ask) o.ask(cfg);
      else if (window.confirm(text)) go(); else if (bt) bt.disabled = false;
    } catch (e) { say(String(e.message || e), "cperr"); if (bt) bt.disabled = false; }
  }
  /* Remove from Library: dry run first; open homework using it is named and needs a 2 s hold */
  async function removeLesson(L, bt) {
    if (bt) bt.disabled = true;
    const back = () => { if (bt) bt.disabled = false; };
    try {
      const dry = await o.adminApi("admin/dictation", { op: "unpublish", lid: L.lid, dry: true });
      const live = (dry && dry.live) || [];
      const go = async () => { try { await o.adminApi("admin/dictation", { op: "unpublish", lid: L.lid }); o.toast && o.toast("Removed from the Library."); loadList(); } catch (e) { say(String(e.message || e), "cperr"); back(); } };
      o.ask({ title: "Remove “" + L.title + "” from the Library?", text: (live.length && o.useText ? o.useText(live) + " " : "") + "Submitted results are kept.", ok: "Remove from Library", danger: true, hold: live.length ? 2000 : undefined, onOk: go, onCancel: back });
    } catch (e) { say(String(e.message || e), "cperr"); back(); }
  }
  const when = (ts) => { const d = ts ? new Date(ts) : null; return d && !isNaN(d) ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""; };
  const head = (n) => h("div", { class: "cardhd" }, h("h3", {}, "Saved dictations" + (n == null ? "" : " (" + n + ")")));
  function drawList() {
    if (!S.loaded) return;
    if (!S.lessons.length) { list.replaceChildren(h("section", { class: "xcard" }, head(0), h("p", { class: "dl-muted" }, "No dictations yet."))); return; }
    const pill = (t, cls, tip) => h("span", { class: "pill" + (cls ? " " + cls : ""), title: tip || null }, t);
    list.replaceChildren(h("section", { class: "xcard" }, head(S.lessons.length), h("ul", { class: "rowlist" }, ...S.lessons.map((L) => { const aud = ["GATE_PASS", "GATE_PASS_WITH_EXCLUSIONS", "SCRIPT_CHECKED"].includes(L.gate); const fresh = L.approved === L.cur; const mine = S.lid === L.lid;
        const meta = ["v " + L.cur, L.approved ? "Approved v" + L.approved + " (" + L.approvedMode + ")" : "Not approved", when(L.ts)].filter(Boolean).join(" · ");
        const slot = slotNow(); const why = !slot ? "Pick a slot or category at the top of Create first." : slot.ex && slot.ex !== "c_dl-" + L.lid ? "That part already has an exercise." : "";
        const pub = () => btn("Add to Library" + (slot ? " · " + slot.label : ""), () => { const sl = slotNow(); if (!sl) return say("Pick a free Listening slot (book, test, part) or an Extra practice category first.", "cperr"); adm({ op: "publish", lid: L.lid, bookId: sl.book, testId: sl.test, part: sl.part, cat: sl.cat || "" }, "Add approved version " + L.approved + " of “" + L.title + "” to the Library at " + sl.label + "?", "Add to Library"); }, "btn sm", why || S.busy ? { disabled: true } : {});
        const approveP = () => btn("Approve for practice", () => adm({ op: "approve", lid: L.lid, n: L.cur, mode: "practice" }, "Approve version " + L.cur + " of “" + L.title + "” for practice?", "Approve"), "btn sm", S.busy ? { disabled: true } : {});
        const canPub = L.approved && L.published !== L.approved; /* the next step only when not yet in the Library at this version */
        const off = S.busy ? { disabled: true } : {};
        const hwB = !aud || (fresh && L.approvedMode === "homework") ? null : btn("Approve for homework", () => adm({ op: "approve", lid: L.lid, n: L.cur, mode: "homework" }, "Approve version " + L.cur + " of “" + L.title + "” for homework? Students will be marked on it.", "Approve"), "btn sm", off);
        const prB = !fresh || L.approvedMode === "homework" ? approveP() : null;
        const next = !fresh ? hwB || prB : canPub ? pub() : null;
        const pubOld = L.approved && !(fresh && canPub) ? pub() : null;
        const hw = next === hwB ? null : hwB, prac = next === prB ? null : prB;
        const state = !L.published ? pill("Draft", "") : L.published === L.cur ? pill("In Library", "ok") : pill("In Library v" + L.published + " · newer draft", "pend");
        return h("li", { class: mine ? "editing" : "" },
          h("div", { class: "m" }, h("b", { title: "#" + String(L.lid).slice(0, 4) }, L.title), state, aud ? pill("Checked against audio", "ok") : pill("Practice only", "", "Homework needs the script checked against the audio."), h("span", { class: "meta" }, meta + (mine ? " · editing" : ""))),
          h("div", { class: "acts" }, next, btn("Edit", () => edit(L.lid), "btn sm", off)),
          h("details", { class: "xfold" }, h("summary", {}, "More"), h("div", { class: "dl-row" }, hw, prac, pubOld,
            L.published ? btn("Remove from Library", (e) => removeLesson(L, e.currentTarget), "btn sm", off) : null, btn("Delete", (e) => delLesson(L, e.currentTarget), "btn sm bad", { "aria-label": "Delete " + L.title, ...off })),
            why && (canPub || pubOld) ? h("p", { class: "dl-muted" }, why) : null)); }))));
  }
  window.MD_DLSLOT = () => { drawDock(); drawList(); };
  async function loadList() {
    try { const r = await o.staffApi("dictation/staff", { op: "list" }); S.lessons = (r.lessons || []).sort((x, y) => (y.ts || 0) - (x.ts || 0)); }
    catch (e) { list.replaceChildren(h("section", { class: "xcard" }, head(), h("p", { class: "cperr", text: "Could not load the lessons: " + (e.message || e) }), btn("Try again", () => { list.replaceChildren(skel()); loadList(); }, "btn sm"))); return; }
    S.loaded = true; drawList(); drawDock();
  }
  async function edit(lid) {
    if (S.busy) return;
    const mine = ++S.seq;
    try { const r = await o.staffApi("dictation/staff", { op: "get", lid }); if (S.busy || mine !== S.seq) return; const v = r.version; S.lid = lid; S.ttl = v.title || ""; S.n = v.n; S.run = null; S.lost = null; S.done = null; title.value = v.title || "";
      if (o.setAudio) o.setAudio(v.audio || ""); attest.checked = true;
      src.value = typeof v.script === "string" ? v.script : oldScript(v); checked.checked = !!v.audited; S.words = compareScript(src.value, "").words.script; closePv(); fail(""); if (o.onTitle) o.onTitle(title.value.trim(), lid);
      S.msg = null; drawDock(); drawList(); if (editBar.scrollIntoView) editBar.scrollIntoView({ block: "center" }); } catch (e) { fail(String(e.message || e)); }
  }
  const oldScript = (v) => { try { const d = JSON.parse(v.json); const off = new Set(v.deselected || []); return d.transcript.sentences.filter((x) => x.enabled !== false && !off.has(x.id)).map((x) => x.cleanText).join(" "); } catch { return ""; } };
  const sample = btn("Fill in a sample", () => { title.value = "Sample: joining a club"; src.value = SAMPLE; attest.checked = true; checked.checked = false; changed(); }, "linkish");
  el.replaceChildren(h("section", { class: "xcard dl-author" },
    h("div", { class: "cardhd" }, h("span", { class: "stepno", "aria-hidden": "true" }), h("h3", {}, "Lesson text")),
    editBar,
    h("div", { class: "fgrid" }, h("label", { class: "field wide", for: "dlTitle" }, "Title", title), h("div", { class: "field wide" }, h("div", { class: "lblrow" }, h("label", { for: "dlScript" }, "Script"), trn), src)),
    h("div", { class: "dl-row dl-under" }, wc, sample),
    h("label", { class: "dl-chk" }, attest, h("span", {}, "I may use this recording and script")), h("label", { class: "dl-chk" }, checked, h("span", {}, "Script checked against the audio (needed for homework)")),
    errBox, saveM));
  list.replaceChildren(skel());
  drawDock(); loadList();
}
