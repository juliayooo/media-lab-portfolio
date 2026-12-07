#!/bin/sh
# Re-encode the TV channel loop to small H.264 (Cellular preset) with macOS avconvert.
set -e
cd "$(dirname "$0")/.."
for n in 3; do
  avconvert --source "$n.mp4" --preset PresetAppleM4VCellular --output "public/scene/channel-$n.m4v" --replace --disableMetadataFilter >/dev/null
  mv "public/scene/channel-$n.m4v" "public/scene/channel-$n.mp4"
done
# The ocean floor loop: 720 px wide, no sound. Needs ffmpeg (brew install ffmpeg).
ffmpeg -v error -y -i "OCEAN VIDEO.mp4" -an -vf scale=720:-2 -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 30 -preset slow -movflags +faststart public/scene/ocean.mp4
ffmpeg -v error -y -ss 1 -i "OCEAN VIDEO.mp4" -frames:v 1 -vf scale=960:-2 -q:v 4 public/scene/tex/ocean-still.jpg
ls -la public/scene
