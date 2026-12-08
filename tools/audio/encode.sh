#!/usr/bin/env bash
# Converts the Suno exports into the game's two music loops, each as Ogg Opus and AAC (M4A).
# The effects are synthesised in src/game/audio.ts and have no files.
# Usage: tools/audio/encode.sh <folder with the MP3 exports> [output folder, default public/audio]
# Needs ffmpeg with libopus. Music: mono, 64 kbps, loudness-normalised.
set -euo pipefail

source_dir=${1:?Give the folder with the MP3 exports}
out=${2:-public/audio}
music=(menu-loop gameplay-loop)
mkdir -p "$out"

encode() { # <input> <name> <bitrate> [filters]
  ffmpeg -v error -y -i "$1" -map 0:a:0 -ac 1 -ar 48000 ${4:+-af "$4"} -c:a libopus -b:a "$3" "$out/$2.ogg"
  ffmpeg -v error -y -i "$1" -map 0:a:0 -ac 1 -ar 48000 ${4:+-af "$4"} -c:a aac -b:a "$3" -movflags +faststart "$out/$2.m4a"
}

for name in "${music[@]}"; do
  encode "$source_dir/$name.mp3" "$name" 64k 'loudnorm=I=-20:TP=-2:LRA=11'
done
