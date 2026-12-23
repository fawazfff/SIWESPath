drop index if exists public.placements_source_external_unique;
create unique index if not exists placements_source_external_unique on public.placements (source_id, external_id);
