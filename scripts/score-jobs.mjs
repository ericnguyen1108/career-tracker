#!/usr/bin/env node

/**
 * AI-score unrated jobs in Supabase using Grok (xAI) or Gemini.
 *
 * Usage:
 *   XAI_API_KEY=xxx SUPABASE_URL=xxx SUPABASE_ANON_KEY=xxx \
 *     node score-jobs.mjs [--limit 20] [--all] [--dry-run]
 *
 * Defaults:
 *   - Model: grok-3-mini (xAI, reasoning-capable, very cheap)
 *   - Provider: xAI if XAI_API_KEY set, else Gemini if GEMINI_API_KEY set
 *
 * Override model:
 *   XAI_MODEL=grok-4-fast-reasoning   (best reasoning)
 *   XAI_MODEL=grok-3-mini              (fast + cheap, default)
 *   GEMINI_MODEL=gemini-2.0-flash      (if using Gemini)
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'fs';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const XAI_API_KEY = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_URL / SUPABASE_ANON_KEY env vars.');
  process.exit(1);
}
if (!XAI_API_KEY && !GEMINI_API_KEY) {
  console.error('Need either XAI_API_KEY or GEMINI_API_KEY env var.');
  process.exit(1);
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const scoreAll = args.includes('--all');
const limitIdx = args.indexOf('--limit');
const limit = limitIdx !== -1 ? parseInt(args[limitIdx + 1], 10) || 20 : 20;

// Pick provider: xAI preferred if both keys present
const USE_XAI = !!XAI_API_KEY;
const XAI_MODEL = process.env.XAI_MODEL || 'grok-3-mini';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- Profile context ----------

function loadProfileContext() {
  const pathCv = process.env.HOME + '/career-ops/cv.md';
  const pathProfileMd = process.env.HOME + '/career-ops/modes/_profile.md';

  const cv = existsSync(pathCv) ? readFileSync(pathCv, 'utf-8').slice(0, 6000) : '';
  const profile = existsSync(pathProfileMd) ? readFileSync(pathProfileMd, 'utf-8').slice(0, 4000) : '';

  return { cv, profile };
}

// ---------- Prompt ----------

const SYSTEM_PROMPT = `You are a career coach scoring job opportunities for a specific candidate.

Your job: read the candidate's profile + CV, then evaluate a single job posting and return a JSON score.

Return ONLY valid JSON, nothing else. No markdown fences, no prose, just JSON matching this schema:
{
  "score": number (1.0-5.0, one decimal place),
  "excitement": integer (1-5, overall fit stars),
  "archetype": string (VC Analyst / Investor Relations / Founder Associate / Private Equity / Private Banking / Wealth Management / Other),
  "reasoning": string (2-3 sentences, plain English, why this score),
  "sponsorship": "sponsors" | "no_sponsor" | "unknown"
}

Score criteria (be honest, don't inflate):
- 5.0: perfect match — title, industry, location all align, high comp, sponsors visa
- 4.5: very strong — fits archetype, good location, strong brand
- 4.0: solid — reasonable fit, some concerns
- 3.5: mixed — some aspects fit, others don't
- 3.0 or below: poor fit — wrong seniority, wrong location, deal-breakers

Penalties:
- If JD explicitly says "must have right to work" or "cannot sponsor" → score ≤ 2.5, sponsorship = "no_sponsor"
- If seniority is too high (Senior, VP, Head, Director, Lead, Principal, Manager) for an entry-level candidate → score ≤ 3.0
- If role involves cold calling / outbound BDR work → score ≤ 3.0 (candidate's deal-breaker)
- If role is engineering/technical for a finance-focused candidate → score ≤ 3.5`;

function buildUserPrompt({ cv, profile }, job) {
  return `# Candidate Profile

${profile || '(no _profile.md provided)'}

# Candidate CV

${cv || '(no cv.md provided)'}

# Job Posting

Company: ${job.company}
Role: ${job.role}
Location: ${job.location || 'N/A'}
URL: ${job.url}
Salary: ${job.salary_raw || 'N/A'}

JD excerpt:
${(job.jd_text || '(no JD text)').slice(0, 4000)}

# Task

Evaluate this job for the candidate and return JSON per the schema.`;
}

// ---------- Providers ----------

async function scoreWithXai(prompt) {
  const body = {
    model: XAI_MODEL,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
  };

  // grok-3-mini supports reasoning_effort; set to "low" for speed
  if (XAI_MODEL.includes('mini') || XAI_MODEL.includes('reasoning')) {
    body.reasoning_effort = 'low';
  }

  const res = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${XAI_API_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`xAI ${res.status}: ${txt.slice(0, 200)}`);
  }
  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('xAI returned empty content');
  return JSON.parse(content);
}

async function scoreWithGemini(prompt) {
  // Lazy import so Gemini SDK is only required when used
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  });
  const result = await model.generateContent([{ text: SYSTEM_PROMPT + '\n\n' + prompt }]);
  const text = result.response.text();
  return JSON.parse(text);
}

async function scoreJob(profileCtx, job) {
  const prompt = buildUserPrompt(profileCtx, job);
  return USE_XAI ? await scoreWithXai(prompt) : await scoreWithGemini(prompt);
}

// ---------- Main ----------

async function main() {
  console.log(`AI Job Scorer — ${USE_XAI ? `xAI / ${XAI_MODEL}` : `Gemini / ${GEMINI_MODEL}`}`);
  console.log('━'.repeat(50));

  const profileCtx = loadProfileContext();
  console.log(`Profile loaded: CV ${profileCtx.cv.length} chars, _profile.md ${profileCtx.profile.length} chars`);

  let query = supabase
    .from('jobs')
    .select('id, company, role, location, url, jd_text, salary_raw, score, stage')
    .limit(limit);
  if (!scoreAll) query = query.is('score', null);
  query = query.order('date_saved', { ascending: false });

  const { data: jobs, error } = await query;
  if (error) {
    console.error('Supabase fetch error:', error.message);
    process.exit(1);
  }

  console.log(`Jobs to score: ${jobs.length} (limit ${limit}, ${scoreAll ? 'all' : 'unrated only'})`);
  if (jobs.length === 0) {
    console.log('Nothing to do.');
    return;
  }

  let scored = 0;
  let failed = 0;
  // Rate limit: xAI is generous (~60 RPM on grok-3-mini), Gemini free = 15 RPM
  const delayMs = USE_XAI ? 1100 : 4200;

  for (const job of jobs) {
    const title = job.role.length > 45 ? job.role.slice(0, 42) + '…' : job.role;
    process.stdout.write(`  • ${(job.company || '').padEnd(24).slice(0, 24)} ${title.padEnd(46)} `);
    try {
      const result = await scoreJob(profileCtx, job);
      process.stdout.write(`→ ${result.score}/5 ${result.archetype}\n`);

      if (!dryRun) {
        const updates = {
          score: result.score,
          excitement: result.excitement,
          archetype: result.archetype,
          reasoning: result.reasoning,
          sponsorship: result.sponsorship,
        };
        const { error: upErr } = await supabase.from('jobs').update(updates).eq('id', job.id);
        if (upErr) console.warn(`    ⚠ Update failed: ${upErr.message}`);
      }
      scored++;
      await new Promise((r) => setTimeout(r, delayMs));
    } catch (err) {
      process.stdout.write(`✗ ${err.message?.slice(0, 80)}\n`);
      failed++;
    }
  }

  console.log('━'.repeat(50));
  console.log(`Scored: ${scored} · Failed: ${failed}`);
  if (dryRun) console.log('(dry run — no DB updates)');
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
