function parseDateKey(value) {
  const key = String(value ?? '').slice(0, 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(key)) {
    throw new TypeError('Expected a date in YYYY-MM-DD format.');
  }

  const date = new Date(key + 'T00:00:00.000Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== key) {
    throw new RangeError('Invalid calendar date: ' + key);
  }
  return date;
}

export function localDateKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('A valid Date is required.');
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function getWeekStartDateKey(value) {
  const date = parseDateKey(value);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  return date.toISOString().slice(0, 10);
}
