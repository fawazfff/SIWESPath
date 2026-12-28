#!/usr/bin/env bash
# Roll SIWESPath production back to a previous Vercel deployment.
#
#   ./scripts/rollback.sh                  list recent production deployments
#   ./scripts/rollback.sh <url-or-id>      promote that deployment (asks first)
#   ./scripts/rollback.sh <url-or-id> --yes
#
# Needs the Vercel CLI logged in as the project owner (vercel login).
# This does not change git history; see docs/ROLLBACK.md for the durable
# git-revert route and for database caveats.
set -euo pipefail

if ! command -v vercel >/dev/null 2>&1; then
  echo "Vercel CLI not found. Install it (npm i -g vercel), run 'vercel login'," >&2
  echo "or use the dashboard: project > Deployments > Promote to Production." >&2
  exit 1
fi

target="${1:-}"
if [ -z "$target" ]; then
  echo "Recent deployments (pick the last good production one):"
  vercel ls --prod
  echo
  echo "Then run: ./scripts/rollback.sh <deployment-url-or-id>"
  exit 0
fi

if [ "${2:-}" != "--yes" ]; then
  printf 'Promote %s to production (https://siwespath.vercel.app)? [y/N] ' "$target"
  read -r answer
  case "$answer" in
    y|Y|yes|YES) ;;
    *) echo "Cancelled. Nothing changed."; exit 0 ;;
  esac
fi

vercel promote "$target" --yes
echo "Promoted. Verify: curl -I https://siwespath.vercel.app/"
