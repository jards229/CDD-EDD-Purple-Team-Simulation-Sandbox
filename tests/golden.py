"""Seeded replay. Rebuilds fixed cases and a fixed queue and compares them, plus the text of four result screens, with tests/golden_desk1.json.
Record only from a trusted build:  python3 tests/golden.py --record"""
import json, sys
from common import *
GOLD = ROOT / 'tests' / 'golden_desk1.json'
SUMMARY = r"""
() => { const out = {cases: {}, queue: null}; 
  for (const market of ['PH', 'PHX']) for (const seed of [1, 2, 3]) for (const shape of ['clean','mismatch','occupation','hit']) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const c = KYC.DESKS.d1.makeCase({id:'G-1', seed: seed * 101 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: 'You', market});
    out.cases[[market, seed, shape, v, risky].join('|')] = [c.cust.name, c.cust.custId, c.today, c.docs.map(d => [d.id, d.number, d.name, d.dob, d.expiry, d.address, d.note].join('~')).join(';'), c.form.map(r => r[1]).join(';'), c.hits.map(h => [h.matched, h.list, h.strength, h.dob].join('~')).join(';'), JSON.stringify(c.truth.dec), JSON.stringify(c.truth.req), JSON.stringify(c.truth.f), c.pic.map(r => r.kind).join(','), c.truth.text];
  } return out; }
"""
def run():
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = new_page(b, seed=11)
        out = pg.evaluate(SUMMARY)
        pg.click('[data-act="go"][data-view="queue"][data-desk="d1"]')
        out['queue'] = pg.evaluate("KYC.Q.d1.items.map(x=>[x.id,x.seed,x.shape,x.v,x.risky,x.due,x.age,x.assigned])")
        out['results'] = {}
        for i, (shape, v, risky) in enumerate((('clean', 0, True), ('mismatch', 2, True), ('occupation', 3, False), ('hit', 1, True))):
            pg2 = new_page(b, seed=11); cid = open_case(pg2, shape, v, risky, seed=40 + i); c = case_of(pg2, cid)
            solve_analyst(pg2, c, tweak=lambda s, c: s in ('docs', 'fields', 'tasks')); out['results'][shape + str(v)] = pg2.inner_text('#app').split('Answer key')[0]
            pg2.context.close()
        b.close()
    return out
if '--record' in sys.argv:
    GOLD.write_text(json.dumps(run(), indent=0, sort_keys=True)); print('recorded', GOLD)
else:
    got, want = run(), json.loads(GOLD.read_text())
    assert got['queue'] == want['queue'], 'queue changed'
    bad = [k for k in want['cases'] if got['cases'].get(k) != want['cases'][k]]
    assert not bad and got['cases'].keys() == want['cases'].keys(), ('cases changed', bad[:5])
    badr = [k for k in want['results'] if got['results'][k] != want['results'][k]]
    assert not badr, ('result screens changed', badr)
    print('golden ok:', len(want['cases']), 'cases,', len(want['results']), 'result screens')
