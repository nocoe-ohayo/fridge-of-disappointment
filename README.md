# fridge-of-disappointment

English | [简体中文](README.zh-CN.md)

most recipe apps ask what you have in your fridge and find something you can cook.

this one asks the same question and does the exact opposite.

i put in the sample pantry. it recommends Katong laksa, 17 ingredients
required, 17 missing. 0% match. the algorithm is working as intended.

501 recipes from 127 countries. real ingredient lists, no AI making up
recipes. also has a normal mode if you actually want to eat.

## download

[v1.0.0](https://github.com/nocoe-ohayo/fridge-of-disappointment/releases/tag/v1.0.0)

- Windows x64: extract the zip, run `Fridge of Disappointment.exe`.
- Android 6.0+: install the apk.
- `release.json`: SHA-256 hashes for both files.

no account, no server, no internet needed. pantry and theme settings stay
on your device. windows is portable and unsigned, so SmartScreen may warn.

new Android releases use the same signing key. install the new apk over the
old one. on Windows replace the app folder. updates are manual for now.

## how the ranking works

```
match = number of required ingredients in pantry / number required
disappointment = 1 - match
```

sort by lowest match first. ties: more missing ingredients first, then recipe
id. i compare fractions as integers so rounding cant change the order.
normal mode does the opposite.

ingredients are matched by catalog id, not by quantity or substitutions.
dont use this to check allergies.

there are 755 ingredient ids. the app has search, aliases, country/meal/time
filters and the actual list of missing ingredients. sample data is from
UniTools World Recipes 2.0.0.

## run from source

Node 20+, Python 3 for the local preview. zero npm dependencies.

```sh
npm test
npm run benchmark
npm start
```

the preview is for development. the downloadable apps are Electron on
Windows and a Java WebView shell on Android.

8 engine tests passed. the Android release APK was built by GitHub Actions
and its v1/v2/v3 signatures verified. Windows archive checksum and integrity
checked. physical device tests havent been done yet.
see [QA](docs/QA.md), [build/release notes](docs/RELEASING.md).

## license

MIT for the code, CC BY-SA 4.0 for the recipe data. see
[DATA-LICENSE.md](DATA-LICENSE.md).
