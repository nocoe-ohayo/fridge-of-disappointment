# Release maintenance

The Android release build is started manually from GitHub Actions on `main`. Enter a version name matching `package.json` and an increasing Android version code. The build requires the existing encrypted `FRIDGE_ANDROID_SIGNING_BUNDLE` repository secret. The workflow verifies the APK's signing certificate SHA-256 and emits the signed APK, signature report, and checksum manifest. Do not regenerate or delete the release key for ordinary updates. Keep access to the repository restricted to trusted maintainers; keep a secure independent backup of the key.

Before publishing, verify the artifact signature and checksum and test installation, app startup, data persistence, and in-place package upgrade on physical Android hardware. On Windows verify extraction and launching the executable, and test replacing the application folder with the new release while preserving the user data directory. The Windows portable package is not Authenticode signed. Never publish private signing material or workflow logs containing secret data.

Update the version in `package.json`, `desktop/package.json`, and `dist/index.html`/`dist/app.js` wherever shown, verify the Android version code increases, run tests and the benchmark, and build both packages. Publish the tagged source and hashes with GitHub Releases. Users manually install updates from the Releases page; no background update service is needed.

For v1.2.0, `release-v1.2.0.yml` coordinates tests, both native packages, checksum generation and release publication from `main`. It refuses to overwrite an existing release. A signed APK and portable ZIP are required for the publication job. The release asset `release.json` is authoritative for the corresponding version; the older `docs/release.json` records v1.1.0.

For v1.3.0, `release-v1.3.0.yml` verifies the shared renderer, data, signed Android APK (version code 5), Windows x64 portable package, and both native iOS builds. It publishes the unsigned device IPA and simulator ZIP along with APK, Windows ZIP, signature fingerprint and SHA-256 manifest only after all required jobs pass. iOS signing is not part of this workflow.
