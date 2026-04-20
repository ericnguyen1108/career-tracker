-- Career Tracker — Supabase schema (Teal-style)
-- Run this in Supabase Dashboard > SQL Editor > New query

create extension if not exists "uuid-ossp";

-- =====================================================
-- JOBS table
-- =====================================================
create table if not exists jobs (
  id uuid primary key default uuid_generate_v4(),

  -- Core
  company text not null,
  role text not null,
  url text unique not null,
  location text,
  jd_text text,

  -- Compensation (extracted from JD or entered manually)
  salary_min numeric,
  salary_max numeric,
  salary_currency text default 'GBP',
  salary_raw text,

  -- Dates
  posted_date date,
  deadline date,
  date_saved timestamptz default now(),
  date_applied timestamptz,
  follow_up_date date,

  -- Discovery source
  source text default 'manual',

  -- AI scoring (optional, 1-5)
  score numeric(2,1),
  archetype text,
  reasoning text,

  -- User input
  excitement integer check (excitement >= 0 and excitement <= 5),
  notes text,

  -- Sponsorship
  sponsorship text default 'unknown',

  -- Teal-style stages
  stage text default 'Bookmarked' check (stage in (
    'Bookmarked',
    'Applying',
    'Applied',
    'Interviewing',
    'Negotiating',
    'Accepted',
    'Declined',
    'Rejected',
    'Archived',
    'No Response'
  )),

  -- Timestamps
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Indexes
create index if not exists jobs_stage_idx on jobs(stage);
create index if not exists jobs_score_idx on jobs(score desc);
create index if not exists jobs_excitement_idx on jobs(excitement desc);
create index if not exists jobs_created_idx on jobs(date_saved desc);
create index if not exists jobs_company_idx on jobs(company);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists jobs_updated_at on jobs;
create trigger jobs_updated_at
  before update on jobs
  for each row execute function update_updated_at();

-- Auto-set date_applied when stage becomes Applied
create or replace function set_date_applied()
returns trigger as $$
begin
  if new.stage = 'Applied' and (old.stage is null or old.stage != 'Applied') and new.date_applied is null then
    new.date_applied = now();
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists jobs_date_applied on jobs;
create trigger jobs_date_applied
  before update on jobs
  for each row execute function set_date_applied();

-- =====================================================
-- ROW LEVEL SECURITY (single-user mode)
-- =====================================================
alter table jobs enable row level security;

drop policy if exists "anon_all" on jobs;
create policy "anon_all" on jobs
  for all
  using (true)
  with check (true);

-- =====================================================
-- VIEWS
-- =====================================================

create or replace view pipeline_summary as
select
  stage,
  count(*) as count,
  round(avg(excitement)::numeric, 1) as avg_excitement,
  round(avg(score)::numeric, 1) as avg_score
from jobs
group by stage
order by case stage
  when 'Bookmarked' then 1
  when 'Applying' then 2
  when 'Applied' then 3
  when 'Interviewing' then 4
  when 'Negotiating' then 5
  when 'Accepted' then 6
  when 'Declined' then 7
  when 'Rejected' then 8
  when 'No Response' then 9
  when 'Archived' then 10
end;

-- Run this whole file in Supabase SQL Editor, then verify:
-- select count(*) from jobs;
