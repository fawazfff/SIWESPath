import test from 'node:test';
import assert from 'node:assert/strict';
import { localDateKey, getWeekStartDateKey } from '../date-utils.mjs';

process.env.TZ = 'Africa/Lagos';

test('localDateKey follows the local calendar date, not the UTC date', () => {
  const shortlyAfterMidnightInLagos = new Date('2026-12-19T23:30:00.000Z');
  assert.equal(localDateKey(shortlyAfterMidnightInLagos), '2026-12-20');
});

test('week start is Monday and does not shift across time zones', () => {
  assert.equal(getWeekStartDateKey('2026-12-20'), '2026-12-14');
  assert.equal(getWeekStartDateKey('2026-12-21'), '2026-12-21');
  assert.equal(getWeekStartDateKey('2026-01-01'), '2025-12-29');
});

test('week start rejects invalid calendar dates', () => {
  assert.throws(() => getWeekStartDateKey('2026-02-31'), RangeError);
  assert.throws(() => getWeekStartDateKey('not-a-date'), TypeError);
});
