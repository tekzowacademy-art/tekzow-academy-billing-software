-- Run once in the NEW Supabase project (SQL Editor -> New query -> Run).
-- The app stores everything (settings, clients, invoices, quotations, login) in this one table.
create table if not exists public.tz_records (
  kind       text        not null,
  id         text        not null,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
-- Only the server (service role key) may read/write; the browser never talks to Supabase directly.
alter table public.tz_records enable row level security;
