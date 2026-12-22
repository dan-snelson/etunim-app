#!/bin/zsh
# Makes the smaller copies of the store screenshots that the pages load, as Lungan's site does.
# Reads   screenshots/iphone/<name>.png   (store captures, 1206x2622)
# Writes  screenshots/web/iphone/<name>.png
# Sizes   iPhone 460x1000 (plans/site-plan.md, Phase 3).
# Apple Watch and the header are added here when the etunim repository has scripts that make them.
# It never changes the store PNGs. Every copy is made and checked in a temporary folder first, and the
# copies go into screenshots/web/ only when all of them pass, so a failed run leaves screenshots/web/ as it was.
# Usage: scripts/make-web-screenshots.sh [iphone]   (no argument: all)
# Needs macOS (sips).
set -euo pipefail

usage() { echo "Usage: ${ZSH_ARGZERO} [iphone]" >&2; exit 2; }

platforms=()
while (( $# )); do
  case "$1" in
    iphone) (( ${platforms[(Ie)$1]} )) || platforms+=("$1"); shift ;;
    -h|--help) usage ;;
    *) echo "Unknown argument: $1 (supported: iphone)" >&2; exit 2 ;;
  esac
done
(( ${#platforms} )) || platforms=(iphone)

command -v sips > /dev/null || { echo "sips is required (macOS)." >&2; exit 1; }

SITE="${0:A:h:h}"
SHOTS="$SITE/screenshots"

# For each platform: the store names, the store sizes the source may have, and the web size,
# as width x height.
names_for() {
  case "$1" in
    iphone) print -r -- 01-main 02-running 03-rest 04-presets 05-complete 06-main-dark ;;
  esac
}
sources_for() {
  case "$1" in
    iphone) print -r -- 1206x2622 ;;
  esac
}
web_size_for() {
  case "$1" in
    iphone) print -r -- 460x1000 ;;
  esac
}

pixel_size() { sips -g pixelWidth -g pixelHeight "$1" | awk '/pixelWidth/ {w=$2} /pixelHeight/ {h=$2} END {print w "x" h}'; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

bad=0
staged=()   # "<platform>/<file>" for every staged copy
for platform in $platforms; do
  mkdir -p "$TMP/$platform"
  sources=(${=$(sources_for $platform)})
  web="$(web_size_for $platform)"
  web_w="${web%x*}"; web_h="${web#*x}"
  for name in ${=$(names_for $platform)}; do
    src="$SHOTS/$platform/$name.png"
    if [[ ! -f "$src" ]]; then
      echo "  missing: screenshots/$platform/$name.png" >&2
      bad=1
      continue
    fi
    size="$(pixel_size "$src")"
    # Only a source of the expected shape is resized, so -z never squashes a wrong capture.
    if (( ! ${sources[(Ie)$size]} )); then
      echo "  screenshots/$platform/$name.png is $size, expected ${(j: or :)sources}" >&2
      bad=1
      continue
    fi
    dest="$TMP/$platform/$name.png"
    # -z takes height, then width. The sources have the web size's shape, so this only scales
    # (460x1000 is the nearest whole pixels to it).
    sips -z "$web_h" "$web_w" "$src" --out "$dest" > /dev/null
    got="$(pixel_size "$dest")"
    if [[ "$got" != "$web" ]]; then
      echo "  web/$platform/$name.png came out $got, expected $web" >&2
      bad=1
      continue
    fi
    echo "  web/$platform/$name.png  $got"
    staged+=("$platform/$name.png")
  done
done

if (( bad )); then
  echo "Some screenshots are missing or the wrong size. Nothing was written to $SHOTS/web." >&2
  exit 1
fi

for item in $staged; do
  mkdir -p "$SHOTS/web/${item:h}"
  cp "$TMP/$item" "$SHOTS/web/$item"
done
echo "Wrote ${#staged} web screenshots to $SHOTS/web."
