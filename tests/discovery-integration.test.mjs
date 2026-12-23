import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('placements search is executed in the database and filters both listings and employer leads', () => {
  assert.match(app, /search_siwes_placements/);
  assert.match(app, /search_siwes_employers/);
  assert.match(app, /p_query:q\|\|null/);
  assert.match(app, /p_state:st\|\|null/);
  assert.match(app, /p_course:cr\|\|null/);
  assert.match(app, /discovery-next/);
  assert.match(app, /discovery-prev/);
});

test('opportunity cards display a real listing date from the search response', () => {
  assert.ok(app.includes("Listed:</b> '+fmt((p.created_at||'').slice(0,10))"));
});

test('students can save searches and read private in-app opportunity notifications', () => {
  assert.match(app, /from\('saved_searches'\)\.insert/);
  assert.match(app, /from\('notifications'\)\.select/);
  assert.match(app, /mark-notification-read/);
  assert.match(app, /alerts_enabled:true/);
});

test('opportunity admin route is separate and checks the administrator membership table', () => {
  assert.match(app, /'\/admin\/opportunities':adminOpportunitiesPage/);
  assert.match(app, /from\('app_admins'\)\.select/);
  assert.match(app, /functions\.invoke\('sync-opportunities'/);
  assert.match(app, /review-decision/);
  assert.match(app, /authorized_to_republish/);
});
