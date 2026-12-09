"""Home, queue and workspace layout at 1280 and 390: no console errors, no 'undefined', no sideways scroll, 44px targets, sticky dock."""
from common import *
def noscroll(pg): return pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((1280, 900), (390, 844)):
        pg = new_page(b, w, h)
        t = pg.inner_text('#app')
        # home: four desk cards, each with plain description, practise line, seat switch, levels, handbook button; desks 2 to 4 are marked not built, never locked
        assert pg.locator('.dcard').count() == 4 and t.count('What you practise') == 4 and pg.locator('.seatsw').count() == 4 and pg.locator('select[data-lvl]').count() == 4
        assert 'Individual onboarding (CDD)' in t and 'Business onboarding (KYB and ownership)' in t and 'EDD file' in t and 'Periodic and trigger review' in t
        assert t.count('Open Handbook chapter') == 4 and t.count('Not built yet') == 2 and 'unlock' not in t.lower() and 'Locked' not in t
        assert [pg.locator('select[data-lvl="d1"] option').nth(i).inner_text() for i in range(4)] == ['1 Easy', '2 Normal', '3 Hard', '4 Mixed']
        assert noscroll(pg) and 'undefined' not in t
        # queue
        pg.click('[data-act="go"][data-view="queue"][data-desk="d1"]'); pg.wait_for_selector('table.rt')
        t = pg.inner_text('#app')
        for col in ('Case ID', 'Customer', 'Case type', 'Risk tier', 'Due', 'Age', 'Status', 'Assigned'):
            assert (col.lower() in pg.inner_text('thead').lower()) if w >= 760 else pg.locator('td[data-l="%s"]' % col).count() > 0, col
        for tab in ('Action required', 'In progress', 'Completed', 'All'): assert tab in t
        assert 'due in' in t or 'Overdue' in t or 'Due today' in t
        late = pg.locator('tr.late')
        if late.count(): assert 'Overdue by' in late.first.inner_text()
        assert noscroll(pg)
        # new random case adds a case; take next opens a case
        n0 = pg.locator('tbody tr').count()
        pg.click('[data-act="take-next"]'); pg.wait_for_selector('.cw'); cid = pg.evaluate('KYC.S.caseId')
        pg.click('[data-act="go"][data-view="queue"]'); pg.wait_for_selector('table.rt')
        assert 'In progress' in pg.inner_text('tr:has(button:text("%s"))' % cid)
        pg.click('[data-act="qtab"][data-q="In progress"]'); assert pg.locator('tbody tr').count() == 1
        pg.click('[data-act="qtab"][data-q="all"]'); pg.click('[data-act="open-case"][data-id="%s"]' % cid); pg.wait_for_selector('.cw')
        # workspace layout
        assert noscroll(pg)
        L, C, R = (pg.locator(s).bounding_box() for s in ('.pane.l' if w >= 1000 else '.strip', '.pane.c' if w >= 1000 else '[role=tablist]', '.pane.r' if w >= 1000 else '#dock'))
        if w >= 1000:
            assert abs(L['y'] - C['y']) < 25 and abs(C['y'] - R['y']) < 25 and L['x'] < C['x'] < R['x'], (L, C, R)
            pg.mouse.wheel(0, 900); pg.wait_for_timeout(200)
            assert pg.locator('.pane.l').bounding_box()['y'] >= -1 and pg.locator('.strip').is_visible()   # left area stays in view
            assert pg.locator('#tasks').get_attribute('open') is not None
        else:
            ys = pg.evaluate("['.strip','[role=tablist]','[aria-label=\"Decision panel\"]'].map(q=>document.querySelector(q).getBoundingClientRect().top+scrollY)")
            assert ys[0] < ys[1] < ys[2], ys                                   # stacked: customer, tabs, decision panel
            assert pg.locator('#tasks').get_attribute('open') is None         # task list is collapsed on a phone
            pg.click('#tasks summary'); assert pg.locator('#b-tasks_id').is_visible()
        pg.mouse.wheel(0, 500); pg.wait_for_timeout(200)
        d = pg.locator('#dock').bounding_box(); assert d and 0 < d['y'] and d['y'] + d['height'] <= h + 1, d   # dock stays on screen
        assert pg.is_disabled('#submit')
        # tabs: Ownership and Activity do not exist on Desk 1
        tabs = pg.locator('[role=tab][id^=tab-]').all_inner_texts(); assert tabs == ['Profile', 'Documents', 'Screening', 'Risk', 'Notes'], tabs
        # tap targets at 390: buttons, selects, inputs, textareas, radio labels
        if w == 390:
            pg.click('#tab-documents'); pg.click('[data-act="open-doc"] >> nth=0')
            small = pg.evaluate("""() => [...document.querySelectorAll('#app button, #app select, #app input[type=text], #app input[type=number], #app textarea, #app .rg label, #app summary')].filter(e => e.offsetParent && !e.classList.contains('sr')).map(e => [e.tagName + ' ' + (e.textContent || '').slice(0, 24), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 43)""")
            assert not small, small
        # strip fields
        s = pg.inner_text('.strip')
        for lab in ('Customer ID', 'Onboarding date', 'Declared purpose', 'Product requested', 'Branch or channel', 'Current rating', 'Prior rating', 'Prior cases', 'Reports filed'): assert lab in s, lab
        # elapsed time is quiet and on by default, no timer; timer mode is opt in
        assert 'Time on case' in pg.inner_text('#elapsed') and 'Time left' not in pg.inner_text('#app')
        assert not pg.errs, pg.errs
        pg.screenshot(path=str(SHOTS / ('ui%d.png' % w)))
        pg.context.close()
    # timer setting
    pg = new_page(b); pg.click('[data-act="go"][data-view="settings"]'); assert not pg.is_checked('#set-timer'); pg.check('#set-timer')
    pg.click('[data-act="go"][data-view="queue"]') if pg.locator('[data-act="go"][data-view="queue"]').count() else None
    pg.click('[data-act="go"][data-view="home"]'); pg.click('[data-act="go"][data-view="queue"][data-desk="d1"]'); pg.click('[data-act="take-next"]'); pg.wait_for_selector('.cw')
    assert 'Time left' in pg.inner_text('#elapsed'); pg.context.close()
    # new random case asks twice when work was entered; the old case and its work stay
    pg = new_page(b); cid = open_case(pg, 'clean', 0, False); pg.click('#tab-documents'); pg.click('[data-act="open-doc"] >> nth=0'); pg.fill('#b-reason', 'abc'); pg.click('[data-act="swap-case"]')
    assert 'Press again to swap this case' in pg.inner_text('.cwbar') and pg.evaluate('KYC.S.caseId') == cid
    pg.click('[data-act="swap-case"]'); pg.wait_for_selector('.cw'); assert pg.evaluate('KYC.S.caseId') != cid
    assert pg.evaluate("a=>!!KYC.WORK.d1[a+'|analyst']", cid) and pg.evaluate("a=>KYC.Q.d1.items.some(x=>x.id===a)", cid)
    pg.click('[data-act="go"][data-view="queue"]'); assert cid in pg.inner_text('#app')
    # a case with no work is swapped at once (no second press)
    pg.click('[data-act="open-case"] >> nth=-1'); pg.click('[data-act="swap-case"]'); pg.wait_for_selector('.cw'); assert pg.locator('text=Press again to swap').count() == 0
    pg.context.close()
    # unbuilt desks: no queue, but the Handbook chapter button still works
    pg = new_page(b); assert pg.locator('[data-view="queue"][data-desk="d3"]').is_disabled() and pg.locator('[data-view="queue"][data-desk="d2"]').is_enabled(); pg.click('.dcard:has-text("Desk 3") [data-act="hb-open"]'); assert 'Ch 5' in pg.inner_text('.hb'); pg.context.close()
    b.close()
print('ui ok')
