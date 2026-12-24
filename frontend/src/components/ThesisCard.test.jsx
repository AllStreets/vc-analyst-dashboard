import { render, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import ThesisCard from './ThesisCard'

describe('risk gauge', () => {
  afterEach(cleanup)

  it.each([
    ['low', 'Low', '1'],
    ['Medium', 'Medium', '2'],
    ['high', 'High', '3'],
  ])('renders %s risk', (riskLevel, label, value) => {
    render(<ThesisCard data={{ riskLevel }} />)
    const meter = screen.getByRole('meter', { name: 'Risk level' })
    expect(meter.getAttribute('aria-valuenow')).toBe(value)
    expect(meter.getAttribute('aria-valuetext')).toBe(label)
    expect(screen.getByText(label)).toBeTruthy()
  })

  it('does not guess when the analysis has no risk level', () => {
    render(<ThesisCard data={{ recommendation: 'go', confidence: 90 }} />)
    expect(screen.getByText('Not rated')).toBeTruthy()
    expect(screen.queryByRole('meter')).toBeNull()
  })
})
