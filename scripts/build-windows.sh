#!/usr/bin/env bash
# Accepts a checksum-verified official Electron Windows x64 runtime zip.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/prepare-data.cjs
python3 scripts/verify-windows-package.py
node --test tests/windows-protocol.test.cjs
: "${ELECTRON_ZIP:?Set path to official Electron Windows x64 zip}"
ELECTRON_ZIP="$(realpath "$ELECTRON_ZIP")"
OUT="${OUTPUT_DIR:-build/windows}"; mkdir -p "$OUT"; OUT="$(realpath "$OUT")"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
ROOT="$TMP/Fridge of Disappointment"
mkdir -p "$ROOT"; unzip -q "$ELECTRON_ZIP" -d "$ROOT"
mv "$ROOT/electron.exe" "$ROOT/Fridge of Disappointment.exe"
mkdir -p "$ROOT/resources/app/dist"
cp desktop/package.json desktop/main.cjs desktop/protocol-policy.cjs desktop/newyear-preload.cjs desktop/newyear-notifications.cjs desktop/icon.png "$ROOT/resources/app/"
cp -R dist/. "$ROOT/resources/app/dist/"
cp README.md README.zh-CN.md LICENSE DATA-LICENSE.md "$ROOT/resources/app/"
ARCHIVE="$TMP/windows-candidate.zip"
(cd "$TMP" && zip -qr "$ARCHIVE" "Fridge of Disappointment")
unzip -tq "$ARCHIVE"
python3 scripts/verify-windows-package.py "$ARCHIVE" "$ELECTRON_ZIP"
mv -f "$ARCHIVE" "$OUT/Fridge-of-Disappointment-Windows-x64.zip"
