import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('inline HTML scripts are valid browser JavaScript', () => {
  const scripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)]
    .filter(([, attributes, source]) => !/\\bsrc\\s*=/.test(attributes) && source.trim());

  assert.ok(scripts.length > 0, 'expected inline scripts in index.html');
  for (const [, attributes, source] of scripts) {
    assert.doesNotThrow(() => new Function(source), 'invalid inline script: ' + attributes);
  }
});

test('public placement and employer listings use bounded pages', () => {
  const placements = app.slice(app.indexOf('async function placements(){'), app.indexOf('function authPage(mode){'));
  const employers = app.slice(app.indexOf('async function employerDirectory(){'), app.indexOf('const routes={'));

  assert.match(placements, /\\.range\\(0,PAGE_SIZE-1\\)/);
  assert.match(placements, /\\.range\\(placementOffset,placementOffset\\+PAGE_SIZE-1\\)/);
  assert.match(employers, /\\.range\\(0,PAGE_SIZE-1\\)/);
  assert.match(employers, /\\.range\\(offset,offset\\+PAGE_SIZE-1\\)/);
});

test('dashboard counts public placements in the database instead of downloading every row', () => {
  const dashboard = app.slice(app.indexOf('async function dashboardPage(){'), app.indexOf('async function applicationsPage(){'));
  assert.equal((dashboard.match(/count:'exact',head:true/g) || []).length, 4);
  assert.doesNotMatch(dashboard, /from\\('placements'\\)\\.select\\('id,listing_status,availability_status,verified,deadline'\\)/);
});
