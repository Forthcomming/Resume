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
