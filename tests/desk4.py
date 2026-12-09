"""Desk 4 (periodic and trigger review).
1. data: the activity summary, the triggers, the comparison and the band agree with the paper on 32 stories (recomputed from the displayed rows alone)
2. analyst seat: all 32 stories solve with zero gaps; wrong answers get named gaps; nothing is shown before submit; the Activity tab never compares for you
3. concealer seat: all 32 stories solve with zero gaps; an honest oddity marked as a gap is a named error
4. layout at 1280 and 390, draft resume, seeded queue."""
import re
from common import *
BANNED = re.compile(r"undetect|hard to detect|easiest to hide|avoid detection|evade|evasion|get past|bypass|slip through|least likely to be caught|best way to hide", re.I)
SHAPES = ('change', 'activity', 'screen', 'steady')

CHECK = r"""
(seeds) => {
  const out = {bad: [], seen: {}, n: 0};
  const D = KYC.DESKS.d4, recIds = D.records.map(r => r.id), reqIds = D.requests.map(r => r.id);
  const pm = s => +String(s).replace(/[^\d]/g, ""), row = (c, k) => (c.form.find(r => r[0] === k) || [0, ""])[1], rk = cn => "LMH".indexOf(COUNTRY_RISK[cn] || "L");
  for (const market of ["PH", "PHX"]) for (const seed of seeds) for (const shape of ["change", "activity", "screen", "steady"]) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const d = {id: "T-1", seed: seed * 7 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: "You", market};
    const c = D.makeCase(d), T = c.truth, a = c.act, key = shape + v + (risky ? "d" : "h"); out.n++; out.seen[key] = 1;
    const bad = m => out.bad.push(key + " seed " + d.seed + " " + market + ": " + m);
    const txt = JSON.stringify(c); if (/undefined|NaN/.test(txt.replace(/"(dob|issued|expiry|address|number|ident)":null/g, ""))) bad("undefined or NaN in case data");
    /* totals agree with their parts */
    const sIn = a.inTypes.reduce((s, x) => s + x[1], 0), sOut = a.outTypes.reduce((s, x) => s + x[1], 0), sM = a.months.reduce((s, x) => s + x.n, 0);
    if (sIn !== a.totalIn) bad("money in types sum " + sIn + " but total " + a.totalIn); if (sM !== a.totalIn) bad("months sum " + sM + " but total " + a.totalIn); if (sOut !== a.totalOut) bad("money out types sum " + sOut + " but total " + a.totalOut);
    if (a.months.length !== 12 || a.outTypes.some(x => x[1] < 0) || a.inTypes.some(x => x[1] < 0)) bad("a month or a type is missing or negative");
    /* comparison recomputed from the displayed numbers */
    const E = pm(row(c, "Expected monthly credits")), avg = Math.round(a.totalIn / 12), zero = a.months.filter(m => m.n === 0).length, ratio = avg / E;
    const cashDep = (a.inTypes.find(x => x[0] === "Cash deposits") || [0, 0])[1], expCash = row(c, "Expected cash use"), expCty = row(c, "Expected counterparty countries").split(" and ");
    let cmp = "fit"; if (zero >= 6) cmp = "mix"; else if (ratio >= 1.8) cmp = "higher"; else if (ratio <= 0.5) cmp = "lower";
    else if (cashDep / a.totalIn > (expCash === "Low" ? 0.25 : 0.8)) cmp = "mix"; else if (a.cp.some(x => !expCty.includes(x[0]) && x[1] >= 3)) cmp = "mix"; else if (a.large.some(x => rk(x.country) === 2 && x.note === "None in the file")) cmp = "mix";
    if (cmp !== T.cmp) bad("comparison is " + cmp + " from the summary but " + T.cmp + " in the key"); if (T.avg !== avg || T.expected !== E) bad("average or expected differs");
    /* triggers recomputed */
    const chgRows = c.form.filter(r => /^Change recorded/.test(r[0])), addrRow = chgRows.find(r => /address/.test(r[0])), roleRow = chgRows.find(r => /role/.test(r[0]));
    let tAddr = false, tRole = false; if (addrRow) { const m = addrRow[1].match(/^From (.*?), (\w+) to (.*?), (\w+),/); tAddr = rk(m[4]) > rk(m[2]); }
    if (roleRow) { const m = roleRow[1].match(/^From (.*?) to (.*?), recorded/); tRole = /^(Director|Treasurer)/.test(m[2]); }
    const hit = c.hits[0], th = hit && T.hits[hit.id];
    const tPep = !!(hit && th.disp === "true" && hit.pid === "l"), tMedia = !!(hit && th.disp === "true" && hit.pid === "c" && hit.list === "Adverse media");
    const exp = {addr: tAddr, role: tRole, pep: tPep, media: tMedia, activity: (cmp === "higher" || cmp === "lower" || (cmp === "mix" && zero < 6)), dormant: zero >= 6};
    Object.keys(exp).forEach(k => { if (exp[k] !== !!T.trigs[k]) bad("trigger " + k + " is " + exp[k] + " from the paper but " + T.trigs[k] + " in the key"); });
    if ((c.changes.length) !== chgRows.length) bad("change list and form rows differ");
    c.changes.forEach(ch => { if (!T.chg[ch.key]) bad("change without truth: " + ch.key); });
    chgRows.forEach(r => { const sup = /Proof in the file/.test(r[1]); const k = /address/.test(r[0]) ? "addr" : /role/.test(r[0]) ? "role" : "link"; if (k !== "link" && sup !== T.chg[k].sup) bad("document state of " + k + " differs"); });
    if (hit && hit.pid === "l" && !chgRows.some(r => /linked person/.test(r[0]))) bad("hit on a linked person with no change row");
    /* band and decision */
    const pi = "LMH".indexOf(T.prior), bi = T.band.map(x => BANDS.indexOf(x));
    if (T.outcome === "keep" && !(bi.length === 1 && bi[0] === pi)) bad("keep but band differs from prior");
    if (T.outcome === "raise" && !bi.every(x => x > pi)) bad("raise but band is not above prior");
    if (T.outcome === "lower" && !bi.every(x => x < pi)) bad("lower but band is not below prior");
    if (T.outcome === "docs" && !bi.includes(pi)) bad("docs but band moved");
    if ((T.outcome === "edd" || T.outcome === "txn") && !bi.includes(2)) bad("referral without a High band");
    if (T.outcome === "edd" && !(T.trigs.pep || T.trigs.media)) bad("edd without a PEP or media trigger");
    if (T.outcome === "txn" && !(T.trigs.activity || T.trigs.dormant)) bad("transaction review without an activity trigger");
    if (T.outcome === "docs" && !(chgRows.some(r => !/Proof in the file/.test(r[1]) && !/linked person/.test(r[0])) || cmp === "lower")) bad("docs with nothing unsupported");
    if ((T.outcome === "docs") !== (T.req.length > 0)) bad("request groups do not follow the decision"); T.req.forEach(g => g.forEach(x => { if (!reqIds.includes(x)) bad("unknown request " + x); }));
    if (!risky && !["keep", "lower"].includes(T.outcome)) bad("honest case with outcome " + T.outcome); if (risky && ["keep", "lower"].includes(T.outcome)) bad("risky case with outcome " + T.outcome);
    /* hits */
    if (c.hits.length !== Object.keys(T.hits).length) bad("hits and hit truth differ");
    c.hits.forEach(h => { const t2 = T.hits[h.id]; const e = {dob: h.dob === fmtD(h.ident.dob), nat: h.nat === h.ident.nat, place: h.place === h.ident.place, role: h.role === h.ident.role};
      if (t2.disp === "false") { t2.diff.forEach(k => { if (e[k]) bad("false match lists " + k + " as different but it matches"); }); if (!t2.diff.length) bad("false match with no differing identifier"); }
      if (t2.disp === "true" && !(e.dob && e.nat && e.place)) bad("true match whose identifiers do not match"); });
    /* concealer rows */
    const gaps = c.pic.filter(r => r.kind === "gap");
    c.pic.forEach(r => { if (!r.paper || !r.tr) bad("empty concealer text " + r.key); if (r.kind === "gap" && !r.rec.length) bad("gap without record"); r.rec.forEach(x => { if (!recIds.includes(x)) bad("unknown record " + x); }); });
    if (new Set(c.pic.map(r => r.key)).size !== c.pic.length) bad("duplicate concealer key");
    if (!risky && gaps.length) bad("honest case with a concealer gap"); if (risky && !gaps.length) bad("risky case without a concealer gap");
    if (!risky && v >= 2 && !c.pic.some(r => r.kind === "odd")) bad("hard honest story without an honest oddity");
    if (c.docs.length) bad("Desk 4 has no documents");
  }
  return out;
}
"""

def text(pg): return pg.inner_text('#app')
def noscroll(pg): return pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0

def fresh(b, shape, v, risky, seed=7, w=1280):
    pg = new_page(b, w); cid = open_case4(pg, shape, v, risky, seed=seed)
    return pg, case4(pg, cid)

def quick4(pg, dec, reason=REASON4, note=''):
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
                solve_analyst4(pg, c)
                t = text(pg)
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:900])
                assert 'No gaps against the key' in t and 'undefined' not in t and 'What you did well' in t
                assert not pg.errs, pg.errs
                pg.context.close()
    print('32 perfect solves on Desk 4: 0 gaps')

    # nothing is shown before submit; the activity tab does not compare for you; the right chapter opens
    pg, c = fresh(b, 'activity', 0, True)
    for tab in ('profile', 'activity', 'triggers', 'screening', 'risk', 'notes'):
        pg.click('#tab-' + tab); t = text(pg)
        assert c['truth']['text'][:50] not in t and 'Answer key' not in t, tab
    pg.click('#tab-activity'); t = pg.inner_text('.panel')
    for h in ('Credits by month', 'Money in by type', 'Money out by type', 'Counterparties by country', 'Cash use', 'Large items', 'Total money in'): assert h in t, h
    assert 'times the expectation' not in t and 'Much higher' not in t and pg.locator('.panel select').count() == 0
    pg.click('#tab-triggers'); assert all(pg.locator('[name="trg.%s"]:checked' % i).count() == 0 for i in ('addr', 'role', 'pep', 'media', 'activity', 'dormant'))
    pg.click('.cwbar [data-act="hb-open"]'); assert pg.inner_text('.hb h2').startswith('Ch 6'); pg.click('text=Back to the case'); pg.wait_for_selector('.cw')
    quick4(pg, 'keep'); t = text(pg)
    assert 'Show answer key' in t and 'Refer for transaction review' in t and 'Trigger: Big change in activity' in t
    pg.context.close()

    # an average that hides the months: the averaged total is right, the pattern is not
    pg, c = fresh(b, 'activity', 2, True)
    pg.select_option('#b-fig_prior', c['truth']['prior']); pg.fill('#b-fig_avg', str(c['truth']['avg'])); pg.select_option('#b-fig_cmp', 'fit')
    quick4(pg, 'keep'); t = text(pg)
    assert 'Different pattern: timing, types or countries' in t and 'Trigger: Long-dormant account wakes' in t and 'Refer for transaction review' in t
    pg.context.close()

    # lower because the customer is quiet and polite: named, and the missing document is named
    pg, c = fresh(b, 'steady', 1, True)
    pg.click('#tab-risk')
    for f in ('c_pep', 'c_role', 'g_res', 'g_flow', 'a_fit'): pg.check('#b-factors_%s__L' % f)
    quick4(pg, 'lower', reason='The customer is polite and has a quiet account, so the rating can go down.'); t = text(pg)
    assert 'Reason rests on how the customer behaves' in t and 'Request updated documents' in t and 'Reason for the lower' in t
    pg.context.close()

    # a rating change with no named fact
    pg, c = fresh(b, 'change', 0, True)
    pg.click('#tab-risk')
    for f, al in c['truth']['fac'].items(): pg.check('#b-factors_%s__%s' % (f, al[0]))
    quick4(pg, 'raise', reason='Going up because this customer looks riskier than before overall.'); t = text(pg)
    assert 'Reason for the raise' in t
    pg.context.close()
    # raise chosen but the band picked is the same as before
    pg, c = fresh(b, 'change', 0, True)
    pg.click('#tab-risk')
    for f in ('c_pep', 'c_role', 'g_res', 'g_flow', 'a_fit'): pg.check('#b-factors_%s__M' % f)
    quick4(pg, 'keep'); t = text(pg)
    assert 'Raise rating' in t and 'Risk factor: Country of the address the file can prove' in t
    pg.context.close()
    # decision and band disagree
    pg, c = fresh(b, 'change', 0, False)
    pg.click('#tab-risk')
    for f in ('c_pep', 'c_role', 'g_res', 'g_flow', 'a_fit'): pg.check('#b-factors_%s__L' % f)
    quick4(pg, 'raise', reason='The record in the file shows the address moved, so the band goes up.'); t = text(pg)
    assert 'Decision against your band' in t and 'A raise needs a higher band' in t
    pg.context.close()
    # a change the document does not support is updated anyway; a namesake hit and a strong label
    pg, c = fresh(b, 'change', 1, True)
    pg.click('#tab-triggers'); pg.check('#b-chgup_role__update'); quick4(pg, 'docs'); t = text(pg)
    assert 'Change on the file: Role' in t and 'Do not update yet' in t
    pg.context.close()
    pg, c = fresh(b, 'screen', 3, False)
    pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); pg.click('[data-act="open-hit"]'); pg.check('#b-hits_h1_dec__true'); pg.fill('#b-hits_h1_reason', 'Strong match, same name and nationality.')
    quick4(pg, 'edd'); t = text(pg)
    assert 'False match' in t and 'Hit: ' in t
    pg.context.close()
    # the customer's own note is not evidence
    pg, c = fresh(b, 'change', 1, True)
    pg.check('#b-dec__docs'); pg.check('#b-req_r_selfletter'); pg.check('#b-req_r_role'); pg.fill('#b-reason', REASON4); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    assert "Customer's own note requested" in text(pg)
    pg.context.close()
    print('desk 4 negative cases ok')

    # ---------- 3. concealer seat ----------
    n = 0
    for shape in SHAPES:
        for v in range(4):
            for risky in (False, True):
                pg = new_page(b); cid = open_case4(pg, shape, v, risky, seed=3 + v); c = case4(pg, cid)
                solve_conceal(pg, c); t = pg.inner_text('#app')
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:600])
                ng = sum(1 for r in c['pic'] if r['kind'] == 'gap')
                assert re.search(r'Gaps found\s*%d' % ng, t), (shape, v, risky, ng)
                assert not BANNED.search(t) and 'undefined' not in t and not pg.errs
                n += 1; pg.context.close()
    print('desk 4 conceal perfect solves', n)
    pg = new_page(b); cid = open_case4(pg, 'activity', 2, False, seed=9); c = case4(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']:
        k = 'gap' if r['kind'] == 'odd' else r['kind']
        pg.check('#b-cm_%s_kind__%s' % (r['key'], k))
        if k == 'gap': pg.select_option('#b-cm_%s_rec' % r['key'], 'act_cash')
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); t = pg.inner_text('#app')
    assert 'Marking an honest oddity as a gap is an error' in t and re.search(r'Honest oddities wrongly marked as gaps\s*1', t)
    pg.context.close()
    for w in (1280, 390):
        pg = new_page(b, w); cid = open_case4(pg, 'activity', 0, True); c = case4(pg, cid)
        pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
        t = pg.inner_text('#app'); assert noscroll(pg) and 'True picture' in t and 'Paper file says' in t and 'undefined' not in t and 'Answer key' not in t
        for r in c['pic']:
            row = '#row-' + r['key']; assert r['paper'] in pg.inner_text(row + ' .pv > div:nth-child(1)') and r['tr'] in pg.inner_text(row + ' .pv > div.t')
        assert not pg.errs; pg.context.close()

    # ---------- 4. layout ----------
    for w, h in ((1280, 900), (390, 844)):
        pg = new_page(b, w, h); t = pg.inner_text('#app')
        assert pg.locator('.dcard').count() == 4 and t.count('Not built yet') == 0 and not pg.locator('[data-view="queue"][data-desk="d4"]').is_disabled()
        pg.click('[data-act="go"][data-view="queue"][data-desk="d4"]'); pg.wait_for_selector('table.rt')
        assert 'Periodic and trigger review' in pg.inner_text('h1') and noscroll(pg)
        pg.click('[data-act="take-next"]'); pg.wait_for_selector('.cw')
        tabs = pg.locator('[role=tab][id^=tab-]').all_inner_texts(); assert tabs == ['Profile', 'Activity', 'Triggers', 'Screening', 'Risk', 'Notes'], tabs
        s = pg.inner_text('.strip')
        for lab in ('Customer ID', 'Onboarding date', 'Declared purpose', 'Product requested', 'Branch or channel', 'Current rating', 'Prior rating'): assert lab in s, lab
        for tab in ('activity', 'triggers', 'risk'):
            pg.click('#tab-' + tab); assert noscroll(pg), (w, tab)
        if w == 390:
            small = pg.evaluate("""() => [...document.querySelectorAll('#app button, #app select, #app input[type=text], #app input[type=number], #app textarea, #app .rg label, #app summary')].filter(e => e.offsetParent && !e.classList.contains('sr') && e.getBoundingClientRect().height < 43.5).map(e => e.tagName + ' ' + (e.id || e.textContent.slice(0, 30)))""")
            assert not small, small
        assert not pg.errs, pg.errs
        pg.click('#tab-activity'); pg.screenshot(path=str(SHOTS / ('desk4_%d.png' % w)))
        pg.context.close()

    # ---------- 5. draft resume and seeded queue ----------
    pg, c = fresh(b, 'change', 0, True)
    pg.fill('#b-fig_avg', '123400'); pg.select_option('#b-fig_cmp', 'mix'); pg.click('#tab-triggers'); pg.check('#b-trg_addr__yes')
    k = c['changes'][0]['key']; pg.check('#b-chgup_%s__hold' % k); pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_selector('.cw')
    assert pg.evaluate('KYC.S.caseId') == c['id']; pg.click('#tab-triggers')
    assert pg.is_checked('#b-trg_addr__yes') and pg.is_checked('#b-chgup_%s__hold' % k)
    pg.click('#tab-profile'); assert pg.input_value('#b-fig_avg') == '123400' and pg.input_value('#b-fig_cmp') == 'mix' if pg.locator('#b-fig_avg').count() else True
    pg.click('#tab-notes'); assert 'Recorded' in pg.inner_text('.audit')
    keys = pg.evaluate("Object.keys(localStorage)"); assert 'kycdesk.v1.d4.work' in keys and 'kycdesk.v1.d4.queue' in keys and 'kycdesk.v1.d1.work' not in keys
    pg2 = new_page(b, seed=11); pg2.click('[data-act="go"][data-view="queue"][data-desk="d4"]'); q2 = pg2.evaluate("KYC.Q.d4.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    pg3 = new_page(b, seed=11); pg3.click('[data-act="go"][data-view="queue"][data-desk="d4"]'); q3 = pg3.evaluate("KYC.Q.d4.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    assert q2 == q3 and len({x[2] for x in q2}) == 4 and q2[0][0].startswith('D4-'), q2
    assert not pg.errs; b.close()
print('desk4 ok')
