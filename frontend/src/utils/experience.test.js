import { describe, it, expect } from 'vitest'
import { statedYears, deriveExperience, buildExperienceData } from './experience.js'

describe('with a stated number', () => {
  it('reads the first number in the experience text', () => {
    expect(statedYears({ experience: '12 years in fintech' })).toBe(12)
    expect(statedYears({ experience: '15+ years, 3 startups' })).toBe(15)
  })

  it('prefers it over background keywords and title, including 0', () => {
    const member = { title: 'CEO', background: 'decades in banking' }
    expect(deriveExperience({ ...member, experience: '4 years' })).toEqual({ experience: 4, estimated: false })
    expect(deriveExperience({ ...member, experience: '0 years' })).toEqual({ experience: 0, estimated: false })
  })
})

describe('without a stated number', () => {
  const estimate = (experience) => ({ experience, estimated: true })

  it('has no stated years', () => {
    expect(statedYears({})).toBeNull()
    expect(statedYears({ experience: '' })).toBeNull()
    expect(statedYears({ experience: 'many years' })).toBeNull()
  })

  it.each([
    ['decades in banking', 20],
    ['20+ years in banking', 20],
    ['15+ years in banking', 15],
    ['10+ years in banking', 10],
    ['experienced operator', 8],
    ['second-time founder', 10],
  ])('estimates from the background "%s"', (background, years) => {
    expect(deriveExperience({ experience: 'many', background })).toEqual(estimate(years))
  })

  it.each([
    ['CEO', 10],
    ['Founder', 10],
    ['CTO', 8],
    ['VP Sales', 8],
    ['Designer', 5],
    [undefined, 5],
  ])('estimates from the title %s when the background says nothing', (title, years) => {
    expect(deriveExperience({ title, background: 'worked in retail' })).toEqual(estimate(years))
  })
})

describe('buildExperienceData', () => {
  it('labels each row with first name and first word of the title', () => {
    expect(
      buildExperienceData([{ name: 'Ada Lee', title: 'VP Sales', experience: '9 years' }, {}]),
    ).toEqual([
      { name: 'Ada (VP)', experience: 9, estimated: false },
      { name: 'Team (Team)', experience: 5, estimated: true },
    ])
  })

  it('returns no rows for an empty team', () => {
    expect(buildExperienceData([])).toEqual([])
  })
})
