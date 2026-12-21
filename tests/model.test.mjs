import test from 'node:test'
import assert from 'node:assert/strict'
import { sites, plan, baseFloors, plateArea } from '../lib/model.ts'

test('sites keep the modeled footprints separate', () => {
  for (let i = 0; i < sites.length; i++) for (const b of sites.slice(i + 1)) {
    const a = sites[i]
    assert.ok(Math.abs(a[0] - b[0]) >= 2.25 || Math.abs(a[1] - b[1]) >= 2)
  }
})
test('equal floor space and conserved site budget for every design year and demand', () => {
  for(let y=2026; y<=2050; y++) for (let d=1; d<=120; d++) {
    const a=plan(y,'compact',d), b=plan(y,'spread',d)
    assert.equal(a.area,b.area)
    assert.equal(a.area,plateArea * (baseFloors + Math.round(d * (y - 2026) / 24)))
    assert.ok(a.open>=b.open)
    for(const p of [a,b]) {
      assert.equal(p.used+p.open,sites.length)
      assert.ok(p.tallest<=6)
      assert.ok(p.floors.every(n=>n>=0&&Number.isInteger(n)))
    }
  }
})
test('the model is repeatable, bounded and monotone through the timeline',()=>{
  let total=0
  for (let y=1950; y<=2050; y++) {
    const p=plan(y,'compact',36)
    assert.deepEqual(plan(y,'compact',36),p)
    assert.ok(p.levels>=total)
    total=p.levels
  }
  assert.throws(()=>plan(2051,'compact',36))
  assert.throws(()=>plan(2050,'spread',0))
})
