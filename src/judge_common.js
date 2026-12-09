/* ===== judge_common.js: keyword rules and judge steps that every desk uses. Desks call these from their own judge. Keyword checks only: nothing here reads meaning. ===== */
const IDENT_RE = { dob: /birth|dob|born|\bage\b/i, nat: /national|citizen|filipino|valder|karnes|orsol/i, place: /place|city|town|address|resid|province|lives|location|barangay/i, role: /role|occupation|job|position|employer|works?\b|profession/i };
const IDENT_NAME = { dob: "date of birth", nat: "nationality", place: "place", role: "role" };
const FACT_RE = /id\b|licen[cs]e|passport|document|birth|dob|name|address|bill|letter|payslip|income|expir|screen|hit|match|identifier|lease|record|certificate|nationalit|occupation|employer|salary|credits|activity|registry|date|proof|evidence|owner|share|agreement|declaration|list|holding|nominee|control|proxy|percent/i;
const DOCFACT_RE = /document|licen[cs]e|passport|birth|dob|expir|bill|letter|payslip|identifier|lease|record|registry|certificate|screen|hit|list entry|income|proof|evidence|credits|activity|form|date|address|agreement|declaration|shareholder|list|proxy/i;
const SINGLE_RE = /nationalit|foreign|filipino|amount|large|big sum|occupation|job|student|unemployed/i;
const GENERIC_RE = /^\W*(looks?\s+fine|seems?\s+(ok|fine)|ok(ay)?|fine|all\s+good|no\s+issues?|good|approved?|trust|nothing\s+wrong)\W*$/i;
const MITIG_RE = /document|letter|record|payslip|statement|registry|id\b|passport|licen[cs]e|certificate|lease|bill|evidence|proof/i;
const HITDEC_EXPECT = { false: "False match", possible: "Possible match (needs more info)", true: "True match (escalate)" };
const ESC_RULE = "Desk rule on senior review (invented for this practice desk): send the file to a senior analyst when a list match or a PEP link is confirmed, or when a document looks altered. You recommend. The senior analyst decides. Never tell the customer why.";
const D_FIELD_OPTS = [["agree", "Agree"], ["format", "Format difference only"], ["conflict", "Real conflict or not supported"], ["na", "No document to compare"]];

function identNamed(text) { return Object.keys(IDENT_RE).filter(k => IDENT_RE[k].test(text || "")); }
function hitWhy(c, h, th) {
  const id = h.ident || c.ident, lab = th.diff.map(k => IDENT_NAME[k]);
  if (th.disp === "false") return `It differs from ${h.ident ? "the person" : "the customer"} on ${lab.join(", ")}. List entry: date of birth ${h.dob}, nationality ${h.nat}, place ${h.place}, role ${h.role}. ${h.ident ? "Person on file" : "Customer"}: ${fmtD(id.dob)}, ${id.nat}, ${id.place}, ${id.role}.`;
  if (th.disp === "possible") return `The entry does not give enough to separate the ${h.ident ? "person" : "customer"} from it (date of birth ${h.dob}, role ${h.role}). Nothing clears it and nothing confirms it. Record a possible match and get more detail.`;
  return `Date of birth, nationality and place match the list entry (${h.dob}, ${h.nat}, ${h.place}). Matching identifiers confirm it; a role difference alone does not clear it.`;
}
function jNew() {
  const J = { G: [], ST: [], rows: [], N: [], secs: [], review: "" };
  J.gap = (tag, field, expected, did, why, sec) => { J.G.push({ tag, field, expected, did, why, sec }); if (sec && !J.secs.includes(sec)) J.secs.push(sec); };
  return J;
}
/* documents: one decision and one typed reason per document */
function jDocs(J, c, w, T, sec) {
  let ok = 0;
  c.docs.forEach(doc => {
    const dw = w.docs[doc.id] || {}, dec = dw.dec || "", okSet = T.docDec[doc.id], exp = okSet.map(x => decName(DOC_DEC, x)).join(" or ");
    let did, good = false;
    if (!dec) { did = dw.opened ? "Opened, no decision" : "Not opened, no decision"; J.gap("doc-" + doc.id, doc.type + ": decision", exp, did, T.docWhy[doc.id] + " Every document needs a decision.", sec); }
    else if (!okSet.includes(dec)) { did = decName(DOC_DEC, dec); J.gap("doc-" + doc.id, doc.type + ": decision", exp, did, T.docWhy[doc.id], sec); }
    else { did = decName(DOC_DEC, dec); good = true; ok++; if (!(dw.reason || "").trim()) J.gap("docreason-" + doc.id, doc.type + ": reason", "A typed reason", "Reason left empty", "A decision on a document needs a written reason in the file.", "ch0-reason"); }
    J.rows.push({ field: doc.type + " decision", expected: exp, did: did || "None", ok: good });
  });
  if (ok === c.docs.length) J.ST.push(`All ${ok} document decisions match the key.`); else if (ok * 2 >= c.docs.length) J.ST.push(`${ok} of ${c.docs.length} document decisions match the key.`);
}
/* field comparisons: fields = [[key,label]], opts = options list */
function jFields(J, w, T, fields, opts, secs) {
  let ok = 0;
  fields.forEach(f => {
    const k = f[0], exp = T.f[k], got = w.fig["f_" + k] || "", good = exp === "na" ? (got === "" || got === "na" || got === "agree") : got === exp;
    const expTxt = decName(opts, exp) + ". " + T.fw[k];
    if (good) ok++; else J.gap("fields-" + k, f[1], expTxt, got ? decName(opts, got) : "Not assessed",
      !got ? "The comparison was never recorded. Mismatches are how many cases are solved." : exp === "conflict" ? "A real difference was not called a conflict. A mismatch needs a verifying document request, not a guess." : exp === "format" || exp === "agree" ? "Raising a format difference as a real conflict sends a clean file to hold." : "There was nothing to compare.", exp === "format" ? secs.format : secs.check);
    J.rows.push({ field: "Field: " + f[1], expected: decName(opts, exp), did: got ? decName(opts, got) : "Not assessed", ok: good });
  });
  if (ok === fields.length) J.ST.push(`All ${ok} field comparisons match the key.`); else if (ok >= 2) J.ST.push(`${ok} of ${fields.length} field comparisons match the key.`);
}
/* figures: list = [[key, label, expected]] */
function jFigs(J, w, list, why, sec) {
  list.forEach(x => {
    const got = w.fig[x[0]], ok = got !== undefined && got !== "" && Math.abs(Number(got) - x[2]) <= 1, did = got === undefined || got === "" ? "Not recorded" : money(got);
    if (!ok) J.gap("fig-" + x[0], x[1], money(x[2]) + " (as written on the form)", did, why, sec);
    J.rows.push({ field: x[1], expected: money(x[2]), did, ok });
  });
}
/* screening: vis(h) says whether the learner could have screened the person behind the hit */
function jHits(J, c, w, T, vis, hiddenWhy) {
  if (!w.screen.run) { J.gap("screen", "Screening", "Run screening on the names in the file", "Never run", "Without screening nothing is cleared or escalated. A file cannot be approved unscreened.", "ch4-screening"); J.rows.push({ field: "Screening run", expected: "Run", did: "Never run", ok: false }); }
  else if (!c.hits.length) { J.ST.push("Screening run. No hits were returned, nothing to dispose."); J.rows.push({ field: "Screening run", expected: "Run", did: "Run", ok: true }); }
  c.hits.forEach(h => {
    const hw = w.hits[h.id] || {}, th = T.hits[h.id], dec = hw.dec || "", reason = hw.reason || "", ok = dec === th.disp, lab = "Hit: " + h.matched + " (" + h.list + ")";
    if (!w.screen.run) return;
    if (vis && !vis(h)) { J.gap("hit-" + h.id, lab, HITDEC_EXPECT[th.disp], "Never screened", hiddenWhy, "ch4-compare"); J.rows.push({ field: "Hit: " + h.matched, expected: HITDEC_EXPECT[th.disp], did: "Never screened", ok: false }); return; }
    if (!dec) J.gap("hit-" + h.id, lab, HITDEC_EXPECT[th.disp], "No disposition", hitWhy(c, h, th), "ch4-compare");
    else if (!ok) J.gap("hit-" + h.id, lab, HITDEC_EXPECT[th.disp], decName(HIT_DEC, dec), hitWhy(c, h, th), "ch4-compare");
    else {
      const named = identNamed(reason);
      if (!named.length) J.gap("hitreason-" + h.id, "Hit reason: " + h.matched, "A reason that names the identifiers compared (date of birth, nationality, place, role)", reason.trim() ? `"${reason.trim()}"` : "Reason left empty", "A hit is cleared only by comparing named identifiers. A reason without them cannot be checked later.", "ch4-compare");
      else if (th.disp === "false" && !th.diff.some(k => named.includes(k))) J.gap("hitreason-" + h.id, "Hit reason: " + h.matched, "Name an identifier that separates the " + (h.ident ? "person" : "customer") + " from the entry: " + th.diff.map(k => IDENT_NAME[k]).join(", "), "You named: " + named.map(k => IDENT_NAME[k]).join(", "), "The identifiers you named do not separate the " + (h.ident ? "person" : "customer") + " from the entry. Clearing on a matching identifier proves nothing.", "ch4-compare");
      else J.ST.push(`Hit "${h.matched}" disposed correctly, with identifiers named (${named.map(k => IDENT_NAME[k]).join(", ")}).`);
    }
    J.rows.push({ field: "Hit: " + h.matched, expected: HITDEC_EXPECT[th.disp], did: dec ? decName(HIT_DEC, dec) : "No disposition", ok });
  });
}
/* risk factors and the final band */
function jFactors(J, c, w, T, D, facWhy) {
  const ownBand = bandOf(c, w);
  if (T.noRate) return ownBand;
  let fk = 0, nf = 0;
  D.factors.forEach(f => {
    if (f.na) return; nf++; const got = w.factors[f.id], al = T.fac[f.id], ok = !!got && al.includes(got);
    if (ok) fk++; else J.gap("factor-" + f.id, "Risk factor: " + f.label, al.map(x => LVL[x]).join(" or "), got ? LVL[got] : "Not picked", facWhy(c, f.id, al), "ch2-rating");
    J.rows.push({ field: "Risk factor: " + f.label, expected: al.map(x => LVL[x]).join(" or "), did: got ? LVL[got] : "Not picked", ok });
  });
  if (fk === nf) J.ST.push("All risk factors match the key."); else if (fk >= nf - 2 && fk) J.ST.push(`${fk} of ${nf} risk factors match the key.`);
  const bok = !!ownBand && T.band.includes(ownBand);
  if (!bok) J.gap("band", "Final band", T.band.join(" or "), ownBand || "No band", "The highest single factor sets the band unless a documented reason says otherwise.", "ch2-rating");
  J.rows.push({ field: "Final band", expected: T.band.join(" or "), did: ownBand || "No band", ok: bok });
  return ownBand;
}
function jOverride(J, c, w) {
  if (!w.ov.band) return;
  const rs = (w.ov.reason || "").trim(), words = rs.split(/\s+/).filter(Boolean).length, sug = suggestBand(c, w), lower = BANDS.indexOf(w.ov.band) < BANDS.indexOf(sug);
  if (rs.length < 25 || words < 5 || GENERIC_RE.test(rs)) J.gap("override", "Band override reason", "A typed reason that names the record or fact behind a different band", rs ? `"${rs}"` : "Empty", "An override with no rationale is a standard audit finding.", "ch2-override");
  else if (lower && !MITIG_RE.test(rs)) J.gap("override", "Band override reason", "A reason that names the record that lowers the band", `"${rs}"`, "Lowering a band needs a named mitigating record. Lowering it to avoid work shows in the audit trail.", "ch2-override");
  else J.ST.push("Your band override carried a typed reason that names a fact.");
}
/* documents named for a hold (or for conditions). when = true if the chosen decision needs them */
function jReqs(J, w, T, D, when, sec) {
  if (!when || !T.req.length) return;
  const names = ids => ids.map(i => (D.requests.find(r => r.id === i) || {}).label).join(" or ");
  T.req.forEach((grp, i) => { if (grp.some(x => w.req[x])) J.ST.push(`You named a document that settles it: ${grp.filter(x => w.req[x]).map(x => (D.requests.find(r => r.id === x) || {}).label).join("; ")}.`); else J.gap("req-" + i, "Documents requested", names(grp), D.requests.filter(r => w.req[r.id]).map(r => r.label).join("; ") || "No document named", "A hold must name the verifying document that would settle the difference.", sec); });
  if (w.req.r_selfletter) J.gap("req-self", "Customer's own note requested", "A document from an independent source", "You ticked the customer's own note", "Desk rule: the customer's own note does not settle a difference between documents.", sec);
}
/* senior review step: the analyst recommends, a scripted senior analyst answers */
function jEsc(J, c, w, T, o) {
  o = o || {};
  const exp = !!T.esc, got = w.esc || "", note = (w.escNote || "").trim(), expTxt = exp ? (o.yes || "Send to a senior analyst with your recommendation") : (o.no || "Handle at analyst level");
  const whyExp = o.whyExp || "A confirmed list match, a PEP link or an altered document is not settled by the analyst alone. The analyst recommends and a senior analyst decides.";
  const next = o.next || (T.outcome === "edd" ? "The file moves to the EDD queue for a senior-approved enhanced file." : "The file goes to compliance. Do not tell the customer why.");
  const whyNot = o.whyNot || "Nothing in this file meets the senior review rule. Sending up what you can settle yourself slows the queue and hides the real escalations.";
  const who = o.who || "Senior analyst";
  let noteOk = false;
  if (!got) { J.gap("esc", o.step || "Senior review step", expTxt, "Not chosen", exp ? whyExp : (o.whyNone || "Nothing in this file meets the senior review rule. Choose the step so the file shows you considered it."), "ch0-escalate"); J.review = "No senior review step was chosen, so nothing was sent."; }
  else if (exp && got !== "yes") { J.gap("esc", o.step || "Senior review step", expTxt, o.keptTxt || "Kept at analyst level", whyExp, "ch0-escalate"); J.review = o.noReview || "No senior review took place. This file meets the senior review rule, so a decision at analyst level is not final."; }
  else if (!exp && got === "yes") { J.gap("esc", o.step || "Senior review step", expTxt, o.sentTxt || "Sent to a senior analyst", whyNot, "ch0-escalate"); J.review = who + " (scripted): returned without action. " + (o.returnNot || "Nothing here meets the senior review rule. Settle it at your level."); }
  else J.ST.push(exp ? (o.okYes || "You sent the file for senior review, as the desk rule requires.") : (o.okNo || "You kept the file at analyst level, as the desk rule allows."));
  if (got === "yes") {
    noteOk = note.length >= 30 && !GENERIC_RE.test(note) && FACT_RE.test(note);
    if (!noteOk) { J.gap("escnote", o.noteName || "Handover note to the senior analyst", "A note that names the fact, the record that shows it and your recommendation", note ? `"${note}"` : "Empty", "The senior analyst reads only this note first. A note with no fact and no record gets the file returned.", "ch0-escalate"); if (exp) J.review = who + " (scripted): returned. I cannot act on this note. It does not name the record that shows the problem. Add the fact, the record and your recommendation."; }
    else { J.ST.push("Your handover note names a fact or record."); if (exp) J.review = who + " (scripted): received. Your note names the record. " + (o.agree || "Agreed that the file needs senior action. ") + next; }
  }
}
/* reason, single-fact check and case note */
function jReasonNote(J, w, singleSec) {
  const rsn = (w.reason || "").trim();
  if (w.dec) {
    if (rsn.length < 20 || GENERIC_RE.test(rsn) || !FACT_RE.test(rsn)) J.gap("reason", "Decision reason", "A reason that names the fact or record behind the decision", rsn ? `"${rsn}"` : "Empty", "Every decision needs a written reason. \"Looks fine\" is not a reason an auditor can test.", "ch0-reason");
    else J.ST.push("Your decision reason names a fact or record.");
    if (SINGLE_RE.test(rsn) && !DOCFACT_RE.test(rsn.replace(SINGLE_RE, ""))) J.gap("single", "Reason rests on one fact", "A reason that cites a document or an identifier, not nationality, amount or occupation alone", `"${rsn}"`, "Never decide on nationality, amount or occupation alone.", singleSec);
  }
  if ((w.note || "").trim().length < 40) J.gap("note", "Case note", "What I checked, what I found, what I decided, why", w.note ? `"${w.note.trim()}"` : "Empty", "The note is what the next person reads. Four short parts are enough.", "ch0-reason"); else J.ST.push("You wrote a case note for the file.");
}
/* tasks marked Done against the work the file shows */
function jTasks(J, c, w, D) {
  return D.tasks.map(t => { const ev = D.evidence(t.id, c, w), m = w.tasks[t.id] || "not", flag = m === "done" && !ev; if (flag) J.gap("task-" + t.id, "Task: " + t.name, "Done only after the work is recorded", "Marked Done with no work recorded", "A task marked Done without evidence in the file is treated as not done.", "ch0-flow"); return { name: t.name, marked: stName(m), note: ev ? "Work recorded for this task." : "No work recorded for this task.", flag }; });
}
function escPanel(c, w, o) {
  o = o || {};
  return `<h3>${esc(o.head || "Senior review")}</h3><p class="small">${esc(o.rule || ESC_RULE)}</p>${radios("esc", w, [["no", o.no || "Handle at analyst level"], ["yes", o.yes || "Send to a senior analyst with my recommendation"]])}${w.esc === "yes" ? `<label for="${bid("escNote")}">${esc(o.noteLabel || "Handover note to the senior analyst (type it yourself)")}</label>${ta("escNote", w, o.ph || "What I found, which record shows it, what I recommend", o.rows || 4)}` : ""}`;
}
function escTodo(w, t) { if (!w.esc) t.push("Senior review step not chosen"); else if (w.esc === "yes" && !(w.escNote || "").trim()) t.push("Handover note to the senior analyst not typed"); }
function jDone(J, T, extra) { return Object.assign({ strong: J.ST, gaps: J.G, rows: J.rows, auditNotes: J.N, truthText: T.text, review: J.review }, extra || {}); }
