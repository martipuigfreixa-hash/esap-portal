-- Demo sandboxes: each visitor of /demo gets a fund of their own, marked is_demo, deleted after 24 hours.
alter table public.funds add column if not exists is_demo boolean not null default false;
alter table public.funds add column if not exists ai_runs integer not null default 0;
create index if not exists funds_demo on public.funds(is_demo, created_at);
