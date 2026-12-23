import test from 'node:test';
import assert from 'node:assert/strict';
import { getOpportunityMatchReasons, rankOpportunities } from '../opportunity-utils.mjs';

const student = {
  preferred_state: 'Lagos',
  course_of_study: 'Computer Science',
  level: '300 level'
};

test('recommendations explain location and course matches', () => {
  const reasons = getOpportunityMatchReasons(student, {
    state: 'Lekki, Lagos',
    eligible_courses: 'Computer Science, Software Engineering',
    availability_status: 'check_availability'
  });
  assert.ok(reasons.includes('Matches your preferred location'));
  assert.ok(reasons.includes('Mentions your course or discipline'));
});

test('a confirmed availability match ranks above a weaker location-only match', () => {
  const ranked = rankOpportunities(student, [
    { id: 'a', state: 'Lagos', field: 'IT support', availability_status: 'check_availability', verified: false },
    { id: 'b', state: 'Lagos', eligible_courses: 'Computer Science', availability_status: 'open', verified: true }
  ]);
  assert.equal(ranked[0].opportunity.id, 'b');
  assert.ok(ranked[0].reasons.includes('Employer availability confirmed'));
});

test('missing student preferences do not invent a match reason', () => {
  const reasons = getOpportunityMatchReasons({}, { state: 'Lagos', field: 'Software' });
  assert.deepEqual(reasons, []);
});
