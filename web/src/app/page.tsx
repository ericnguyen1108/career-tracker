'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  supabase,
  Job,
  Stage,
  STAGES,
  PIPELINE_STAGES,
} from '../lib/supabase'
import { Sidebar } from '../components/Sidebar'
import { PipelineChevron } from '../components/PipelineChevron'
import { JobsTable } from '../components/JobsTable'
import { SearchBar } from '../components/SearchBar'
import { EmptyState } from '../components/EmptyState'
import { TableSkeleton } from '../components/TableSkeleton'
import { JobDrawer } from '../components/JobDrawer'

export default function HomePage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [activeStage, setActiveStage] = useState<Stage>('Bookmarked')
  const [search, setSearch] = useState('')
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    loadJobs()
    const channel = supabase
      .channel('jobs-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, () => loadJobs())
      .subscribe()
    const tick = setInterval(() => setNow(new Date()), 60_000)
    return () => {
      supabase.removeChannel(channel)
      clearInterval(tick)
    }
  }, [])

  async function loadJobs() {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('date_saved', { ascending: false })
    if (error) console.error(error)
    else setJobs(data as Job[])
    setLoading(false)
  }

  async function updateJob(id: string, updates: Partial<Job>) {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...updates } : j)))
    setSelectedJob((prev) => (prev && prev.id === id ? { ...prev, ...updates } : prev))
    await supabase.from('jobs').update(updates).eq('id', id)
  }

  async function deleteJob(id: string) {
    if (!confirm('Confirm target deletion. Cannot be undone.')) return
    setJobs((prev) => prev.filter((j) => j.id !== id))
    await supabase.from('jobs').delete().eq('id', id)
  }

  const stageCounts = useMemo(() => {
    const m: Record<Stage, number> = {} as Record<Stage, number>
    STAGES.forEach((s) => (m[s] = 0))
    jobs.forEach((j) => { m[j.stage] = (m[j.stage] || 0) + 1 })
    return m
  }, [jobs])

  const visibleJobs = useMemo(() => {
    return jobs
      .filter((j) => j.stage === activeStage)
      .filter((j) => {
        if (!search) return true
        const s = search.toLowerCase()
        return (
          j.company.toLowerCase().includes(s) ||
          j.role.toLowerCase().includes(s) ||
          (j.location ?? '').toLowerCase().includes(s)
        )
      })
  }, [jobs, activeStage, search])

  const totalActive = stageCounts.Applied + stageCounts.Interviewing + stageCounts.Negotiating + stageCounts.Accepted
  const avgScore = useMemo(() => {
    const scored = jobs.filter((j) => j.score != null)
    if (scored.length === 0) return null
    return scored.reduce((a, j) => a + (j.score || 0), 0) / scored.length
  }, [jobs])

  const clock = now.toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' })
  const date = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()

  return (
    <div className="relative flex min-h-screen">
      {/* Subtle scanning sweep */}
      <div className="scan-sweep" aria-hidden />

      <Sidebar />

      <main className="relative flex-1 overflow-x-hidden z-[2]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-[color:var(--color-hairline)] bg-[color:var(--color-obsidian)]/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-8 py-3">
            <div className="flex items-baseline gap-4">
              <div className="flex items-baseline gap-2">
                <h1 className="mono text-[11px] font-semibold tracking-[0.3em] text-[color:var(--color-amber)]">
                  ATLAS
                </h1>
                <span className="mono text-[11px] tracking-[0.3em] text-[color:var(--color-void-text)]">//</span>
                <span className="mono text-[11px] tracking-[0.3em] text-[color:var(--color-ink)]">CAREER OPS</span>
              </div>
              <div className="mono flex items-center gap-3 border-l border-[color:var(--color-hairline)] pl-4 text-[10px] tracking-[0.18em] text-[color:var(--color-bone)]">
                <span className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-[color:var(--color-cyan)] pulse-led" />
                  LIVE
                </span>
                <span>·</span>
                <span className="text-[color:var(--color-ink)]">{date}</span>
                <span>·</span>
                <span className="text-[color:var(--color-amber)]">{clock} GMT</span>
              </div>
            </div>

            <button
              type="button"
              className="mono group inline-flex items-center gap-2 border border-[color:var(--color-amber)]/40 bg-[color:var(--color-amber-soft)] px-3 py-1.5 text-[10px] font-semibold tracking-[0.2em] uppercase text-[color:var(--color-amber)] transition-all hover:glow-amber"
            >
              <svg viewBox="0 0 12 12" width="10" height="10">
                <path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              New Target
            </button>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-4 divide-x divide-[color:var(--color-hairline)] border-t border-[color:var(--color-hairline)]">
            <StatBlock label="Targets Tracked" value={jobs.length} highlight />
            <StatBlock label="In-Flight" value={totalActive} />
            <StatBlock label="Offers" value={stageCounts.Accepted} accent="cyan" />
            <StatBlock label="Avg Score" value={avgScore != null ? avgScore.toFixed(2) : '—'} suffix="/5" />
          </div>
        </header>

        {/* Pipeline chevrons */}
        <section className="px-8 pt-8 pb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="mono text-[9px] tracking-[0.28em] text-[color:var(--color-bone)] uppercase">
              /// Pipeline · {PIPELINE_STAGES.length} stages
            </span>
            <span className="mono text-[9px] tracking-[0.18em] text-[color:var(--color-void-text)]">
              SCROLL ▶
            </span>
          </div>
          <div className="flex items-center overflow-x-auto pb-1">
            {PIPELINE_STAGES.map((stage, i) => (
              <PipelineChevron
                key={stage}
                stage={stage}
                count={stageCounts[stage] || 0}
                active={activeStage === stage}
                onClick={() => setActiveStage(stage)}
                position={i === 0 ? 'first' : i === PIPELINE_STAGES.length - 1 ? 'last' : 'middle'}
                index={i}
              />
            ))}
          </div>
        </section>

        {/* Toolbar */}
        <section className="flex items-center justify-between gap-4 px-8 pb-4">
          <div className="flex items-center gap-4">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="search target, operator, region…"
            />
            <span className="mono text-[10px] tracking-[0.18em] text-[color:var(--color-bone)] whitespace-nowrap">
              <span className="text-[color:var(--color-amber)] font-semibold">{visibleJobs.length.toString().padStart(2, '0')}</span>
              <span className="text-[color:var(--color-void-text)]"> / </span>
              <span className="text-[color:var(--color-ink)]">{(stageCounts[activeStage] || 0).toString().padStart(2, '0')}</span>
              <span className="ml-2 text-[color:var(--color-void-text)]">IN {activeStage.toUpperCase()}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="mono inline-flex items-center border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)] text-[10px] tracking-[0.15em] uppercase">
              <button className="px-2.5 py-1.5 text-[color:var(--color-amber)] bg-[color:var(--color-amber-soft)]" aria-label="Table view">
                List
              </button>
              <button className="px-2.5 py-1.5 text-[color:var(--color-bone)] hover:text-[color:var(--color-ink)]" aria-label="Grid view">
                Grid
              </button>
            </div>
            <button className="mono inline-flex items-center gap-1.5 border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)] px-2.5 py-1.5 text-[10px] tracking-[0.15em] uppercase text-[color:var(--color-bone)] hover:border-[color:var(--color-hairline-bright)] hover:text-[color:var(--color-ink)]">
              <span>Filter</span>
              <span className="h-1 w-1 rounded-full bg-[color:var(--color-amber)]" />
            </button>
          </div>
        </section>

        {/* Table */}
        <section className="px-8 pb-12">
          {loading ? (
            <TableSkeleton />
          ) : visibleJobs.length === 0 ? (
            <div className="border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)]">
              <EmptyState stage={activeStage} hasAnyJobs={jobs.length > 0} />
            </div>
          ) : (
            <JobsTable
              jobs={visibleJobs}
              onUpdate={updateJob}
              onDelete={deleteJob}
              onRowClick={(job) => setSelectedJob(job)}
            />
          )}
        </section>

        {/* Footer telemetry */}
        <footer className="flex items-center justify-between border-t border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)]/50 px-8 py-3">
          <div className="mono flex items-center gap-3 text-[9px] tracking-[0.22em] text-[color:var(--color-void-text)] uppercase">
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-[color:var(--color-amber)] pulse-led" />
              System · Nominal
            </span>
            <span>·</span>
            <span>Source · Supabase Realtime</span>
            <span>·</span>
            <span>Operator · EN</span>
          </div>
          <span className="mono text-[9px] tracking-[0.22em] text-[color:var(--color-void-text)]">
            REV 1.0 / BUILD {now.toISOString().slice(0, 10)}
          </span>
        </footer>

        <JobDrawer job={selectedJob} onClose={() => setSelectedJob(null)} onUpdate={updateJob} />
      </main>
    </div>
  )
}

function StatBlock({
  label,
  value,
  suffix,
  accent,
  highlight,
}: {
  label: string
  value: number | string
  suffix?: string
  accent?: 'cyan' | 'amber'
  highlight?: boolean
}) {
  const color =
    accent === 'cyan' ? 'text-[color:var(--color-cyan)]'
    : highlight ? 'text-[color:var(--color-amber)]'
    : 'text-[color:var(--color-ink)]'

  return (
    <div className="px-6 py-3">
      <div className="mono text-[8px] tracking-[0.24em] uppercase text-[color:var(--color-void-text)]">
        /// {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`mono text-[22px] leading-none font-semibold tabular-nums ${color}`}>
          {value}
        </span>
        {suffix && (
          <span className="mono text-[10px] text-[color:var(--color-void-text)]">{suffix}</span>
        )}
      </div>
    </div>
  )
}
