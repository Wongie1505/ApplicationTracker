-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- One table. Links and steps are stored as JSON on each application.

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  type text not null default 'Other',
  status text not null default 'Draft',
  deadline date,
  links jsonb not null default '[]',
  steps jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- Without this, anyone holding the public key could read every row
alter table public.applications enable row level security;

-- Each logged-in user can only see and change their own rows
create policy "own rows only"
  on public.applications
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);