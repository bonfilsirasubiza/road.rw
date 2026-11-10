#!/usr/bin/env bash
# Downloads every external image referenced by the frontend into
# public/assets/images/ so the app never depends on a third-party host.
# Usage: bash scripts/fetch-local-images.sh
set -euo pipefail

DEST="public/assets/images"
mkdir -p "$DEST"

# Curated, hand-picked photo ids (Unsplash CDN path segments).
PHOTOS=(
  # --- hero / couple & connection imagery (Phase 3: real couple imagery) ---
  "1529634597503-139d3726fed5"   # couple sharing a moment
  "1516589178581-6cd7833ae3b2"   # people laughing together
  "1511632765486-a01980e01a18"   # friends / heartfelt connection
  "1521737604893-d14cc237f11d"   # diverse people together
  "1529333166437-7750a6dd5a70"   # couple portrait
  "1494790108377-be9c29b29330"   # woman portrait
  "1500648767791-00dcc994a43e"   # man portrait
  "1511795409834-ef04bbd61622"   # couple celebration
  "1474552226712-ac0f0961a954"   # couple together outdoors
  "1493804714600-6edb1cd93080"   # couple walking
  "1497276236755-754280620960"   # couple travel
  "1529156069898-49953e39b3ac"   # community group
  "1543269865-cbf427effbad"      # friends studying / community
  "1531545514256-b1400bc00f31"   # people at event
  # --- experience imagery ---
  "1500534314209-a25ddb2bd429"   # travel / city escape
  "1544161515-4ab6ce6db874"      # wellness / yoga
  "1519677100203-a0e668c92439"   # culture / food
  "1506157786151-b8491531f063"   # music / concert
)

for id in "${PHOTOS[@]}"; do
  out="$DEST/$id.jpg"
  if [ -s "$out" ]; then
    echo "skip  $id (exists)"
    continue
  fi
  url="https://images.unsplash.com/photo-$id?auto=format&fit=crop&w=1600&q=80"
  code=$(curl -s -m 45 -o "$out" -w "%{http_code}" "$url") || code=000
  if [ "$code" = "200" ] && [ -s "$out" ]; then
    echo "ok    $id ($(wc -c < "$out") bytes)"
  else
    rm -f "$out"
    echo "FAIL  $id (http $code)"
  fi
done

echo "---"
ls -1 "$DEST" | wc -l
