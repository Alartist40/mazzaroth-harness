#!/usr/bin/env bash
set -e

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN_DIR="$HOME/.local/bin"
mkdir -p "$BIN_DIR"

echo "Building Mazzaroth release binary..."
cd "$REPO_DIR"
cargo build --release

WRAPPER="$BIN_DIR/mazzaroth"
rm -f "$BIN_DIR/mazzaroth" "$BIN_DIR/librarian"
cat <<WRAPPER_EOF > "$WRAPPER"
#!/usr/bin/env bash
REPO_DIR="$REPO_DIR"

cd "\$REPO_DIR"
if [ \$# -eq 0 ]; then
    # Kill any stale daemon instances on port 8080 to ensure fresh assets are served
    killall -9 mazzaroth 2>/dev/null || true
    echo "✦ Starting Mazzaroth sovereign knowledge daemon on http://127.0.0.1:8080..."
    (
        for _ in \$(seq 1 60); do
            if (echo >/dev/tcp/127.0.0.1/8080) 2>/dev/null; then
                break
            fi
            sleep 0.25
        done
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open http://127.0.0.1:8080 >/dev/null 2>&1
        fi
    ) &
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
cp "$REPO_DIR/packaging/mazzaroth-icon.svg" "$ICON_DIR/mazzaroth.svg"
sed "s|^Exec=.*|Exec=$WRAPPER|" "$REPO_DIR/packaging/mazzaroth.desktop" > "$APP_DIR/mazzaroth.desktop"
chmod +x "$APP_DIR/mazzaroth.desktop"
if [ -d "$HOME/Desktop" ]; then
    cp "$APP_DIR/mazzaroth.desktop" "$HOME/Desktop/mazzaroth.desktop"
    chmod +x "$HOME/Desktop/mazzaroth.desktop"
fi

echo "✓ Installed mazzaroth wrapper to $WRAPPER"
echo "✓ Symlinked librarian to $BIN_DIR/librarian"
echo "✓ Installed desktop launcher icon to $APP_DIR/mazzaroth.desktop"
