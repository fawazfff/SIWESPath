import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('app surfaces have no decorative arrows, eyebrows, seamless or em dashes', () => {
  for (const f of ['index.html', 'app.js', 'features.mjs']) {
    const s = read(f);
    assert.ok(!s.includes('↗'), f + ' arrow');
    assert.ok(!s.includes('class="eyebrow"'), f + ' eyebrow');
    assert.ok(!/seamless/i.test(s), f + ' seamless');
    assert.ok(!s.includes('—'), f + ' em dash');
    assert.ok(!s.includes('✨'), f + ' sparkles');
  }
});

test('homepage keeps real numbers and plain headings', () => {
  const h = read('index.html');
  assert.ok(h.includes('52 programmes and 492 companies'));
  assert.ok(h.includes('How it works'));
  assert.ok(h.includes('1. Find where to apply'));
  assert.ok(!h.includes('Find. Apply. Record. Finish.'));
  assert.ok(h.includes('Anti-slop pass'));
});
