'use client'

export function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative w-full max-w-sm group">
      {/* Prefix label — gives it a terminal feel */}
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 mono text-[10px] tracking-[0.2em] text-[color:var(--color-void-text)] group-focus-within:text-[color:var(--color-amber)]">
        QRY /
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? 'search target, operator, region…'}
        className="mono w-full border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)] py-2 pl-[58px] pr-8 text-[12px] tracking-tight text-[color:var(--color-ink)] outline-none transition-all placeholder:text-[color:var(--color-void-text)] focus:border-[color:var(--color-amber)]/40 focus-visible:focus-ring"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[color:var(--color-mute)] hover:text-[color:var(--color-amber)]"
          aria-label="Clear search"
        >
          <svg viewBox="0 0 10 10" width="10" height="10">
            <path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
      ) : (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 caret h-2 w-[1px] bg-[color:var(--color-mute)]" />
      )}
    </div>
  )
}
