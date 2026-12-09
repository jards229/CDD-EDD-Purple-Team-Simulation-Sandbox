"""Case data checks, no clicking: every shape x variant x honest/risky appears, paper matches the truth model, no 'undefined'."""
import json, re
from common import *
CHECK = r"""
(seeds) => {
  const out = {bad: [], seen: {}, n: 0};
  const norm = s => s.toLowerCase().replace(/[^a-z\- ]/g, " ").replace(/-/g, " ").split(/\s+/).filter(x => x.length > 1).map(x => x === "ma" ? "maria" : x);
  const sub = (a, b) => a.every(x => b.includes(x)) || b.every(x => a.includes(x));
  for (const market of ["PH", "PHX"]) for (const seed of seeds) for (const shape of ["clean", "mismatch", "occupation", "hit"]) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const d = {id: "T-1", seed: seed * 7 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: "You", market};
    const c = KYC.DESKS.d1.makeCase(d), T = c.truth, key = shape + v + (risky ? "d" : "h"); out.n++; out.seen[key] = 1;
    const bad = m => out.bad.push(key + " seed " + d.seed + " " + market + ": " + m);
    const txt = JSON.stringify(c); if (/undefined|NaN|null"/.test(txt.replace(/"(dob|issued|expiry|address|number)":null/g, ""))) bad("undefined or NaN in case data");
    const id1 = c.docs.find(x => x.id === "id1"), id2 = c.docs.find(x => x.id === "id2"), poa = c.docs.find(x => x.id === "poa"), lt = c.docs.find(x => x.id === "lt");
    const fdob = c.form.find(r => r[0] === "Date of birth")[1], faddr = c.form.find(r => r[0] === "Address")[1], fname = c.form[0][1];
    const dobSame = fdob === fmtD(id1.dob) && (!id2 || fmtD(id2.dob) === fdob);
    if (T.f.dob === "agree" && !dobSame) bad("dob marked agree but documents differ");
    if (T.f.dob === "conflict" && dobSame) bad("dob marked conflict but documents agree");
    const addrSame = faddr === id1.address && faddr === poa.address, poaOld = dayDiff(poa.issued, c.today) > 92, poaName = !(norm(poa.name).some(t => norm(c.cust.name).includes(t)));
    if (T.f.addr === "agree" && (!addrSame || poaOld || poaName)) bad("addr marked agree but the proof is stale, in another name or the text differs");
    if (T.f.addr === "conflict" && addrSame && !poaOld && !poaName) bad("addr marked conflict but nothing is wrong");
    if ((T.f.emp === "na") !== !lt) bad("employer state does not match presence of the letter");
    const names = [fname, id1.name].concat(id2 ? [id2.name] : []).map(norm); let allSub = true; for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (!sub(names[i], names[j])) allSub = false;
    const hyph = /-/.test(fname);
    if (T.f.name === "format" && !allSub) bad("name marked format but the name parts differ");
    if (T.f.name === "conflict" && allSub && !hyph) bad("name marked conflict but names agree");
    const expired = id1.expiry < c.today;
    if (expired && T.docDec.id1.includes("acc")) bad("expired primary ID would be accepted by the key");
    if (!expired && !T.docDec.id1.includes("acc") && !(T.f.dob === "conflict" || T.f.name === "conflict")) bad("primary ID refused with no reason in the data");
    if (id1.issued >= id1.expiry) bad("ID issued after expiry");
    if (risky && T.outcome === "clear") bad("risky case with a clear outcome");
    if (!risky && T.outcome !== "clear") bad("honest case with outcome " + T.outcome);
    if (T.dec.includes("hold") && !T.req.length) bad("hold expected but no request group");
    if (T.outcome === "verify" && !(Object.values(T.docDec).some(a => !a.includes("acc")) || Object.values(T.hits).some(h => h.disp === "possible") || T.occFit === "nofit")) bad("verify outcome with no unresolved item");
    c.hits.forEach(h => { const th = T.hits[h.id]; if (!th) bad("hit without truth"); else if (th.disp === "false") { const e = {dob: c.hits.length && h.dob === fmtD(c.ident.dob), nat: h.nat === c.ident.nat, place: h.place === c.ident.place, role: h.role === c.ident.role}; th.diff.forEach(k => { if (e[k]) bad("false match lists " + k + " as different but it matches"); }); if (!th.diff.length) bad("false match without a separating identifier"); } else if (th.disp === "true") { if (h.dob !== fmtD(c.ident.dob)) bad("true match with a different date of birth"); } });
    if (c.hits.length !== Object.keys(T.hits).length) bad("hits and hit truth differ");
    c.pic.forEach(r => { if (!r.paper || !r.tr) bad("empty concealer text " + r.key); if (r.kind === "gap" && !r.rec.length) bad("gap without record"); if (r.kind === "gap" && r.paper === r.tr) bad("gap row paper equals truth"); });
    if (T.outcome === "clear" && c.pic.some(r => r.kind === "gap")) bad("clear case with a concealer gap");
    if (T.outcome !== "clear" && !c.pic.some(r => r.kind === "gap")) bad("risky case without a concealer gap");
    if (!risky && v >= 2 && !c.pic.some(r => r.kind === "odd")) bad("hard honest story without an honest oddity");
    if (market === "PHX" && c.cust.name && !/^[A-Z]/.test(c.cust.name)) bad("name format");
  }
  return out;
}
"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = new_page(b)
    pg.evaluate("window.fmtD = " + "fmtD" if False else "0")  # fmtD and dayDiff are script-scoped globals, reachable by name
    res = pg.evaluate(CHECK, list(range(1, 25)))
    assert len(res['seen']) == 32, ('stories seen', len(res['seen']))
    assert not res['bad'], '\n'.join(res['bad'][:30])
    # foreign pool really appears with market PHX
    fx = pg.evaluate("""() => { let f = 0, p = 0; for (let s = 1; s < 60; s++) { const c = KYC.DESKS.d1.makeCase({id:'T',seed:s*13,shape:'clean',v:0,risky:false,level:2,due:1,age:1,assigned:'You',market:'PHX'}); if (/Valdera/.test(c.rules[4]) && c.ident.nat !== 'Filipino') f++; else p++; } return [f, p]; }""")
    assert fx[0] > 3 and fx[1] > 3, fx
    assert not pg.errs, pg.errs
    b.close()
print('consistency ok:', res['n'], 'cases,', len(res['seen']), 'stories, foreign pool', fx)
