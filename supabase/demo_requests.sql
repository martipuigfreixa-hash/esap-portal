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
