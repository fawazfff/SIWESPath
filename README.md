# SIWESPath

A student-first SIWES companion for Nigerian university and polytechnic students. It connects placement discovery, eligibility comparison, application tracking, daily logbook records and report preparation.

## Student routes

- `/` Landing page
- `/placements` Search and filter placement records. Each listing shows its source and verification state.
- `/eligibility` Save a student profile and compare it with available listing information. This is guidance, not an employer decision.
- `/applications` Save placements, add applications, track status and prepare an editable application message.
- `/logbook` Save dated entries, use browser speech recognition where supported, and create weekly summaries from saved entries.
- `/reports` Edit and save a report draft based on the student's actual logbook records; print to PDF or download text.
- `/profile` Edit student and placement details.
- `/sign-in`, `/sign-up` Email authentication.

## Stack

- Static HTML, CSS and browser JavaScript
- Supabase Auth and Postgres with row-level security
- Vercel Node function for server-side Gemini requests
- Gemini 3.5 Flash-Lite is used for logbook wording assistance; the Gemini API key is server-side only

## Environment variables

Set the following in Vercel Project Settings → Environment Variables:

- `GEMINI_API_KEY`: required for logbook wording assistance.

The Supabase project URL and publishable key are currently configured in the browser client. The publishable key is intended for client use; database access must remain protected by RLS.

After adding `GEMINI_API_KEY`, redeploy production. The key must never be placed in browser JavaScript or committed to Git.

## Important product safeguards

- Placement listings are not automatically considered open. A record must be explicitly marked open and have a source/checked date before it can be treated as current.
- Eligibility comparisons only use stated listing information and never guarantee acceptance.
- Application messages are drafts and are never sent automatically.
- Logbook wording assistance must not invent work, tools, skills or results.
- Weekly summaries and report drafts are based on saved student records. Students must review them and follow their institution's report format.
- Browser voice recognition depends on browser support and microphone permission.

## Database

SIWESPath uses the connected Supabase project's existing `profiles`, `entries`, `weekly_summaries`, `reports` and `placements` tables plus a user-owned `applications` table. RLS is enabled and user-owned rows are scoped to `auth.uid()`.

## Deployment

The GitHub `main` branch deploys to Vercel. The Vercel rewrite excludes `/api/*` so the serverless Gemini endpoint remains reachable.
