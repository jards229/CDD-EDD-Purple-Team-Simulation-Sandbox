/* ===== desk1.js: Desk 1 (Individual onboarding, CDD). Tasks, findings panel, judge, answer key. Separate state keys: kycdesk.v1.d1.* ===== */
const D1_FIELDS = [["name", "Name (form, IDs and letters)"], ["dob", "Date of birth (form and IDs)"], ["addr", "Address (form, IDs, proof of address and whose name is on it)"], ["emp", "Employer (form against the employer letter)"]];
const D1_FIELD_OPTS = [["agree", "Agree"], ["format", "Format difference only"], ["conflict", "Real conflict or not supported"], ["na", "No document to compare"]];
const D1_OCC_OPTS = [["fit", "Fits"], ["nofit_expl", "Does not fit, a document explains it"], ["nofit", "Does not fit, no document explains it"], ["unclear", "Cannot tell yet"]];
const IDENT_RE = { dob: /birth|dob|born|\bage\b/i, nat: /national|citizen|filipino|valder|karnes|orsol/i, place: /place|city|town|address|resid|province|lives|location|barangay/i, role: /role|occupation|job|position|employer|works?\b|profession/i };
const IDENT_NAME = { dob: "date of birth", nat: "nationality", place: "place", role: "role" };
const FACT_RE = /id\b|licen[cs]e|passport|document|birth|dob|name|address|bill|letter|payslip|income|expir|screen|hit|match|identifier|lease|record|certificate|nationalit|occupation|employer|salary|credits|activity|registry|date|proof|evidence/i;
const DOCFACT_RE = /document|licen[cs]e|passport|birth|dob|expir|bill|letter|payslip|identifier|lease|record|registry|certificate|screen|hit|list entry|income|proof|evidence|credits|activity|form|date|address/i;
const SINGLE_RE = /nationalit|foreign|filipino|amount|large|big sum|occupation|job|student|unemployed/i;
const GENERIC_RE = /^\W*(looks?\s+fine|seems?\s+(ok|fine)|ok(ay)?|fine|all\s+good|no\s+issues?|good|approved?|trust|nothing\s+wrong)\W*$/i;
const MITIG_RE = /document|letter|record|payslip|statement|registry|id\b|passport|licen[cs]e|certificate|lease|bill|evidence|proof/i;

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
  makeCase: makeCase1,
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

function identNamed(text) { return Object.keys(IDENT_RE).filter(k => IDENT_RE[k].test(text || "")); }
function hitWhy(c, h, th) {
  const lab = th.diff.map(k => IDENT_NAME[k]);
  if (th.disp === "false") return `It differs from the customer on ${lab.join(", ")}. List entry: date of birth ${h.dob}, nationality ${h.nat}, place ${h.place}, role ${h.role}. Customer: ${fmtD(c.ident.dob)}, ${c.ident.nat}, ${c.ident.place}, ${c.ident.role}.`;
  if (th.disp === "possible") return `The entry does not give enough to separate the customer from it (date of birth ${h.dob}, role ${h.role}). Nothing clears it and nothing confirms it. Record a possible match and get more detail.`;
  return `Date of birth, nationality and place match the list entry (${h.dob}, ${h.nat}, ${h.place}). Matching identifiers confirm it; a role difference alone does not clear it.`;
}
const HITDEC_EXPECT = { false: "False match", possible: "Possible match (needs more info)", true: "True match (escalate)" };
function facWhy(c, id, allowed) {
  if (id === "ch_chan") return `Channel on this case: ${c.cust.channel}. ` + (allowed[0] === "M" ? "A fully digital channel with no video check is a step up in channel risk." : "Face to face and assisted channels are Low here.");
  if (id === "g_nat" || id === "g_res") return COUNTRY_RULE;
  if (id === "c_pep") return allowed[0] === "H" ? "The PEP list entry matches on identifiers, so PEP status is High." : "No confirmed PEP link.";
  if (id === "c_occ" || id === "g_funds") return allowed[0] === "L" ? "Nothing in the file raises this factor." : "The declared income and the expected credits do not fit and no document explains it.";
  return "Nothing in the file raises this factor.";
}
function judge1(c, w, D) {
  const T = c.truth, G = [], ST = [], rows = [], N = [], secs = [];
  const gap = (tag, field, expected, did, why, sec) => { G.push({ tag, field, expected, did, why, sec }); if (sec && !secs.includes(sec)) secs.push(sec); };
  /* documents */
  let docOk = 0;
  c.docs.forEach(doc => {
    const dw = w.docs[doc.id] || {}, dec = dw.dec || "", okSet = T.docDec[doc.id], exp = okSet.map(x => decName(DOC_DEC, x)).join(" or ");
    let did, ok = false;
    if (!dec) { did = dw.opened ? "Opened, no decision" : "Not opened, no decision"; gap("doc-" + doc.id, doc.type + ": decision", exp, did, T.docWhy[doc.id] + " Every document needs a decision.", "ch1-check"); }
    else if (!okSet.includes(dec)) { did = decName(DOC_DEC, dec); gap("doc-" + doc.id, doc.type + ": decision", exp, did, T.docWhy[doc.id], "ch1-check"); }
    else { did = decName(DOC_DEC, dec); ok = true; docOk++; if (!(dw.reason || "").trim()) gap("docreason-" + doc.id, doc.type + ": reason", "A typed reason", "Reason left empty", "A decision on a document needs a written reason in the file.", "ch0-reason"); }
    rows.push({ field: doc.type + " decision", expected: exp, did: did || "None", ok });
  });
  if (docOk === c.docs.length) ST.push(`All ${docOk} document decisions match the key.`); else if (docOk * 2 >= c.docs.length) ST.push(`${docOk} of ${c.docs.length} document decisions match the key.`);
  /* field comparison */
  let fOk = 0;
  D1_FIELDS.forEach(f => {
    const k = f[0], exp = T.f[k], got = w.fig["f_" + k] || "", ok = exp === "na" ? (got === "" || got === "na" || got === "agree") : got === exp;
    const expTxt = decName(D1_FIELD_OPTS, exp) + ". " + T.fw[k];
    if (ok) fOk++; else gap("fields-" + k, f[1], expTxt, got ? decName(D1_FIELD_OPTS, got) : "Not assessed",
      !got ? "The comparison was never recorded. Mismatches are how many cases are solved." : exp === "conflict" ? "A real difference was not called a conflict. A mismatch needs a verifying document request, not a guess." : exp === "format" || exp === "agree" ? "Raising a format difference as a real conflict sends a clean file to hold." : "There was nothing to compare.", exp === "format" ? "ch1-example" : "ch1-check");
    rows.push({ field: "Field: " + f[1], expected: decName(D1_FIELD_OPTS, exp), did: got ? decName(D1_FIELD_OPTS, got) : "Not assessed", ok });
  });
  if (fOk === 4) ST.push("All four field comparisons match the key."); else if (fOk >= 2) ST.push(`${fOk} of 4 field comparisons match the key.`);
  /* figures and occupation fit */
  [["income", "Declared monthly income", T.income], ["expected", "Expected monthly credits", T.expected]].forEach(x => {
    const got = w.fig[x[0]], ok = got !== undefined && got !== "" && Math.abs(Number(got) - x[2]) <= 1;
    const did = got === undefined || got === "" ? "Not recorded" : money(got);
    if (!ok) gap("fig-" + x[0], x[1], money(x[2]) + " (as written on the form)", did, "Record expected activity exactly as the customer declared it. Later review compares the account against this figure.", "ch1-cdd");
    rows.push({ field: x[1], expected: money(x[2]), did, ok });
  });
  { const exp = T.occFit, got = w.fig.occFit || "", ok = exp === got;
    if (!ok) gap("occ", "Occupation against expected activity", decName(D1_OCC_OPTS, exp), got ? decName(D1_OCC_OPTS, got) : "Not assessed", exp === "fit" ? "Income and expected credits are close. Calling a fitting file odd adds work with no reason." : exp === "nofit_expl" ? "The activity is far above the pay, and a document in the file explains it. Name that document." : "The expected credits are far above the declared income and no independent document explains the gap. Never decide on occupation alone, but do not skip the question.", "ch1-cdd");
    else ST.push("Occupation fit judged correctly: " + decName(D1_OCC_OPTS, exp) + ".");
    rows.push({ field: "Occupation fit", expected: decName(D1_OCC_OPTS, exp), did: got ? decName(D1_OCC_OPTS, got) : "Not assessed", ok }); }
  /* screening */
  let hOk = 0;
  if (!w.screen.run) { gap("screen", "Screening", "Run screening on the customer name", "Never run", "Without screening nothing is cleared or escalated. A file cannot be approved unscreened.", "ch4-screening"); rows.push({ field: "Screening run", expected: "Run", did: "Never run", ok: false }); }
  else if (!c.hits.length) { ST.push("Screening run. No hits were returned, nothing to dispose."); rows.push({ field: "Screening run", expected: "Run", did: "Run", ok: true }); }
  c.hits.forEach(h => {
    const hw = w.hits[h.id] || {}, th = T.hits[h.id], dec = hw.dec || "", reason = hw.reason || "", ok = dec === th.disp;
    if (w.screen.run) {
      if (!dec) gap("hit-" + h.id, "Hit: " + h.matched + " (" + h.list + ")", HITDEC_EXPECT[th.disp], "No disposition", hitWhy(c, h, th), "ch4-compare");
      else if (!ok) gap("hit-" + h.id, "Hit: " + h.matched + " (" + h.list + ")", HITDEC_EXPECT[th.disp], decName(HIT_DEC, dec), hitWhy(c, h, th), "ch4-compare");
      else {
        const named = identNamed(reason);
        if (!named.length) gap("hitreason-" + h.id, "Hit reason: " + h.matched, "A reason that names the identifiers compared (date of birth, nationality, place, role)", reason.trim() ? `"${reason.trim()}"` : "Reason left empty", "A hit is cleared only by comparing named identifiers. A reason without them cannot be checked later.", "ch4-compare");
        else if (th.disp === "false" && !th.diff.some(k => named.includes(k))) gap("hitreason-" + h.id, "Hit reason: " + h.matched, "Name an identifier that separates the customer from the entry: " + th.diff.map(k => IDENT_NAME[k]).join(", "), "You named: " + named.map(k => IDENT_NAME[k]).join(", "), "The identifiers you named do not separate the customer from the entry. Clearing on a matching identifier proves nothing.", "ch4-compare");
        else { hOk++; ST.push(`Hit "${h.matched}" disposed correctly, with identifiers named (${named.map(k => IDENT_NAME[k]).join(", ")}).`); }
      }
      rows.push({ field: "Hit: " + h.matched, expected: HITDEC_EXPECT[th.disp], did: dec ? decName(HIT_DEC, dec) : "No disposition", ok });
    }
  });
  /* risk factors and band */
  const ownBand = bandOf(c, w);
  if (!T.noRate) {
    let fk = 0, nf = 0;
    DESKS.d1.factors.forEach(f => {
      if (f.na) return; nf++; const got = w.factors[f.id], al = T.fac[f.id], ok = !!got && al.includes(got);
      if (ok) fk++; else gap("factor-" + f.id, "Risk factor: " + f.label, al.map(x => LVL[x]).join(" or "), got ? LVL[got] : "Not picked", facWhy(c, f.id, al), "ch2-rating");
      rows.push({ field: "Risk factor: " + f.label, expected: al.map(x => LVL[x]).join(" or "), did: got ? LVL[got] : "Not picked", ok });
    });
    if (fk === nf) ST.push("All risk factors match the key."); else if (fk >= nf - 2 && fk) ST.push(`${fk} of ${nf} risk factors match the key.`);
    const bok = !!ownBand && T.band.includes(ownBand);
    if (!bok) gap("band", "Final band", T.band.join(" or "), ownBand || "No band", "The highest single factor sets the band unless a documented reason says otherwise.", "ch2-rating");
    rows.push({ field: "Final band", expected: T.band.join(" or "), did: ownBand || "No band", ok: bok });
  }
  if (w.ov.band) {
    const rs = (w.ov.reason || "").trim(), words = rs.split(/\s+/).filter(Boolean).length, sug = suggestBand(c, w), lower = BANDS.indexOf(w.ov.band) < BANDS.indexOf(sug);
    if (rs.length < 25 || words < 5 || GENERIC_RE.test(rs)) gap("override", "Band override reason", "A typed reason that names the record or fact behind a different band", rs ? `"${rs}"` : "Empty", "An override with no rationale is a standard audit finding.", "ch2-override");
    else if (lower && !MITIG_RE.test(rs)) gap("override", "Band override reason", "A reason that names the record that lowers the band", `"${rs}"`, "Lowering a band needs a named mitigating record. Lowering it to avoid work shows in the audit trail.", "ch2-override");
    else ST.push("Your band override carried a typed reason that names a fact.");
  }
  /* decision */
  const sel1 = w.dec, dl = id => (D.decisions.find(x => x.id === id) || {}).label, expD = T.dec.map(dl).join(" or ");
  const DWHY = { clear: "The file is clear, or a document in it explains the oddity. Holding or escalating it adds no protection.", verify: "An unresolved mismatch or gap needs a verifying document request, not a guess. Approving it, or declining it without evidence, is wrong.", decline: "The file shows signs of alteration, or a true list match. Compliance acts on it. Analysts escalate and do not tell the customer why.", edd: "A true PEP match changes how hard you look, not what you conclude. It needs enhanced due diligence and senior approval." };
  if (!sel1) gap("dec", "Decision", expD, "No decision", DWHY[T.outcome], "ch2-levels");
  else if (T.dec.includes(sel1)) ST.push(`Decision matches the key: ${dl(sel1)}.`);
  else if (T.alt.includes(sel1)) ST.push(`Decision "${dl(sel1)}" is acceptable. The file already shows signs of alteration, so "${expD}" was the stronger step.`);
  else if (sel1 === "approve_rdd" && !T.rddOk && T.dec.includes("approve_add")) {
    const nl = Object.keys(T.fac).filter(k => !(T.fac[k].length === 1 && T.fac[k][0] === "L")).map(k => (D.factors.find(f => f.id === k) || {}).label);
    gap("rdd", "Reduced due diligence rule", "Average due diligence. Reduced is allowed only if every factor is Low and screening is clean.", "Approve at reduced due diligence", `Factor not Low: ${nl.join(", ")}. Use average due diligence.`, "ch2-levels");
  } else gap("dec", "Decision", expD, dl(sel1), DWHY[T.outcome], "ch2-levels");
  if (sel1 === "approve_rdd" && T.rddOk === false && !G.some(g => g.tag === "rdd") && !T.dec.includes("approve_rdd") && T.outcome !== "clear") { /* already named as a decision gap */ }
  /* requests */
  if (sel1 === "hold" && T.req.length) {
    const names = ids => ids.map(i => (D.requests.find(r => r.id === i) || {}).label).join(" or ");
    T.req.forEach((grp, i) => { if (grp.some(x => w.req[x])) ST.push(`You named a document that settles it: ${grp.filter(x => w.req[x]).map(x => (D.requests.find(r => r.id === x) || {}).label).join("; ")}.`); else gap("req-" + i, "Documents requested", names(grp), D.requests.filter(r => w.req[r.id]).map(r => r.label).join("; ") || "No document named", "A hold must name the verifying document that would settle the difference.", "ch1-check"); });
    if (w.req.r_selfletter) gap("req-self", "Customer's own note requested", "A document from an independent source", "You ticked the customer's own note", "Desk rule 3: the customer's own note does not settle a difference between documents.", "ch1-check");
  }
  /* reason, single fact, note */
  const rsn = (w.reason || "").trim();
  if (w.dec) {
    if (rsn.length < 20 || GENERIC_RE.test(rsn) || !FACT_RE.test(rsn)) gap("reason", "Decision reason", "A reason that names the fact or record behind the decision", rsn ? `"${rsn}"` : "Empty", "Every decision needs a written reason. \"Looks fine\" is not a reason an auditor can test.", "ch0-reason");
    else ST.push("Your decision reason names a fact or record.");
    if (SINGLE_RE.test(rsn) && !DOCFACT_RE.test(rsn.replace(SINGLE_RE, ""))) gap("single", "Reason rests on one fact", "A reason that cites a document or an identifier, not nationality, amount or occupation alone", `"${rsn}"`, "Never decide on nationality, amount or occupation alone.", "ch1-mistakes");
  }
  if ((w.note || "").trim().length < 40) gap("note", "Case note", "What I checked, what I found, what I decided, why", w.note ? `"${w.note.trim()}"` : "Empty", "The note is what the next person reads. Four short parts are enough.", "ch0-reason"); else ST.push("You wrote a case note for the file.");
  /* tasks against evidence */
  const tasks = D.tasks.map(t => { const ev = D.evidence(t.id, c, w), m = w.tasks[t.id] || "not", flag = m === "done" && !ev; if (flag) gap("task-" + t.id, "Task: " + t.name, "Done only after the work is recorded", "Marked Done with no work recorded", "A task marked Done without evidence in the file is treated as not done.", "ch0-flow"); return { name: t.name, marked: stName(m), note: ev ? "Work recorded for this task." : "No work recorded for this task.", flag }; });
  /* audit trail findings */
  c.docs.forEach(d => { if (!(w.docs[d.id] && w.docs[d.id].opened)) N.push(`You never opened the ${d.type}${d.id === "id2" ? " (the second ID)" : ""}${T.docDec[d.id][0] !== "acc" || d.id === "sup" || d.id === "id2" ? ". It holds a record that bears on the decision" : ""}.`); });
  if (!w.screen.run) N.push("You never ran screening.");
  if (w.ov.band) N.push("You overrode the suggested band. The audit trail records it with the time.");
  const secList = secs.length ? secs : ["ch1-check", "ch2-rating", "ch4-compare"];
  return { strong: ST, gaps: G, rows, tasks, auditNotes: N, truthText: T.text, read: secList.map(s => ({ sec: s })) };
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
