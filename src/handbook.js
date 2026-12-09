/* ===== handbook.js: the built-in Handbook screen, search, terms index and the sources list. ===== */
const REL_RANK = { Vendor: 0, Secondary: 1, Primary: 2 };
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let hbRead = lsGet("hbread", {});
function hl(text) {
  const q = (S.hb.q || "").trim(), t = esc(text);
  if (q.length < 2) return t;
  return t.replace(new RegExp(escRe(esc(q)), "gi"), m => "<mark>" + m + "</mark>");
}
function chip(t) {
  if (!t) return "";
  if (!t.src.length) return `<button class="src N" data-act="src" data-src="">Not verified${t.note ? ": " + esc(t.note) : ""}</button><span class="chk">Check the primary text</span>`;
  const rel = t.src.map(i => SRC.find(s => s.id === i).r).sort((a, b) => REL_RANK[a] - REL_RANK[b])[0], cls = rel === "Primary" ? "P" : rel === "Vendor" ? "V" : "S";
  return `<button class="src ${cls}" data-act="src" data-src="${t.src.join(",")}">${rel}: source ${t.src.join(", ")}${t.note ? " (" + esc(t.note) + ")" : ""}</button><span class="chk">Check the primary text</span>`;
}
function blockHtml(b) {
  switch (b.t) {
    case "p": return `<p>${hl(b.x)}${chip(b.tag)}</p>`;
    case "ul": return `<ul>${b.items.map(i => `<li>${hl(i)}</li>`).join("")}</ul>${chip(b.tag)}`;
    case "ol": return `<ol>${b.items.map(i => `<li>${hl(i)}</li>`).join("")}</ol>${chip(b.tag)}`;
    case "tbl": return `<table><thead><tr>${b.head.map(h => `<th>${hl(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${hl(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${chip(b.tag)}`;
    case "ex": return `<div class="ex"><b>Worked example</b><p>${hl(b.x)}</p></div>`;
    case "mis": return `<div class="mis"><b>Common mistakes</b><ul>${b.items.map(i => `<li>${hl(i)}</li>`).join("")}</ul></div>`;
    case "terms": return `<dl class="terms">${b.items.map(i => `<dt>${hl(i[0])}</dt><dd>${hl(i[1])}</dd>`).join("")}<p class="small">${GLOSS}</p></dl>`;
  }
  return "";
}
function secText(s) { return s.h + " " + s.b.map(b => b.x || (b.items || []).map(i => Array.isArray(i) ? i.join(" ") : i).join(" ") + " " + (b.rows ? b.rows.map(r => r.join(" ")).join(" ") : "")).join(" "); }
function hbSecTitle(sec) {
  const chId = sec.split("-")[0], ch = HB.find(c => c.id === chId); if (!ch) return sec;
  const s = (ch.secs || []).find(x => x.id === sec);
  return s ? "Ch " + ch.n + ": " + s.h : "Ch " + ch.n + ": " + ch.title + " (arrives in a later milestone)";
}
function hbOpen(ch, sec) { S.hb.ch = ch || "ch0"; S.hb.sec = sec || null; go("handbook", {}); }
function hbSearch(q) {
  q = (q || "").trim().toLowerCase(); if (q.length < 2) return [];
  const out = [];
  HB.forEach(ch => (ch.secs || []).forEach(s => { const tx = secText(s), i = tx.toLowerCase().indexOf(q); if (i >= 0) { const a = Math.max(0, i - 40), snip = (a ? "..." : "") + tx.slice(a, i + q.length + 60) + "..."; out.push({ ch, s, snip }); } }));
  return out;
}
function hbResultsHtml() {
  const q = (S.hb.q || "").trim();
  if (q.length < 2) return "";
  const r = hbSearch(q);
  return `<div id="hb-res" aria-live="polite"><p class="small">${r.length} match${r.length === 1 ? "" : "es"} for "${esc(q)}"</p><ul style="list-style:none;padding:0;margin:0">${r.map(x => `<li><button class="linkbtn" data-act="hb-open" data-ch="${x.ch.id}" data-sec="${x.s.id}">Ch ${x.ch.n}: ${esc(x.s.h)}</button><div class="small">${hl(x.snip)}</div></li>`).join("")}</ul></div>`;
}
function hbSearchRefresh() { const e = $("#hb-res-wrap"); if (e) e.innerHTML = hbResultsHtml(); }
function termsIndex() {
  const all = []; HB.forEach(ch => (ch.secs || []).forEach(s => s.b.forEach(b => { if (b.t === "terms") b.items.forEach(i => all.push({ t: i[0], d: i[1], ch })); })));
  const seen = {}, uniq = all.filter(x => { const k = x.t.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
  all.length = 0; uniq.forEach(x => all.push(x)); all.sort((a, b) => a.t.localeCompare(b.t));
  return `<h2>Index of terms</h2><p class="small">${GLOSS} Chapter 8 holds the full glossary.</p><dl class="terms">${all.map(x => `<dt>${esc(x.t)} <button class="linkbtn" style="min-height:32px;font-weight:500" data-act="hb-open" data-ch="${x.ch.id}" data-sec="${x.ch.id}-terms">Ch ${x.ch.n}</button></dt><dd>${esc(x.d)}</dd>`).join("")}</dl>`;
}
VIEWS.handbook = function () {
  const cur = S.hb.ch, ch = HB.find(c => c.id === cur), back = S.hb.from === "case" ? ["case", "Back to the case"] : S.hb.from === "result" ? ["result", "Back to the result"] : null;
  const deskOf = c => (c.desks || []).map(d => "Desk " + DESK_META[d].n).join(", ");
  const nav = `<nav class="card hbnav" aria-label="Handbook chapters"><label for="hb-q" style="margin-top:0">Search the Handbook</label><input type="search" id="hb-q" value="${esc(S.hb.q)}" placeholder="Type a word, for example expiry"><div id="hb-res-wrap">${hbResultsHtml()}</div>
<ul>${HB.map(c => `<li><button class="${c.stub ? "stub" : ""}" data-act="hb-open" data-ch="${c.id}" aria-current="${cur === c.id}">Ch ${c.n} ${esc(c.title)}${deskOf(c) ? ` <span class="small">(${deskOf(c)})</span>` : ""}${c.stub ? ` <span class="small">not built yet</span>` : ""}</button></li>`).join("")}
<li><button data-act="hb-terms" aria-current="${cur === "terms"}">Index of terms</button></li></ul></nav>`;
  let main;
  if (cur === "terms") main = termsIndex();
  else if (ch.stub) main = `<h2>Ch ${ch.n}: ${esc(ch.title)}</h2><p>${esc(ch.stub)}</p><p class="small">Nothing is locked. This chapter is simply not written yet.</p>`;
  else main = `<h2>Ch ${ch.n}: ${esc(ch.title)}</h2><p class="small">Statements with a source tag open the Sources list at the bottom of the page. Statements without a tag are practice guidance written for this app, not rules.</p>` +
    ch.secs.map(s => `<section id="sec-${s.id}"><h3>${esc(s.h)}</h3>${s.b.map(blockHtml).join("")}</section>`).join("") +
    `<label style="display:flex;gap:8px;align-items:center;min-height:44px;margin-top:16px"><input type="checkbox" data-act="hb-read" id="hb-read" ${hbRead[ch.id] ? "checked" : ""} style="width:22px;height:22px"> I have read this chapter (saved on this device only)</label>`;
  return `<div class="crumb"><h1>Handbook</h1>${back ? `<button class="btn" data-act="go" data-view="${back[0]}">${back[1]}</button>` : ""}</div>
<div class="callout small">Written from the owner's brief. The build did not open any primary text, so every sourced statement needs the primary text checked before you rely on it. The Handbook never locks a desk and never blocks a case.</div>
<div class="hbwrap">${nav}<article class="card hb">${main}</article></div>`;
};
ACT["hb-terms"] = () => { S.hb.ch = "terms"; go("handbook", {}); };
document.addEventListener("change", ev => { if (ev.target.id === "hb-read") { hbRead[S.hb.ch] = ev.target.checked; lsSet("hbread", hbRead); } });
function renderSources() {
  $("#srclist").innerHTML = SRC.map(s => `<li id="src-${s.id}"><span class="src ${s.r === "Primary" ? "P" : s.r === "Vendor" ? "V" : "S"}" style="cursor:default">${s.r}</span> <b>${s.id}.</b> ${esc(s.n)}.${s.note ? " " + esc(s.note) : ""}<br><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></li>`).join("");
}
