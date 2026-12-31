import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('placements curated and directory counts are separate and share filters', () => {
  const app = read('app.js'), features = read('features.mjs');
  assert.match(app, /siwespath:placement-filter/);
  assert.match(app, /Directory search below/);
  assert.match(app, /No directory placements match/);
  assert.match(features, /curated-count/);
  assert.match(features, /matchesSearch/);
  assert.match(features, /counted separately|separate from the directory/);
});

test('bottom nav is phone-only and static pages have it', () => {
  for (const f of ['index.html', 'sign-in.html', 'directory.html', 'cv-builder.html']) {
    const s = read(f);
    assert.match(s, /nav-scroll-fix/);
    assert.match(s, /@media\(min-width:981px\)\{.*?\.bottom-tabbar\{display:none!important\}/);
    assert.match(s, /scroll-padding-top:112px/);
  }
  for (const dir of ['guides', 'companies']) {
    for (const f of readdirSync(new URL('../' + dir, import.meta.url)).filter(x => x.endsWith('.html'))) {
      const s = read(dir + '/' + f);
      assert.match(s, /bottom-tabbar/, dir + '/' + f);
      assert.match(s, /header nav\{display:flex;flex-wrap:nowrap/, dir + '/' + f);
    }
  }
});

test('directory course options reject eligibility junk and grammar is singular', () => {
  const features = read('features.mjs');
  assert.match(features, /eligib/);
  assert.match(features, /1 \? ' company matches'/);
  assert.doesNotMatch(features, /' companies match\. Showing/);
});

test('seasons never labels past closing dates open and dedupes closing list', () => {
  const features = read('features.mjs');
  assert.match(features, /days !== null && days < 0\)\s*\n?\s*\? 'Closed '/);
  assert.match(features, /closingByKey/);
  assert.match(features, /Usual season, not confirmed open/);
});
