#!/usr/bin/env bash
# Puts the videos made by encode-films.sh on Cloudflare R2, where /launch-films
# plays them from (`filmVideos` in src/constants/films.ts). They are not in git.
#   scripts/upload-films.sh v2
# Browsers and Cloudflare keep a video for a while, so after a film changes use a
# new version, then change it in films.ts too. The old one stays until you delete it.
# Needs the `cf` CLI, signed in to the account that owns the bucket.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="${1:?which version? e.g. v2}"
export VERSION
printf '%s\n' film-videos/*.mp4 | xargs -P 3 -I{} bash -c '
  name=$(basename "$1")
  cf r2 buckets objects upload "launch-films/$VERSION/$name" \
    --bucket-name synquanta-films --content-type video/mp4 --file "$1" > /dev/null
  echo "$name uploaded"' _ {}
