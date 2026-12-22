-- Match the save RPC's availability checks to the public placement finder.
-- This prevents a caller from saving an unverified listing marked simply "open".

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
      nullif(btrim(application_url), ''),
      nullif(btrim(company_url), ''),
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
    and (
      availability_status = 'check_availability'
      or (availability_status = 'open' and verified is true)
    )
    and (
      deadline is null
      or deadline >= (pg_catalog.timezone('Africa/Lagos', pg_catalog.now()))::date
    );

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
