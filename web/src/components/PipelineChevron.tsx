'use client'

import type { Stage } from '../lib/supabase'

type Props = {
  stage: Stage
  count: number
  active: boolean
  onClick: () => void
  position: 'first' | 'middle' | 'last'
  index: number
}

/**
 * SVG chevron "indicator cell" — dark carbon panel with amber signal when active.
 * Uses real <path> geometry (M / L / Z), NOT CSS clip-paths.
 *
 * Layout (viewBox 220 × 108):
 *   ┌──────────────────┐
 *   │ [●] STAGE-XX      \
 *   │                   ▶
 *   │     44            /
 *   │     ACTIVE        │
 *   └──────────────────┘
 */
export function PipelineChevron({ stage, count, active, onClick, position, index }: Props) {
  const W = 220
  const H = 108
  const TIP = 20

  function path(): string {
    if (position === 'first') {
      return `M 0 0 L ${W - TIP} 0 L ${W} ${H / 2} L ${W - TIP} ${H} L 0 ${H} Z`
    }
    if (position === 'last') {
      return `M 0 0 L ${W} 0 L ${W} ${H} L 0 ${H} L ${TIP} ${H / 2} Z`
    }
    return `M 0 0 L ${W - TIP} 0 L ${W} ${H / 2} L ${W - TIP} ${H} L 0 ${H} L ${TIP} ${H / 2} Z`
  }

  const id = `chev-${stage.replace(/\s+/g, '-').toLowerCase()}`
  const empty = count === 0

  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${stage}: ${count}`}
      className="group relative shrink-0 transition-transform active:scale-[0.995] boot"
      style={{
        width: W,
        height: H,
        marginLeft: position === 'first' ? 0 : -TIP - 1,
        zIndex: active ? 3 : 1,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ['--i' as any]: index,
      }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="absolute inset-0" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={active ? '#141822' : '#0d1018'} />
            <stop offset="100%" stopColor={active ? '#0d1018' : '#07080d'} />
          </linearGradient>
          <filter id={`${id}-glow`} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feFlood floodColor="#ff9f1a" floodOpacity="0.35" />
            <feComposite in2="b" operator="in" />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Main shape */}
        <path
          d={path()}
          fill={`url(#${id}-fill)`}
          stroke={active ? 'rgba(255, 159, 26, 0.6)' : 'rgba(148, 163, 184, 0.12)'}
          strokeWidth="1"
          filter={active ? `url(#${id}-glow)` : undefined}
          className="transition-all duration-200 group-hover:[stroke:rgba(148,163,184,0.25)]"
        />
      </svg>

      {/* Content layer */}
      <div
        className="relative flex h-full flex-col justify-between py-3"
        style={{ paddingLeft: position === 'first' ? 18 : TIP + 10, paddingRight: TIP + 6 }}
      >
        {/* Top: LED + mission ID */}
        <div className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              active
                ? 'bg-[color:var(--color-amber)] shadow-[0_0_8px_rgba(255,159,26,0.8)]'
                : empty
                  ? 'bg-[color:var(--color-void-text)]'
                  : 'bg-[color:var(--color-bone)]'
            } ${active ? 'pulse-led' : ''}`}
          />
          <span className="mono text-[9px] tracking-[0.22em] text-[color:var(--color-bone)]">
            ST-{String(index + 1).padStart(2, '0')}
          </span>
        </div>

        {/* Middle: count */}
        <div className="flex items-baseline gap-1.5">
          <span
            className={`mono text-[28px] leading-none font-semibold transition-colors ${
              active
                ? 'text-[color:var(--color-amber)]'
                : empty
                  ? 'text-[color:var(--color-void-text)]'
                  : 'text-[color:var(--color-ink)]'
            }`}
          >
            {empty ? '00' : String(count).padStart(2, '0')}
          </span>
          {!empty && (
            <span className="mono text-[10px] text-[color:var(--color-void-text)]">
              /{String(count).padStart(2, '0')}
            </span>
          )}
        </div>

        {/* Bottom: label */}
        <div className="flex items-center justify-between">
          <span
            className={`mono text-[10px] font-medium tracking-[0.2em] uppercase transition-colors ${
              active ? 'text-[color:var(--color-ink)]' : 'text-[color:var(--color-bone)] group-hover:text-[color:var(--color-ink)]'
            }`}
          >
            {stage}
          </span>
          {active && (
            <span className="mono text-[9px] tracking-[0.18em] text-[color:var(--color-amber)]">
              ◉
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
