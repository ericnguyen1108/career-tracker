'use client'

import { useState } from 'react'

/**
 * Excitement meter — 5 angular bars that fill amber as you hover.
 * Replaces traditional stars with a more instrument-like look.
 */
export function StarRating({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  const [hover, setHover] = useState(0)
  const display = hover || value

  return (
    <div
      className="inline-flex items-center gap-[3px]"
      onMouseLeave={() => setHover(0)}
      role="radiogroup"
      aria-label="Excitement level"
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= display
        const height = 6 + n * 2 // 8, 10, 12, 14, 16
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} of 5`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(value === n ? 0 : n)}
            className="flex items-end p-0.5 outline-none transition-transform hover:scale-110 focus-visible:focus-ring"
          >
            <span
              style={{
                width: '3px',
                height: `${height}px`,
                backgroundColor: filled ? 'var(--color-amber)' : 'rgba(148, 163, 184, 0.15)',
                boxShadow: filled ? '0 0 4px rgba(255, 159, 26, 0.6)' : 'none',
                transition: 'all 120ms ease-out',
              }}
            />
          </button>
        )
      })}
      {display > 0 && (
        <span className="mono ml-1.5 text-[9px] tracking-[0.1em] text-[color:var(--color-bone)]">
          {display}.0
        </span>
      )}
    </div>
  )
}
