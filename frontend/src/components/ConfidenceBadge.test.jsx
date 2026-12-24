import { render, screen, cleanup } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import ConfidenceBadge from './ConfidenceBadge'

describe('ConfidenceBadge', () => {
  afterEach(cleanup)

  it.each([
    ['high', 'High confidence'],
    ['medium', 'Medium confidence'],
    ['low', 'Low confidence'],
    [' High ', 'High confidence'],
    [undefined, 'Confidence unknown'],
    [null, 'Confidence unknown'],
    ['', 'Confidence unknown'],
    ['very high', 'Confidence unknown'],
    ['constructor', 'Confidence unknown'],
  ])('renders %j as "%s"', (level, label) => {
    render(<ConfidenceBadge level={level} />)
    expect(screen.getByText(label)).toBeTruthy()
  })
})
