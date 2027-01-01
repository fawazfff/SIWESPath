import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('hero image is self-hosted and sized', () => {
  const h = read('index.html');
  assert.ok(!h.includes('myiuc.com') && !h.includes('claretianuniversity'), 'no hotlinked photos');
  assert.match(h, /<source type="image\/webp" srcset="\/hero\.webp"><img src="\/hero\.png"[^>]*width="1280" height="1080" loading="eager" fetchpriority="high"/);
  // Intro section removed in homepage simplification (2027-01-01); no intro image on homepage.
  assert.ok(!h.includes('/intro.webp'), 'intro image removed with intro section');
  assert.match(h, /heroPreload\.href='\/hero\.webp'/);
  for (const f of ['hero.png', 'hero.webp', 'intro.png', 'intro.webp', 'og-image.png'])
    assert.ok(existsSync(new URL('../' + f, import.meta.url)), f + ' exists');
  assert.match(h, /font-display:swap/);
});

test('every guide has an absolute 1200x630 og image', () => {
  for (const f of readdirSync(new URL('../guides/', import.meta.url)).filter(x => x.endsWith('.html'))) {
    const page = read('guides/' + f);
    assert.ok(page.includes('property="og:image" content="https://siwespath.vercel.app/og-image.png"'), f);
    assert.ok(page.includes('og:image:width" content="1200"'), f);
    assert.ok(page.includes('name="twitter:image" content="https://siwespath.vercel.app/og-image.png"'), f);
    assert.ok(page.includes('font-display:swap'), f);
  }
});

test('top guides have short keyword-first titles and a last-checked date', () => {
  const top = ['how-to-find-siwes-placement-nigeria', 'companies-that-accept-siwes-students-lagos',
    'siwes-logbook-sample', 'siwes-application-letter-sample', 'how-to-write-siwes-report', 'what-is-siwes',
    'graduate-trainee-programmes-nigeria', 'graduate-internships-nigeria',
    'siwes-placement-computer-science-students-nigeria', 'companies-accept-siwes-students-abuja',
    'siwes-allowance-itf-how-it-works', 'itf-form-8-scaf-siwes-documents', 'siwes-cv-sample-students',
    'siwes-defence-questions-answers', 'siwes-email-application-sample', 'siwes-introduction-letter-sample',
    'how-to-get-siwes-placement-without-connection', 'when-to-start-applying-for-siwes',
    'siwes-duration-6-months-guide', 'companies-accept-siwes-students-port-harcourt'];
  assert.equal(top.length, 20);
  for (const slug of top) {
    const page = read('guides/' + slug + '.html');
    const title = page.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(title.length < 60, slug + ' title ' + title.length);
    assert.ok(/Last checked ((28|30) December 2026|1 January 2027)/.test(page), slug + ' freshness');
  }
});

test('about and contact name the real builder with no fake credentials', () => {
  const h = read('index.html');
  assert.ok(h.includes('Fawaz Ibrahim, 19, based in Lagos'));
  assert.ok(h.includes('not an ITF official'));
  assert.ok(h.includes('never send your password'));
  assert.ok(h.includes('mailto:fawazsibrahim@gmail.com'));
  assert.ok(read('about.html').includes('Built by Fawaz Ibrahim in Lagos'));
  assert.ok(read('contact.html').includes('Email Fawaz Ibrahim'));
});

test('sitemap carries image entries for homepage and top guides', () => {
  const s = read('sitemap.xml');
  assert.ok(s.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  assert.ok(s.includes('<image:loc>https://siwespath.vercel.app/hero.png</image:loc>'));
  assert.ok((s.match(/<image:image>/g) || []).length >= 22);
});
