import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('android phone layer on every shell, guide and company page', () => {
  const files = [
    ...readdirSync(new URL('../', import.meta.url)).filter((f) => f.endsWith('.html') && f !== 'offline.html'),
    ...readdirSync(new URL('../guides/', import.meta.url)).filter((f) => f.endsWith('.html')).map((f) => 'guides/' + f),
    ...readdirSync(new URL('../companies/', import.meta.url)).filter((f) => f.endsWith('.html')).map((f) => 'companies/' + f),
  ];
  assert.ok(files.length >= 130, files.length + ' pages');
  for (const f of files) {
    const h = read(f);
    assert.ok(h.includes('id="android-round"'), f + ' android css');
    assert.ok(h.includes('viewport-fit=cover'), f + ' viewport-fit');
    assert.ok(h.includes('font-size:16px'), f + ' readable body');
    assert.ok(h.includes('min-height:48px'), f + ' 48px targets');
    assert.ok(h.includes('overflow-x:clip'), f + ' no horizontal scroll');
    assert.ok(h.includes('env(safe-area-inset-bottom)'), f + ' safe area');
  }
});

test('hero not preloaded on phones or slow data', () => {
  const h = read('index.html');
  assert.match(h, /innerWidth>760&&!slowNet/);
  assert.match(h, /saveData/);
  assert.match(h, /<source type="image\/webp" srcset="\/hero\.webp">/);
});

test('service worker offline, never caches private routes', () => {
  assert.ok(existsSync(new URL('../sw.js', import.meta.url)));
  assert.ok(existsSync(new URL('../offline/index.html', import.meta.url)));
  const sw = read('sw.js');
  for (const p of ['/api/', '/auth/', '/profile', '/applications', '/logbook']) assert.ok(sw.includes(p), p);
  assert.ok(sw.includes('/offline/'));
  const android = read('android.mjs');
  assert.ok(android.includes("register('/sw.js')"));
  assert.ok(android.includes('beforeinstallprompt'), 'honest install only');
  assert.ok(android.includes('siwesOverlay'), 'android back closes menu');
  assert.ok(read('app.js').includes("from './android.mjs'"));
});

test('phone keyboards and skeleton loading', () => {
  const app = read('app.js');
  const features = read('features.mjs');
  assert.ok(app.includes('inputmode="decimal"'), 'cgpa decimal keyboard');
  assert.ok(!app.includes('name="cgpa" type="number"'), 'no number spinner cgpa');
  assert.ok(app.includes('enterkeyhint="search"'));
  assert.ok(features.includes('inputmode="tel"'));
  assert.ok(app.includes("skeletonCards('Loading programmes"), 'placements skeleton');
  assert.ok(features.includes("skeletonCards('Loading companies"), 'companies skeleton');
});
