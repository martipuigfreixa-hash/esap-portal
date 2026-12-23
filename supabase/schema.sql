-- ESAP portal: database schema, security rules and file storage.
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists pgcrypto;

-- Funds (one per customer of the platform)
create table if not exists public.funds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Investees (the financial institutions a fund lends to)
create table if not exists public.investees (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  name text not null,
  country text not null default '',
  fi_type text not null default '',
  category text not null default '',
  created_at timestamptz not null default now()
);

-- People who can sign in. role: manager (fund E&S team) or investee (portal user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('manager','investee')),
  fund_id uuid not null references public.funds(id) on delete cascade,
  investee_id uuid references public.investees(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (role = 'manager' or investee_id is not null)
);

-- Invitations: an email that may join as manager or as a portal user of one investee
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager','investee')),
  investee_id uuid references public.investees(id) on delete cascade,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (fund_id, email)
);

-- ESAP items
create table if not exists public.esap_items (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  investee_id uuid not null references public.investees(id) on delete cascade,
  ref text not null,
  action text not null,
  standard text not null default '',
  deliverable text not null default '',
  due_date date,
  priority text not null default 'Medium',
  status text not null default 'Open' check (status in ('Open','Submitted','Changes requested','Accepted','Not accomplished')),
  ai_review jsonb,
  ai_sig text,
  ai_error text,
  submitted_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Evidence files (stored in the private "evidence" bucket)
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  investee_id uuid not null references public.investees(id) on delete cascade,
  item_id uuid not null references public.esap_items(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  mime text not null default '',
  uploaded_by uuid references auth.users(id) on delete set null,
  role text not null default 'investee',
  created_at timestamptz not null default now()
);

-- Conversation per item between fund and investee
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  investee_id uuid not null references public.investees(id) on delete cascade,
  item_id uuid not null references public.esap_items(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  role text not null check (role in ('fund','investee')),
  body text not null,
  created_at timestamptz not null default now()
);

-- Reminders sent to investees
create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  investee_id uuid not null references public.investees(id) on delete cascade,
  body text not null,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists esap_items_investee on public.esap_items(investee_id);
create index if not exists evidence_item on public.evidence(item_id);
create index if not exists messages_item on public.messages(item_id);

-- Helpers that read the signed-in person's profile (used by the security rules)
create or replace function public.my_fund() returns uuid language sql stable security definer set search_path = public as
$$ select fund_id from public.profiles where id = auth.uid() $$;
create or replace function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;
create or replace function public.my_investee() returns uuid language sql stable security definer set search_path = public as
$$ select investee_id from public.profiles where id = auth.uid() $$;

-- Table permissions (newer Supabase projects do not grant them automatically).
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Row level security: managers see their whole fund, investees only their own rows
alter table public.funds enable row level security;
alter table public.investees enable row level security;
alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.esap_items enable row level security;
alter table public.evidence enable row level security;
alter table public.messages enable row level security;
alter table public.followups enable row level security;

drop policy if exists funds_read on public.funds;
create policy funds_read on public.funds for select using (id = public.my_fund());

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (
  id = auth.uid() or (fund_id = public.my_fund() and public.my_role() = 'manager'));

drop policy if exists investees_read on public.investees;
create policy investees_read on public.investees for select using (
  fund_id = public.my_fund() and (public.my_role() = 'manager' or id = public.my_investee()));
drop policy if exists investees_write on public.investees;
create policy investees_write on public.investees for all using (
  fund_id = public.my_fund() and public.my_role() = 'manager') with check (fund_id = public.my_fund() and public.my_role() = 'manager');

drop policy if exists invites_manager on public.invites;
create policy invites_manager on public.invites for all using (
  fund_id = public.my_fund() and public.my_role() = 'manager') with check (fund_id = public.my_fund() and public.my_role() = 'manager');

drop policy if exists items_read on public.esap_items;
create policy items_read on public.esap_items for select using (
  fund_id = public.my_fund() and (public.my_role() = 'manager' or investee_id = public.my_investee()));
drop policy if exists items_write on public.esap_items;
create policy items_write on public.esap_items for all using (
  fund_id = public.my_fund() and public.my_role() = 'manager') with check (fund_id = public.my_fund() and public.my_role() = 'manager');

drop policy if exists evidence_read on public.evidence;
create policy evidence_read on public.evidence for select using (
  fund_id = public.my_fund() and (public.my_role() = 'manager' or investee_id = public.my_investee()));
drop policy if exists evidence_insert on public.evidence;
create policy evidence_insert on public.evidence for insert with check (
  fund_id = public.my_fund() and (public.my_role() = 'manager' or investee_id = public.my_investee()));
drop policy if exists evidence_delete on public.evidence;
create policy evidence_delete on public.evidence for delete using (
  fund_id = public.my_fund() and public.my_role() = 'manager');

drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages for select using (
  fund_id = public.my_fund() and (public.my_role() = 'manager' or investee_id = public.my_investee()));
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert with check (
  author_id = auth.uid() and fund_id = public.my_fund()
  and ((public.my_role() = 'manager' and role = 'fund') or (investee_id = public.my_investee() and role = 'investee')));

drop policy if exists followups_manager on public.followups;
create policy followups_manager on public.followups for all using (
  fund_id = public.my_fund() and public.my_role() = 'manager') with check (fund_id = public.my_fund() and public.my_role() = 'manager');

-- Private file storage. Paths look like: <fund_id>/<investee_id>/<item_id>/<file>
insert into storage.buckets (id, name, public, file_size_limit)
values ('evidence', 'evidence', false, 31457280)
on conflict (id) do nothing;

drop policy if exists evidence_files_read on storage.objects;
create policy evidence_files_read on storage.objects for select using (
  bucket_id = 'evidence' and (storage.foldername(name))[1] = public.my_fund()::text
  and (public.my_role() = 'manager' or (storage.foldername(name))[2] = public.my_investee()::text));
drop policy if exists evidence_files_upload on storage.objects;
create policy evidence_files_upload on storage.objects for insert with check (
  bucket_id = 'evidence' and (storage.foldername(name))[1] = public.my_fund()::text
  and (public.my_role() = 'manager' or (storage.foldername(name))[2] = public.my_investee()::text));
drop policy if exists evidence_files_delete on storage.objects;
create policy evidence_files_delete on storage.objects for delete using (
  bucket_id = 'evidence' and (storage.foldername(name))[1] = public.my_fund()::text and public.my_role() = 'manager');
-- Demo requests from the public website. Only the server (service role) can read or write them.
create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text not null default '',
  job_title text not null default '',
  message text not null default '',
  status text not null default 'New',
  created_at timestamptz not null default now()
);
alter table public.demo_requests enable row level security;
grant select, insert, update, delete on public.demo_requests to service_role;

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

-- Demo sandboxes: each visitor of /demo gets a fund of their own, marked is_demo, deleted after 24 hours.
alter table public.funds add column if not exists is_demo boolean not null default false;
alter table public.funds add column if not exists ai_runs integer not null default 0;
create index if not exists funds_demo on public.funds(is_demo, created_at);
