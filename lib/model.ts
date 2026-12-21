export type Pattern = 'compact' | 'spread'
export function building(i:number,n:number,year:number){
  if(!n)return 'grove'
  if(n===1&&year<1970+i%5*8&&i%3!==2)return 'tukul'
  if(n===1&&year<2010+i%4*10)return 'cottage'
  return year>2026?'solar':'apartment'
}
export const years = [1950, 1975, 2000, 2026, 2050] as const
export const plateArea = 9 * 8 // metres, hypothetical equivalent floor area on one site

// Layout is illustrative. Units are four metres. The market, sacred site and shore
// are reserved and outside the development parcels in both design scenarios.
export const sites: [number, number][] = [
  [-5.45,-2.1],[7,3.65],[6.9,-2.1],[-8.7,-2.1],[10.3,3.5],[-5.45,-5.45],
  [10.3,-2.1],[-8.65,-5.45],[7,-5.4],[2,-9.5],[13.7,3.55],[-1.55,-9.5],
  [10.3,-5.45],[7,-9.5],[-5,-9.5],[13.7,-2.1],[10.3,-9.5],[2,-12.8],
  [13.7,-5.45],[17.1,3.6],[-1.55,-12.8],[17.1,-2.1],[7,-12.8],[13.7,-9.5],
  [17.1,-5.4],[10.3,-12.8],[17.1,-9.5],[13.7,-12.8],[17.1,-12.8],[20.5,3.6],
  [13.7,7],[17.1,7],[20.5,7],[20.5,-2.1],[20.5,-5.4],[20.5,-9.5]
]
const datedPlans = [
  [1,1,1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,1,2,1,2,1,2,1,2,2,1,2,1,2,1,2,1,1,2],
  [1,2,3,1,2,2,3,1,4,3,2,3,2,4,2,3,3,2,4,2,2,2,3,4]
]
export const baseFloors = datedPlans[3].reduce((sum, value) => sum + value, 0)
export function plan(year: number, pattern: Pattern, growth: number) {
  if (!Number.isInteger(year) || year < 1950 || year > 2050 || !Number.isInteger(growth) || growth < 1 || growth > 120)
    throw new RangeError('Years 1950–2050 and 1–120 extra floors only')
  const index = years.findLastIndex(y => y <= Math.min(2026, year))
  const floors = sites.map((_, i) => datedPlans[index][i] ?? 0)
  if (index < 3) {
    const t = (year - years[index]) / (years[index + 1] - years[index])
    const upgrades: number[] = []
    datedPlans[index + 1].forEach((n, i) => {
      for (let k = floors[i]; k < n; k++) upgrades.push(i)
    })
    for (const i of upgrades.slice(0, Math.floor(t * upgrades.length))) floors[i]++
  } else {
    const demand = Math.round(growth * (year - 2026) / 24)
    // Same demand. Fill occupied sites up to six floors before using a new one,
    // or fill the lowest sites first (including lots still planted with trees).
    for (let j = 0; j < demand; j++) {
      const min = Math.min(...floors.filter(f => f < 6 && (pattern === 'spread' || f > 0)))
      const i = Number.isFinite(min) ? floors.lastIndexOf(min) : floors.indexOf(0)
      if (i < 0) throw new RangeError('Exceeds model capacity')
      floors[i]++
    }
  }
  const used = floors.filter(Boolean).length
  const levels = floors.reduce((a, b) => a + b, 0)
  return { floors, used, open: sites.length - used, levels, footprint: used * plateArea,
    area: levels * plateArea, tallest: Math.max(...floors) }
}

export function comparePlans(demand:number) {
  const up=plan(2050,'compact',demand)
  const out=plan(2050,'spread',demand)
  return {up,out,difference:out.footprint-up.footprint}
}
