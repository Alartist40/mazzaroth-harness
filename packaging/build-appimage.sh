#!/usr/bin/env bash
# Reproducible Mazzaroth AppImage builder for x86_64 and aarch64
# Usage: ./packaging/build-appimage.sh [x86_64|aarch64]
set -euo pipefail

ARCH="${1:-$(uname -m)}"
case "$ARCH" in
  x86_64)  TARGET="x86_64-unknown-linux-gnu";  TOOL_ARCH="x86_64" ;;
  aarch64|arm64) ARCH="aarch64"; TARGET="aarch64-unknown-linux-gnu"; TOOL_ARCH="aarch64" ;;
  *) echo "Unsupported arch: $ARCH (use x86_64 or aarch64)" >&2; exit 1 ;;
esac

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APPDIR="$ROOT/dist/Mazzaroth-${ARCH}.AppDir"
OUT="$ROOT/dist/Mazzaroth-${ARCH}.AppImage"

echo "==> Building UI bundle..."
(cd "$ROOT/ui" && npm ci --prefer-offline && npm run build)

echo "==> Building Rust binary ($TARGET)..."
if command -v cross >/dev/null 2>&1 && [ "$(uname -m)" != "$ARCH" ]; then
  cross build --release --target "$TARGET" --bin mazzaroth
else
  cargo build --release --target "$TARGET" --bin mazzaroth
fi

rm -rf "$APPDIR" && mkdir -p "$APPDIR/usr/bin" "$APPDIR/usr/share/mazzaroth" "$ROOT/dist"
cp "$ROOT/target/$TARGET/release/mazzaroth" "$APPDIR/usr/bin/mazzaroth"
cp -a "$ROOT/web/dist" "$APPDIR/usr/share/mazzaroth/web-dist"
cp -a "$ROOT/manifest.json" "$APPDIR/usr/share/mazzaroth/manifest.json"
[ -d "$ROOT/resources/catalogs" ] && mkdir -p "$APPDIR/usr/share/mazzaroth/resources" && cp -a "$ROOT/resources/catalogs" "$APPDIR/usr/share/mazzaroth/resources/"

cat > "$APPDIR/AppRun" <<'EOF'
#!/usr/bin/env bash
HERE="$(dirname "$(readlink -f "$0")")"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}/mazzaroth"
mkdir -p "$DATA_HOME/data"
cd "$DATA_HOME"
[ ! -e web ] && ln -s "$HERE/usr/share/mazzaroth/web-dist" web
[ ! -e resources ] && [ -d "$HERE/usr/share/mazzaroth/resources" ] && ln -s "$HERE/usr/share/mazzaroth/resources" resources
[ ! -e manifest.json ] && cp "$HERE/usr/share/mazzaroth/manifest.json" manifest.json
exec "$HERE/usr/bin/mazzaroth" serve --port "${MAZZAROTH_PORT:-8080}" "$@"
EOF
chmod +x "$APPDIR/AppRun"

cat > "$APPDIR/mazzaroth.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=Mazzaroth
Comment=Sovereign Offline Knowledge & Celestial Suite
Exec=AppRun
Icon=mazzaroth
Categories=Education;Science;Utility;
Terminal=false
EOF

# Minimal SVG icon so appimagetool always succeeds cleanly
cat > "$APPDIR/mazzaroth.svg" <<'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0812"/><circle cx="32" cy="32" r="20" fill="none" stroke="#facc15" stroke-width="3"/><polygon points="32,12 37,27 52,32 37,37 32,52 27,37 12,32 27,27" fill="#facc15"/></svg>
EOF

TOOL="${APPIMAGETOOL:-appimagetool}"
if ! command -v "$TOOL" >/dev/null 2>&1; then
  TOOL="$ROOT/dist/appimagetool-${TOOL_ARCH}.AppImage"
  [ -x "$TOOL" ] || curl -fsSL "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-${TOOL_ARCH}.AppImage" -o "$TOOL" && chmod +x "$TOOL"
fi

ARCH="$ARCH" "$TOOL" "$APPDIR" "$OUT"
sha256sum "$OUT" > "${OUT}.sha256"
echo "==> Built: $OUT"
