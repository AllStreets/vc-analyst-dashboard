import { cloneElement } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect } from 'vitest'
import Dashboard from './Dashboard'
import CompetitiveCard from './CompetitiveCard'
import MarketCard from './MarketCard'
import FounderCard from './FounderCard'
import ThesisCard from './ThesisCard'

// jsdom has no layout, so ResponsiveContainer would measure 0x0 and draw nothing.
// Give each chart a fixed size instead.
vi.mock('recharts', async (importOriginal) => ({
  ...(await importOriginal()),
  ResponsiveContainer: ({ children }) => cloneElement(children, { width: 600, height: 300 }),
}))

// Shapes follow the prompt in backend/services/analysisService.js
const competitive = {
  competitors: [
    {
      name: 'Adyen',
      description: 'Global payment processor',
      positioning: 'Enterprise first',
      threatLevel: 8,
      marketSize: 7,
      featureCompleteness: 9,
    },
    {
      name: 'Mollie',
      description: 'European payments for small firms',
      positioning: 'SMB focused',
      threatLevel: 3,
      marketSize: 4,
      featureCompleteness: 6,
    },
  ],
  differentiation: 'Developer-first integration',
  marketPositioning: 'API platform',
}

const market = {
  tam: '$4.2B',
  sam: '$1.1B',
  som: '$120M',
  cagr: '25%',
  segments: ['Marketplaces', 'SaaS'],
  growthTrajectory: 'Online payments keep growing',
}

const founder = {
  team: [
    {
      name: 'Ada Park',
      title: 'CEO',
      background: 'Second-time founder',
      experience: '12 years in industry',
      skills: ['Sales', 'Product'],
    },
  ],
  trackRecord: 'One prior exit',
  trackRecordCounts: { exits: 1, failures: 0, years: 12 },
  domainExpertise: 'Deep payments background',
  founderMarketFit: 9,
}

const thesis = {
  recommendation: 'go',
  confidence: 82,
  highlights: ['Strong developer adoption'],
  risks: ['Margin pressure'],
  oneLiner: 'Back the developer-first payments platform',
}

const metadata = {
  confidenceCompetitive: 'high',
  confidenceMarket: 'medium',
  confidenceFounder: 'low',
}

const charts = (container) => container.querySelectorAll('.recharts-wrapper')

describe('CompetitiveCard', () => {
  it('renders full data', async () => {
    const { container } = render(<CompetitiveCard data={competitive} confidence="high" />)

    expect(screen.getByRole('heading', { name: 'Competitive Intelligence' })).toBeTruthy()
    expect(screen.getByText('high')).toBeTruthy()
    expect(screen.getByText('Developer-first integration')).toBeTruthy()
    expect(screen.getByText('Adyen')).toBeTruthy()
    expect(screen.getByText('SMB focused')).toBeTruthy()
    expect(screen.getByText('8/10')).toBeTruthy()
    expect(screen.getByText('Competitor Positioning')).toBeTruthy()
    expect(charts(container)).toHaveLength(1)

    expect(screen.queryByText('Global payment processor')).toBeNull()
    await userEvent.click(screen.getByText('Adyen'))
    expect(screen.getByText('Global payment processor')).toBeTruthy()
  })

  it.each([
    ['no data', undefined],
    ['an empty object', {}],
    ['a null competitor list', { competitors: null }],
  ])('renders the empty state with %s', (_, data) => {
    const { container } = render(<CompetitiveCard data={data} />)

    expect(screen.getByText('Market positioning analysis')).toBeTruthy()
    expect(screen.getByText('No competitor data available')).toBeTruthy()
    expect(charts(container)).toHaveLength(0)
  })

  it('lists a competitor without coordinates but leaves out the chart', () => {
    const { container } = render(<CompetitiveCard data={{ competitors: [{ name: 'Adyen' }] }} />)

    expect(screen.getByText('Adyen')).toBeTruthy()
    expect(screen.queryByText('Competitor Positioning')).toBeNull()
    expect(charts(container)).toHaveLength(0)
  })
})

describe('MarketCard', () => {
  it('renders full data', () => {
    const { container } = render(<MarketCard data={market} confidence="medium" />)

    expect(screen.getByRole('heading', { name: 'Market Sizing' })).toBeTruthy()
    expect(screen.getByText('medium')).toBeTruthy()
    for (const value of ['$4.2B', '$1.1B', '$120M']) {
      expect(screen.getByText(value)).toBeTruthy()
    }
    expect(screen.getByText('Market CAGR').nextElementSibling.textContent).toContain('25%')
    expect(screen.getByText('Marketplaces')).toBeTruthy()
    expect(screen.getByText('Online payments keep growing')).toBeTruthy()
    expect(screen.getByText('Market Tier Breakdown')).toBeTruthy()
    expect(screen.getByText('5-Year Growth Projection')).toBeTruthy()
    expect(charts(container)).toHaveLength(2)
  })

  it.each([
    ['no data', undefined],
    ['an empty object', {}],
  ])('renders placeholders with %s', (_, data) => {
    const { container } = render(<MarketCard data={data} />)

    expect(screen.getAllByText('N/A')).toHaveLength(3)
    expect(screen.queryByText('Market Tier Breakdown')).toBeNull()
    expect(screen.queryByText('Target Segments')).toBeNull()
    // The projection is still drawn, using the default growth rate
    expect(charts(container)).toHaveLength(1)
  })

  it('renders the values it has when others are missing or unreadable', () => {
    const { container } = render(<MarketCard data={{ tam: '$4.2B', sam: 'unknown' }} />)

    expect(screen.getByText('$4.2B')).toBeTruthy()
    expect(screen.getAllByText('N/A')).toHaveLength(2)
    expect(charts(container)).toHaveLength(2)
  })
})

describe('FounderCard', () => {
  it('renders full data', async () => {
    const { container } = render(<FounderCard data={founder} confidence="low" />)

    expect(screen.getByRole('heading', { name: 'Founder Evaluation' })).toBeTruthy()
    expect(screen.getByText('low')).toBeTruthy()
    expect(screen.getByText('9/10')).toBeTruthy()
    expect(screen.getByText('Ada Park')).toBeTruthy()
    expect(screen.getByText('Sales')).toBeTruthy()
    expect(screen.getByText('One prior exit')).toBeTruthy()
    expect(screen.getByText('Exits').previousElementSibling.textContent).toBe('1')
    expect(screen.getByText('Deep payments background')).toBeTruthy()
    expect(screen.queryByText(/Estimated years/)).toBeNull()
    expect(charts(container)).toHaveLength(1)

    await userEvent.click(screen.getByText('Ada Park'))
    expect(screen.getByText('Second-time founder')).toBeTruthy()
  })

  it.each([
    ['no data', undefined],
    ['an empty object', {}],
    ['a null team', { team: null, trackRecordCounts: null }],
  ])('renders the empty state with %s', (_, data) => {
    const { container } = render(<FounderCard data={data} />)

    expect(screen.getByText('No founder data available')).toBeTruthy()
    expect(screen.getByText('0/10')).toBeTruthy()
    expect(screen.queryByText('Track Record')).toBeNull()
    expect(charts(container)).toHaveLength(0)
  })

  it('renders a team member with no details and says the years are estimated', async () => {
    render(<FounderCard data={{ team: [{}] }} />)

    expect(screen.getByText('Unnamed')).toBeTruthy()
    expect(screen.getByText(/Estimated years/)).toBeTruthy()
    await userEvent.click(screen.getByText('Unnamed'))
    expect(screen.getByText('Unnamed')).toBeTruthy()
  })
})

describe('ThesisCard', () => {
  it('renders full data', () => {
    render(<ThesisCard data={thesis} />)

    expect(screen.getByRole('heading', { name: 'Investment Thesis' })).toBeTruthy()
    expect(screen.getByText('GO')).toBeTruthy()
    expect(screen.getByText('82%')).toBeTruthy()
    expect(screen.getByText('Back the developer-first payments platform')).toBeTruthy()
    expect(screen.getByText('Strong developer adoption')).toBeTruthy()
    expect(screen.getByText('Margin pressure')).toBeTruthy()
  })

  it.each([
    ['no data', undefined],
    ['an empty object', {}],
    ['null lists', { highlights: null, risks: null }],
  ])('falls back to WATCH with %s', (_, data) => {
    render(<ThesisCard data={data} />)

    expect(screen.getByText('WATCH')).toBeTruthy()
    expect(screen.getByText('0%')).toBeTruthy()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('renders a recommendation on its own', () => {
    render(<ThesisCard data={{ recommendation: 'No-Go' }} />)

    expect(screen.getByText('NO-GO')).toBeTruthy()
  })
})

describe('Dashboard', () => {
  const headings = () =>
    screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
  const allFour = [
    'Competitive Intelligence',
    'Market Sizing',
    'Founder Evaluation',
    'Investment Thesis',
  ]
  const cardHeader = (name) => within(screen.getByRole('heading', { name }).parentElement)

  it('renders all four cards, each with its own section and confidence', () => {
    render(<Dashboard data={{ competitive, market, founder, thesis, metadata }} />)

    expect(headings()).toEqual(allFour)
    expect(cardHeader('Competitive Intelligence').getByText('high')).toBeTruthy()
    expect(cardHeader('Market Sizing').getByText('medium')).toBeTruthy()
    expect(cardHeader('Founder Evaluation').getByText('low')).toBeTruthy()
    expect(screen.getByText('Adyen')).toBeTruthy()
    expect(screen.getByText('$4.2B')).toBeTruthy()
    expect(screen.getByText('Ada Park')).toBeTruthy()
    expect(screen.getByText('GO')).toBeTruthy()
  })

  it('renders all four cards from an empty analysis', () => {
    render(<Dashboard data={{}} />)

    expect(headings()).toEqual(allFour)
  })

  it('renders all four cards when only one section is present', () => {
    render(<Dashboard data={{ thesis }} />)

    expect(headings()).toEqual(allFour)
    expect(screen.getByText('No competitor data available')).toBeTruthy()
    expect(screen.getByText('GO')).toBeTruthy()
  })
})
