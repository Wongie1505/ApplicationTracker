-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Updates the existing table in place. Your applications are kept.

-- When an application was sent, used for "Applied 12 days ago"
alter table public.applications add column if not exists applied_at date;

-- "Draft" is now called "In progress"
alter table public.applications alter column status set default 'In progress';
update public.applications set status = 'In progress' where status = 'Draft';