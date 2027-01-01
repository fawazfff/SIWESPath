import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('homepage is simple: 3 paths, proof, 3 steps, small tools row', () => {
  const shells = readdirSync('.').filter((f) => f.endsWith('.html') && readFileSync(f, 'utf8').includes('Start with one'));
  assert.ok(shells.length >= 20, shells.join(','));
  for (const f of shells) {
    const html = readFileSync(f, 'utf8');
    assert.ok(html.includes('class="proof-line">Searching is free'), f);
    assert.ok(html.includes('home-simple'), f);
    assert.ok(html.includes('1. Find where to apply'), f);
    assert.ok(html.includes('2. Apply on the company page'), f);
    assert.ok(html.includes('3. Keep your logbook and report'), f);
    assert.ok(html.includes('More tools when you need them'), f);
    assert.ok(!html.includes('SIWES is a lot to keep track of'), f);
    assert.ok(!html.includes('From finding a placement to finishing your report'), f);
    assert.ok(!html.includes('Other tools, when you need them'), f);
    assert.ok(!html.includes('Frequently asked questions'), f);
    assert.ok(!html.includes('See how SIWESPath fits into your training'), f);
  }
});

test('FAQ schema kept for SEO on homepage', () => {
  assert.ok(readFileSync('index.html', 'utf8').includes('"@type":"FAQPage"'));
});
