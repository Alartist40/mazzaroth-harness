#!/usr/bin/env bash
# Offline cover & image thumbnail optimizer for Mazzaroth resources/
# Resizes large book covers to 320px width WebP/JPG while preserving originals in resources/_originals_backup/
set -euo pipefail

SRC_DIR="${1:-resources}"
BACKUP_DIR="resources/_originals_backup"
mkdir -p "$BACKUP_DIR"

if command -v cwebp >/dev/null 2>&1; then
  TOOL="cwebp"
elif command -v ffmpeg >/dev/null 2>&1; then
  TOOL="ffmpeg"
else
  echo "Install 'cwebp' (libwebp) or 'ffmpeg' to batch-compress covers."
  exit 1
fi

COUNT=0
while IFS= read -r -d '' img; do
  case "$img" in *"_originals_backup"*) continue ;; esac
  size=$(stat -c%s "$img" 2>/dev/null || stat -f%z "$img")
  # Only compress images larger than 120 KB
  if [ "$size" -gt 122880 ]; then
    rel="${img#"$SRC_DIR"/}"
    mkdir -p "$BACKUP_DIR/$(dirname "$rel")"
    cp -n "$img" "$BACKUP_DIR/$rel"
    tmp="${img}.opt.jpg"
    if [ "$TOOL" = "ffmpeg" ]; then
      ffmpeg -y -loglevel error -i "$img" -vf "scale='min(420,iw)':-2" -q:v 5 "$tmp" && mv "$tmp" "$img"
    else
      cwebp -quiet -q 78 -resize 420 0 "$img" -o "${img}.webp" && mv "${img}.webp" "$img"
    fi
    COUNT=$((COUNT + 1))
  fi
done < <(find "$SRC_DIR" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) -print0)

echo "✓ Optimized $COUNT large images (originals backed up in $BACKUP_DIR)."
