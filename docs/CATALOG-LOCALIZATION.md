# Catalog content localization / 菜谱内容本地化

The catalog and ingredient IDs are immutable source records. This layer adds separate offline display translations for recipe titles, ingredients and instructions. It does not change ingredient matching, missing-ingredient counts, filters, source attribution, or the quantities and timings provided by the source.

## Pack format

Each `data/content-locales/<locale>.json.gz` is a UTF-8 JSON document:

- `schemaVersion: 1`
- `locale`: exact base-locale ID
- `sourceSha256`: SHA-256 of the canonical, decompressed `dist/data.js`
- `entries`: exact source string to translated string (deduplicated)
- `metadata`: the model, license, machine translation status, validation and coverage

Only verified, nonempty entries with exact source keys are accepted. Missing translations are explicitly marked unavailable in non-English display modes, rather than silently presenting English as translated content. The complete original remains available by switching the app language to English. Machine translation is not culinary review. Always verify quantities, cooking times, temperature and source instructions. An experimental script or style is not a safety instruction.

`scripts/prepare-content-locales.cjs` validates the complete locale plan and source digest, then emits identical web and native pack data in the generated resource folders. Packs load locally by base language; the app does not contact a translation service.

## Locale options

The plan covers every existing interface language. Modern-language translation packs are distinct from symbolic encodings, meme/style variants, historical approximations and unsupported content translations. The coverage report is based on actual packs, not the number of selectors. Rare, historical and constructed languages without a trustworthy translation corpus have an explicit approximation or unavailable-content status. No claim of complete fluent translations is made for those modes.

## Licensing

Source recipes retain their original CC BY-SA 4.0 attribution. Derived translations retain the data license and include machine translation model attribution. The original text remains accessible through English mode and the linked source retains its attribution. No private user data is used to generate translations.
