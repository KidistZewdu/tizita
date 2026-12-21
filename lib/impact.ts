import { comparePlans, plateArea } from './model.ts'

export const allowance = { min: 12, initial: 36, max: 72 } as const

// The land denominator is just the occupied sites, excluding roads, public
// buildings and open plots. Keep the unrounded density until presentation.
export function estimateImpact(demand: number, perPerson: number = allowance.initial) {
  if (!Number.isInteger(perPerson) || perPerson < allowance.min || perPerson > allowance.max) {
    throw new RangeError('Use whole square metres within the experiment range.')
  }
  const {up, out} = comparePlans(demand)
  function estimate(plan: typeof up) {
    const capacity = Math.floor(plan.area / perPerson)
    return {
      ...plan,
      capacity,
      density: capacity * 10_000 / plan.footprint,
      green: plan.open * plateArea
    }
  }
  return {up: estimate(up), out: estimate(out)}
}
