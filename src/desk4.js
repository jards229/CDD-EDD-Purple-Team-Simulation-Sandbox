/* ===== desk4.js: Desk 4 (periodic and trigger review). Tasks, Activity tab, Triggers tab, findings panel, judge, answer key. Separate state keys: kycdesk.v1.d4.* ===== */
const QUIET_RE = /polite|quiet|friendly|nice|cooperat|long.?time|loyal|no (trouble|problem)|never (had|caused)|good customer|well.?behaved/i;
const filled4 = v => v !== undefined && v !== "" && v !== null && !isNaN(Number(v));
const trgGot = (w, id) => (w.trg && w.trg[id]) || "";
const chgGot = (w, k) => (w.chgup && w.chgup[k]) || "";
const YN = [["yes", "Yes, it applies"], ["no", "No, it does not"]];
const UPD = [["update", "Update the profile with this change"], ["hold", "Do not update yet (a document is needed)"]];

DESKS.d4 = {
  id: "d4", prefix: "D4", name: DESK_META.d4.name, shapes: ["change", "activity", "screen", "steady"], hbMain: "ch6", hbConceal: "ch7", hbConcealRead: [{ sec: "ch7-intro" }],
  tabs: ["profile", "activity", "triggers", "screening", "risk", "notes"], records: REC4, requests: REQ4, holdDecs: ["docs"], reqHead: { docs: "Updated documents to request (name which)" },
  tasks: [
    { id: "read", name: "Read the file as last approved" },
    { id: "act", name: "Read the activity summary", needs: ["read"] },
    { id: "compare", name: "Compare expected and actual activity", needs: ["act"] },
    { id: "trig", name: "Check for trigger events", needs: ["compare"] },
    { id: "screen", name: "Re-screen", needs: ["trig"] },
    { id: "update", name: "Update the profile fields", needs: ["trig"] },
    { id: "rate", name: "Re-rate", needs: ["screen", "update"] },
    { id: "decide", name: "Decide", needs: ["rate"] }
  ],
  decisions: [
    { id: "keep", label: "Keep rating" }, { id: "raise", label: "Raise rating (to what and why)" }, { id: "lower", label: "Lower rating (to what and why)" },
    { id: "edd", label: "Refer for EDD" }, { id: "txn", label: "Refer for transaction review" }, { id: "docs", label: "Request updated documents" }
  ],
  factors: [
    { id: "c_pep", g: "customer", label: "PEP status and adverse media" }, { id: "c_role", g: "customer", label: "Role and business" },
    { id: "g_res", g: "geo", label: "Country of the address the file can prove" }, { id: "g_flow", g: "geo", label: "Countries the money moves through" },
    { id: "a_fit", g: "activity", label: "Activity against the file" }
  ],
  figLabels: { prior: "rating at last approval", expected: "expected monthly credits", avg: "average monthly credits", cmp: "expected against actual" },
  makeCase: makeCase4,
  findings(c, w) {
    return `<label for="${bid("fig.prior")}">Rating at last approval</label>${sel("fig.prior", w, RATE_OPTS, "Not chosen")}
<label for="${bid("fig.expected")}">Expected monthly credits as approved (PHP)</label>${num("fig.expected", w)}
<label for="${bid("fig.avg")}">Average monthly credits over the last 12 months (PHP)</label>${num("fig.avg", w)}
<label for="${bid("fig.cmp")}">Expected against actual</label>${sel("fig.cmp", w, CMP_OPTS, "Not assessed")}
<p class="small" style="margin-top:10px">Triggers: ${TRG4.filter(t => trgGot(w, t[0])).length} of ${TRG4.length} answered. Changes: ${c.changes.filter(x => chgGot(w, x.key)).length} of ${c.changes.length} answered. Screening: ${c.hits.filter(h => w.hits[h.id] && w.hits[h.id].dec).length} of ${c.hits.length} hits have a disposition${w.screen.run ? "" : " (screening not run yet)"}. Band: ${esc(bandOf(c, w) || "not rated yet")}.</p>`;
  },
  todo(c, w) {
    const t = [], D = this, nd = D.tasks.filter(x => w.tasks[x.id] !== "done").length;
    if (nd) t.push(nd + " task" + (nd === 1 ? "" : "s") + " not marked Done");
    if (!w.fig.prior || !filled4(w.fig.expected)) t.push("Rating and expected credits as approved not recorded");
    if (!filled4(w.fig.avg)) t.push("Average monthly credits not recorded"); if (!w.fig.cmp) t.push("Expected against actual not assessed");
    const nt = TRG4.filter(x => !trgGot(w, x[0])).length; if (nt) t.push(nt + " trigger question" + (nt === 1 ? "" : "s") + " not answered");
    const nc = c.changes.filter(x => !chgGot(w, x.key)).length; if (nc) t.push(nc + " change" + (nc === 1 ? "" : "s") + " on the file not answered");
    if (!w.screen.run) t.push("Screening not run"); else if (c.hits.some(h => !(w.hits[h.id] && w.hits[h.id].dec))) t.push("A screening hit has no disposition");
    if (!allRated(c, w)) t.push("Risk factors not all picked");
    if (!w.dec) t.push("Decision not chosen"); if (!(w.reason || "").trim()) t.push("Reason not typed");
    if (w.dec === "docs" && !D.requests.some(r => w.req[r.id])) t.push("No documents named");
    if (!(w.note || "").trim()) t.push("Case note empty");
    return t;
  },
  evidence(t, c, w) {
    switch (t) {
      case "read": return !!w.fig.prior && filled4(w.fig.expected);
      case "act": return filled4(w.fig.avg);
      case "compare": return !!w.fig.cmp;
      case "trig": return TRG4.every(x => !!trgGot(w, x[0]));
      case "screen": return w.screen.run && c.hits.every(h => w.hits[h.id] && w.hits[h.id].dec);
      case "update": return c.changes.every(x => !!chgGot(w, x.key));
      case "rate": return allRated(c, w);
      case "decide": return !!w.dec && !!(w.reason || "").trim();
    }
    return false;
  },
  judge(c, w) { return judge4(c, w, this); },
  key(c) { return key4(c); }
};

/* ----- Activity tab: the 12 month summary. Fictional. Nothing is worked out for the learner. ----- */
const tbl4 = (head, rows) => `<div style="overflow-x:auto"><table class="cmp"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
TABS.activity = function (c, w, D) {
  const a = c.act;
  return `<h2>Activity: last 12 months</h2><p class="small">A fictional summary of the account. It is not compared with the file for you. Totals are as the summary gives them.</p>
<h3>Totals</h3>${kv([["Total money in", money(a.totalIn)], ["Total money out", money(a.totalOut)]])}
<h3>Credits by month</h3>${tbl4(["Month", "Credits (PHP)"], a.months.map(m => [m.m, m.n.toLocaleString("en-US")]))}
<h3>Money in by type</h3>${tbl4(["Type", "Amount (PHP)"], a.inTypes.map(x => [x[0], x[1].toLocaleString("en-US")]))}
<h3>Money out by type</h3>${tbl4(["Type", "Amount (PHP)"], a.outTypes.map(x => [x[0], x[1].toLocaleString("en-US")]))}
<h3>Counterparties by country</h3>${tbl4(["Country", "Counterparties"], a.cp.map(x => [x[0], String(x[1])]))}
<h3>Cash use</h3>${kv([["Cash deposits", a.cash.depN + " deposits, " + money(a.cash.dep)], ["Cash withdrawals", a.cash.wdN + " withdrawals, " + money(a.cash.wd)]])}
<h3>Large items</h3>${tbl4(["Date", "Direction", "What it was", "Amount (PHP)", "Country", "Support in the file"], a.large.map(x => [fmtD(x.date), x.dir === "in" ? "In" : "Out", x.what, x.amt.toLocaleString("en-US"), x.country, x.note]))}`;
};
TABS.triggers = function (c, w, D) {
  return `<h2>Triggers and changes</h2><p class="small">Answer each trigger question for this file. Then say what to do with each change recorded since the last approval.</p>
<h3>Trigger events</h3>${TRG4.map(t => `<div class="frow"><span id="tl-${t[0]}">${esc(t[1])}</span>${radios("trg." + t[0], w, YN, "seg")}</div>`).join("")}
<h3>Changes recorded since the last approval (${c.changes.length})</h3>${c.changes.length ? c.form.filter(r => /^Change recorded/.test(r[0])).map((r, i) => `<article class="maprow" id="chg-${c.changes[i].key}"><h3 style="margin:0 0 6px">${esc(r[0])}</h3><p class="small">${esc(r[1])}</p>${radios("chgup." + c.changes[i].key, w, UPD)}</article>`).join("") : `<p>No change is recorded on the file.</p>`}`;
};

/* ----- judge ----- */
function facWhy4(c, id, al) {
  const T = c.truth;
  if (id === "c_pep") return al[0] === "H" ? "A true match on a PEP entry or on adverse media for the customer or a person linked to the account puts this factor at High." : "No true PEP match and no true adverse media match. A namesake or a weak label is not a match.";
  if (id === "c_role") return al[0] === "M" ? "A new business role that a record in the file shows moves this factor up one step." : "The role and business are unchanged, or the change is not a new business role.";
  if (id === "g_res") return COUNTRY_RULE + " Use the country of the address the file can prove today. A move the file does not prove does not change the country.";
  if (id === "g_flow") return "This is the highest country risk among the counterparties and the large items. " + COUNTRY_RULE;
  return al[0] === "L" ? "The activity fits the file, or a gap in it is explained by a document in the file." : al[0] === "H" ? "The activity does not fit the file and nothing in the file explains it." : "The activity differs from the file. Medium is defensible until a document explains it.";
}
const DWHY4 = {
  keep: "Nothing in the file or the activity changes the risk, or a gap is explained by a document in the file. Keep the rating and write down why.",
  raise: "A documented fact raises one risk factor, so the band goes up. Raise the rating, say to what, and name the fact.",
  lower: "A named record shows a risk factor has gone down and nothing else went up. Lower the rating and name the record. A polite or quiet customer is not a reason.",
  edd: "A true match on adverse media or on a PEP entry changes how hard you look. Refer for enhanced due diligence. Do not change the rating on the label's strength.",
  txn: "The activity does not fit the file and nothing in the file explains it. That goes to transaction review. The analyst does not explain it away.",
  docs: "A change or a gap rests on the customer's word. Name the document you want before the file or the rating changes."
};
function judge4(c, w, D) {
  const T = c.truth, J = jNew(), dl = id => (D.decisions.find(x => x.id === id) || {}).label, LB = x => decName(RATE_OPTS, x);
  /* the file as last approved */
  const pg = w.fig.prior || "";
  if (pg === T.prior) J.ST.push("You read the rating at the last approval correctly."); else J.gap("prior", "Rating at last approval", LB(T.prior), pg ? LB(pg) : "Not chosen", "The file as last approved gives the rating and the date it was reviewed. Every change is measured from it.", "ch6-review");
  J.rows.push({ field: "Rating at last approval", expected: LB(T.prior), did: pg ? LB(pg) : "Not chosen", ok: pg === T.prior });
  jFigs(J, w, [["expected", "Expected monthly credits as approved", T.expected]], "Record the figure exactly as the file gives it. The activity is compared with it.", "ch6-review");
  const av = w.fig.avg, avOk = filled4(av) && Math.abs(Number(av) - T.avg) <= 100;
  if (!avOk) J.gap("fig-avg", "Average monthly credits over the last 12 months", money(T.avg) + " (total money in divided by 12)", filled4(av) ? money(av) : "Not recorded", "Divide the total money in on the Activity tab by 12. An average hides the months, so read the months as well.", "ch6-method");
  J.rows.push({ field: "Average monthly credits", expected: money(T.avg), did: filled4(av) ? money(av) : "Not recorded", ok: avOk });
  const cg = w.fig.cmp || "", cmpWhy = { fit: "The amount, the types and the countries are what the file expects, or a document explains a gap. Calling a fit a gap sends a clean file to review.", higher: `Money in averages ${money(T.avg)} against ${money(T.expected)} expected, which is ${(T.avg / T.expected).toFixed(1)} times. This desk calls 1.8 times or more a big change.`, lower: `Money in averages ${money(T.avg)} against ${money(T.expected)} expected, which is ${(T.avg / T.expected).toFixed(1)} times. This desk calls half or less a big change.`, mix: "The total may look right, but the months, the types or the countries differ from the file. Read the monthly credits, the cash use, the counterparties and the large items." }[T.cmp];
  if (cg === T.cmp) J.ST.push("You compared the expected and the actual activity correctly."); else J.gap("cmp", "Expected against actual", decName(CMP_OPTS, T.cmp), cg ? decName(CMP_OPTS, cg) : "Not assessed", cmpWhy, "ch6-method");
  J.rows.push({ field: "Expected against actual", expected: decName(CMP_OPTS, T.cmp), did: cg ? decName(CMP_OPTS, cg) : "Not assessed", ok: cg === T.cmp });
  /* trigger events */
  let tk = 0;
  TRG4.forEach(t => {
    const got = trgGot(w, t[0]), exp = T.trigs[t[0]] ? "yes" : "no", ok = got === exp;
    if (ok) tk++; else J.gap("trg-" + t[0], "Trigger: " + t[1], exp === "yes" ? "Yes, it applies" : "No, it does not", got ? decName(YN, got) : "Not answered", exp === "yes" ? trgWhy4(c, t[0]) : "Nothing in this file makes this a trigger event. " + trgNo4(c, t[0]), "ch6-trigger");
    J.rows.push({ field: "Trigger: " + t[1], expected: exp === "yes" ? "Yes" : "No", did: got ? (got === "yes" ? "Yes" : "No") : "Not answered", ok });
  });
  if (tk === TRG4.length) J.ST.push("All six trigger questions answered correctly."); else if (tk >= 4) J.ST.push(`${tk} of ${TRG4.length} trigger questions answered correctly.`);
  /* changes on the file */
  c.changes.forEach(ch => {
    const got = chgGot(w, ch.key), sup = T.chg[ch.key].sup, exp = sup ? "update" : "hold", ok = got === exp;
    if (!ok) J.gap("upd-" + ch.key, "Change on the file: " + ch.label, decName(UPD, exp), got ? decName(UPD, got) : "Not answered", sup ? "A document in the file supports this change, so the profile can be updated." : "No document supports this change. It rests on the customer's word, so the profile is not updated until a document arrives.", "ch6-change");
    J.rows.push({ field: "Change: " + ch.label, expected: decName(UPD, exp), did: got ? decName(UPD, got) : "Not answered", ok });
  });
  if (c.changes.length && c.changes.every(ch => chgGot(w, ch.key) === (T.chg[ch.key].sup ? "update" : "hold"))) J.ST.push("Every change on the file was handled the way its document record says.");
  jHits(J, c, w, T, null, "");
  const ownBand = jFactors(J, c, w, T, D, facWhy4);
  jOverride(J, c, w);
  const sel1 = w.dec, expD = T.dec.map(dl).join(" or ");
  if (!sel1) J.gap("dec", "Decision", expD, "No decision", DWHY4[T.outcome], "ch6-change");
  else if (T.dec.includes(sel1)) J.ST.push(`Decision matches the key: ${dl(sel1)}.`);
  else J.gap("dec", "Decision", expD, dl(sel1), DWHY4[T.outcome], "ch6-change");
  /* the decision and your own band must agree */
  if (ownBand && ["keep", "raise", "lower"].includes(sel1)) {
    const bi = BANDS.indexOf(ownBand), pi = "LMH".indexOf(T.prior), okb = sel1 === "keep" ? bi === pi : sel1 === "raise" ? bi > pi : bi < pi;
    if (!okb) J.gap("decband", "Decision against your band", sel1 === "keep" ? "Your band equals the last approved rating (" + LB(T.prior) + ")" : sel1 === "raise" ? "Your band is above " + LB(T.prior) : "Your band is below " + LB(T.prior), "You chose " + dl(sel1) + " with the band " + ownBand, "The decision to keep, raise or lower has to match the band you rated. A raise needs a higher band and a lower needs a lower one.", "ch6-change");
  }
  jReqs(J, w, T, D, sel1 === "docs", "ch6-change");
  jReasonNote(J, w, "ch6-mistakes");
  const rsn = (w.reason || "").trim();
  if (rsn) {
    if ((sel1 === "keep" || sel1 === "lower") && QUIET_RE.test(rsn)) J.gap("quiet", "Reason rests on how the customer behaves", "A reason that names a fact or a record", `"${rsn}"`, "Do not lower or keep a rating because the customer is polite, quiet or long standing. Name the figure, the record or the document.", "ch6-mistakes");
    if (sel1 === "raise" && T.kw && !new RegExp(T.kw, "i").test(rsn)) J.gap("kw", "Reason for the raise", "A reason that names the fact that raises the rating", `"${rsn}"`, "A change in rating needs a typed reason tied to a named fact. Name what changed.", "ch6-change");
    if (sel1 === "lower" && !MITIG_RE.test(rsn)) J.gap("kw", "Reason for the lower", "A reason that names the record that justifies a lower rating", `"${rsn}"`, "Lowering a rating needs a named record. A polite or quiet customer is not a record.", "ch6-change");
  }
  const tasks = jTasks(J, c, w, D);
  if (!w.screen.run) J.N.push("You never ran the re-screen.");
  return jDone(J, T, { tasks, read: (J.secs.length ? J.secs : ["ch6-method", "ch6-change"]).map(s => ({ sec: s })) });
}
function trgWhy4(c, id) {
  const T = c.truth, ch = T.chg;
  return { addr: "The new address is in a country that is higher risk on the desk's list than the old one. Read the change record.", role: "A new business role is recorded. A role at a company the customer did not run before is a trigger event.", pep: "A true PEP match on the person added to the account. Compare the identifiers on the Screening tab.", media: "A true adverse media match on the customer. Compare the identifiers on the Screening tab.", activity: "The activity differs from the file in a way this desk treats as a big change: the amount, the cash share or the countries.", dormant: "Most of the 12 months have no credits and the money arrives in a few months. A long-dormant account that wakes is a trigger event." }[id];
}
function trgNo4(c, id) {
  const T = c.truth;
  return { addr: "Either there was no move, or the new place is not higher risk.", role: "Either there was no role change, or it is the same type of job.", pep: "No true PEP match on anyone linked to the account.", media: "No true adverse media match on the customer. A namesake is not a match.", activity: "The activity is inside this desk's normal range, or fits the file.", dormant: "The account has activity in most months." }[id];
}
function key4(c) {
  const T = c.truth, D = DESKS.d4, dl = id => (D.decisions.find(x => x.id === id) || {}).label, hl = id => (D.requests.find(r => r.id === id) || {}).label, LB = x => decName(RATE_OPTS, x);
  return `<table class="res-t"><tbody>
<tr><th>Decision</th><td>${T.dec.map(dl).join(" or ")}</td></tr>
${T.req.length ? `<tr><th>Documents to request</th><td>${T.req.map(g => g.map(hl).join(" or ")).join("; and ")}</td></tr>` : ""}
<tr><th>Rating</th><td>Last approved ${LB(T.prior)}. Band from the factors: ${T.band.join(" or ")}.</td></tr>
<tr><th>Expected against actual</th><td>${esc(decName(CMP_OPTS, T.cmp))}. Expected ${money(T.expected)} a month. Actual average ${money(T.avg)}.</td></tr>
<tr><th>Trigger events</th><td>${TRG4.map(t => `${esc(t[1])}: ${T.trigs[t[0]] ? "yes" : "no"}`).join("<br>")}</td></tr>
${c.changes.length ? `<tr><th>Changes on the file</th><td>${c.changes.map(ch => `${esc(ch.label)}: ${T.chg[ch.key].sup ? "update, a document supports it" : "do not update yet, no document"}`).join("<br>")}</td></tr>` : ""}
<tr><th>Risk factors</th><td>${D.factors.map(f => `${esc(f.label)}: ${T.fac[f.id].map(x => LVL[x]).join(" or ")}`).join("<br>")}</td></tr>
<tr><th>Screening</th><td>${c.hits.length ? c.hits.map(h => `${esc(h.matched)}: ${esc(HITDEC_EXPECT[T.hits[h.id].disp])}. ${esc(hitWhy(c, h, T.hits[h.id]))}`).join("<br>") : "No hits."}</td></tr></tbody></table>`;
}
