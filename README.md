# SIWESPath

A student-first SIWES companion for Nigerian university and polytechnic students. The product journey connects placement discovery, eligibility guidance, application preparation, daily logbook records and final report preparation.

## Design reference

The public landing experience is adapted from the supplied Eduvera Framer export. It retains the warm cream, coral and burgundy palette, editorial serif typography, image-led sections, marquee, reveal animations and responsive navigation while replacing education-template content with SIWES-specific journeys.

## Routes

- `/` Home
- `/about` About SIWESPath
- `/placements` Placement finder
- `/eligibility` Eligibility intelligence
- `/applications` Application workspace
- `/logbook` Digital logbook
- `/reports` Final report
- `/how-it-works` Product journey
- `/resources` Student resources
- `/contact` Contact
- `/sign-in` and `/sign-up` Account entry points

## Current implementation

This first website pass is a static, responsive frontend with client-side navigation, route-specific page content, scroll reveal motion, responsive menu, and interactive previews. Authentication, database persistence, live placement ingestion and Gemini-powered logbook/report generation are intentionally not represented as connected yet. The forms clearly disclose that these integrations are pending.

## Deployment

The project is configured for Vercel. `vercel.json` rewrites clean routes to the static app entry point. The connected Vercel project deploys when changes are pushed to the `main` branch.

## Next integration steps

1. Connect Supabase Auth and add isolated SIWESPath data structures without changing existing project tables or records.
2. Add server-side Gemini integration for truthful logbook structuring and report drafting.
3. Add sourced placement records with verification labels and last-checked dates.
4. Add application tracking and persistent student profile/logbook views.
