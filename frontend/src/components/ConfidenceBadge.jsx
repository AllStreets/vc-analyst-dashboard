const LEVELS = {
  high: { label: 'High confidence', color: 'bg-green-900 border-green-700' },
  medium: { label: 'Medium confidence', color: 'bg-yellow-900 border-yellow-700' },
  low: { label: 'Low confidence', color: 'bg-red-900 border-red-700' },
}

const UNKNOWN = { label: 'Confidence unknown', color: 'bg-gray-700 border-gray-600' }

export default function ConfidenceBadge({ level }) {
  // The value comes from the model, so tolerate casing and anything unexpected
  const key = String(level ?? '').trim().toLowerCase()
  const { label, color } = Object.hasOwn(LEVELS, key) ? LEVELS[key] : UNKNOWN

  return (
    <span className={`px-3 py-1 rounded border ${color} text-white text-sm font-sans font-semibold whitespace-nowrap`}>
      {label}
    </span>
  )
}
