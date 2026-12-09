"""Seeded replay for Desks 2 to 4. Each fixed descriptor must rebuild the same case (hash of the whole case object), the same concealer rows and the same truth model.
Compares with tests/golden_desks234.json. Record only from a trusted build:  python3 tests/golden_more.py --record"""
import json, sys
from common import *
GOLD = ROOT / 'tests' / 'golden_desks234.json'
SUMMARY = r"""
(desk) => { const h = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); };
  const out = {}; const D = KYC.DESKS[desk];
  for (const market of ['PH', 'PHX']) for (const seed of [1, 2]) for (const shape of D.shapes) for (let v = 0; v < 4; v++) for (const risky of [false, true]) {
    const c = D.makeCase({id: 'G-' + desk, seed: seed * 131 + v, shape, v, risky, level: 2, due: 1, age: 1, assigned: 'You', market});
    out[[market, seed, shape, v, risky].join('|')] = [h(JSON.stringify(c)), h(JSON.stringify(c.truth)), c.pic.map(r => r.kind).join(',')].join('/');
  } return out; }
"""
def run():
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = new_page(b, seed=11)
        for d in ('d2', 'd3', 'd4'): out[d] = pg.evaluate(SUMMARY, d)
        b.close()
    return out
if '--record' in sys.argv:
    GOLD.write_text(json.dumps(run(), indent=0, sort_keys=True)); print('recorded', GOLD)
else:
    got, want = run(), json.loads(GOLD.read_text())
    n = 0
    for d in want:
        bad = [k for k in want[d] if got[d].get(k) != want[d][k]]
        assert not bad and got[d].keys() == want[d].keys(), (d, 'cases changed', bad[:5])
        n += len(want[d])
    print('golden desks 2 to 4 ok:', n, 'cases')
