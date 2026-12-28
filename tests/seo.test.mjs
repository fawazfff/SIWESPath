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
  assert.match(h, /SIWES &amp; Graduate Programmes in Nigeria/);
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
