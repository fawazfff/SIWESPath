import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fetchWithRetry } from '../api/assist.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const vercel = JSON.parse(read('vercel.json'));
const headerFor = (source) =>
  vercel.headers?.find((entry) => entry.source === source)?.headers?.find((h) => h.key === 'Cache-Control')?.value;

test('cache headers: guides SWR, images immutable, JS revalidates', () => {
  assert.match(headerFor('/guides/(.*)') || '', /stale-while-revalidate/);
  assert.match(headerFor('/(.*)\\.(jpg|jpeg|gif|png|svg|ico|webp|avif)') || '', /immutable/);
  // app.js is not content-hashed, so immutable caching would freeze deploys.
  const js = headerFor('/(.*)\\.(js|mjs)') || '';
  assert.match(js, /max-age=0/);
  assert.doesNotMatch(js, /immutable/);
});

test('cache headers: auth, private routes and API are never cached', () => {
  for (const source of ['/api/(.*)', '/auth/(.*)', '/admin/(.*)', '/sign-in', '/sign-up',
    '/reset-password', '/profile', '/applications', '/application-kit', '/logbook', '/reports']) {
    assert.match(headerFor(source) || '', /no-store/, source);
  }
});

test('app routes serve per-route shells, no index rewrite shadowing', () => {
  assert.ok(!(vercel.rewrites || []).some((r) => r.destination === '/index.html'));
  for (const route of ['placements','eligibility','applications','application-kit','logbook','reports','profile','sign-in','sign-up','about','how-it-works','resources','contact','employers','reset-password','auth/callback','admin/opportunities']) {
    assert.ok(read(route + '.html').includes('</html>'), route);
  }
});

function stubFetch(responses) {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    const next = responses[Math.min(calls, responses.length - 1)];
    calls++;
    if (next instanceof Error) throw next;
    return next;
  };
  return { restore: () => { globalThis.fetch = original; }, calls: () => calls };
}
const fakeResponse = (status, headers = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (name) => headers[name.toLowerCase()] ?? null },
  text: async () => ''
});

test('fetchWithRetry retries a 503 then succeeds', async () => {
  const stub = stubFetch([fakeResponse(503), fakeResponse(200)]);
  try {
    const res = await fetchWithRetry('https://example.test/x', {}, { baseDelayMs: 1 });
    assert.equal(res.status, 200);
    assert.equal(stub.calls(), 2);
  } finally { stub.restore(); }
});

test('fetchWithRetry does not retry a 400 or 401', async () => {
  for (const status of [400, 401]) {
    const stub = stubFetch([fakeResponse(status), fakeResponse(200)]);
    try {
      const res = await fetchWithRetry('https://example.test/x', {}, { baseDelayMs: 1 });
      assert.equal(res.status, status);
      assert.equal(stub.calls(), 1);
    } finally { stub.restore(); }
  }
});

test('fetchWithRetry gives up after 3 attempts on network errors', async () => {
  const stub = stubFetch([new Error('down'), new Error('down'), new Error('down'), new Error('down')]);
  try {
    await assert.rejects(fetchWithRetry('https://example.test/x', {}, { baseDelayMs: 1 }), /down/);
    assert.equal(stub.calls(), 3);
  } finally { stub.restore(); }
});

test('non-idempotent POSTs are not wrapped in retry', () => {
  const assist = read('api/assist.js');
  assert.doesNotMatch(assist, /fetchWithRetry\([^)]*consume_ai_request/);
  assert.doesNotMatch(assist, /fetchWithRetry\([^)]*generativelanguage/);
  const sync = read('supabase/functions/sync-opportunities/index.ts');
  assert.match(sync, /fetchExternal\(safe, "application\/json"\)/);
  assert.match(sync, /AbortSignal\.timeout\(TIMEOUT\)/);
});

test('client AI calls have a timeout with a plain error message', () => {
  const app = read('app.js');
  assert.match(app, /AbortSignal\.timeout\(45000\)/);
  assert.equal((app.match(/assistFetch\(\{method:'POST',/g) || []).length, 3);
  // Only the assistFetch helper itself may call fetch('/api/assist', ...).
  assert.equal((app.match(/fetch\('\/api\/assist'/g) || []).length, 1);
});

test('rollback doc and script exist and cover the durable route', () => {
  assert.ok(existsSync(new URL('../docs/ROLLBACK.md', import.meta.url)));
  assert.ok(existsSync(new URL('../scripts/rollback.sh', import.meta.url)));
  const doc = read('docs/ROLLBACK.md');
  assert.match(doc, /vercel promote|Promote to Production/);
  assert.match(doc, /git revert/);
  assert.match(doc, /migration/i);
  assert.match(read('scripts/rollback.sh'), /vercel promote/);
});
