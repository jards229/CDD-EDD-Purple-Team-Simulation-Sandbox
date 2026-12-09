"""Shared helpers for the KYC Desk tests. Each page gets its own browser context."""
import os
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/opt/pw-browsers')
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'index.html').as_uri()
SHOTS = ROOT / 'tests' / 'shots'
SHOTS.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright

def new_page(browser, width=1280, height=900, seed=11, market=None):
    ctx = browser.new_context(viewport={'width': width, 'height': height})
    pg = ctx.new_page()
    pg.errs = []
    pg.set_default_timeout(5000)
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.on('console', lambda m: pg.errs.append(m.text) if m.type == 'error' else None)
    pg.route('http*://**', lambda r: r.abort())
    url = PAGE + '?seed=%d' % seed + ('&market=' + market if market else '')
    pg.goto(url)
    pg.wait_for_selector('.dcard')
    return pg

def case_of(pg, cid):
    return pg.evaluate("id=>KYC.getCase('d1',id)", cid)

def open_case(pg, shape, v, risky, seed=5, level=2):
    pg.evaluate("a=>KYC.open('d1',a)", {'shape': shape, 'v': v, 'risky': risky, 'seed': seed, 'level': level})
    pg.wait_for_selector('.cw')
    return pg.evaluate("KYC.S.caseId")

IDENT_WORDS = {'dob': 'date of birth', 'nat': 'nationality', 'place': 'place', 'role': 'role'}

def solve_analyst(pg, c, tweak=None):
    """Fill a Desk 1 case exactly as the key expects, through the UI. tweak(step, c) may return True to skip a step."""
    T = c['truth']
    skip = lambda s: tweak and tweak(s, c)
    pg.click('#tab-documents')
    for d in c['docs']:
        pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
        if not skip('docs'):
            pg.check('#b-docs_%s_dec__%s' % (d['id'], T['docDec'][d['id']][0]))
            pg.fill('#b-docs_%s_reason' % d['id'], 'Compared the name, date and address with the form and the other documents.')
    if not skip('fields'):
        for k in ('name', 'dob', 'addr', 'emp'):
            pg.select_option('#b-fig_f_' + k, T['f'][k])
    if not skip('figs'):
        pg.fill('#b-fig_income', str(T['income'])); pg.fill('#b-fig_expected', str(T['expected']))
    if not skip('occ'):
        pg.select_option('#b-fig_occFit', T['occFit'])
    pg.click('#tab-screening')
    if not skip('screen'):
        pg.click('[data-act="run-screen"]')
        for h in c['hits']:
            th = T['hits'][h['id']]
            pg.click('[data-act="open-hit"][data-id="%s"]' % h['id'])
            pg.check('#b-hits_%s_dec__%s' % (h['id'], th['disp']))
            if th['disp'] == 'false': r = 'Compared ' + ' and '.join(IDENT_WORDS[k] for k in th['diff']) + ': they differ from the customer.'
            elif th['disp'] == 'possible': r = 'The entry has no date of birth or role, so nationality and place alone cannot clear it.'
            else: r = 'Date of birth, nationality and place all match the list entry.'
            pg.fill('#b-hits_%s_reason' % h['id'], r)
    pg.click('#tab-risk')
    if not skip('risk'):
        for f, al in T['fac'].items():
            pg.check('#b-factors_%s__%s' % (f, al[0]))
    pg.check('#b-dec__' + T['dec'][0])
    if T['dec'][0] == 'hold':
        for grp in T['req']: pg.check('#b-req_' + grp[0])
    pg.fill('#b-reason', 'The decision follows the document record and the screening result for this file.')
    pg.fill('#b-note', 'What I checked: ID, bill and form. What I found: see the field comparison. What I decided: as chosen. Why: the document record.')
    if not skip('esc'):
        pg.check('#b-esc__' + ('yes' if T['esc'] else 'no'))
        if T['esc']: pg.fill('#b-escNote', 'The screening record shows a confirmed match or an altered document. I recommend senior review and compliance action.')
    if not skip('tasks'):
        for t in ('id', 'occ', 'screen', 'xdoc', 'addr', 'exp', 'rate', 'decide'):
            pg.select_option('#b-tasks_' + t, 'done')
    pg.click('#submit')
    pg.wait_for_selector('text=Gaps, named exactly')

def solve_conceal(pg, c):
    pg.click('[data-act="seat"][data-seat="conceal"]')
    pg.wait_for_selector('.maprow')
    for r in c['pic']:
        pg.check('#b-cm_%s_kind__%s' % (r['key'], r['kind']))
        if r['kind'] == 'gap':
            pg.select_option('#b-cm_%s_rec' % r['key'], r['rec'][0])
    pg.click('#submit')
    pg.wait_for_selector('text=Gaps, named exactly')

def gaps(pg):
    return pg.locator('.gap').count()

def case2(pg, cid):
    return pg.evaluate("id=>KYC.getCase('d2',id)", cid)

def open_case2(pg, shape, v, risky, seed=5, level=2):
    pg.evaluate("a=>KYC.open('d2',a)", {'shape': shape, 'v': v, 'risky': risky, 'seed': seed, 'level': level})
    pg.wait_for_selector('.cw')
    return pg.evaluate("KYC.S.caseId")

def solve_analyst2(pg, c, tweak=None):
    """Fill a Desk 2 case exactly as the key expects, through the UI. tweak(step, c) may return True to skip a step."""
    T = c['truth']; O = T['own']
    skip = lambda s: tweak and tweak(s, c)
    pg.click('#tab-documents')
    for d in c['docs']:
        pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
        if not skip('docs'):
            pg.check('#b-docs_%s_dec__%s' % (d['id'], T['docDec'][d['id']][0]))
            pg.fill('#b-docs_%s_reason' % d['id'], 'Compared the names, the shares and the dates with the other papers in the file.')
    pg.click('#tab-ownership')
    if not skip('own'):
        for p in O['persons']:
            pg.fill('#b-own_%s_pct' % p['id'], str(O['pct'][p['id']])); pg.select_option('#b-own_%s_basis' % p['id'], O['basis'][p['id']])
        for x in O['corps']:
            pg.select_option('#b-own_%s_state' % x['id'], x['state'])
    if not skip('fields'):
        for k in ('cname', 'addr', 'bo', 'sig'): pg.select_option('#b-fig_f_' + k, T['f'][k])
    if not skip('figs'):
        pg.fill('#b-fig_cap', str(T['cap'])); pg.fill('#b-fig_expected', str(T['expected']))
    pg.click('#tab-screening')
    if not skip('screen'):
        pg.click('[data-act="run-screen"]')
        for h in c['hits']:
            th = T['hits'][h['id']]
            pg.click('[data-act="open-hit"][data-id="%s"]' % h['id'])
            pg.check('#b-hits_%s_dec__%s' % (h['id'], th['disp']))
            if th['disp'] == 'false': r = 'Compared ' + ' and '.join(IDENT_WORDS[k] for k in th['diff']) + ': they differ from the person on file.'
            elif th['disp'] == 'possible': r = 'The entry has no date of birth or role, so nationality and place alone cannot clear it.'
            else: r = 'Date of birth, nationality and place all match the list entry.'
            pg.fill('#b-hits_%s_reason' % h['id'], r)
    pg.click('#tab-risk')
    if not skip('risk'):
        for f, al in T['fac'].items(): pg.check('#b-factors_%s__%s' % (f, al[0]))
    pg.check('#b-dec__' + T['dec'][0])
    if T['dec'][0] in ('hold', 'approve_cond'):
        for grp in T['req']: pg.check('#b-req_' + grp[0])
    pg.fill('#b-reason', 'The decision follows the shareholder list, the declaration and the screening result for this file.')
    pg.fill('#b-note', 'What I checked: the papers and the ownership. What I found: see the field comparison. What I decided: as chosen. Why: the document record.')
    if not skip('esc'):
        pg.check('#b-esc__' + ('yes' if T['esc'] else 'no'))
        if T['esc']: pg.fill('#b-escNote', 'The screening record shows a confirmed match on an owner. I recommend senior review and compliance action.')
    if not skip('tasks'):
        for t in ('reg', 'own', 'trace', 'ctrl', 'verify', 'screen', 'rate', 'decide'): pg.select_option('#b-tasks_' + t, 'done')
    pg.click('#submit')
    pg.wait_for_selector('text=Gaps, named exactly')

def case3(pg, cid):
    return pg.evaluate("id=>KYC.getCase('d3',id)", cid)

def open_case3(pg, shape, v, risky, seed=5, level=2):
    pg.evaluate("a=>KYC.open('d3',a)", {'shape': shape, 'v': v, 'risky': risky, 'seed': seed, 'level': level})
    pg.wait_for_selector('.cw')
    return pg.evaluate("KYC.S.caseId")

def ap_note(c):
    n = c['cust']['name'].split(' ')
    return ('%s %s: EDD applies because of the PEP link, large wealth or the cash business. I verified each document against its claim and checked the screening result. '
            'I could not verify any part of a claim that the evidence does not cover. The residual risk is medium after enhanced monitoring. I recommend the decision as chosen, based on the document record.') % (n[0], n[-1])

def solve_analyst3(pg, c, tweak=None):
    """Fill a Desk 3 case exactly as the key expects, through the UI. tweak(step, c) may return True to skip a step."""
    T = c['truth']
    skip = lambda s: tweak and tweak(s, c)
    pg.click('#tab-evidence')
    for d in c['docs']:
        pg.click('[data-act="open-doc"][data-id="%s"]' % d['id'])
    if not skip('claims'):
        for cl in c['claims']:
            t = T['cl'][cl['id']]
            pg.select_option('#b-ev_%s_doc' % cl['id'], t['doc'])
            pg.select_option('#b-ev_%s_res' % cl['id'], t['res'])
            pg.fill('#b-ev_%s_amt' % cl['id'], str(t['supported']))
    pg.click('#tab-screening')
    if not skip('screen'):
        pg.click('[data-act="run-screen"]')
        for h in c['hits']:
            th = T['hits'][h['id']]
            pg.click('[data-act="open-hit"][data-id="%s"]' % h['id'])
            pg.check('#b-hits_%s_dec__%s' % (h['id'], th['disp']))
            if th['disp'] == 'false': r = 'Compared ' + ' and '.join(IDENT_WORDS[k] for k in th['diff']) + ': they differ from the person on file.'
            elif th['disp'] == 'possible': r = 'The entry has no date of birth or role, so nationality and place alone cannot clear it.'
            else: r = 'Date of birth, nationality and place all match the list entry.'
            pg.fill('#b-hits_%s_reason' % h['id'], r)
    if not skip('trig'): pg.select_option('#b-fig_trig', T['trig'])
    if not skip('pep'): pg.select_option('#b-fig_pep', T['pep'])
    if not skip('figs'):
        pg.fill('#b-fig_deposit', str(T['deposit'])); pg.fill('#b-fig_networth', str(T['networth']))
    pg.check('#b-dec__' + T['dec'][0])
    if T['dec'][0] == 'approve_after':
        for grp in T['req']: pg.check('#b-req_' + grp[0])
    pg.fill('#b-reason', 'The decision follows the document record for each claim and the screening result for this file.')
    pg.fill('#b-note', 'What I checked: each claim against its document. What I found: see the evidence tab. What I decided: as chosen. Why: the document record.')
    if not skip('esc'):
        pg.check('#b-esc__' + ('yes' if T['esc'] else 'no'))
        if T['esc']: pg.fill('#b-escNote', ap_note(c))
    if not skip('tasks'):
        for t in ('trig', 'pep', 'sof', 'sow', 'match', 'fit', 'screen', 'note', 'decide'): pg.select_option('#b-tasks_' + t, 'done')
    pg.click('#submit')
    pg.wait_for_selector('text=Gaps, named exactly')

def case4(pg, cid):
    return pg.evaluate("id=>KYC.getCase('d4',id)", cid)

def open_case4(pg, shape, v, risky, seed=5, level=2):
    pg.evaluate("a=>KYC.open('d4',a)", {'shape': shape, 'v': v, 'risky': risky, 'seed': seed, 'level': level})
    pg.wait_for_selector('.cw')
    return pg.evaluate("KYC.S.caseId")

TRG_IDS = ('addr', 'role', 'pep', 'media', 'activity', 'dormant')
REASON4 = 'The record in the file and the activity summary show this: the address, the role, the credits by month and the screening result support the decision.'

def solve_analyst4(pg, c, tweak=None):
    """Fill a Desk 4 case exactly as the key expects, through the UI. tweak(step, c) may return True to skip a step."""
    T = c['truth']
    skip = lambda s: tweak and tweak(s, c)
    if not skip('figs'):
        pg.select_option('#b-fig_prior', T['prior']); pg.fill('#b-fig_expected', str(T['expected'])); pg.fill('#b-fig_avg', str(T['avg']))
    if not skip('cmp'): pg.select_option('#b-fig_cmp', T['cmp'])
    pg.click('#tab-triggers')
    if not skip('trg'):
        for t in TRG_IDS: pg.check('#b-trg_%s__%s' % (t, 'yes' if T['trigs'][t] else 'no'))
    if not skip('upd'):
        for ch in c['changes']:
            k = ch['key']; pg.check('#b-chgup_%s__%s' % (k, 'update' if T['chg'][k]['sup'] else 'hold'))
    pg.click('#tab-screening')
    if not skip('screen'):
        pg.click('[data-act="run-screen"]')
        for h in c['hits']:
            th = T['hits'][h['id']]
            pg.click('[data-act="open-hit"][data-id="%s"]' % h['id'])
            pg.check('#b-hits_%s_dec__%s' % (h['id'], th['disp']))
            if th['disp'] == 'false': r = 'Compared ' + ' and '.join(IDENT_WORDS[k] for k in th['diff']) + ': they differ from the person on file.'
            elif th['disp'] == 'possible': r = 'The entry has no date of birth or role, so nationality and place alone cannot clear it.'
            else: r = 'Date of birth, nationality and place all match the list entry.'
            pg.fill('#b-hits_%s_reason' % h['id'], r)
    pg.click('#tab-risk')
    if not skip('risk'):
        for f, al in T['fac'].items(): pg.check('#b-factors_%s__%s' % (f, al[0]))
    pg.check('#b-dec__' + T['dec'][0])
    if T['dec'][0] == 'docs':
        for grp in T['req']: pg.check('#b-req_' + grp[0])
    pg.fill('#b-reason', REASON4)
    pg.fill('#b-note', 'What I checked: the file, the activity and the screening. What I found: see the triggers tab. What I decided: as chosen. Why: the record in the file.')
    if not skip('tasks'):
        for t in ('read', 'act', 'compare', 'trig', 'screen', 'update', 'rate', 'decide'): pg.select_option('#b-tasks_' + t, 'done')
    pg.click('#submit')
    pg.wait_for_selector('text=Gaps, named exactly')
