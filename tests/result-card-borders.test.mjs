import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

test('result cards have visible borders on every shell', () => {
  const shells = readdirSync('.').filter((f) => f.endsWith('.html'));
  assert.ok(shells.length >= 20);
  for (const f of shells) {
    const html = readFileSync(f, 'utf8');
    assert.match(html, /id="result-card-borders"/, f);
    assert.match(html, /\.placement-row[^}]*border:2px solid #b9c4d8/, f);
    assert.match(html, /@media\(max-width:760px\)/, f);
  }
});

test('guide and company result links are boxed cards', () => {
  for (const dir of ['guides', 'companies']) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.html'))) {
      const html = readFileSync(`${dir}/${f}`, 'utf8');
      assert.match(html, /id="result-card-borders"/, `${dir}/${f}`);
      assert.match(html, /\.related a\{[^}]*border:2px solid #b9c4d8/, `${dir}/${f}`);
    }
  }
});
