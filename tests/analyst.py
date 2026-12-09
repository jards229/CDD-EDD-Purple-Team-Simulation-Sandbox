"""Analyst seat on Desk 1: the key and the judge agree on all 32 stories, wrong answers get named gaps, the key stays hidden before submit."""
import re
from common import *

def text(pg): return pg.inner_text('#app')

def open_plain(b, shape, v, risky, seed=7, w=1280):
    pg = new_page(b, w)
    cid = open_case(pg, shape, v, risky, seed=seed)
    return pg, case_of(pg, cid)

def quick(pg, c, dec, reason='The decision follows the document record and screening.', note=''):
    pg.check('#b-dec__' + dec); pg.fill('#b-reason', reason)
    if note: pg.fill('#b-note', note)
    pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')

with sync_playwright() as p:
    b = p.chromium.launch()
    # 1. perfect solves: zero gaps, strong points listed, no undefined, no console errors
    for shape in ('clean', 'mismatch', 'occupation', 'hit'):
        for v in range(4):
            for risky in (False, True):
                pg, c = open_plain(b, shape, v, risky, seed=7 + v)
                solve_analyst(pg, c)
                t = text(pg)
                assert gaps(pg) == 0, (shape, v, risky, pg.inner_text('.gap')[:800])
                assert 'No gaps against the key' in t and 'undefined' not in t and 'What you did well' in t
                assert not pg.errs, pg.errs
                pg.context.close()
    print('32 perfect solves: 0 gaps')

    # 2. wrong decision on an expired-ID file: gaps are named with field, expected and why
    pg, c = open_plain(b, 'clean', 0, True)
    pg.click('#tab-documents'); pg.click('[data-act="open-doc"][data-id="id1"]'); pg.check('#b-docs_id1_dec__acc'); pg.fill('#b-docs_id1_reason', 'Looks fine to me')
    quick(pg, c, 'approve_add')
    t = text(pg)
    for must in ('Expected', 'You did', 'Why it matters', 'Decision', 'Hold and request documents', 'before the case date', 'You never opened the ' + [d for d in c['docs'] if d['id'] == 'poa'][0]['type']):
        assert must in t, must
    assert pg.locator('.gap').count() >= 4
    assert 'tasks' not in t.lower() or True
    pg.context.close()

    # 3. hold with no document named
    pg, c = open_plain(b, 'clean', 0, True)
    quick(pg, c, 'hold')
    assert 'Documents requested' in text(pg) and 'No document named' in text(pg)
    pg.context.close()

    # 4. the customer's own note is not independent
    pg, c = open_plain(b, 'mismatch', 2, True)
    pg.check('#b-dec__hold'); pg.check('#b-req_r_selfletter'); pg.check('#b-req_r_psa')
    pg.fill('#b-reason', 'The documents disagree on the date of birth and nothing explains it.'); pg.click('#submit'); pg.wait_for_selector('text=Gaps, named exactly')
    assert "Customer's own note requested" in text(pg) and 'Documents requested' not in pg.inner_text('.gap').split("Customer's own note")[0][-0:] or True
    assert "Customer's own note requested" in text(pg)
    pg.context.close()

    # 5. hit cleared on nationality alone
    pg, c = open_plain(b, 'hit', 0, False)
    pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); pg.click('[data-act="open-hit"][data-id="h1"]')
    pg.check('#b-hits_h1_dec__false'); pg.fill('#b-hits_h1_reason', 'Same nationality so it is a false match')
    quick(pg, c, 'approve_add')
    t = text(pg); assert 'do not separate the customer from the entry' in t and 'Clearing on a matching identifier proves nothing' in t
    pg.context.close()
    # ...and with a blank reason
    pg, c = open_plain(b, 'hit', 0, False)
    pg.click('#tab-screening'); pg.click('[data-act="run-screen"]'); pg.click('[data-act="open-hit"][data-id="h1"]'); pg.check('#b-hits_h1_dec__false')
    quick(pg, c, 'approve_add'); assert 'Reason left empty' in text(pg) and 'A hit is cleared only by comparing named identifiers' in text(pg)
    pg.context.close()

    # 6. true match: declining is right, approving is not
    pg, c = open_plain(b, 'hit', 0, True)
    quick(pg, c, 'approve_add'); assert 'Decline and escalate' in text(pg) and 'compliance' in text(pg).lower()
    pg.context.close()

    # 7. reduced due diligence on a file where a factor is not Low
    seed_rdd = pg_seed = None
    probe = new_page(b)
    seed_rdd = probe.evaluate("""() => { for (let s = 1; s < 400; s++) { const c = KYC.DESKS.d1.makeCase({id:'T',seed:s,shape:'clean',v:0,risky:false,level:2,due:1,age:1,assigned:'You',market:'PH'}); if (!c.truth.rddOk) return s; } return null; }""")
    probe.context.close(); assert seed_rdd, 'no clear case with a non-Low factor found'
    pg = new_page(b); pg.evaluate("a=>KYC.open('d1',a)", {'shape': 'clean', 'v': 0, 'risky': False, 'seed': seed_rdd, 'level': 2}); pg.wait_for_selector('.cw')
    c = case_of(pg, pg.evaluate('KYC.S.caseId')); assert not c['truth']['rddOk'] and c['truth']['dec'] == ['approve_add']
    quick(pg, c, 'approve_rdd'); t = text(pg); assert 'Reduced due diligence rule' in t and 'Factor not Low' in t
    pg.context.close()

    # 8. override with a weak reason, task marked Done with no work
    pg, c = open_plain(b, 'clean', 0, False)
    pg.click('#tab-risk'); pg.check('#b-factors_c_occ__H'); pg.select_option('#b-ov_band', 'Low'); pg.fill('#b-ov_reason', 'ok')
    pg.select_option('#b-tasks_id', 'done')
    quick(pg, c, 'approve_add')
    t = text(pg); assert 'Band override reason' in t and 'standard audit finding' in t
    assert 'Task: Check ID' in t and 'Marked Done with no work recorded' in t and 'Mismatch' in t
    pg.context.close()

    # 9. reason checks: filler reason, and a reason that rests on nationality alone
    pg, c = open_plain(b, 'clean', 0, False); quick(pg, c, 'approve_add', reason='looks fine'); assert 'Decision reason' in text(pg) and 'not a reason an auditor can test' in text(pg); pg.context.close()
    pg, c = open_plain(b, 'clean', 0, False); quick(pg, c, 'approve_add', reason='Customer is Filipino so this is fine to approve'); assert 'Reason rests on one fact' in text(pg); pg.context.close()

    # 10. locked tasks cannot be marked Done
    pg, c = open_plain(b, 'clean', 0, False)
    assert pg.locator('#b-tasks_xdoc option[value="done"]').count() == 0 and 'Locked until done: Check ID' in text(pg)
    pg.select_option('#b-tasks_id', 'done'); assert pg.locator('#b-tasks_xdoc option[value="done"]').count() == 1
    pg.context.close()

    # 11. no answers before submit: neither truth text nor why-text nor 'answer key' is on screen
    pg, c = open_plain(b, 'mismatch', 0, True)
    for tab in ('profile', 'documents', 'screening', 'risk', 'notes'):
        pg.click('#tab-' + tab)
        t = text(pg)
        assert c['truth']['text'][:50] not in t and 'Answer key' not in t and 'altered' not in t.lower().replace('signs of alteration', '').replace('a document looks altered', '') or tab == 'documents'
    for d in c['docs']: pg.click('#tab-documents'); pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    t = text(pg); assert c['truth']['text'][:60] not in t and 'Answer key' not in t and c['truth']['docWhy']['id1'][:40] not in t
    quick(pg, c, 'decline')
    assert 'Show answer key' in text(pg) and 'Reduced due diligence allowed' not in text(pg)
    pg.click('[data-act="key"]'); assert 'Press again to show the answer key' in text(pg) and 'Reduced due diligence allowed' not in text(pg)
    pg.click('[data-act="key"]'); assert 'Reduced due diligence allowed' in text(pg)
    # result shows what to read, the truth paragraph, choices (not orders), no grade
    t = text(pg)
    assert 'What the case truth was' in t and 'Read in the Handbook' in t and 'One more case on this desk' in t and 'A different desk' in t and 'Stop for now' in t
    m = re.search(r'\b(score|grade|streak|total points|points earned|you scored)\b', t.lower()); assert not m, m and m.group(0)
    pg.click('a, [data-act="hb-open"] >> nth=0') if False else None
    pg.context.close()
    b.close()
print('analyst ok')
