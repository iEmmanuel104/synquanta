#!/usr/bin/env bash
# Puts the videos made by encode-films.sh on Cloudflare R2, where /launch-films
# plays them from (`filmVideos` in src/constants/films.ts). They are not in git.
#   scripts/upload-films.sh v2
# Browsers and Cloudflare keep a video for a year, so after a film changes always
# use a new version, then change it in films.ts too. The old one stays until you delete it.
# The bucket is in SynQuanta's own Cloudflare account and is served at
# media.synquanta.com: needs wrangler and the same token file as deploy-pages.sh.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="${1:?which version? e.g. v2}"
CF_ENV="${CF_ENV:-$HOME/.config/umbrelar/cloudflare.env}"
get() { grep -E "^$1=" "$CF_ENV" | head -1 | cut -d= -f2- | tr -d "\"' "; }
export VERSION CLOUDFLARE_API_TOKEN="$(get CLOUDFLARE_API_TOKEN)" CLOUDFLARE_ACCOUNT_ID="$(get CLOUDFLARE_ACCOUNT_ID)"
printf '%s\n' film-videos/*.mp4 | xargs -P 3 -I{} bash -c '
  name=$(basename "$1")
  wrangler r2 object put "synquanta-films/launch-films/$VERSION/$name" --file "$1" --remote -y \
    --content-type video/mp4 --cache-control "public, max-age=31536000, immutable" > /dev/null
  echo "$name uploaded"' _ {}
