#!/bin/bash
# PNG -> JPEG <= 300 KB (owner, 2026-12-17: the PNG thumbnails were ~3 MB). Best quality that fits, PNG removed.
#   bash scripts/jpeg300.sh out/x-thumb.png [out/y-thumb.png ...]
MAX="${JPEG_MAX:-300000}"
for P in "$@"; do
  [ -f "$P" ] || continue
  J="${P%.png}.jpg"
  for Q in 2 3 4 5 6 8 10 12 15 18 22 28; do
    ffmpeg -loglevel error -y -i "$P" -q:v "$Q" -pix_fmt yuvj420p "$J"
    [ "$(stat -c %s "$J")" -le "$MAX" ] && break
  done
  echo "$J $(stat -c %s "$J") bytes (q $Q)"
  rm -f "$P"
done
