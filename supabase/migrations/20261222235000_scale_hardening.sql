-- Harden per-student AI usage accounting and make placement saves idempotent.
-- All functions run as the caller so normal Row Level Security remains active.

create index if not exists ai_request_log_user_created_idx
  on public.ai_request_log (user_id, created_at desc);

create or replace function public.stamp_ai_request_created_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new.user_id is distinct from (select auth.uid()) then
    raise exception 'Invalid AI usage log owner' using errcode = '42501';
  end if;

  new.created_at := pg_catalog.clock_timestamp();
  return new;
end;
$function$;

drop trigger if exists ai_request_log_server_timestamp on public.ai_request_log;

create trigger ai_request_log_server_timestamp
before insert on public.ai_request_log
for each row
execute function public.stamp_ai_request_created_at();

-- A single RPC transaction serializes requests per student. This closes the
-- race where concurrent requests could all pass a separate count-then-insert.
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

  if p_action is null or p_action not in ('logbook', 'report') then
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

-- Makes "save placement" safe across double taps, multiple tabs and concurrent
-- devices without deleting existing duplicate application rows or requiring
-- a risky unique constraint on the existing applications table.
create or replace function public.save_placement_once(p_placement_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_existing_id uuid;
  v_new_id uuid;
  v_organisation text;
  v_role_title text;
  v_application_url text;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_placement_id is null then
    raise exception 'Placement is required' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      v_user_id::text || ':' || p_placement_id::text,
      0
    )
  );

  select id
    into v_existing_id
  from public.applications
  where user_id = v_user_id
    and placement_id = p_placement_id
  order by created_at asc
  limit 1;

  if v_existing_id is not null then
    return pg_catalog.jsonb_build_object(
      'saved', false,
      'application_id', v_existing_id
    );
  end if;

  select
    organisation,
    role_title,
    coalesce(
      application_url,
      company_url,
      case
        when employer_email is not null and btrim(employer_email) <> ''
          then 'mailto:' || btrim(employer_email)
        when itf_contact_email is not null and btrim(itf_contact_email) <> ''
          then 'mailto:' || btrim(itf_contact_email)
        else null
      end
    )
  into
    v_organisation,
    v_role_title,
    v_application_url
  from public.placements
  where id = p_placement_id
    and listing_status = 'open'
    and availability_status in ('open', 'check_availability')
    and (deadline is null or deadline >= current_date);

  if not found then
    raise exception 'This placement is no longer available to save' using errcode = 'P0002';
  end if;

  insert into public.applications (
    user_id,
    placement_id,
    organisation,
    role_title,
    application_url,
    status
  )
  values (
    v_user_id,
    p_placement_id,
    v_organisation,
    v_role_title,
    v_application_url,
    'saved'
  )
  returning id into v_new_id;

  return pg_catalog.jsonb_build_object(
    'saved', true,
    'application_id', v_new_id
  );
end;
$function$;

revoke all on function public.save_placement_once(uuid)
  from public, anon, service_role;
grant execute on function public.save_placement_once(uuid)
  to authenticated;

-- Trigger functions are implementation details, not public RPCs.
revoke all on function public.stamp_ai_request_created_at()
  from public, anon, authenticated, service_role;
