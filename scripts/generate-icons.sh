#!/usr/bin/env bash
set -euo pipefail

# Generate plugin icons from one source PNG.
# Usage:
#   ./scripts/generate-icons.sh [source_png]
#
# Default source:
#   addon/content/icons/kern.png

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${1:-$ROOT_DIR/addon/content/icons/kern.png}"
OUT_DIR="$ROOT_DIR/addon/content/icons"

if [[ ! -f "$SRC" ]]; then
  echo "Source image not found: $SRC" >&2
  exit 1
fi

mkdir -p "$OUT_DIR/generated"

echo "Generating icons from: $SRC"

# Plugin-required files (overwrite in-place)
sips -z 96 96 "$SRC" --out "$OUT_DIR/favicon.png" >/dev/null
sips -z 48 48 "$SRC" --out "$OUT_DIR/favicon@0.5x.png" >/dev/null
sips -z 20 20 "$SRC" --out "$OUT_DIR/icon-20.png" >/dev/null
sips -z 16 16 "$SRC" --out "$OUT_DIR/icon-16.png" >/dev/null
cp "$SRC" "$OUT_DIR/logo.png"

# Extra common sizes
for size in 16 20 24 32 40 48 64 96 128 256 512 1024; do
  sips -z "$size" "$size" "$SRC" --out "$OUT_DIR/generated/kern-${size}.png" >/dev/null
done

echo "Done."
echo "Core icons:"
echo "  $OUT_DIR/icon-16.png"
echo "  $OUT_DIR/icon-20.png"
echo "  $OUT_DIR/favicon@0.5x.png"
echo "  $OUT_DIR/favicon.png"
echo "  $OUT_DIR/logo.png"
echo "Extra sizes:"
echo "  $OUT_DIR/generated/kern-*.png"
