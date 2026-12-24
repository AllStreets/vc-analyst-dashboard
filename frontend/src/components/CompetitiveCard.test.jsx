import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import CompetitiveCard from './CompetitiveCard'

const data = {
  competitors: [
    {
      name: 'Acme Pay',
      positioning: 'Enterprise incumbent',
      threatLevel: 8,
      description: 'Sells bundled billing to large banks.',
    },
  ],
}

describe('CompetitiveCard', () => {
  it('shows a competitor description on click and hides it on a second click', async () => {
    const user = userEvent.setup()
    render(<CompetitiveCard data={data} confidence="High" />)
    const description = data.competitors[0].description
    expect(screen.queryByText(description)).toBeNull()

    await user.click(screen.getByText('Acme Pay'))
    expect(screen.getByText(description)).toBeTruthy()

    await user.click(screen.getByText('Acme Pay'))
    expect(screen.queryByText(description)).toBeNull()
  })
})
