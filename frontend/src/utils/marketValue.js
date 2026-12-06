// Market sizes arrive as text such as "$4.2B", "$120M" or "$1.5T".
// Everything is normalised to millions of dollars ($M).

const MULTIPLIERS = {
  K: 0.001,
  M: 1,
  B: 1000,
  T: 1000000,
}

const WORDS = {
  thousand: 'K',
  million: 'M',
  billion: 'B',
  trillion: 'T',
}

/**
 * Parse a market size string into millions of dollars.
 * Returns null when the value cannot be read.
 * A bare number (no unit) is taken to already be in $M.
 */
export function parseMarketValue(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? value : null
  }
  if (typeof value !== 'string') return null

  const match = value
    .trim()
    .replace(/,/g, '')
    .match(/^~?\s*\$?\s*(\d+(?:\.\d+)?|\.\d+)\s*(thousand|million|billion|trillion|[KMBT])?\s*(?:USD)?$/i)
  if (!match) return null

  const number = parseFloat(match[1])
  let unit = (match[2] || 'M').toLowerCase()
  unit = (WORDS[unit] || unit).toUpperCase()
  const result = number * MULTIPLIERS[unit]
  // Round away floating point noise such as 4.2 * 1000 = 4200.000000000001
  return Number.isFinite(result) ? Math.round(result * 1e6) / 1e6 : null
}

function trim(n) {
  return n.toFixed(2).replace(/\.?0+$/, '')
}

/**
 * Format millions of dollars as a label: 4200 -> "$4.2B", 120 -> "$120M".
 * Returns "N/A" for values that are not usable.
 */
export function formatMarketValue(millions) {
  if (typeof millions !== 'number' || !Number.isFinite(millions) || millions < 0) return 'N/A'
  if (millions >= 1000000) return `$${trim(millions / 1000000)}T`
  if (millions >= 1000) return `$${trim(millions / 1000)}B`
  return `$${trim(millions)}M`
}
