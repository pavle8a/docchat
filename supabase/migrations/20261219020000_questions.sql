-- Phase 6: one row per question asked, to enforce the daily question limit
-- (20 a day on Free, see src/lib/plans.ts).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table public.questions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create index questions_user_id_created_at_idx on public.questions (user_id, created_at desc);

-- Logged-in users can count and add their own questions; they can't delete them.
grant select, insert on public.questions to authenticated;

alter table public.questions enable row level security;

create policy "Users read own questions" on public.questions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own questions" on public.questions
  for insert to authenticated with check ((select auth.uid()) = user_id);
