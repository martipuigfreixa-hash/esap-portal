-- Table permissions. Newer Supabase projects do not grant these automatically.
-- Row level security (in schema.sql) still decides which rows each person can see.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;
