#!/usr/bin/env bash
# Converts the Suno exports into the game's audio: two music loops and ten effects, each as Ogg Opus and AAC (M4A).
# Usage: tools/audio/encode.sh <folder with the MP3 exports> [output folder, default public/audio]
# Needs ffmpeg with libopus. Music: mono, 64 kbps, loudness-normalised. Effects: mono, 96 kbps, silence trimmed
# from both ends, at most 1.5 s with a short fade-out, peak-normalised to -3 dBFS.
set -euo pipefail

source_dir=${1:?Give the folder with the MP3 exports}
out=${2:-public/audio}
music=(menu-loop gameplay-loop)
effects=(magnet slide bump deliver invalid win star chest toggle click)
mkdir -p "$out"

encode() { # <input> <name> <bitrate> [filters]
  ffmpeg -v error -y -i "$1" -map 0:a:0 -ac 1 -ar 48000 ${4:+-af "$4"} -c:a libopus -b:a "$3" "$out/$2.ogg"
  ffmpeg -v error -y -i "$1" -map 0:a:0 -ac 1 -ar 48000 ${4:+-af "$4"} -c:a aac -b:a "$3" -movflags +faststart "$out/$2.m4a"
}

for name in "${music[@]}"; do
  encode "$source_dir/$name.mp3" "$name" 64k 'loudnorm=I=-20:TP=-2:LRA=11'
done

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trim='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01'
for name in "${effects[@]}"; do
  ffmpeg -v error -y -i "$source_dir/$name.mp3" -map 0:a:0 -ac 1 -ar 48000 -af "$trim,areverse,$trim,areverse" "$work/$name.wav"
  length=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/$name.wav")
  length=$(awk -v d="$length" 'BEGIN { print (d > 1.5 ? 1.5 : d) }')
  fade=$(awk -v d="$length" 'BEGIN { f = d < 0.4 ? d / 4 : 0.1; printf "%.3f %.3f", d - f, f }')
  peak=$(ffmpeg -v info -i "$work/$name.wav" -af volumedetect -f null - 2>&1 | awk '/max_volume/ { print $5 }')
  gain=$(awk -v p="$peak" 'BEGIN { print -3 - p }')
  encode "$work/$name.wav" "$name" 96k "atrim=0:$length,afade=t=out:st=${fade% *}:d=${fade#* },volume=${gain}dB"
done
