-- ResumeKit — resumes table + Anonymous Auth RLS
-- Run in the Supabase SQL editor.
-- Also enable: Authentication → Providers → Anonymous → Enable

create extension if not exists "pgcrypto";

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  section_order jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  content jsonb not null default '{}'::jsonb,
  version_store jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.resumes
  add column if not exists content jsonb not null default '{}'::jsonb;

-- Full SectionSubVersionsStore (sub-versions, order, titles, date format).
-- NULL = legacy row; hydrate from content on first open.
alter table public.resumes
  add column if not exists version_store jsonb;

create index if not exists resumes_user_id_updated_at_idx
  on public.resumes (user_id, updated_at desc);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists resumes_set_updated_at on public.resumes;
create trigger resumes_set_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security — each auth user (incl. anonymous) only sees own rows
-- ---------------------------------------------------------------------------
alter table public.resumes enable row level security;

drop policy if exists "resumes_select_own" on public.resumes;
create policy "resumes_select_own"
  on public.resumes for select
  using (auth.uid() = user_id);

drop policy if exists "resumes_insert_own" on public.resumes;
create policy "resumes_insert_own"
  on public.resumes for insert
  with check (auth.uid() = user_id);

drop policy if exists "resumes_update_own" on public.resumes;
create policy "resumes_update_own"
  on public.resumes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "resumes_delete_own" on public.resumes;
create policy "resumes_delete_own"
  on public.resumes for delete
  using (auth.uid() = user_id);

-- Optional demo fixtures (not visible under RLS to real users).
insert into public.resumes (id, user_id, title, tags, created_at, updated_at)
values
  (
    '11111111-1111-1111-1111-111111111111',
    '00000000-0000-0000-0000-000000000001',
    '字节跳动 · 产品经理',
    '["产品", "互联网"]'::jsonb,
    '2024-06-18T00:00:00Z',
    '2024-06-18T00:00:00Z'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    '00000000-0000-0000-0000-000000000001',
    '阿里巴巴 · 数据产品',
    '["数据", "产品"]'::jsonb,
    '2024-06-12T00:00:00Z',
    '2024-06-12T00:00:00Z'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    '00000000-0000-0000-0000-000000000001',
    '美团 · 用户增长',
    '["增长", "互联网"]'::jsonb,
    '2024-06-05T00:00:00Z',
    '2024-06-05T00:00:00Z'
  )
on conflict (id) do nothing;

-- Platform AI hourly rate-limit windows.
-- Private to service_role; anon/authenticated clients cannot read or mutate counters.

create table if not exists public.ai_rate_limit_windows (
  subject_type text not null check (subject_type in ('user', 'ip')),
  subject_key text not null,
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (subject_type, subject_key, window_start)
);

alter table public.ai_rate_limit_windows enable row level security;

revoke all on table public.ai_rate_limit_windows from anon, authenticated;
grant select, insert, update on table public.ai_rate_limit_windows to service_role;

create or replace function public.consume_ai_rate_limit(
  p_subject_type text,
  p_subject_key text,
  p_window_start timestamptz
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_subject_type not in ('user', 'ip') then
    raise exception 'invalid subject_type: %', p_subject_type;
  end if;
  if coalesce(p_subject_key, '') = '' then
    raise exception 'subject_key is required';
  end if;
  if p_window_start is null then
    raise exception 'window_start is required';
  end if;

  insert into public.ai_rate_limit_windows (
    subject_type,
    subject_key,
    window_start,
    request_count,
    updated_at
  )
  values (
    p_subject_type,
    p_subject_key,
    p_window_start,
    1,
    now()
  )
  on conflict (subject_type, subject_key, window_start)
  do update set
    request_count = public.ai_rate_limit_windows.request_count + 1,
    updated_at = now()
  returning request_count into v_count;

  return v_count;
end;
$$;

revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from public;
revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from anon;
revoke all on function public.consume_ai_rate_limit(text, text, timestamptz) from authenticated;
grant execute on function public.consume_ai_rate_limit(text, text, timestamptz) to service_role;
