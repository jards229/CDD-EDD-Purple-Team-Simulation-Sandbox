/* ===== desk4_cases.js: Desk 4 (periodic and trigger review) case skeleton. Builds the file as last approved, the changes since, the 12 month activity summary and the truth model
   from a descriptor and STORY4. What the activity shows against the file (cmp) is worked out from the summary, never typed into a story. ===== */
const REQ4 = [
  { id: "r_poa", label: "Proof of the new address in the customer's own name, dated within 3 months" },
  { id: "r_role", label: "A registry record or an employer letter for the new role" },
  { id: "r_income", label: "Updated proof of income or business activity" },
  { id: "r_id", label: "A valid, unexpired government ID" },
  { id: "r_selfletter", label: "A signed note from the customer explaining the change" }
];
const REC4 = [
  { id: "act_in", label: "Activity summary: money in by type" }, { id: "act_out", label: "Activity summary: money out by type" }, { id: "act_cp", label: "Activity summary: counterparties by country" },
  { id: "act_cash", label: "Activity summary: cash use" }, { id: "act_large", label: "Activity summary: large items" }, { id: "act_month", label: "Activity summary: credits by month" },
  { id: "chg", label: "A change record on the file" }, { id: "prior", label: "The file as last approved" }, { id: "screen", label: "Screening result" }
];
const CMP_OPTS = [["fit", "Fits the file"], ["higher", "Much higher than the file expects"], ["lower", "Much lower than the file expects"], ["mix", "Different pattern: timing, types or countries"]];
const RATE_OPTS = [["L", "Low"], ["M", "Medium"], ["H", "High"]];
const TRG4 = [["addr", "Address moved to a higher-risk place"], ["role", "New business role"], ["pep", "New link to a PEP"], ["media", "Adverse media on the customer"], ["activity", "Big change in activity"], ["dormant", "Long-dormant account wakes"]];
const CASH_LINE = 0.25, UP_LINE = 1.8, DOWN_LINE = 0.5;
const KCITIES = ["Harth Landing", "Mora Quay"], OCITIES = ["Vask Harbour", "Delmere"];
const D4_SEC = { prior: "ch6-review", act: "ch6-method", cmp: "ch6-method", trig: "ch6-trigger", upd: "ch6-change", dec: "ch6-change" };

function cmpOf4(a, exp, E) {
  const zero = a.months.filter(m => m.n === 0).length, ratio = a.totalIn / 12 / E, cashShare = a.cash.dep / a.totalIn, lim = exp.cash === "Low" ? CASH_LINE : 0.8;
  if (zero >= 6) return "mix"; if (ratio >= UP_LINE) return "higher"; if (ratio <= DOWN_LINE) return "lower"; if (cashShare > lim) return "mix";
  if (a.cp.some(x => !exp.cty.includes(x[0]) && x[1] >= 3)) return "mix";
  if (a.large.some(it => (COUNTRY_RISK[it.country] || "L") === "H" && !it.sup)) return "mix";
  return "fit";
}

function makeCase4(d) {
  const r = rng(d.seed), r2 = rng(d.seed ^ 0x5bd1e995), today = addDays("2027-03-15", d.seed % 60), dt = n => addDays(today, n);
  const P = makePerson(r, d.market, false), nf = nameForms(P); P.name = nf.full;
  let L = makePerson(r, d.market, false), g = 0; while (L.first === P.first && g++ < 40) L = makePerson(r, d.market, false); L.name = L.first + " " + L.mid + " " + L.last;
  const word = pick(r2, CO_WORDS), word2 = pick(r2, CO_WORDS.filter(x => x !== word)), trade = pick(r2, CO_TRADES);
  const K = { n: nf.full, rel: L.name, co: word + " " + trade[0] + " Corporation", co2: word2 + " " + pick(r2, CO_TRADES)[0] + " Corporation" };
  const X = STORY4[d.shape][d.v](K)[d.risky ? "d" : "h"];
  const ph = CITIES.slice(), c1 = pick(r2, ph), c2 = pick(r2, ph.filter(x => x !== c1));
  const place = (tok) => ({ PH1: [c1, "Philippines"], PH2: [c2, "Philippines"], VAL: [pick(r2, FCITIES), "Valdera"], KAR: [pick(r2, KCITIES), "Karnesia"], ORS: [pick(r2, OCITIES), "Orsolia"] })[tok];
  const risk = cn => COUNTRY_RISK[cn] || "L";
  const E = Math.round((90000 + r2() * 130000) / 100) * 100, exp = X.exp, a0 = X.act, ratio = a0.ratio;

  /* the 12 month summary */
  const totalIn = Math.round(E * 12 * ratio / 100) * 100, months = [];
  const mlabel = i => { const s = addDays(today, -30 * (11 - i)).split("-"); return MON[+s[1] - 1] + " " + s[0]; };
  if (a0.kind === "dormant") { const q = Math.round(totalIn / 3 / 100) * 100; for (let i = 0; i < 12; i++) months.push({ m: mlabel(i), n: i < 9 ? 0 : i < 11 ? q : totalIn - 2 * q }); }
  else { let rest = totalIn; for (let i = 0; i < 12; i++) { const n = i === 11 ? rest : Math.round(totalIn / 12 * (0.92 + r2() * 0.16) / 100) * 100; months.push({ m: mlabel(i), n }); rest -= n; } }
  const cashDep = Math.round(totalIn * a0.cash / 100) * 100;
  const bigs = (a0.big || []).map(b => ({ lab: b[0], amt: Math.round(totalIn * b[1] / 100) * 100, country: b[2], sup: !!b[3], dir: b[4] || "in" }));
  const bigIn = bigs.filter(b => b.dir === "in"), bigOut = bigs.filter(b => b.dir === "out");
  const restIn = totalIn - cashDep - bigIn.reduce((s, b) => s + b.amt, 0), main = Math.round(restIn * 0.82 / 100) * 100;
  const inTypes = [[exp.src.split(",")[0] === "Salary" ? "Salary" : "Business sales", main], ["Transfers in from individuals", restIn - main], ["Cash deposits", cashDep]].concat(bigIn.map(b => [b.lab, b.amt])).filter(x => x[1] > 0);
  const totalOut = Math.round(totalIn * 0.92 / 100) * 100, wd = Math.round(totalOut * (a0.cash * 0.4 + 0.03) / 100) * 100, outBig = bigOut.reduce((s, b) => s + b.amt, 0);
  const bills = Math.round(totalOut * 0.3 / 100) * 100, card = Math.round(totalOut * 0.22 / 100) * 100, tind = Math.round(totalOut * 0.15 / 100) * 100;
  const outTypes = [["Bills and rent", bills], ["Card and shop spending", card], ["Transfers out to individuals", tind], ["Cash withdrawals", wd]].concat(bigOut.map(b => [b.lab, b.amt])).concat([["Transfers out to companies", totalOut - bills - card - tind - wd - outBig]]).filter(x => x[1] > 0);
  const reg = [["Salary or sales credit", Math.round(E * 0.7 / 100) * 100, "in", "Philippines", true, "Normal pattern"], ["Rent and bills", Math.round(E * 0.5 / 100) * 100, "out", "Philippines", true, "Normal pattern"]];
  const large = bigs.map((b, i) => ({ date: dt(-ri(r2, 10, 300)), dir: b.dir, what: b.lab, amt: b.amt, country: b.country, sup: b.sup, note: b.sup ? "Document in the file" : "None in the file" }))
    .concat(reg.map(x => ({ date: dt(-ri(r2, 10, 300)), dir: x[2], what: x[0], amt: x[1], country: x[3], sup: true, note: x[5] }))).sort((p, q) => q.amt - p.amt).slice(0, 3);
  const cp = a0.cty.map(x => [x[0], x[1]]);
  const act = { months, inTypes, outTypes, cp, cash: { depN: ri(r2, 3, 40), dep: cashDep, wdN: ri(r2, 5, 60), wd }, large, totalIn, totalOut };
  const avg = Math.round(totalIn / 12), cmp = cmpOf4(act, exp, E), zero = months.filter(m => m.n === 0).length;

  /* changes since the last approval */
  const chgRows = [], chgT = {}, trigs = { addr: false, role: false, pep: false, media: false, activity: false, dormant: false };
  let curCountry = "Philippines", curCity = c1; const oldAddr = (cc) => ri(r, 3, 88) + " " + pick(r2, STREETS) + ", Brgy. " + pick(r2, BARANGAYS) + ", " + cc;
  let oldRole = X.occ, addrNow = null;
  (X.chg || []).forEach(ch => {
    if (ch.k === "addr") {
      const o = place(ch.old), n = place(ch.now);
      const realTrig = "LMH".indexOf(risk(n[1])) > "LMH".indexOf(risk(o[1]));
      curCountry = o[1]; curCity = o[0]; addrNow = { o, n, sup: ch.sup };
      chgT.addr = { real: realTrig, sup: ch.sup }; trigs.addr = realTrig;
      chgRows.push(["Change recorded: address", `From ${o[0]}, ${o[1]} to ${n[0]}, ${n[1]}, recorded ${fmtD(dt(-ri(r2, 20, 90)))}. ${ch.sup ? "Proof in the file: a bill in the customer's name at the new address." : "No document yet: the customer reported it by phone."}`]);
    } else if (ch.k === "role") {
      chgT.role = { real: !!ch.real, sup: ch.sup }; trigs.role = !!ch.real; oldRole = ch.old;
      chgRows.push(["Change recorded: role", `From ${ch.old} to ${ch.now}, recorded ${fmtD(dt(-ri(r2, 20, 90)))}. ${ch.sup ? "Proof in the file: " + (ch.now === "Retired" ? "a letter from the employer" : "a registry record or employer letter") + "." : "No document yet: the customer reported it by phone."}`]);
    } else if (ch.k === "link") {
      chgT.link = { real: false, sup: true };
      chgRows.push(["Change recorded: new linked person", `${K.rel} was added as a joint holder on ${fmtD(dt(-ri(r2, 20, 90)))}. Date of birth ${fmtD(L.dob)}, nationality ${L.natName}, place ${L.city}.`]);
    }
  });
  if (!addrNow) { curCountry = "Philippines"; curCity = c1; }
  /* hits */
  const hits = [], tH = {}, ent = Q_ => (Q_.last + ", " + Q_.first + " " + Q_.mid).toUpperCase();
  if (X.hit) {
    const h = X.hit, Q_ = h.on === "c" ? P : L, dif = h.diff || [], shift = k => fmtD((parseInt(Q_.dob.slice(0, 4), 10) + k) + Q_.dob.slice(4)), role = h.on === "c" ? X.occ : "Joint holder";
    hits.push({ id: "h1", pid: h.on, who: Q_.name, matched: ent(Q_), list: h.list, strength: h.strength, dob: dif.includes("dob") ? shift(-ri(r2, 12, 27)) : fmtD(Q_.dob), nat: dif.includes("nat") ? "Orsolian" : Q_.natName, place: dif.includes("place") ? pick(r2, CITIES.concat(FCITIES).filter(x => x !== Q_.city)) : Q_.city, role: h.role, src: h.src, note: h.note, ident: { dob: Q_.dob, nat: Q_.natName, place: Q_.city, role } });
    tH.h1 = { disp: h.disp, diff: dif };
    if (h.disp === "true") { if (h.on === "l") trigs.pep = true; else trigs.media = true; }
  }
  trigs.activity = ["higher", "lower"].includes(cmp) || (cmp === "mix" && zero < 6); trigs.dormant = zero >= 6;

  /* truth */
  const fac = { c_pep: ["L"], c_role: ["L"], g_res: ["L"], g_flow: ["L"], a_fit: ["L"] };
  const grisk = addrNow && addrNow.sup ? risk(addrNow.n[1]) : risk(curCountry);
  fac.g_res = [grisk]; if (chgT.role && chgT.role.real && chgT.role.sup) fac.c_role = ["M"];
  fac.g_flow = ["LMH"[Math.max.apply(null, cp.map(x => "LMH".indexOf(risk(x[0]))).concat([0]))]];
  fac.a_fit = [cmp === "fit" ? "L" : "M"]; if (trigs.pep || trigs.media) fac.c_pep = ["H"];
  Object.keys(X.fac || {}).forEach(k => { fac[k] = X.fac[k]; });
  const mx = Object.keys(fac).reduce((m, k) => Math.max(m, Math.min.apply(null, fac[k].map(x => "LMH".indexOf(x)))), 0), mxHi = Object.keys(fac).reduce((m, k) => Math.max(m, Math.max.apply(null, fac[k].map(x => "LMH".indexOf(x)))), 0);
  const band = BANDS.slice(mx, mxHi + 1), outcome = X.outcome;
  let prior = band[0] === "Low" ? 0 : band[0] === "Medium" ? 1 : 2;
  if (outcome === "raise") prior = Math.max(0, mx - 1); else if (outcome === "lower") prior = Math.min(2, mxHi + 1); else if (outcome === "edd" || outcome === "txn") prior = Math.max(0, mx - 1); else prior = mx;
  const priorL = "LMH"[prior], priorDate = dt(-ri(r, 330, 700));
  const changes = (X.chg || []).map(ch => ({ key: ch.k, label: ch.k === "addr" ? "Address" : ch.k === "role" ? "Role" : "New linked person" }));
  const T = { outcome, dec: [outcome], alt: [], esc: false, prior: priorL, expected: E, avg, cmp, trigs, chg: chgT, fac, band, req: X.req || [], hits: tH, kw: X.kw || "", text: X.text, mustOpen: [], noRate: false, rddOk: false };

  /* the file as last approved */
  const oldA = curCity + ", " + curCountry, form = [["Customer name", nf.full], ["Customer since", fmtD(dt(-ri(r, 800, 2500)))], ["Date of birth", fmtD(P.dob)], ["Nationality", P.natName], ["Occupation as approved", oldRole], ["Address as approved", oldAddr(oldA)],
    ["Declared purpose", "Personal account"], ["Expected monthly credits", money(E)], ["Expected main source", exp.src], ["Expected cash use", exp.cash], ["Expected counterparty countries", exp.cty.join(" and ")], ["Rating at last approval", LVL[priorL] + ", reviewed " + fmtD(priorDate)], ["PEP link at last approval", "None"]].concat(chgRows);
  const rules = ["A review re-checks identity, ownership, purpose, expected activity and rating. How often is set by each institution's own policy. A common pattern is high risk about every year, medium every two to three years and low every five years or by trigger.", "Compare the file's expected activity with the last 12 months. A gap is a reason to look, not proof. Ask what explains it, then find the document that does.", "Trigger events: an address moved to a higher-risk place, a new business role, a new link to a PEP, adverse media on the customer, a big change in activity, and a long-dormant account that wakes.",
    "In this desk, activity is a big change when money in is 1.8 times the expectation or more, or half of it or less. Cash deposits above 25 percent of credits are high for a customer whose file expects low cash. A change in rating needs a typed reason that names a fact. Do not lower a rating because the customer is polite or quiet.", "A change on the file counts only when a document supports it. Name the document you want. The customer's own note is not evidence.", COUNTRY_RULE];

  /* concealer rows: the file says one thing and the activity summary says another */
  const pctCash = Math.round(cashDep / totalIn * 100), zeroTxt = zero ? `${zero} of 12 months have no credits.` : "Credits arrive in all 12 months.";
  const cpTxt = cp.map(x => x[0] + " " + x[1]).join(", ");
  const rowDefs = [["activity", "Money in against the file", `The file expects about ${money(E)} a month from ${exp.src}.`, `Money in averages ${money(avg)} a month, ${(avg / E).toFixed(1)} times the expectation.`, "ch6-method"],
    ["mix", "Cash use and countries", `The file expects cash use: ${exp.cash}. Countries: ${exp.cty.join(" and ")}.`, `Cash deposits are ${pctCash} percent of credits. Counterparties by country: ${cpTxt}.`, "ch6-method"],
    ["timing", "Pattern across the months", "The file expects steady monthly credits.", zeroTxt, "ch6-method"]];
  if (chgT.addr) rowDefs.push(["addr", "Address", `Address as approved: ${curCity}, ${curCountry}. A change to ${addrNow.n[0]}, ${addrNow.n[1]} is recorded. ${addrNow.sup ? "A bill is in the file." : "No document is in the file."}`, addrNow.sup ? "The customer lives at the new address and the bill shows it." : "No record shows where the customer lives now.", "ch6-trigger"]);
  if (chgT.role) rowDefs.push(["role", "Role", `Role as approved: ${oldRole}. A change is recorded. ${chgT.role.sup ? "A document is in the file." : "No document is in the file."}`, chgT.role.sup ? "The record in the file shows the new role." : "No record shows the new role.", "ch6-trigger"]);
  rowDefs.push(["screen", "Screening result", "Screening returned: " + (hits.length ? hits.map(h => h.list + " (" + h.strength + ")").join("; ") : "no hits") + ".", hits.length ? (tH.h1.disp === "true" ? "The hit is the customer or the new holder." : "The hit is a different person.") : "No hits and no true match.", "ch4-compare"]);
  const pic = rowDefs.map(rd => { const k = rd[0], gx = X.gap && X.gap[k], ox = X.odd && X.odd[k];
    return { key: k, type: k, label: rd[1], paper: rd[2], tr: gx ? gx.t : ox ? ox.t : rd[3], kind: gx ? "gap" : ox ? "odd" : "match", rec: gx ? gx.rec : ox ? ox.rec : [], why: (gx || ox) ? (gx || ox).why : "Nothing to expose in this field.", sec: rd[4] }; });

  return {
    id: d.id, desk: "d4", shape: d.shape, v: d.v, risky: d.risky, level: d.level, today, queue: { due: d.due, age: d.age },
    cust: { name: nf.full, caseType: "Periodic and trigger review", type: "Individual", custId: "C-" + String(ri(r, 100000, 999999)), onboard: dt(-ri(r, 800, 2500)), purpose: "Personal account", product: "Savings and payments account", channel: "Branch, face to face", prior: LVL[priorL] + ", reviewed " + fmtD(priorDate), priorCases: 1, reports: 0 },
    form, rules, docs: [], hits, ident: null, screenWho: "the customer and the people linked to the account", screenNote: "This is the re-screen. New facts since the last approval are included.", act, linked: { name: L.name }, changes, formVals: { expected: E, avg }, truth: T, pic
  };
}
