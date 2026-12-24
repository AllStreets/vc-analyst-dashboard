import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, afterEach } from 'vitest'
import CompetitiveCard from './CompetitiveCard'

// No coordinates, so the scatter plot is not drawn
const data = {
  competitors: [
    { name: 'Alpha', threatLevel: 7, description: 'Alpha profile' },
    { name: 'Bravo', threatLevel: 6 },
    { name: 'Charlie', threatLevel: 4 },
    { name: 'Delta', threatLevel: 3 },
    { name: 'Echo' },
  ],
}

const names = () => screen.queryAllByRole('heading', { level: 4 }).map((h) => h.textContent)
const press = (name) => userEvent.click(screen.getByRole('button', { name }))

describe('threat level filter', () => {
  afterEach(cleanup)

  it('shows only the competitors in the chosen band', async () => {
    render(<CompetitiveCard data={data} />)
    expect(names()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo'])

    await press(/^High/)
    expect(names()).toEqual(['Alpha'])
    await press(/^Medium/)
    expect(names()).toEqual(['Bravo', 'Charlie'])
    await press(/^Low/)
    expect(names()).toEqual(['Delta'])
    expect(screen.getByRole('button', { name: /^Low/ }).getAttribute('aria-pressed')).toBe('true')
    await press('All')
    expect(names()).toHaveLength(5)
  })

  it('works from the keyboard and keeps an expanded card expanded', async () => {
    render(<CompetitiveCard data={data} />)
    await userEvent.click(screen.getByText('Alpha'))
    screen.getByRole('button', { name: /^High/ }).focus()
    await userEvent.keyboard('{Enter}')

    expect(names()).toEqual(['Alpha'])
    expect(screen.getByText('Alpha profile')).toBeTruthy()
  })

  it('says so when a band is empty', async () => {
    render(<CompetitiveCard data={{ competitors: [{ name: 'Alpha', threatLevel: 9 }] }} />)
    await press(/^Low/)
    expect(screen.getByText('No competitors at this threat level')).toBeTruthy()
  })
})
