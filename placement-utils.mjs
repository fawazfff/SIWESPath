export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa',
  'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti',
  'Enugu', 'FCT (Abuja)', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano',
  'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger',
  'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara', 'Nationwide / Remote'
];

const stateNames = NIGERIAN_STATES
  .filter((name) => name !== 'FCT (Abuja)' && name !== 'Nationwide / Remote')
  .sort((a, b) => b.length - a.length);

export function normalizePlacementState(value) {
  const raw = String(value ?? '').toLowerCase().trim();
  if (!raw) return 'Location not stated';

  if (/\b(remote|nationwide)\b/.test(raw) || /^nigeria$/.test(raw)) {
    return 'Nationwide / Remote';
  }
  if (/\b(fct|federal capital territory|abuja)\b/.test(raw)) {
    return 'FCT (Abuja)';
  }

  for (const state of stateNames) {
    const escaped = state.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('\\b' + escaped + '\\b', 'i').test(raw)) return state;
  }
  return 'Location not stated';
}

export function getPlacementLocationState(record) {
  return normalizePlacementState(record?.state || record?.address || '');
}

export function getPublicPlacementStatus(placement, now = new Date()) {
  if (String(placement?.listing_status ?? '').toLowerCase() !== 'open') return null;

  if (placement?.deadline) {
    const deadline = String(placement.deadline).slice(0, 10);
    const deadlineEnd = new Date(deadline + 'T23:59:59');
    if (!Number.isNaN(deadlineEnd.getTime()) && deadlineEnd < now) return null;
  }

  const availability = String(placement?.availability_status ?? '').toLowerCase();
  if (availability === 'closed') return null;

  if (availability === 'open' && placement?.verified === true) {
    return { key: 'confirmed', label: 'Availability confirmed' };
  }
  if (availability === 'check_availability') {
    return { key: 'confirm', label: 'Confirm availability with employer' };
  }
  return null;
}


export function getMinimumDurationMonths(value) {
  const text = String(value ?? '').toLowerCase();
  const range = text.match(/(\d+)\s*(?:to|–|-)\s*(\d+)\s*months?/i);
  if (range) return Number(range[1]);
  const numeric = text.match(/(\d+)\s*months?/i);
  if (numeric) return Number(numeric[1]);
  const word = text.match(/\b(six|three|four)\s*[- ]?months?\b/i);
  if (!word) return null;
  return ({ three: 3, four: 4, six: 6 })[word[1].toLowerCase()];
}
