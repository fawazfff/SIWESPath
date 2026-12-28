import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const api = readFileSync(new URL('../api/assist.js', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261222235000_scale_hardening.sql', import.meta.url), 'utf8');
const placementValidationMigration = readFileSync(new URL('../supabase/migrations/20261222235500_validate_saved_placement.sql', import.meta.url), 'utf8');

test('AI quota is consumed through one database RPC, not separate count and insert calls', () => {
  assert.match(api, /\/rest\/v1\/rpc\/consume_ai_request/);
  assert.doesNotMatch(api, /ai_request_log\?select=id/);
  assert.doesNotMatch(api, /method:\s*'POST'[\s\S]{0,300}ai_request_log/);
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /created_at >= pg_catalog\.clock_timestamp\(\) - interval '1 hour'/);
});

test('AI quota is consumed before report records are loaded', () => {
  const quotaCall = api.indexOf('await enforceUsageLimit(auth, action)');
  const reportLoad = api.indexOf('await loadReportSource(auth, user.id)');
  assert.ok(quotaCall >= 0);
  assert.ok(reportLoad > quotaCall);
});

test('AI upstream calls have explicit timeouts and the endpoint rejects oversized requests', () => {
  // Idempotent GETs go through fetchWithRetry, which applies a fresh
  // AbortSignal.timeout(timeoutMs) per attempt; auth passes its own budget.
  assert.match(api, /AbortSignal\.timeout\(timeoutMs\)/);
  assert.match(api, /timeoutMs: AUTH_TIMEOUT_MS/);
  assert.match(api, /timeoutMs = DATABASE_TIMEOUT_MS/);
  assert.match(api, /AbortSignal\.timeout\(DATABASE_TIMEOUT_MS\)/);
  assert.match(api, /AbortSignal\.timeout\(GEMINI_TIMEOUT_MS\)/);
  assert.match(api, /MAX_REQUEST_BYTES/);
  assert.match(api, /res\.status\(413\)/);
  assert.match(api, /res\.status\(504\)/);
});

test('placement saves use the database idempotency RPC and lock the button before async work', () => {
  const start = app.indexOf("host.addEventListener('click',async e=>{");
  const end = app.indexOf('function authPage(mode){', start);
  const handler = app.slice(start, end);
  assert.match(handler, /if\(!b\|\|b\.disabled\)return/);
  assert.ok(handler.indexOf('b.disabled=true') < handler.indexOf('await userNow()'));
  assert.match(handler, /supabase\.rpc\('save_placement_once'/);
  assert.doesNotMatch(handler, /from\('applications'\)\.insert/);
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /public\.save_placement_once/);
});

test('placement save RPC follows the same public availability rules as the finder', () => {
  assert.ok(placementValidationMigration.includes("availability_status = 'check_availability'"));
  assert.ok(placementValidationMigration.includes("availability_status = 'open' and verified is true"));
  assert.ok(placementValidationMigration.includes("timezone('Africa/Lagos'"));
});

test('new database functions are invoker functions with explicit execute grants', () => {
  assert.equal((migration.match(/security invoker/gi) || []).length, 3);
  assert.doesNotMatch(migration, /security definer/i);
  assert.match(migration, /revoke all on function public\.consume_ai_request\(text\)[\s\S]*?grant execute on function public\.consume_ai_request\(text\)\s+to authenticated/);
  assert.match(migration, /revoke all on function public\.save_placement_once\(uuid\)[\s\S]*?grant execute on function public\.save_placement_once\(uuid\)\s+to authenticated/);
});

test('usage log timestamps are assigned by the database, not trusted from a browser client', () => {
  assert.match(migration, /new\.created_at := pg_catalog\.clock_timestamp\(\)/);
  assert.match(migration, /new\.user_id is distinct from \(select auth\.uid\(\)\)/);
  assert.match(migration, /ai_request_log_user_created_idx/);
});
