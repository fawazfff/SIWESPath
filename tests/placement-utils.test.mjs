import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPublicPlacementStatus,
  normalizePlacementState,
  NIGERIAN_STATES,
  getPlacementLocationState
} from '../placement-utils.mjs';

test('recognises Nigerian states anywhere in a source location', () => {
  const cases = [
    ['Abakaliki, Ebonyi State', 'Ebonyi'],
    ['Abeokuta, Ogun State', 'Ogun'],
    ['Abuja, FCT', 'FCT (Abuja)'],
    ['Federal Capital Territory, Abuja', 'FCT (Abuja)'],
    ['Lagos, Lekki Phase 1', 'Lagos'],
    ['Igbo-Efon, Lekki-Epe Expressway, Lagos', 'Lagos'],
    ['Awka / Onitsha, Anambra State', 'Anambra'],
    ['Warri / Effurun, Delta State', 'Delta'],
    ['Port Harcourt, Rivers State', 'Rivers'],
    ['Kano, Kano State', 'Kano'],
    ['Birnin Kebbi, Kebbi State', 'Kebbi'],
    ['Lokoja, Kogi State', 'Kogi'],
    ['Yola, Adamawa State', 'Adamawa'],
    ['Gusau, Zamfara State', 'Zamfara'],
    ['Nguru, Yobe State', 'Yobe'],
    ['Palmgroove, Lagos State', 'Lagos']
  ];

  for (const [location, expected] of cases) {
    assert.equal(normalizePlacementState(location), expected, location);
  }
});

test('recognises every Nigerian state and the FCT', () => {
  const states = NIGERIAN_STATES.filter((name) => name !== 'Nationwide / Remote');
  assert.equal(states.length, 37);

  for (const state of states) {
    const source = state === 'FCT (Abuja)'
      ? 'Abuja, FCT'
      : 'Main office, ' + state + ' State';
    assert.equal(normalizePlacementState(source), state, source);
  }
});

test('does not confuse Niger State with Nigeria', () => {
  assert.equal(normalizePlacementState('Nigeria'), 'Nationwide / Remote');
  assert.equal(normalizePlacementState('Lagos, Nigeria'), 'Lagos');
  assert.equal(normalizePlacementState('Minna, Niger State'), 'Niger');
  assert.equal(normalizePlacementState('Riverside, unknown area'), 'Location not stated');
});

test('keeps unknown and remote locations distinct', () => {
  assert.equal(normalizePlacementState(''), 'Location not stated');
  assert.equal(normalizePlacementState('Remote, Nigeria'), 'Nationwide / Remote');
  assert.equal(normalizePlacementState('Nationwide'), 'Nationwide / Remote');
});

test('hides listings awaiting review, expired, closed or past deadline', () => {
  const now = new Date('2026-12-20T12:00:00');
  assert.equal(getPublicPlacementStatus({ listing_status: 'needs_review', availability_status: 'check_availability' }, now), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'expired', availability_status: 'closed' }, now), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'open', availability_status: 'closed' }, now), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'open', availability_status: 'open', verified: true, deadline: '2026-12-19' }, now), null);
});

test('shows open listings with availability clearly separated from verification', () => {
  assert.deepEqual(
    getPublicPlacementStatus({ listing_status: 'open', availability_status: 'check_availability', verified: false }),
    { key: 'confirm', label: 'Confirm availability with employer' }
  );
  assert.deepEqual(
    getPublicPlacementStatus({ listing_status: 'open', availability_status: 'open', verified: true }),
    { key: 'confirmed', label: 'Availability confirmed' }
  );
  assert.equal(
    getPublicPlacementStatus({ listing_status: 'open', availability_status: 'open', verified: false }),
    null
  );
});

test('uses an address when an employer record has no separate state field', () => {
  assert.equal(getPlacementLocationState({ state: null, address: 'Ikeja, Lagos State' }), 'Lagos');
  assert.equal(getPlacementLocationState({ state: '', address: 'Kano Municipal, Kano' }), 'Kano');
  assert.equal(getPlacementLocationState({ state: null, address: 'Remote, Nigeria' }), 'Nationwide / Remote');
  assert.equal(getPlacementLocationState({ state: null, address: 'Location withheld' }), 'Location not stated');
});


test('extracts numeric, range and written SIWES duration requirements', async () => {
  const { getMinimumDurationMonths } = await import('../placement-utils.mjs');
  assert.equal(getMinimumDurationMonths('Minimum duration: 6 months'), 6);
  assert.equal(getMinimumDurationMonths('At least 3 months of training'), 3);
  assert.equal(getMinimumDurationMonths('3 to 6 months'), 3);
  assert.equal(getMinimumDurationMonths('six-month industrial attachment'), 6);
  assert.equal(getMinimumDurationMonths('four months'), 4);
  assert.equal(getMinimumDurationMonths('duration not specified'), null);
});
