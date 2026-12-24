import { describe, it, expect } from 'vitest'
import { projectGrowth } from './growthProjection.js'

const values = (cagr) => projectGrowth(cagr, 2026).map((p) => p.growth)

describe('projectGrowth', () => {
  it('compounds the CAGR over five years from an index of 100', () => {
    expect(projectGrowth('10', 2026)).toEqual([
      { year: 2026, growth: 100 },
      { year: 2027, growth: 110 },
      { year: 2028, growth: 121 },
      { year: 2029, growth: 133.1 },
      { year: 2030, growth: 146.4 },
    ])
  })

  it('reads numbers, percent signs and decimals', () => {
    expect(values(50)).toEqual([100, 150, 225, 337.5, 506.3])
    expect(values('50%')).toEqual(values(50))
    expect(values('12.5')).toEqual([100, 112.5, 126.6, 142.4, 160.2])
  })

  it('projects a decline for a negative CAGR', () => {
    expect(values('-10')).toEqual([100, 90, 81, 72.9, 65.6])
  })

  it('falls back to 20% when the CAGR is missing, unreadable or 0', () => {
    const fallback = [100, 120, 144, 172.8, 207.4]
    for (const cagr of [undefined, null, '', 'N/A', 0, '0%']) {
      expect(values(cagr)).toEqual(fallback)
    }
  })

  it('takes the number of years', () => {
    expect(projectGrowth('10', 2026, 2)).toHaveLength(2)
  })
})
