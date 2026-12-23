# Fridge of Disappointment

> **v1.4.0 acceptance branch only.** No production release is published here. The download table below describes the latest public v1.3.0 release. Unreviewed recipe translation packs are withheld from QA packages.

English | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [Español](README.es.md) | [Português](README.pt.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Русский](README.ru.md) | [العربية](README.ar.md) | [한국어](README.ko.md) | [हिन्दी](README.hi.md)

Fridge of Disappointment is a cross-platform recipe recommendation application based on ingredient incompatibility. Given a set of available ingredients, the system ranks recipes by the proportion of required ingredients that are unavailable. The primary objective is to identify recipes with the lowest compatibility with the user's current inventory.

The application ships with 3,332 recipe profiles, 21,239 sourced cooking steps and 6,086 normalized ingredient IDs. The corpus includes 130 identified country origins; recipes with unspecified origins are labeled accordingly. All ranking, recipe reading and storage operations are performed locally. External video searches, guidance links and optional global disappointment statistics require an internet connection. The interface offers **120 language and display options**.

## Supported platforms

- **Windows x64** — Electron desktop application.
- **Android 6.0+** — Android application distributed as a signed APK.
- **iOS 17+** — native SwiftUI application; Liquid Glass on iOS 26 and later. See [iOS build instructions](ios/README.md).

All three editions share the same catalog, ranking rules and interface vocabulary.

## Mainland China availability

> The online features planned for v1.4.0, including global disappointment statistics, are not currently supported reliably on mainland Chinese networks. We will work to improve mainland China connectivity as soon as possible. Offline recipe browsing, ingredient management and local recommendations are unaffected.

## Downloads

Source version: v1.3.0. Release packages and checksums are available from GitHub Releases.

[Latest release](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Platform | Distribution |
| --- | --- |
| Windows x64 | Portable ZIP; extract and run `Fridge of Disappointment.exe` |
| Android 6.0+ | Signed APK |
| iOS 17+ | Native Xcode project, simulator ZIP and unsigned IPA for personal signing. App Store/TestFlight distribution is not available. |
| Verification | `release.json` containing SHA-256 checksums |

The Windows application is not Authenticode-signed. Android releases use a consistent signing certificate and incrementing version codes to support in-place updates. Windows and Android updates are installed manually from GitHub Releases. iOS device installation requires signing by an authorized Apple development team.

## Recommendation model

Let P denote the set of available ingredient IDs and R the set required by a recipe.

```text
compatibility(P, R)   = |P ∩ R| / |R|
incompatibility(P, R) = 1 - compatibility(P, R)
```

The default ranking maximizes incompatibility. Ties are resolved by descending missing-ingredient count and then ascending recipe ID. Conventional mode maximizes compatibility instead. Ratios are compared by integer cross-multiplication; rounding is only applied when displaying scores.

Ingredients are matched by catalog ID. The model does not evaluate quantities, substitutions, nutritional adequacy or allergens.

## Implementation

- Ingredient search, aliases, inventory persistence and recipe filters.
- Recipe quantities and numbered cooking instructions, with per-recipe attribution and source-language/translation notices.
- User-initiated video searches on YouTube, TikTok, Douyin, Bilibili and Google; selected curated video links.
- Food handling, cooking-temperature and possible-allergen guidance from U.S. government sources. Ingredient-name screening is incomplete and is not an allergy assessment.
- Windows desktop application using Electron, Android using a native Java WebView, and iOS using SwiftUI (not a WebView).
- Shared recommendation engine without runtime npm dependencies.
- Responsive translucent interface with draggable glass selection controls, light/dark themes and accessibility fallbacks.
- Local storage for inventory and display preferences; no account required. Optional global disappointment statistics use an online service.

## Languages

The application includes modern and historical languages, regional varieties, constructed languages, phonetic transcriptions and experimental text encodings. Choose a language in About; English is the initial default. A searchable list keeps English first and Simplified and Traditional Chinese last, shuffling the remaining languages at launch. Interface strings are localized; recipe and ingredient names retain the source catalog language. Some experimental options use partial dictionaries or approximations rather than complete translations. See [localization notes](docs/GLASS-I18N.md).

## Help with translations

Translation contributions are very welcome! In particular, native speakers can help review interface text, dish and ingredient names, measurements, and cooking instructions. Please open an [issue](https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new) or pull request with the language, original text, and proposed translation. Preserve the original quantities, temperatures, cooking times, and allergen information.

## Development

Requires Node.js 20 or later. Python 3 is required for the development preview.

```sh
npm run prepare-data
npm test
npm run benchmark
npm start
```

Release builds and signing are documented in [docs/RELEASING.md](docs/RELEASING.md). The [QA report](docs/QA.md) records completed checks and remaining device-validation requirements. Benchmark results are based on synthetic inventories.

## License

Source code: MIT. Recipe data: CC BY-SA 4.0, derived from UniTools World Recipes, the English Wikibooks Cookbook and the Open recipe corpus subset from Polish Wikibooks. See [DATA-LICENSE.md](DATA-LICENSE.md) for attribution and reproduction instructions.
