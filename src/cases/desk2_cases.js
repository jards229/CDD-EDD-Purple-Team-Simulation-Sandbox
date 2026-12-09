/* ===== desk2_cases.js: Desk 2 case skeleton and the ownership engine. Builds the paper file, the true ownership picture and the truth model from a descriptor and STORY2. ===== */
const REQ2 = [
  { id: "r_bod", label: "A signed beneficial ownership declaration that names every person at 20 percent or more and every person who controls the company" },
  { id: "r_hold", label: "The holding company's own shareholder list, certified by its registry" },
  { id: "r_nom", label: "A nominee or trust letter that names the person (or the trustee, settlor and beneficiaries), signed by both sides, with each person's ID" },
  { id: "r_poa", label: "Proof of business address in the company's own name, dated within 3 months" },
  { id: "r_art", label: "Articles of incorporation" },
  { id: "r_share", label: "Proof of how and when the listed owner paid for the shares" },
  { id: "r_selfletter", label: "A signed note from the customer explaining the difference" }
];
const REC2 = [
  { id: "reg", label: "Certificate of registration" }, { id: "art", label: "Articles of incorporation" }, { id: "gis", label: "General information sheet (officers and owners)" },
  { id: "hold1", label: "Holding company shareholder list" }, { id: "bod", label: "Beneficial ownership declaration" }, { id: "agr", label: "Shareholders' agreement, proxy or side letter" },
  { id: "nom", label: "Nominee or trust letter" }, { id: "poa", label: "Proof of business address" }, { id: "form", label: "Application form fields" },
  { id: "screen", label: "Screening result" }, { id: "registry", label: "Company registry record (outside the file)" }
];
const ROWDEFS2 = [["cname", "Company name"], ["addr", "Registered and business address"], ["own", "Shareholders (who holds the shares)"], ["bo", "Beneficial owners (the people behind)"], ["ctrl", "Control by other means"], ["screen", "Screening result"]];
const OWN_BASIS = [["no", "Not a beneficial owner"], ["own", "Beneficial owner: owns 20 percent or more"], ["ctrl", "Beneficial owner: controls by other means"], ["nom", "Holds shares as a nominee for someone else"], ["unk", "Cannot tell yet: a document is needed"]];
const OWN_STATE = [["found", "The owners behind it are shown in a document in the file"], ["missing", "The owners behind it are not shown: a document is needed"]];
const OWN_THRESHOLD = 20;

/* the engine: walk the holding tree and multiply down each chain. nodes = {company id: [[holder id, percent], ...]}. Holder ids: p = person, h = holding company, n = nominee company, t = trust. */
function traceOwn2(nodes, nm, subst) {
  const eff = {}, shown = {}, paths = {}, unres = {};
  (function walk(id, mult, steps, mults) {
    (nodes[id] || []).forEach(h => {
      const hid = h[0], pct = h[1], m = Math.round(mult * pct) / 100, st = steps.concat([nm(hid) + " holds " + pct + " percent of " + (id === "co" ? "the company" : nm(id))]), ml = mults.concat([pct]);
      if (nodes[hid]) return walk(hid, m, st, ml);
      if (hid[0] !== "p") { unres[hid] = (unres[hid] || 0) + m; return; }
      const who = (subst && subst[hid]) || hid;
      shown[hid] = Math.round(((shown[hid] || 0) + m) * 100) / 100; eff[who] = Math.round(((eff[who] || 0) + m) * 100) / 100;
      (paths[who] = paths[who] || []).push(st.join(". ") + "." + (ml.length > 1 ? " " + ml.join(" percent x ") + " percent = " + m + " percent." : "") + (who !== hid ? " " + nm(hid) + " holds these shares as a nominee for " + nm(who) + "." : ""));
    });
  })("co", 100, [], []);
  return { eff, shown, paths, unres };
}
function basisWhy2(b, p, T) {
  const o = T.own, pct = o.pct[p.id];
  if (b === "own") return `${p.name} holds ${pct} percent. The test is 20 percent or more, so this person is a beneficial owner. ${(o.paths[p.id] || [])[0] || ""}`;
  if (b === "ctrl") return `${p.name} holds ${pct} percent, below 20, but controls the company by other means (a right to appoint directors, a proxy, a casting vote or a side letter). Control by other means can make a person a beneficial owner even below 20 percent.`;
  if (b === "nom") return `${p.name} is a nominee. A nominee holds shares for someone else and is not the beneficial owner. The letter names the person behind.`;
  if (b === "unk") return `${p.name} is shown as holding the shares, but the file does not settle who is really behind. The customer's own statement is not independent. A document naming the person is needed.`;
  return `${p.name} holds ${pct} percent and nothing in the file gives control. Below 20 percent with no control means not a beneficial owner.`;
}

function makeCase2(d) {
  const r = rng(d.seed), r2 = rng(d.seed ^ 0x5bd1e995), today = addDays("2027-03-15", d.seed % 60);
  const dt = n => addDays(today, n), num = c => "XX-" + c + "-" + String(ri(r, 100000, 999999));
  const amt = (lo, hi) => { let v = Math.round((lo + r2() * (hi - lo)) / 100) * 100; if (v % 50000 === 0) v += 300; return v; };
  const people = [null], used = {};
  for (let i = 1; i <= 5; i++) { let P, g = 0; do { P = makePerson(r, d.market, false); g++; } while ((used[P.first] || used[P.last]) && g < 40); used[P.first] = used[P.last] = 1; P.id = "p" + i; P.name = P.first + " " + P.mid + " " + P.last; P.role = i === 1 ? "Company president" : "Shareholder"; people.push(P); }
  const word = pick(r2, CO_WORDS), trade = pick(r2, CO_TRADES), coFull = word + " " + trade[0] + " Corporation", coForm = word + " " + trade[0] + " Corp.";
  const hws = HOLD_WORDS.slice().sort(() => r2() - 0.5), foreignH = d.shape === "layered" && d.v === 3;
  const hn = [null, foreignH ? pick(r2, FHOLD_WORDS) + " Holdings Ltd (Valdera)" : hws[0] + " Holdings Inc.", hws[1] + " Holdings Inc."];
  const otherCo = pick(r2, CO_WORDS.filter(x => x !== word)) + " Logistics Corporation";
  const K = { p: people, n: i => people[i].name, h: i => hn[i], nominee: hws[2] + " Trust Services Inc.", trust: hws[3] + " Family Trust" };
  const nm = id => id[0] === "p" ? people[+id[1]].name : id === "h1" ? hn[1] : id === "h2" ? hn[2] : id === "n1" ? K.nominee : id === "t1" ? K.trust : id;
  const X = STORY2[d.shape][d.v](K)[d.risky ? "d" : "h"], nodes = JSON.parse(JSON.stringify(X.nodes)), nom = X.nom || null, noHold = X.noHold || [];
  const regAddr = ri(r, 3, 88) + " " + pick(r2, STREETS) + ", Brgy. " + pick(r2, BARANGAYS) + ", " + pick(r2, CITIES);
  const mk = (id, type, issuer, number, name, issued, address, note, extra, ppl, cps) => ({ id, type, issuer, number, name, dob: null, issued: issued || null, expiry: null, address: address || null, note, extra: extra || [], ppl: ppl || [], cps: cps || [] });
  const isP = id => id[0] === "p", persons = a => Array.from(new Set(a.filter(isP))), corps = a => Array.from(new Set(a.filter(x => !isP(x))));
  const officers = X.officers || [["President", "p1"]].concat(nodes.co.some(h => h[0] === "p2") ? [["Treasurer", "p2"]] : []);
  const signer = people[+officers[0][1][1]], signTxt = signer.name + ", " + officers[0][0];
  const subst = nom && nom.mode === "full" && isP(nom.holder) ? { [nom.holder]: nom.principal } : {};
  const tr = traceOwn2(nodes, nm, subst), trueEff = Object.assign({}, tr.eff);

  /* paper file */
  const regIssued = dt(-ri(r, 1000, 3000)), docs = [];
  docs.push(mk("reg", "Certificate of registration", "Corporate Registry Office (practice)", num("REG"), coFull, regIssued, regAddr, "Seal and signature are clear.", [["Company type", "Domestic stock corporation"], ["Primary purpose", trade[1]]]));
  if (X.art !== false) docs.push(mk("art", "Articles of incorporation", "Corporate Registry Office (practice)", num("AOI"), coFull, regIssued, regAddr, "All pages are present and stamped.", [["Primary purpose", trade[1]], ["Authorised capital", money(Math.round(amt(2000000, 12000000) / 1000) * 1000)]]));
  const gisHolders = nodes.co.map(h => h[0]);
  docs.push(mk("gis", "General information sheet (officers and owners)", "Filed with the Corporate Registry Office (practice)", num("GIS"), coFull, dt(-(X.gisAge || ri(r, 20, 160))), regAddr, "Printing is even. The list is signed by the corporate secretary.",
    officers.map(o => [o[0], nm(o[1])]).concat(nodes.co.map((h, i) => ["Shareholder " + (i + 1), nm(h[0]) + ", " + h[1] + " percent"])), persons(gisHolders.concat(officers.map(o => o[1]))), corps(gisHolders)));
  ["h1", "h2"].forEach((hid, i) => {
    if (!nodes[hid] || noHold.includes(hid)) return;
    const frn = foreignH && hid === "h1";
    docs.push(mk("hold" + (i + 1), "Holding company shareholder list", frn ? "Registry of Valdera (practice), certified copy" : nm(hid), num("HL"), nm(hid), dt(-ri(r, 30, 200)), null, frn ? "Certified true copy from the registry of Valdera. Stamp and signature are clear." : "Signed by the holding company's secretary.",
      nodes[hid].map((h, j) => ["Shareholder " + (j + 1), nm(h[0]) + ", " + h[1] + " percent"]), persons(nodes[hid].map(h => h[0])), corps(nodes[hid].map(h => h[0]))));
  });
  /* persons named anywhere in the paper file */
  let agr = null;
  if (X.agr) {
    const a = X.agr.kind, n1 = nm("p1"), cl = {
      prefs: ["Shareholders' agreement", "Each holder has pre-emption rights on a sale of shares. One vote per share.", [1]],
      appoint: ["Shareholders' agreement", n1 + " may appoint three of the five directors.", [1]],
      casting: ["Shareholders' agreement", n1 + " holds the casting vote at board meetings and a veto over the annual budget.", [1]],
      proxy_expired: ["Voting proxy", nm("p2") + " and " + nm("p3") + " appoint " + n1 + " to vote their shares at one named annual meeting.", [1, 2, 3]],
      proxy: ["Voting proxy", nm("p2") + ", " + nm("p3") + " and " + nm("p4") + " appoint " + n1 + " to vote their shares on all matters until revoked.", [1, 2, 3, 4]],
      veto_limited: ["Shareholders' agreement", n1 + " has a veto over a sale of the whole company. Otherwise one vote per share.", [1]],
      sideletter: ["Side letter", n1 + " may remove any director and name the replacement.", [1]]
    }[a];
    const exp = a === "proxy_expired" ? dt(-ri(r, 400, 440)) : null, valid = a === "proxy_expired" ? fmtD(addDays(exp, 1)) : a === "proxy" ? "Until revoked" : null;
    agr = mk("agr", cl[0], coFull, num("AG"), coFull, a === "proxy_expired" ? exp : dt(-ri(r, 100, 600)), null, "Signed by the parties. Signatures are clear.", [["Key clause", cl[1]]].concat(valid ? [["Valid until", valid]] : []), cl[2].map(i => "p" + i));
    docs.push(agr);
  }
  let nomDoc = null;
  if (nom && !(nom.mode === "none" && !nom.corp)) {
    const holdTxt = nodes.co.filter(h => h[0] === nom.holder).map(h => h[1])[0] + " percent of " + coFull;
    if (nom.mode === "full") nomDoc = mk("nom", "Nominee letter", nm(nom.holder), num("NL"), nm(nom.holder), dt(-ri(r, 20, 200)), null, "Signed by both sides. Signatures are clear.", [["Shares held", holdTxt], ["Held for", nm(nom.principal)], ["Principal's ID number", num("ID")], ["Principal's address", people[+nom.principal[1]].addr], ["Signed by", nm(nom.holder) + " and " + nm(nom.principal)]], [nom.principal].concat(isP(nom.holder) ? [nom.holder] : []), isP(nom.holder) ? [] : [nom.holder]);
    else if (nom.mode === "none") nomDoc = mk("nom", "Nominee letter", nm(nom.holder), num("NL"), nm(nom.holder), dt(-ri(r, 20, 200)), null, "Signed by the nominee only.", [["Shares held", holdTxt], ["Held for", "\"A client\" (not named)"], ["Signed by", nm(nom.holder)]], [], [nom.holder]);
    else nomDoc = mk("nom", "Trust letter", nm("p1"), num("TL"), nm("p1"), dt(-ri(r, 20, 200)), null, "Signed by the shareholder only.", [["Shares held", holdTxt], ["Held for", K.trust], ["Trustee, settlor and beneficiaries", "Not named"], ["Signed by", nm("p1")]], ["p1"], ["t1"]);
    docs.push(nomDoc);
  }
  /* what the declaration says: by default the true owners, worked out from the true picture */
  const persList = Array.from(new Set([].concat.apply([], docs.map(x => x.ppl)))).sort(), corpList = Array.from(new Set([].concat.apply([], docs.map(x => x.cps)))).sort();
  const T = { outcome: X.outcome || "clear" }, own = { persons: [], pct: {}, basis: {}, eff: trueEff, paths: tr.paths, corps: [], bo: [] };
  const ctrl = X.ctrl || [];
  const baseOf = pid => { if (nom && nom.holder === pid) return nom.mode === "full" ? "nom" : "unk"; const e = own.pct[pid]; return e >= OWN_THRESHOLD ? "own" : ctrl.includes(pid) ? "ctrl" : "no"; };
  /* the declaration is itself a document that names people: build the truth first, then the declaration */
  const pre = persList.slice();
  pre.forEach(pid => { own.pct[pid] = nom && nom.holder === pid ? (tr.shown[pid] || 0) : (trueEff[pid] || 0); });
  pre.forEach(pid => { own.basis[pid] = baseOf(pid); });
  Object.keys(trueEff).forEach(pid => { if (!own.pct.hasOwnProperty(pid) && persList.includes(pid)) own.pct[pid] = trueEff[pid]; });
  const truthBO = Object.keys(trueEff).filter(pid => trueEff[pid] >= OWN_THRESHOLD || ctrl.includes(pid)).concat(ctrl.filter(c => !(c in trueEff))).filter((x, i, a) => a.indexOf(x) === i).sort();
  const decl = X.bod || truthBO.filter(pid => !(nom && nom.mode !== "full" && pid === nom.holder)).map(pid => [pid, Math.round((trueEff[pid] || 0))]);
  const bodRows = decl.map((x, i) => ["Declared owner " + (i + 1), nm(x[0]) + ", " + x[1] + " percent"]).concat([["Signed by", signTxt]]).concat(nom && nom.mode === "none" && !nom.corp ? [["Statement", nm(nom.holder) + " holds these shares on behalf of a relative."]] : []);
  const bod = mk("bod", "Beneficial ownership declaration", coFull, num("BO"), coFull, dt(-ri(r, 3, 15)), null, "Signed. Signature is clear.", bodRows, persons(decl.map(x => x[0]).concat([signer.id])), corps(decl.map(x => x[0])));
  docs.push(bod);
  const tp = pick(r, [["Electric bill (business account)", "Dalisay Power Cooperative (practice)", "EB"], ["Water bill (business account)", "Marikit Water District (practice)", "WB"]]);
  docs.push(mk("poa", tp[0], tp[1], num(tp[2]), X.poaOther ? otherCo : coFull, dt(-ri(r, 10, 50)), regAddr, "Scan is clear. The address block is easy to read."));
  /* recompute persons now that the declaration is in the file */
  const persAll = Array.from(new Set([].concat.apply([], docs.map(x => x.ppl)))).sort(), corpAll = Array.from(new Set([].concat.apply([], docs.map(x => x.cps)))).sort();
  persAll.forEach(pid => { if (!(pid in own.pct)) { own.pct[pid] = nom && nom.holder === pid ? (tr.shown[pid] || 0) : (trueEff[pid] || 0); } own.basis[pid] = baseOf(pid); });
  own.persons = persAll.map(pid => ({ id: pid, name: nm(pid) }));
  own.bo = persAll.filter(pid => own.basis[pid] === "own" || own.basis[pid] === "ctrl");
  own.corps = corpAll.map(cid => ({ id: cid, name: nm(cid), state: (cid[0] === "h" && nodes[cid] && !noHold.includes(cid)) || (cid === "n1" && nodes.n1 && nom && nom.mode === "full") ? "found" : "missing" }));
  own.trueBo = truthBO;

  /* form */
  const prod = pick(r, PRODS2), chan = pick(r, CHANS2), cap = Math.round(amt(1000000, 9000000) / 1000) * 1000 + 300, expc = amt(300000, 2500000), funds = trade[2];
  const reg = docs.find(x => x.id === "reg"), poa = docs.find(x => x.id === "poa"), gis = docs.find(x => x.id === "gis");
  const form = [["Company name as written on the form", X.cnameFmt ? coForm : coFull], ["Registration number", reg.number], ["Company type", "Domestic stock corporation"], ["Registered address", regAddr], ["Nature of business", trade[1]], ["Authorised signatory", signTxt], ["Beneficial owners", "See the declaration in the file"], ["Declared paid-up capital", money(cap)], ["Expected monthly credits", money(expc)], ["Main source of funds", funds], ["Purpose of the account", "Operating account for the business"], ["Product requested", prod[0]], ["Channel", chan[0]]];

  /* screening hits: one story hit, or sometimes a weak false match on the president */
  const hits = [], tH = {}, ident = pid => { const P = people[+pid[1]]; return { dob: P.dob, nat: P.natName, place: P.city, role: P.role }; }, ent = P => (P.last + ", " + P.first + " " + P.mid).toUpperCase();
  const mkHit = (pid, h) => {
    const P = people[+pid[1]], dif = h.diff || [], other = pick(r2, CITIES.filter(c => c !== P.city)), shift = k => fmtD((parseInt(P.dob.slice(0, 4), 10) + k) + P.dob.slice(4));
    return { id: "h1", pid, who: P.name, matched: ent(P), list: h.list, strength: h.strength, dob: dif.includes("dob") ? shift(-ri(r2, 12, 27)) : fmtD(P.dob), nat: dif.includes("nat") ? "Orsolian" : P.natName, place: dif.includes("place") ? other : P.city, role: h.role, src: h.src, note: h.note, ident: ident(pid) };
  };
  if (X.hit) { hits.push(mkHit(X.hit.on, X.hit)); tH.h1 = { disp: X.hit.disp, diff: X.hit.diff || [] }; }
  else if (r2() < 0.4) { hits.push(mkHit("p1", { list: "PEP list", strength: "Weak", diff: ["dob", "nat"], role: pick(r2, ["Retired teacher", "Port inspector", "Farm cooperative officer"]), src: "Practice PEP list, entry " + ri(r2, 100, 799), note: "Weak name match only." })); tH.h1 = { disp: "false", diff: ["dob", "nat"] }; }

  /* truth model */
  T.dec = { clear: ["approve_add"], cond: ["approve_cond"], verify: ["hold"], edd: ["edd"], decline: ["decline"] }[T.outcome]; T.alt = [];
  T.esc = T.outcome === "edd" || T.outcome === "decline"; T.rddOk = false; T.noRate = T.outcome === "decline";
  const declSet = decl.map(x => x[0]).sort().join(","), boSet = own.bo.slice().sort().join(",");
  const frm = { cname: X.cnameFmt ? "format" : "agree", addr: X.poaOther ? "conflict" : "agree", bo: declSet === boSet ? "agree" : "conflict", sig: "agree" };
  T.f = Object.assign(frm, X.f || {});
  const names = ids => ids.map(nm).join(", ");
  T.fw = {
    cname: T.f.cname === "format" ? "The same company is written two ways (\"Corp.\" and \"Corporation\"). The registration number is the same." : "The company name and number are the same on the form, the certificate, the articles and the shareholder list.",
    addr: T.f.addr === "conflict" ? "The business bill is in the name of another company. It does not show this company at the address." : "The registered address is on the certificate and the bill is in the company's own name, dated within 3 months.",
    bo: T.f.bo === "agree" ? "The declaration names the same people you traced: " + names(own.bo) + "." : "The declaration names " + (declSet ? names(decl.map(x => x[0])) : "nobody") + ". The people the file shows at 20 percent or more, or in control, are " + (own.bo.length ? names(own.bo) : "not yet clear from the file") + ".",
    sig: "The authorised signatory is an officer on the general information sheet."
  };
  T.docDec = {}; T.docWhy = {};
  const bad = Object.assign({}, X.bad || {});
  if (X.poaOther) bad.poa = "The bill is in the name of another company. Proof of business address must be in the company's own name.";
  if (T.f.bo === "conflict") bad.bod = bad.bod || (nom && nom.mode === "none" && !nom.corp ? "The declaration says the shares are held for someone and names no one. It does not name the real owner." : "The declaration does not match the owners and controllers the file shows.");
  if (nom && nom.mode !== "full" && nomDoc) bad.nom = nom.mode === "trust" ? "The letter names a trust and no person. A trust is not a beneficial owner." : "The letter names no person. It says only \"a client\".";
  docs.forEach(x => { const b = bad[x.id]; T.docDec[x.id] = b ? ["more", "rej"] : ["acc"]; T.docWhy[x.id] = b || "Nothing in this document conflicts with the file or the desk rules."; });
  T.hits = tH; T.req = X.req || [];
  const cr = k => COUNTRY_RISK[k] || "L", worst = "LMH"[Math.max.apply(null, [0].concat(persAll.map(pid => "LMH".indexOf(cr(people[+pid[1]].natCountry)))))];
  T.fac = Object.assign({ c_type: ["L"], c_own: ["L"], c_pep: ["L"], g_res: ["L"], g_nat: [worst], g_funds: ["L"], p_prod: [prod[1]], ch_chan: [chan[1]] }, X.fac || {});
  const lo = Math.max.apply(null, Object.values(T.fac).map(a => Math.min.apply(null, a.map(x => "LMH".indexOf(x))))), hi = Math.max.apply(null, Object.values(T.fac).map(a => Math.max.apply(null, a.map(x => "LMH".indexOf(x)))));
  T.band = BANDS.slice(lo, hi + 1);
  T.cap = cap; T.expected = expc; T.text = X.text; T.own = own; T.flag = !!X.flag; T.mustOpen = docs.map(x => x.id);

  /* concealer rows */
  const decTxt = decl.map(x => nm(x[0]) + ", " + x[1] + " percent").join("; ");
  const boTrue = truthBO.map(pid => nm(pid) + ((trueEff[pid] || 0) >= OWN_THRESHOLD ? " " + trueEff[pid] + " percent" + ((tr.paths[pid] || [""])[0].includes(" x ") ? " (through a holding company)" : (nom && nom.mode === "full" && tr.paths[pid] ? " (behind a nominee)" : "")) : " (controls by other means, " + (trueEff[pid] || 0) + " percent)")).join("; ");
  const paper = {
    cname: "Form: " + form[0][1] + ". Certificate: " + coFull + ". Shareholder list: " + coFull + ".",
    addr: "Certificate: " + regAddr + ". " + poa.type + ": " + poa.address + ", in the name of " + poa.name + ", dated " + fmtD(poa.issued) + ".",
    own: "Shareholder list dated " + fmtD(gis.issued) + ": " + nodes.co.map(h => nm(h[0]) + " " + h[1] + " percent").join("; ") + ".",
    bo: "Declaration: " + decTxt + "." + (nom && nom.mode === "none" && !nom.corp ? " It adds that " + nm(nom.holder) + " holds the shares on behalf of a relative." : ""),
    ctrl: agr ? agr.type + " in the file: " + agr.extra[0][1] : "No agreement or control document in the file.",
    screen: "Screening returned: " + (hits.length ? hits.map(h => h.list + " (" + h.strength + ")").join("; ") : "no hits") + "."
  };
  const trueDef = {
    cname: "Same company. The name agrees everywhere.", addr: "The company operates at the registered address.", own: "The shares are held as listed.", bo: "Beneficial owners: " + (boTrue || "none") + ".",
    ctrl: "Nobody controls the company by other means.", screen: hits.length ? "Any hits belong to other people. There is no true match." : "No hits and no true match."
  };
  const secDef = { cname: "ch3-docs", addr: "ch3-docs", own: "ch3-trace", bo: "ch3-trace", ctrl: "ch3-control", screen: "ch4-compare" };
  const pic = ROWDEFS2.map(rd => { const k = rd[0], g = X.gap && X.gap[k], o = X.odd && X.odd[k];
    return { key: k, type: k, label: rd[1], paper: paper[k], tr: g ? g.t : o ? o.t : trueDef[k], kind: g ? "gap" : o ? "odd" : "match", rec: g ? g.rec : o ? o.rec : [], why: (g || o) ? (g || o).why : "Nothing to expose in this field.", sec: secDef[k] }; });

  return {
    id: d.id, desk: "d2", shape: d.shape, v: d.v, risky: d.risky, level: d.level, today, queue: { due: d.due, age: d.age },
    cust: { name: coFull, caseType: "New business (KYB)", type: "Company", custId: "C-" + String(ri(r, 100000, 999999)), onboard: today, purpose: "Operating account for the business", product: prod[0], channel: chan[0], prior: "None (new customer)", priorCases: 0, reports: 0 },
    form, rules: ["The certificate of registration and the articles must agree on the company name and number.", "The shareholder list must be dated within the last 12 months.", "A beneficial owner is a person (not a company, trust or nominee) who owns 20 percent or more, directly or through other companies, or who controls the company by other means. Multiply down the chain.", "Proof of business address must be in the company's own name and dated within the last 3 months.", "If two documents disagree, ask for a document from an independent source. The customer's own note does not settle it.", "Approve with conditions only when ownership and identity are settled and one named document is still to come. If ownership is not settled, hold instead.", COUNTRY_RULE, ESC_RULE],
    docs, hits, ident: null, screenWho: "the company, its owners and its officers", screenNote: "Only people you have found in documents you opened are screened.", formVals: { cap, expected: expc }, truth: T, pic, own
  };
}
