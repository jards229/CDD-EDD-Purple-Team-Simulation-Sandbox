/* ===== desk1.js: Desk 1 (Individual onboarding, CDD). Tasks, findings panel, judge, answer key. Separate state keys: kycdesk.v1.d1.* ===== */
const D1_FIELDS = [["name", "Name (form, IDs and letters)"], ["dob", "Date of birth (form and IDs)"], ["addr", "Address (form, IDs, proof of address and whose name is on it)"], ["emp", "Employer (form against the employer letter)"]];
const D1_FIELD_OPTS = D_FIELD_OPTS;
const D1_OCC_OPTS = [["fit", "Fits"], ["nofit_expl", "Does not fit, a document explains it"], ["nofit", "Does not fit, no document explains it"], ["unclear", "Cannot tell yet"]];

DESKS.d1 = {
  id: "d1", prefix: "D1", name: DESK_META.d1.name, shapes: ["clean", "mismatch", "occupation", "hit"], hbMain: "ch1", hbConceal: "ch7", hbConcealRead: [{ sec: "ch7-intro" }],
  tabs: ["profile", "documents", "screening", "risk", "notes"], records: REC1, requests: REQ1,
  tasks: [
    { id: "id", name: "Check ID" },
    { id: "xdoc", name: "Check name and date of birth across documents", needs: ["id"] },
    { id: "addr", name: "Check address", needs: ["id"] },
    { id: "occ", name: "Record occupation and purpose" },
    { id: "exp", name: "Record expected activity", needs: ["occ"] },
    { id: "screen", name: "Screen" },
    { id: "rate", name: "Rate risk", needs: ["xdoc", "addr", "exp", "screen"] },
    { id: "decide", name: "Decide", needs: ["rate"] }
  ],
  decisions: [
    { id: "approve_rdd", label: "Approve at reduced due diligence (low risk only)" },
    { id: "approve_add", label: "Approve at average due diligence" },
    { id: "edd", label: "Refer for EDD" },
    { id: "hold", label: "Hold and request documents (name which)" },
    { id: "decline", label: "Decline and escalate" }
  ],
  factors: [
    { id: "c_type", g: "customer", label: "Customer type" }, { id: "c_occ", g: "customer", label: "Occupation" }, { id: "c_own", g: "customer", label: "Ownership complexity", na: true }, { id: "c_pep", g: "customer", label: "PEP status" },
    { id: "g_res", g: "geo", label: "Country of residence" }, { id: "g_nat", g: "geo", label: "Nationality" }, { id: "g_funds", g: "geo", label: "Where the funds come from" },
    { id: "p_prod", g: "product", label: "Product requested" }, { id: "ch_chan", g: "channel", label: "Delivery channel" }
  ],
  figLabels: { income: "declared monthly income", expected: "expected monthly credits", occFit: "occupation fit", f_name: "name comparison", f_dob: "date of birth comparison", f_addr: "address comparison", f_emp: "employer comparison" },
  makeCase: makeCase1, extraPanel: escPanel,
  findings(c, w) {
    return `<label for="${bid("fig.income")}">Declared monthly income (PHP)</label>${num("fig.income", w)}
<label for="${bid("fig.expected")}">Expected monthly credits (PHP)</label>${num("fig.expected", w)}
<h3>Field comparison</h3>${D1_FIELDS.map(f => `<label for="${bid("fig.f_" + f[0])}">${esc(f[1])}</label>${sel("fig.f_" + f[0], w, D1_FIELD_OPTS, "Not assessed")}`).join("")}
<label for="${bid("fig.occFit")}">Does the declared occupation fit the expected activity?</label>${sel("fig.occFit", w, D1_OCC_OPTS, "Not assessed")}
<p class="small" style="margin-top:10px">Screening: ${c.hits.filter(h => w.hits[h.id] && w.hits[h.id].dec).length} of ${c.hits.length} hits have a disposition${w.screen.run ? "" : " (screening not run yet)"}. Band: ${esc(bandOf(c, w) || "not rated yet")}.</p>`;
  },
  todo(c, w) {
    const t = [], D = this, nd = D.tasks.filter(x => w.tasks[x.id] !== "done").length;
    if (nd) t.push(nd + " task" + (nd === 1 ? "" : "s") + " not marked Done");
    const un = c.docs.filter(d => !(w.docs[d.id] && w.docs[d.id].opened)).length; if (un) t.push(un + " document" + (un === 1 ? "" : "s") + " not opened");
    if (!w.screen.run) t.push("Screening not run");
    if (c.docs.some(d => w.docs[d.id] && w.docs[d.id].opened && !w.docs[d.id].dec)) t.push("A document is open without a decision");
    if (D1_FIELDS.some(f => !w.fig["f_" + f[0]])) t.push("Field comparison not complete");
    if (!w.fig.income || !w.fig.expected) t.push("Income and expected credits not recorded");
    if (!w.fig.occFit) t.push("Occupation fit not assessed");
    if (!allRated(c, w)) t.push("Risk factors not all picked");
    if (!w.dec) t.push("Decision not chosen"); if (!(w.reason || "").trim()) t.push("Reason not typed");
    if (w.dec === "hold" && !D.requests.some(r => w.req[r.id])) t.push("No documents named for the hold");
    escTodo(w, t);
    if (!(w.note || "").trim()) t.push("Case note empty");
    return t;
  },
  evidence(t, c, w) {
    const op = id => !!(w.docs[id] && w.docs[id].opened), dc = id => !!(w.docs[id] && w.docs[id].dec);
    switch (t) {
      case "id": return op("id1") && dc("id1");
      case "xdoc": return c.docs.every(d => op(d.id)) && !!w.fig.f_name && !!w.fig.f_dob;
      case "addr": return op("poa") && dc("poa") && !!w.fig.f_addr;
      case "occ": return !!w.fig.occFit;
      case "exp": return !!w.fig.income && !!w.fig.expected;
      case "screen": return w.screen.run && c.hits.every(h => w.hits[h.id] && w.hits[h.id].dec);
      case "rate": return allRated(c, w);
      case "decide": return !!w.dec && !!(w.reason || "").trim();
    }
    return false;
  },
  judge(c, w) { return judge1(c, w, this); },
  key(c) { return key1(c); }
};

function facWhy(c, id, allowed) {
  if (id === "ch_chan") return `Channel on this case: ${c.cust.channel}. ` + (allowed[0] === "M" ? "A fully digital channel with no video check is a step up in channel risk." : "Face to face and assisted channels are Low here.");
  if (id === "g_nat" || id === "g_res") return COUNTRY_RULE;
  if (id === "c_pep") return allowed[0] === "H" ? "The PEP list entry matches on identifiers, so PEP status is High." : "No confirmed PEP link.";
  if (id === "c_occ" || id === "g_funds") return allowed[0] === "L" ? "Nothing in the file raises this factor." : "The declared income and the expected credits do not fit and no document explains it.";
  return "Nothing in the file raises this factor.";
}
function judge1(c, w, D) {
  const T = c.truth, J = jNew();
  jDocs(J, c, w, T, "ch1-check");
  jFields(J, w, T, D1_FIELDS, D1_FIELD_OPTS, { format: "ch1-example", check: "ch1-check" });
  jFigs(J, w, [["income", "Declared monthly income", T.income], ["expected", "Expected monthly credits", T.expected]], "Record expected activity exactly as the customer declared it. Later review compares the account against this figure.", "ch1-cdd");
  { const exp = T.occFit, got = w.fig.occFit || "", ok = exp === got;
    if (!ok) J.gap("occ", "Occupation against expected activity", decName(D1_OCC_OPTS, exp), got ? decName(D1_OCC_OPTS, got) : "Not assessed", exp === "fit" ? "Income and expected credits are close. Calling a fitting file odd adds work with no reason." : exp === "nofit_expl" ? "The activity is far above the pay, and a document in the file explains it. Name that document." : "The expected credits are far above the declared income and no independent document explains the gap. Never decide on occupation alone, but do not skip the question.", "ch1-cdd");
    else J.ST.push("Occupation fit judged correctly: " + decName(D1_OCC_OPTS, exp) + ".");
    J.rows.push({ field: "Occupation fit", expected: decName(D1_OCC_OPTS, exp), did: got ? decName(D1_OCC_OPTS, got) : "Not assessed", ok }); }
  jHits(J, c, w, T);
  jFactors(J, c, w, T, D, facWhy);
  jOverride(J, c, w);
  /* decision */
  const sel1 = w.dec, dl = id => (D.decisions.find(x => x.id === id) || {}).label, expD = T.dec.map(dl).join(" or ");
  const DWHY = { clear: "The file is clear, or a document in it explains the oddity. Holding or escalating it adds no protection.", verify: "An unresolved mismatch or gap needs a verifying document request, not a guess. Approving it, or declining it without evidence, is wrong.", decline: "The file shows signs of alteration, or a true list match. Compliance acts on it. Analysts escalate and do not tell the customer why.", edd: "A true PEP match changes how hard you look, not what you conclude. It needs enhanced due diligence and senior approval." };
  if (!sel1) J.gap("dec", "Decision", expD, "No decision", DWHY[T.outcome], "ch2-levels");
  else if (T.dec.includes(sel1)) J.ST.push(`Decision matches the key: ${dl(sel1)}.`);
  else if (T.alt.includes(sel1)) J.ST.push(`Decision "${dl(sel1)}" is acceptable. The file already shows signs of alteration, so "${expD}" was the stronger step.`);
  else if (sel1 === "approve_rdd" && !T.rddOk && T.dec.includes("approve_add")) {
    const nl = Object.keys(T.fac).filter(k => !(T.fac[k].length === 1 && T.fac[k][0] === "L")).map(k => (D.factors.find(f => f.id === k) || {}).label);
    J.gap("rdd", "Reduced due diligence rule", "Average due diligence. Reduced is allowed only if every factor is Low and screening is clean.", "Approve at reduced due diligence", `Factor not Low: ${nl.join(", ")}. Use average due diligence.`, "ch2-levels");
  } else J.gap("dec", "Decision", expD, dl(sel1), DWHY[T.outcome], "ch2-levels");
  jReqs(J, w, T, D, sel1 === "hold", "ch1-check");
  jEsc(J, c, w, T);
  jReasonNote(J, w, "ch1-mistakes");
  const tasks = jTasks(J, c, w, D);
  c.docs.forEach(d => { if (!(w.docs[d.id] && w.docs[d.id].opened)) J.N.push(`You never opened the ${d.type}${d.id === "id2" ? " (the second ID)" : ""}${T.docDec[d.id][0] !== "acc" || d.id === "sup" || d.id === "id2" ? ". It holds a record that bears on the decision" : ""}.`); });
  if (!w.screen.run) J.N.push("You never ran screening.");
  if (w.ov.band) J.N.push("You overrode the suggested band. The audit trail records it with the time.");
  return jDone(J, T, { tasks, read: (J.secs.length ? J.secs : ["ch1-check", "ch2-rating", "ch4-compare"]).map(s => ({ sec: s })) });
}
function key1(c) {
  const T = c.truth, D = DESKS.d1, dl = id => (D.decisions.find(x => x.id === id) || {}).label;
  const hl = id => (D.requests.find(r => r.id === id) || {}).label;
  return `<table class="res-t"><tbody>
<tr><th>Decision</th><td>${T.dec.map(dl).join(" or ")}${T.alt.length ? ` (acceptable: ${T.alt.map(dl).join(", ")})` : ""}</td></tr>
${T.req.length ? `<tr><th>Documents to request</th><td>${T.req.map(g => g.map(hl).join(" or ")).join("; and ")}</td></tr>` : ""}
<tr><th>Band</th><td>${T.noRate ? "Not scored (the file is declined and escalated)" : T.band.join(" or ")}</td></tr>
<tr><th>Reduced due diligence allowed</th><td>${T.rddOk ? "Yes" : "No"}</td></tr>
<tr><th>Fields</th><td>${D1_FIELDS.map(f => `${esc(f[1])}: ${esc(decName(D1_FIELD_OPTS, T.f[f[0]]))}. ${esc(T.fw[f[0]])}`).join("<br>")}</td></tr>
<tr><th>Documents</th><td>${c.docs.map(d => `${esc(d.type)}: ${T.docDec[d.id].map(x => decName(DOC_DEC, x)).join(" or ")}. ${esc(T.docWhy[d.id])}`).join("<br>")}</td></tr>
<tr><th>Screening</th><td>${c.hits.length ? c.hits.map(h => `${esc(h.matched)}: ${esc(HITDEC_EXPECT[T.hits[h.id].disp])}. ${esc(hitWhy(c, h, T.hits[h.id]))}`).join("<br>") : "No hits."}</td></tr>
<tr><th>Figures</th><td>Income ${money(T.income)}. Expected credits ${money(T.expected)}. Occupation fit: ${esc(decName(D1_OCC_OPTS, T.occFit))}.</td></tr></tbody></table>`;
}
