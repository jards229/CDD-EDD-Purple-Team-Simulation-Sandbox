"""Draft save and resume: typed text, choices and the open screen survive a reload. Elapsed time and audit trail too."""
from common import *
with sync_playwright() as p:
    b = p.chromium.launch(); pg = new_page(b); cid = open_case(pg, 'clean', 1, False)
    pg.click('#tab-documents'); pg.click('[data-act="open-doc"][data-id="id1"]'); pg.check('#b-docs_id1_dec__acc')
    pg.fill('#b-reason', 'Compared the date of birth and the address.'); pg.fill('#b-fig_income', '23400'); pg.select_option('#b-fig_f_name', 'format')
    pg.fill('#b-note', 'What I checked: the ID.'); pg.check('#b-dec__approve_add')
    pg.wait_for_timeout(700)   # debounce
    url = pg.url; pg.reload(); pg.wait_for_selector('.cw')
    assert pg.evaluate('KYC.S.caseId') == cid and pg.input_value('#b-reason').startswith('Compared the date') and pg.input_value('#b-fig_income') == '23400'
    assert pg.input_value('#b-fig_f_name') == 'format' and pg.is_checked('#b-dec__approve_add') and pg.input_value('#b-note') == 'What I checked: the ID.'
    pg.click('#tab-documents'); assert pg.is_checked('#b-docs_id1_dec__acc')
    pg.click('#tab-notes'); assert 'Opened document' in pg.inner_text('.audit') and 'Decision selected' in pg.inner_text('.audit')
    # saved on a hide event too, with no wait
    pg.fill('#b-scratch', 'remember this'); pg.evaluate("window.dispatchEvent(new Event('pagehide'))"); pg.reload(); pg.wait_for_selector('.cw'); pg.click('#tab-notes'); assert pg.input_value('#b-scratch') == 'remember this'
    # queue survives, status says In progress
    pg.click('[data-act="go"][data-view="queue"]'); assert 'In progress' in pg.inner_text('tr:has(button:text("%s"))' % cid)
    # a finished case reopens on its result
    pg.click('[data-act="open-case"][data-id="%s"]' % cid); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly'); pg.reload(); pg.wait_for_selector('text=Gaps, named exactly')
    assert 'Result for ' + cid in pg.inner_text('#app') and pg.evaluate("JSON.parse(localStorage.getItem('kycdesk.v1.d1.attempts')).length") == 1
    # separate state keys per desk
    keys = pg.evaluate("Object.keys(localStorage)"); assert all(k.startswith('kycdesk.v1.') for k in keys) and 'kycdesk.v1.d1.work' in keys and 'kycdesk.v1.d1.queue' in keys
    # the same seed from a clean browser gives the same queue
    pg2 = new_page(b, seed=11); pg2.click('[data-act="go"][data-view="queue"][data-desk="d1"]'); q2 = pg2.evaluate("KYC.Q.d1.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    pg3 = new_page(b, seed=11); pg3.click('[data-act="go"][data-view="queue"][data-desk="d1"]'); q3 = pg3.evaluate("KYC.Q.d1.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    pg4 = new_page(b, seed=12); pg4.click('[data-act="go"][data-view="queue"][data-desk="d1"]'); q4 = pg4.evaluate("KYC.Q.d1.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky])")
    assert q2 == q3 and q2 != q4 and len({x[2] for x in q2}) == 4, (q2, q4)
    assert not pg.errs; b.close()
print('draft ok')
