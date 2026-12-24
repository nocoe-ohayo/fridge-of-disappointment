#!/usr/bin/env python3
"""Validate Windows payload layout and deny unapproved recipe packs before release."""
import json
from pathlib import Path
import re
import struct
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"

def js_index(path, name):
    s = path.read_text(encoding="utf-8")
    prefix = "globalThis." + name + " = "
    assert s.startswith(prefix) and s.endswith(";\n"), f"Invalid {path}"
    result = json.loads(s[len(prefix):-2])
    assert result.get("schemaVersion") == 1, f"Invalid schema: {path}"
    return result

def validate_sources():
    manifest = js_index(DIST / "content-locales/manifest.js", "FR_CONTENT_MANIFEST")
    config = js_index(DIST / "content-locales/locales.js", "FR_CONTENT_LOCALES")
    safe = re.compile(r"[A-Za-z][A-Za-z0-9-]{0,48}\Z")
    planned = {value for p in config["locales"].values()
               for value in (p.get("base"), p.get("stylePack"))
               if isinstance(value, str) and value != "en" and safe.fullmatch(value)}
    expected = {"manifest.js", "locales.js"}
    for locale, record in manifest["packs"].items():
        assert locale in planned, f"Unknown locale: {locale}"
        metadata = record["metadata"]
        assert metadata.get("productionApproved") is True and metadata.get("humanReviewed") is True, (
            f"Recipe pack {locale} is not production-approved and human-reviewed")
        expected.add(locale + ".js")
    actual = {p.name for p in (DIST / "content-locales").iterdir()}
    assert actual == expected, f"Generated locale filenames do not match manifest: {actual ^ expected}"
    for file in ("app.js", "index.html", "i18n.js"):
        assert ".trycloudflare.com" not in (DIST / file).read_text(encoding="utf-8"), f"Temporary API in {file}"

def verify_archive(archive, runtime):
    prefix = "Fridge of Disappointment/"
    app = prefix + "resources/app/"
    docs = ["README.md", "README.zh-CN.md", "LICENSE", "DATA-LICENSE.md"]
    desktop = ["package.json", "main.cjs", "protocol-policy.cjs", "newyear-preload.cjs", "newyear-notifications.cjs", "icon.png"]
    sources = {app + name: ROOT / name for name in docs}
    sources |= {app + name: ROOT / "desktop" / name for name in desktop}
    sources |= {app + path.relative_to(ROOT).as_posix(): path
                for path in DIST.rglob("*") if path.is_file()}
    with zipfile.ZipFile(archive) as z, zipfile.ZipFile(runtime) as upstream:
        assert len(z.namelist()) == len(set(z.namelist())), "Duplicate archive entries"
        assert z.testzip() is None, "Invalid ZIP CRC"
        app_paths = {v for v in z.namelist() if v.startswith(app) and not v.endswith("/")}
        assert set(sources) == app_paths, f"Unexpected or missing app payload paths: {sorted(set(sources) ^ app_paths)}"
        for name, path in sources.items():
            assert z.read(name) == path.read_bytes(), name
        executable = z.read(prefix + "Fridge of Disappointment.exe")
        assert executable == upstream.read("electron.exe"), "Renamed Electron EXE differs from checksum-verified runtime"
        assert executable[:2] == b"MZ"
        pe_offset, = struct.unpack_from("<I", executable, 0x3c)
        assert executable[pe_offset:pe_offset+4] == b"PE\0\0"
        machine, = struct.unpack_from("<H", executable, pe_offset+4)
        assert machine == 0x8664, "Electron executable is not Windows x64"
        # Every original runtime file must be byte-identical (except EXE's project filename).
        for upstream_file in upstream.infolist():
            if upstream_file.is_dir():
                continue
            name = prefix + ("Fridge of Disappointment.exe" if upstream_file.filename == "electron.exe" else upstream_file.filename)
            assert z.read(name) == upstream.read(upstream_file.filename), name
    print(f"Verified Windows x64 PE, complete runtime, {len(sources)} exact app files, no unapproved locale or temporary API")

if __name__ == "__main__":
    validate_sources()
    if len(sys.argv) == 3:
        verify_archive(sys.argv[1], sys.argv[2])
    elif len(sys.argv) != 1:
        raise SystemExit("usage: verify-windows-package.py [OUTPUT_ZIP ELECTRON_ZIP]")
