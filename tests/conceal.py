"""Concealer's view on Desk 1: opens at 390 and 1280, truth and paper never swap, honest oddity marked as a gap is a named error,
the key stays hidden before submit, no result text ranks anything by detectability."""
import re
from common import *
BANNED = re.compile(r"undetect|hard to detect|easiest to hide|avoid detection|evade|evasion|get past|bypass|slip through|least likely to be caught|best way to hide", re.I)

def open_conceal(pg, shape, v, risky, seed=7):
    cid = open_case(pg, shape, v, risky, seed=seed); c = case_of(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    return c

with sync_playwright() as b0:
    b = b0.chromium.launch()
    # opens at both widths, no overflow, no undefined, truth and paper columns match the case data and never swap
    for w in (1280, 390):
        pg = new_page(b, w); c = open_conceal(pg, 'mismatch', 0, True)
        assert pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0
        t = pg.inner_text('#app'); assert 'undefined' not in t and 'True picture' in t and 'Paper file says' in t
        assert pg.locator('body[data-seat="conceal"]').count() == 1
        for r in c['pic']:
            row = '#row-' + r['key']
            paper = pg.inner_text(row + ' .pv > div:nth-child(1)'); true = pg.inner_text(row + ' .pv > div.t')
            assert 'Paper file says' in paper and r['paper'] in paper and r['tr'] not in paper or r['paper'] == r['tr']
            assert 'True picture' in true and r['tr'] in true and (r['paper'] not in true or r['paper'] == r['tr'])
            if r['kind'] == 'gap': assert r['paper'] != r['tr']
        assert not pg.errs, pg.errs; pg.context.close()
    # every row has 44px radio labels at 390
    pg = new_page(b, 390); open_conceal(pg, 'clean', 0, True)
    hs = pg.evaluate("[...document.querySelectorAll('.maprow .rg label, .maprow select')].map(e=>e.getBoundingClientRect().height)")
    assert hs and min(hs) >= 43.5, min(hs); pg.context.close()

    # nothing is revealed before submit: no kind, no 'why', no result words
    pg = new_page(b); c = open_conceal(pg, 'clean', 2, False)
    t = pg.inner_text('#app')
    for r in c['pic']: assert r['why'] not in t or r['why'] == 'Nothing to expose in this field.'
    assert 'Gaps, named exactly' not in t and 'Gaps found' not in t and 'Answer key' not in t
    pg.context.close()

    # perfect solve on all 32 stories: zero gaps, strong points, counts add up, no banned wording
    n = 0
    for shape in ('clean', 'mismatch', 'occupation', 'hit'):
        for v in range(4):
            for risky in (False, True):
                pg = new_page(b); cid = open_case(pg, shape, v, risky, seed=3 + v); c = case_of(pg, cid)
                solve_conceal(pg, c); t = pg.inner_text('#app')
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:600])
                ng = sum(1 for r in c['pic'] if r['kind'] == 'gap')
                assert ('Gaps found' in t) and re.search(r'Gaps found\s*%d' % ng, t), (shape, v, risky, ng)
                assert not BANNED.search(t), BANNED.search(t).group(0)
                assert 'undefined' not in t and not pg.errs
                n += 1; pg.context.close()
    print('conceal perfect solves', n)

    # honest oddity marked as a gap is a named error
    pg = new_page(b); cid = open_case(pg, 'clean', 2, False, seed=9); c = case_of(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']:
        k = 'gap' if r['kind'] == 'odd' else r['kind']
        pg.check('#b-cm_%s_kind__%s' % (r['key'], k))
        if k == 'gap': pg.select_option('#b-cm_%s_rec' % r['key'], 'sup')
    assert pg.locator('#submit').is_enabled(); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    t = pg.inner_text('#app')
    assert 'Marking an honest oddity as a gap is an error' in t and re.search(r'Honest oddities wrongly marked as gaps\s*1', t), t[:900]
    assert pg.evaluate("KYC.ATT.d1.slice(-1)[0].c.wrongOdd") == 1 and pg.evaluate("KYC.ATT.d1.slice(-1)[0].seat") == 'conceal'
    pg.context.close()

    # missed gaps and a wrong record are named, with the record that shows each one
    pg = new_page(b); cid = open_case(pg, 'mismatch', 2, True, seed=9); c = case_of(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']:
        if r['kind'] == 'gap': pg.check('#b-cm_%s_kind__gap' % r['key']); pg.select_option('#b-cm_%s_rec' % r['key'], 'form')
        else: pg.check('#b-cm_%s_kind__match' % r['key'])
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); t = pg.inner_text('#app')
    assert 'A gap is only useful if you can say which record shows it' in t and 'Civil registry record' in t and re.search(r'Gaps found with the wrong record\s*1', t)
    pg.context.close()
    pg = new_page(b); cid = open_case(pg, 'occupation', 0, True, seed=9); c = case_of(pg, cid)
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.wait_for_selector('.maprow')
    for r in c['pic']: pg.check('#b-cm_%s_kind__match' % r['key'])
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); t = pg.inner_text('#app')
    assert 'Shown by:' in t and re.search(r'Gaps missed\s*1', t) and 'Marked as matching' in t
    # same case, same truth in the Analyst seat: switching seats shows the same case id and saved work stays separate
    pg.click('[data-act="seat"][data-seat="analyst"]'); pg.wait_for_selector('.cw .strip'); assert cid in pg.inner_text('#app') and 'Result for' not in pg.inner_text('#app')
    assert pg.evaluate("Object.keys(KYC.WORK.d1)").count(cid + '|analyst') == 1 and pg.evaluate("Object.keys(KYC.WORK.d1)").count(cid + '|conceal') == 1
    pg.context.close()
    # scorecard shows the seat card with its three counts
    pg = new_page(b); cid = open_case(pg, 'clean', 0, True); c = case_of(pg, cid); solve_conceal(pg, c)
    pg.click('[data-act="go"][data-view="score"]'); t = pg.inner_text('#app')
    assert 'Concealer\'s view' in t and 'Gaps found' in t and 'Gaps missed' in t and 'Honest oddities wrongly marked' in t and 'Repeated misses by type' in t
    pg.context.close(); b.close()
print('conceal ok')
