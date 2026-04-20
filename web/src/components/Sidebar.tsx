'use client'

type IconKey =
  | 'grid' | 'ops' | 'network' | 'companies' | 'radar' | 'archive' | 'signals' | 'settings'

const ICONS: Record<IconKey, React.ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="14" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="3" y="14" width="7" height="7" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="14" y="14" width="7" height="7" stroke="currentColor" strokeWidth="1.3" fill="none" />
    </>
  ),
  ops: (
    <>
      <path d="M4 12h3l2-4 3 8 2-4h6" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="3" width="18" height="18" stroke="currentColor" strokeWidth="1.1" fill="none" rx="0.5" />
    </>
  ),
  network: (
    <>
      <circle cx="12" cy="5.5" r="1.8" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <circle cx="5" cy="16" r="1.8" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <circle cx="19" cy="16" r="1.8" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <path d="M11 7l-5 7M13 7l5 7M7 16h10" stroke="currentColor" strokeWidth="1.1" />
    </>
  ),
  companies: (
    <>
      <path d="M4 21V9l8-5 8 5v12" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinejoin="round" />
      <rect x="9" y="13" width="6" height="8" stroke="currentColor" strokeWidth="1.2" fill="none" />
      <path d="M4 13h5M15 13h5M4 17h5M15 17h5" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.2" fill="none" />
      <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.5" />
      <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.5" />
      <line x1="12" y1="12" x2="20" y2="6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="20" cy="6" r="1.2" fill="currentColor" />
    </>
  ),
  archive: (
    <>
      <rect x="3" y="5" width="18" height="4" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="4.5" y="9" width="15" height="11" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <path d="M10 13h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  signals: (
    <>
      <path d="M4 18h3v-6H4v6zM10 18h3V8h-3v10zM16 18h3v-3h-3v3z" stroke="currentColor" strokeWidth="1.3" fill="none" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M5.2 18.8l2.1-2.1M16.7 7.3l2.1-2.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </>
  ),
}

function NavIcon({
  icon,
  label,
  active,
}: {
  icon: IconKey
  label: string
  active?: boolean
}) {
  return (
    <button
      title={label}
      aria-label={label}
      className={`group relative flex h-11 w-11 items-center justify-center transition-all ${
        active
          ? 'text-[color:var(--color-amber)]'
          : 'text-[color:var(--color-bone)] hover:text-[color:var(--color-ink)]'
      }`}
    >
      {/* Active side-bar edge */}
      {active && (
        <span className="absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 bg-[color:var(--color-amber)] shadow-[0_0_12px_rgba(255,159,26,0.7)]" />
      )}
      <div
        className={`flex h-10 w-10 items-center justify-center border transition-colors ${
          active
            ? 'border-[color:var(--color-amber)]/40 bg-[color:var(--color-amber-soft)]'
            : 'border-transparent group-hover:border-[color:var(--color-hairline-bright)] group-hover:bg-[color:var(--color-steel)]'
        }`}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
          {ICONS[icon]}
        </svg>
      </div>
    </button>
  )
}

export function Sidebar() {
  return (
    <aside
      className="sticky top-0 z-10 flex h-screen w-16 shrink-0 flex-col items-center self-start border-r border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)]/70 backdrop-blur-sm py-3"
      style={{ boxShadow: 'inset -1px 0 0 var(--color-hairline)' }}
    >
      {/* Crosshair logo mark */}
      <div
        className="mb-3 flex h-10 w-10 items-center justify-center border border-[color:var(--color-amber)]/40 bg-[color:var(--color-amber-soft)]"
        aria-label="ATLAS"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" className="text-[color:var(--color-amber)]">
          <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1.2" fill="none" />
          <path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        </svg>
      </div>

      <div className="my-1 h-px w-6 bg-[color:var(--color-hairline)]" />

      {/* Primary nav */}
      <nav className="flex flex-col gap-0.5">
        <NavIcon icon="grid" label="Overview" />
        <NavIcon icon="ops" label="Operations" active />
        <NavIcon icon="network" label="Network" />
        <NavIcon icon="companies" label="Targets" />
        <NavIcon icon="radar" label="Scanner" />
        <NavIcon icon="archive" label="Archive" />
      </nav>

      <div className="mt-auto flex flex-col items-center gap-3">
        <NavIcon icon="signals" label="Signals" />
        <NavIcon icon="settings" label="Settings" />

        <div className="my-1 h-px w-6 bg-[color:var(--color-hairline)]" />

        {/* Operator badge */}
        <div className="flex flex-col items-center gap-1 px-1 pb-1">
          <div className="flex h-8 w-8 items-center justify-center border border-[color:var(--color-hairline-bright)] bg-[color:var(--color-steel)]">
            <span className="mono text-[10px] font-semibold text-[color:var(--color-ink)]">EN</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-1 w-1 rounded-full bg-[color:var(--color-cyan)] pulse-led" />
            <span className="mono text-[8px] tracking-[0.18em] text-[color:var(--color-bone)]">ONL</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
