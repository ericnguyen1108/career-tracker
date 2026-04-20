export function TableSkeleton() {
  return (
    <div className="border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)]">
      {/* Header */}
      <div className="grid grid-cols-[2fr_1.2fr_1fr_1fr_1fr_1fr] gap-4 border-b border-[color:var(--color-hairline)] bg-[color:var(--color-steel)]/40 px-4 py-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-2 w-16 shimmer" style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[2fr_1.2fr_1fr_1fr_1fr_1fr] gap-4 border-b border-[color:var(--color-hairline)]/50 px-4 py-3.5"
        >
          {Array.from({ length: 6 }).map((_, j) => (
            <div
              key={j}
              className="h-3 shimmer"
              style={{ animationDelay: `${(i * 6 + j) * 50}ms`, width: `${60 + ((i + j) % 4) * 10}%` }}
            />
          ))}
        </div>
      ))}

      {/* Ticker */}
      <div className="flex items-center justify-between border-t border-[color:var(--color-hairline)] bg-[color:var(--color-steel)]/30 px-4 py-2">
        <span className="mono text-[9px] tracking-[0.2em] text-[color:var(--color-void-text)]">
          ◉ LOADING TELEMETRY
        </span>
        <span className="mono text-[9px] tracking-[0.2em] text-[color:var(--color-amber)] pulse-led">
          ▌ LIVE
        </span>
      </div>
    </div>
  )
}
