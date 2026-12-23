import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApplicationDrafts } from '../application-writing.mjs';

const student = {
  full_name: 'Amina Bello',
  course_of_study: 'Computer Science',
  level: '300 level',
  institution: 'Example University',
  email: 'amina@example.edu',
  phone: '+2348012345678'
};

const target = {
  name: 'Northstar Systems',
  role_title: 'Software Engineering SIWES',
  address: '12 Adeola Odeku Street, Victoria Island, Lagos'
};

test('application drafts personalise the organisation, student and real evidence', () => {
  const drafts = buildApplicationDrafts({
    student,
    target,
    form: {
      duration: '6 months',
      start_date: 'March 2027',
      interest: 'your software testing and cloud infrastructure work',
      skills: 'JavaScript, SQL and Git',
      evidence: 'a student portal project built with JavaScript and Supabase',
      portfolio: 'https://example.com'
    },
    now: new Date('2026-12-23T08:00:00Z')
  });

  assert.match(drafts.enquiry.subject, /SIWES.*Computer Science.*Amina Bello/);
  assert.match(drafts.enquiry.body, /Northstar Systems/);
  assert.match(drafts.enquiry.body, /March 2027/);
  assert.match(drafts.enquiry.body, /JavaScript, SQL and Git/);
  assert.match(drafts.enquiry.body, /student portal project/);
  assert.match(drafts.application.body, /Software Engineering SIWES/);
  assert.match(drafts.application.body, /I can provide my CV/);
  assert.doesNotMatch(drafts.application.body, /are attached for your review/);
  assert.match(drafts.coverLetter.body, /12 Adeola Odeku Street/);
  assert.match(drafts.coverLetter.body, /23 December 2026/);
  assert.match(drafts.followUp.body, /Date you sent the first email/);
  assert.match(drafts.aiPrompt.body, /Do not invent skills/);
});

test('missing details stay visible as placeholders rather than invented achievements', () => {
  const drafts = buildApplicationDrafts();
  assert.match(drafts.enquiry.body, /\[Your full name\]/);
  assert.match(drafts.enquiry.body, /\[Your institution\]/);
  assert.match(drafts.enquiry.body, /\[Add one genuine reason/);
  assert.match(drafts.enquiry.body, /\[Describe one real project/);
  assert.doesNotMatch(drafts.enquiry.body, /I have five years/);
});

test('drafts include correct contact details and the selected recruiter greeting', () => {
  const drafts = buildApplicationDrafts({
    student,
    target,
    form: { contact_name: 'Ms Okafor', student_email: 'student@example.edu', student_phone: '08000000000' }
  });
  assert.match(drafts.application.body, /^Dear Ms Okafor,/);
  assert.match(drafts.application.body, /student@example.edu/);
  assert.match(drafts.application.body, /08000000000/);
  assert.match(drafts.coverLetter.body, /Yours faithfully/);
});
