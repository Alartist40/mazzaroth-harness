#!/usr/bin/env bash
# Mazzaroth Installer & In-Place Updater (Ollama-style single-target install)
set -euo pipefail

OS="$(uname -s)"
RAW_ARCH="$(uname -m)"
case "$RAW_ARCH" in
  x86_64|amd64) ARCH="x86_64" ;;
  aarch64|arm64) ARCH="aarch64" ;;
  *) echo "Unsupported architecture: $RAW_ARCH" >&2; exit 1 ;;
esac

BIN_DIR="$HOME/.local/bin"
mkdir -p "$BIN_DIR"
WRAPPER="$BIN_DIR/mazzaroth"

# Stop any running instance cleanly before replacing in place (prevents duplicate/locked binaries)
pkill -x mazzaroth 2>/dev/null || true

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
if [ -f "$SCRIPT_DIR/Cargo.toml" ] && command -v cargo >/dev/null 2>&1; then
  echo "==> Updating Mazzaroth from local source ($OS/$ARCH)..."
  cd "$SCRIPT_DIR"
  cargo build --release -p librarian-cli
  rm -f "$WRAPPER" "$BIN_DIR/librarian"
  cat <<WRAPPER_EOF > "$WRAPPER"
#!/usr/bin/env bash
REPO_DIR="$SCRIPT_DIR"
cd "\$REPO_DIR"
if [ \$# -eq 0 ]; then
    pkill -x mazzaroth 2>/dev/null || true
    echo "✦ Starting Mazzaroth sovereign knowledge daemon on http://127.0.0.1:8080..."
    exec ./target/release/mazzaroth serve --bind 127.0.0.1:8080
else
    exec ./target/release/mazzaroth "\$@"
fi
WRAPPER_EOF
  chmod +x "$WRAPPER"
  ln -sf "$WRAPPER" "$BIN_DIR/librarian"

  ICON_DIR="$HOME/.local/share/icons/hicolor/scalable/apps"
  APP_DIR="$HOME/.local/share/applications"
  mkdir -p "$ICON_DIR" "$APP_DIR"
  cp "$SCRIPT_DIR/packaging/mazzaroth-icon.svg" "$ICON_DIR/mazzaroth.svg"
  sed "s|^Exec=.*|Exec=$WRAPPER|" "$SCRIPT_DIR/packaging/mazzaroth.desktop" > "$APP_DIR/mazzaroth.desktop"
  chmod +x "$APP_DIR/mazzaroth.desktop"
  if [ -d "$HOME/Desktop" ]; then
    cp "$APP_DIR/mazzaroth.desktop" "$HOME/Desktop/mazzaroth.desktop"
    chmod +x "$HOME/Desktop/mazzaroth.desktop"
  fi
  echo "✓ Updated Mazzaroth in place at $WRAPPER (existing data preserved)"
else
  if [ "$OS" != "Linux" ]; then
    echo "For $OS, please download the official installer from https://github.com/Alartist40/mazzaroth-harness/releases/latest"
    exit 1
  fi
  URL="https://github.com/Alartist40/mazzaroth-harness/releases/download/v1.0.0/Mazzaroth-${ARCH}.AppImage"
  TMP_FILE="${WRAPPER}.tmp.$$"
  echo "==> Downloading Mazzaroth ($OS/$ARCH) and updating in place..."
  curl -fL "$URL" -o "$TMP_FILE"
  chmod +x "$TMP_FILE"
  mv -f "$TMP_FILE" "$WRAPPER"
  ln -sf "$WRAPPER" "$BIN_DIR/librarian"
  echo "✓ Updated Mazzaroth AppImage in place at $WRAPPER (existing data preserved)"
fi
