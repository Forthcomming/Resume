-- Account-level shared section library (versions/facts).
-- Per-resume assembly stays in resumes.version_store.

create table if not exists public.section_libraries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  library jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.section_libraries enable row level security;

drop policy if exists "section_libraries_select_own" on public.section_libraries;
create policy "section_libraries_select_own"
  on public.section_libraries for select
  using (auth.uid() = user_id);

drop policy if exists "section_libraries_upsert_own" on public.section_libraries;
create policy "section_libraries_upsert_own"
  on public.section_libraries for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
