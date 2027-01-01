import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { daysUntil, countdownChip } from '../features.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const esc = s => String(s);
test('countdown only for real dates, urgent at 3 days', () => {
  const now = new Date('2026-12-28T10:00:00');
  assert.equal(daysUntil(null, now), null);
  assert.equal(countdownChip(esc, null), '');
  const soon = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  assert.match(countdownChip(esc, soon), /urgent/);
  const later = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
  assert.match(countdownChip(esc, later), /Closes in/);
  assert.match(countdownChip(esc, '2026-12-01'), /Closed/);
});
test('seed data is clean: no UK directory row, programmes have employer links', () => {
  const dir = JSON.parse(read('data/directory-seed.json'));
  assert.ok(dir.length >= 490);
  assert.ok(!dir.some(x => x.state === 'United Kingdom'));
  assert.ok(!JSON.stringify(dir).includes('hr_contact'));
  const programmes = JSON.parse(read('data/programmes.json'));
  assert.ok(programmes.length >= 20);
  assert.ok(programmes.every(p => p.apply_url && !p.apply_url.includes('daniel-gua')));
  assert.equal(programmes.filter(p => p.closing_date).length, 8);
  const seasons = JSON.parse(read('data/seasons.json'));
  assert.equal(seasons.length, 12);
});
test('new routes wired with shells and sitemap', () => {
  const app = read('app.js'); const vercel = JSON.parse(read('vercel.json')); const sitemap = read('sitemap.xml');
  for (const r of ['seasons', 'directory', 'prep', 'cv-builder', 'mentors']) {
    assert.ok(app.includes("'/" + r + "':features."), r);
    assert.ok(!(vercel.rewrites||[]).some(x => x.source === '/' + r), 'no rewrite shadowing shell ' + r);
    assert.ok(sitemap.includes('https://siwespath.vercel.app/' + r), r);
    assert.equal(read(r + '.html').split('</head>')[1], read('index.html').split('</head>')[1], r);
  }
});
test('mentors page invents no mentors; prep questions are original sets', () => {
  const f = read('features.mjs');
  assert.match(f, /No fake profiles/);
  assert.match(f, /numericalQuestions/);
  assert.ok(!f.includes('daniel-gua'));
});
test('graduate expansion: categories present, leads labelled unverified', () => {
  const programmes = JSON.parse(read('data/programmes.json'));
  const leads = JSON.parse(read('data/graduate-leads.json'));
  assert.ok(programmes.some(p => p.category === 'trainee' && p.verified));
  assert.ok(programmes.some(p => p.category === 'graduate' && p.verified));
  assert.ok(leads.length >= 25 && leads.every(p => p.verified === false));
  assert.ok(leads.some(p => p.category === 'nysc'));
  const f = read('features.mjs');
  assert.match(f, /Graduate trainee/);
  assert.match(f, /From a job site/);
});
test('top nav puts placements, graduate programmes, directory, seasons, test prep first', () => {
  const index = read('index.html'); const app = read('app.js');
  for (const label of ['Placements', 'Graduate programmes', 'Companies', 'When to apply', 'Test prep']) {
    assert.ok(index.includes('>' + label + '</a>'), label);
    assert.ok(app.includes("'" + label + "'"), label);
  }
  assert.ok(index.includes('top-quick-links'));
  assert.ok(index.includes('/placements?cat=graduates'));
});
test('phone bottom tab bar plus accessible menu sheet; desktop seven sections', () => {
  const index = read('index.html'); const app = read('app.js');
  assert.ok(index.includes('class="bottom-tabbar"'));
  for (const label of ['Placements', 'Graduate', 'Companies', 'When', 'More']) assert.ok(index.includes('<span>' + label + '</span>'), label);
  assert.ok(index.includes('aria-controls="mobile-nav"'));
  assert.ok(index.includes("e.key==='Escape'"));
  for (const label of ['CV builder', 'Mentors', 'Test prep']) assert.ok(index.includes('>' + label + '</a>'), label);
  assert.ok(app.includes('aria-current'));
  assert.ok(app.includes("'/cv-builder','CV builder'"));
});
test('graduate SEO pages and verified dates', () => {
  for (const slug of ['graduate-internships-nigeria','graduate-trainee-programmes-nigeria']) {
    const page = read('guides/' + slug + '.html');
    assert.ok(page.includes('rel="canonical" href="https://siwespath.vercel.app/guides/' + slug + '"'), slug);
    assert.ok(page.includes('FAQPage') && page.includes('/cv-builder') && page.includes('/prep'), slug);
    assert.ok(read('sitemap.xml').includes('/guides/' + slug), slug);
    assert.ok(read('llms.txt').includes('/guides/' + slug), slug);
    assert.ok(read('index.html').includes('/guides/' + slug), slug);
  }
  const leads = JSON.parse(read('data/graduate-leads.json'));
  assert.ok(leads.every(p => p.last_checked === '2027-01-01'));
  assert.ok(!leads.some(p => p.status === 'open' && p.closing_date && p.closing_date < '2027-01-01'));
});
test('audit fixes: countdown calendar days, summary handler, reset cap, llms/sitemap', () => {
  const now = new Date('2026-12-31T09:00:00');
  assert.equal(daysUntil('2026-12-31', now), 0);
  assert.equal(daysUntil('2027-01-01', now), 1);
  assert.equal(daysUntil('2026-12-30', now), -1);
  assert.equal(daysUntil('2026-02-31', now), null);
  const app = read('app.js');
  assert.ok(app.includes("querySelectorAll('.entry-history').forEach"));
  assert.ok(app.includes('maxlength="128"'));
  assert.ok(app.includes("'/employers','/sign-in','/sign-up'"));
  const llms = read('llms.txt');
  for (const p of ['/mentors','/resources','/companies']) assert.ok(llms.includes('https://siwespath.vercel.app'+p), p);
  const sitemap = read('sitemap.xml');
  assert.ok(!sitemap.includes('/sign-up') && !sitemap.includes('/sign-in') && !sitemap.includes('/employers'));
  assert.ok(!read('index.html').includes('href="/demo.html"'));
});
