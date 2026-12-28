# SIWESPath rollback

Production is https://siwespath.vercel.app, deployed by Vercel from `main`
in fawazfff/SIWESPath. There are two rollback routes. The Vercel route is
fastest and does not touch git history; use it first when the live site is
broken.

## 1. Promote the previous Vercel deployment (fastest)

Needs the Vercel CLI logged in as the project owner (`vercel login`), or
the Vercel dashboard: project > Deployments > pick the last good
production deployment > "..." > Promote to Production.

From a terminal:

```sh
# List recent production deployments and pick the last good one
./scripts/rollback.sh

# Promote it (asks for confirmation; add --yes to skip the prompt)
./scripts/rollback.sh <deployment-url-or-id>
```

This only changes which already-built deployment serves production. It
does not change `main`, so the next push to `main` will deploy the newer
code again. Follow up with route 2 if the bad change must stay out.

## 2. Revert the bad commit on main (durable)

```sh
git log --oneline -10          # find the bad commit
git revert <bad-commit>        # creates a revert commit, keeps history
git push origin main           # Vercel redeploys from main
```

Do not force-push or reset `main`; other work and the 17 static route
shells depend on that history. If the bad change edited `index.html`,
check the revert also restores all 17 shells (placements, eligibility,
applications, application-kit, logbook, reports, profile, sign-in,
sign-up, about, how-it-works, resources, contact, employers,
reset-password, auth/callback, admin/opportunities) so they stay in sync
with `index.html`. `node --test tests/*.test.mjs` covers that sync.

## Database changes are not rolled back automatically

Supabase migrations under `supabase/migrations/` have no automatic down
migration. A Vercel or git rollback does not undo a migration that was
already applied to the live database. Before applying a migration, note
how to reverse it by hand (drop the added index/column/policy) and keep
that note with the migration. Never roll back by restoring an old backup
over live student data without checking what signups, applications and
logbook entries would be lost.

## Verify after any rollback

```sh
curl -I https://siwespath.vercel.app/                 # 200
curl -I https://siwespath.vercel.app/guides/what-is-siwes
curl -I https://siwespath.vercel.app/sign-in          # Cache-Control: private, no-store
curl -I https://siwespath.vercel.app/logo.png         # Cache-Control: ... immutable
```

Then open the site, sign in with a test account, and check placements,
logbook and one guide page load. Note: images/icons are cached as
immutable for a year, so a rolled-back logo/favicon change may still show
the cached file in returning browsers; rename the file if it must change.
`app.js` revalidates on every load, so code rollbacks reach students
immediately.
