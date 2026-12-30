import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../'+f, import.meta.url), 'utf8');
test('robots allows public pages and points to sitemap', () => {
  const r = read('robots.txt');
  assert.match(r, /Allow: \//);
  assert.match(r, /Sitemap: https:\/\/siwespath\.vercel\.app\/sitemap\.xml/);
  assert.match(r, /Disallow: \/admin\//);
});
test('sitemap lists public pages only', () => {
  const s = read('sitemap.xml');
  for (const p of ['/placements','/eligibility','/how-it-works','/resources','/about']) assert.ok(s.includes('https://siwespath.vercel.app'+p), p);
  assert.ok(!s.includes('/logbook'));
  assert.ok(!s.includes('/admin'));
});
test('cleanUrls serve per-route shells with unique static meta', () => {
  const v = JSON.parse(read('vercel.json'));
  assert.equal(v.cleanUrls, true);
  // No rewrite to index.html: it would serve the homepage title/canonical on every route.
  assert.ok(!(v.rewrites||[]).some(x => x.destination === '/index.html'));
  const titles = new Set();
  for (const r of ['placements','directory','seasons','prep','cv-builder','mentors','eligibility','how-it-works','about','resources','contact','employers']) {
    const page = read(r + '.html');
    assert.ok(page.includes('rel="canonical" href="https://siwespath.vercel.app/' + r + '"'), 'canonical ' + r);
    assert.ok(page.includes('hreflang="en-NG"'), 'hreflang ' + r);
    const title = page.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(!titles.has(title), 'duplicate title ' + r); titles.add(title);
  }
  for (const r of ['applications','logbook','profile','reports']) assert.ok(read(r + '.html').includes('noindex,nofollow'), 'noindex ' + r);
});
test('privacy and terms are real static pages', () => {
  const p = read('privacy.html');
  const t = read('terms.html');
  assert.ok(p.includes('rel="canonical" href="https://siwespath.vercel.app/privacy"'));
  assert.ok(t.includes('rel="canonical" href="https://siwespath.vercel.app/terms"'));
  assert.ok(p.includes('Gemini') && p.includes('fawazsibrahim@gmail.com'));
  assert.ok(t.includes('fawazsibrahim@gmail.com'));
  assert.ok(!p.includes('\u2014') && !t.includes('\u2014'));
});
test('homepage head has canonical, social and structured data', () => {
  const h = read('index.html');
  assert.match(h, /rel="canonical" href="https:\/\/siwespath\.vercel\.app\/"/);
  assert.match(h, /property="og:title"/);
  assert.match(h, /application\/ld\+json/);
  assert.match(h, /SIWES Placement in Nigeria, Graduate Jobs/);
  assert.match(h, /<noscript>/);
});
test('per-route meta updates title and canonical', () => {
  const a = read('app.js');
  assert.match(a, /PAGE_META/);
  assert.match(a, /applyPageMeta\(path\)/);
  assert.match(a, /noindex,nofollow/);
});

test('guide pages exist with canonical and faq schema', () => {
  const slugs = ['what-is-siwes','how-to-find-siwes-placement-nigeria','companies-that-accept-siwes-students-lagos','siwes-logbook-sample','how-to-write-siwes-report','siwes-application-letter-sample'];
  const sitemap = read('sitemap.xml');
  for (const slug of slugs) {
    const page = read('guides/' + slug + '.html');
    assert.ok(page.includes('rel="canonical" href="https://siwespath.vercel.app/guides/' + slug + '"'), slug);
    assert.ok(page.includes('FAQPage'), slug);
    assert.ok(sitemap.includes('/guides/' + slug), slug);
  }
  assert.ok(read('index.html').includes('/guides/siwes-logbook-sample'));
  assert.ok(read('sitemap.xml').includes('/guides/'));
});
test('every app route has a static shell so direct links never 404', () => {
  const body = read('index.html').split('</head>')[1];
  for (const r of ['placements','eligibility','applications','application-kit','logbook','reports','profile','sign-in','sign-up','about','how-it-works','resources','contact','employers','reset-password','auth/callback','admin/opportunities','seasons','directory','prep','cv-builder','mentors'])
    assert.equal(read(r + '.html').split('</head>')[1], body, r);
});
import { readdirSync } from 'node:fs';
test('every guide is in sitemap and guides index, with no em dashes', () => {
  const sitemap = read('sitemap.xml');
  const index = read('guides/index.html');
  const guides = readdirSync(new URL('../guides/', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html');
  assert.ok(guides.length >= 80, 'guide count ' + guides.length);
  for (const f of guides) {
    const slug = f.replace('.html', '');
    const page = read('guides/' + f);
    assert.ok(sitemap.includes('/guides/' + slug), 'sitemap ' + slug);
    assert.ok(index.includes('/guides/' + slug), 'guides index ' + slug);
    assert.ok(page.includes('rel="canonical" href="https://siwespath.vercel.app/guides/' + slug + '"'), 'canonical ' + slug);
    assert.ok(page.includes('FAQPage'), 'faq ' + slug);
    assert.ok(!page.includes('\u2014'), 'em dash ' + slug);
    assert.ok(page.includes('/sign-up') && page.includes('/placements'), 'cta ' + slug);
  }
});
test('contact mailto has a recipient and homepage has no em dashes', () => {
  const h = read('index.html');
  assert.ok(!h.includes('mailto:?'), 'empty mailto');
  assert.ok(h.includes('mailto:fawazsibrahim@gmail.com'));
  assert.ok(!h.includes('\u2014'));
});
test('guides have breadcrumb, byline, twitter and updated date; sitemap lastmod; llms and indexnow', () => {
  const guides = readdirSync(new URL('../guides/', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html');
  for (const f of guides) {
    const page = read('guides/' + f);
    assert.ok(page.includes('BreadcrumbList'), 'breadcrumb schema ' + f);
    assert.ok(page.includes('aria-label="Breadcrumb"'), 'visible breadcrumb ' + f);
    assert.ok(page.includes('Written by') && page.includes('Fawaz Ibrahim'), 'byline ' + f);
    assert.ok(page.includes('twitter:title'), 'twitter ' + f);
    assert.ok(page.includes('dateModified'), 'dateModified ' + f);
  }
  assert.ok(read('sitemap.xml').includes('<lastmod>'));
  assert.ok(read('llms.txt').includes('/guides/what-is-siwes'));
  assert.ok(!read('index.html').includes('name="keywords"'));
  assert.ok(read('index.html').includes('SearchAction'));
});
test('all 36 states plus FCT have a SIWES guide', () => {
  const states = ['abia','adamawa','akwa-ibom','anambra','bauchi','bayelsa','benue','borno','cross-river','delta','ebonyi','edo','ekiti','enugu','gombe','imo','jigawa','kaduna','kano','katsina','kebbi','kogi','kwara','nasarawa','niger','ogun','ondo','osun','oyo','plateau','rivers','sokoto','taraba','yobe','zamfara'];
  const sitemap = read('sitemap.xml');
  for (const st of states) {
    const page = read('guides/companies-accept-siwes-students-' + st + '.html');
    assert.ok(page.includes('SIWES Placement in'), st);
    assert.ok(sitemap.includes('/guides/companies-accept-siwes-students-' + st), 'sitemap ' + st);
  }
  assert.ok(read('guides/companies-that-accept-siwes-students-lagos.html').includes('Lagos'));
  assert.ok(read('guides/companies-accept-siwes-students-abuja.html').includes('Abuja'));
});

test('titles and descriptions fit search snippets, analytics present', () => {
  const files = readdirSync(new URL('../guides/', import.meta.url)).filter(f => f.endsWith('.html')).map(f => 'guides/' + f).concat(['index.html','privacy.html','terms.html']);
  for (const f of files) {
    const s = read(f);
    const title = s.match(/<title>(.*?)<\/title>/)[1];
    const desc = s.match(/name="description" content="(.*?)"/)[1];
    assert.ok(title.length <= 65, f + ' title ' + title.length);
    assert.ok(desc.length >= 110 && desc.length <= 165, f + ' desc ' + desc.length);
    assert.match(s, /_vercel\/insights\/script\.js/, f);
  }
});

test('50-article SEO batch: demo video, ai crawlers, clean sitemap', () => {
  const demo = read('demo.html');
  assert.ok(demo.includes('VideoObject') && demo.includes('WCfvk_WamJE'));
  assert.ok(read('sitemap.xml').includes('video:video'));
  assert.ok(!read('sitemap.xml').includes('<priority>'));
  const r = read('robots.txt');
  for (const b of ['OAI-SearchBot','PerplexityBot','Claude-SearchBot']) assert.ok(r.includes(b), b);
  assert.ok(read('index.html').includes('lang="en-NG"'));
  for (const s of ['siwes-email-application-sample','when-to-start-applying-for-siwes','siwes-placement-interview-questions','first-week-of-siwes-what-to-expect','siwes-application-no-reply-what-to-do','siwes-presentation-slides-outline'])
    assert.ok(read('guides/'+s+'.html').includes('Key facts'), s);
});

import { HOME_FAQ, PLACEMENTS_FAQ } from '../seo-faq.mjs';
import { PUBLIC_PAGES, placementsItemList, seasonsItemList, verifiedOpenProgrammes } from '../scripts/seo-schema.mjs';
const schemasOf = file => [...read(file).matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
  .map(m => JSON.parse(m[1]));
const jobPostingsIn = file => schemasOf(file)
  .filter(s => s['@type'] === 'ItemList')
  .flatMap(s => s.itemListElement.map(e => e.item))
  .filter(i => i['@type'] === 'JobPosting');

test('placements JobPosting schema covers verified open programmes only, never leads or closed', () => {
  const programmes = JSON.parse(read('data/programmes.json'));
  const leads = JSON.parse(read('data/graduate-leads.json'));
  const expected = verifiedOpenProgrammes(programmes);
  assert.ok(expected.length > 0);
  const jobs = jobPostingsIn('placements.html');
  assert.equal(jobs.length, expected.length);
  const leadKeys = new Set(leads.map(p => p.company + '|' + p.role));
  const closedKeys = new Set(programmes.filter(p => p.status !== 'open').map(p => p.company + '|' + p.role));
  for (const job of jobs) {
    const key = job.hiringOrganization.name + '|' + job.title;
    assert.ok(!leadKeys.has(key), 'unverified lead marked as JobPosting: ' + key);
    assert.ok(!closedKeys.has(key), 'closed programme marked as JobPosting: ' + key);
    assert.ok(job.description && job.url, key);
    // Google requires datePosted for job results: it is the last-checked
    // date, never an invented company posting date or stipend amount.
    assert.match(job.datePosted, /^\d{4}-\d{2}-\d{2}$/, 'datePosted ' + key);
    assert.ok(job.employmentType, 'employmentType ' + key);
    assert.ok(!('baseSalary' in job), 'invented salary ' + key);
    assert.equal(job.directApply, false, key);
  }
  // validThrough only where the company published a closing date.
  const byKey = new Map(expected.map(p => [p.company + '|' + p.role, p]));
  for (const job of jobs) {
    const p = byKey.get(job.hiringOrganization.name + '|' + job.title);
    assert.ok(p, 'JobPosting not in verified open data');
    assert.equal(job.validThrough, p.closing_date || undefined, p.company);
  }
  const list = schemasOf('placements.html').find(s => s['@type'] === 'ItemList');
  assert.equal(list.numberOfItems, expected.length);
  assert.deepEqual(list, placementsItemList(programmes), 'placements schema stale: run node scripts/seo-schema.mjs --write');
});

test('seasons ItemList is verified open programmes with published closing dates', () => {
  const programmes = JSON.parse(read('data/programmes.json'));
  const expected = verifiedOpenProgrammes(programmes).filter(p => p.closing_date);
  const jobs = jobPostingsIn('seasons.html');
  assert.equal(jobs.length, expected.length);
  assert.ok(jobs.every(j => j.validThrough), 'seasons job without closing date');
  const dates = jobs.map(j => j.validThrough);
  assert.deepEqual(dates, [...dates].sort(), 'seasons not soonest first');
  const list = schemasOf('seasons.html').find(s => s['@type'] === 'ItemList');
  assert.deepEqual(list, seasonsItemList(programmes), 'seasons schema stale: run node scripts/seo-schema.mjs --write');
});

test('public app pages have breadcrumb schema, private pages do not', () => {
  for (const slug of Object.keys(PUBLIC_PAGES)) {
    const crumb = schemasOf(slug + '.html').find(s => s['@type'] === 'BreadcrumbList');
    assert.ok(crumb, 'breadcrumb ' + slug);
    assert.equal(crumb.itemListElement[0].item, 'https://siwespath.vercel.app/');
    assert.equal(crumb.itemListElement[1].item, 'https://siwespath.vercel.app/' + slug);
    assert.equal(crumb.itemListElement[1].name, PUBLIC_PAGES[slug]);
  }
  for (const slug of ['applications', 'logbook', 'profile', 'reports']) {
    assert.ok(!schemasOf(slug + '.html').some(s => s['@type'] === 'BreadcrumbList'), 'private breadcrumb ' + slug);
    assert.ok(!schemasOf(slug + '.html').some(s => s['@type'] === 'JobPosting'), 'private jobposting ' + slug);
  }
});

test('homepage and placements FAQ schema matches the visible FAQ', () => {
  const homeFaq = schemasOf('index.html').find(s => s['@type'] === 'FAQPage');
  assert.ok(homeFaq, 'homepage FAQPage');
  assert.equal(homeFaq.mainEntity.length, HOME_FAQ.length);
  const body = read('index.html').split('</head>')[1];
  for (const [q, a] of HOME_FAQ) {
    assert.ok(body.includes(q), 'visible home question: ' + q);
    assert.ok(body.includes(a), 'visible home answer: ' + q);
  }
  const placementsFaq = schemasOf('placements.html').find(s => s['@type'] === 'FAQPage');
  assert.ok(placementsFaq, 'placements FAQPage');
  assert.deepEqual(
    placementsFaq.mainEntity.map(x => [x.name, x.acceptedAnswer.text]),
    PLACEMENTS_FAQ);
  // Placements renders the same list, so schema and page cannot drift.
  assert.ok(read('app.js').includes("from './seo-faq.mjs'"));
  assert.ok(read('app.js').includes('PLACEMENTS_FAQ.map'));
});

test('pillar guides have expanded FAQ with schema matching visible text', () => {
  for (const [slug, min] of [['graduate-internships-nigeria', 7], ['graduate-trainee-programmes-nigeria', 7], ['companies-that-accept-siwes-students-lagos', 6]]) {
    const page = read('guides/' + slug + '.html');
    const faq = schemasOf('guides/' + slug + '.html').find(s => s['@type'] === 'FAQPage');
    assert.ok(faq.mainEntity.length >= min, slug + ' faq count ' + faq.mainEntity.length);
    for (const q of faq.mainEntity) {
      assert.ok(page.includes('<h3>' + q.name + '</h3>'), slug + ' visible question: ' + q.name);
      assert.ok(page.includes(q.acceptedAnswer.text), slug + ' visible answer: ' + q.name);
    }
    assert.ok(!page.includes('\u2014'), 'em dash ' + slug);
  }
});

test('guides index groups every guide into clusters with hub links', () => {
  const index = read('guides/index.html');
  for (const heading of ['Start here', 'Graduate internships and trainee programmes', 'Companies by state and city', 'Placements by course', 'Applications and documents', 'Logbook, report and defence'])
    assert.ok(index.includes('<h2>' + heading + '</h2>'), 'cluster ' + heading);
  for (const href of ['/placements', '/directory', '/seasons', '/prep', '/cv-builder'])
    assert.ok(index.includes('href="' + href + '"'), 'hub link ' + href);
  const list = schemasOf('guides/index.html').find(s => s['@type'] === 'ItemList');
  const guides = readdirSync(new URL('../guides/', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html');
  assert.equal(list.numberOfItems, guides.length);
  for (const f of guides) assert.ok(index.includes('/guides/' + f.replace('.html', '')), 'grouped ' + f);
});

test('state and course guides link to the company directory and seasons hubs', () => {
  const guides = readdirSync(new URL('../guides/', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html');
  for (const f of guides) {
    const slug = f.replace('.html', '');
    if (!slug.startsWith('companies-') && !/^siwes-placement-.*-students/.test(slug)) continue;
    const page = read('guides/' + f);
    assert.ok(page.includes('href="/directory"'), 'directory hub ' + slug);
    assert.ok(page.includes('href="/seasons"'), 'seasons hub ' + slug);
  }
});

test('company pages cover verified programmes with faq, canonical, sitemap', () => {
  const programmes = JSON.parse(read('data/programmes.json'));
  const sitemap = read('sitemap.xml');
  const hub = read('companies/index.html');
  assert.ok(hub.includes('rel="canonical" href="https://siwespath.vercel.app/companies"'));
  assert.ok(sitemap.includes('https://siwespath.vercel.app/companies</loc>'));
  const files = readdirSync(new URL('../companies/', import.meta.url)).filter(f => f.endsWith('.html') && f !== 'index.html');
  assert.equal(files.length, programmes.length);
  for (const f of files) {
    const slug = f.replace('.html', '');
    const page = read('companies/' + f);
    assert.ok(page.includes('rel="canonical" href="https://siwespath.vercel.app/companies/' + slug + '"'), slug);
    assert.ok(page.includes('FAQPage') && page.includes('BreadcrumbList'), slug);
    assert.ok(!page.includes('\u2014'), 'em dash ' + slug);
    assert.ok(sitemap.includes('/companies/' + slug), 'sitemap ' + slug);
    assert.ok(hub.includes('/companies/' + slug), 'hub link ' + slug);
    assert.ok(page.includes('/placements') && page.includes('/sign-up'), 'cta ' + slug);
  }
});
