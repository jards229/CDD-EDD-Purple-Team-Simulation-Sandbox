"""House style: no em or en dashes anywhere, no 'undefined' or 'NaN' on any screen, no vendor names in the app."""
import re
from common import *
bad = [str(f.relative_to(ROOT)) for f in list(ROOT.glob('src/**/*')) + list(ROOT.glob('tests/*.py')) + [ROOT / 'CLAUDE.md', ROOT / 'README.md', ROOT / 'index.html', ROOT / 'build.py'] if f.is_file() and any(c in f.read_text(encoding='utf-8') for c in (chr(0x2014), chr(0x2013)))]
assert not bad, ('dash found in', bad)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = new_page(b)
    texts = []
    for view in ('home', 'score', 'settings'): pg.evaluate("v=>KYC.go(v)", view); texts.append(pg.inner_text('#app'))
    for ch in ('ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'terms'): pg.evaluate("c=>{KYC.S.hb.ch=c;KYC.go('handbook')}", ch); texts.append(pg.inner_text('#app'))
    texts.append(pg.text_content('#srclist'))
    for tx in texts: assert not re.search(r'undefined|NaN|\[object', tx), tx[:200]
    for shape in ('clean', 'mismatch', 'occupation', 'hit'):
        for v in range(4):
            for risky in (False, True):
                cid = open_case(pg, shape, v, risky, seed=20 + v); t = ''
                for tab in ('profile', 'documents', 'screening', 'risk', 'notes'):
                    pg.click('#tab-' + tab)
                    if tab == 'documents':
                        while pg.locator('[data-act="open-doc"]').count(): pg.locator('[data-act="open-doc"]').first.click()
                    if tab == 'screening' and pg.locator('[data-act="run-screen"]').count(): pg.click('[data-act="run-screen"]')
                    t += pg.inner_text('#app')
                assert not re.search(r'undefined|NaN|\[object', t), (shape, v, risky)
    # Desks 2 to 4: every tab of every story, honest and risky, shows no undefined or NaN
    for opener, dk in ((open_case2, 'd2'), (open_case3, 'd3'), (open_case4, 'd4')):
        shapes = pg.evaluate("d=>KYC.DESKS[d].shapes", dk)
        for shape in shapes:
            for v in range(4):
                for risky in (False, True):
                    opener(pg, shape, v, risky, seed=20 + v); t = ''
                    for i in range(pg.locator('[id^="tab-"]').count()):
                        pg.locator('[id^="tab-"]').nth(i).click()
                        while pg.locator('[data-act="open-doc"]').count(): pg.locator('[data-act="open-doc"]').first.click()
                        if pg.locator('[data-act="run-screen"]').count(): pg.click('[data-act="run-screen"]')
                        t += pg.inner_text('#app')
                    assert not re.search(r'undefined|NaN|\[object', t), (opener.__name__, shape, v, risky)
    assert not pg.errs, pg.errs; b.close()
print('text ok')
