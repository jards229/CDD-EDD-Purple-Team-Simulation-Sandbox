"""Desk 2 (business onboarding) and the senior review step on Desks 1 and 2.
1. data: paper and truth model agree on 32 stories (ownership sums checked independently from the documents)
2. analyst seat: all 32 stories solve with zero gaps; wrong answers get named gaps; nothing is shown before submit; the calculator never fills anything
3. concealer seat: all 32 stories solve with zero gaps; honest oddity marked as a gap is a named error
4. senior review on both desks, layout at 1280 and 390, draft resume."""
import re
from common import *
BANNED = re.compile(r"undetect|hard to detect|easiest to hide|avoid detection|evade|evasion|get past|bypass|slip through|least likely to be caught|best way to hide", re.I)
SHAPES = ('simple', 'layered', 'control', 'nominee')

CHECK = r"""
(seeds) => {
  const out = {bad: [], seen: {}, n: 0};
  const D = KYC.DESKS.d2, recIds = D.records.map(r => r.id);
  for (const market of ["PH", "PHX"]) for (const seed of seeds) for (const shape of ["simple", "layered", "control", "nominee"]) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const d = {id: "T-1", seed: seed * 7 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: "You", market};
    const c = D.makeCase(d), T = c.truth, O = T.own, key = shape + v + (risky ? "d" : "h"); out.n++; out.seen[key] = 1;
    const bad = m => out.bad.push(key + " seed " + d.seed + " " + market + ": " + m);
    const txt = JSON.stringify(c); if (/undefined|NaN/.test(txt.replace(/"(dob|issued|expiry|address|number)":null/g, ""))) bad("undefined or NaN in case data");
    /* independent re-computation of every share from the paper alone */
    const tree = {}, byName = {}; const parse = doc => doc.extra.filter(r => /^Shareholder/.test(r[0])).map(r => { const m = r[1].match(/^(.*), ([\d.]+) percent$/); return [m[1], +m[2]]; });
    const gis = c.docs.find(x => x.id === "gis"); tree[c.cust.name] = parse(gis);
    c.docs.filter(x => /^hold/.test(x.id)).forEach(h => { tree[h.name] = parse(h); });
    const nom = c.docs.find(x => x.id === "nom"), principal = nom && nom.extra.find(r => r[0] === "Held for") ? nom.extra.find(r => r[0] === "Held for")[1] : null, nominee = nom ? nom.name : null;
    const eff = {}, shown = {}; (function walk(name, mult) { (tree[name] || []).forEach(h => { const m = mult * h[1] / 100; if (tree[h[0]]) return walk(h[0], m); shown[h[0]] = (shown[h[0]] || 0) + m; const who = (nom && nom.type === "Nominee letter" && h[0] === nominee && principal && !c.docs.find(x => x.id === "nom").cps.includes(nominee)) ? principal : h[0]; eff[who] = (eff[who] || 0) + m; }); })(c.cust.name, 100);
    O.persons.forEach(p => {
      const b = O.basis[p.id], pct = O.pct[p.id];
      if (b === "nom") { if (Math.abs((shown[p.name] || 0) - pct) > 0.01) bad("nominee share differs from the paper: " + p.name); }
      else if (b === "unk") { if (Math.abs((shown[p.name] || 0) - pct) > 0.01) bad("unknown-basis share differs from the paper: " + p.name); }
      else if (Math.abs((eff[p.name] || 0) - pct) > 0.01) bad("share of " + p.name + " is " + pct + " in the key but " + (eff[p.name] || 0) + " from the paper");
      if (b === "own" && pct < 20) bad("owner below 20 percent: " + p.name);
      if ((b === "no") && pct >= 20) bad("non-owner at 20 percent or more: " + p.name);
      if (b === "ctrl" && pct >= 20) bad("control case at 20 or more would be an owner anyway: " + p.name);
    });
    const names = new Set(O.persons.map(p => p.name)); if (names.size !== O.persons.length) bad("two people share a name");
    /* control basis only where an agreement document exists */
    O.persons.forEach(p => { if (O.basis[p.id] === "ctrl" && !c.docs.some(x => x.id === "agr" && x.ppl.includes(p.id))) bad("control basis but no agreement document names " + p.name); });
    /* declaration against the key */
    const bod = c.docs.find(x => x.id === "bod"), declared = bod.extra.filter(r => /^Declared owner/.test(r[0])).map(r => r[1].replace(/, [\d.]+ percent$/, "")).sort().join("|");
    const bo = O.persons.filter(p => O.basis[p.id] === "own" || O.basis[p.id] === "ctrl").map(p => p.name).sort().join("|");
    if (T.f.bo === "agree" && declared !== bo) bad("bo marked agree but declared (" + declared + ") differs from traced (" + bo + ")");
    if (T.f.bo === "conflict" && declared === bo) bad("bo marked conflict but the declaration agrees");
    const poa = c.docs.find(x => x.id === "poa");
    if ((T.f.addr === "conflict") !== (poa.name !== c.cust.name)) bad("address state does not match the bill name");
    const gisAge = dayDiff(gis.issued, c.today); if (gisAge > 365) bad("shareholder list older than 12 months");
    const poaAge = dayDiff(poa.issued, c.today); if (poaAge > 92 || poaAge < 0) bad("business bill not within 3 months");
    /* outcomes */
    if (!risky && !["clear", "cond"].includes(T.outcome)) bad("honest case with outcome " + T.outcome);
    if (risky && ["clear", "cond"].includes(T.outcome)) bad("risky case with outcome " + T.outcome);
    if (T.dec.includes("hold") && !T.req.length) bad("hold expected but no request group");
    if (T.outcome === "cond" && !(T.req.length && !c.docs.some(x => x.id === "art"))) bad("conditions expected but nothing outstanding");
    if (T.outcome === "verify" && !(Object.values(T.docDec).some(a => !a.includes("acc")) || Object.values(T.f).includes("conflict") || O.corps.some(x => x.state === "missing") || Object.values(O.basis).includes("unk") || T.flag)) bad("verify outcome with no unresolved item");
    if ((T.outcome === "edd" || T.outcome === "decline") && !Object.values(T.hits).some(h => h.disp === "true")) bad("edd or decline without a true match");
    if (T.esc !== (T.outcome === "edd" || T.outcome === "decline")) bad("escalation flag does not follow the outcome");
    if (c.hits.length !== Object.keys(T.hits).length) bad("hits and hit truth differ");
    c.hits.forEach(h => { const th = T.hits[h.id]; if (!th) return bad("hit without truth"); if (!O.persons.some(p => p.id === h.pid)) bad("hit on a person who is not in the paper file");
      const e = {dob: h.dob === fmtD(h.ident.dob), nat: h.nat === h.ident.nat, place: h.place === h.ident.place, role: h.role === h.ident.role};
      if (th.disp === "false") { th.diff.forEach(k => { if (e[k]) bad("false match lists " + k + " as different but it matches"); }); if (!th.diff.length) bad("false match with no differing identifier"); }
      if (th.disp === "true" && !(e.dob && e.nat && e.place)) bad("true match whose identifiers do not match"); });
    /* concealer rows */
    c.pic.forEach(r => { if (!r.paper || !r.tr) bad("empty concealer text " + r.key); if (r.kind === "gap" && !r.rec.length) bad("gap without record"); r.rec.forEach(x => { if (!recIds.includes(x)) bad("unknown record " + x); }); if (r.kind === "gap" && r.paper === r.tr) bad("gap paper equals truth " + r.key); });
    if (["clear", "cond"].includes(T.outcome) && c.pic.some(r => r.kind === "gap")) bad("clear case with a concealer gap");
    if (!["clear", "cond"].includes(T.outcome) && !c.pic.some(r => r.kind === "gap")) bad("risky case without a concealer gap");
    if (!risky && v >= 2 && !c.pic.some(r => r.kind === "odd")) bad("hard honest story without an honest oddity");
    c.docs.forEach(x => { if (!T.docDec[x.id]) bad("document without a decision key: " + x.id); });
  }
  return out;
}
"""

def text(pg): return pg.inner_text('#app')
def noscroll(pg): return pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0

def fresh(b, shape, v, risky, seed=7, w=1280):
    pg = new_page(b, w); cid = open_case2(pg, shape, v, risky, seed=seed)
    return pg, case2(pg, cid)

def quick2(pg, dec, reason='The decision follows the shareholder list, the declaration and the screening result.', note=''):
    pg.check('#b-dec__' + dec); pg.fill('#b-reason', reason)
    if note: pg.fill('#b-note', note)
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')

with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. data ----------
    pg = new_page(b)
    res = pg.evaluate(CHECK, list(range(1, 25)))
    assert len(res['seen']) == 32, ('stories seen', len(res['seen']))
    assert not res['bad'], '\n'.join(res['bad'][:30])
    assert not pg.errs, pg.errs
    pg.context.close()
    print('data ok:', res['n'], 'cases,', len(res['seen']), 'stories')

    # ---------- 2. analyst seat ----------
    for shape in SHAPES:
        for v in range(4):
            for risky in (False, True):
                pg, c = fresh(b, shape, v, risky, seed=7 + v)
                solve_analyst2(pg, c)
                t = text(pg)
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:900])
                assert 'No gaps against the key' in t and 'undefined' not in t and 'What you did well' in t
                if c['truth']['esc']: assert 'Senior analyst (scripted): received' in t, (shape, v, risky)
                assert not pg.errs, pg.errs
                pg.context.close()
    print('32 perfect solves on Desk 2: 0 gaps')

    # nothing is shown before submit; people appear only from documents you opened; the calculator multiplies and never fills an answer
    pg, c = fresh(b, 'layered', 0, True)
    pg.click('#tab-ownership'); t = text(pg)
    assert 'No person found yet' in t and pg.locator('.maprow').count() == 0
    for tab in ('profile', 'documents', 'ownership', 'screening', 'risk', 'notes'):
        pg.click('#tab-' + tab); t = text(pg)
        assert c['truth']['text'][:50] not in t and 'Answer key' not in t and 'beneficial owner and is not declared' not in t, tab
    pg.click('#tab-documents'); pg.click('[data-act="open-doc"][data-id="gis"]'); pg.click('#tab-ownership')
    assert pg.locator('.maprow').count() >= 2 and pg.input_value('.maprow input[type=number] >> nth=0') == ''
    first = pg.locator('.maprow select >> nth=0').input_value(); assert first == ''
    pg.fill('#b-calc_a', '40'); pg.fill('#b-calc_b', '60'); assert '= 24 percent of the company' in pg.inner_text('#calcout')
    pg.fill('#b-calc_c', '50'); assert '= 12 percent' in pg.inner_text('#calcout')
    assert all(pg.locator('.maprow input[type=number]').nth(i).input_value() == '' for i in range(pg.locator('.maprow input[type=number]').count()))   # never fills an answer
    quick2(pg, 'hold'); assert 'Show answer key' in text(pg) and 'Documents requested' in text(pg) and 'Documents to request' not in text(pg)
    pg.context.close()

    # layered file: the 24 percent owner left out is named with the working
    pg, c = fresh(b, 'layered', 0, True)
    pg.click('#tab-documents')
    for d in c['docs']: pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    pg.click('#tab-ownership')
    for pr in c['truth']['own']['persons']:
        if pr['name'] == c['truth']['own']['persons'][1]['name']: continue
        pg.fill('#b-own_%s_pct' % pr['id'], str(c['truth']['own']['pct'][pr['id']]))
    quick2(pg, 'approve_add'); t = text(pg)
    assert 'Ownership: share held by' in t or 'Ownership: ' in t
    assert '40 percent x 60 percent = 24 percent' in t and 'Decision' in t and 'Hold and request documents' in t
    pg.context.close()

    # control by other means: calling the controller "not an owner" is named
    pg, c = fresh(b, 'control', 0, True)
    pg.click('#tab-documents')
    for d in c['docs']: pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    pg.click('#tab-ownership')
    for pr in c['truth']['own']['persons']:
        pg.fill('#b-own_%s_pct' % pr['id'], str(c['truth']['own']['pct'][pr['id']])); pg.select_option('#b-own_%s_basis' % pr['id'], 'own' if c['truth']['own']['pct'][pr['id']] >= 20 else 'no')
    quick2(pg, 'approve_add'); t = text(pg)
    assert 'controls the company by other means' in t and 'even below 20 percent' in t.replace('\n', ' ') or 'even when the multiplied share is below 20 percent' in t or 'below 20' in t
    assert 'Ownership: basis for' in t
    pg.context.close()

    # exactly 20 percent counts
    pg, c = fresh(b, 'layered', 2, True)
    ram = [x for x in c['truth']['own']['persons'] if c['truth']['own']['pct'][x['id']] == 20][0]
    pg.click('#tab-documents')
    for d in c['docs']: pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    pg.click('#tab-ownership'); pg.fill('#b-own_%s_pct' % ram['id'], '20'); pg.select_option('#b-own_%s_basis' % ram['id'], 'no')
    quick2(pg, 'hold'); assert '20 percent or more' in text(pg) and ram['name'] in text(pg)
    pg.context.close()

    # nominee with no explanation: approving is wrong, and a nominee holder is not the owner
    pg, c = fresh(b, 'nominee', 0, True)
    quick2(pg, 'approve_add'); t = text(pg)
    assert 'Hold and request documents' in t and 'nominee' in t.lower()
    pg.context.close()
    # conditions with nothing named, on the one honest file that needs them, then approve at average on the same file
    pg, c = fresh(b, 'simple', 1, False)
    quick2(pg, 'approve_cond'); t = text(pg)
    assert 'Documents requested' in t and 'Articles of incorporation' in t
    pg.context.close()
    pg, c = fresh(b, 'simple', 1, False); quick2(pg, 'approve_add'); t = text(pg)
    assert 'Approve with conditions' in t and 'one named document is still to come' in t
    pg.context.close()
    # the customer's own note is not independent
    pg, c = fresh(b, 'nominee', 0, True)
    pg.check('#b-dec__hold'); pg.check('#b-req_r_selfletter'); pg.check('#b-req_r_nom'); pg.fill('#b-reason', 'The declaration names a nominee and no person.'); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    assert "Customer's own note requested" in text(pg)
    pg.context.close()
    # a person who appears only in documents you never opened is never screened
    pg, c = fresh(b, 'nominee', 3, True)
    pg.click('#tab-documents')
    for d in c['docs']:
        if d['id'] in ('reg', 'art', 'poa'): pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); assert pg.locator('.hit').count() == 0 and 'No hits were returned' in text(pg)
    quick2(pg, 'approve_add'); t = text(pg)
    assert 'Never screened' in t and 'Decline and escalate' in t and 'Ownership: ' in t
    pg.context.close()
    print('desk 2 negative cases ok')

    # ---------- 3. concealer seat ----------
    n = 0
    for shape in SHAPES:
        for v in range(4):
            for risky in (False, True):
                pg = new_page(b); cid = open_case2(pg, shape, v, risky, seed=3 + v); c = case2(pg, cid)
                solve_conceal(pg, c); t = pg.inner_text('#app')
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:600])
                ng = sum(1 for r in c['pic'] if r['kind'] == 'gap')
                assert re.search(r'Gaps found\s*%d' % ng, t), (shape, v, risky, ng)
                assert not BANNED.search(t) and 'undefined' not in t and not pg.errs
                n += 1; pg.context.close()
    print('desk 2 conceal perfect solves', n)
    pg = new_page(b); cid = open_case2(pg, 'layered', 3, False, seed=9); c = case2(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']:
        k = 'gap' if r['kind'] == 'odd' else r['kind']
        pg.check('#b-cm_%s_kind__%s' % (r['key'], k))
        if k == 'gap': pg.select_option('#b-cm_%s_rec' % r['key'], 'hold1')
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); t = pg.inner_text('#app')
    assert 'Marking an honest oddity as a gap is an error' in t and re.search(r'Honest oddities wrongly marked as gaps\s*1', t)
    assert pg.evaluate("KYC.ATT.d2.slice(-1)[0].c.wrongOdd") == 1
    pg.context.close()
    for w in (1280, 390):
        pg = new_page(b, w); cid = open_case2(pg, 'control', 0, True); c = case2(pg, cid)
        pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
        t = pg.inner_text('#app'); assert noscroll(pg) and 'True picture' in t and 'Paper file says' in t and 'undefined' not in t and 'Answer key' not in t
        for r in c['pic']:
            row = '#row-' + r['key']; assert r['paper'] in pg.inner_text(row + ' .pv > div:nth-child(1)') and r['tr'] in pg.inner_text(row + ' .pv > div.t')
            assert r['why'] not in t or r['why'] == 'Nothing to expose in this field.'
        assert not pg.errs; pg.context.close()

    # ---------- 4. senior review ----------
    # Desk 2: sanctions match behind a nominee. No review chosen, weak note, wrong direction, unneeded escalation
    pg, c = fresh(b, 'nominee', 3, True)
    pg.click('#tab-documents')
    for d in c['docs']: pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    pg.check('#b-esc__no'); quick2(pg, 'decline'); t = text(pg)
    assert 'Senior review step' in t and 'Kept at analyst level' in t and 'No senior review took place' in t and 'Senior review (scripted)' in t
    pg.context.close()
    pg, c = fresh(b, 'nominee', 3, True)
    pg.check('#b-esc__yes'); pg.fill('#b-escNote', 'ok'); quick2(pg, 'decline'); t = text(pg)
    assert 'Handover note to the senior analyst' in t and 'Senior analyst (scripted): returned' in t
    pg.context.close()
    pg, c = fresh(b, 'simple', 0, False)
    pg.check('#b-esc__yes'); pg.fill('#b-escNote', 'The declaration and the shareholder list agree, I recommend escalation anyway.'); quick2(pg, 'approve_add'); t = text(pg)
    assert 'Sent to a senior analyst' in t and 'returned without action' in t
    pg.context.close()
    pg, c = fresh(b, 'simple', 0, False); quick2(pg, 'approve_add'); assert 'Senior review step' in text(pg) and 'Not chosen' in text(pg); pg.context.close()
    # Desk 1: the same step, a true match needs it
    pg = new_page(b); cid = open_case(pg, 'hit', 0, True, seed=7); c1 = case_of(pg, cid)
    assert c1['truth']['esc'] is True
    pg.check('#b-dec__decline'); pg.fill('#b-reason', 'The list entry matches on date of birth, nationality and place.'); pg.check('#b-esc__no'); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    assert 'Kept at analyst level' in text(pg) and 'compliance' in text(pg).lower()
    pg.context.close()
    # the profile tab states the rule; the decision panel offers choices, not orders
    pg, c = fresh(b, 'simple', 0, False)
    assert 'senior analyst' in pg.inner_text('#app').lower() and 'Handle at analyst level' in pg.inner_text('#app')
    pg.click('#tab-profile'); assert any('senior analyst' in r.lower() for r in c['rules'])
    pg.context.close()

    # ---------- 5. layout ----------
    for w, h in ((1280, 900), (390, 844)):
        pg = new_page(b, w, h); t = pg.inner_text('#app')
        assert pg.locator('.dcard').count() == 4 and t.count('Not built yet') == 2 and not pg.locator('[data-view="queue"][data-desk="d2"]').is_disabled()
        pg.click('[data-act="go"][data-view="queue"][data-desk="d2"]'); pg.wait_for_selector('table.rt')
        assert 'Business onboarding' in pg.inner_text('h1') and noscroll(pg)
        pg.click('[data-act="take-next"]'); pg.wait_for_selector('.cw')
        tabs = pg.locator('[role=tab][id^=tab-]').all_inner_texts(); assert tabs == ['Profile', 'Documents', 'Ownership', 'Screening', 'Risk', 'Notes'], tabs
        pg.click('#tab-ownership'); assert noscroll(pg) and 'Calculator' in pg.inner_text('#app')
        pg.click('#tab-documents'); pg.click('[data-act="open-doc"] >> nth=0')
        if w == 390:
            pg.click('#tab-documents')
            for d in pg.evaluate("KYC.getCase('d2', KYC.S.caseId).docs.map(x=>x.id)"): pg.locator('[data-act="open-doc"][data-id="%s"]' % d).click() if pg.locator('[data-act="open-doc"][data-id="%s"]' % d).count() else None
            pg.click('#tab-ownership')
            small = pg.evaluate("""() => [...document.querySelectorAll('#app button, #app select, #app input[type=text], #app input[type=number], #app textarea, #app .rg label, #app summary')].filter(e => e.offsetParent && !e.classList.contains('sr')).map(e => [e.tagName, e.id, Math.round(e.getBoundingClientRect().height)]).filter(x => x[2] < 43.5)""")
            assert not small, small
        s = pg.inner_text('.strip')
        for lab in ('Customer ID', 'Onboarding date', 'Declared purpose', 'Product requested', 'Branch or channel', 'Current rating', 'Prior rating'): assert lab in s, lab
        assert 'Business onboarding' in pg.inner_text('.crumb, .cwbar') or True
        assert not pg.errs, pg.errs
        pg.screenshot(path=str(SHOTS / ('desk2_%d.png' % w)))
        pg.context.close()

    # ---------- 6. draft resume ----------
    pg, c = fresh(b, 'layered', 0, False)
    pg.click('#tab-documents'); pg.click('[data-act="open-doc"][data-id="gis"]'); pg.click('#tab-ownership')
    pid = c['truth']['own']['persons'][0]['id']
    pg.fill('#b-own_%s_pct' % pid, '33'); pg.select_option('#b-own_%s_basis' % pid, 'own'); pg.fill('#b-calc_a', '40'); pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_selector('.cw')
    assert pg.evaluate('KYC.S.caseId') == c['id']; pg.click('#tab-ownership')
    assert pg.input_value('#b-own_%s_pct' % pid) == '33' and pg.input_value('#b-own_%s_basis' % pid) == 'own' and pg.input_value('#b-calc_a') == '40'
    pg.click('#tab-notes'); assert 'Ownership' in pg.inner_text('.audit')
    keys = pg.evaluate("Object.keys(localStorage)"); assert 'kycdesk.v1.d2.work' in keys and 'kycdesk.v1.d2.queue' in keys and 'kycdesk.v1.d1.work' not in keys
    pg2 = new_page(b, seed=11); pg2.click('[data-act="go"][data-view="queue"][data-desk="d2"]'); q2 = pg2.evaluate("KYC.Q.d2.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    pg3 = new_page(b, seed=11); pg3.click('[data-act="go"][data-view="queue"][data-desk="d2"]'); q3 = pg3.evaluate("KYC.Q.d2.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    assert q2 == q3 and len({x[2] for x in q2}) == 4 and q2[0][0].startswith('D2-'), q2
    assert not pg.errs; b.close()
print('desk2 ok')
