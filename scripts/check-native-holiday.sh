#!/usr/bin/env bash
# Compile the exact Foundation-only holiday logic extracted from the application model.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 - "$tmp/ChristmasTurkey.swift" <<'PY'
from pathlib import Path
import sys
s=Path('ios/Sources/FridgeModel.swift').read_text()
start=s.index('enum ChristmasTurkey {')
end=s.index('\n@MainActor',start)
Path(sys.argv[1]).write_text('import Foundation\n'+s[start:end]+'\n')
PY
swiftc "$tmp/ChristmasTurkey.swift" ios/Tests/ChristmasTurkeyCheck.swift -o "$tmp/check"
"$tmp/check"
