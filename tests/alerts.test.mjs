import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alertConfig, daysUntilDate, dueProgrammes, isValidEmail, makeToken, readToken } from '../api/alerts.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('alerts config reports missing env by name only, never values', () => {
  const empty = alertConfig({});
  assert.equal(empty.configured, false);
  assert.deepEqual(empty.missing, ['BREVO_API_KEY', 'BREVO_SENDER_EMAIL']);
  const ok = alertConfig({ BREVO_API_KEY: 'xkeysib-secret', BREVO_SENDER_EMAIL: 'alerts@example.com', BREVO_LIST_ID: '7', CRON_SECRET: 's' });
  assert.equal(ok.configured, true);
  assert.equal(ok.listId, 7);
  assert.equal(alertConfig({ BREVO_API_KEY: 'k', BREVO_SENDER_EMAIL: 'not-an-email' }).configured, false);
});

test('confirm and unsubscribe tokens are signed, purpose-bound and expire', () => {
  const secret = 'test-secret';
  const confirm = makeToken('Ada@Example.com', 'confirm', secret, { c: ['siwes'], exp: Date.now() + 10000 });
  const payload = readToken(confirm, 'confirm', secret);
  assert.equal(payload.e, 'ada@example.com');
  assert.deepEqual(payload.c, ['siwes']);
  assert.equal(readToken(confirm, 'unsubscribe', secret), null);
  assert.equal(readToken(confirm, 'confirm', 'wrong-secret'), null);
  assert.equal(readToken(confirm + 'x', 'confirm', secret), null);
  const expired = makeToken('ada@example.com', 'confirm', secret, { exp: Date.now() - 1 });
  assert.equal(readToken(expired, 'confirm', secret), null);
});

test('due programmes are open rounds at 7, 3, 1 or 0 days only', () => {
  const now = new Date('2027-01-01T08:00:00Z'); // 09:00 Lagos
  assert.equal(daysUntilDate('2027-01-01', now), 0);
  assert.equal(daysUntilDate('2027-01-08', now), 7);
  assert.equal(daysUntilDate('2026-12-31', now), -1);
  assert.equal(daysUntilDate('2027-02-31', now), null);
  const due = dueProgrammes([
    { company: 'A', role: 'r', status: 'open', closing_date: '2027-01-08' },
    { company: 'B', role: 'r', status: 'open', closing_date: '2027-01-05' },
    { company: 'C', role: 'r', status: 'closed', closing_date: '2027-01-02' },
    { company: 'D', role: 'r', status: 'open', closing_date: null },
    { company: 'E', role: 'r', status: 'open', closing_date: '2027-01-01' }
  ], now);
  assert.deepEqual(due.map(p => p.company), ['E', 'A']);
  assert.ok(isValidEmail('a@b.co') && !isValidEmail('a@b') && !isValidEmail(''));
});

test('alerts UI is opt-in with honest not-configured fallback, cron wired', () => {
  const f = read('features.mjs');
  assert.match(f, /Email me before deadlines close/);
  assert.match(f, /only subscribed after you tap it/);
  assert.match(f, /not switched on yet, so you are not subscribed/);
  assert.match(f, /name="consent" required/);
  assert.ok(!f.includes('No reminder is sent'));
  const vercel = JSON.parse(read('vercel.json'));
  assert.deepEqual(vercel.crons, [{ path: '/api/alerts?cron=1', schedule: '0 7 * * *' }]);
  const api = read('api/alerts.js');
  assert.match(api, /ALERTS_NOT_CONFIGURED/);
  assert.match(api, /emailBlacklisted: true/);
  assert.ok(!api.includes('xkeysib-'), 'no committed Brevo key');
  assert.match(read('privacy.html'), /Deadline alerts by email/);
});

test('checked data: no open round past its deadline, last checked 1 Jan 2027', () => {
  const programmes = JSON.parse(read('data/programmes.json'));
  const leads = JSON.parse(read('data/graduate-leads.json'));
  for (const p of [...programmes, ...leads]) {
    assert.equal(p.last_checked, '2027-01-01', p.company);
    assert.ok(!(p.status === 'open' && p.closing_date && p.closing_date < '2027-01-01'), p.company + ' open past deadline');
  }
  assert.ok(leads.every(p => p.verified === false));
  // Public application emails only: no named-person inbox in leads.
  const mailtos = leads.map(p => p.apply_url).filter(u => u.startsWith('mailto:'));
  assert.ok(mailtos.length >= 2);
  assert.ok(mailtos.every(u => /careers@|graduatetrainee@/i.test(u)), mailtos.join(','));
});
