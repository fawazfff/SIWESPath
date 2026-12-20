# SIWESPath

A student-first SIWES companion for Nigerian university and polytechnic students. It brings placement discovery, eligibility comparison, application tracking, daily logbook records and report preparation into one workflow.

## Student routes

- `/` Landing page
- `/placements` Search SIWES opportunities and browse the ITF/employer directory together, with state filters, source details and available contact links.
- `/employers` Browse the full employer directory by state, including ITF registered employers and published SIWES programme references.
- `/eligibility` Save course, level, CGPA, grading scale, required duration and preferred state. Compare against stated listing requirements. This is guidance, not an employer decision.
- `/applications` Save placements, add applications, track status and prepare an editable application message.
- `/logbook` Save dated entries, use browser speech recognition where supported, ask Gemini to improve wording and create weekly summaries from saved entries.
- `/reports` Draft a report with Gemini using records fetched server-side under the signed-in student's Supabase session; edit, save, delete, print to PDF or download text.
- `/profile` Edit student and placement details.
- `/sign-in`, `/sign-up` Email/password authentication and Google sign-in.
- `/privacy`, `/terms` Data handling, AI use and service terms.

## Stack

- Static HTML, CSS and browser JavaScript
- Supabase Auth and Postgres with row-level security
- Netlify Function for server-side Gemini requests
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) for logbook wording and report drafting

## Netlify environment

Set in Site configuration → Environment variables:

- `GEMINI_API_KEY`: Gemini Developer API key. Production scope is required. Keep it server-side. Never add it to browser code or Git.

After changing environment variables, trigger a new production deploy.

## Enable Google sign-in

Google sign-in is implemented in the app, but it cannot work until the OAuth provider is enabled with credentials from the project owner's Google Cloud account.

1. In Google Cloud Console, create or select a project and configure the OAuth consent screen.
2. Create an OAuth Client ID with application type **Web application**.
3. Add `https://ujeyybdabqudzgvjbpiv.supabase.co/auth/v1/callback` as an **Authorised redirect URI** in Google Cloud. This is the Supabase callback, not the SIWESPath route.
4. Copy the Google Client ID and Client Secret.
5. In Supabase Dashboard → Authentication → Sign In / Providers → Google, enable Google and paste the Client ID and Client Secret.
6. In Supabase Dashboard → Authentication → URL Configuration, set Site URL to `https://siwespath.vercel.app` and add `https://siwespath.vercel.app/auth/callback` to Redirect URLs.
7. Save. Test Google sign-in on the production site. The app uses the Supabase OAuth callback and then returns to `/auth/callback`.

Do not commit the Google Client Secret. Do not paste it into the frontend or into a chat. Add credentials only in the Google and Supabase dashboards.

## AI safeguards

- The API verifies the Supabase access token before processing a request.
- Report source data is loaded by the server using the student's own authenticated Supabase session and RLS. The browser cannot choose another student's source records.
- AI request logs record only the user's ID, action type and timestamp, not prompts or generated text.
- A limit of 10 AI requests per student per hour is enforced.
- Logbook assistance must not invent work, tools, skills, dates or results. It can ask a clarification question.
- Report drafts are generated only from saved profile, logbook and weekly summary records. Missing facts must be left as clearly marked placeholders.
- Students must review AI output and follow their institution's required SIWES report format.
- AI requests are sent to Google's Gemini API only after the student explicitly presses the AI action.

## Placement and privacy safeguards

- A source marked official means the source is an organisation-controlled page. It does not prove that a placement is currently accepting students.
- Current availability is shown separately and must be confirmed directly with the organisation.
- Student-submitted listings are unverified until reviewed.
- Eligibility comparisons are not an employer decision and never guarantee acceptance.
- Third-party application websites have their own privacy policies. Students should review them before sharing NIN, identity documents, home address or next-of-kin information.
- Application messages are drafts and are never sent automatically.

## Database

SIWESPath uses the connected Supabase project with `profiles`, `entries`, `weekly_summaries`, `reports`, `placements`, `applications` and `ai_request_log`. RLS is enabled on user-owned tables and records are scoped to `auth.uid()`. The connected Supabase project is also used by another app, so avoid destructive schema changes or broad permission changes.

## Deployment

GitHub `main` deploys to Vercel. The Vercel rewrite excludes `/api/*` so the server-side Gemini endpoint remains reachable.
