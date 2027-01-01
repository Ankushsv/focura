create table if not exists public.expedition_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_level integer not null default 1 check (current_level between 1 and 101),
  last_cleared_date date,
  completed jsonb not null default '{}'::jsonb,
  unlocked_skin_ids text[] not null default array['amber']::text[],
  selected_beacon_skin_id text not null default 'amber',
  updated_at timestamptz not null default now()
);

alter table public.expedition_progress enable row level security;

grant select, insert, update, delete on public.expedition_progress to authenticated;

drop policy if exists "expedition_select_own" on public.expedition_progress;
create policy "expedition_select_own"
  on public.expedition_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "expedition_insert_own" on public.expedition_progress;
create policy "expedition_insert_own"
  on public.expedition_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "expedition_update_own" on public.expedition_progress;
create policy "expedition_update_own"
  on public.expedition_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "expedition_delete_own" on public.expedition_progress;
create policy "expedition_delete_own"
  on public.expedition_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);
