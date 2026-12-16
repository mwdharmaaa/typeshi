#!/bin/bash
set -e

if [ -f /usr/lib/typeshi/chrome-sandbox ]; then
  chown root:root /usr/lib/typeshi/chrome-sandbox 2>/dev/null || true
  chmod 4755 /usr/lib/typeshi/chrome-sandbox 2>/dev/null || true
fi

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q || true
fi

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -f -t /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi
