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

## Version 1.0.1

- Refactored recommendation engine and UI code for maintainability. Catalog search results and 200 comparative ranking runs matched version 1.0.0 exactly.
- Nine engine tests passed; GitHub Actions CI run 51083598252 also passed the desktop renderer smoke test and mobile viewport width check. Verified sample pantry, ingredient details, normal ranking, country filter, saved inventory, theme and the release link.
- Android release build 51083730688 succeeded. Package ID `org.fridgedisappointment`, version name 1.0.1, version code 2. The signing certificate is identical to v1.0.0; v1/v2/v3 signatures passed and archive assets match source bytes.
- Windows portable archive retained the previously checksum-verified Electron runtime; updated application files were verified byte for byte. ZIP integrity passed. Fresh release checksums are in `docs/release.json`.
- Physical Android installation/upgrade and native Windows runtime tests remain outstanding. The Chromium test exercises the renderer, not either OS-specific application shell.

## Version 1.1.0

- Introduces a translucent cross-platform interface with layered surfaces, backdrop blur on selected containers, redesigned icons, light/dark themes and reduced-motion/transparency fallbacks. The mobile pantry's filters collapse at narrow widths.
- Ranking engine and nine unit tests are unchanged. CI run 51088453125 passed engine tests and desktop/mobile renderer checks, including the mobile filter interaction and layout width. Screenshots are produced as `renderer-preview` workflow artifacts.
- Android build 51088527335 passed v1/v2/v3 signature verification and retained the same release certificate. Package ID unchanged, version code 3. APK assets matched source bytes.
- Windows archive integrity and updated files verified byte-for-byte. The application remains a Windows portable distribution and Android APK; effects are CSS-based rather than the native Apple Liquid Glass API. Physical native-device installation and runtime QA remain outstanding.

## Version 1.2.0

- Candidate CI run [51117908593](https://github.com/nocoe-ohayo/fridge-of-disappointment/actions/runs/51117908593) passed 16 unit tests, 48 layout cases, 110 interface options, both movable glass controls and Simplified Chinese chicken/Kun settings. Actual renderer interaction recordings were generated. The release workflow repeats renderer and engine QA, validates both application packages against source bytes, verifies the existing Android signing certificate and publishes checksums with release assets. Physical device checks remain outstanding.

Latest candidate CI [51129602682](https://github.com/nocoe-ohayo/fridge-of-disappointment/actions/runs/51129602682) passed 20 unit checks, 48 layout cases, all 120 UI locales and real pointer interactions. The runtime reported WebGL as the optical vector-field backend; all three recordings decoded successfully. These tests do not claim Apple-native equivalence, GPU frame rates, or physical Windows/Android device results. The candidate is not a published release.

## v1.3.0 development checks

- Dataset: 3,332 recipes, 21,239 source steps, all original 501 IDs and original ingredient mappings preserved; 31,588 measurement rows. 2,054 recipe origins unspecified; 793 machine-translated Polish Wikibooks recipes explicitly identified.
- 25 Node unit tests passed on the cloud runner, including the 5-platform URL allowlist, ingredient screening limitations, and 120 language dictionaries. Video links are external, user-initiated searches; no claim that all results are reviewed.
- Native iOS CI runs 51162373351 and 51166076234 passed all 222 Swift/JavaScript ranking parity cases and both Xcode device and simulator builds. Simulator startup and sample recipe listing on iOS 26.5 were visually verified (3,332 recipes loaded); physical iPhone installation is not verified.
- Desktop/mobile renderer CI run 51162373127 passed engine, HIG, language and actual feature-recording jobs. Release workflow verifies artifact integrity and the original Android certificate. Native Windows and physical Android/iOS installation and upgrades have not been verified.
