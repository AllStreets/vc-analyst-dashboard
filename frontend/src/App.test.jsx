import { render, screen, waitFor, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import App from './App'

vi.mock('./components/Dashboard', () => ({
  default: ({ data }) => <div data-testid="dashboard">{data.name}</div>,
}))

const placeholder = /Enter startup name/

function deferred() {
  let resolve
  const promise = new Promise((r) => (resolve = r))
  return { promise, resolve }
}

describe('search flow', () => {
  beforeEach(() => {
    global.fetch = vi.fn()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('disables Analyze until text is entered', async () => {
    render(<App />)
    const button = screen.getByRole('button', { name: 'Analyze' })
    expect(button.disabled).toBe(true)
    await userEvent.type(screen.getByPlaceholderText(placeholder), 'Stripe')
    expect(button.disabled).toBe(false)
  })

  it('submits the trimmed name to /api/analyze', async () => {
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({ name: 'Stripe' }) })
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(placeholder), '  Stripe  ')
    await userEvent.click(screen.getByRole('button', { name: 'Analyze' }))

    expect(global.fetch).toHaveBeenCalledWith('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startup: 'Stripe' }),
    })
    await screen.findByTestId('dashboard')
  })

  it('shows the loading spinner while the request is pending', async () => {
    const d = deferred()
    global.fetch.mockReturnValue(d.promise)
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(placeholder), 'Stripe')
    await userEvent.click(screen.getByRole('button', { name: 'Analyze' }))

    expect(await screen.findByText('Analyzing startup...')).toBeTruthy()
    expect(screen.getByPlaceholderText(placeholder).disabled).toBe(true)

    d.resolve({ ok: true, json: async () => ({ name: 'Stripe' }) })
    await waitFor(() => expect(screen.queryByText('Analyzing startup...')).toBeNull())
  })

  it('renders the dashboard on success', async () => {
    global.fetch.mockResolvedValue({ ok: true, json: async () => ({ name: 'Stripe' }) })
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(placeholder), 'Stripe')
    await userEvent.click(screen.getByRole('button', { name: 'Analyze' }))

    const dash = await screen.findByTestId('dashboard')
    expect(dash.textContent).toBe('Stripe')
    expect(screen.queryByText('Error')).toBeNull()
  })

  it('renders an error when the response is not ok', async () => {
    global.fetch.mockResolvedValue({ ok: false, json: async () => ({}) })
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(placeholder), 'Stripe')
    await userEvent.click(screen.getByRole('button', { name: 'Analyze' }))

    expect(await screen.findByText('Failed to analyze startup')).toBeTruthy()
    expect(screen.queryByTestId('dashboard')).toBeNull()
    expect(screen.queryByText('Analyzing startup...')).toBeNull()
  })

  it('renders an error when fetch rejects', async () => {
    global.fetch.mockRejectedValue(new Error('Network down'))
    render(<App />)
    await userEvent.type(screen.getByPlaceholderText(placeholder), 'Stripe')
    await userEvent.click(screen.getByRole('button', { name: 'Analyze' }))

    expect(await screen.findByText('Network down')).toBeTruthy()
  })

  it('retries the last search and shows the dashboard', async () => {
    global.fetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ name: 'Figma' }) })
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ name: 'Stripe' }) })
    render(<App />)
    const input = screen.getByPlaceholderText(placeholder)
    await userEvent.type(input, 'Figma{Enter}')
    await screen.findByTestId('dashboard')
    await userEvent.type(input, 'Stripe{Enter}')
    const retry = await screen.findByRole('button', { name: 'Retry' })

    // Unsubmitted typing must not change what is retried
    await userEvent.type(input, 'OpenAI')
    retry.focus()
    await userEvent.keyboard('{Enter}')

    expect((await screen.findByTestId('dashboard')).textContent).toBe('Stripe')
    expect(global.fetch).toHaveBeenCalledTimes(3)
    expect(global.fetch.mock.calls[2]).toEqual(global.fetch.mock.calls[1])
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
