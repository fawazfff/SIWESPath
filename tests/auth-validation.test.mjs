import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const assist = readFileSync(new URL('../api/assist.js', import.meta.url), 'utf8');

// Pull the real helper out of app.js so the test exercises shipped code,
// the same way performance-boundaries.test.mjs extracts pgFilterValue.
const helperSource = app.split('const validateAuthInput = ')[1]?.split('\n')[0];
assert.ok(helperSource, 'validateAuthInput helper should be defined in app.js');
const validateAuthInput = new Function('return ' + helperSource.replace(/;$/, ''))();

test('signup accepts a normal email and an 8+ character password', () => {
  assert.equal(validateAuthInput('student@example.com', 'correct horse', 'signup'), '');
  assert.equal(validateAuthInput('  Student.Name+siwes@Example.COM ', '12345678', 'signup'), '');
});

test('signup rejects malformed emails before calling Supabase', () => {
  for (const email of ['', 'not-an-email', 'a@b', 'a b@example.com', '@example.com', 'a@.com', 'a@example.']) {
    assert.match(validateAuthInput(email, '12345678', 'signup'), /valid email/, email);
  }
  assert.match(validateAuthInput('a'.repeat(250) + '@example.com', '12345678', 'signup'), /valid email/);
});

test('signup enforces the 8 character password minimum', () => {
  assert.match(validateAuthInput('student@example.com', 'short', 'signup'), /at least 8/);
  assert.match(validateAuthInput('student@example.com', '', 'signup'), /Enter your password/);
  assert.match(validateAuthInput('student@example.com', 'x'.repeat(129), 'signup'), /at most 128/);
});

test('sign-in does not apply the signup minimum to existing passwords', () => {
  assert.equal(validateAuthInput('student@example.com', 'oldpass', 'signin'), '');
  assert.match(validateAuthInput('student@example.com', '', 'signin'), /Enter your password/);
  assert.match(validateAuthInput('bad', 'whatever', 'signin'), /valid email/);
});

test('handleAuth validates before any Supabase auth call', () => {
  const handler = app.slice(app.indexOf('async function handleAuth'));
  const validateAt = handler.indexOf('validateAuthInput(email,password,mode)');
  const signUpAt = handler.indexOf('supabase.auth.signUp');
  const signInAt = handler.indexOf('supabase.auth.signInWithPassword');
  assert.ok(validateAt > -1 && validateAt < signUpAt && validateAt < signInAt);
});

test('auth form fields carry native validation hints', () => {
  assert.match(app, /type="email"[^>]*required/);
  assert.match(app, /minlength=/);
  assert.match(app, /autocomplete="email"/);
  assert.match(app, /new-password/);
  assert.match(app, /current-password/);
});

test('no service-role or secret key ships to the browser or API route', () => {
  for (const [name, source] of [['app.js', app], ['index.html', index], ['api/assist.js', assist]]) {
    assert.doesNotMatch(source, /sb_secret_|service_role/i, name);
  }
  // The publishable key is public by design and protected by RLS.
  assert.match(app, /sb_publishable_/);
});
