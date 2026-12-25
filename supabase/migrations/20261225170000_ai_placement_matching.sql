-- Allow AI placement matching to consume the same per-student hourly quota
-- as logbook drafting and report drafting. The API keeps a compatibility
-- fallback for databases that have not run this migration yet.
create or replace function public.consume_ai_request(p_action text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_request_count bigint;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_action is null or p_action not in ('logbook', 'report', 'placement_match') then
    raise exception 'Unsupported AI action' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  select pg_catalog.count(*)
    into v_request_count
  from public.ai_request_log
  where user_id = v_user_id
    and created_at >= pg_catalog.clock_timestamp() - interval '1 hour';

  if v_request_count >= 10 then
    return false;
  end if;

  insert into public.ai_request_log (user_id, action)
  values (v_user_id, p_action);

  return true;
end;
$function$;

revoke all on function public.consume_ai_request(text)
  from public, anon, service_role;
grant execute on function public.consume_ai_request(text)
  to authenticated;
