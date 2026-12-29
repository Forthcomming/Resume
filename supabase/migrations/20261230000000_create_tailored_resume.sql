-- One transaction: either both the shared phrasings and the resume exist, or neither does.
create or replace function public.create_tailored_resume(
  p_title text, p_content jsonb, p_assembly jsonb, p_previous jsonb, p_library jsonb
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  resume_id uuid;
begin
  if owner_id is null then raise exception 'Authentication required'; end if;

  if p_previous is null then
    insert into public.section_libraries (user_id, library) values (owner_id, p_library);
  else
    update public.section_libraries set library = p_library, updated_at = now()
      where user_id = owner_id and library = p_previous;
    if not found then raise exception 'Library changed; retry' using errcode = '40001'; end if;
  end if;

  insert into public.resumes (user_id, title, section_order, content, version_store)
    values (owner_id, p_title, p_assembly->'sectionOrder', p_content, p_assembly)
    returning id into resume_id;
  return resume_id;
end;
$$;

revoke all on function public.create_tailored_resume(text,jsonb,jsonb,jsonb,jsonb) from public;
grant execute on function public.create_tailored_resume(text,jsonb,jsonb,jsonb,jsonb) to authenticated;
