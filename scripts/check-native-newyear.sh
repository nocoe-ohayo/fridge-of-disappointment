#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
python3 - "$tmp/NewYearSchedule.swift" <<'PY'
from pathlib import Path
import sys
s=Path('ios/Sources/FridgeModel.swift').read_text()
start=s.index('enum NewYearSchedule {')
end=s.index('\n@MainActor',start)
Path(sys.argv[1]).write_text('import Foundation\n'+s[start:end]+'\n')
PY
swiftc "$tmp/NewYearSchedule.swift" ios/Tests/NewYearNotificationCheck.swift -o "$tmp/check"
"$tmp/check"
