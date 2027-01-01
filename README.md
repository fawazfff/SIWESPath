# SIWESPath

**Find a SIWES placement. Stay organised. Finish your training with confidence.**

SIWESPath is a student-first companion for Nigerian university and polytechnic students. It brings placement discovery, employer research, eligibility guidance, application tracking, daily logbook records and report preparation into one workspace.

**Live demo:** https://siwespath.vercel.app/  
**Source code:** https://github.com/fawazfff/SIWESPath

![SIWESPath student workflow](docs/siwespath-workflow.svg)

## What students can do

| Area | What it does |
| --- | --- |
| Placement finder | Search SIWES opportunities and employer records, filter by state, review source details and use available application or contact links. |
| AI placement matching | Signed-in students describe their skills, interests and goals. Gemini ranks current published placements against their saved course, level, CGPA, preferred state and required duration, with a fit score, grounded reasons, cautions to confirm, and a next step for each match. |
| Employer directory | Explore ITF and employer records by state, including published programme references and ITF area-office information. |
| Eligibility guide | Compare a student's course, level, CGPA, grading scale, required duration and preferred state with requirements stated in a listing. |
| Applications | Save opportunities, record application progress and prepare an editable application message. |
| Logbook | Save dated training entries, use speech recognition where supported, draft formal entries from rough notes with Gemini, and prepare weekly summaries. |
| SIWES reports | Draft a report from the student's saved profile and training records, then edit, save, print or download it. |
| Student profile | Keep academic, contact and placement details together. |
| Account | Register or sign in with email and password, or use Google sign-in when the Supabase OAuth provider is enabled. |

## How it works

1. **Create an account.** Register with email and password or continue with Google.
2. **Complete your profile.** Add your institution, department, course, level, CGPA and SIWES details.
3. **Find opportunities.** Search by organisation, role, field or Nigerian state. Check the source and available contact options.
4. **Check the details.** Eligibility comparisons are guidance based on the information published in a listing. Confirm current vacancies and requirements with the organisation.
5. **Track your training.** Save applications and keep dated logbook entries as your SIWES progresses.
6. **Prepare your report.** Use your saved records as the source for an editable report draft. Review it against your institution's format before submission.

## Placement data and trust

- The placement finder combines opportunity listings with the ITF/employer directory.
- The employer directory includes records across all 36 states and the FCT. Placement opportunities are only shown where the source data contains a location; the directory is not a promise of a live vacancy in every state.
- Search and state filters cover Nigeria's 36 states and the FCT, with nationwide or remote options where the source supports them.
- Listings without a usable application route, official website, valid email or phone contact are filtered out of discovery.
- Only listings marked open and not past their published deadline appear in the current-opportunity section. Listings awaiting review and expired listings are excluded.
- Availability and source review are shown separately. If availability has not been confirmed, students are told to contact the organisation before applying.
- A **Source reviewed** label describes the listing's source review. It does not mean an organisation is currently accepting students.
- A directory entry is not a confirmed vacancy. Contact the organisation or relevant ITF office to confirm availability, eligibility, deadlines and application steps.
- State information is shown as provided by the source. Missing locations are not guessed.

## Technology

- Static HTML, CSS and browser JavaScript
- Supabase Auth and Postgres
- Supabase Row Level Security for student-owned records
- Vercel Serverless Function (`api/assist.js`) for server-side Gemini requests
- Google Gemini (gemini-3.5-flash-lite) for AI placement matching, logbook entry drafting and report drafting

## AI safeguards

- The AI endpoint verifies the student's Supabase access token before processing a request.
- Report source data is fetched server-side using the signed-in student's session and database access policies.
- A limit of 10 AI requests per student per hour is enforced.
- Placement matching only ranks listings returned by the placement search. Returned match ids are validated server-side against that candidate set, scores are clamped, and listings whose availability is not confirmed are labelled as needing employer confirmation. Fit scores are not acceptance chances or eligibility decisions.
- Logbook assistance must not invent tasks, tools, skills, dates, results or other facts.
- Report drafts are based on saved profile, logbook and weekly-summary records. Missing facts should remain clearly marked for the student to complete.
- AI features run only after the student requests assistance. Students must review generated content and follow their institution's SIWES requirements.

## Privacy and student control

Student profiles, applications, logbook entries, summaries and report drafts are stored in Supabase and scoped to the signed-in account. Google sign-in is used for authentication only. SIWESPath does not request access to Gmail, Google Drive or contacts.

Do not enter passwords, NIN, bank details or another person's private information into AI prompts. External employer and application websites have their own privacy policies. Read them before sharing personal documents.

See the in-app [Privacy page](https://siwespath.vercel.app/privacy) and [Terms page](https://siwespath.vercel.app/terms).

## Running and deploying

This project is a static site served from the repository root, with Vercel handling the `/api/assist` serverless function. The `vercel.json` file routes application pages to `index.html` while preserving `/api/*` endpoints.

- **Build command:** none
- **Output directory:** repository root (`.`)
- **API route:** `/api/assist` is served by `api/assist.js`
- **AI environment variable:** `GEMINI_API_KEY` must be configured in Vercel's Production environment for server-side AI features.

The Gemini key must remain server-side. Never place it in browser code or commit it to Git.

## Deadline alerts (Brevo)

`api/alerts.js` sends free deadline alerts through Brevo. A visitor asks on the placements or seasons page, gets a confirmation link by email, and is only added as a Brevo contact after confirming. A daily Vercel Cron (07:00 UTC, 08:00 Lagos) emails subscribers when a tracked programme is 7, 3, 1 or 0 days from its published closing date. Every alert carries an unsubscribe link.

Set these in Vercel Production, then redeploy. Never commit the values:

- `BREVO_API_KEY` (required): Brevo, Settings, SMTP & API, API keys.
- `BREVO_SENDER_EMAIL` (required): a sender verified in Brevo under Senders & IP.
- `CRON_SECRET` (required for the daily digest): any long random string. Vercel Cron sends it as a Bearer token.
- `BREVO_LIST_ID` (optional): numeric id of the Brevo list for subscribers.
- `BREVO_SENDER_NAME` (optional): defaults to SIWESPath.
- `ALERTS_SECRET` (optional): signing secret for confirm and unsubscribe links. Falls back to the Brevo key.

Check setup without exposing values: open `https://siwespath.vercel.app/api/alerts?status=1`. Until the required variables are set, the endpoint returns 503, the page says alerts are not switched on yet, and nobody is told they subscribed. Brevo's free plan allows 300 emails a day, so each run sends at most 250 digests.

The public demo is hosted at **https://siwespath.vercel.app/**. Git pushes to `main` trigger Vercel deployments. Check the deployment's commit SHA and READY status before treating a change as live. Netlify configuration files are retained for reference but are not used in production.

## Google sign-in configuration

Google sign-in uses Supabase OAuth. To enable it:

1. Configure a Google OAuth Web application in Google Cloud Console.
2. Add https://ujeyybdabqudzgvjbpiv.supabase.co/auth/v1/callback as an authorised redirect URI in Google Cloud.
3. Enable Google under Supabase Dashboard → Authentication → Sign In / Providers and add the OAuth Client ID and Client Secret.
4. In Supabase Authentication → URL Configuration, set the Site URL to `https://siwespath.vercel.app` and add `https://siwespath.vercel.app/auth/callback` to the allowed redirect URLs.
5. Test sign-in from `https://siwespath.vercel.app`.

Keep the Google Client Secret in the Google and Supabase dashboards. Do not commit it or paste it into the frontend.

## Database

SIWESPath uses the connected Supabase project for authentication and application data. The app uses student profiles, placements, employer directory records, applications, logbook entries, weekly summaries, reports and AI request logs. User-owned records are protected by row-level security.

The Supabase project is shared with another application. Avoid destructive schema changes or broad permission changes.

## Project links

- [Live SIWESPath demo](https://siwespath.vercel.app/)
- [GitHub repository](https://github.com/fawazfff/SIWESPath)
- [Placement finder](https://siwespath.vercel.app/placements)
- [Employer directory](https://siwespath.vercel.app/employers)
- [Eligibility guide](https://siwespath.vercel.app/eligibility)
- [SIWES guides for Nigerian students](https://siwespath.vercel.app/guides)
- [What is SIWES?](https://siwespath.vercel.app/guides/what-is-siwes)
- [How to find a SIWES placement in Nigeria](https://siwespath.vercel.app/guides/how-to-find-siwes-placement-nigeria)
- [SIWES logbook sample](https://siwespath.vercel.app/guides/siwes-logbook-sample)
- [How to write a SIWES report](https://siwespath.vercel.app/guides/how-to-write-siwes-report)

## Performance engineering notes

The project includes a practical guide based on 20 web engineering articles, platform guides and case studies. It covers Core Web Vitals, mobile loading, image and font delivery, JavaScript cost, cursor pagination, caching, accessibility, measurement and the performance decisions applied to SIWESPath.

Read [docs/performance-engineering-notes.md](docs/performance-engineering-notes.md).

## Scale engineering playbook

The project includes a second engineering guide based on 20 articles from Meta, Instagram, Discord, Slack, Shopify, Airbnb, Pinterest and Google SRE. It documents patterns that fit SIWESPath, the changes made for safe retries and bounded AI work, and the infrastructure that is deliberately not being added prematurely.

Read [docs/scale-engineering-playbook.md](docs/scale-engineering-playbook.md).


## Product research and opportunity automation

- [50-source product and engineering research](docs/product-research-and-roadmap.md): search, matching, job-feed APIs, automation, trust, accessibility and the roadmap.

<!-- Analytics enabled 2026-12-27 -->
