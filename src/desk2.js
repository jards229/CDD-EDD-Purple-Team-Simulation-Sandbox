/* ===== desk2.js: Desk 2 (Business onboarding, KYB and ownership). Tasks, Ownership tab, findings panel, judge, answer key. Separate state keys: kycdesk.v1.d2.* ===== */
const D2_FIELDS = [["cname", "Company name (form, certificate, articles, shareholder list)"], ["addr", "Registered address against the business proof of address"], ["bo", "Owners the declaration names against the owners you traced"], ["sig", "Signatory on the form against the officers on the general information sheet"]];
const opened2 = (w, id) => !!(w.docs[id] && w.docs[id].opened);
const found2 = (c, w, pid) => c.docs.some(d => opened2(w, d.id) && d.ppl.includes(pid));
const foundC2 = (c, w, cid) => c.docs.some(d => opened2(w, d.id) && d.cps.includes(cid));
const peopleFound2 = (c, w) => c.own.persons.filter(p => found2(c, w, p.id));
const corpsFound2 = (c, w) => c.own.corps.filter(x => foundC2(c, w, x.id));
const ownGot = (w, id) => (w.own && w.own[id]) || {};
const filled = v => v !== undefined && v !== "" && v !== null && !isNaN(Number(v));

DESKS.d2 = {
  id: "d2", prefix: "D2", name: DESK_META.d2.name, shapes: ["simple", "layered", "control", "nominee"], hbMain: "ch3", hbConceal: "ch7", hbConcealRead: [{ sec: "ch7-intro" }],
  tabs: ["profile", "documents", "ownership", "screening", "risk", "notes"], records: REC2, requests: REQ2,
  tasks: [
    { id: "reg", name: "Check registration papers" },
    { id: "own", name: "Read the ownership table", needs: ["reg"] },
    { id: "trace", name: "Work out who owns 20 percent or more (directly or through other companies)", needs: ["own"] },
    { id: "ctrl", name: "Check who controls the company by other means", needs: ["trace"] },
    { id: "verify", name: "Verify the people found", needs: ["ctrl"] },
    { id: "screen", name: "Screen company and people" },
    { id: "rate", name: "Rate risk", needs: ["verify", "screen"] },
    { id: "decide", name: "Decide", needs: ["rate"] }
  ],
  decisions: [
    { id: "approve_add", label: "Approve at average due diligence" },
    { id: "approve_cond", label: "Approve with conditions (name them)" },
    { id: "edd", label: "Refer for EDD" },
    { id: "hold", label: "Hold and request documents (name which)" },
    { id: "decline", label: "Decline and escalate" }
  ],
  factors: [
    { id: "c_type", g: "customer", label: "Customer type" }, { id: "c_own", g: "customer", label: "Ownership complexity" }, { id: "c_pep", g: "customer", label: "PEP status of owners and officers" },
    { id: "g_res", g: "geo", label: "Country of registration" }, { id: "g_nat", g: "geo", label: "Country of the owners" }, { id: "g_funds", g: "geo", label: "Where the funds come from" },
    { id: "p_prod", g: "product", label: "Product requested" }, { id: "ch_chan", g: "channel", label: "Delivery channel" }
  ],
  figLabels: { cap: "declared paid-up capital", expected: "expected monthly credits", f_cname: "company name comparison", f_addr: "address comparison", f_bo: "declared owners comparison", f_sig: "signatory comparison" },
  makeCase: makeCase2, extraPanel: escPanel,
  visibleHits(c, w) { return c.hits.filter(h => found2(c, w, h.pid)); },
  findings(c, w) {
    const pf = peopleFound2(c, w), done = pf.filter(p => filled(ownGot(w, p.id).pct) && ownGot(w, p.id).basis).length;
    return `<label for="${bid("fig.cap")}">Declared paid-up capital (PHP)</label>${num("fig.cap", w)}
<label for="${bid("fig.expected")}">Expected monthly credits (PHP)</label>${num("fig.expected", w)}
<h3>Field comparison</h3>${D2_FIELDS.map(f => `<label for="${bid("fig.f_" + f[0])}">${esc(f[1])}</label>${sel("fig.f_" + f[0], w, D_FIELD_OPTS, "Not assessed")}`).join("")}
<p class="small" style="margin-top:10px">Ownership: ${done} of ${pf.length} people found have a share and a basis recorded. Screening: ${this.visibleHits(c, w).filter(h => w.hits[h.id] && w.hits[h.id].dec).length} of ${this.visibleHits(c, w).length} hits have a disposition${w.screen.run ? "" : " (screening not run yet)"}. Band: ${esc(bandOf(c, w) || "not rated yet")}.</p>`;
  },
  todo(c, w) {
    const t = [], D = this, nd = D.tasks.filter(x => w.tasks[x.id] !== "done").length, pf = peopleFound2(c, w), cf = corpsFound2(c, w);
    if (nd) t.push(nd + " task" + (nd === 1 ? "" : "s") + " not marked Done");
    const un = c.docs.filter(d => !opened2(w, d.id)).length; if (un) t.push(un + " document" + (un === 1 ? "" : "s") + " not opened");
    if (c.docs.some(d => opened2(w, d.id) && !w.docs[d.id].dec)) t.push("A document is open without a decision");
    if (!pf.length) t.push("No person recorded on the Ownership tab"); else if (pf.some(p => !filled(ownGot(w, p.id).pct))) t.push("A share is missing for a person on the Ownership tab");
    if (pf.some(p => !ownGot(w, p.id).basis)) t.push("A basis is missing for a person on the Ownership tab");
    if (cf.some(x => !ownGot(w, x.id).state)) t.push("A company or trust that holds shares has no answer on the Ownership tab");
    if (!w.screen.run) t.push("Screening not run");
    if (D2_FIELDS.some(f => !w.fig["f_" + f[0]])) t.push("Field comparison not complete");
    if (!w.fig.cap || !w.fig.expected) t.push("Capital and expected credits not recorded");
    if (!allRated(c, w)) t.push("Risk factors not all picked");
    if (!w.dec) t.push("Decision not chosen"); if (!(w.reason || "").trim()) t.push("Reason not typed");
    if ((w.dec === "hold" || w.dec === "approve_cond") && !D.requests.some(r => w.req[r.id])) t.push("No documents named for the " + (w.dec === "hold" ? "hold" : "conditions"));
    escTodo(w, t);
    if (!(w.note || "").trim()) t.push("Case note empty");
    return t;
  },
  evidence(t, c, w) {
    const op = id => opened2(w, id), dc = id => !!(w.docs[id] && w.docs[id].dec), pf = peopleFound2(c, w), cf = corpsFound2(c, w);
    const ownDocs = c.docs.filter(d => d.id === "gis" || /^hold/.test(d.id)), regDocs = c.docs.filter(d => d.id === "reg" || d.id === "art" || d.id === "poa");
    switch (t) {
      case "reg": return regDocs.every(d => op(d.id) && dc(d.id)) && !!w.fig.f_cname && !!w.fig.f_addr;
      case "own": return ownDocs.every(d => op(d.id) && dc(d.id));
      case "trace": return pf.length > 0 && pf.every(p => filled(ownGot(w, p.id).pct)) && cf.every(x => !!ownGot(w, x.id).state);
      case "ctrl": return c.docs.every(d => op(d.id)) && pf.length > 0 && pf.every(p => !!ownGot(w, p.id).basis);
      case "verify": return !!w.fig.f_bo && !!w.fig.f_sig;
      case "screen": return w.screen.run && this.visibleHits(c, w).every(h => w.hits[h.id] && w.hits[h.id].dec);
      case "rate": return allRated(c, w);
      case "decide": return !!w.dec && !!(w.reason || "").trim();
    }
    return false;
  },
  judge(c, w) { return judge2(c, w, this); },
  key(c) { return key2(c); }
};

/* ----- Ownership tab: a hand calculator and one card per person found. Nothing here fills in an answer. ----- */
function calcText(w) {
  const v = ["a", "b", "c", "d"].map(k => (w.calc || {})[k]).filter(x => x !== undefined && x !== "" && !isNaN(Number(x))).map(Number);
  if (v.length < 2) return "Enter at least two shares to multiply.";
  let p = 100; v.forEach(x => { p = p * x / 100; });
  return v.join(" percent of ") .replace(/ percent of /g, " percent x ") + " percent = " + (Math.round(p * 100) / 100) + " percent of the company";
}
TABS.ownership = function (c, w, D) {
  const pf = peopleFound2(c, w), cf = corpsFound2(c, w);
  const cin = (k, lab) => `<div><label for="${bid("calc." + k)}">${lab}</label><input type="number" inputmode="decimal" step="any" min="0" max="100" id="${bid("calc." + k)}" data-bind="calc.${k}" value="${esc((w.calc || {})[k] == null ? "" : w.calc[k])}"></div>`;
  return `<h2>Ownership</h2><p class="small">Work this out by hand from the documents. This tab never fills in a number or an answer. In this practice desk a beneficial owner is a person who owns 20 percent or more of the company, directly or through other companies, or who controls it by other means. A company, a trust or a nominee is never the beneficial owner.</p>
<h3>Calculator</h3><p class="small">Type the share at each layer, for example 40 and then 60. It multiplies them. It does not write into your answers below.</p>
<div class="calc">${cin("a", "Layer 1 (percent)")}${cin("b", "Layer 2 (percent)")}${cin("c", "Layer 3 (optional)")}${cin("d", "Layer 4 (optional)")}</div>
<div class="callout" id="calcout" aria-live="polite">${esc(calcText(w))}</div>
<h3>People named in the documents you have opened (${pf.length})</h3>
${pf.length ? pf.map(p => `<article class="maprow" id="own-${p.id}"><h3 style="margin:0 0 6px">${esc(p.name)}</h3>
<label for="${bid("own." + p.id + ".pct")}">Share this person holds, or is shown as holding, of the company (percent)</label><input type="number" inputmode="decimal" step="any" min="0" max="100" id="${bid("own." + p.id + ".pct")}" data-bind="own.${p.id}.pct" value="${esc(ownGot(w, p.id).pct == null ? "" : ownGot(w, p.id).pct)}">
<label for="${bid("own." + p.id + ".basis")}">What this person is</label>${sel("own." + p.id + ".basis", w, OWN_BASIS, "Not decided")}</article>`).join("") : `<p>No person found yet. Open the documents on the Documents tab. People appear here when a document you opened names them.</p>`}
<h3>Companies, trusts and nominees named as holders (${cf.length})</h3>
${cf.length ? cf.map(x => `<article class="maprow" id="own-${x.id}"><h3 style="margin:0 0 6px">${esc(x.name)}</h3><label for="${bid("own." + x.id + ".state")}">Is the person behind it shown in the file?</label>${sel("own." + x.id + ".state", w, OWN_STATE, "Not decided")}</article>`).join("") : `<p>None found yet.</p>`}`;
};
document.addEventListener("input", ev => { const e = ev.target; if (e.dataset && e.dataset.bind && e.dataset.bind.indexOf("calc.") === 0) { const w = curW(), o = document.getElementById("calcout"); if (w && o) o.textContent = calcText(w); } });

/* ----- judge ----- */
function facWhy2(c, id, al) {
  if (id === "c_own") return al.length === 1 && al[0] === "L" ? "One layer, owners who are all people, nothing hidden: Low." : al.length === 1 && al[0] === "H" ? "A nominee or a trust with no person named means the real owner is unknown: High." : al.length === 1 ? "A holding company, a side agreement or a nominee that a document explains: Medium." : "The structure is not simple and something is unresolved. Medium or High is defensible, Low is not.";
  if (id === "c_pep") return al[0] === "H" ? "The PEP list entry matches an owner on identifiers, so PEP status is High." : "No confirmed PEP link.";
  if (id === "ch_chan") return `Channel on this case: ${c.cust.channel}. ` + (al[0] === "M" ? "A fully digital channel with no video check is a step up in channel risk." : "Face to face and assisted channels are Low here.");
  if (id === "p_prod") return `Product on this case: ${c.cust.product}. ` + (al[0] === "M" ? "Card payment collection is a step up in product risk in this practice list." : "A plain business account is Low.");
  if (id === "g_nat" || id === "g_res") return COUNTRY_RULE;
  if (id === "c_type") return "A local operating company with a named business is Low in this practice desk.";
  return "Nothing in the file raises this factor.";
}
const DWHY2 = {
  clear: "Ownership and control are traced, the declaration agrees with them and screening raises nothing. Holding, conditions or escalation add no protection.",
  cond: "Ownership and identity are settled and one named document is still to come. Approve with that condition and name it. Approving with no condition leaves the file incomplete. Holding delays a file that can go ahead.",
  verify: "The declaration does not match what the file shows, or a document needed to name the real owner is missing. Ask for a verifying document. Conditions are for files whose ownership is settled. Do not approve on the customer's word and do not decline without evidence.",
  edd: "A true PEP match on an owner changes how hard you look, not what you conclude. It needs enhanced due diligence and senior approval.",
  decline: "A true sanctions list match on a beneficial owner is not settled by the analyst. Escalate to compliance. Do not tell the customer why."
};
function judge2(c, w, D) {
  const T = c.truth, J = jNew(), O = T.own;
  jDocs(J, c, w, T, "ch3-docs");
  jFields(J, w, T, D2_FIELDS, D_FIELD_OPTS, { format: "ch3-docs", check: "ch3-docs" });
  jFigs(J, w, [["cap", "Declared paid-up capital", T.cap], ["expected", "Expected monthly credits", T.expected]], "Record the figures exactly as the customer declared them. Later review compares the account against them.", "ch3-docs");
  /* ownership: each person found, share and basis */
  let ok = 0;
  O.persons.forEach(p => {
    const g = ownGot(w, p.id), expPct = O.pct[p.id], expB = O.basis[p.id], expTxt = `${expPct} percent, ${decName(OWN_BASIS, expB)}`, named = c.docs.filter(d => d.ppl.includes(p.id)).map(d => d.type);
    if (!found2(c, w, p.id)) { J.gap("own-" + p.id, "Ownership: " + p.name, expTxt, "Not found: no document that names this person was opened", `Named in: ${named.join("; ")}. ${basisWhy2(expB, p, T)}`, "ch3-trace"); J.rows.push({ field: "Ownership: " + p.name, expected: expTxt, did: "Not found", ok: false }); return; }
    const pctOk = filled(g.pct) && Math.abs(Number(g.pct) - expPct) <= 0.5, bOk = g.basis === expB;
    if (!pctOk) J.gap("ownpct-" + p.id, "Ownership: share held by " + p.name, expPct + " percent", filled(g.pct) ? g.pct + " percent" : "Not entered", (O.paths[p.id] || []).join(" ") || `The shareholder list shows ${p.name} at ${expPct} percent.`, "ch3-trace");
    if (!bOk) J.gap("ownbasis-" + p.id, "Ownership: basis for " + p.name, decName(OWN_BASIS, expB), g.basis ? decName(OWN_BASIS, g.basis) : "Not chosen", basisWhy2(expB, p, T), expB === "ctrl" ? "ch3-control" : "ch3-trace");
    J.rows.push({ field: "Ownership: " + p.name, expected: expTxt, did: (filled(g.pct) ? g.pct + " percent" : "No share") + ", " + (g.basis ? decName(OWN_BASIS, g.basis) : "no basis"), ok: pctOk && bOk });
    if (pctOk && bOk) ok++;
  });
  if (O.persons.length && ok === O.persons.length) J.ST.push(`All ${ok} people traced with the right share and the right basis.`); else if (ok && ok * 2 >= O.persons.length) J.ST.push(`${ok} of ${O.persons.length} people traced with the right share and basis.`);
  O.corps.forEach(x => {
    const g = ownGot(w, x.id), exp = decName(OWN_STATE, x.state), why = x.state === "found" ? `A document in the file (${c.docs.filter(d => d.id === "nom" || /^hold/.test(d.id)).map(d => d.type).join(" or ")}) names the people behind ${x.name}.` : `No document in the file names the people behind ${x.name}. A company, trust or nominee is never the beneficial owner. A document that names the person is needed.`;
    if (!foundC2(c, w, x.id)) { J.gap("corp-" + x.id, "Holder: " + x.name, exp, "Not found: no document that names it was opened", why, "ch3-trace"); J.rows.push({ field: "Holder: " + x.name, expected: exp, did: "Not found", ok: false }); return; }
    const good = g.state === x.state;
    if (!good) J.gap("corp-" + x.id, "Holder: " + x.name, exp, g.state ? decName(OWN_STATE, g.state) : "Not decided", why, "ch3-trace"); else J.ST.push(`${x.name}: you saw correctly whether the person behind it is shown.`);
    J.rows.push({ field: "Holder: " + x.name, expected: exp, did: g.state ? decName(OWN_STATE, g.state) : "Not decided", ok: good });
  });
  jHits(J, c, w, T, h => found2(c, w, h.pid), "This person was never found, because the document that names them was not opened, so they were never screened. Screening must cover every person behind the company.");
  jFactors(J, c, w, T, D, facWhy2);
  jOverride(J, c, w);
  const sel1 = w.dec, dl = id => (D.decisions.find(x => x.id === id) || {}).label, expD = T.dec.map(dl).join(" or ");
  if (!sel1) J.gap("dec", "Decision", expD, "No decision", DWHY2[T.outcome], "ch2-levels");
  else if (T.dec.includes(sel1)) J.ST.push(`Decision matches the key: ${dl(sel1)}.`);
  else J.gap("dec", "Decision", expD, dl(sel1), DWHY2[T.outcome], "ch2-levels");
  jReqs(J, w, T, D, sel1 === "hold" || sel1 === "approve_cond", "ch3-docs");
  jEsc(J, c, w, T);
  jReasonNote(J, w, "ch3-mistakes");
  const tasks = jTasks(J, c, w, D);
  c.docs.forEach(d => { if (!opened2(w, d.id)) J.N.push(`You never opened the ${d.type}${T.docDec[d.id][0] !== "acc" || d.ppl.length > 1 || d.id === "agr" || d.id === "nom" ? ". It holds a record that bears on the decision" : ""}.`); });
  if (!w.screen.run) J.N.push("You never ran screening.");
  if (w.ov.band) J.N.push("You overrode the suggested band. The audit trail records it with the time.");
  return jDone(J, T, { tasks, read: (J.secs.length ? J.secs : ["ch3-trace", "ch3-control", "ch2-rating"]).map(s => ({ sec: s })) });
}
function key2(c) {
  const T = c.truth, D = DESKS.d2, O = T.own, dl = id => (D.decisions.find(x => x.id === id) || {}).label, hl = id => (D.requests.find(r => r.id === id) || {}).label;
  return `<table class="res-t"><tbody>
<tr><th>Decision</th><td>${T.dec.map(dl).join(" or ")}</td></tr>
${T.req.length ? `<tr><th>Documents to request</th><td>${T.req.map(g => g.map(hl).join(" or ")).join("; and ")}</td></tr>` : ""}
<tr><th>Senior review</th><td>${T.esc ? "Send to a senior analyst with a recommendation" : "Handle at analyst level"}</td></tr>
<tr><th>Band</th><td>${T.noRate ? "Not scored (the file is declined and escalated)" : T.band.join(" or ")}</td></tr>
<tr><th>Fields</th><td>${D2_FIELDS.map(f => `${esc(f[1])}: ${esc(decName(D_FIELD_OPTS, T.f[f[0]]))}. ${esc(T.fw[f[0]])}`).join("<br>")}</td></tr>
<tr><th>People</th><td>${O.persons.map(p => `${esc(p.name)}: ${O.pct[p.id]} percent, ${esc(decName(OWN_BASIS, O.basis[p.id]))}. ${esc((O.paths[p.id] || [])[0] || "")}`).join("<br>")}</td></tr>
${O.corps.length ? `<tr><th>Companies and trusts</th><td>${O.corps.map(x => `${esc(x.name)}: ${esc(decName(OWN_STATE, x.state))}.`).join("<br>")}</td></tr>` : ""}
<tr><th>Documents</th><td>${c.docs.map(d => `${esc(d.type)}: ${T.docDec[d.id].map(x => decName(DOC_DEC, x)).join(" or ")}. ${esc(T.docWhy[d.id])}`).join("<br>")}</td></tr>
<tr><th>Screening</th><td>${c.hits.length ? c.hits.map(h => `${esc(h.matched)}: ${esc(HITDEC_EXPECT[T.hits[h.id].disp])}. ${esc(hitWhy(c, h, T.hits[h.id]))}`).join("<br>") : "No hits."}</td></tr>
<tr><th>Figures</th><td>Paid-up capital ${money(T.cap)}. Expected credits ${money(T.expected)}.</td></tr></tbody></table>`;
}
