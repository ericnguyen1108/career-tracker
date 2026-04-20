'use client'

import { useState } from 'react'
import type { Job } from '../lib/supabase'
import { formatSalary, formatDate } from '../lib/supabase'
import { StagePill } from './StagePill'
import { StarRating } from './StarRating'

type Props = {
  jobs: Job[]
  onUpdate: (id: string, updates: Partial<Job>) => void
  onDelete: (id: string) => void
  onRowClick?: (job: Job) => void
}

type Sort = { key: keyof Job | null; dir: 'asc' | 'desc' }

const HEADERS: { key: keyof Job; label: string; sortable: boolean; w?: string; align?: 'left' | 'right' }[] = [
  { key: 'role',           label: 'Target',       sortable: true, w: 'w-[18%] min-w-[240px]' },
  { key: 'company',        label: 'Org',          sortable: true, w: 'w-[13%] min-w-[140px]' },
  { key: 'salary_max',     label: 'Comp',         sortable: true, w: 'w-[9%]  min-w-[110px]', align: 'right' },
  { key: 'location',       label: 'Region',       sortable: true, w: 'w-[12%] min-w-[140px]' },
  { key: 'score',          label: 'Score',        sortable: true, w: 'w-[7%]  min-w-[78px]', align: 'right' },
  { key: 'stage',          label: 'Stage',        sortable: true, w: 'w-[10%] min-w-[130px]' },
  { key: 'date_saved',     label: 'Logged',       sortable: true, w: 'w-[8%]  min-w-[100px]' },
  { key: 'deadline',       label: 'Cutoff',       sortable: true, w: 'w-[8%]  min-w-[100px]' },
  { key: 'date_applied',   label: 'Dispatched',   sortable: true, w: 'w-[8%]  min-w-[100px]' },
  { key: 'excitement',     label: 'Priority',     sortable: true, w: 'w-[7%]  min-w-[100px]' },
]

export function JobsTable({ jobs, onUpdate, onDelete, onRowClick }: Props) {
  const [sort, setSort] = useState<Sort>({ key: 'score', dir: 'desc' })

  const sorted = [...jobs].sort((a, b) => {
    if (!sort.key) return 0
    const av = a[sort.key], bv = b[sort.key]
    if (av == null && bv == null) return 0
    if (av == null) return 1
    if (bv == null) return -1
    if (av < bv) return sort.dir === 'asc' ? -1 : 1
    if (av > bv) return sort.dir === 'asc' ? 1 : -1
    return 0
  })

  function toggleSort(key: keyof Job) {
    if (sort.key === key) {
      setSort({ key, dir: sort.dir === 'asc' ? 'desc' : 'asc' })
    } else {
      setSort({ key, dir: 'desc' })
    }
  }

  return (
    <div className="border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)] frame-corner overflow-x-auto">
      <table className="w-full min-w-[1200px]">
        <thead>
          <tr className="border-b border-[color:var(--color-hairline)] bg-[color:var(--color-steel)]/30">
            {HEADERS.map((h) => (
              <th
                key={h.key}
                className={`${h.w ?? ''} px-4 py-2.5 ${h.align === 'right' ? 'text-right' : 'text-left'}`}
              >
                <button
                  onClick={() => h.sortable && toggleSort(h.key)}
                  className={`mono inline-flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.22em] uppercase transition-colors ${
                    h.sortable ? 'cursor-pointer hover:text-[color:var(--color-amber)]' : 'cursor-default'
                  } ${sort.key === h.key ? 'text-[color:var(--color-amber)]' : 'text-[color:var(--color-bone)]'}`}
                  disabled={!h.sortable}
                >
                  <span>{h.label}</span>
                  {h.sortable && <SortGlyph active={sort.key === h.key} dir={sort.dir} />}
                </button>
              </th>
            ))}
            <th className="w-10 px-2" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((job, i) => (
            <Row key={job.id} job={job} onUpdate={onUpdate} onDelete={onDelete} onRowClick={onRowClick} index={i} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SortGlyph({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) {
  return (
    <span
      className={`inline-flex flex-col items-center leading-none transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`}
    >
      <span className={`text-[7px] ${dir === 'asc' && active ? 'text-[color:var(--color-amber)]' : ''}`}>▲</span>
      <span className={`text-[7px] -mt-[2px] ${dir === 'desc' && active ? 'text-[color:var(--color-amber)]' : ''}`}>▼</span>
    </span>
  )
}

function Row({
  job,
  onUpdate,
  onDelete,
  onRowClick,
  index,
}: {
  job: Job
  onUpdate: (id: string, updates: Partial<Job>) => void
  onDelete: (id: string) => void
  onRowClick?: (job: Job) => void
  index: number
}) {
  function handleClick(e: React.MouseEvent) {
    const t = e.target as HTMLElement
    if (t.closest('a, select, input, button, [role="radio"]')) return
    onRowClick?.(job)
  }

  const scoreColor =
    job.score == null ? 'text-[color:var(--color-void-text)]'
    : job.score >= 4.5 ? 'text-[color:var(--color-amber)]'
    : job.score >= 4.0 ? 'text-[color:var(--color-cyan)]'
    : job.score >= 3.5 ? 'text-[color:var(--color-ink)]'
    : 'text-[color:var(--color-mute)]'

  return (
    <tr
      onClick={handleClick}
      className="group relative cursor-pointer border-b border-[color:var(--color-hairline)]/50 transition-all last:border-b-0 hover:bg-[color:var(--color-steel)]/40 boot"
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      style={{ ['--i' as any]: Math.min(index, 20) }}
    >
      {/* Target: index + role title */}
      <td className="px-4 py-3 align-middle">
        <div className="flex items-baseline gap-3">
          <span className="mono shrink-0 text-[10px] text-[color:var(--color-void-text)] tabular-nums">
            {String(index + 1).padStart(3, '0')}
          </span>
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-[13px] font-medium text-[color:var(--color-ink)] transition-colors hover:text-[color:var(--color-amber)]"
            onClick={(e) => e.stopPropagation()}
          >
            {job.role}
          </a>
        </div>
      </td>

      {/* Org */}
      <td className="px-4 py-3 align-middle">
        <div className="flex items-center gap-2">
          <CompanyMark name={job.company} />
          <span className="truncate text-[12px] text-[color:var(--color-ink)]">{job.company}</span>
        </div>
      </td>

      {/* Comp */}
      <td className="mono px-4 py-3 text-right align-middle text-[12px] text-[color:var(--color-ink)]">
        {formatSalary(job) === '—' ? <Dash /> : formatSalary(job)}
      </td>

      {/* Region */}
      <td className="px-4 py-3 align-middle text-[12px] text-[color:var(--color-bone)]">
        {job.location || <Dash />}
      </td>

      {/* Score */}
      <td className="px-4 py-3 text-right align-middle">
        {job.score == null ? (
          <Dash />
        ) : (
          <span className={`mono text-[14px] font-semibold tabular-nums ${scoreColor}`}>
            {job.score.toFixed(1)}
            <span className="text-[9px] text-[color:var(--color-void-text)] ml-0.5">/5</span>
          </span>
        )}
      </td>

      {/* Stage */}
      <td className="px-4 py-3 align-middle">
        <StagePill value={job.stage} onChange={(s) => onUpdate(job.id, { stage: s })} />
      </td>

      {/* Logged */}
      <td className="mono px-4 py-3 align-middle text-[11px] text-[color:var(--color-mute)]">
        {formatDate(job.date_saved)}
      </td>

      {/* Cutoff */}
      <td className="mono px-4 py-3 align-middle text-[11px] text-[color:var(--color-mute)]">
        {job.deadline ? formatDate(job.deadline) : <Dash />}
      </td>

      {/* Dispatched */}
      <td className="mono px-4 py-3 align-middle text-[11px] text-[color:var(--color-mute)]">
        {job.date_applied ? formatDate(job.date_applied) : <Dash />}
      </td>

      {/* Priority */}
      <td className="px-4 py-3 align-middle">
        <StarRating value={job.excitement || 0} onChange={(v) => onUpdate(job.id, { excitement: v })} />
      </td>

      {/* Actions */}
      <td className="px-2 py-3 align-middle">
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(job.id) }}
          aria-label="Delete"
          className="h-6 w-6 text-[color:var(--color-void-text)] opacity-0 transition-all group-hover:opacity-100 hover:text-[color:var(--color-danger)]"
        >
          <svg viewBox="0 0 12 12" width="12" height="12">
            <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        </button>
      </td>
    </tr>
  )
}

function CompanyMark({ name }: { name: string }) {
  const initial = (name[0] || '?').toUpperCase()
  return (
    <span
      aria-hidden
      className="mono flex h-5 w-5 shrink-0 items-center justify-center border border-[color:var(--color-hairline-bright)] bg-[color:var(--color-steel)] text-[9px] font-semibold text-[color:var(--color-bone)]"
    >
      {initial}
    </span>
  )
}

function Dash() {
  return <span className="mono text-[color:var(--color-void-text)]">—</span>
}
