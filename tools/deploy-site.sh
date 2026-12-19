#!/usr/bin/env bash
# Deploys the site as it is on origin/main: a clean copy, so nothing untracked in the working folder goes up.
#   bash tools/deploy-site.sh
set -e
cd "$(dirname "$0")/.."
git fetch -q origin main
T="$(mktemp -d)"
git archive origin/main apps/site | tar -x -C "$T"
mkdir -p "$T/apps/site/node_modules" && cp -r node_modules/@resvg "$T/apps/site/node_modules/"
cd "$T/apps/site" && npx wrangler pages deploy public --project-name dhad --branch main --commit-dirty=true 2>&1 | tail -2
