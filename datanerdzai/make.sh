#!/usr/bin/env bash
# DatanerdzAI reel: script JSON to finished, Instagram-ready MP4 plus a cover PNG.
# Usage: bash datanerdzai/make.sh datanerdzai/scripts/dnz-01-degree-vs-skills.json
set -euo pipefail
SCRIPT="$1"
ID=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['id'])" "$SCRIPT")
STYLE=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['meta']['music'])" "$SCRIPT")
OUT="public/$ID"
bash pipeline/setup-models.sh
mkdir -p public/dnz-brand && cp datanerdzai/brand/*.png public/dnz-brand/
[ -s public/dnz-sfx/whoosh.wav ] || python3 datanerdzai/audio.py sfx --out public/dnz-sfx
python3 pipeline/tts.py "$SCRIPT" --models models --out "$OUT"
DUR=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['duration']+3.6)" "$OUT/timeline.json")
python3 datanerdzai/audio.py music --style "$STYLE" --seconds "$DUR" --out "$OUT/music.wav"
mkdir -p out
npx remotion render remotion/index.ts Reel "out/$ID.raw.mp4" --gl="${GL:-swangle}" --props="{\"id\":\"$ID\",\"timeline\":null}" --concurrency="${CONCURRENCY:-4}" --log=error
npx remotion still remotion/index.ts Cover "out/$ID-cover.png" --props="{\"id\":\"$ID\",\"timeline\":null}" --log=error --gl=${GL:-swangle}
# Instagram normalises to about -14 LUFS; master there so the voice stays clear.
ffmpeg -v error -y -i "out/$ID.raw.mp4" -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p \
  -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart "out/$ID.mp4"
rm "out/$ID.raw.mp4"
echo "Done: out/$ID.mp4"
