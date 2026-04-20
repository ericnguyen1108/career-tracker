'use client'

import type { Stage } from '../lib/supabase'

const STAGE_COPY: Record<Stage, { title: string; body: string }> = {
  Bookmarked:    { title: 'NO TARGETS FLAGGED', body: 'Use the Chrome extension on LinkedIn to tag a target into this queue.' },
  Applying:      { title: 'QUEUE EMPTY', body: 'No active applications in-flight. Move a target from Bookmarked when you start drafting.' },
  Applied:       { title: 'NO DISPATCH RECORDED', body: 'Once a submission is sent, mark the target Applied to start the response clock.' },
  Interviewing:  { title: 'NO ACTIVE SESSIONS', body: 'Shift a target here once an interview is scheduled. Prep notes live in the drawer.' },
  Negotiating:   { title: 'NO OPEN NEGOTIATIONS', body: 'You will get here. Leverage is built before you need it.' },
  Accepted:      { title: 'NO OFFERS ON RECORD', body: 'Signed offers land here. A clear, countable thing.' },
  Declined:      { title: 'CLEAN', body: 'Targets you opted out of appear here.' },
  Rejected:      { title: 'NONE', body: 'Every "no" is a data point. They aggregate here so patterns are visible.' },
  'No Response': { title: 'NO SILENT TARGETS', body: 'Targets that went dark after a timeout end up here.' },
  Archived:      { title: 'ARCHIVE CLEAR', body: 'Targets you want out of rotation but kept on file.' },
}

export function EmptyState({ stage, hasAnyJobs }: { stage: Stage; hasAnyJobs: boolean }) {
  const copy = STAGE_COPY[stage]

  return (
    <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
      {/* Scope crosshair with scanning ring */}
      <div className="relative mb-8 h-20 w-20" aria-hidden>
        <span className="absolute inset-0 border border-[color:var(--color-hairline-bright)]" />
        <span className="absolute inset-2 border border-dashed border-[color:var(--color-amber)]/30" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-amber)] shadow-[0_0_12px_rgba(255,159,26,0.9)] pulse-led" />
        </span>
        <span className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-[color:var(--color-amber)]/60" />
        <span className="absolute left-1/2 bottom-0 h-3 w-px -translate-x-1/2 bg-[color:var(--color-amber)]/60" />
        <span className="absolute top-1/2 left-0 h-px w-3 -translate-y-1/2 bg-[color:var(--color-amber)]/60" />
        <span className="absolute top-1/2 right-0 h-px w-3 -translate-y-1/2 bg-[color:var(--color-amber)]/60" />
      </div>

      <h3 className="mono text-[11px] font-semibold tracking-[0.25em] text-[color:var(--color-amber)]">
        {copy.title}
      </h3>
      <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-[color:var(--color-bone)]">
        {hasAnyJobs ? copy.body : 'Terminal initialised. Use the Chrome extension to tag your first target, or + Add Target above.'}
      </p>
      <div className="mt-6 flex items-center gap-1.5">
        <span className="h-1 w-1 rounded-full bg-[color:var(--color-void-text)]" />
        <span className="h-1 w-1 rounded-full bg-[color:var(--color-void-text)]" />
        <span className="h-1 w-1 rounded-full bg-[color:var(--color-amber)] pulse-led" />
        <span className="h-1 w-1 rounded-full bg-[color:var(--color-void-text)]" />
        <span className="h-1 w-1 rounded-full bg-[color:var(--color-void-text)]" />
      </div>
    </div>
  )
}
