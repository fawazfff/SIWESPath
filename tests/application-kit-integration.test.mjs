import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('application toolkit is available from the dashboard, signed-in navigation and gated route', () => {
  assert.match(app, /applicationKitPage/);
  assert.match(app, /'\/application-kit':applicationKitPage/);
  assert.match(app, /'\/application-kit'/);
  assert.match(app, /Write a strong application/);
  assert.match(app, /Prepare application/);
});

test('application toolkit offers editable enquiry, application, cover letter, follow-up and prompt drafts', () => {
  assert.match(app, /data-draft="enquiry"/);
  assert.match(app, /data-draft="application"/);
  assert.match(app, /data-draft="coverLetter"/);
  assert.match(app, /data-draft="followUp"/);
  assert.match(app, /data-draft="aiPrompt"/);
  assert.match(app, /navigator\.clipboard\.writeText/);
  assert.match(app, /mailto:/);
});
