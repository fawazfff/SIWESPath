import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('inline HTML scripts are valid browser JavaScript', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes, source]) => !/\bsrc\s*=/.test(attributes) && !/application\/ld\+json/.test(attributes) && source.trim());

  assert.ok(scripts.length > 0, 'expected inline scripts in index.html');
  for (const [, attributes, source] of scripts) {
    assert.doesNotThrow(() => new Function(source), 'invalid inline script: ' + attributes);
  }
});

test('placements and employer listings use bounded keyset pagination', () => {
  const placements = app.slice(app.indexOf('async function placements(){'), app.indexOf('function authPage(mode){'));
  const employers = app.slice(app.indexOf('async function employerDirectory(){'), app.indexOf('const routes={'));
  const eligibility = app.slice(app.indexOf('async function eligibilityPage(){'), app.indexOf('async function reportPage(){'));

  assert.match(placements, /search_siwes_placements/);
  assert.match(placements, /search_siwes_employers/);
  assert.match(placements, /p_limit:PAGE_SIZE/);
  assert.match(placements, /p_offset:page\*PAGE_SIZE/);
  assert.match(placements, /discovery-next/);
  assert.match(placements, /discovery-prev/);
  assert.doesNotMatch(placements, /\.range\(/);

  assert.match(employers, /\.limit\(PAGE_SIZE\)/);
  assert.match(employers, /organisation\.gt\./);
  assert.match(employers, /id\.gt\./);
  assert.doesNotMatch(employers, /\.range\(/);

  assert.match(eligibility, /\.limit\(PAGE_SIZE\)/);
  assert.match(eligibility, /created_at\.lt\./);
  assert.doesNotMatch(eligibility, /\.range\(/);
});

test('dashboard counts public placements in the database instead of downloading every row', () => {
  const dashboard = app.slice(app.indexOf('async function dashboardPage(){'), app.indexOf('async function applicationsPage(){'));
  assert.equal((dashboard.match(/count:'exact',head:true/g) || []).length, 4);
  assert.doesNotMatch(dashboard, /from\('placements'\)\.select\('id,listing_status,availability_status,verified,deadline'\)/);
});

test('PostgREST cursor values escape reserved characters', () => {
  const helperExpression = app.split('const pgFilterValue = value => ')[1]?.split(';')[0];
  assert.ok(helperExpression, 'cursor escaping helper should be defined');
  const quoteValue = new Function('value', 'return ' + helperExpression);
  assert.equal(quoteValue('Alpha, Inc.'), '"Alpha, Inc."');
  assert.equal(quoteValue('A\\B "Group"'), '"A\\\\B \\"Group\\""');
});
