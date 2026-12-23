create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon;
grant select on public.app_admins to authenticated;
drop policy if exists "Admins can read their own membership" on public.app_admins;
create policy "Admins can read their own membership"
  on public.app_admins for select to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.opportunity_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source_type text not null check (source_type in ('greenhouse','lever','ashby','rss')),
  source_key text not null,
  state_scope text not null default 'Nigeria',
  authorized_to_republish boolean not null default false,
  auto_publish boolean not null default false,
  active boolean not null default true,
  last_synced_at timestamptz,
  last_sync_status text,
  last_sync_message text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint opportunity_sources_auto_publish_requires_authority
    check (auto_publish = false or authorized_to_republish = true),
  constraint opportunity_sources_source_unique unique (source_type, source_key)
);
alter table public.opportunity_sources enable row level security;
revoke all on public.opportunity_sources from anon;
grant select, insert, update, delete on public.opportunity_sources to authenticated;
drop policy if exists "Admins manage opportunity sources" on public.opportunity_sources;
create policy "Admins manage opportunity sources"
  on public.opportunity_sources for all to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

create table if not exists public.opportunity_ingestion_runs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.opportunity_sources(id) on delete set null,
  source_name text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running' check (status in ('running','success','partial','error')),
  fetched_count integer not null default 0,
  inserted_count integer not null default 0,
  updated_count integer not null default 0,
  skipped_count integer not null default 0,
  expired_count integer not null default 0,
  error_message text,
  details jsonb not null default '{}'::jsonb
);
alter table public.opportunity_ingestion_runs enable row level security;
revoke all on public.opportunity_ingestion_runs from anon;
grant select on public.opportunity_ingestion_runs to authenticated;
drop policy if exists "Admins read opportunity ingestion runs" on public.opportunity_ingestion_runs;
create policy "Admins read opportunity ingestion runs"
  on public.opportunity_ingestion_runs for select to authenticated
  using (exists (select 1 from public.app_admins a where a.user_id = (select auth.uid())));

create table if not exists public.opportunity_ingestion_keys (
  id smallint primary key default 1 check (id = 1),
  token_hash text not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.opportunity_ingestion_keys enable row level security;
revoke all on public.opportunity_ingestion_keys from anon, authenticated;

alter table public.placements
  add column if not exists source_id uuid references public.opportunity_sources(id) on delete set null,
  add column if not exists external_id text,
  add column if not exists source_published_at timestamptz,
  add column if not exists last_seen_at timestamptz,
  add column if not exists missing_runs smallint not null default 0,
  add column if not exists auto_imported boolean not null default false,
  add column if not exists search_document tsvector
    generated always as (
      setweight(to_tsvector('simple'::regconfig, coalesce(organisation,'')), 'A') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(role_title,'')), 'A') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(field,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(business_line,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(eligible_courses,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(eligibility_criteria,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(description,'')), 'C')
    ) stored;

drop index if exists public.placements_source_external_unique;
create unique index if not exists placements_source_external_unique
  on public.placements (source_id, external_id);
create index if not exists placements_search_document_gin
  on public.placements using gin (search_document);
create index if not exists placements_last_seen_idx
  on public.placements (source_id, last_seen_at desc)
  where auto_imported = true;
create index if not exists opportunity_sources_active_idx
  on public.opportunity_sources (active, source_type);

alter table public.itf_employer_directory
  add column if not exists search_document tsvector
    generated always as (
      setweight(to_tsvector('simple'::regconfig, coalesce(organisation,'')), 'A') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(business_line,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(courses,'')), 'B') ||
      setweight(to_tsvector('simple'::regconfig, coalesce(address,'')), 'C')
    ) stored;
create index if not exists itf_employer_search_document_gin
  on public.itf_employer_directory using gin (search_document);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  query_text text,
  state text,
  course text,
  alerts_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.saved_searches enable row level security;
revoke all on public.saved_searches from anon;
grant select, insert, update, delete on public.saved_searches to authenticated;
drop policy if exists "Users manage their own saved searches" on public.saved_searches;
create policy "Users manage their own saved searches"
  on public.saved_searches for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create index if not exists saved_searches_user_created_idx
  on public.saved_searches (user_id, created_at desc);
create index if not exists saved_searches_alerts_idx
  on public.saved_searches (alerts_enabled, user_id)
  where alerts_enabled = true;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notification_type text not null default 'opportunity',
  title text not null,
  message text not null,
  href text,
  placement_id uuid references public.placements(id) on delete cascade,
  saved_search_id uuid references public.saved_searches(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_user_placement_unique unique (user_id, placement_id)
);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
grant select, update on public.notifications to authenticated;
drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Users update their own notification read state" on public.notifications;
create policy "Users update their own notification read state"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

create or replace function public.search_siwes_placements(
  p_query text default null,
  p_state text default null,
  p_course text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  created_at timestamptz,
  organisation text,
  role_title text,
  field text,
  state text,
  description text,
  eligibility_criteria text,
  source_url text,
  deadline date,
  verified boolean,
  listing_status text,
  availability_status text,
  last_checked_at timestamptz,
  application_url text,
  company_url text,
  employer_email text,
  employer_phone text,
  itf_contact_email text,
  itf_area_office text,
  business_line text,
  privacy_url text,
  privacy_notice text,
  search_rank real,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      nullif(btrim(p_query), '') as query_text,
      nullif(btrim(p_state), '') as state_text,
      nullif(btrim(p_course), '') as course_text,
      case when nullif(btrim(p_query), '') is null then null
        else pg_catalog.websearch_to_tsquery('simple'::regconfig, btrim(p_query)) end as query_ts
  ),
  matches as (
    select
      p.*,
      case when params.query_ts is null then 0::real
        else pg_catalog.ts_rank_cd(p.search_document, params.query_ts) end as rank_value
    from public.placements p
    cross join params
    where p.listing_status = 'open'
      and p.availability_status in ('open','check_availability')
      and (p.deadline is null or p.deadline >= pg_catalog.timezone('Africa/Lagos', pg_catalog.now())::date)
      and (
        p.application_url is not null or p.company_url is not null or p.employer_email is not null
        or p.itf_contact_email is not null or p.employer_phone is not null
      )
      and (params.state_text is null or p.state ilike '%' || params.state_text || '%')
      and (params.course_text is null or
        p.eligible_courses ilike '%' || params.course_text || '%' or
        p.eligibility_criteria ilike '%' || params.course_text || '%' or
        p.description ilike '%' || params.course_text || '%' or
        p.field ilike '%' || params.course_text || '%' or
        p.business_line ilike '%' || params.course_text || '%')
      and (
        params.query_text is null or
        p.search_document @@ params.query_ts or
        p.organisation ilike '%' || params.query_text || '%' or
        p.role_title ilike '%' || params.query_text || '%' or
        p.description ilike '%' || params.query_text || '%'
      )
  )
  select
    m.id,m.created_at,m.organisation,m.role_title,m.field,m.state,m.description,
    m.eligibility_criteria,m.source_url,m.deadline,m.verified,m.listing_status,
    m.availability_status,m.last_checked_at,m.application_url,m.company_url,
    m.employer_email,m.employer_phone,m.itf_contact_email,m.itf_area_office,
    m.business_line,m.privacy_url,m.privacy_notice,m.rank_value,
    pg_catalog.count(*) over () as total_count
  from matches m
  order by
    case when m.availability_status='open' and m.verified=true then 0 else 1 end,
    m.rank_value desc,
    m.deadline asc nulls last,
    m.created_at desc nulls last,
    m.id
  limit least(greatest(coalesce(p_limit,25),1),100)
  offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.search_siwes_placements(text,text,text,integer,integer) from public;
grant execute on function public.search_siwes_placements(text,text,text,integer,integer) to anon, authenticated;

create or replace function public.search_siwes_employers(
  p_query text default null,
  p_state text default null,
  p_course text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  organisation text,
  address text,
  state text,
  contact_phone text,
  contact_email text,
  area_office text,
  business_line text,
  students_requested text,
  courses text,
  source_type text,
  official_url text,
  application_url text,
  availability_status text,
  search_rank real,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      nullif(btrim(p_query), '') as query_text,
      nullif(btrim(p_state), '') as state_text,
      nullif(btrim(p_course), '') as course_text,
      case when nullif(btrim(p_query), '') is null then null
        else pg_catalog.websearch_to_tsquery('simple'::regconfig, btrim(p_query)) end as query_ts
  ),
  matches as (
    select
      e.*,
      case when params.query_ts is null then 0::real
        else pg_catalog.ts_rank_cd(e.search_document, params.query_ts) end as rank_value
    from public.itf_employer_directory e
    cross join params
    where (params.state_text is null or coalesce(e.state,e.address,'') ilike '%' || params.state_text || '%')
      and (params.course_text is null or e.courses ilike '%' || params.course_text || '%' or e.business_line ilike '%' || params.course_text || '%')
      and (
        params.query_text is null or
        e.search_document @@ params.query_ts or
        e.organisation ilike '%' || params.query_text || '%' or
        e.address ilike '%' || params.query_text || '%'
      )
  )
  select
    m.id,m.organisation,m.address,m.state,m.contact_phone,m.contact_email,
    m.area_office,m.business_line,m.students_requested,m.courses,m.source_type,
    m.official_url,m.application_url,m.availability_status,m.rank_value,
    pg_catalog.count(*) over () as total_count
  from matches m
  order by m.rank_value desc, m.organisation asc, m.id
  limit least(greatest(coalesce(p_limit,25),1),100)
  offset greatest(coalesce(p_offset,0),0);
$$;
revoke all on function public.search_siwes_employers(text,text,text,integer,integer) from public;
grant execute on function public.search_siwes_employers(text,text,text,integer,integer) to anon, authenticated;

create or replace function public.expire_stale_siwes_placements()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  updated_count integer;
begin
  update public.placements
  set listing_status='expired',
      availability_status='closed',
      last_checked_at=pg_catalog.now()
  where listing_status='open'
    and availability_status in ('open','check_availability')
    and deadline is not null
    and deadline < pg_catalog.timezone('Africa/Lagos', pg_catalog.now())::date;
  get diagnostics updated_count = row_count;
  return updated_count;
end;
$$;
revoke all on function public.expire_stale_siwes_placements() from public;
grant execute on function public.expire_stale_siwes_placements() to service_role;
