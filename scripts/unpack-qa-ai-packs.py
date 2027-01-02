"""Unpack exactly the six public QA shards; never used for a production release."""
from pathlib import Path
import hashlib
import json
import re
import zipfile

root = Path(__file__).resolve().parent.parent
directory = root / "data" / "content-locales"
manifest = json.loads((directory / "qa-ai-packs-manifest.json").read_text())
expected_names = {f"qa-ai-packs-{index:02}.zip" for index in range(1, 7)}
if set(manifest) != expected_names:
    raise SystemExit("Incorrect QA shard set")

def sha256(data):
    return hashlib.sha256(data).hexdigest()

seen = set()
for file_name in sorted(manifest):
    shard = directory / file_name
    info = manifest[file_name]
    if sha256(shard.read_bytes()) != info["sha256"]:
        raise SystemExit("QA shard checksum mismatch: " + file_name)
    with zipfile.ZipFile(shard) as archive:
        names = archive.namelist()
        if len(names) != len(set(names)) or set(names) != set(info["files"]):
            raise SystemExit("Unexpected QA entries: " + file_name)
        for name in names:
            if not re.fullmatch(r"[A-Za-z][A-Za-z0-9-]{0,48}\.json\.gz", name) or name in seen:
                raise SystemExit("Unsafe or duplicate QA name: " + name)
            data = archive.read(name)
            if sha256(data) != info["files"][name]:
                raise SystemExit("QA pack checksum mismatch: " + name)
            (directory / name).write_bytes(data)
            seen.add(name)
if len(seen) != 98:
    raise SystemExit("Expected exactly 98 QA language packs")
print(f"Validated and unpacked {len(seen)} QA language packs")
