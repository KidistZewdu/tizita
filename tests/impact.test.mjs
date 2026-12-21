import test from 'node:test'
import assert from 'node:assert/strict'
import { allowance, estimateImpact } from '../lib/impact.ts'
import { plateArea, sites } from '../lib/model.ts'

test('the default comparison holds 192 places while freeing 864 square metres for planting', () => {
  const {up, out} = estimateImpact(36)
  assert.equal(up.capacity, 192)
  assert.equal(out.capacity, 192)
  assert.equal(up.green, 864)
  assert.equal(out.green, 0)
  assert.equal(Math.round(up.density), 1111)
  assert.equal(Math.round(out.density), 741)
})

test('capacity rounds down before computing density on developed land alone', () => {
  for (let demand = 1; demand <= 120; demand++) {
    for (const share of [allowance.min, 37, allowance.max]) {
      const {up, out} = estimateImpact(demand, share)
      assert.equal(up.capacity, out.capacity)
      assert.ok(up.density >= out.density)
      for (const p of [up, out]) {
        assert.equal(p.green + p.footprint, sites.length * plateArea)
        assert.ok(p.capacity * share <= p.area && (p.capacity + 1) * share > p.area)
        assert.equal(p.density, p.capacity * 10_000 / (plateArea * p.used))
      }
    }
  }
})

test('the model rejects invalid space allowances and floor demand', () => {
  for (const n of [0, allowance.min - 1, allowance.max + 1, 36.5, Infinity, NaN]) {
    assert.throws(() => estimateImpact(36, n), RangeError)
  }
  assert.throws(() => estimateImpact(121), RangeError)
})
