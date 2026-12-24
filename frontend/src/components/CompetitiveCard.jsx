import { useState } from 'react'
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import ConfidenceBadge from './ConfidenceBadge'

const chartConfig = {
  margin: { top: 10, right: 30, left: 10, bottom: 25 },
  textColor: '#f1f5f9',
  gridColor: 'rgba(255,255,255,0.1)',
}

const PositioningTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const point = payload[0].payload
    return (
      <div className="bg-dark-lighter border border-gray-600 rounded p-2">
        <p style={{ color: '#f1f5f9' }} className="text-xs font-semibold">
          {point.name}
        </p>
        <p style={{ color: '#10b981' }} className="text-xs">
          Market size: {point.marketSize}/10
        </p>
        <p style={{ color: '#10b981' }} className="text-xs">
          Feature completeness: {point.featureCompleteness}/10
        </p>
      </div>
    )
  }
  return null
}

const toAxisValue = (value) => {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export default function CompetitiveCard({ data, confidence }) {
  const [expandedCompetitor, setExpandedCompetitor] = useState(null)

  const competitors = Array.isArray(data?.competitors) ? data.competitors : []

  // Only competitors with both numeric coordinates can be plotted
  const scatterData = competitors
    .map((c) => ({
      name: c?.name,
      marketSize: toAxisValue(c?.marketSize),
      featureCompleteness: toAxisValue(c?.featureCompleteness),
    }))
    .filter((p) => p.marketSize !== null && p.featureCompleteness !== null)
  const getThreatColor = (level) => {
    if (level >= 7) return 'bg-red-900'
    if (level >= 4) return 'bg-yellow-900'
    return 'bg-green-900'
  }

  return (
    <div className="card border-competitive hover-lift">
      <div className="card-header gradient-header-competitive flex flex-wrap items-center justify-between gap-3">
        <h2>Competitive Intelligence</h2>
        <ConfidenceBadge level={confidence} />
      </div>
      <div className="card-content">
        <p className="text-gray-400 mb-4">{data?.differentiation || 'Market positioning analysis'}</p>

        {scatterData.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Competitor Positioning</p>
            <ResponsiveContainer width="100%" height={280}>
              <ScatterChart margin={chartConfig.margin}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartConfig.gridColor} />
                <XAxis
                  type="number"
                  dataKey="marketSize"
                  name="Market size"
                  domain={[0, 10]}
                  stroke={chartConfig.textColor}
                  label={{ value: 'Market size', position: 'insideBottom', offset: -15, fill: chartConfig.textColor }}
                />
                <YAxis
                  type="number"
                  dataKey="featureCompleteness"
                  name="Feature completeness"
                  domain={[0, 10]}
                  stroke={chartConfig.textColor}
                  label={{ value: 'Feature completeness', angle: -90, position: 'insideLeft', fill: chartConfig.textColor }}
                />
                <ZAxis range={[80, 80]} />
                <Tooltip content={<PositioningTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={scatterData} fill="#10b981" name="Competitors" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="space-y-3">
          {competitors.length > 0 ? (
            competitors.map((competitor, idx) => (
              <div
                key={idx}
                onClick={() => setExpandedCompetitor(expandedCompetitor === idx ? null : idx)}
                className="p-3 bg-dark rounded-lg border border-gray-700 cursor-pointer hover:border-competitive"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-white">{competitor.name}</h4>
                    <p className="text-sm text-gray-400">{competitor.positioning}</p>
                  </div>
                  <div className={`px-3 py-1 rounded ${getThreatColor(competitor.threatLevel)} text-white text-sm font-semibold`}>
                    {competitor.threatLevel}/10
                  </div>
                </div>
                {expandedCompetitor === idx && (
                  <p className="mt-2 text-sm text-gray-300">{competitor.description}</p>
                )}
              </div>
            ))
          ) : (
            <p className="text-gray-500">No competitor data available</p>
          )}
        </div>
      </div>
    </div>
  )
}
