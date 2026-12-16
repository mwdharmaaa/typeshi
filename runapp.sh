#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ "${1:-}" = "--from-source" ]; then
  shift
  if [ ! -x "node_modules/.bin/electron" ] || [ ! -f "dist-electron/main.cjs" ] || [ ! -f "dist/index.html" ]; then
    echo "Typeshi is not built for source launch yet. Run ./install.sh first." >&2
    exit 1
  fi
  exec ./node_modules/.bin/electron . "$@"
fi

if [ -x "$SCRIPT_DIR/dist-linux/Typeshi-linux-x64/typeshi" ]; then
  exec "$SCRIPT_DIR/dist-linux/Typeshi-linux-x64/typeshi" "$@"
fi

if command -v typeshi >/dev/null 2>&1; then
  exec typeshi "$@"
fi

if [ -x "$SCRIPT_DIR/node_modules/.bin/electron" ] && [ -f "$SCRIPT_DIR/dist-electron/main.cjs" ] && [ -f "$SCRIPT_DIR/dist/index.html" ]; then
  exec "$SCRIPT_DIR/node_modules/.bin/electron" . "$@"
fi

echo "Typeshi is not built yet. Run ./install.sh to test, package, and install it." >&2
exit 1
