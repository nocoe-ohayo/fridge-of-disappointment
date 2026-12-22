# Recipe data license and attribution

The compressed catalog `data/catalog.js.gz` expands to `dist/data.js` and is a collection of adaptations of the following
CC BY-SA 4.0 sources. Recipe data and the adaptations below are distributed
under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Application code and original logo remain MIT-licensed. No sponsorship or
endorsement by the recipe sources is implied.

- **UniTools World Recipes 2.0.0**, credit **UniTools — theunitools.com**.
  [Dataset](https://theunitools.com/en/data) ·
  [JSON snapshot](https://theunitools.com/data/unitools-recipes-v1.json) ·
  [Repository](https://github.com/farcrak/unitools-recipes).
  The original record ID and snapshot checksum are included. English ingredient
  quantities, preparation notes, base servings, steps and per-step times are
  retained. The original canonical pantry IDs are preserved.
- **English Wikibooks Cookbook**, credit **English Wikibooks contributors**.
  [Cookbook](https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents) ·
  [2024-07-31 snapshot](https://huggingface.co/datasets/gossminn/wikibooks-cookbook),
  collected by gossminn. Each record includes its source page, page-history
  link, snapshot date and credit. Numbered source instructions and original
  ingredient lines are retained; ingredient quantities and preparation notes
  are parsed conservatively into fields. Some quantities, times, servings and
  country-of-origin information are genuinely unknown and are not invented.
- **Open recipe corpus**, credit **Polish Wikibooks contributors and Open recipe
  corpus (Airon)**.
  [Repository](https://github.com/Rippy1911/open-recipe-corpus) ·
  [Attribution requirements](https://github.com/Rippy1911/open-recipe-corpus/blob/main/ATTRIBUTION.md).
  Only Polish Wikibooks-derived records with English text and CC BY-SA 4.0
  provenance are used, not historical books or AI-written recipes. Source and
  page-history URLs, revision, credit line, stated changes and machine-translation
  flags are included in each recipe. Data snapshot commit:
  `86102603bac07d79b94bc35cba5b50346798cc09`.

## Adaptations and reproduction

The importer normalizes pantry identifiers and aliases, deduplicates exact and
high-confidence near-duplicate recipes across sources, selects complete
ingredient/ordered-step records, and retains original measured ingredient rows.
The pantry matching model deliberately counts unique ingredient IDs rather than
quantity. Multiple measured uses of one ingredient are shown in the separate
`measurements` array. English Wikibooks entries preserve their raw original
ingredient lines. Where a measured quantity is missing, the field stays absent.
Where origin is not specified or not confidently mapped from an explicit
cuisine classification, the origin is labeled **Origin unspecified** rather
than counted as a country. The importer excludes additional beverage,
preserving, fermentation, and incomplete procedural records.

Recipes have source-level instructions; they have not been individually
cooked or nutritionally or microbiologically validated by this project.
Use suitable food-safety practices, check allergens, and verify cooking
temperatures and quantities against the linked recipe source. A recipe's
compatibility score is not a guarantee of suitability.

Rebuild with Python 3:

```sh
mkdir -p sources
curl -fL https://theunitools.com/data/unitools-recipes-v1.json -o sources/unitools.json
curl -fL https://huggingface.co/datasets/gossminn/wikibooks-cookbook/resolve/49fb73ea07d2a1380c15197db5589934937457ed/recipes_parsed.mini.json -o sources/wikibooks-en.json
git clone https://github.com/Rippy1911/open-recipe-corpus sources/open-recipe-corpus
git -C sources/open-recipe-corpus checkout 86102603bac07d79b94bc35cba5b50346798cc09
python scripts/import_data.py sources/unitools.json --wikibooks-en sources/wikibooks-en.json --corpus sources/open-recipe-corpus --output dist/data.js
node scripts/pack-data.cjs
```

The exact source SHA-256 checksums are recorded in the generated asset's
`sources` metadata. If an upstream snapshot changes, the checksum will differ.
