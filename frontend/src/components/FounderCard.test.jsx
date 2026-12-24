import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeAll, afterAll } from 'vitest'
import FounderCard from './FounderCard'

const data = {
  team: [
    {
      name: 'Jane Doe',
      title: 'CEO',
      background: 'Previously led payments at a regional bank.',
    },
  ],
}

describe('FounderCard', () => {
  // jsdom has no ResizeObserver, which the experience chart's container needs
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
  })
  afterAll(() => {
    vi.unstubAllGlobals()
  })

  it('shows a team member background on click and hides it on a second click', async () => {
    const user = userEvent.setup()
    render(<FounderCard data={data} confidence="High" />)
    const { background } = data.team[0]
    expect(screen.queryByText(background)).toBeNull()

    await user.click(screen.getByText('Jane Doe'))
    expect(screen.getByText(background)).toBeTruthy()

    await user.click(screen.getByText('Jane Doe'))
    expect(screen.queryByText(background)).toBeNull()
  })
})
