/* ===== core.js: shared workstation. Helpers, storage, queue, case workspace, result, concealer seat. ===== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtD(iso) { if (!iso) return ""; const p = iso.split("-").map(Number); return p[2] + " " + MON[p[1] - 1] + " " + p[0]; }
function addDays(iso, n) { const p = iso.split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10); }
function dayDiff(a, b) { const f = s => { const p = s.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }; return Math.round((f(b) - f(a)) / 864e5); }
const money = n => "PHP " + Number(n).toLocaleString("en-US");
const hhmmss = t => new Date(t).toTimeString().slice(0, 8);
function mmss(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function hashSeed() { let h = 2166136261; for (let i = 0; i < arguments.length; i++) { const s = String(arguments[i]); for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619); } h ^= 124; } return h >>> 0; }

/* ----- storage: localStorage first, optional artifact db ----- */
const NS = "kycdesk.v1.";
function lsGet(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { } }
let DB = null;
function saveLine(t) { const e = $("#save"); if (e) e.textContent = t; }
function dbSave(coll, id, doc) { if (!DB) return; try { DB.collection(coll).doc(id).set(doc).then(() => saveLine("Saved to this page."), () => saveLine("Saved in this browser only.")); } catch (e) { } }

/* ----- settings ----- */
const CFG = Object.assign({ timer: false, timerMin: 20, market: "PH", seed: null, level: { d1: 2, d2: 2, d3: 2, d4: 2 }, seat: { d1: "analyst", d2: "analyst", d3: "analyst", d4: "analyst" } }, lsGet("settings", {}));
(function () { const q = new URLSearchParams(location.search).get("seed"); if (q != null && q !== "") CFG.seed = parseInt(q, 10); if (CFG.seed == null || isNaN(CFG.seed)) CFG.seed = Math.floor(Math.random() * 1e9); const m = new URLSearchParams(location.search).get("market"); if (m) CFG.market = m; })();
function saveCfg() { lsSet("settings", CFG); }

/* ----- desks ----- */
const DESKS = {};
const DESK_ORDER = ["d1", "d2", "d3", "d4"];
const DESK_META = {
  d1: { n: 1, name: "Individual onboarding (CDD)", plain: "Check one new person's ID and details, screen them, rate the risk, decide how much diligence they need.", practise: "Spotting mismatches between documents, clearing screening hits by comparing named identifiers, and matching diligence to risk.", ch: ["ch1", "ch2", "ch4"], conc: ["ch7"], built: "Built" },
  d2: { n: 2, name: "Business onboarding (KYB and ownership)", plain: "Check a company's papers, find the real people behind it, rate the risk.", practise: "Working out who owns 20 percent or more, directly or through other companies, and who controls the company by other means.", ch: ["ch3", "ch2"], conc: ["ch7"], built: "Built" },
  d3: { n: 3, name: "EDD file", plain: "Build the deeper file for a high-risk customer: PEP, source of funds, source of wealth, approval note.", practise: "Matching each wealth claim to evidence and writing an approval note for senior management.", ch: ["ch5"], conc: ["ch7"], built: "Built" },
  d4: { n: 4, name: "Periodic and trigger review", plain: "Compare what the file says with what the account does, then keep, raise or lower the rating.", practise: "Finding gaps between expected and actual activity and justifying a rating change with a named fact.", ch: ["ch6"], conc: ["ch7"], built: "Built" }
};
const LEVELS = { 1: "1 Easy", 2: "2 Normal", 3: "3 Hard", 4: "4 Mixed" };
const SEATS = { analyst: "Analyst seat", conceal: "Concealer's view" };
const RISKY_SHARE = 0.5, SESSION = 3;

/* ----- queue, cases, work ----- */
const Q = {}, CASES = {}, WORK = {}, ATT = {};
DESK_ORDER.forEach(d => { Q[d] = lsGet(d + ".queue", null); WORK[d] = lsGet(d + ".work", {}); ATT[d] = lsGet(d + ".attempts", []); });
function pickV(r, level) { if (level == 1) return r() < .5 ? 0 : 1; if (level == 3) return r() < .5 ? 2 : 3; if (level == 2) { const x = r(); return x < .3 ? 0 : x < .6 ? 1 : x < .8 ? 2 : 3; } return Math.floor(r() * 4); }
function newDesc(desk, force) {
  const D = DESKS[desk], q = Q[desk], n = q.n++, seed = hashSeed(CFG.seed, desk, n), r = rng(seed);
  const shapes = D.shapes, shape = (force && force.shape) || (n < 4 ? shapes[(n + (CFG.seed % 4)) % 4] : pick(r, shapes));
  const level = (force && force.level) || CFG.level[desk] || 2;
  const d = { id: D.prefix + "-" + (3000 + n), seed: (force && force.seed != null) ? force.seed : seed, shape, v: force && force.v != null ? force.v : pickV(r, level), risky: force && force.risky != null ? force.risky : r() < RISKY_SHARE, level, due: ri(r, -1, 5), age: ri(r, 0, 6), assigned: n < 2 ? "You" : "Unassigned", market: CFG.market };
  return d;
}
function ensureQueue(desk) {
  if (!DESKS[desk]) return;
  if (!Q[desk] || !Array.isArray(Q[desk].items)) { Q[desk] = { n: 0, items: [] }; for (let i = 0; i < 6; i++) Q[desk].items.push(newDesc(desk)); saveQ(desk); }
}
function saveQ(desk) { lsSet(desk + ".queue", Q[desk]); }
function descOf(desk, id) { return Q[desk].items.find(x => x.id === id); }
function getCase(desk, id) { if (!CASES[id]) { const d = descOf(desk, id); if (!d) return null; CASES[id] = DESKS[desk].makeCase(d); } return CASES[id]; }
const wkey = (id, seat) => id + "|" + seat;
function getW(desk, id, seat, create) {
  const k = wkey(id, seat); let w = WORK[desk][k];
  if (!w && create) { w = WORK[desk][k] = { seat, started: Date.now(), elapsed: 0, last: Date.now(), tab: "profile", tasks: {}, docs: {}, hits: {}, screen: { run: false }, factors: {}, ov: {}, fig: {}, reason: "", dec: "", req: {}, note: "", scratch: "", audit: [], done: false, cm: {} }; }
  return w;
}
let saveT = null;
function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(flush, 300); }
function flush() { clearTimeout(saveT); const w = curW(); if (w) accrue(w); if (S.desk && WORK[S.desk]) lsSet(S.desk + ".work", WORK[S.desk]); lsSet("draft", { view: S.view, desk: S.desk, caseId: S.caseId, hb: S.hb }); saveLine("Saved in this browser " + hhmmss(Date.now()) + "."); }
function accrue(w) { const n = Date.now(); if (S.view === "case" && !w.done && document.visibilityState === "visible") w.elapsed += Math.min(n - w.last, 5000); w.last = n; }
function log(txt) { const w = curW(); if (!w) return; const a = w.audit, l = a[a.length - 1]; if (l && l.x === txt) return; a.push({ t: Date.now(), x: txt }); }
function hasWork(w) { return !!w && (w.audit.length > 1 || Object.keys(w.fig).length > 0 || Object.keys(w.own || {}).length > 0 || Object.keys(w.ev || {}).length > 0 || !!w.reason || !!w.dec || !!w.note); }
function statusOf(desk, desc, seat) { const w = getW(desk, desc.id, seat, false); if (w && w.done) return "Completed"; if (w) return "In progress"; return "Action required"; }

/* ----- app state ----- */
const S = { view: "home", desk: "d1", caseId: null, qtab: "all", hb: { ch: "ch0", sec: null, q: "" }, armKey: false, armNew: false, stopped: false };
const VIEWS = {};
const ACT = {};
const curDeskId = () => S.desk;
const curD = () => DESKS[S.desk];
const curSeat = () => CFG.seat[S.desk] || "analyst";
const curC = () => S.caseId ? getCase(S.desk, S.caseId) : null;
const curW = () => (S.view === "case" || S.view === "result") && S.caseId ? getW(S.desk, S.caseId, curSeat(), false) : null;
function setPath(o, path, val) { const p = path.split("."); let t = o; for (let i = 0; i < p.length - 1; i++) { if (t[p[i]] == null || typeof t[p[i]] !== "object") t[p[i]] = {}; t = t[p[i]]; } t[p[p.length - 1]] = val; }
function getPath(o, path) { return path.split(".").reduce((a, k) => a == null ? undefined : a[k], o); }
const bid = (path, v) => "b-" + path.replace(/[^\w]/g, "_") + (v === undefined ? "" : "__" + v);
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); $("#live").textContent = msg; setTimeout(() => t.remove(), 3200); }

/* ----- form-control helpers (all bound by path into the work object) ----- */
function ta(path, w, ph, rows) { return `<textarea id="${bid(path)}" data-bind="${path}" rows="${rows || 3}" placeholder="${esc(ph || "")}">${esc(getPath(w, path) || "")}</textarea>`; }
function num(path, w) { const v = getPath(w, path); return `<input type="number" inputmode="numeric" min="0" id="${bid(path)}" data-bind="${path}" value="${v == null ? "" : esc(v)}">`; }
function radios(path, w, opts, cls) { const cur = getPath(w, path); return `<div class="rg ${cls || ""}" role="radiogroup">` + opts.map(o => `<label><input type="radio" name="${path}" id="${bid(path, o[0])}" data-bind="${path}" value="${esc(o[0])}" ${cur === o[0] ? "checked" : ""}> ${esc(o[1])}</label>`).join("") + `</div>`; }
function sel(path, w, opts, first, dis) { const cur = getPath(w, path) || ""; return `<select id="${bid(path)}" data-bind="${path}" ${dis ? "disabled" : ""}>` + (first != null ? `<option value="">${esc(first)}</option>` : "") + opts.map(o => `<option value="${esc(o[0])}" ${cur === o[0] ? "selected" : ""}>${esc(o[1])}</option>`).join("") + `</select>`; }
function chk(path, w, label) { return `<label style="display:flex;gap:8px;align-items:flex-start;font-weight:500;margin:4px 0;min-height:44px"><input type="checkbox" id="${bid(path)}" data-bind="${path}" ${getPath(w, path) ? "checked" : ""} style="width:22px;height:22px;flex:none;margin-top:8px"> <span style="padding-top:8px">${esc(label)}</span></label>`; }
const kv = rows => `<dl class="kv">` + rows.filter(r => r[1] != null && r[1] !== "").map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("") + `</dl>`;

/* ----- labels ----- */
const TASK_ST = [["not", "Not started"], ["prog", "In progress"], ["done", "Done"], ["info", "Needs info"]];
const stName = v => (TASK_ST.find(x => x[0] === v) || TASK_ST[0])[1];
const DOC_DEC = [["acc", "Accepted"], ["rej", "Not accepted"], ["more", "Need another document"]];
const HIT_DEC = [["false", "False match (clear, with reason)"], ["possible", "Possible match (needs more info)"], ["true", "True match (escalate)"]];
const decName = (arr, v) => (arr.find(x => x[0] === v) || ["", v || "none"])[1];
const BANDS = ["Low", "Medium", "High"];
const LVL = { L: "Low", M: "Medium", H: "High" };
function bandOf(c, w) { if (w.ov && w.ov.band) return w.ov.band; return suggestBand(c, w); }
function suggestBand(c, w) { const D = DESKS[c.desk]; let m = 0, any = false; D.factors.forEach(f => { if (f.na) return; const v = w.factors[f.id]; if (v) { any = true; m = Math.max(m, "LMH".indexOf(v)); } }); return any ? BANDS[m] : ""; }
function allRated(c, w) { return DESKS[c.desk].factors.every(f => f.na || w.factors[f.id]); }
function lateText(due) { return due < 0 ? `<span class="tag bad">Overdue by ${-due} day${due === -1 ? "" : "s"}</span>` : due === 0 ? `<span class="tag warn">Due today</span>` : `due in ${due} day${due === 1 ? "" : "s"}`; }

/* ----- audit wording for bound changes ----- */
function auditFor(path, val, c, w) {
  const D = DESKS[c.desk], p = path.split(".");
  if (p[0] === "tasks") return `Task "${(D.tasks.find(t => t.id === p[1]) || {}).name}" set to ${stName(val)}`;
  if (p[0] === "docs" && p[2] === "dec") return `Document "${(c.docs.find(d => d.id === p[1]) || {}).type}": ${decName(DOC_DEC, val)}`;
  if (p[0] === "hits" && p[2] === "dec") return `Screening hit "${(c.hits.find(h => h.id === p[1]) || {}).matched}": ${decName(HIT_DEC, val)}`;
  if (p[0] === "factors") return `Risk factor "${(D.factors.find(f => f.id === p[1]) || {}).label}" set to ${LVL[val]}`;
  if (p[0] === "own" && p[2] === "basis") return `Ownership: recorded what ${((c.own.persons.concat(c.own.corps)).find(x => x.id === p[1]) || {}).name || "a person"} is`;
  if (p[0] === "own" && p[2] === "state") return `Ownership: recorded whether the person behind ${((c.own.corps).find(x => x.id === p[1]) || {}).name || "a holder"} is shown`;
  if (p[0] === "ev" && p[2] === "doc") return `Evidence: linked a document to the claim "${((c.claims || []).find(x => x.id === p[1]) || {}).text || "a claim"}"`;
  if (p[0] === "ev" && p[2] === "res") return `Evidence: recorded what the document shows for "${((c.claims || []).find(x => x.id === p[1]) || {}).text || "a claim"}"`;
  if (p[0] === "ev" && p[2] === "amt") return `Evidence: recorded the amount the document supports for "${((c.claims || []).find(x => x.id === p[1]) || {}).text || "a claim"}"`;
  if (path === "esc") return val === "yes" ? "Marked for senior review" : "Kept at analyst level";
  if (path === "ov.band") return val ? `Band override to ${val}` : "Band override removed";
  if (path === "dec") return `Decision selected: ${(D.decisions.find(d => d.id === val) || {}).label}`;
  if (p[0] === "req") return `Document request ${val ? "ticked" : "unticked"}: ${(D.requests.find(r => r.id === p[1]) || {}).label}`;
  if (p[0] === "fig" && D.figLabels && D.figLabels[p[1]]) return `Recorded "${D.figLabels[p[1]]}"`;
  if (p[0] === "cm" && p[2] === "kind") return `Marked "${(c.pic.find(r => r.key === p[1]) || {}).label}" as ${({ match: "matches", gap: "a gap", odd: "an honest oddity" })[val]}`;
  if (p[0] === "cm" && p[2] === "rec") return `Named the record for "${(c.pic.find(r => r.key === p[1]) || {}).label}"`;
  return null;
}

/* ----- render pipeline ----- */
let lastKey = "";
function render() {
  const a = document.activeElement, id = a && a.id, selr = a && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null, sy = window.scrollY;
  document.body.setAttribute("data-seat", S.view === "case" || S.view === "result" || S.view === "queue" ? (curSeat() === "conceal" ? "conceal" : "analyst") : "analyst");
  let html; try { html = VIEWS[S.view](); } catch (e) { console.error(e); html = `<div class="card"><h2>Something went wrong on this screen</h2><p>${esc(e.message)}</p><button class="btn" data-act="go" data-view="home">Back to home</button></div>`; }
  $("#app").innerHTML = html;
  const key = S.view + "|" + (S.caseId || "") + "|" + (S.view === "handbook" ? S.hb.ch : "");
  if (key !== lastKey) { window.scrollTo(0, 0); lastKey = key; } else window.scrollTo(0, sy);
  if (id) { const e = document.getElementById(id); if (e) { try { e.focus({ preventScroll: true }); if (selr && e.setSelectionRange) e.setSelectionRange(selr[0], selr[1]); } catch (x) { } } }
  if (S.view === "handbook" && S.hb.sec) { const t = document.getElementById("sec-" + S.hb.sec); if (t) { t.scrollIntoView(); t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash"); } S.hb.sec = null; }
  tick();
}
function go(view, o) { flush(); Object.assign(S, { armKey: false, armNew: false, stopped: false }, o || {}); S.view = view; if (view === "case" || view === "result") { const w = getW(S.desk, S.caseId, curSeat(), false); if (w) w.last = Date.now(); } render(); flush(); }
function tick() {
  const w = curW(), e = $("#elapsed"); if (!w || !e) return; accrue(w);
  if (CFG.timer) { const left = CFG.timerMin * 60000 - w.elapsed; e.textContent = left > 0 ? "Time left " + mmss(left) : "Target time passed. You can keep working."; } else e.textContent = "Time on case " + mmss(w.elapsed);
}
setInterval(() => { if (S.view === "case") tick(); }, 1000);

/* ----- queue view ----- */
VIEWS.queue = function () {
  const desk = S.desk, D = DESKS[desk], seat = curSeat(); ensureQueue(desk);
  const items = Q[desk].items.map(d => ({ d, st: statusOf(desk, d, seat) }));
  const cnt = k => k === "all" ? items.length : items.filter(x => x.st === k).length;
  const tabs = [["Action required", "Action required"], ["In progress", "In progress"], ["Completed", "Completed"], ["all", "All"]];
  const rows = items.filter(x => S.qtab === "all" || x.st === S.qtab);
  const meta = DESK_META[desk];
  return `<div class="crumb"><button class="btn ghost sm" data-act="go" data-view="home">Home</button><h1>${esc(D.name)}</h1>
<span class="tag seat">${SEATS[seat]}</span><span class="tag mute">Level ${esc(LEVELS[CFG.level[desk]])}</span></div>
<div class="card"><div class="row">
<button class="btn pri" data-act="take-next">Take next case</button>
<button class="btn" data-act="new-case">New random case</button>
<button class="btn" data-act="hb-open" data-ch="${meta.ch[0]}">Open Handbook chapter</button>
<div class="seatsw grow" style="min-width:260px">${seatBtns(desk)}</div></div>
<p class="small" style="margin:8px 0 0">Due dates are fictional. Saved attempts are never changed by taking or adding cases.</p></div>
<div class="tabs" role="tablist" aria-label="Queue status">${tabs.map(t => `<button role="tab" data-act="qtab" data-q="${t[0]}" aria-selected="${S.qtab === t[0]}">${t[1]} (${cnt(t[0])})</button>`).join("")}</div>
${rows.length ? `<table class="rt" aria-label="Work queue"><thead><tr><th>Case ID</th><th>Customer</th><th>Case type</th><th>Risk tier</th><th>Due</th><th>Age</th><th>Status</th><th>Assigned</th></tr></thead><tbody>
${rows.map(x => queueRow(desk, x.d, x.st, seat)).join("")}</tbody></table>` : `<div class="card">No cases in this tab.</div>`}`;
};
function queueRow(desk, d, st, seat) {
  const c = getCase(desk, d.id), w = getW(desk, d.id, seat, false);
  const tier = w && w.done ? bandOf(c, w) || "Not rated" : (w && suggestBand(c, w)) ? bandOf(c, w) : "Not rated yet";
  const late = d.due < 0 && st !== "Completed";
  return `<tr class="${late ? "late" : ""}"><td data-l="Case ID"><button class="linkbtn" data-act="open-case" data-id="${d.id}">${d.id}</button></td><td data-l="Customer">${esc(c.cust.name)}</td><td data-l="Case type">${esc(c.cust.caseType)}</td><td data-l="Risk tier">${esc(tier)}</td><td data-l="Due">${st === "Completed" ? "Closed" : lateText(d.due)}</td><td data-l="Age">${d.age} day${d.age === 1 ? "" : "s"}</td><td data-l="Status"><span class="tag ${st === "Completed" ? "ok" : st === "In progress" ? "seat" : "mute"}">${st}</span></td><td data-l="Assigned">${esc(d.assigned)}</td></tr>`;
}
function seatBtns(desk) { const s = CFG.seat[desk]; return `<button data-act="seat" data-desk="${desk}" data-seat="analyst" aria-pressed="${s === "analyst"}">Analyst seat (blue)</button><button data-act="seat" data-desk="${desk}" data-seat="conceal" aria-pressed="${s === "conceal"}">Concealer's view (red)</button>`; }

/* ----- case view ----- */
function startCase(desk, id) {
  S.desk = desk; S.caseId = id; const seat = CFG.seat[desk]; const w = getW(desk, id, seat, true);
  if (!w.audit.length) { w.audit.push({ t: Date.now(), x: "Case opened in the " + SEATS[seat] }); }
  if (w.done) go("result", {}); else go("case", {});
}
VIEWS.case = function () {
  const c = curC(), D = curD(), w = getW(S.desk, S.caseId, curSeat(), true);
  if (!c) return `<div class="card">Case not found. <button class="btn" data-act="go" data-view="queue">Back to the queue</button></div>`;
  const conceal = curSeat() === "conceal";
  const bar = `<div class="cwbar"><button class="btn ghost sm" data-act="go" data-view="queue">Back to queue</button><b class="grow" style="font-size:17px">${c.id} <span class="small">${esc(c.cust.name)}</span></b>
<span class="small" id="elapsed" aria-live="off"></span>
<div class="seatsw" style="min-width:280px">${seatBtns(S.desk)}</div>
<button class="btn sm" data-act="hb-open" data-ch="${(conceal ? D.hbConceal : D.hbMain)}" data-from="case">Handbook</button>
<button class="btn sm" data-act="swap-case">${S.armNew ? "Press again to swap this case" : "New random case"}</button></div>`;
  return bar + `<div class="cw"><div class="split">${conceal ? concealPanes(c, w, D) : analystPanes(c, w, D)}</div></div>`;
};
function strip(c, w) {
  const u = c.cust, rate = DESKS[c.desk].fixedRating ? DESKS[c.desk].fixedRating(c, w) : w.done || suggestBand(c, w) ? bandOf(c, w) || "Not rated yet" : "Not rated yet";
  return `<section class="card strip" aria-label="Customer"><h2>${esc(u.name)}</h2><p class="small" style="margin:0 0 8px">${esc(u.caseType)}</p><dl>
<dt>Customer type</dt><dd>${esc(u.type)}</dd><dt>Customer ID</dt><dd>${esc(u.custId)}</dd><dt>Onboarding date</dt><dd>${esc(fmtD(u.onboard))}</dd>
<dt>Declared purpose</dt><dd>${esc(u.purpose)}</dd><dt>Product requested</dt><dd>${esc(u.product)}</dd><dt>Branch or channel</dt><dd>${esc(u.channel)}</dd>
<dt>Current rating</dt><dd>${esc(rate)}</dd><dt>Prior rating</dt><dd>${esc(u.prior)}</dd><dt>Prior cases</dt><dd>${u.priorCases}</dd><dt>Reports filed</dt><dd>${u.reports}</dd></dl></section>`;
}
const LOCK = `<svg class="lockic" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z" fill="currentColor"/></svg>`;
function locked(D, t, w) { return (t.needs || []).filter(n => w.tasks[n] !== "done"); }
function taskList(c, w, D) {
  const nd = D.tasks.filter(t => w.tasks[t.id] === "done").length, open = S.tasksOpen == null ? window.innerWidth >= 1000 : S.tasksOpen;
  return `<details class="card" id="tasks" aria-label="Task checklist" ${open ? "open" : ""}><summary><h2 style="display:inline">Tasks (${nd} of ${D.tasks.length} done)</h2></summary><p class="small" style="margin:6px 0 4px">You mark each task yourself.</p><ul class="tasks">` + D.tasks.map(t => {
    const lk = locked(D, t, w), st = w.tasks[t.id] || "not";
    return `<li><div class="tn">${lk.length ? LOCK : ""}<span>${esc(t.name)}</span></div>${lk.length ? `<div class="need">Locked until done: ${lk.map(n => esc(D.tasks.find(x => x.id === n).name)).join(", ")}</div>` : ""}
<label class="sr" for="${bid("tasks." + t.id)}">Status of ${esc(t.name)}</label>${sel("tasks." + t.id, w, TASK_ST.filter(x => !(lk.length && x[0] === "done")), null, false)}</li>`;
  }).join("") + `</ul></details>`;
}
function analystPanes(c, w, D) {
  const tabs = D.tabs, cur = tabs.includes(w.tab) ? w.tab : tabs[0];
  return `<div class="pane l">${strip(c, w)}${taskList(c, w, D)}</div>
<div class="pane c"><div class="tabs" role="tablist" aria-label="Case tabs">${tabs.map(t => `<button role="tab" id="tab-${t}" data-act="tab" data-tab="${t}" aria-selected="${t === cur}">${TAB_NAME[t]}</button>`).join("")}</div>
<section class="card panel" role="tabpanel" aria-labelledby="tab-${cur}">${TABS[cur](c, w, D)}</section></div>
<div class="pane r">${decisionPanel(c, w, D)}${dock(c, w, D)}</div>`;
}
const TAB_NAME = { profile: "Profile", documents: "Documents", evidence: "Evidence", ownership: "Ownership", screening: "Screening", risk: "Risk", triggers: "Triggers", activity: "Activity", notes: "Notes" };
const TABS = {};
TABS.profile = function (c, w, D) {
  return `<h2>Profile: application as submitted</h2>${kv(c.form)}<h3>Desk rules (this practice institution; invented)</h3><ol>${c.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ol>
<p class="small">Case date for this file: <b>${esc(fmtD(c.today))}</b>. Every date in this case is counted from it.</p>`;
};
function docCard(c, d, w, readOnly, noDec) {
  const dw = w.docs[d.id] || {}, open = dw.opened || readOnly;
  const head = `<header><b>${esc(d.type)}</b><span class="small">${esc(d.issuer)}</span>${!readOnly ? (open ? `<span class="tag ok">Opened</span>` : `<button class="btn sm" data-act="open-doc" data-id="${d.id}">Open document</button>`) : ""}</header>`;
  if (!open) return `<article class="doc" id="doc-${d.id}">${head}</article>`;
  const rows = [["Type", d.type], ["Issuer", d.issuer], ["Number", d.number], ["Name as printed", d.name], [d.dobLabel || "Date of birth", d.dob ? fmtD(d.dob) : null], ["Issued", d.issued ? fmtD(d.issued) : null], ["Expiry", d.expiry ? fmtD(d.expiry) : (d.noExpiry ? "No expiry printed" : null)], ["Address", d.address]].concat(d.extra || []);
  const dec = readOnly || noDec ? "" : `<h3>Your decision on this document</h3>${radios("docs." + d.id + ".dec", w, DOC_DEC)}<label for="${bid("docs." + d.id + ".reason")}">Reason (type it yourself)</label>${ta("docs." + d.id + ".reason", w, "What you compared and why", 2)}`;
  return `<article class="doc" id="doc-${d.id}">${head}<div class="body">${kv(rows)}<div class="imgnote"><b>Image note:</b> ${esc(d.note)}</div>${dec}</div></article>`;
}
TABS.documents = function (c, w, D) {
  return `<h2>Documents in the file</h2><p class="small">Open a document to read it. Invented numbers start with XX.</p>${c.docs.map(d => docCard(c, d, w, false)).join("")}`;
};
TABS.screening = function (c, w, D) {
  const run = w.screen.run, who = c.screenWho || "the customer name", hits = D.visibleHits ? D.visibleHits(c, w) : c.hits;
  if (!run) return `<h2>Screening</h2><p>Screening has not been run for ${esc(who)}.</p><button class="btn pri" data-act="run-screen">Run screening on ${esc(who)}</button>`;
  const id = c.ident;
  return `<h2>Screening results</h2><p>${hits.length ? `${hits.length} possible match${hits.length === 1 ? "" : "es"} returned.` : "No hits were returned for these names."} A possible match is not a confirmed match.${c.screenNote ? " " + esc(c.screenNote) : ""}</p>
${id ? `<div class="callout"><b>Customer on file</b>: date of birth ${esc(fmtD(id.dob))}, nationality ${esc(id.nat)}, place ${esc(id.place)}, role ${esc(id.role)}.</div>` : ""}
<div class="hits">${hits.map(h => hitCard(c, h, w)).join("")}</div>`;
};
function hitCard(c, h, w) {
  const hw = w.hits[h.id] || {}, op = hw.opened, idn = h.ident || c.ident, onFile = h.ident ? "Person on file" : "Customer on file";
  return `<article class="hit"><div class="hh"><b>${esc(h.matched)}</b><span class="row"><span class="tag mute">${esc(h.list)}</span><span class="tag ${h.strength === "Strong" ? "bad" : h.strength === "Medium" ? "warn" : "mute"}">Match strength: ${esc(h.strength)}</span></span></div>
<div class="hb">${op ? `${h.who ? `<p class="small">Screened name: ${esc(h.who)}</p>` : ""}<table class="cmp"><tr><th>Identifier</th><th>List entry</th><th>${onFile}</th></tr>
<tr><td>Date of birth</td><td>${esc(h.dob)}</td><td>${esc(fmtD(idn.dob))}</td></tr><tr><td>Nationality</td><td>${esc(h.nat)}</td><td>${esc(idn.nat)}</td></tr>
<tr><td>Place</td><td>${esc(h.place)}</td><td>${esc(idn.place)}</td></tr><tr><td>Role</td><td>${esc(h.role)}</td><td>${esc(idn.role)}</td></tr></table>
<p class="small">Source: ${esc(h.src)}. ${esc(h.note)}</p>
<h3>Your disposition</h3>${radios("hits." + h.id + ".dec", w, HIT_DEC)}
<label for="${bid("hits." + h.id + ".reason")}">Reason: name the identifiers you compared</label>${ta("hits." + h.id + ".reason", w, "Which identifiers matched or did not, and what that means", 3)}`
      : `<button class="btn sm" data-act="open-hit" data-id="${h.id}">Open this hit</button>`}</div></article>`;
}
TABS.risk = function (c, w, D) {
  const groups = [["customer", "Customer"], ["geo", "Geography"], ["product", "Product or service"], ["channel", "Delivery channel"], ["activity", "Activity against the file"]].filter(g => D.factors.some(f => f.g === g[0]));
  const sug = suggestBand(c, w), cur = bandOf(c, w);
  return `<h2>Risk rating</h2><p class="small">Rule used by this tool: the highest single factor sets the suggested band. You pick every factor yourself. You may override the band, but you must type a reason.</p>` +
    groups.map(g => `<div class="fgroup"><h3>${g[1]}</h3>` + D.factors.filter(f => f.g === g[0]).map(f => f.na ? `<div class="frow"><span>${esc(f.label)}</span><span class="small">Not applicable for this customer type</span></div>` : `<div class="frow"><span id="fl-${f.id}">${esc(f.label)}</span>${radios("factors." + f.id, w, [["L", "Low"], ["M", "Medium"], ["H", "High"]], "seg")}</div>`).join("") + `</div>`).join("") +
    `<div class="band" aria-live="polite">${sug ? `Suggested band from your picks: <b>${sug}</b>` : "Suggested band: pick the factors first."}${w.ov.band ? ` &middot; Your band after override: <b>${esc(w.ov.band)}</b>` : ""}</div>
<h3>Override (optional)</h3><label for="${bid("ov.band")}">Override the band</label>${sel("ov.band", w, BANDS.map(b => [b, b]), "No override")}
${w.ov.band ? `<label for="${bid("ov.reason")}">Reason for the override (required)</label>${ta("ov.reason", w, "Which record or fact justifies a different band", 3)}` : ""}`;
};
TABS.notes = function (c, w, D) {
  const a = w.audit.slice(), all = a.length <= 8 || w.showAudit;
  return `<h2>Working notes and audit trail</h2><label for="${bid("scratch")}">Working notes (for you; not part of the file)</label>${ta("scratch", w, "Scratch space", 4)}
<h3>Audit trail</h3><ul class="audit" aria-label="Audit trail">${(all ? a : a.slice(-8)).map(e => `<li><time>${hhmmss(e.t)}</time>${esc(e.x)}</li>`).join("")}</ul>${all ? "" : `<button class="btn sm" data-act="audit-all">Show all ${a.length} entries</button>`}`;
};

/* decision panel + dock */
function decisionPanel(c, w, D) {
  const holdIds = D.holdDecs || ["hold", "approve_cond"], hold = holdIds.includes(w.dec), reqHead = (D.reqHead && D.reqHead[w.dec]) || (w.dec === "approve_cond" ? "Conditions to name (documents still to come)" : "Documents to request (name which)");
  return `<section class="card" aria-label="Decision panel"><h2>Figures and findings you recorded</h2>${D.findings(c, w)}
<label for="${bid("reason")}">Reason for your decision (type it yourself)</label>${ta("reason", w, "State the fact or record that drives the decision", 4)}
<h3>Decision</h3><div class="rg" style="flex-direction:column" role="radiogroup" aria-label="Decision">${D.decisions.map(d => `<label><input type="radio" name="dec" id="${bid("dec", d.id)}" data-bind="dec" value="${d.id}" ${w.dec === d.id ? "checked" : ""}> ${esc(d.label)}</label>`).join("")}</div>
${hold ? `<h3>${reqHead}</h3>${D.requests.map(r => chk("req." + r.id, w, r.label)).join("")}` : ""}
${D.extraPanel ? D.extraPanel(c, w) : ""}
<label for="${bid("note")}">Case note for the file</label><p class="small" style="margin:0 0 4px">Structure: what I checked, what I found, what I decided, why.</p>${ta("note", w, "What I checked: ... What I found: ... What I decided: ... Why: ...", 5)}</section>`;
}
function dock(c, w, D) {
  const todo = D.todo(c, w), can = !!w.dec && !!(w.reason || "").trim();
  return `<div class="dock" id="dock"><div class="row"><button class="btn pri grow" id="submit" data-act="submit" ${can ? "" : "disabled"}>Submit case</button></div>
<p class="small" style="margin:4px 0 0">${can ? "You can submit now. Missing items will be named on the result screen." : "To submit, choose a decision and type a reason."}</p>
<details><summary>Still to do (${todo.length})</summary><ul>${todo.map(t => `<li>${esc(t)}</li>`).join("") || "<li>Nothing left on the list.</li>"}</ul></details></div>`;
}
function refreshDock() { const c = curC(), w = curW(); if (!c || !w || curSeat() === "conceal") return concealDockRefresh(); const e = $("#dock"); if (e) { const open = e.querySelector("details").open; e.outerHTML = dock(c, w, curD()); if (open) $("#dock details").open = true; } }

/* ----- concealer seat ----- */
const CM_KINDS = [["match", "Matches"], ["gap", "Gap"], ["odd", "Honest oddity"]];
function concealPanes(c, w, D) {
  return `<div class="pane l">${strip(c, w)}<section class="card"><h2>How this seat works</h2><p class="small">You see the true picture and the paper file side by side. Mark each field: it matches, it is a gap, or it is an honest oddity (strange, but a document explains it). For each gap, name the record that would show it. You do not build or change anything. The key appears after you submit.</p></section></div>
<div class="pane c"><section class="card"><h2>True picture and paper file</h2>
<details><summary class="btn sm" style="display:inline-flex">Show the paper file documents</summary><div style="margin-top:8px">${c.docs.map(d => docCard(c, d, w, true)).join("")}</div></details></section>
${c.pic.map(r => mapRow(c, r, w, D)).join("")}</div>
<div class="pane r"><section class="card" aria-label="Your mapping"><h2>Your mapping</h2><div id="cmsum">${cmSummary(c, w)}</div>
<label for="${bid("note")}">Your note (optional)</label>${ta("note", w, "Anything you want to remember about this file", 3)}</section><div id="cdock">${cDock(c, w)}</div></div>`;
}
function mapRow(c, r, w, D) {
  const m = (w.cm[r.key] || {}), isGap = m.kind === "gap";
  return `<article class="maprow" id="row-${r.key}"><h3 style="margin:0 0 6px">${esc(r.label)}</h3>
<div class="pv"><div><b>Paper file says</b><br>${esc(r.paper)}</div><div class="t"><b>True picture</b><br>${esc(r.tr)}</div></div>
${radios("cm." + r.key + ".kind", w, CM_KINDS)}
${isGap ? `<label for="${bid("cm." + r.key + ".rec")}">Which record would show this gap?</label>${sel("cm." + r.key + ".rec", w, D.records.map(x => [x.id, x.label]), "Choose a record")}` : ""}</article>`;
}
function cmSummary(c, w) { const n = c.pic.length, m = c.pic.filter(r => w.cm[r.key] && w.cm[r.key].kind).length, g = c.pic.filter(r => w.cm[r.key] && w.cm[r.key].kind === "gap"); return `<p>${m} of ${n} fields marked. ${g.length} marked as gaps.</p>`; }
function cDock(c, w) {
  const left = c.pic.filter(r => !(w.cm[r.key] && w.cm[r.key].kind)), noRec = c.pic.filter(r => w.cm[r.key] && w.cm[r.key].kind === "gap" && !w.cm[r.key].rec);
  return `<div class="dock" id="dockc"><button class="btn pri" style="width:100%" id="submit" data-act="submit" ${left.length ? "disabled" : ""}>Submit mapping</button>
<details><summary>Still to do (${left.length + noRec.length})</summary><ul>${left.map(r => `<li>Mark "${esc(r.label)}"</li>`).join("")}${noRec.map(r => `<li>Name the record for the gap in "${esc(r.label)}"</li>`).join("")}${left.length + noRec.length ? "" : "<li>Nothing left on the list.</li>"}</ul></details></div>`;
}
function concealDockRefresh() { const c = curC(), w = curW(); if (!c || !w) return; const d = $("#cdock"); if (d) { const o = d.querySelector("details").open; d.innerHTML = cDock(c, w); if (o) d.querySelector("details").open = true; } const s = $("#cmsum"); if (s) s.innerHTML = cmSummary(c, w); }
function concealJudge(c, w, D) {
  const G = [], Strong = [], rows = [], found = [], missed = [], wrongOdd = [], badRec = [], falseAlarm = [];
  c.pic.forEach(r => {
    const m = w.cm[r.key] || {}, recOk = (r.rec || []).includes(m.rec), names = (r.rec || []).map(x => (D.records.find(y => y.id === x) || {}).label).join(" or ");
    if (r.kind === "gap") {
      if (m.kind === "gap") { found.push(r); if (recOk) Strong.push(`${r.label}: gap found and the right record named (${names}).`); else { badRec.push(r); G.push({ tag: "rec-" + r.key, field: r.label + ", record", expected: names, did: m.rec ? (D.records.find(y => y.id === m.rec) || {}).label : "No record named", why: "A gap is only useful if you can say which record shows it. " + r.why, sec: r.sec }); } }
      else { missed.push(r); G.push({ tag: "miss-" + r.key, field: r.label, expected: "Gap. Paper says: " + r.paper + " True picture: " + r.tr, did: m.kind === "odd" ? "Marked as an honest oddity" : "Marked as matching", why: r.why + " Shown by: " + names + ".", sec: r.sec }); }
    } else if (r.kind === "odd") {
      if (m.kind === "odd") Strong.push(`${r.label}: you saw it looks strange but is explained, and did not call it a gap.`);
      else if (m.kind === "gap") { wrongOdd.push(r); G.push({ tag: "odd-" + r.key, field: r.label, expected: "Honest oddity. " + r.tr, did: "Marked as a gap", why: "Marking an honest oddity as a gap is an error. " + r.why, sec: r.sec }); }
      else G.push({ tag: "odd-" + r.key, field: r.label, expected: "Honest oddity. " + r.tr, did: "Marked as matching", why: "It looks strange but a document explains it. Naming the explanation shows you read the file. " + r.why, sec: r.sec });
    } else {
      if (m.kind === "match") Strong.push(`${r.label}: paper and true picture agree and you said so.`);
      else { falseAlarm.push(r); G.push({ tag: "false-" + r.key, field: r.label, expected: "Matches. " + r.tr, did: m.kind === "gap" ? "Marked as a gap" : "Marked as an honest oddity", why: "Paper and true picture agree here, so there is nothing to expose.", sec: r.sec }); }
    }
    rows.push({ field: r.label, expected: r.kind === "gap" ? "Gap (shown by: " + names + ")" : r.kind === "odd" ? "Honest oddity" : "Matches", did: ({ match: "Matches", gap: "Gap" + (m.rec ? " (" + ((D.records.find(y => y.id === m.rec) || {}).label || "") + ")" : ""), odd: "Honest oddity" })[m.kind] || "Not marked", ok: !G.some(g => g.tag.endsWith("-" + r.key)) });
  });
  return { strong: Strong, gaps: G, rows, found, missed, wrongOdd, badRec, falseAlarm, truthText: c.truth.text, read: (D.hbConcealRead || []).concat([{ sec: c.pic.length ? c.pic[0].sec : "ch1-check", label: "The desk chapter" }]) };
}

/* ----- submit and result ----- */
ACT.submit = function () {
  const c = curC(), w = curW(), D = curD(); if (!w || w.done) return;
  if (curSeat() === "conceal") { if (c.pic.some(r => !(w.cm[r.key] && w.cm[r.key].kind))) return; }
  else if (!w.dec || !(w.reason || "").trim()) return;
  accrue(w); log("Submitted"); w.done = true; w.submittedAt = Date.now();
  const res = curSeat() === "conceal" ? concealJudge(c, w, D) : D.judge(c, w);
  const att = { id: "a" + Date.now() + Math.floor(Math.random() * 1000), t: Date.now(), desk: S.desk, seat: curSeat(), caseId: c.id, shape: c.shape, v: c.v, risky: c.risky, level: c.level, strong: res.strong.length, gaps: res.gaps.map(g => g.tag) };
  if (curSeat() === "conceal") att.c = { found: res.found.length, missed: res.missed.map(r => r.key), wrongOdd: res.wrongOdd.length, falseAlarm: res.falseAlarm.length };
  ATT[S.desk].push(att); lsSet(S.desk + ".attempts", ATT[S.desk]); dbSave("attempts", att.id, att);
  const d = descOf(S.desk, c.id); if (d && d.assigned !== "You") d.assigned = "You"; saveQ(S.desk);
  go("result", {});
};
VIEWS.result = function () {
  const c = curC(), w = curW(), D = curD(), conceal = curSeat() === "conceal"; if (!c || !w) return `<div class="card">No result to show.</div>`;
  const res = conceal ? concealJudge(c, w, D) : D.judge(c, w);
  const doneCount = ATT[S.desk].filter(a => a.seat === curSeat()).length;
  return `<div class="crumb"><button class="btn ghost sm" data-act="go" data-view="queue">Back to queue</button><h1>Result for ${c.id}</h1><span class="tag seat">${SEATS[curSeat()]}</span><div class="seatsw" style="min-width:280px" aria-label="Open this case in a seat">${seatBtns(S.desk)}</div></div>
<section class="card"><h2>What you did well</h2>${res.strong.length ? `<ul>${res.strong.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : "<p>Nothing on the key was fully matched this time. The gaps below say exactly where to look.</p>"}</section>
<section class="card"><h2>Gaps, named exactly (${res.gaps.length})</h2>${res.gaps.length ? res.gaps.map(g => `<div class="gap"><b>${esc(g.field)}</b><dl><dt>Expected</dt><dd>${esc(g.expected)}</dd><dt>You did</dt><dd>${esc(g.did)}</dd><dt>Why it matters</dt><dd>${esc(g.why)}</dd><dt>Read</dt><dd>${g.sec ? `<button class="linkbtn" data-act="hb-open" data-ch="${g.sec.split("-")[0]}" data-sec="${g.sec}" data-from="result">${esc(hbSecTitle(g.sec))}</button>` : ""}</dd></dl></div>`).join("") : "<p>No gaps against the key.</p>"}</section>
${conceal ? `<section class="card"><h2>Counts</h2>${kv([["Gaps found", res.found.length], ["Gaps missed", res.missed.length], ["Honest oddities wrongly marked as gaps", res.wrongOdd.length], ["Matching fields marked as gaps", res.falseAlarm.length], ["Gaps found with the wrong record", res.badRec.length]])}</section>` : ""}
<section class="card"><h2>Your answers against the key, field by field</h2><table class="res-t"><thead><tr><th>Field</th><th>Expected</th><th>You</th><th></th></tr></thead><tbody>${res.rows.map(r => `<tr><td>${esc(r.field)}</td><td>${esc(r.expected)}</td><td>${esc(r.did)}</td><td>${r.ok ? '<span class="tag ok">Matches key</span>' : '<span class="tag bad">Gap</span>'}</td></tr>`).join("")}</tbody></table></section>
${res.tasks ? `<section class="card"><h2>Tasks: what you marked against what was checked</h2><table class="res-t"><thead><tr><th>Task</th><th>You marked</th><th>What the record shows</th></tr></thead><tbody>${res.tasks.map(t => `<tr><td>${esc(t.name)}</td><td>${esc(t.marked)}</td><td>${esc(t.note)}${t.flag ? ` <span class="tag bad">Mismatch</span>` : ""}</td></tr>`).join("")}</tbody></table></section>` : ""}
${res.auditNotes && res.auditNotes.length ? `<section class="card"><h2>What your audit trail shows</h2><ul>${res.auditNotes.map(a => `<li>${esc(a)}</li>`).join("")}</ul></section>` : ""}
${res.review ? `<section class="card"><h2>Senior review (scripted)</h2><p>${esc(res.review)}</p></section>` : ""}
<section class="card"><h2>What the case truth was</h2><p>${esc(res.truthText)}</p></section>
<section class="card"><h2>Read in the Handbook</h2><ul>${(res.read || []).map(r => `<li><button class="linkbtn" data-act="hb-open" data-ch="${r.sec.split("-")[0]}" data-sec="${r.sec}" data-from="result">${esc(hbSecTitle(r.sec))}</button></li>`).join("")}</ul></section>
<section class="card"><h2>Answer key</h2>${S.armKey === 2 ? D.key(c) : `<p class="small">The key shows every expected answer for this case. It needs two presses.</p><button class="btn" data-act="key">${S.armKey === 1 ? "Press again to show the answer key" : "Show answer key"}</button>`}</section>
<section class="card"><h2>What next? Your choice.</h2><div class="row"><button class="btn pri" data-act="one-more">One more case on this desk</button><button class="btn" data-act="go" data-view="home">A different desk</button><button class="btn" data-act="go" data-view="queue">Back to the queue</button><button class="btn" data-act="stop">Stop for now</button></div>
${doneCount >= SESSION ? `<p class="small">You have finished ${doneCount} cases on this desk and seat. Stopping here is fine.</p>` : ""}${S.stopped ? `<p class="callout">Saved. Your history is on the <button class="linkbtn" data-act="go" data-view="score">Scorecard</button>. Close the page whenever you like.</p>` : ""}</section>`;
};

/* ----- scorecard ----- */
VIEWS.score = function () {
  const card = (d, seat) => {
    const A = ATT[d].filter(a => a.seat === seat), D = DESK_META[d];
    if (!A.length) return `<section class="card"><h3>${esc(D.name)}: ${SEATS[seat]}</h3><p class="small">No attempts yet.</p></section>`;
    const tags = {}; A.forEach(a => a.gaps.forEach(g => { const k = g.replace(/-.*$/, "") ; tags[k] = (tags[k] || 0) + 1; }));
    const rep = Object.keys(tags).filter(k => tags[k] >= 2).sort((a, b) => tags[b] - tags[a]);
    const strong = A.reduce((s, a) => s + a.strong, 0);
    if (seat === "conceal") {
      const f = A.reduce((s, a) => s + a.c.found, 0), m = A.reduce((s, a) => s + a.c.missed.length, 0), o = A.reduce((s, a) => s + a.c.wrongOdd, 0), mt = {}; A.forEach(a => a.c.missed.forEach(k => mt[k] = (mt[k] || 0) + 1));
      const rm = Object.keys(mt).filter(k => mt[k] >= 2);
      return `<section class="card"><h3>${esc(D.name)}: ${SEATS[seat]}</h3>${kv([["Attempts", A.length], ["Gaps found", f], ["Gaps missed", m], ["Honest oddities wrongly marked", o], ["Repeated misses by type", rm.length ? rm.map(k => k + " (" + mt[k] + ")").join(", ") : "None repeated yet"]])}</section>`;
    }
    return `<section class="card"><h3>${esc(D.name)}: ${SEATS[seat]}</h3>${kv([["Attempts", A.length], ["Points matched on the key", strong], ["Repeated gaps", rep.length ? rep.map(k => (GAP_TAGS[k] || k) + " (" + tags[k] + ")").join(", ") : "None repeated yet"]])}</section>`;
  };
  return `<div class="crumb"><h1>Scorecard</h1></div><p class="small">No points, no streaks. Each desk and seat keeps its own history in this browser.</p>${DESK_ORDER.filter(d => DESKS[d]).map(d => card(d, "analyst") + card(d, "conceal")).join("")}`;
};
const GAP_TAGS = { doc: "Document decision", docreason: "Missing document reason", fields: "Field comparison", fig: "Recorded figures", occ: "Occupation fit", hit: "Screening disposition", hitreason: "Screening reason without identifiers", factor: "Risk factor pick", band: "Band", override: "Override reason", dec: "Decision", rdd: "Reduced due diligence rule", req: "Documents requested", reason: "Decision reason", single: "Deciding on one fact", note: "Case note", task: "Task marked Done without the work", screen: "Screening not run", esc: "Senior review step", escnote: "Handover note", own: "Ownership: person not found", ownpct: "Ownership: share worked out", ownbasis: "Ownership: basis for being an owner", corp: "Ownership: company that holds shares", trig: "EDD trigger", prior: "Rating at last approval", cmp: "Expected against actual", trg: "Trigger event", upd: "Profile update", decband: "Decision against your band", quiet: "Reason rests on how the customer behaves", kw: "Reason names the fact", pep: "PEP link", evdoc: "Evidence: document linked to the claim", evres: "Evidence: what the document shows", evamt: "Evidence: amount supported", apnote: "Approval note" };

/* ----- settings ----- */
VIEWS.settings = function () {
  return `<div class="crumb"><h1>Settings</h1></div><section class="card"><h2>Timer</h2><p class="small">Off by default. Time on a case is always shown quietly. The timer is a target only; nothing stops when it ends.</p>
<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="set-timer" ${CFG.timer ? "checked" : ""} style="width:22px;height:22px"> Timer mode</label>
<label for="set-min">Target minutes per case</label><input type="number" id="set-min" min="5" max="90" value="${CFG.timerMin}"></section>
<section class="card"><h2>Name pool</h2><label for="set-market">Customers</label><select id="set-market"><option value="PH" ${CFG.market === "PH" ? "selected" : ""}>Philippine names only (default)</option><option value="PHX" ${CFG.market === "PHX" ? "selected" : ""}>Philippine names and some non-resident foreign customers</option></select>
<p class="small">Applies to cases created from now on. Cases already in a queue keep their names.</p></section>
<section class="card"><h2>Case seed</h2><p class="small">Cases are seeded so a run can be repeated. Current seed: <b>${CFG.seed}</b>. Open the page with ?seed=NUMBER to repeat a queue from a clean browser.</p></section>`;
};

/* ----- events ----- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || b.disabled) return; const f = ACT[b.dataset.act]; if (f) { ev.preventDefault(); f(b, ev); }
});
document.addEventListener("input", ev => {
  const e = ev.target; if (e.id === "set-min") { CFG.timerMin = Math.max(5, Math.min(90, parseInt(e.value, 10) || 20)); saveCfg(); return; }
  if (e.id === "hb-q") { S.hb.q = e.value; hbSearchRefresh(); return; }
  if (!e.dataset || !e.dataset.bind) return; const w = curW(); if (!w || w.done) return;
  if (e.type === "radio" || e.type === "checkbox" || e.tagName === "SELECT") return;
  setPath(w, e.dataset.bind, e.value); if (e.dataset.bind.startsWith("fig.")) log("Recorded " + (curD().figLabels[e.dataset.bind.split(".")[1]] || "a figure")); else if (/^own\..*\.pct$/.test(e.dataset.bind)) log("Recorded a share percentage on the Ownership tab"); else if (/^ev\..*\.amt$/.test(e.dataset.bind)) log("Recorded the amount a document supports on the Evidence tab");
  refreshDock(); scheduleSave();
});
document.addEventListener("change", ev => {
  const e = ev.target;
  if (e.id === "set-timer") { CFG.timer = e.checked; saveCfg(); return; }
  if (e.id === "set-market") { CFG.market = e.value; saveCfg(); return; }
  if (!e.dataset || !e.dataset.bind) return; const w = curW(), c = curC(); if (!w || w.done) return;
  if (e.tagName === "TEXTAREA" || e.type === "text" || e.type === "number") return; /* typed values are saved by the input handler; a re-render here would swallow the click that caused the blur */
  let v = e.type === "checkbox" ? e.checked : e.value, path = e.dataset.bind;
  if (path.startsWith("tasks.") && v === "done") { const D = curD(), t = D.tasks.find(x => x.id === path.split(".")[1]); if (locked(D, t, w).length) { toast("That task is locked until the tasks it needs are Done."); render(); return; } }
  setPath(w, path, v); const a = auditFor(path, v, c, w); if (a) log(a);
  if (path.startsWith("factors.")) { const s = suggestBand(c, w); log("Suggested band is now " + s); }
  render(); scheduleSave();
});
document.addEventListener("toggle", ev => { if (ev.target.id === "tasks") S.tasksOpen = ev.target.open; }, true);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); else { const w = curW(); if (w) w.last = Date.now(); } });
window.addEventListener("pagehide", flush);

ACT.go = (b) => go(b.dataset.view, b.dataset.desk ? { desk: b.dataset.desk } : {});
ACT.qtab = (b) => { S.qtab = b.dataset.q; render(); };
ACT.tab = (b) => { const w = curW(); w.tab = b.dataset.tab; render(); scheduleSave(); };
ACT.seat = (b) => { const d = b.dataset.desk; CFG.seat[d] = b.dataset.seat; saveCfg(); if (S.view === "case" || S.view === "result") { S.desk = d; if (S.view === "result" || S.view === "case") { const w = getW(d, S.caseId, CFG.seat[d], true); if (!w.audit.length) w.audit.push({ t: Date.now(), x: "Case opened in the " + SEATS[CFG.seat[d]] }); S.view = w.done ? "result" : "case"; } } render(); flush(); };
ACT["open-case"] = (b) => startCase(S.desk, b.dataset.id);
ACT["open-doc"] = (b) => { const w = curW(), c = curC(), d = c.docs.find(x => x.id === b.dataset.id); (w.docs[d.id] = w.docs[d.id] || {}).opened = true; log("Opened document: " + d.type); render(); scheduleSave(); };
ACT["open-hit"] = (b) => { const w = curW(), c = curC(), h = c.hits.find(x => x.id === b.dataset.id); (w.hits[h.id] = w.hits[h.id] || {}).opened = true; log("Opened screening hit: " + h.matched); render(); scheduleSave(); };
ACT["run-screen"] = () => { const w = curW(); w.screen.run = true; log("Screening run on " + (curC().screenWho || "the customer name")); render(); scheduleSave(); };
ACT["audit-all"] = () => { curW().showAudit = true; render(); };
ACT["take-next"] = () => {
  const desk = S.desk, seat = curSeat(); ensureQueue(desk); const open = Q[desk].items.filter(d => statusOf(desk, d, seat) !== "Completed");
  let pickd = open.filter(d => d.assigned === "Unassigned").sort((a, b) => a.due - b.due)[0] || open.sort((a, b) => a.due - b.due)[0];
  if (!pickd) { pickd = newDesc(desk); Q[desk].items.push(pickd); }
  pickd.assigned = "You"; saveQ(desk); startCase(desk, pickd.id);
};
ACT["new-case"] = () => { const d = newDesc(S.desk); Q[S.desk].items.push(d); saveQ(S.desk); startCase(S.desk, d.id); };
ACT["one-more"] = () => { const d = newDesc(S.desk); Q[S.desk].items.push(d); saveQ(S.desk); startCase(S.desk, d.id); };
ACT.stop = () => { S.stopped = true; render(); flush(); };
ACT.key = () => { S.armKey = S.armKey === 1 ? 2 : 1; render(); };
ACT["swap-case"] = () => {
  const desk = S.desk, w = curW();
  if (hasWork(w) && !S.armNew) { S.armNew = true; render(); return; }
  const old = S.caseId, nd = newDesc(desk); const i = Q[desk].items.findIndex(x => x.id === old);
  if (i >= 0 && !(w && w.done)) { const keepWork = hasWork(w); if (!keepWork) Q[desk].items.splice(i, 1); else { Q[desk].items[i].assigned = "You"; } }
  Q[desk].items.push(nd); saveQ(desk); S.armNew = false; startCase(desk, nd.id);
};
ACT["hb-open"] = (b) => { if (b.dataset.from) S.hb.from = b.dataset.from; else if (S.view !== "handbook") S.hb.from = null; hbOpen(b.dataset.ch || S.hb.ch, b.dataset.sec || null); };
ACT.src = (b) => { const d = $("#sources"); d.open = true; const ids = (b.dataset.src || "").split(",").filter(Boolean); const t = ids.length ? document.getElementById("src-" + ids[0]) : d; if (t) { t.scrollIntoView(); ids.forEach(i => { const e = document.getElementById("src-" + i); if (e) { e.classList.remove("flash"); void e.offsetWidth; e.classList.add("flash"); } }); } };

/* ----- boot ----- */
window.KYC = { S, CFG, DESKS, Q, WORK, ATT, getCase, newDesc, startCase, go, render, flush, judge: (id) => { const c = getCase(S.desk, id), w = getW(S.desk, id, curSeat(), false); return curSeat() === "conceal" ? concealJudge(c, w, DESKS[S.desk]) : DESKS[S.desk].judge(c, w); }, open: function (desk, force) { ensureQueue(desk); const d = newDesc(desk, force); Q[desk].items.push(d); saveQ(desk); startCase(desk, d.id); return d.id; } };
