"""Handbook: chapters open from their desk and from results, search works, every source has a reliability tag, tags open the Sources list."""
from common import *
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (1280, 390):
        pg = new_page(b, w)
        t = pg.inner_text('#srclist')
        assert pg.locator('#srclist li').count() == 28
        for li in pg.locator('#srclist li').all():
            assert li.locator('.src').text_content().strip() in ('Primary', 'Secondary', 'Vendor') and li.locator('a[href^="https://"]').count() >= 1
        # from each desk card the right chapter opens
        for desk, ch in (('d1', 'Ch 1'), ('d2', 'Ch 3'), ('d3', 'Ch 5'), ('d4', 'Ch 6')):
            pg.click('[data-act="go"][data-view="home"]'); pg.click('.dcard:has-text("Desk %s") [data-act="hb-open"]' % desk[1])
            assert pg.inner_text('.hb h2').startswith(ch), (desk, pg.inner_text('.hb h2'))
        # built chapters open with sections, one worked example, a mistakes list and a terms box
        for ch in ('ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7'):
            pg.evaluate("c=>{KYC.S.hb.ch=c;KYC.go('handbook')}", ch)
            assert pg.locator('.hb .ex').count() == 1 and pg.locator('.hb .mis').count() == 1 and pg.locator('.hb .terms').count() == 1, ch
            assert pg.locator('.hb .src').count() >= (0 if ch == 'ch0' else 1)
            for chip in pg.locator('.hb .src').all(): assert chip.inner_text().split(':')[0] in ('Primary', 'Secondary', 'Vendor', 'Not verified'), chip.inner_text()
            assert pg.locator('.hb .chk').count() == pg.locator('.hb .src').count()
        # source chip opens the list and highlights the source
        pg.evaluate("c=>{KYC.S.hb.ch=c;KYC.go('handbook')}", 'ch4'); pg.locator('.hb .src').first.click()
        assert pg.evaluate("document.getElementById('sources').open") is True
        # search: finds expiry in Ch 1, nothing for gibberish, opens the section
        pg.fill('#hb-q', 'expiry'); assert 'Ch 1: What to check in a document' in pg.inner_text('#hb-res-wrap')
        pg.click('#hb-res-wrap [data-act="hb-open"] >> nth=0'); assert pg.inner_text('.hb h2').startswith('Ch 1') and pg.locator('.hb mark').count() >= 1
        pg.fill('#hb-q', 'zzzqqq'); assert '0 matches' in pg.inner_text('#hb-res-wrap')
        # terms index
        pg.click('[data-act="hb-terms"]'); t = pg.inner_text('.hb'); assert 'Index of terms' in t and 'Tipping off' in t and 'False match' in t
        # stub chapters open and say plainly that they are not written; nothing is locked
        pg.click('.hbnav button:has-text("Ch 8")'); h8 = pg.inner_text('.hb'); assert 'Glossary' in h8 and 'Predicate offence' in h8 and 'Check the primary text' in h8 and pg.locator('.hb .terms dt').count() >= 30 and 'not built yet' not in pg.inner_text('.hbnav')
        for ti in ('AMLA', 'AMLC', 'BSP', 'covered person', 'CDD', 'RDD', 'ADD', 'EDD', 'KYC', 'KYB', 'beneficial owner', 'UBO', 'PEP', 'RCA', 'SoF', 'SoW', 'risk rating', 'override', 'four-eyes', 'QA', 'trigger event', 'periodic review', 'adverse media', 'sanctions list', 'false match', 'possible match', 'true match', 'disposition', 'predicate offence', 'tipping off', 'shell company', 'nominee', 'professional enabler', 'fictitious identity'):
            assert ti.lower() in h8.lower(), ti
        pg.click('[data-act="hb-terms"]'); ix = pg.inner_text('.hb'); assert ix.count('Tipping off') == 1 and ix.count('AMLA') == 1 and 'Predicate offence' in ix
        # progress is local and optional
        pg.click('.hbnav button:has-text("Ch 2")'); pg.check('#hb-read'); pg.reload(); pg.wait_for_selector('.hb')
        assert pg.evaluate("JSON.parse(localStorage.getItem('kycdesk.v1.hbread')).ch2") is True
        assert pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0 and not pg.errs, pg.errs
        pg.context.close()
    # from inside a case the right chapter opens and the case is not touched; from a result the exact section opens
    pg = new_page(b); cid = open_case(pg, 'mismatch', 0, True); c = case_of(pg, cid)
    pg.click('.cwbar [data-act="hb-open"]'); assert pg.inner_text('.hb h2').startswith('Ch 1'); pg.click('text=Back to the case'); pg.wait_for_selector('.cw')
    pg.click('[data-act="seat"][data-seat="conceal"]'); pg.click('.cwbar [data-act="hb-open"]'); assert pg.inner_text('.hb h2').startswith('Ch 7'); pg.click('text=Back to the case'); pg.click('[data-act="seat"][data-seat="analyst"]')
    solve_analyst(pg, c, tweak=lambda s, c: s == 'docs'); assert gaps(pg) >= 1
    link = pg.locator('.gap [data-act="hb-open"]').first; sec = link.get_attribute('data-sec'); link.click()
    assert pg.evaluate("document.getElementById('sec-%s') !== null" % sec) and 'Back to the result' in pg.inner_text('#app'); pg.click('text=Back to the result'); pg.wait_for_selector('text=Gaps, named exactly')
    pg.context.close(); b.close()
print('handbook ok')
