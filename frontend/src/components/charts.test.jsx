import { cloneElement } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import { vi, describe, it, expect, afterEach } from 'vitest'
import MarketCard from './MarketCard'
import CompetitiveCard from './CompetitiveCard'
import FounderCard from './FounderCard'

// jsdom has no layout, so give each chart a fixed width in place of the
// responsive container. The chart itself is real Recharts.
vi.mock('recharts', async (importOriginal) => ({
  ...(await importOriginal()),
  ResponsiveContainer: ({ children, height }) => (
    <div data-testid="chart-container">{cloneElement(children, { width: 600, height })}</div>
  ),
}))

afterEach(cleanup)

const charts = () => screen.queryAllByTestId('chart-container')

describe('MarketCard charts', () => {
  it('shows the tier breakdown and growth projection', () => {
    render(<MarketCard data={{ tam: '$4.2B', sam: '$1.1B', som: '$120M', cagr: '32' }} />)

    expect(screen.getByText('Market Tier Breakdown')).toBeTruthy()
    expect(screen.getByText('5-Year Growth Projection')).toBeTruthy()
    expect(charts()).toHaveLength(2)
    expect(charts()[0].querySelector('.recharts-bar')).toBeTruthy()
    expect(charts()[1].querySelector('.recharts-line')).toBeTruthy()
  })

  it('leaves out the tier breakdown when there are no market sizes', () => {
    render(<MarketCard data={{ cagr: '32' }} />)

    expect(screen.queryByText('Market Tier Breakdown')).toBeNull()
    expect(charts()).toHaveLength(1)
  })
})

describe('CompetitiveCard chart', () => {
  it('shows the positioning scatter chart', () => {
    const competitors = [{ name: 'Acme', marketSize: 7, featureCompleteness: 5, threatLevel: 6 }]
    render(<CompetitiveCard data={{ competitors }} />)

    expect(screen.getByText('Competitor Positioning')).toBeTruthy()
    expect(charts()).toHaveLength(1)
    expect(charts()[0].querySelector('.recharts-scatter')).toBeTruthy()
  })

  it('leaves it out when no competitor has both coordinates', () => {
    render(<CompetitiveCard data={{ competitors: [{ name: 'Acme', marketSize: 7 }] }} />)

    expect(screen.queryByText('Competitor Positioning')).toBeNull()
    expect(charts()).toHaveLength(0)
  })
})

describe('FounderCard chart', () => {
  it('shows the experience chart, with no estimate note when years are stated', () => {
    render(<FounderCard data={{ team: [{ name: 'Ada Lee', title: 'CEO', experience: '12 years' }] }} />)

    expect(screen.getByText('Experience Timeline')).toBeTruthy()
    expect(screen.queryByText(/Estimated years/)).toBeNull()
    expect(charts()).toHaveLength(1)
    expect(charts()[0].querySelector('.recharts-bar')).toBeTruthy()
  })

  it('says when years are estimated', () => {
    render(<FounderCard data={{ team: [{ name: 'Bo', title: 'CTO' }] }} />)

    expect(screen.getByText(/Estimated years/)).toBeTruthy()
    expect(charts()).toHaveLength(1)
  })

  it('leaves the chart out when there is no team', () => {
    render(<FounderCard data={{}} />)

    expect(screen.queryByText('Experience Timeline')).toBeNull()
    expect(charts()).toHaveLength(0)
  })
})
