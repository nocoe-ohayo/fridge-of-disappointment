# iOS native port

The iOS 17+ app uses SwiftUI, not a WebView. Its offline catalog and 120 interface dictionaries are generated from the same files used by the Windows and Android editions. Swift ranking is compared against the original JavaScript engine over seeded inventories and filters in CI. Native Liquid Glass navigation and `glassEffect` are used on iOS 26 or newer; earlier supported iOS releases use native system controls.

## Build

On a Mac with Xcode 26 or newer and Node.js 20+:

```sh
node scripts/prepare-ios.cjs
open ios/Fridge.xcodeproj
```

Choose your own permitted signing team in Xcode to run on a physical iPhone. The GitHub release workflow generates a simulator ZIP and an **unsigned IPA** for personal signing; it does not create a signed IPA or publish to TestFlight or the App Store. Download them from GitHub Releases. Signing and distribution require an authorized Apple development team. No account, internet access, telemetry or API key is required by the app's recommendation engine.

Recipe ranking, source catalog license and indicator limitations are shared with the desktop/Android application. Historical, fictional and symbolic localization modes remain experimental.

The simulator smoke test attempts to capture both a clean startup and a debug-only sample-pantry recipe view. The sample fixture is never persisted and is excluded from release builds.
