#!/usr/bin/env bash
# Copy a finished build into the gh-pages branch and push it.
#   scripts/deploy-pages.sh <build folder> [subfolder of the site]
#
# Production and preview deploy independently and can overlap, so a rejected
# push starts again from the newest gh-pages instead of dropping a deployment.
# Files that are already on the site are kept: open tabs may still need them.
set -euo pipefail

site=$(realpath "$1")
target=${2:-.}
[ -f "$site/index.html" ] || { echo "No index.html in $site" >&2; exit 1; }

remote=${PAGES_REMOTE:-"https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"}
work=$(mktemp -d)
git clone --quiet --depth 1 --branch gh-pages "$remote" "$work"
cd "$work"
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'

for attempt in 1 2 3 4 5; do
  mkdir -p "$target"
  cp -R "$site/." "$target/"
  touch .nojekyll
  git add --all
  if git diff --cached --quiet; then echo 'Nothing changed'; exit 0; fi
  git commit --quiet -m "deploy: ${GITHUB_SHA}${2:+ to $2}"
  if git push --quiet origin gh-pages; then echo "Deployed on attempt $attempt"; exit 0; fi
  sleep $((attempt * 3))
  git fetch --quiet --depth 1 origin gh-pages
  git reset --quiet --hard FETCH_HEAD
done
echo 'Could not push to gh-pages' >&2
exit 1
