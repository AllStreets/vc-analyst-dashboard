import { useState, useRef, useEffect } from 'react'

const STORAGE_KEY = 'recentSearches'
const MAX_RECENT = 5
const POPULAR = ['OpenAI', 'Anthropic', 'Stripe', 'Databricks', 'Figma']

function loadRecent() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export default function SearchBar({ onSearch, disabled }) {
  const [input, setInput] = useState('')
  const [recent, setRecent] = useState(loadRecent)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const wrapperRef = useRef(null)

  const query = input.trim().toLowerCase()
  const suggestions = [
    ...recent.map((label) => ({ label, kind: 'Recent' })),
    ...POPULAR.filter((p) => !recent.some((r) => r.toLowerCase() === p.toLowerCase())).map(
      (label) => ({ label, kind: 'Popular' })
    ),
  ]
    .filter((s) => !query || s.label.toLowerCase().includes(query))
    .slice(0, 8)

  const showList = open && !disabled && suggestions.length > 0

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const runSearch = (value) => {
    const term = value.trim()
    if (!term) return
    const next = [term, ...recent.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(
      0,
      MAX_RECENT
    )
    setRecent(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable; recent searches simply won't persist
    }
    onSearch(term)
    setInput('')
    setOpen(false)
    setActive(-1)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (showList && active >= 0) {
      runSearch(suggestions[active].label)
    } else {
      runSearch(input)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (suggestions.length ? (i + 1) % suggestions.length : -1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (suggestions.length ? (i <= 0 ? suggestions.length - 1 : i - 1) : -1))
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActive(-1)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex gap-2">
        <div ref={wrapperRef} className="relative flex-1">
          <input
            type="text"
            role="combobox"
            aria-label="Startup name"
            aria-expanded={showList}
            aria-controls="search-suggestions"
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `search-suggestion-${active}` : undefined}
            autoComplete="off"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setOpen(true)
              setActive(-1)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Enter startup name (e.g., OpenAI, Anthropic, Stripe)"
            disabled={disabled}
            className="w-full px-4 py-3 bg-dark-lighter border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-competitive disabled:opacity-50"
          />
          {showList && (
            <ul
              id="search-suggestions"
              role="listbox"
              aria-label="Search suggestions"
              className="absolute z-10 left-0 right-0 mt-1 bg-dark-lighter border border-gray-700 rounded-lg overflow-hidden"
            >
              {suggestions.map((s, i) => (
                <li
                  key={`${s.kind}-${s.label}`}
                  id={`search-suggestion-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    runSearch(s.label)
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`flex items-center justify-between px-4 py-2 cursor-pointer text-white ${
                    i === active ? 'bg-gray-700' : ''
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="text-sm text-gray-400">{s.kind}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="px-6 py-3 bg-gradient-to-r from-competitive to-competitive-dark text-white font-semibold rounded-lg hover:shadow-lg disabled:opacity-50 hover-lift"
        >
          Analyze
        </button>
      </div>
      <p className="mt-2 text-sm text-gray-500">
        Search for any startup to analyze competitive landscape, market size, and founder fit
      </p>
    </form>
  )
}
