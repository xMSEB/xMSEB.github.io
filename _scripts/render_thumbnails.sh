#!/bin/bash
# Render thumbnails/<slug>.jpg (xMSEB mode, no UI, 1280x800) with headless Chrome.
# Usage: _scripts/render_thumbnails.sh [slug ...]   (default: all in graphs/)
# Needs network (three.js from the CDN) and macOS `sips`.
set -e
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT=8123
python3 -m http.server $PORT >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV' EXIT
sleep 1
mkdir -p thumbnails
slugs=("$@")
[ ${#slugs[@]} -eq 0 ] && slugs=($(cd graphs && ls -d */ | sed 's|/$||'))
for s in "${slugs[@]}"; do
  png="$(mktemp -t thumb).png"; tmp="thumbnails/.$s.tmp.jpg"
  "$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader \
    --hide-scrollbars --window-size=1280,800 --virtual-time-budget=20000 \
    --screenshot="$png" "http://localhost:$PORT/viewer.html?data=/graphs/$s&mode=xmseb&ui=0" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 85 "$png" --out "$tmp" >/dev/null
  mv "$tmp" "thumbnails/$s.jpg"
  rm -f "$png"
  echo "thumbnails/$s.jpg"
done
