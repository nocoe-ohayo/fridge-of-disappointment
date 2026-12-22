#!/usr/bin/env bash
# Accepts a checksum-verified official Electron Windows x64 runtime zip.
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/prepare-data.cjs
: "${ELECTRON_ZIP:?Set path to official Electron Windows x64 zip}"
OUT="${OUTPUT_DIR:-build/windows}"; mkdir -p "$OUT"; OUT="$(realpath "$OUT")"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
ROOT="$TMP/Fridge of Disappointment"
mkdir -p "$ROOT"; unzip -q "$ELECTRON_ZIP" -d "$ROOT"
mv "$ROOT/electron.exe" "$ROOT/Fridge of Disappointment.exe"
mkdir -p "$ROOT/resources/app/dist"
cp desktop/package.json desktop/main.cjs desktop/icon.png "$ROOT/resources/app/"
cp -R dist/. "$ROOT/resources/app/dist/"
cp README.md README.zh-CN.md LICENSE DATA-LICENSE.md "$ROOT/resources/app/" 2>/dev/null || true
(cd "$TMP" && zip -qr "$OUT/Fridge-of-Disappointment-Windows-x64.zip" "Fridge of Disappointment")
unzip -tq "$OUT/Fridge-of-Disappointment-Windows-x64.zip"
