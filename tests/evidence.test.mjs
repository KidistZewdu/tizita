import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareYears, observations } from '../lib/evidence.ts'

test('built-up area uses the four published image years and the full 35-year span', () => {
  assert.deepEqual(observations.map(({ year, ha }) => [year, ha]), [
    [1984, 243.94], [1994, 357.56], [2009, 1768.09], [2019, 2529.98],
  ])
  const result = compareYears(1984, 2019)
  assert.equal(result.years, 35)
  assert.equal(result.changeHa, 2286.04)
  assert.equal(result.changePct.toFixed(2), '937.13')
  assert.equal(result.factor.toFixed(2), '10.37')
  assert.equal(result.annualPct.toFixed(2), '6.91')
})

test('compound rates recover each endpoint across unequal observation intervals', () => {
  for (const first of observations) {
    for (const last of observations.filter(p => p.year > first.year)) {
      const { annualPct } = compareYears(first.year, last.year)
      const impliedArea = first.ha * (1 + annualPct / 100) ** (last.year - first.year)
      assert.ok(Math.abs(impliedArea - last.ha) < 1e-8)
    }
  }
})

test('unobserved years, reversed dates and zero intervals cannot produce evidence', () => {
  for (const [from, to] of [[1950, 2019], [1994, 2000], [2019, 2026], [2019, 2050], [2019, 1984], [2009, 2009]]) {
    assert.throws(() => compareYears(from, to), RangeError)
  }
})
