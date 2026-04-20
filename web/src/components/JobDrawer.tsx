'use client'

import { useEffect, useState } from 'react'
import type { Job, Stage } from '../lib/supabase'
import { STAGES, formatSalary, formatDate } from '../lib/supabase'
import { StarRating } from './StarRating'

type Props = {
  job: Job | null
  onClose: () => void
  onUpdate: (id: string, updates: Partial<Job>) => void
}

export function JobDrawer({ job, onClose, onUpdate }: Props) {
  const [notes, setNotes] = useState('')
  const [coverLetter, setCoverLetter] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [copyLabel, setCopyLabel] = useState('Copy')

  useEffect(() => {
    setNotes(job?.notes || '')
    setCoverLetter(null)
  }, [job?.id])

  useEffect(() => {
    if (!job) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [job, onClose])

  if (!job) return null

  async function saveNotes() {
    if (!job) return
    await onUpdate(job.id, { notes })
  }

  async function generateCoverLetter() {
    if (!job) return
    setGenerating(true)
    setCoverLetter(null)
    try {
      const res = await fetch('/api/generate-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: job.id }),
      })
      if (!res.ok) throw new Error(await res.text() || `HTTP ${res.status}`)
      const data = await res.json()
      setCoverLetter(data.coverLetter)
    } catch (err: unknown) {
      setCoverLetter(`// ERROR ${err instanceof Error ? err.message : 'unknown'}`)
    } finally {
      setGenerating(false)
    }
  }

  function copyCoverLetter() {
    if (!coverLetter) return
    navigator.clipboard.writeText(coverLetter)
    setCopyLabel('Copied')
    setTimeout(() => setCopyLabel('Copy'), 1500)
  }

  const scoreColor =
    job.score == null ? 'text-[color:var(--color-void-text)]'
    : job.score >= 4.5 ? 'text-[color:var(--color-amber)]'
    : job.score >= 4.0 ? 'text-[color:var(--color-cyan)]'
    : 'text-[color:var(--color-ink)]'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-30 bg-[color:var(--color-void)]/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer */}
      <aside
        className="fixed right-0 top-0 z-40 flex h-screen w-full max-w-lg flex-col overflow-y-auto border-l border-[color:var(--color-hairline-bright)] bg-[color:var(--color-carbon)] shadow-[0_0_60px_rgba(0,0,0,0.6)]"
        style={{ animation: 'drawer-in 0.25s cubic-bezier(0.2, 0, 0.1, 1)' }}
        role="dialog"
        aria-label={`${job.company} — ${job.role}`}
      >
        {/* Amber top signal bar */}
        <div className="h-px bg-gradient-to-r from-transparent via-[color:var(--color-amber)] to-transparent" />

        {/* Header */}
        <header className="sticky top-0 z-10 border-b border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)]/95 backdrop-blur px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="mono flex items-center gap-2 text-[9px] tracking-[0.22em] text-[color:var(--color-bone)]">
                <span className="h-1 w-1 rounded-full bg-[color:var(--color-amber)] pulse-led" />
                TARGET / {job.id.slice(0, 8).toUpperCase()}
              </div>
              <div className="mt-2 mono text-[10px] tracking-[0.18em] uppercase text-[color:var(--color-bone)]">
                {job.company}
              </div>
              <h2 className="mt-1 text-[18px] font-semibold leading-tight text-[color:var(--color-ink)]">
                {job.role}
              </h2>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="shrink-0 h-7 w-7 grid place-items-center border border-[color:var(--color-hairline)] text-[color:var(--color-mute)] hover:border-[color:var(--color-amber)]/40 hover:text-[color:var(--color-amber)]"
            >
              <svg viewBox="0 0 12 12" width="10" height="10">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Vitals row */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Vital label="Region" value={job.location || '—'} />
            <Vital label="Comp" value={formatSalary(job)} />
            <Vital label="Cutoff" value={job.deadline ? formatDate(job.deadline) : '—'} />
          </div>
        </header>

        <div className="flex-1 space-y-6 px-6 py-6">
          {/* AI Assessment — the hero stat */}
          {job.score != null && (
            <section className="border border-[color:var(--color-hairline)] bg-[color:var(--color-obsidian)] p-5 frame-corner">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="label mb-2">/// ATLAS ASSESSMENT</div>
                  {job.archetype && (
                    <span className="mono inline-block border border-[color:var(--color-amber)]/30 bg-[color:var(--color-amber-soft)] px-2 py-0.5 text-[10px] tracking-[0.15em] uppercase text-[color:var(--color-amber)]">
                      {job.archetype}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <div className={`mono text-[40px] leading-none font-semibold tabular-nums ${scoreColor}`}>
                    {job.score.toFixed(1)}
                  </div>
                  <div className="mono text-[9px] tracking-[0.2em] text-[color:var(--color-void-text)]">/ 5.0</div>
                </div>
              </div>

              {job.reasoning && (
                <p className="mt-4 border-l-2 border-[color:var(--color-amber)]/40 pl-3 text-[12px] leading-relaxed text-[color:var(--color-bone)]">
                  {job.reasoning}
                </p>
              )}

              {job.sponsorship && job.sponsorship !== 'unknown' && (
                <div className="mt-4 flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      job.sponsorship === 'sponsors' ? 'bg-[color:var(--color-cyan)]' : 'bg-[color:var(--color-danger)]'
                    }`}
                  />
                  <span
                    className={`mono text-[10px] tracking-[0.18em] uppercase ${
                      job.sponsorship === 'sponsors' ? 'text-[color:var(--color-cyan)]' : 'text-[color:var(--color-danger)]'
                    }`}
                  >
                    {job.sponsorship === 'sponsors' ? 'Sponsors Visa' : 'No Sponsorship'}
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Priority + Stage row */}
          <div className="grid grid-cols-2 gap-3">
            <Panel label="Priority">
              <StarRating value={job.excitement || 0} onChange={(v) => onUpdate(job.id, { excitement: v })} />
            </Panel>
            <Panel label="Stage">
              <select
                value={job.stage}
                onChange={(e) => onUpdate(job.id, { stage: e.target.value as Stage })}
                className="mono w-full cursor-pointer appearance-none border border-[color:var(--color-hairline)] bg-[color:var(--color-steel)] px-2 py-1 text-[11px] tracking-[0.1em] uppercase text-[color:var(--color-ink)] outline-none focus:border-[color:var(--color-amber)]/40 focus-visible:focus-ring"
              >
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Panel>
          </div>

          {/* Dates grid */}
          <div className="grid grid-cols-2 gap-3">
            <Panel label="Logged">
              <span className="mono text-[11px] text-[color:var(--color-ink)]">{formatDate(job.date_saved)}</span>
            </Panel>
            <Panel label="Dispatched">
              <span className="mono text-[11px] text-[color:var(--color-ink)]">
                {job.date_applied ? formatDate(job.date_applied) : '—'}
              </span>
            </Panel>
            <Panel label="Cutoff">
              <input
                type="date"
                defaultValue={job.deadline ?? ''}
                onBlur={(e) => onUpdate(job.id, { deadline: e.target.value || null })}
                className="mono w-full bg-transparent text-[11px] text-[color:var(--color-ink)] outline-none"
              />
            </Panel>
            <Panel label="Follow-up">
              <input
                type="date"
                defaultValue={job.follow_up_date ?? ''}
                onBlur={(e) => onUpdate(job.id, { follow_up_date: e.target.value || null })}
                className="mono w-full bg-transparent text-[11px] text-[color:var(--color-ink)] outline-none"
              />
            </Panel>
          </div>

          {/* Notes */}
          <section>
            <div className="label mb-2">/// OPERATOR NOTES</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={saveNotes}
              placeholder="// what caught your eye? what's the angle here?"
              className="mono min-h-[90px] w-full resize-vertical border border-[color:var(--color-hairline)] bg-[color:var(--color-obsidian)] px-3 py-2 text-[12px] leading-relaxed text-[color:var(--color-ink)] outline-none placeholder:text-[color:var(--color-void-text)] focus:border-[color:var(--color-amber)]/40 focus-visible:focus-ring"
            />
          </section>

          {/* Cover letter generator — terminal panel */}
          <section className="border border-[color:var(--color-hairline)] bg-[color:var(--color-obsidian)]">
            <div className="flex items-center justify-between border-b border-[color:var(--color-hairline)] bg-[color:var(--color-steel)]/30 px-3 py-2">
              <div className="mono flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase text-[color:var(--color-bone)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-amber)]" />
                OUTREACH / cover.txt
              </div>
              {coverLetter && !coverLetter.startsWith('// ERROR') && (
                <button
                  onClick={copyCoverLetter}
                  className="mono border border-[color:var(--color-hairline)] bg-[color:var(--color-carbon)] px-2 py-0.5 text-[9px] tracking-[0.15em] uppercase text-[color:var(--color-bone)] hover:border-[color:var(--color-amber)]/40 hover:text-[color:var(--color-amber)]"
                >
                  {copyLabel}
                </button>
              )}
            </div>

            <div className="p-3">
              {!coverLetter && (
                <button
                  onClick={generateCoverLetter}
                  disabled={generating}
                  className="mono inline-flex items-center gap-2 border border-[color:var(--color-amber)]/40 bg-[color:var(--color-amber-soft)] px-3 py-1.5 text-[11px] tracking-[0.15em] uppercase text-[color:var(--color-amber)] transition-all hover:glow-amber disabled:opacity-40"
                >
                  {generating ? (
                    <>
                      <span className="pulse-led">◉</span>
                      <span>Composing…</span>
                    </>
                  ) : (
                    <>
                      <span>▸</span>
                      <span>Generate Outreach</span>
                    </>
                  )}
                </button>
              )}

              {coverLetter && (
                <pre className="mono whitespace-pre-wrap text-[12px] leading-relaxed text-[color:var(--color-ink)]">
                  {coverLetter}
                  {generating && <span className="caret" />}
                </pre>
              )}
            </div>
          </section>

          {/* Actions */}
          <section className="flex gap-2 pt-1">
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mono inline-flex items-center gap-2 border border-[color:var(--color-hairline-bright)] bg-[color:var(--color-steel)] px-3 py-2 text-[10px] tracking-[0.18em] uppercase text-[color:var(--color-ink)] transition-colors hover:border-[color:var(--color-amber)]/40 hover:text-[color:var(--color-amber)]"
            >
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none">
                <path d="M3 3h6v6M3 9l6-6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Open Source Posting
            </a>
          </section>
        </div>
      </aside>
    </>
  )
}

function Vital({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l border-[color:var(--color-hairline)] pl-2">
      <div className="mono text-[8px] tracking-[0.2em] text-[color:var(--color-void-text)] uppercase">
        {label}
      </div>
      <div className="mono mt-0.5 text-[11px] text-[color:var(--color-ink)] truncate">
        {value}
      </div>
    </div>
  )
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border border-[color:var(--color-hairline)] bg-[color:var(--color-obsidian)] p-3">
      <div className="label mb-2">{label}</div>
      {children}
    </div>
  )
}
