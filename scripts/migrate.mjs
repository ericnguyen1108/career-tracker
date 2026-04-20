#!/usr/bin/env node

/**
 * Migration script — career-ops/data/applications.md → Supabase jobs table
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_ANON_KEY=... node migrate.mjs [--dry-run]
 */

import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const APPLICATIONS_PATH = process.env.HOME + '/career-ops/data/applications.md';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Error: Set SUPABASE_URL and SUPABASE_ANON_KEY env vars.');
  process.exit(1);
}

const dryRun = process.argv.includes('--dry-run');
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Parse markdown table
function parseTracker() {
  const text = readFileSync(APPLICATIONS_PATH, 'utf-8');
  const lines = text.split('\n');
  const rows = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    const cells = trimmed.split('|').slice(1, -1).map(c => c.trim());
    if (cells.length >= 2 && cells[0] === '#') continue;
    if (cells.length >= 2 && cells[0].match(/^-+$/)) continue;
    if (cells.every(c => c === '')) continue;

    const scoreMatch = (cells[4] || '').match(/([0-9.]+)/);
    const score = scoreMatch ? parseFloat(scoreMatch[1]) : null;
    const url = (cells[9] || '').trim();
    if (!url) continue;

    const notes = cells[8] || '';
    let sponsorship = 'unknown';
    if (/no sponsor/i.test(notes)) sponsorship = 'no_sponsor';

    // Map old status -> new stage
    const oldStatus = cells[5] || 'New';
    let stage = 'Bookmarked';
    if (oldStatus === 'Applied') stage = 'Applied';
    else if (oldStatus === 'Interview') stage = 'Interviewing';
    else if (oldStatus === 'Offer') stage = 'Accepted';
    else if (oldStatus === 'Rejected') stage = 'Rejected';
    else if (oldStatus === 'SKIP' || oldStatus === 'Discarded') stage = 'Archived';
    // 'New' / 'Evaluated' -> 'Bookmarked'

    // Convert score (1-5) to excitement (1-5 stars)
    const excitement = score ? Math.round(score) : null;

    rows.push({
      company: cells[2] || '',
      role: cells[3] || '',
      url,
      score,
      excitement,
      stage,
      notes,
      source: 'career-ops-migration',
      sponsorship,
      posted_date: cells[1] || null,
    });
  }

  return rows;
}

async function migrate() {
  console.log('Migration: career-ops tracker → Supabase\n');

  const rows = parseTracker();
  console.log(`Parsed ${rows.length} rows from applications.md`);

  if (dryRun) {
    console.log('\n(dry run)\n');
    console.log('First 3 rows:');
    console.log(JSON.stringify(rows.slice(0, 3), null, 2));
    return;
  }

  console.log('\nUpserting to Supabase...');
  const { data, error } = await supabase
    .from('jobs')
    .upsert(rows, { onConflict: 'url', ignoreDuplicates: false })
    .select();

  if (error) {
    console.error('✗ Error:', error.message);
    process.exit(1);
  }

  console.log(`✓ Upserted ${data.length} rows`);
}

migrate().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
