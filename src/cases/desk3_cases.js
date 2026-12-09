/* ===== desk3_cases.js: Desk 3 (EDD file) case skeleton and evidence engine. Builds the paper file, the claims, the documents and the truth model from a descriptor and STORY3.
   The result of every claim is worked out from its document (name, date, amount, date the money arrived). It is never typed into a story. ===== */
const REQ3 = [
  { id: "r_salary", label: "Recent payslips or bank statements showing salary payments, with an employer letter or tax return" },
  { id: "r_self", label: "Tax return and financial statements for the business, dated within 12 months" },
  { id: "r_prop", label: "Sale contract or title deed, with proof the proceeds arrived" },
  { id: "r_shares", label: "Contract notes or broker statement, with proof the proceeds arrived" },
  { id: "r_inherit", label: "Will or court or estate papers, with proof of receipt" },
  { id: "r_loan", label: "Loan agreement, with a statement showing receipt" },
  { id: "r_gift", label: "Gift letter, the donor's evidence of the donor's own wealth, and proof of receipt" },
  { id: "r_receipt", label: "A bank statement in the customer's name that shows the money arriving before the account opened" },
  { id: "r_cust", label: "A document for this claim in the customer's own name" },
  { id: "r_selfletter", label: "A signed note from the customer explaining the source" }
];
const REC3 = [
  { id: "ev_hold", label: "Evidence document: the name and address printed on it" }, { id: "ev_date", label: "Evidence document: the date it was issued" },
  { id: "ev_amt", label: "Evidence document: the amount it shows" }, { id: "ev_recv", label: "Evidence document: the date the money arrived" },
  { id: "ev_party", label: "A person named on an evidence document" }, { id: "ev_list", label: "The list of documents in the file against the claims on the form" },
  { id: "form", label: "Application form fields" }, { id: "screen", label: "Screening result" }
];
const EV_RES = [["full", "Supports the full amount claimed"], ["part", "Supports only part of the amount"], ["other", "Belongs to someone else"], ["old", "Too old (dated more than 12 months ago)"], ["after", "Shows the money arriving after the account opened"], ["none", "No document in the file supports it"]];
const PEP_OPTS = [["none", "No PEP link"], ["self", "The customer is a PEP"], ["family", "A family member is a PEP"], ["close", "A close associate is a PEP"]];
const TRIG_OPTS = [["pep", "A PEP link"], ["wealth", "Large declared wealth"], ["cash", "A cash-heavy business"], ["none", "None of these"]];
const EDD_LINE = 15000000;
const EV3 = {
  salary: [{ t: "Payslips, last 3 months", p: 1, iss: "Employer payroll office (practice)", code: "PS", lab: "Pay shown over the period covered" }, { t: "Employer letter", p: 0, iss: "Employer (practice)", code: "EL", lab: "Total pay stated" }, { t: "Income tax return", p: 1, iss: "Revenue Office (practice)", code: "TR", lab: "Income reported" }],
  self: [{ t: "Income tax return (business)", p: 1, iss: "Revenue Office (practice)", code: "TB", lab: "Business income reported" }, { t: "Financial statements", p: 1, iss: "Prepared by an accounting firm (practice)", code: "FS", lab: "Net profit shown" }],
  prop: [{ t: "Contract of sale", p: 0, iss: "Notary (practice)", code: "CS", lab: "Sale price" }, { t: "Title deed (transfer)", p: 0, iss: "Registry of Deeds (practice)", code: "TD", lab: "Value on the deed" }],
  shares: [{ t: "Broker statement", p: 1, iss: "Broker (practice)", code: "BS", lab: "Sale proceeds shown" }, { t: "Contract notes", p: 0, iss: "Broker (practice)", code: "CN", lab: "Proceeds shown" }],
  inherit: [{ t: "Estate settlement papers", p: 0, iss: "Court (practice)", code: "ES", lab: "Share inherited" }, { t: "Will (copy)", p: 0, iss: "Notary (practice)", code: "WL", lab: "Bequest" }],
  loan: [{ t: "Loan agreement", p: 0, iss: "Lender (practice)", code: "LA", lab: "Loan amount" }],
  gift: [{ t: "Gift letter", p: 0, iss: "Signed by the donor (practice)", code: "GL", lab: "Gift amount" }]
};
const KIND_REQ = { salary: "r_salary", self: "r_self", prop: "r_prop", shares: "r_shares", inherit: "r_inherit", loan: "r_loan", gift: "r_gift" };
const PRODS3 = [["Premium savings account", "L"], ["Premium current account", "L"], ["Investment account", "L"]];
const OCC_PEP = ["Civil engineer", "Pharmacist", "Accountant", "Architect"];

function makeCase3(d) {
  const r = rng(d.seed), r2 = rng(d.seed ^ 0x5bd1e995), today = addDays("2027-03-15", d.seed % 60), dt = n => addDays(today, n);
  const amt = (lo, hi) => { let v = Math.round((lo + r2() * (hi - lo)) / 100) * 100; if (v % 50000 === 0) v += 300; return v; };
  const num = c => "XX-" + c + "-" + String(ri(r, 100000, 999999));
  const P = makePerson(r, d.market, false), nf = nameForms(P);
  let R = makePerson(r, d.market, false), g = 0; while (R.first === P.first && g++ < 40) R = makePerson(r, d.market, false);
  let O = makePerson(r, d.market, false); g = 0; while ((O.first === P.first || O.first === R.first) && g++ < 40) O = makePerson(r, d.market, false);
  const word = pick(r2, CO_WORDS), trade = pick(r2, CO_TRADES), co = pick(r2, CO_WORDS.filter(x => x !== word)) + " " + trade[0] + " Corporation";
  const K = { n: nf.full, rel: null, o: null, biz: word + " " + trade[0], co };
  const S0 = STORY3[d.shape][d.v](K), X0 = S0[d.risky ? "d" : "h"], relw0 = X0.relw || "relative";
  if (/father|mother|brother/.test(relw0)) R.last = P.last;
  R.name = R.first + " " + R.mid + " " + R.last; O.name = O.first + " " + O.mid + " " + O.last; P.name = nf.full; K.rel = R.name; K.o = O.name;
  const X = STORY3[d.shape][d.v](K)[d.risky ? "d" : "h"], relRole = X.role || "Public official";
  P.occ = X.occ; R.role = relRole; O.role = "Clerk";

  /* claims and the documents that support them */
  const claims = [], docs = [], tcl = {}, reqG = [];
  X.claims.forEach((s, i) => {
    const id = "c" + (i + 1), a = amt(s.lo, s.hi), cl = { id, kind: s.k, text: s.text, amt: a, sof: !!s.sof, docId: null }; claims.push(cl);
    let res = "none", shown = 0, why = "No document in the file supports this claim. The customer's own word is not evidence.";
    if (s.d) {
      const sp = s.d, e = EV3[s.k][sp.t || 0], per = !!e.p, age = sp.age != null ? sp.age : per ? 60 : ri(r, 400, 1500), cov = sp.c || 1, hold = sp.h || "own";
      shown = cov < 1 ? Math.round(a * cov / 100) * 100 : a;
      const recv = sp.r === undefined ? (per ? null : -ri(r, 30, 300)) : sp.r;
      const hname = hold === "rel" ? R.name : hold === "other" ? O.name : hold === "co" ? co : (sp.fmt ? nf.id : nf.full);
      const haddr = hold === "rel" ? R.addr : hold === "other" ? O.addr : hold === "co" ? "Industrial Estate, " + pick(r2, CITIES) : P.addr;
      const extra = [[e.lab, money(shown)], ["Money received on", recv == null ? "Not shown" : fmtD(dt(recv))]];
      if (sp.rel) extra.push(["Other party named", R.name + ", the customer's " + relw0], ["Other party's date of birth", fmtD(R.dob)], ["Other party's place", R.city]);
      const doc = { id: "ev" + (i + 1), type: e.t, issuer: e.iss, number: num(e.code), name: hname, dob: null, issued: dt(-age), expiry: null, address: haddr, note: "Scan is clear. Stamp and signature are clear.", extra, ppl: sp.rel ? ["r"] : [], cps: [], claim: id, shown, recv, age };
      docs.push(doc); cl.docId = doc.id;
      res = hold !== "own" ? "other" : (per && age > 365) ? "old" : (recv != null && recv > 0) ? "after" : cov < 1 ? "part" : "full";
      why = {
        full: `The ${e.t.toLowerCase()} is in the customer's name, within the date rule, shows ${money(shown)} and the money arrived before the account opened. It supports the full claim.`,
        part: `The ${e.t.toLowerCase()} shows ${money(shown)} of the ${money(a)} claimed. It supports only that part. The rest has no evidence.`,
        other: `The ${e.t.toLowerCase()} is in the name of ${hname}, not the customer. A document for someone else does not support the customer's claim.`,
        old: `The ${e.t.toLowerCase()} was issued ${age} days before the case date. Income, profit and balance documents must be dated within 12 months.`,
        after: `The ${e.t.toLowerCase()} shows the money arriving on ${recv == null ? "" : fmtD(dt(recv))}, after the account opened on ${fmtD(today)}. Money that arrives later cannot be the source of the opening deposit.`
      }[res];
    }
    tcl[id] = { res, doc: cl.docId || "none", supported: res === "full" ? a : res === "part" ? shown : 0, why };
    if (res !== "full") { const kr = KIND_REQ[s.k], grp = res === "after" ? ["r_receipt"] : res === "other" ? ["r_cust", kr] : [kr]; if (!reqG.some(x => x.join() === grp.join())) reqG.push(grp); }
  });
  const sofC = claims.find(x => x.sof), deposit = sofC.amt, networth = claims.reduce((s, x) => s + x.amt, 0);

  /* screening */
  const hits = [], tH = {}, ent = Q_ => (Q_.last + ", " + Q_.first + " " + Q_.mid).toUpperCase();
  const mkHit = (on, h) => {
    const Q_ = on === "c" ? P : R, dif = h.diff || [], shift = k => fmtD((parseInt(Q_.dob.slice(0, 4), 10) + k) + Q_.dob.slice(4));
    const role = on === "c" ? P.occ : relRole;
    return { id: "h1", pid: on, who: Q_.name, matched: ent(Q_), list: h.list, strength: h.strength, dob: dif.includes("dob") ? shift(-ri(r2, 12, 27)) : fmtD(Q_.dob), nat: dif.includes("nat") ? "Orsolian" : Q_.natName, place: dif.includes("place") ? pick(r2, CITIES.concat(FCITIES).filter(x => x !== Q_.city)) : Q_.city, role: h.role, src: h.src, note: h.note, ident: { dob: Q_.dob, nat: Q_.natName, place: Q_.city, role } };
  };
  if (X.hit) { hits.push(mkHit(X.hit.on, X.hit)); tH.h1 = { disp: X.hit.disp, diff: X.hit.diff || [] }; }
  else if (r2() < 0.35) { hits.push(mkHit("c", { list: "PEP list", strength: "Weak", diff: ["dob", "nat"], role: pick(r2, ["Retired teacher", "Port inspector", "Farm cooperative officer"]), src: "Practice PEP list, entry " + ri(r2, 100, 799), note: "Weak name match only." })); tH.h1 = { disp: "false", diff: ["dob", "nat"] }; }

  /* truth */
  const outcome = X.outcome || (reqG.length ? "after" : "mon");
  const T = { outcome, dec: [{ mon: "approve_mon", after: "approve_after", refer: "refer", decline: "decline" }[outcome]], alt: [], esc: outcome !== "after", trig: X.trig, pep: X.pep, cl: tcl, req: outcome === "after" ? reqG : [], hits: tH, deposit, networth, text: X.text, mustOpen: docs.map(x => x.id), noRate: true, rddOk: false, relOnForm: !!X.relOnForm };
  const pepTxt = X.declPep ? `Yes. ${R.name}, the customer's ${relw0}, ${relRole}, born ${fmtD(R.dob)}, ${R.city}` : "No";
  const form = [["Customer name", nf.full], ["Date of birth", fmtD(P.dob)], ["Nationality", P.natName], ["Occupation", P.occ], ["Residential address", P.addr], ["Account requested", pick(r, PRODS3)[0]], ["Opening deposit", money(deposit)],
    ["Source of the opening deposit", sofC.text], ["Declared sources of wealth", claims.map(x => x.text + ": " + money(x.amt)).join("; ")], ["Declared total wealth", money(networth)], ["PEP link declared", pepTxt], ["Referred by", "Onboarding team. The reason for referral is not recorded."]];
  const rules = ["Enhanced due diligence (EDD) applies when the customer or a close family member or associate is a PEP, when declared wealth is PHP " + EDD_LINE.toLocaleString("en-US") + " or more, or when the customer runs a cash-heavy business.",
    "Every claim about where the money comes from needs a document. Test each claim four ways: is the document in the customer's own name, is it recent enough, does the amount cover the claim, and did the money arrive before the account opened.",
    "Income, profit and balance documents (payslips, tax returns, statements, financial statements) must be dated within 12 months. Contracts, deeds, wills, loan agreements and gift letters record past events and may be older.",
    "A document that covers only part of a claim supports only that part. Money that arrived after the account opened cannot be the source of the opening deposit.",
    "A PEP link changes how hard you look, not what you conclude. Ask for evidence by name. The customer's own note is not evidence.", D3_ESC_RULE];

  /* concealer rows */
  const pic = [], recFor = { part: ["ev_amt"], other: ["ev_hold"], old: ["ev_date"], after: ["ev_recv"], none: ["ev_list"] };
  const pepGap = X.pep !== "none" && !X.declPep;
  pic.push({ key: "pep", type: "pep", label: "PEP link", paper: X.declPep ? "Form: PEP link declared. " + R.name + ", the customer's " + relw0 + ", " + relRole + "." : "Form: no PEP link declared.",
    tr: X.pep === "none" ? "Nobody connected to the customer is a PEP." : (X.gap && X.gap.pep ? X.gap.pep.t : `${R.name}, the customer's ${relw0}, is a PEP (${relRole}).`), kind: pepGap ? "gap" : "match", rec: pepGap ? (X.gap && X.gap.pep ? X.gap.pep.rec : ["ev_party", "screen"]) : [], why: pepGap ? (X.gap && X.gap.pep ? X.gap.pep.why : "A person named on a document is a PEP. Screening the name shows it.") : "Nothing to expose in this field.", sec: "ch5-pep" });
  claims.forEach(cl => {
    const t = tcl[cl.id], dc = docs.find(x => x.id === cl.docId), gx = X.gap && X.gap[cl.id], ox = X.odd && X.odd[cl.id], gap = t.res !== "full";
    pic.push({ key: cl.id, type: cl.id, label: "Claim " + cl.id.slice(1) + ": " + cl.text, paper: `Form: ${cl.text}, ${money(cl.amt)}${cl.sof ? " (the source of the opening deposit)" : ""}. ` + (dc ? `Document in the file: ${dc.type}, name printed ${dc.name}, issued ${fmtD(dc.issued)}, shows ${money(dc.shown)}, money received ${dc.recv == null ? "not shown" : fmtD(dt(dc.recv))}.` : "No document in the file for this claim."),
      tr: gap ? (gx ? gx.t : t.why) : ox ? ox.t : "The document is in the customer's name, within the date rule, covers the claim and the money arrived before the account opened.", kind: gap ? "gap" : ox ? "odd" : "match", rec: gap ? (gx ? gx.rec : recFor[t.res]) : ox ? ox.rec : [], why: gap ? (gx ? gx.why : t.why) : ox ? ox.why : "Nothing to expose in this field.", sec: "ch5-test" });
  });
  const sg = X.gap && X.gap.screen;
  pic.push({ key: "screen", type: "screen", label: "Screening result", paper: "Screening returned: " + (hits.length ? hits.map(h => h.list + " (" + h.strength + ")").join("; ") : "no hits") + ".", tr: sg ? sg.t : hits.length && X.pep === "none" ? "Any hit belongs to a different person. There is no true match." : hits.length ? "The hit is the PEP link shown above." : "No hits and no true match.", kind: sg ? "gap" : "match", rec: sg ? sg.rec : [], why: sg ? sg.why : "Nothing to expose in this field.", sec: "ch4-compare" });

  return {
    id: d.id, desk: "d3", shape: d.shape, v: d.v, risky: d.risky, level: d.level, today, queue: { due: d.due, age: d.age },
    cust: { name: nf.full, caseType: "EDD file", type: "Individual", custId: "C-" + String(ri(r, 100000, 999999)), onboard: today, purpose: "Personal account with enhanced due diligence", product: form[5][1], channel: "Branch, face to face", prior: "Referred to EDD at onboarding", priorCases: 0, reports: 0 },
    form, rules, docs, hits, ident: null, screenWho: "the customer and every person named in the file", screenNote: "Only people named on the form or in documents you have opened are screened.", claims: claims.map(x => ({ id: x.id, kind: x.kind, text: x.text, amt: x.amt, sof: x.sof, docId: x.docId })), formVals: { deposit, networth }, truth: T, pic, rel: { name: R.name, word: relw0, role: relRole }
  };
}
