import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const worker = readFileSync(new URL('../supabase/functions/sync-opportunities/index.ts', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261223082432_product_discovery_and_opportunity_ingestion.sql', import.meta.url), 'utf8');

test('feed ingestion requires recorded republication permission and manual review is the default', () => {
  assert.match(worker, /if \(!source\.authorized_to_republish\)/);
  assert.match(worker, /availability_status: "check_availability"/);
  assert.match(worker, /source\.auto_publish && newItems\.length/);
  const batchPayload = worker.slice(worker.indexOf("const payload = batch.map"), worker.indexOf("const upsertResponse = await db"));
  assert.doesNotMatch(batchPayload, /listing_status\s*:|verified\s*:/);
  assert.match(worker, /if \(source\.auto_publish && newItems\.length\)/);
  assert.match(worker, /listing_status: "open"/);
  assert.match(worker, /verified: true/);
  assert.match(migration, /authorized_to_republish boolean not null default false/);
  assert.match(migration, /auto_publish boolean not null default false/);
  assert.match(migration, /auto_publish = false or authorized_to_republish = true/);
});

test('public ATS sources are bounded, filtered to student roles and preserve the original listing link', () => {
  assert.match(worker, /greenhouse/);
  assert.match(worker, /lever/);
  assert.match(worker, /ashby/);
  assert.match(worker, /RSS/);
  assert.match(worker, /studentRole/);
  assert.match(worker, /source_url: listingUrl/);
  assert.match(worker, /application_url: applyUrl/);
  assert.match(worker, /MAX_BYTES/);
  assert.match(worker, /AbortSignal\.timeout/);
  assert.match(worker, /redirect: "error"/);
});

test('feed refreshes are idempotent, batched, and keep manual rejected / expired states', () => {
  assert.match(worker, /on_conflict=source_id,external_id/);
  assert.match(worker, /i \+= 50/);
  assert.match(worker, /const oldByExternal = new Map/);
  const batchPayload = worker.slice(worker.indexOf("const payload = batch.map"), worker.indexOf("const upsertResponse = await db"));
  assert.doesNotMatch(batchPayload, /listing_status\s*:|verified\s*:/);
  assert.match(worker, /\["open", "needs_review"\]\.includes\(old\.listing_status\)/);
  assert.match(worker, /oldByExternal\.has\(job\.external_id\)/);
  assert.match(worker, /if \(complete\)/);
  assert.match(worker, /missing_runs/);
  assert.match(worker, /misses >= 2/);
});

test('partial RSS feeds are not used as complete snapshots for closing jobs', () => {
  assert.match(worker, /source\.source_type === "rss"/);
  assert.match(worker, /complete = false/);
});

test('scheduled sync uses a hashed token and admin review requires an admin membership check', () => {
  assert.match(worker, /SHA-256/);
  assert.match(worker, /verifyCron/);
  assert.match(worker, /verifyAdmin/);
  assert.match(worker, /app_admins/);
  assert.match(worker, /if \(!cron && !admin\)/);
  assert.match(worker, /if \(!admin\).*Scheduled sync cannot review/s);
});

test('new user-facing features are isolated by row-level security', () => {
  assert.match(migration, /alter table public\.saved_searches enable row level security/);
  assert.match(migration, /user_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /alter table public\.notifications enable row level security/);
  assert.match(migration, /Admins manage opportunity sources/);
});
