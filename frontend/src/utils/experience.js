/**
 * The first whole number in the member's experience text, or null when
 * no number is stated.
 */
export function statedYears(member) {
  const match = member.experience ? member.experience.match(/(\d+)/) : null
  return match ? parseInt(match[1], 10) : null
}

/** Guess years from background keywords, then from job title. */
function estimateYears({ background, title }) {
  if (background) {
    if (background.includes('decades')) return 20
    if (background.includes('20+ years')) return 20
    if (background.includes('15+ years')) return 15
    if (background.includes('10+ years')) return 10
    if (background.includes('experienced')) return 8
    if (background.includes('founder')) return 10
  }
  if (title?.includes('CEO') || title?.includes('Founder')) return 10
  if (title?.includes('CTO') || title?.includes('VP')) return 8
  return 5
}

/**
 * Years of experience for one team member. `estimated` is true when the
 * figure is a guess, not a number the data states.
 */
export function deriveExperience(member) {
  const stated = statedYears(member)
  return stated === null
    ? { experience: estimateYears(member), estimated: true }
    : { experience: stated, estimated: false }
}

/** Rows for the experience bar chart, one per team member. */
export function buildExperienceData(team) {
  return team.map((member) => ({
    name: `${(member.name || 'Team').split(' ')[0]} (${member.title?.split(' ')[0] || 'Team'})`,
    ...deriveExperience(member),
  }))
}
