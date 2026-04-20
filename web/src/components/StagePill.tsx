'use client'

import type { Stage } from '../lib/supabase'
import { STAGES } from '../lib/supabase'

// Each stage: LED color + text color (on dark)
const STAGE_STYLES: Record<Stage, { dot: string; fg: string; bg: string }> = {
  Bookmarked:    { dot: '#94a3b8', fg: '#cbd5e1', bg: 'rgba(148, 163, 184, 0.10)' },
  Applying:      { dot: '#ff9f1a', fg: '#ffb658', bg: 'rgba(255, 159, 26, 0.12)' },
  Applied:       { dot: '#60a5fa', fg: '#93c5fd', bg: 'rgba(96, 165, 250, 0.12)' },
  Interviewing:  { dot: '#c084fc', fg: '#d8b4fe', bg: 'rgba(192, 132, 252, 0.14)' },
  Negotiating:   { dot: '#f472b6', fg: '#f9a8d4', bg: 'rgba(244, 114, 182, 0.14)' },
  Accepted:      { dot: '#5eead4', fg: '#99f6e4', bg: 'rgba(94, 234, 212, 0.14)' },
  Declined:      { dot: '#64748b', fg: '#94a3b8', bg: 'rgba(100, 116, 139, 0.14)' },
  Rejected:      { dot: '#f87171', fg: '#fca5a5', bg: 'rgba(248, 113, 113, 0.12)' },
  'No Response': { dot: '#fbbf24', fg: '#fcd34d', bg: 'rgba(251, 191, 36, 0.10)' },
  Archived:      { dot: '#475569', fg: '#64748b', bg: 'rgba(71, 85, 105, 0.15)' },
}

export function StagePill({
  value,
  onChange,
}: {
  value: Stage
  onChange: (s: Stage) => void
}) {
  const s = STAGE_STYLES[value]
  return (
    <div className="relative inline-block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as Stage)}
        className="mono cursor-pointer appearance-none border pl-6 pr-7 py-1 text-[10px] tracking-[0.1em] uppercase outline-none transition-colors focus-visible:focus-ring"
        style={{
          backgroundColor: s.bg,
          color: s.fg,
          borderColor: 'rgba(148, 163, 184, 0.12)',
        }}
      >
        {STAGES.map((stage) => (
          <option key={stage} value={stage}>{stage}</option>
        ))}
      </select>
      {/* LED */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full"
        style={{ backgroundColor: s.dot, boxShadow: `0 0 6px ${s.dot}80` }}
      />
      {/* Caret */}
      <svg
        aria-hidden
        viewBox="0 0 10 10"
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-2 w-2"
        style={{ color: s.fg, opacity: 0.6 }}
      >
        <path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  )
}
