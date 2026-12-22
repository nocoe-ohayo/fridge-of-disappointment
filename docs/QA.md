# Build and QA record — 1.0.0

## Verified on the build host
- Eight Node test cases, all passed. Tests include corpus integrity, normalization, exact rational ordering, ties, duplicate IDs, no artificial 0%, empty/filter states and seeded ranking invariants.
- Data source: UniTools World Recipes 2.0.0; 501 recipes, 127 countries, 755 normalized ingredient IDs, file SHA-256 embedded in data.js. Derived recipe profiles are CC BY-SA 4.0.
- Browser-based renderer smoke test: sample pantry (5 items), inverse winner Katong laksa (17/17 missing), 177 zero-match recipes; normal mode winner Karelian pies (3/7 matched); ingredient details, Japan filter (8 dishes), add garlic, reload persistence (6 items), theme toggle and About/credits all behaved as expected. Tested in desktop Chromium; browser extension messages are unrelated to the application.
- Initial Android build assembled from Java and assets, zipaligned and signed with a development key. The official release build was subsequently rebuilt using the repository-maintained release key. GitHub Actions run 51081263595 succeeded and apksigner verified v1/v2/v3; the SHA-256 of the signing certificate is eaf4aa6e93b8649996093a046d4f6136189a9486e2d363840ecf657ca4e1b51a. Manifest inspected: version 1.0.0, versionCode 1, min API 23, target API 35, package org.fridgedisappointment, launchable MainActivity, no internet permission. The build emits deprecation warnings for compatible Android view APIs.
- Windows x64 portable ZIP packaged from Electron v45.8.2 official binary release (SHA-256 verified against that release's SHASUMS256.txt); zip archive integrity checked. Desktop app has a sandboxed renderer and stable internal origin; native Windows launch has not been tested here.

## Not verified
No physical Android or Windows device currently connected; Android installation, native WebView rendering, Windows native launch/SmartScreen and device-specific mobile layout require on-device testing. No claims of Store approval, signed Windows installer or native iOS build. Source and CI are published on GitHub. The official release certificate differs from the initial local test key; see the Android release build workflow for repeatable production signing and verification. Subsequent same-signature Android versions and portable Windows builds support manual upgrades. Versioned release manifests provide hashes.

## Reproducibility
Run npm test and npm run benchmark. Benchmark comprises 100 seeded artificial pantry sets, not an independent real-world validation or user study. Source and build commands in README. Do not mistake ingredient-ID matching for nutritional or allergy certainty.
