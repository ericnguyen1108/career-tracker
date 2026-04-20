import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Stage =
  | 'Bookmarked'
  | 'Applying'
  | 'Applied'
  | 'Interviewing'
  | 'Negotiating'
  | 'Accepted'
  | 'Declined'
  | 'Rejected'
  | 'No Response'
  | 'Archived';

export const STAGES: Stage[] = [
  'Bookmarked',
  'Applying',
  'Applied',
  'Interviewing',
  'Negotiating',
  'Accepted',
  'Declined',
  'Rejected',
  'No Response',
  'Archived',
];

// Top kanban chevrons (Teal shows 6)
export const PIPELINE_STAGES: Stage[] = [
  'Bookmarked',
  'Applying',
  'Applied',
  'Interviewing',
  'Negotiating',
  'Accepted',
];

export type Job = {
  id: string;
  company: string;
  role: string;
  url: string;
  location: string | null;
  jd_text: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  salary_raw: string | null;
  posted_date: string | null;
  deadline: string | null;
  date_saved: string;
  date_applied: string | null;
  follow_up_date: string | null;
  source: string;
  score: number | null;
  archetype: string | null;
  reasoning: string | null;
  excitement: number | null;
  notes: string | null;
  sponsorship: 'sponsors' | 'no_sponsor' | 'unknown';
  stage: Stage;
  created_at: string;
  updated_at: string;
};

export function formatSalary(j: Job): string {
  if (j.salary_max == null && j.salary_min == null) return j.salary_raw || '—';
  const sym =
    j.salary_currency === 'USD' ? 'US$' : j.salary_currency === 'EUR' ? '€' : '£';
  const fmt = (n: number) => sym + Math.round(n).toLocaleString();
  if (j.salary_max && !j.salary_min) return fmt(j.salary_max);
  if (j.salary_min && j.salary_max) return `${fmt(j.salary_min)}–${fmt(j.salary_max)}`;
  return j.salary_raw || '—';
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
