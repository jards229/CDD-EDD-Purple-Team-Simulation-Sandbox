"""Desk 3 (EDD file).
1. data: the paper and the truth model agree on 32 stories (every claim result is recomputed from the documents alone)
2. analyst seat: all 32 stories solve with zero gaps; wrong answers get named gaps; nothing is shown before submit
3. concealer seat: all 32 stories solve with zero gaps; an honest oddity marked as a gap is a named error
4. approval note and senior sign-off, layout at 1280 and 390, draft resume."""
import re
from common import *
BANNED = re.compile(r"undetect|hard to detect|easiest to hide|avoid detection|evade|evasion|get past|bypass|slip through|least likely to be caught|best way to hide", re.I)
SHAPES = ('pepfam', 'hnw', 'cash', 'partial')

CHECK = r"""
(seeds) => {
  const out = {bad: [], seen: {}, n: 0};
  const D = KYC.DESKS.d3, recIds = D.records.map(r => r.id), PER = ["Payslips, last 3 months", "Income tax return", "Income tax return (business)", "Financial statements", "Broker statement"];
  const parseMoney = s => +String(s).replace(/[^\d]/g, "");
  const parseDate = s => { const p = s.split(" "); return p[2] + "-" + String(MON.indexOf(p[1]) + 1).padStart(2, "0") + "-" + String(+p[0]).padStart(2, "0"); };
  for (const market of ["PH", "PHX"]) for (const seed of seeds) for (const shape of ["pepfam", "hnw", "cash", "partial"]) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const d = {id: "T-1", seed: seed * 7 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: "You", market};
    const c = D.makeCase(d), T = c.truth, key = shape + v + (risky ? "d" : "h"); out.n++; out.seen[key] = 1;
    const bad = m => out.bad.push(key + " seed " + d.seed + " " + market + ": " + m);
    const txt = JSON.stringify(c); if (/undefined|NaN|null"?,"?(?=type)/.test(txt.replace(/"(dob|issued|expiry|address|number|ident)":null/g, ""))) bad("undefined or NaN in case data");
    const home = c.form.find(r => r[0] === "Residential address")[1];
    let sumAmt = 0, resCount = {full: 0}, problems = 0;
    c.claims.forEach(cl => {
      sumAmt += cl.amt; const tc = T.cl[cl.id], doc = c.docs.find(x => x.id === cl.docId);
      let res, supported;
      if (!doc) { res = "none"; supported = 0; if (tc.doc !== "none") bad("claim without document but key names one"); }
      else {
        const shown = parseMoney(doc.extra[0][1]), recvTxt = doc.extra[1][1], age = dayDiff(doc.issued, c.today);
        if (doc.address !== home) res = "other"; else if (PER.includes(doc.type) && age > 365) res = "old"; else if (recvTxt !== "Not shown" && dayDiff(c.today, parseDate(recvTxt)) > 0) res = "after"; else if (shown < cl.amt) res = "part"; else res = "full";
        supported = res === "full" ? cl.amt : res === "part" ? shown : 0;
        if (tc.doc !== doc.id) bad("key links the wrong document");
        if (shown > cl.amt) bad("document shows more than the claim");
      }
      if (res !== tc.res) bad("claim " + cl.id + " is " + res + " from the paper but " + tc.res + " in the key");
      if (supported !== tc.supported) bad("claim " + cl.id + " supported " + supported + " from the paper but " + tc.supported + " in the key");
      if (res !== "full") problems++;
    });
    if (c.claims.filter(x => x.sof).length !== 1) bad("need exactly one claim for the opening deposit");
    if (T.networth !== sumAmt || parseMoney(c.form.find(r => r[0] === "Declared total wealth")[1]) !== sumAmt) bad("declared total is not the sum of the claims");
    if (T.deposit !== c.claims.find(x => x.sof).amt || parseMoney(c.form.find(r => r[0] === "Opening deposit")[1]) !== T.deposit) bad("opening deposit differs from the deposit claim");
    /* why EDD applies */
    if ((T.trig === "wealth") !== (sumAmt >= 15000000)) bad("wealth trigger does not follow the total " + sumAmt);
    if (T.trig === "cash" && !/^Owner,/.test(c.form.find(r => r[0] === "Occupation")[1])) bad("cash trigger but not a business owner");
    if (T.trig === "pep" && T.pep === "none") bad("pep trigger but no PEP link");
    if ((T.pep !== "none") && T.trig !== "pep") bad("PEP link but the trigger is " + T.trig);
    /* outcomes */
    const gapRows = c.pic.filter(r => r.kind === "gap");
    if (!risky && (T.outcome !== "mon" || gapRows.length)) bad("honest case with outcome " + T.outcome + " or a concealer gap");
    if (risky && T.outcome === "mon" && !gapRows.length) bad("risky case that approves with no gap");
    if (T.outcome === "after" && !(problems && T.req.length)) bad("after expected but nothing outstanding or no request group");
    if (T.outcome === "mon" && problems) bad("approval with an unsupported claim");
    if (T.outcome !== "after" && T.req.length) bad("request groups on a case that is not waiting");
    if (T.esc !== (T.outcome !== "after")) bad("sign-off flag does not follow the outcome");
    if (T.outcome === "decline" && !Object.values(T.hits).some(h => h.disp === "true")) bad("decline without a true match");
    if (T.outcome === "refer" && !c.pic.some(r => r.kind === "gap" && /^c/.test(r.key))) bad("refer without an unexplained claim");
    /* PEP link only from a true hit on the relative */
    const relHit = c.hits.find(h => h.pid === "r");
    if (T.pep !== "none" && !(relHit && T.hits[relHit.id].disp === "true")) bad("PEP link without a true hit on the relative");
    if (relHit && !T.relOnForm && !c.docs.some(x => x.ppl.includes("r"))) bad("relative hidden from the form and from every document");
    if (T.relOnForm && c.form.find(r => r[0] === "PEP link declared")[1] === "No") bad("relative on form but the form says no");
    if (!T.relOnForm && T.pep !== "none" && c.form.find(r => r[0] === "PEP link declared")[1] !== "No") bad("relative declared although the story hides it");
    if (c.hits.length !== Object.keys(T.hits).length) bad("hits and hit truth differ");
    c.hits.forEach(h => { const th = T.hits[h.id]; if (!th) return bad("hit without truth");
      const e = {dob: h.dob === fmtD(h.ident.dob), nat: h.nat === h.ident.nat, place: h.place === h.ident.place, role: h.role === h.ident.role};
      if (th.disp === "false") { th.diff.forEach(k => { if (e[k]) bad("false match lists " + k + " as different but it matches"); }); if (!th.diff.length) bad("false match with no differing identifier"); }
      if (th.disp === "true" && !(e.dob && e.nat && e.place)) bad("true match whose identifiers do not match"); });
    /* concealer rows */
    c.pic.forEach(r => { if (!r.paper || !r.tr) bad("empty concealer text " + r.key); if (r.kind === "gap" && !r.rec.length) bad("gap without record"); r.rec.forEach(x => { if (!recIds.includes(x)) bad("unknown record " + x); }); });
    if (new Set(c.pic.map(r => r.key)).size !== c.pic.length) bad("duplicate concealer key");
    if (!risky && v >= 2 && !c.pic.some(r => r.kind === "odd")) bad("hard honest story without an honest oddity");
    if (new Set(c.docs.map(x => x.id)).size !== c.docs.length) bad("duplicate document id");
    if (new Set([c.cust.name, c.rel.name]).size !== 2) bad("customer and relative share a name");
  }
  return out;
}
"""

def text(pg): return pg.inner_text('#app')
def noscroll(pg): return pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0

def fresh(b, shape, v, risky, seed=7, w=1280):
    pg = new_page(b, w); cid = open_case3(pg, shape, v, risky, seed=seed)
    return pg, case3(pg, cid)

def open_all(pg, c, only=None):
    pg.click('#tab-evidence')
    for d in c['docs']:
        if only is None or d['id'] in only: pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])

def quick3(pg, dec, reason='The decision follows the document record for each claim and the screening result.', note=''):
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
                solve_analyst3(pg, c)
                t = text(pg)
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:900])
                assert 'No gaps against the key' in t and 'undefined' not in t and 'What you did well' in t
                if c['truth']['esc']: assert 'Senior management (scripted): received' in t, (shape, v, risky)
                assert not pg.errs, pg.errs
                pg.context.close()
    print('32 perfect solves on Desk 3: 0 gaps')

    # nothing is shown before submit; the evidence tab never fills an answer
    pg, c = fresh(b, 'partial', 0, True)
    for tab in ('profile', 'evidence', 'screening', 'notes'):
        pg.click('#tab-' + tab); t = text(pg)
        assert c['truth']['text'][:50] not in t and 'Answer key' not in t, tab
        for cl in c['claims']: assert c['truth']['cl'][cl['id']]['why'] not in t, tab
    pg.click('#tab-evidence')
    assert pg.locator('[id^=b-ev_][id$=_doc]').count() == len(c['claims'])
    assert all(pg.locator('[id^=b-ev_][id$=_doc]').nth(i).input_value() == '' for i in range(len(c['claims'])))
    assert all(pg.locator('[id^=b-ev_][id$=_res]').nth(i).input_value() == '' for i in range(len(c['claims'])))
    assert all(pg.locator('[id^=b-ev_][id$=_amt]').nth(i).input_value() == '' for i in range(len(c['claims'])))
    assert 'You have recorded PHP 0 as supported' in text(pg)
    cl = c['claims'][0]; pg.fill('#b-ev_%s_amt' % cl['id'], '1000'); assert 'You have recorded PHP 1,000 as supported' in pg.inner_text('#evsum')
    quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Show answer key' in t and 'Approve only after more evidence' in t
    pg.context.close()

    # a claim called fully supported when the document covers part: the figures are named
    pg, c = fresh(b, 'partial', 0, True)
    open_all(pg, c)
    for cl in c['claims']:
        pg.select_option('#b-ev_%s_doc' % cl['id'], cl['docId']); pg.select_option('#b-ev_%s_res' % cl['id'], 'full'); pg.fill('#b-ev_%s_amt' % cl['id'], str(cl['amt']))
    quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Supports only part of the amount' in t and 'supports only that part' in t and 'Evidence: amount supported' in t or 'Claim 1' in t
    assert 'Approve only after more evidence' in t
    pg.context.close()

    # the right document chosen, the wrong problem named: too old when it arrives late
    pg, c = fresh(b, 'hnw', 2, True)
    open_all(pg, c); cl = c['claims'][0]
    pg.select_option('#b-ev_%s_doc' % cl['id'], cl['docId']); pg.select_option('#b-ev_%s_res' % cl['id'], 'old'); pg.fill('#b-ev_%s_amt' % cl['id'], '0')
    quick3(pg, 'approve_after'); t = text(pg)
    assert 'Shows the money arriving after the account opened' in t and 'cannot be the source of the opening deposit' in t
    pg.context.close()

    # a document for someone else, and the customer's own note is not evidence
    pg, c = fresh(b, 'partial', 1, True)
    pg.check('#b-dec__approve_after'); pg.check('#b-req_r_selfletter'); pg.check('#b-req_r_gift'); pg.fill('#b-reason', 'The gift letter names someone else as recipient.'); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    t = text(pg); assert "Customer's own note requested" in t and 'Documents requested' not in t.split('Customer\'s own note requested')[0][-400:]
    pg.context.close()

    # a PEP behind a gift letter: never opened means never screened
    pg, c = fresh(b, 'pepfam', 0, True)
    open_all(pg, c, only=['ev1'])
    pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); assert pg.locator('.hit').count() == 0 and 'No hits were returned' in text(pg)
    pg.select_option('#b-fig_pep', 'none'); quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Never screened' in t and 'PEP link' in t and 'A family member is a PEP' in t
    pg.context.close()
    # the same file after opening the letter: the hit appears
    pg, c = fresh(b, 'pepfam', 0, True)
    open_all(pg, c); pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); assert pg.locator('.hit').count() == 1
    pg.context.close()

    # decline: approving a true sanctions match is wrong, and the reason is given
    pg, c = fresh(b, 'hnw', 1, True)
    open_all(pg, c); quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Decline and escalate' in t and 'sanctions list match' in t
    pg.context.close()

    # refer: approving after unexplained cash, and holding a file that should be referred
    pg, c = fresh(b, 'cash', 0, True)
    open_all(pg, c); quick3(pg, 'approve_after'); t = text(pg)
    assert 'Refer to compliance officer' in t and 'no source the file can explain' in t.replace('\n', ' ')
    pg.context.close()
    # honest file approved with a weak approval note: returned, with the missing parts named
    pg, c = fresh(b, 'pepfam', 0, False)
    pg.check('#b-esc__yes'); pg.fill('#b-escNote', 'Recommend approve, the file is fine.'); quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Senior management (scripted): returned' in t and 'Approval note: who the customer is' in t and 'Approval note: why EDD applies' in t
    pg.context.close()
    pg, c = fresh(b, 'pepfam', 0, False)
    pg.check('#b-esc__yes'); pg.fill('#b-escNote', 'The customer is a PEP family member. I verified every document in the file. Residual risk is low and I recommend approval.'); quick3(pg, 'approve_mon'); t = text(pg)
    assert 'Approval note: who the customer is' in t and 'Approval note: what you could not verify' in t and 'Senior management (scripted): returned' in t
    pg.context.close()
    # sending a file that is waiting for evidence is returned
    pg, c = fresh(b, 'hnw', 0, True)
    open_all(pg, c); pg.check('#b-esc__yes'); pg.fill('#b-escNote', ap_note(c)); quick3(pg, 'approve_after'); t = text(pg)
    assert 'Sent to senior management' in t and 'returned without action' in t and 'waiting for evidence' in t
    pg.context.close()
    # unclear step
    pg, c = fresh(b, 'pepfam', 0, False); quick3(pg, 'approve_mon'); assert 'Senior sign-off step' in text(pg) and 'Not chosen' in text(pg); pg.context.close()
    print('desk 3 negative cases ok')

    # ---------- 3. concealer seat ----------
    n = 0
    for shape in SHAPES:
        for v in range(4):
            for risky in (False, True):
                pg = new_page(b); cid = open_case3(pg, shape, v, risky, seed=3 + v); c = case3(pg, cid)
                solve_conceal(pg, c); t = pg.inner_text('#app')
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:600])
                ng = sum(1 for r in c['pic'] if r['kind'] == 'gap')
                assert re.search(r'Gaps found\s*%d' % ng, t), (shape, v, risky, ng)
                assert not BANNED.search(t) and 'undefined' not in t and not pg.errs
                n += 1; pg.context.close()
    print('desk 3 conceal perfect solves', n)
    pg = new_page(b); cid = open_case3(pg, 'cash', 2, False, seed=9); c = case3(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']:
        k = 'gap' if r['kind'] == 'odd' else r['kind']
        pg.check('#b-cm_%s_kind__%s' % (r['key'], k))
        if k == 'gap': pg.select_option('#b-cm_%s_rec' % r['key'], 'ev_hold')
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); t = pg.inner_text('#app')
    assert 'Marking an honest oddity as a gap is an error' in t and re.search(r'Honest oddities wrongly marked as gaps\s*1', t)
    pg.context.close()
    for w in (1280, 390):
        pg = new_page(b, w); cid = open_case3(pg, 'partial', 0, True); c = case3(pg, cid)
        pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
        t = pg.inner_text('#app'); assert noscroll(pg) and 'True picture' in t and 'Paper file says' in t and 'undefined' not in t and 'Answer key' not in t
        for r in c['pic']:
            row = '#row-' + r['key']; assert r['paper'] in pg.inner_text(row + ' .pv > div:nth-child(1)') and r['tr'] in pg.inner_text(row + ' .pv > div.t')
        assert not pg.errs; pg.context.close()

    # ---------- 4. layout ----------
    for w, h in ((1280, 900), (390, 844)):
        pg = new_page(b, w, h); t = pg.inner_text('#app')
        assert pg.locator('.dcard').count() == 4 and not pg.locator('[data-view="queue"][data-desk="d3"]').is_disabled()
        pg.click('[data-act="go"][data-view="queue"][data-desk="d3"]'); pg.wait_for_selector('table.rt')
        assert 'EDD file' in pg.inner_text('h1') and noscroll(pg)
        pg.click('[data-act="take-next"]'); pg.wait_for_selector('.cw')
        tabs = pg.locator('[role=tab][id^=tab-]').all_inner_texts(); assert tabs == ['Profile', 'Evidence', 'Screening', 'Notes'], tabs
        s = pg.inner_text('.strip')
        for lab in ('Customer ID', 'Onboarding date', 'Declared purpose', 'Product requested', 'Branch or channel', 'Current rating', 'Prior rating'): assert lab in s, lab
        assert 'High (EDD)' in s
        pg.click('#tab-evidence')
        for d in pg.evaluate("KYC.getCase('d3', KYC.S.caseId).docs.map(x=>x.id)"): pg.locator('[data-act="open-doc"][data-id="%s"]' % d).click()
        assert noscroll(pg)
        if w == 390:
            small = pg.evaluate("""() => [...document.querySelectorAll('#app button, #app select, #app input[type=text], #app input[type=number], #app textarea, #app .rg label, #app summary')].filter(e => e.offsetParent && !e.classList.contains('sr') && e.getBoundingClientRect().height < 43.5).map(e => e.tagName + ' ' + (e.id || e.textContent.slice(0, 30)))""")
            assert not small, small
        assert not pg.errs, pg.errs
        pg.screenshot(path=str(SHOTS / ('desk3_%d.png' % w)))
        pg.context.close()

    # ---------- 5. draft resume and seeded queue ----------
    pg, c = fresh(b, 'partial', 0, False)
    open_all(pg, c); cl = c['claims'][0]
    pg.select_option('#b-ev_%s_doc' % cl['id'], cl['docId']); pg.select_option('#b-ev_%s_res' % cl['id'], 'full'); pg.fill('#b-ev_%s_amt' % cl['id'], '12345'); pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_selector('.cw')
    assert pg.evaluate('KYC.S.caseId') == c['id']; pg.click('#tab-evidence')
    assert pg.input_value('#b-ev_%s_amt' % cl['id']) == '12345' and pg.input_value('#b-ev_%s_res' % cl['id']) == 'full' and pg.input_value('#b-ev_%s_doc' % cl['id']) == cl['docId']
    pg.click('#tab-notes'); assert 'Evidence' in pg.inner_text('.audit')
    keys = pg.evaluate("Object.keys(localStorage)"); assert 'kycdesk.v1.d3.work' in keys and 'kycdesk.v1.d3.queue' in keys and 'kycdesk.v1.d1.work' not in keys
    pg2 = new_page(b, seed=11); pg2.click('[data-act="go"][data-view="queue"][data-desk="d3"]'); q2 = pg2.evaluate("KYC.Q.d3.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    pg3 = new_page(b, seed=11); pg3.click('[data-act="go"][data-view="queue"][data-desk="d3"]'); q3 = pg3.evaluate("KYC.Q.d3.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    assert q2 == q3 and len({x[2] for x in q2}) == 4 and q2[0][0].startswith('D3-'), q2
    assert not pg.errs; b.close()
print('desk3 ok')
