-- Assessments: a data room per prospective investee, analysed by Claude into E&S gaps and a draft ESAP.
-- Only the fund's managers can see them. Files go in the private "evidence" bucket under <fund_id>/assessments/<assessment_id>/.
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  company text not null,
  country text not null default '',
  fi_type text not null default '',
  status text not null default 'Draft' check (status in ('Draft','Analysing','Ready','Failed','Converted')),
  result jsonb,
  error text,
  started_at timestamptz,
  investee_id uuid references public.investees(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.assessment_files (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  mime text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists assessment_files_a on public.assessment_files(assessment_id);
alter table public.assessments enable row level security;
alter table public.assessment_files enable row level security;
drop policy if exists assessments_manager on public.assessments;
create policy assessments_manager on public.assessments for all
  using (fund_id = public.my_fund() and public.my_role() = 'manager')
  with check (fund_id = public.my_fund() and public.my_role() = 'manager');
drop policy if exists assessment_files_manager on public.assessment_files;
create policy assessment_files_manager on public.assessment_files for all
  using (fund_id = public.my_fund() and public.my_role() = 'manager')
  with check (fund_id = public.my_fund() and public.my_role() = 'manager');
grant select, insert, update, delete on public.assessments, public.assessment_files to authenticated, service_role;
