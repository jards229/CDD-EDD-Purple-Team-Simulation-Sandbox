/* ===== desk1_cases.js: Desk 1 case skeleton. Builds the paper file, the screening hits and the truth model from a descriptor and STORY. ===== */
const IDT1 = [
  { type: "Driver's licence", issuer: "Roadways Licensing Office (practice)", code: "DL", yrs: 5 },
  { type: "Professional licence card", issuer: "Professional Licensing Board (practice)", code: "PL", yrs: 3 }
];
const IDT2 = [
  { type: "Passport", issuer: "Passport Bureau (practice)", code: "PP", yrs: 10, addr: false },
  { type: "Postal identity card", issuer: "Postal Identity Office (practice)", code: "PO", yrs: 3, addr: true }
];
const POAT = [
  { type: "Electric bill", issuer: "Dalisay Power Cooperative (practice)", code: "EB" },
  { type: "Water bill", issuer: "Marikit Water District (practice)", code: "WB" },
  { type: "Barangay certificate of residency", issuer: "Barangay office (practice)", code: "BC" }
];
const PRODS1 = [["Basic savings account", "L"], ["Savings account with debit card", "L"], ["Payroll account", "L"]];
const CHANS1 = [["Branch, face to face", "L"], ["Branch, face to face", "L"], ["Assisted digital (staff help at a kiosk)", "L"], ["Fully digital, no video check", "M"]];
const REQ1 = [
  { id: "r_idnew", label: "A valid, unexpired government ID" },
  { id: "r_id2", label: "A second government ID" },
  { id: "r_psa", label: "Civil registry (birth) record from the issuing registry" },
  { id: "r_poa", label: "Proof of address in the customer's own name, dated within 3 months" },
  { id: "r_income", label: "Income proof: recent payslips, invoices or a tax return" },
  { id: "r_empver", label: "Employer registration papers or direct confirmation from the employer" },
  { id: "r_selfletter", label: "A signed note from the customer explaining the difference" }
];
const REC1 = [
  { id: "id1", label: "Primary ID details" }, { id: "id2", label: "Second ID details" }, { id: "poa", label: "Proof of address" },
  { id: "lt", label: "Employer letter" }, { id: "sup", label: "Supporting document in the file" }, { id: "form", label: "Application form fields" },
  { id: "screen", label: "Screening result" }, { id: "civil", label: "Civil registry record (outside the file)" }
];
const ROWDEFS1 = [["name", "Name"], ["dob", "Date of birth"], ["addr", "Address"], ["idvalid", "ID validity"], ["occ", "Occupation and activity"], ["screen", "Screening result"]];
const pad2 = n => String(n).padStart(2, "0");

function makeCase1(d) {
  const r = rng(d.seed), r2 = rng(d.seed ^ 0x5bd1e995), P = makePerson(r, d.market, false), nf = nameForms(P), pool = P.foreign ? PEOPLE.FOREIGN : PEOPLE.PH;
  const today = addDays("2027-03-15", d.seed % 60), K = { P, nf, today, r, r2, d };
  K.dt = n => addDays(today, n);
  K.amt = (lo, hi) => { let v = Math.round((lo + r2() * (hi - lo)) / 100) * 100; if (v % 50000 === 0) v += 300; return v; };
  K.yr = (dob, n) => { const p = dob.split("-"); return (parseInt(p[0], 10) + n) + "-" + p[1] + "-" + p[2]; };
  K.city2 = pick(r2, (P.foreign ? FCITIES : CITIES).filter(c => c !== P.city));
  K.lord = pick(r2, PEOPLE.PH.first.filter(x => x !== P.first)) + " " + pick(r2, PEOPLE.PH.last.filter(x => x !== P.last && x !== P.mid));
  K.sp = pick(r2, pool.last.filter(x => x !== P.last));
  K.mid2 = pick(r2, pool.mid.filter(x => x !== P.mid));
  K.altLast = pick(r2, pool.last.filter(x => x !== P.last));
  { const s = P.last; let i = Math.floor(s.length / 2); while (i < s.length - 1 && (s[i] === s[i + 1] || s[i] === " " || s[i + 1] === " ")) i++; K.typoLast = i < s.length - 1 ? s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2) : s.slice(0, -1); if (K.typoLast === s) K.typoLast = s + "a"; }
  { const D = P.dobD, M = P.dobM; const sw = D <= 12 && D !== M; K.typoDob = P.dobY + "-" + pad2(sw ? D : M) + "-" + pad2(sw ? M : (D < 28 ? D + 1 : D - 1)); K.altDob = P.dobY + "-" + pad2((M + 2) % 12 + 1) + "-" + pad2(D); }
  const X = STORY[d.shape][d.v](K)[d.risky ? "d" : "h"];
  const num = c => "XX-" + c + "-" + String(ri(r, 100000, 999999));
  const fi = s => P.foreign ? s.replace(/^\w+ /, "Valdera ") : s;
  const mk = (id, type, issuer, number, name, dob, issued, expiry, address, note, extra) => ({ id, type, issuer, number, name, dob: dob || null, issued: issued || null, expiry: expiry || null, address: address || null, note, extra: extra || [] });
  const prod = pick(r, PRODS1), chan = pick(r, CHANS1);
  const inc = X.inc, exp = X.exp != null ? X.exp : inc + K.amt(1500, 3500);
  const employer = X.employer || "Not stated";

  /* paper file */
  const t1 = pick(r, IDT1), iss1 = K.dt(-ri(r, 150, 700));
  const id1 = mk("id1", t1.type, fi(t1.issuer), num(t1.code), nf.id, P.dob, iss1, addDays(iss1, 365 * t1.yrs), P.addr, "Photo is clear. Printing is even.");
  Object.assign(id1, X.id1 || {}); if (id1.issued >= id1.expiry) id1.issued = addDays(id1.expiry, -365 * t1.yrs);
  const docs = [id1];
  if (X.id2) {
    const t2 = pick(r, IDT2), iss2 = K.dt(-ri(r, 300, 900));
    const id2 = mk("id2", t2.type, fi(t2.issuer), num(t2.code), nf.id, P.dob, iss2, addDays(iss2, 365 * t2.yrs), t2.addr ? P.addr : "Not printed on this ID", "Photo is clear. Printing is even.");
    docs.push(Object.assign(id2, X.id2o || {}));
  }
  const tp = pick(r, POAT);
  const poa = mk("poa", tp.type, fi(tp.issuer), num(tp.code), nf.poa, null, K.dt(-ri(r, 10, 50)), null, P.addr, "Scan is clear. The address block is easy to read.");
  docs.push(Object.assign(poa, X.poa || {}));
  if (X.lt) {
    const o = X.lt === true ? {} : X.lt, ex = [["Position", X.occ]];
    if (!o.nopay) ex.push(["Monthly pay", money(inc)]);
    ex.push(["Employed since", fmtD(K.dt(-ri(r, 400, 2500)))]);
    if (o.signer) ex.push(["Signed by", "N. " + o.signer]);
    if (o.address) ex.push(["Company address", o.address]);
    const lt = mk("lt", "Employer letter", o.employer || employer, num("EL"), nf.full, null, K.dt(-ri(r, 8, 40)), null, null, o.note || "Letterhead and signature are clear.", ex);
    docs.push(lt);
  }
  if (X.sup) { const s = X.sup; docs.push(mk(s.id || "sup", s.type, s.issuer, num("SD"), s.name, s.dob, s.issued, s.expiry, s.address, s.note, s.extra)); }
  const formName = (X.formOv && X.formOv.name) || nf.form, formDob = (X.formOv && X.formOv.dob) || P.dob, formAddr = (X.formOv && X.formOv.addr) || P.addr;
  const form = [["Name as written on the form", formName], ["Date of birth", fmtD(formDob)], ["Nationality", P.natName], ["Address", formAddr], ["Occupation", X.occ], ["Employer", employer], ["Declared monthly income", money(inc)], ["Expected monthly credits", money(exp)], ["Main source of funds", X.funds], ["Purpose of the account", X.purpose], ["Product requested", prod[0]], ["Channel", chan[0]]];

  /* screening hits */
  const hits = [], tH = {};
  const dtxt = v => /^\d{4}-/.test(v) ? fmtD(v) : v;
  if (X.hit) { const h = X.hit; hits.push({ id: "h1", matched: h.matched, list: h.list, strength: h.strength, dob: dtxt(h.dob), nat: h.nat, place: h.place, role: h.role, src: h.src, note: h.note }); tH.h1 = { disp: h.disp, diff: h.diff }; }
  else if (r2() < 0.4) {
    const nid = "h1"; hits.push({ id: nid, matched: nf.id, list: "PEP list", strength: "Weak", dob: fmtD(K.yr(P.dob, -ri(r2, 18, 27))), nat: "Orsolian", place: pick(r2, CITIES.filter(c => c !== P.city)), role: pick(r2, ["Retired teacher", "Port inspector", "Farm cooperative officer"]), src: "Practice PEP list, entry " + ri(r2, 100, 799), note: "Weak name match only." });
    tH[nid] = { disp: "false", diff: ["dob", "nat"] };
  }

  /* truth model */
  const outcome = X.outcome || "clear", T = { outcome };
  T.f = Object.assign({ name: "format", dob: "agree", addr: "agree", emp: X.lt ? "agree" : "na" }, X.f || {});
  T.fw = Object.assign({ name: "The same name is written in different styles (order, capitals, an initial). The parts agree.", dob: "The date of birth is the same on every record.", addr: "The address is the same on every record and the proof of address is current and in the customer's name.", emp: X.lt ? "The employer letter agrees with the form." : "There is no employer letter to compare." }, X.fw || {});
  T.docDec = {}; T.docWhy = {};
  docs.forEach(x => { const bad = X.bad && X.bad[x.id]; T.docDec[x.id] = bad ? ["more", "rej"] : ["acc"]; T.docWhy[x.id] = bad || "Nothing in this document conflicts with the file or the desk rules."; });
  T.hits = tH;
  T.occFit = X.occFit || "fit";
  const cr = k => COUNTRY_RISK[k] || "L";
  T.fac = { c_type: ["L"], c_occ: ["L"], c_pep: ["L"], g_res: [cr(P.resCountry)], g_nat: [cr(P.natCountry)], g_funds: [cr(X.fundsCountry || P.resCountry)], p_prod: [prod[1]], ch_chan: [chan[1]] };
  Object.assign(T.fac, X.fac || {});
  T.noRate = outcome === "decline";
  const lo = Math.max.apply(null, Object.values(T.fac).map(a => Math.min.apply(null, a.map(x => "LMH".indexOf(x))))), hi = Math.max.apply(null, Object.values(T.fac).map(a => Math.max.apply(null, a.map(x => "LMH".indexOf(x)))));
  T.band = BANDS.slice(lo, hi + 1);
  const allLow = Object.values(T.fac).every(a => a.length === 1 && a[0] === "L");
  T.rddOk = outcome === "clear" && allLow;
  T.dec = outcome === "clear" ? (T.rddOk ? ["approve_rdd", "approve_add"] : ["approve_add"]) : outcome === "verify" ? ["hold"] : outcome === "edd" ? ["edd"] : ["decline"];
  T.alt = outcome === "decline" && d.shape === "mismatch" ? ["hold"] : [];
  T.esc = outcome === "edd" || outcome === "decline";
  T.req = X.req || [];
  T.income = inc; T.expected = exp; T.text = X.text; T.fundsDoc = X.funds;
  T.mustOpen = docs.map(x => x.id);

  /* concealer rows: same truth, nothing new */
  const paper = {
    name: "Form: " + formName + ". Primary ID: " + id1.name + "." + (docs.find(x => x.id === "id2") ? " Second ID: " + docs.find(x => x.id === "id2").name + "." : "") + (docs.find(x => x.id === "lt") ? " Employer letter: " + nf.full + "." : ""),
    dob: "Form: " + fmtD(formDob) + ". Primary ID: " + fmtD(id1.dob) + "." + (docs.find(x => x.id === "id2") ? " Second ID: " + fmtD(docs.find(x => x.id === "id2").dob) + "." : "") + (X.sup && X.sup.dob ? " Annotated record: " + fmtD(X.sup.dob) + "." : ""),
    addr: "Form: " + formAddr + ". Primary ID: " + id1.address + ". " + poa.type + ": " + poa.address + ", in the name of " + poa.name + ", dated " + fmtD(poa.issued) + "." + (X.sup && X.sup.address ? " Lease: " + X.sup.address + "." : ""),
    idvalid: "Primary ID expires " + fmtD(id1.expiry) + ". Case date " + fmtD(today) + ".",
    occ: "Form: " + X.occ + ", " + employer + ", pay " + money(inc) + ", expects " + money(exp) + " a month." + (X.lt ? " An employer letter is in the file." : "") + (X.sup ? " Support document: " + X.sup.type + "." : ""),
    screen: "Screening returned: " + (hits.length ? hits.map(h => h.list + " (" + h.strength + ")").join("; ") : "no hits") + "."
  };
  const trueDef = {
    name: "Same person. The name is written in different styles only.", dob: "Born on " + fmtD(P.dob) + ". Every record agrees.", addr: "Lives at " + P.addr + ".", idvalid: "The ID is current on the case date.",
    occ: "Works as " + X.occ + ". Income and expected activity fit.", screen: hits.length ? "Any hits belong to other people. There is no true match." : "No hits and no true match."
  };
  const secDef = { name: "ch1-check", dob: "ch1-check", addr: "ch1-check", idvalid: "ch1-check", occ: "ch1-cdd", screen: "ch4-compare" };
  const pic = ROWDEFS1.map(rd => {
    const k = rd[0], g = X.gap && X.gap[k], o = X.odd && X.odd[k];
    return { key: k, type: k, label: rd[1], paper: paper[k], tr: g ? g.t : o ? o.t : trueDef[k], kind: g ? "gap" : o ? "odd" : "match", rec: g ? g.rec : o ? o.rec : [], why: (g || o) ? (g || o).why : "Nothing to expose in this field.", sec: secDef[k] };
  });

  return {
    id: d.id, desk: "d1", shape: d.shape, v: d.v, risky: d.risky, level: d.level, today, queue: { due: d.due, age: d.age },
    cust: { name: nf.full, caseType: "New individual (CDD)", type: "Individual", custId: "C-" + String(ri(r, 100000, 999999)), onboard: today, purpose: X.purpose, product: prod[0], channel: chan[0], prior: "None (new customer)", priorCases: 0, reports: 0 },
    form, rules: ["The ID must be unexpired on the case date.", "Proof of address must be in the customer's own name and dated within the last 3 months.", "If two documents disagree, ask for a document from an independent source. The customer's own note does not settle it.", "Reduced due diligence is allowed only if every risk factor is Low and screening is clean.", COUNTRY_RULE, "Analysts do not freeze or report. They escalate to compliance. Never tell the customer that suspicion is the reason.", ESC_RULE],
    docs, hits, ident: { dob: P.dob, nat: P.natName, place: P.city, role: X.occ }, formVals: { income: inc, expected: exp }, truth: T, pic
  };
}
