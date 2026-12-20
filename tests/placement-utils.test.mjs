import test from 'node:test';
import assert from 'node:assert/strict';
import { getPublicPlacementStatus, normalizePlacementState, NIGERIAN_STATES } from '../placement-utils.mjs';

test('recognises Nigerian states anywhere in a source location', () => {
  const cases = [
    ['Abakaliki, Ebonyi State', 'Ebonyi'],
    ['Abeokuta, Ogun State', 'Ogun'],
    ['Abuja, FCT', 'FCT (Abuja)'],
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

test('recognises every state and the FCT option', () => {\n  for (const state of NIGERIAN_STATES.filter((name) => name !== 'Nationwide / Remote')) {\n    const expected = state === 'FCT (Abuja)' ? state : state;\n    const source = state === 'FCT (Abuja)' ? 'Abuja, FCT' : 'Main office, ' + state + ' State';\n    assert.equal(normalizePlacementState(source), expected, source);\n  }\n});\n\ntest('does not mistake Nigeria for Niger', () => {
  assert.equal(normalizePlacementState('Nigeria'), 'Nationwide / Remote');
  assert.equal(normalizePlacementState('Lagos, Nigeria'), 'Lagos');
  assert.equal(normalizePlacementState('Minna, Niger State'), 'Niger');\n  assert.equal(normalizePlacementState('Riverside, unknown area'), 'Location not stated');
});

test('keeps unknown and remote locations distinct', () => {
  assert.equal(normalizePlacementState(''), 'Location not stated');
  assert.equal(normalizePlacementState('Remote, Nigeria'), 'Nationwide / Remote');
  assert.equal(normalizePlacementState('Nationwide'), 'Nationwide / Remote');
});

test('only publishes open listings with an explicit availability state', () => {
  assert.equal(getPublicPlacementStatus({ listing_status: 'needs_review', availability_status: 'check_availability' }), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'expired', availability_status: 'closed' }), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'open', availability_status: 'open', verified: true, deadline: '2000-01-01' }), null);
  assert.equal(getPublicPlacementStatus({ listing_status: 'open', availability_status: 'closed' }), null);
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
