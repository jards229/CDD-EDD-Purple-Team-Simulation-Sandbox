/* ===== desk3.js: Desk 3 (EDD file). Tasks, Evidence tab, findings panel, judge, answer key. Separate state keys: kycdesk.v1.d3.* ===== */
const D3_ESC_RULE = "Desk rule on senior sign-off (invented for this practice desk): send an EDD file to senior management with an approval note when you recommend approval, referral or decline. A file that is waiting for more evidence is not sent yet. The note says who the customer is, why EDD applies, what you verified, what you could not verify, the residual risk and your recommendation. Never tell the customer why a file is referred or declined.";
const D3_ESC = { head: "Approval note and senior sign-off", rule: D3_ESC_RULE, no: "Do not send to senior management yet", yes: "Send to senior management with my approval note", noteLabel: "Approval note for senior management (type it yourself)", ph: "Who the customer is. Why EDD applies. What I verified. What I could not verify. Residual risk. My recommendation.", rows: 7,
  step: "Senior sign-off step", noteName: "Approval note", keptTxt: "Not sent to senior management", sentTxt: "Sent to senior management", who: "Senior management",
  whyExp: "A file you recommend for approval, referral or decline needs senior sign-off with an approval note. The analyst recommends and senior management decides.",
  whyNot: "This file is waiting for more evidence, so there is nothing to approve yet. Sending it now puts an incomplete file in front of senior management.", whyNone: "Choose the step so the file shows you considered it.",
  noReview: "No senior sign-off took place. A file you recommend for approval, referral or decline is not final without it.", returnNot: "This file is waiting for evidence. Send it when it is complete.", agree: "", okYes: "You sent the file to senior management, as the desk rule requires.", okNo: "You held the file back while evidence is outstanding, as the desk rule allows." };
const opened3 = (w, id) => !!(w.docs[id] && w.docs[id].opened);
const evGot = (w, id) => (w.ev && w.ev[id]) || {};
const filled3 = v => v !== undefined && v !== "" && v !== null && !isNaN(Number(v));
const docLab3 = (c, id) => id === "none" || !id ? "No document in the file supports it" : (c.docs.find(d => d.id === id) || {}).type;

DESKS.d3 = {
  id: "d3", prefix: "D3", name: DESK_META.d3.name, shapes: ["pepfam", "hnw", "cash", "partial"], hbMain: "ch5", hbConceal: "ch7", hbConcealRead: [{ sec: "ch7-intro" }],
  tabs: ["profile", "evidence", "screening", "notes"], records: REC3, requests: REQ3, factors: [], holdDecs: ["approve_after"], reqHead: { approve_after: "Evidence to request before approval (name which)" },
  fixedRating: () => "High (EDD)",
  tasks: [
    { id: "trig", name: "Confirm why EDD applies" },
    { id: "pep", name: "Identify PEP link (self, family, close associate)", needs: ["trig"] },
    { id: "sof", name: "Record source of funds for this account", needs: ["pep"] },
    { id: "sow", name: "Record source of wealth overall", needs: ["sof"] },
    { id: "match", name: "Match each source to evidence", needs: ["sow"] },
    { id: "fit", name: "Check evidence fits the size", needs: ["match"] },
    { id: "screen", name: "Screen again with new facts", needs: ["pep"] },
    { id: "note", name: "Write the approval note for senior management", needs: ["fit", "screen"] },
    { id: "decide", name: "Decide", needs: ["note"] }
  ],
  decisions: [
    { id: "approve_mon", label: "Approve with enhanced monitoring and senior sign-off requested" },
    { id: "approve_after", label: "Approve only after more evidence (name it)" },
    { id: "refer", label: "Refer to compliance officer" },
    { id: "decline", label: "Decline and escalate" }
  ],
  figLabels: { trig: "why EDD applies", pep: "PEP link", deposit: "opening deposit", networth: "declared total wealth" },
  makeCase: makeCase3,
  extraPanel(c, w) { return escPanel(c, w, D3_ESC); },
  visibleHits(c, w) { return c.hits.filter(h => h.pid === "c" || c.truth.relOnForm || c.docs.some(d => opened3(w, d.id) && d.ppl.includes("r"))); },
  findings(c, w) {
    const n = c.claims.length, done = c.claims.filter(x => evGot(w, x.id).doc && evGot(w, x.id).res && filled3(evGot(w, x.id).amt)).length, vh = this.visibleHits(c, w);
    return `<label for="${bid("fig.trig")}">Why EDD applies</label>${sel("fig.trig", w, TRIG_OPTS, "Not chosen")}
<label for="${bid("fig.pep")}">PEP link</label>${sel("fig.pep", w, PEP_OPTS, "Not chosen")}
<label for="${bid("fig.deposit")}">Opening deposit (PHP)</label>${num("fig.deposit", w)}
<label for="${bid("fig.networth")}">Declared total wealth (PHP)</label>${num("fig.networth", w)}
<p class="small" style="margin-top:10px">Evidence: ${done} of ${n} claims have a document, a result and an amount recorded. Screening: ${vh.filter(h => w.hits[h.id] && w.hits[h.id].dec).length} of ${vh.length} hits have a disposition${w.screen.run ? "" : " (screening not run yet)"}.</p>`;
  },
  todo(c, w) {
    const t = [], D = this, nd = D.tasks.filter(x => w.tasks[x.id] !== "done").length, vh = D.visibleHits(c, w);
    if (nd) t.push(nd + " task" + (nd === 1 ? "" : "s") + " not marked Done");
    const un = c.docs.filter(d => !opened3(w, d.id)).length; if (un) t.push(un + " document" + (un === 1 ? "" : "s") + " not opened");
    if (!w.fig.trig) t.push("Why EDD applies not chosen"); if (!w.fig.pep) t.push("PEP link not chosen");
    if (!w.fig.deposit || !w.fig.networth) t.push("Opening deposit and declared wealth not recorded");
    c.claims.forEach(x => { const g = evGot(w, x.id); if (!g.doc || !g.res || !filled3(g.amt)) t.push(`Evidence for "${x.text}" is not complete`); });
    if (!w.screen.run) t.push("Screening not run"); else if (vh.some(h => !(w.hits[h.id] && w.hits[h.id].dec))) t.push("A screening hit has no disposition");
    if (!w.dec) t.push("Decision not chosen"); if (!(w.reason || "").trim()) t.push("Reason not typed");
    if (w.dec === "approve_after" && !D.requests.some(r => w.req[r.id])) t.push("No evidence named for the wait");
    if (!w.esc) t.push("Senior sign-off step not chosen"); else if (w.esc === "yes" && !(w.escNote || "").trim()) t.push("Approval note not typed");
    if (!(w.note || "").trim()) t.push("Case note empty");
    return t;
  },
  evidence(t, c, w) {
    const vh = this.visibleHits(c, w), cl = c.claims;
    switch (t) {
      case "trig": return !!w.fig.trig;
      case "pep": return !!w.fig.pep;
      case "sof": return filled3(w.fig.deposit);
      case "sow": return filled3(w.fig.networth);
      case "match": return cl.every(x => { const g = evGot(w, x.id); return !!g.doc && !!g.res && (g.doc === "none" || opened3(w, g.doc)); });
      case "fit": return cl.every(x => filled3(evGot(w, x.id).amt));
      case "screen": return w.screen.run && vh.every(h => w.hits[h.id] && w.hits[h.id].dec);
      case "note": return !!w.esc && (w.esc === "no" || !!(w.escNote || "").trim());
      case "decide": return !!w.dec && !!(w.reason || "").trim();
    }
    return false;
  },
  judge(c, w) { return judge3(c, w, this); },
  key(c) { return key3(c); }
};

/* ----- Evidence tab: the documents, then one card per claim. Nothing here fills in an answer. ----- */
function evSumText(c, w) {
  const got = c.claims.reduce((s, x) => s + (filled3(evGot(w, x.id).amt) ? Number(evGot(w, x.id).amt) : 0), 0), decl = c.claims.reduce((s, x) => s + x.amt, 0);
  return `You have recorded ${money(got)} as supported, against ${money(decl)} declared. Gap: ${money(Math.max(0, decl - got))}. This sums your own entries. It is not a verdict.`;
}
TABS.evidence = function (c, w, D) {
  const opts = [["none", "No document in the file supports it"]].concat(c.docs.map(d => [d.id, d.type + " (" + d.issuer + ")"]));
  return `<h2>Evidence</h2><p class="small">Open each document, then link every claim to the document that supports it, say what the document shows, and record the amount it supports. Invented numbers start with XX.</p>
<h3>Documents in the file</h3>${c.docs.map(d => docCard(c, d, w, false, true)).join("")}
<h3>Declared sources (${c.claims.length})</h3>
${c.claims.map(x => { const g = evGot(w, x.id); return `<article class="maprow" id="ev-${x.id}"><h3 style="margin:0 0 6px">${esc("Claim " + x.id.slice(1) + ": " + x.text)}</h3><p class="small">Declared ${esc(money(x.amt))}. ${x.sof ? "This is the source of the opening deposit." : "Part of the declared wealth."}</p>
<label for="${bid("ev." + x.id + ".doc")}">Document that supports this claim</label>${sel("ev." + x.id + ".doc", w, opts, "Not chosen")}
<label for="${bid("ev." + x.id + ".res")}">What this document shows</label>${sel("ev." + x.id + ".res", w, EV_RES, "Not chosen")}
<label for="${bid("ev." + x.id + ".amt")}">Amount this document supports (PHP)</label><input type="number" inputmode="numeric" min="0" id="${bid("ev." + x.id + ".amt")}" data-bind="ev.${x.id}.amt" value="${esc(g.amt == null ? "" : g.amt)}"></article>`; }).join("")}
<div class="callout" id="evsum" aria-live="polite">${esc(evSumText(c, w))}</div>`;
};
document.addEventListener("input", ev => { const e = ev.target; if (e.dataset && e.dataset.bind && e.dataset.bind.indexOf("ev.") === 0) { const w = curW(), c = curC(), o = document.getElementById("evsum"); if (w && c && o && c.claims) o.textContent = evSumText(c, w); } });

/* ----- judge ----- */
const DWHY3 = {
  mon: "Every claim has a document in the customer's name, within the date rule, covering the amount, with the money arriving before the account opened. Approve with enhanced monitoring and ask for senior sign-off. A PEP link or large wealth changes how closely you watch, not whether the evidence is good.",
  after: "At least one claim is not supported in full. Ask for the evidence by name and wait. Approving on a partly proven story is the common mistake. Declining a file that only lacks evidence is not supported by the file either.",
  refer: "Part of the money paid in has no source the file can explain. The analyst does not decide what that means. Refer to the compliance officer with the facts and do not tell the customer why.",
  decline: "A true sanctions list match is not settled by the analyst. Decline and escalate to compliance. Do not tell the customer why."
};
const AP_PARTS = [
  ["who", "who the customer is", (n, c) => n.toLowerCase().includes(c.cust.name.split(" ")[0].toLowerCase()) || n.toLowerCase().includes(c.cust.name.split(" ").slice(-1)[0].toLowerCase())],
  ["why", "why EDD applies", n => /pep|politically|public (office|position)|relative|family|associate|wealth|net worth|cash|deposit|large|high.net/i.test(n)],
  ["ver", "what you verified", n => /verified|checked|confirmed|matched|saw|reviewed|compared|supports?|supported|covers?|in the customer's name/i.test(n)],
  ["not", "what you could not verify", n => /could not|couldn't|not verified|unverified|not (shown|covered|supported|provided)|no (document|evidence|proof)|missing|gap|only (covers|part)|nothing (outstanding|left)|unexplained|everything (is )?verified|all (claims|sources) (are )?(verified|supported)/i.test(n)],
  ["risk", "the residual risk", n => /residual|remaining|risk/i.test(n)],
  ["rec", "your recommendation", n => /recommend/i.test(n)]
];
function judge3(c, w, D) {
  const T = c.truth, J = jNew(), dl = id => (D.decisions.find(x => x.id === id) || {}).label;
  const trigGot = w.fig.trig || "", expTrig = decName(TRIG_OPTS, T.trig);
  const trigWhy = { pep: "The customer's family member or close associate is a PEP. That alone triggers EDD under the desk rule.", wealth: "Declared wealth is PHP " + EDD_LINE.toLocaleString("en-US") + " or more. That alone triggers EDD under the desk rule.", cash: "The customer runs a cash-heavy business. That triggers EDD under the desk rule." }[T.trig];
  if (trigGot === T.trig) J.ST.push("You named the right reason EDD applies."); else J.gap("trig", "Why EDD applies", expTrig, trigGot ? decName(TRIG_OPTS, trigGot) : "Not chosen", trigWhy + " The referral note does not say why, so the file has to.", "ch5-edd");
  J.rows.push({ field: "Why EDD applies", expected: expTrig, did: trigGot ? decName(TRIG_OPTS, trigGot) : "Not chosen", ok: trigGot === T.trig });
  const pepGot = w.fig.pep || "", pepExp = decName(PEP_OPTS, T.pep);
  const pepWhy = T.pep === "none" ? "Nobody connected to the customer is a PEP. A weak or namesake PEP hit is not a PEP link." : `${c.rel.name}, the customer's ${c.rel.word}, is a PEP (${c.rel.role}). ${T.relOnForm ? "The form says so." : "The form does not say so. The name appears in a document and returns a PEP entry on screening."}`;
  if (pepGot === T.pep) J.ST.push("You identified the PEP link correctly."); else J.gap("pep", "PEP link", pepExp, pepGot ? decName(PEP_OPTS, pepGot) : "Not chosen", pepWhy, "ch5-pep");
  J.rows.push({ field: "PEP link", expected: pepExp, did: pepGot ? decName(PEP_OPTS, pepGot) : "Not chosen", ok: pepGot === T.pep });
  jFigs(J, w, [["deposit", "Opening deposit", T.deposit], ["networth", "Declared total wealth", T.networth]], "Record the figures exactly as the customer declared them. The evidence is tested against them.", "ch5-sofw");
  /* each claim: the document, what it shows, the amount supported */
  let okC = 0;
  c.claims.forEach(cl => {
    const tc = T.cl[cl.id], g = evGot(w, cl.id), lab = "Claim " + cl.id.slice(1) + " (" + cl.text + ")";
    const docOk = g.doc === tc.doc, resOk = g.res === tc.res, amtOk = filled3(g.amt) && Math.abs(Number(g.amt) - tc.supported) <= 1;
    if (!docOk) J.gap("evdoc-" + cl.id, lab + ": document", docLab3(c, tc.doc), g.doc ? docLab3(c, g.doc) : "Not chosen", tc.doc === "none" ? "Nothing in the file is a document for this claim." : "This document is the one that bears on this claim.", "ch5-evidence");
    if (!resOk) J.gap("evres-" + cl.id, lab + ": what the document shows", decName(EV_RES, tc.res), g.res ? decName(EV_RES, g.res) : "Not chosen", tc.why, "ch5-test");
    if (!amtOk) J.gap("evamt-" + cl.id, lab + ": amount supported", money(tc.supported), filled3(g.amt) ? money(g.amt) : "Not recorded", tc.supported === 0 ? "A document that does not support the claim supports PHP 0 of it. " + tc.why : "The document shows " + money(tc.supported) + " that counts toward the claim. " + tc.why, "ch5-test");
    J.rows.push({ field: lab, expected: `${docLab3(c, tc.doc)}; ${decName(EV_RES, tc.res)}; ${money(tc.supported)}`, did: g.doc ? `${docLab3(c, g.doc)}; ${g.res ? decName(EV_RES, g.res) : "no result"}; ${filled3(g.amt) ? money(g.amt) : "no amount"}` : "Not recorded", ok: docOk && resOk && amtOk });
    if (docOk && resOk && amtOk) okC++;
  });
  if (okC === c.claims.length) J.ST.push(`All ${okC} claims matched to the right document with the right result and amount.`); else if (okC) J.ST.push(`${okC} of ${c.claims.length} claims matched correctly.`);
  jHits(J, c, w, T, h => D.visibleHits(c, w).includes(h), "This person was never screened because the document or form that names them was not opened. Screening must cover every person named in the file.");
  const sel1 = w.dec, expD = T.dec.map(dl).join(" or ");
  if (!sel1) J.gap("dec", "Decision", expD, "No decision", DWHY3[T.outcome], "ch5-note");
  else if (T.dec.includes(sel1)) J.ST.push(`Decision matches the key: ${dl(sel1)}.`);
  else J.gap("dec", "Decision", expD, dl(sel1), DWHY3[T.outcome], "ch5-note");
  jReqs(J, w, T, D, sel1 === "approve_after", "ch5-evidence");
  jEsc(J, c, w, T, Object.assign({ next: { mon: "Approved with enhanced monitoring. The file moves to the monitoring team.", refer: "Referred to the compliance officer. Do not tell the customer why.", decline: "Declined and escalated to compliance. Do not tell the customer why." }[T.outcome] || "" }, D3_ESC));
  /* approval note: the six parts, keyword checks only */
  if (w.esc === "yes" && T.esc) {
    const note = (w.escNote || "").trim(), miss = AP_PARTS.filter(p => !p[2](note, c));
    miss.forEach(p => J.gap("apnote-" + p[0], "Approval note: " + p[1], "The note says " + p[1], note ? "Not found in your note" : "Empty", "The senior reader decides from the note. A note that leaves out " + p[1] + " gets the file returned. " + (p[0] === "rec" ? "Do not write \"recommend approve\" without the facts." : ""), "ch5-note"));
    if (!miss.length && note.length >= 30) J.ST.push("Your approval note covers who, why, what you verified, what you could not, residual risk and your recommendation.");
    else if (note.length >= 30 && /received/.test(J.review)) J.review = "Senior management (scripted): returned. The note does not say " + miss.map(p => p[1]).join(", ") + ". Add it and send again.";
  }
  jReasonNote(J, w, "ch5-mistakes");
  const tasks = jTasks(J, c, w, D);
  c.docs.forEach(d => { if (!opened3(w, d.id)) J.N.push(`You never opened the ${d.type}.`); });
  if (!w.screen.run) J.N.push("You never ran screening.");
  return jDone(J, T, { tasks, read: (J.secs.length ? J.secs : ["ch5-test", "ch5-note"]).map(s => ({ sec: s })) });
}
function key3(c) {
  const T = c.truth, D = DESKS.d3, dl = id => (D.decisions.find(x => x.id === id) || {}).label, hl = id => (D.requests.find(r => r.id === id) || {}).label;
  return `<table class="res-t"><tbody>
<tr><th>Decision</th><td>${T.dec.map(dl).join(" or ")}</td></tr>
${T.req.length ? `<tr><th>Evidence to request</th><td>${T.req.map(g => g.map(hl).join(" or ")).join("; and ")}</td></tr>` : ""}
<tr><th>Senior sign-off</th><td>${T.esc ? "Send to senior management with an approval note" : "Not yet: the file waits for evidence"}</td></tr>
<tr><th>Why EDD applies</th><td>${esc(decName(TRIG_OPTS, T.trig))}</td></tr>
<tr><th>PEP link</th><td>${esc(decName(PEP_OPTS, T.pep))}${T.pep !== "none" ? ". " + esc(c.rel.name) + ", the customer's " + esc(c.rel.word) + ", " + esc(c.rel.role) : ""}</td></tr>
<tr><th>Claims</th><td>${c.claims.map(x => `${esc(x.text)} (${money(x.amt)}): ${esc(docLab3(c, T.cl[x.id].doc))}. ${esc(decName(EV_RES, T.cl[x.id].res))}. Supports ${money(T.cl[x.id].supported)}. ${esc(T.cl[x.id].why)}`).join("<br>")}</td></tr>
<tr><th>Screening</th><td>${c.hits.length ? c.hits.map(h => `${esc(h.matched)}: ${esc(HITDEC_EXPECT[T.hits[h.id].disp])}. ${esc(hitWhy(c, h, T.hits[h.id]))}`).join("<br>") : "No hits."}</td></tr>
<tr><th>Figures</th><td>Opening deposit ${money(T.deposit)}. Declared total wealth ${money(T.networth)}.</td></tr></tbody></table>`;
}
