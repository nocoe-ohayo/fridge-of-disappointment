# Fridge of Disappointment

English | [简体中文](README.zh-CN.md)

Fridge of Disappointment is a cross-platform recipe recommendation application based on ingredient incompatibility. Given a set of available ingredients, the system ranks recipes by the proportion of required ingredients that are unavailable. The primary objective is to identify recipes with the lowest compatibility with the user's current inventory.

The application ships with 501 recipe profiles from 127 countries and a catalog of 755 normalized ingredients. All ranking and storage operations are performed locally. The interface offers **110 language and display options**.

## Downloads

[Latest release](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/latest)

| Platform | Distribution |
| --- | --- |
| Windows x64 | Portable ZIP; extract and run `Fridge of Disappointment.exe` |
| Android 6.0+ | Signed APK |
| Verification | `release.json` containing SHA-256 checksums |

The Windows application is not Authenticode-signed. Android releases use a consistent signing certificate and incrementing version codes to support in-place updates. Updates are installed manually from GitHub Releases.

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
- Windows desktop application using Electron and an Android application using a native Java WebView.
- Shared recommendation engine without runtime npm dependencies.
- Responsive translucent interface with draggable glass selection controls, light/dark themes and accessibility fallbacks.
- Local storage for inventory and display preferences; no accounts, backend services or telemetry.

## Languages

The application includes modern and historical languages, regional varieties, constructed languages, phonetic transcriptions and experimental text encodings. Choose a language in About; English is the initial default. A searchable list keeps English first and Simplified and Traditional Chinese last, shuffling the remaining languages at launch. Interface strings are localized; recipe and ingredient names retain the source catalog language. Some experimental options use partial dictionaries or approximations rather than complete translations. See [localization notes](docs/GLASS-I18N.md).

## Development

Requires Node.js 20 or later. Python 3 is required for the development preview.

```sh
npm test
npm run benchmark
npm start
```

Release builds and signing are documented in [docs/RELEASING.md](docs/RELEASING.md). The [QA report](docs/QA.md) records completed checks and remaining device-validation requirements. Benchmark results are based on synthetic inventories.

## License

Source code: MIT. Recipe data: CC BY-SA 4.0, derived from UniTools World Recipes 2.0.0. See [DATA-LICENSE.md](DATA-LICENSE.md) for attribution and reproduction instructions.
