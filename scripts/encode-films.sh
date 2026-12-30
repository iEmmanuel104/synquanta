#!/usr/bin/env bash
# Web versions of the launch films on /launch-films, from the full-quality masters.
# The masters are not in this repo: they live next to each film's project, under
# FILMS (default: ../.. from here). Run again after a film changes, or for one film:
#   scripts/encode-films.sh [slug]     (STILLS=1 for the pictures only, STRIP=1 for the filmstrips only)
#
# Per film: <slug>.mp4 (1080p with sound, for the player),
# <slug>-loop.mp4 (a few silent seconds for the tile; the-sketch-card.mp4 is one more cut), <slug>.jpg/.webp/.avif, and
# <slug>-strip.webp (the player's timeline: two frames a second, 10 across and 8
# down, so 40 seconds at most; FilmScreen.tsx counts on that layout).
# Pictures go to public/films/, videos to film-videos/: run scripts/upload-films.sh after.
set -euo pipefail
cd "$(dirname "$0")/.."
FILMS="${FILMS:-$(cd ../.. && pwd)}"
OUT=public/films  # pictures
VID=film-videos   # videos: not in git, scripts/upload-films.sh puts them on R2
mkdir -p "$VID"
ONLY="${1:-}"

still() { # source, second, name, crop
  ffmpeg -v error -y -ss "$2" -i "$1" -frames:v 1 -vf "${4:-null},scale=1600:900:flags=lanczos" "$OUT/$3.png"
  node -e "
    const sharp = require('sharp'); const f = '$OUT/$3';
    Promise.all([
      sharp(f + '.png').jpeg({ quality: 78, mozjpeg: true }).toFile(f + '.jpg'),
      sharp(f + '.png').webp({ quality: 76 }).toFile(f + '.webp'),
      sharp(f + '.png').avif({ quality: 55 }).toFile(f + '.avif'),
      sharp(f + '.png').resize(828).webp({ quality: 72 }).toFile(f + '-phone.webp'),
    ]).then(() => require('fs').unlinkSync(f + '.png'));"
}
strip() { # source, name
  ffmpeg -v error -y -i "$1" -vf "fps=2,scale=240:135:flags=lanczos,tile=10x8" -frames:v 1 "$OUT/$2-strip.png"
  node -e "const f = '$OUT/$2-strip'; require('sharp')(f + '.png').webp({ quality: 62 }).toFile(f + '.webp').then(() => require('fs').unlinkSync(f + '.png'))"
}
silent() { # source, from, seconds, width, crf, name
  ffmpeg -v error -y -ss "$2" -i "$1" -t "$3" -an -vf "scale=$4:-2:flags=lanczos,fps=30" \
    -c:v libx264 -preset slow -crf "$5" -pix_fmt yuv420p -movflags +faststart "$VID/$6.mp4"
}
film() { # slug, master, poster second, loop start, loop seconds, poster crop
  [ -n "$ONLY" ] && [ "$ONLY" != "$1" ] && return 0
  local src="$FILMS/$2"
  strip "$src" "$1"
  [ -n "${STRIP:-}" ] && return 0
  still "$src" "$3" "$1" "${6:-}"
  [ -n "${STILLS:-}" ] && return 0
  # A key frame every second, so dragging along the timeline lands at once.
  ffmpeg -v error -y -i "$src" -c:v libx264 -preset slow -crf 23 -maxrate 5M -bufsize 10M -pix_fmt yuv420p \
    -force_key_frames 'expr:gte(t,n_forced)' \
    -c:a aac -b:a 160k -movflags +faststart "$VID/$1.mp4"
  if [ -n "${4:-}" ]; then silent "$src" "$4" "$5" 960 27 "$1-loop"; fi
  echo "$1 done"
}

film missing-room 404-astra/director/404-missing-room-1080p.mp4 5.83 # no loop: it is the hero
film estateos estateos-film/out/estateos-1080p.mp4 30 1.5 8
film the-sketch synquanta/founder-films/the-sketch/out/the-sketch-1080p.mp4 18 13.4 7
film price-tags tender-film-4/out/tender-launch-film-4.mp4 4.8 2.4 7
film split-flap tender-film-3/out/tender-launch-film-3.mp4 13.4 9.5 8
film watch joshuasol-watch/out/joshuasol-watch-1080p.mp4 17 7 8 crop=1536:864:384:0 # the film's own text would sit under the play button
film solenne solenne-render/pkg/SOLENNE-Render-Package/delivery/SOLENNE-UNCONTAINABLE-1080p60.mp4 20.3 2.1 7 # client work, shown with their yes; poster is the impact, which has no title

# The Sketch once more, 4:3 and smaller, for the service pictures on Home and Services
# (FilmClip.tsx). It keeps to the right of the film's own words until they have faded,
# then widens and follows the phone to the middle, so nothing is ever cut in half.
card() { # source, start, seconds, name
  local e='st(0\,clip((on/24-3.6)/1.1\,0\,1))*ld(0)*(3-2*ld(0))' # 0 to 1, eased
  ffmpeg -v error -y -ss "$2" -i "$1" -t "$3" -an -vf "scale=3840:-2:flags=lanczos,pad=3840:2880:0:360,\
zoompan=d=1:fps=24:s=720x540:z='3840/(2400+480*($e))':x='1440*(1-($e))+530*($e)':y='360+120*(1-($e))'" \
    -c:v libx264 -preset veryslow -crf 28 -pix_fmt yuv420p -movflags +faststart "$VID/$4.mp4"
}
if [ -z "${STRIP:-}${STILLS:-}" ] && [ "${ONLY:-the-sketch}" = the-sketch ]; then
  card "$FILMS/synquanta/founder-films/the-sketch/out/the-sketch-1080p.mp4" 13.6 6.8 the-sketch-card
fi
if [ -z "$ONLY${STRIP:-}" ]; then
  # The hero: 18 silent seconds of The Missing Room, starting on its poster frame.
  hero="$FILMS/404-astra/director/404-missing-room-1080p.mp4"
  if [ -z "${STILLS:-}" ]; then
    silent "$hero" 5.83 18.2 1600 27 hero
    silent "$hero" 5.83 18.2 828 28 hero-phone
  fi
  # Stills for the price cards and the four days.
  still "$FILMS/tender-film-4/out/tender-launch-film-4.mp4" 25 card-designed
  still "$FILMS/joshuasol-watch/out/joshuasol-watch-1080p.mp4" 4.6 card-3d
  n=1; for t in 1 9.6 15.8 22.8; do still "$FILMS/synquanta/founder-films/the-sketch/out/the-sketch-1080p.mp4" "$t" "day-$n"; n=$((n+1)); done
  # The card people see when the link is pasted into a message.
  ffmpeg -v error -y -ss 5.83 -i "$hero" -frames:v 1 -vf "scale=1200:-2:flags=lanczos,crop=1200:630" -q:v 3 "$OUT/share.jpg"
fi
