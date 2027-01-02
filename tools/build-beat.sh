#!/bin/sh
# Rebuilds the Music Room's copies of what the team builders' Tea Rooms use:
#   assets/beat.js, assets/beat.css   the beat strip (from the ZZZ builder)
#   assets/song-people.js             the song finder (same file in both builders)
# Run from this repo with the ZZZ builder next to it (and its npm packages installed):
#   sh tools/build-beat.sh ../zzz-team-builder
set -e
Z=$(cd "${1:-../zzz-team-builder}" && pwd)
"$Z/node_modules/.bin/esbuild" tools/beat-entry.js --bundle --minify --format=esm --charset=utf8 \
  --alias:beat-engine="$Z/src/lib/beatEngine.js" --alias:react="$PWD/tools/beat-hooks.js" --outfile=assets/beat.js
node tools/beat-css.cjs "$Z/src/styles.css" "$Z/node_modules/postcss" > /tmp/beat.css
"$Z/node_modules/.bin/esbuild" --minify --charset=utf8 --loader=css < /tmp/beat.css > assets/beat.css
cp "$Z/src/lib/songPeople.js" assets/song-people.js
