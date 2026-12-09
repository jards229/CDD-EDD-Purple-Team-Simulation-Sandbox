/* ===== home.js: home screen with the four desk cards, level switch and boot. ===== */
VIEWS.home = function () {
  const card = d => {
    const m = DESK_META[d], built = !!DESKS[d], cnt = seat => ATT[d].filter(a => a.seat === seat).length;
    return `<article class="card dcard" aria-label="${esc(m.name)}"><h2>Desk ${m.n}. ${esc(m.name)}</h2>
<p><span class="tag ${built ? "ok" : "mute"}">${built ? "Open" : "Not built yet: " + esc(m.built.toLowerCase())}</span></p>
<p class="what">${esc(m.plain)}</p><p class="small"><b>What you practise:</b> ${esc(m.practise)}</p>
<p class="small">History on this desk: ${cnt("analyst")} case${cnt("analyst") === 1 ? "" : "s"} as Analyst, ${cnt("conceal")} in the Concealer's view.</p>
<div class="seatsw" role="group" aria-label="Seat for desk ${m.n}">${seatBtns(d)}</div>
<label for="lvl-${d}">Difficulty</label><select id="lvl-${d}" data-lvl="${d}">${[1, 2, 3, 4].map(n => `<option value="${n}" ${CFG.level[d] === n ? "selected" : ""}>${LEVELS[n]}</option>`).join("")}</select>
<div class="row" style="margin-top:6px"><button class="btn pri grow" data-act="go" data-view="queue" data-desk="${d}" ${built ? "" : "disabled"}>${built ? "Open work queue" : "Work queue not built yet"}</button><button class="btn grow" data-act="hb-open" data-ch="${m.ch[0]}">Open Handbook chapter</button></div></article>`;
  };
  return `<div class="crumb"><h1>Choose a desk</h1></div>
<p class="small" style="max-width:70ch">Every desk is open. Nothing is locked, and there are no points or streaks. You pick the desk, the seat and the difficulty. In the Analyst seat you work the file. In the Concealer's view you map where a paper file differs from the true picture and which record would show it.</p>
<div class="desks">${DESK_ORDER.map(card).join("")}</div>`;
};
document.addEventListener("change", ev => { const e = ev.target; if (e.dataset && e.dataset.lvl) { CFG.level[e.dataset.lvl] = parseInt(e.value, 10); saveCfg(); } });

(function boot() {
  renderSources();
  const dr = lsGet("draft", null);
  if (dr && dr.desk && DESKS[dr.desk]) {
    S.desk = dr.desk; ensureQueue(dr.desk);
    if (dr.view === "handbook") { S.view = "handbook"; Object.assign(S.hb, dr.hb || {}); S.hb.sec = null; }
    else if (dr.view === "queue") S.view = "queue";
    else if ((dr.view === "case" || dr.view === "result") && dr.caseId && descOf(dr.desk, dr.caseId)) {
      S.caseId = dr.caseId; const w = getW(S.desk, S.caseId, CFG.seat[S.desk], false);
      S.view = w ? (w.done ? "result" : "case") : "queue";
      if (w) w.last = Date.now();
    } else if (VIEWS[dr.view] && dr.view !== "case" && dr.view !== "result") S.view = dr.view;
  } else if (dr && (dr.view === "handbook" || dr.view === "score" || dr.view === "settings")) { S.view = dr.view; if (dr.hb) Object.assign(S.hb, dr.hb); S.hb.sec = null; }
  render();
  if (window.claude && window.claude.use) { try { window.claude.use("db").then(x => { DB = x || null; }, () => { }); } catch (e) { } }
})();
