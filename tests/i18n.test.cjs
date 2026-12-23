const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LOCALE_NAMES, LOCALE_KEYS, LOCALE_PACKS, DICTIONARIES, resolveLocale, translate, countryLabel, upsideDown, galactic, morse, martianText, TOKEN_VOCABULARY, TOKEN_VOCAB_VERSION, tokenIdText, binaryText, hexText, base64Text, brailleText, orderedLocaleIds, CHINESE_LANGUAGE_IDS, PARODY_NOTICE_IDS, ipaText, matchesLocale } = require('../dist/i18n.js');
const keys = [...new Set([...LOCALE_KEYS.flat(), ...Object.keys(require('../translation/feature-strings.json').en), ...Object.keys(require('../translation/extra-strings.json').en), ...Object.keys(require('../translation/achievement-strings.json').en)])];
test('complete translation keys and placeholders for 120 locales', () => {
  assert.equal(Object.keys(LOCALE_NAMES).length,120);
  const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  for (const [id, name] of Object.entries(LOCALE_NAMES)) {
    assert.ok(name);
    assert.deepEqual(Object.keys(DICTIONARIES[id]).sort(), [...keys].sort());
    LOCALE_PACKS[id].forEach((group,i) => assert.equal(group.split('|').length,LOCALE_KEYS[i].length,id));
    for (const key of keys) {
      assert.ok(DICTIONARIES[id][key].length);
      assert.deepEqual(placeholders(DICTIONARIES[id][key]),placeholders(DICTIONARIES.en[key]),id+': '+key);
    }
  }
});
test('system locale mapping and normalized country label', () => {
  assert.equal(resolveLocale('zh-CN'),'zh-Hans');
  assert.equal(resolveLocale('zh-Hans-x-ciallo'),'zh-Hans-x-ciallo');
  assert.match(translate('zh-Hans-x-ciallo','aboutText'), /Ciallo/);
  assert.equal(resolveLocale('zh-Hans-x-jiahao'),'zh-Hans-x-jiahao');
  assert.equal(resolveLocale('zh-Hans-x-chuuni'),'zh-Hans-x-chuuni');
  assert.equal(resolveLocale('zh-Hans-x-memes'),'zh-Hans-x-memes');
  assert.equal(resolveLocale('zh-Hans-x-maid'),'zh-Hans-x-maid');
  assert.equal(resolveLocale('en-x-maid'),'en-x-maid');
  assert.equal(resolveLocale('ja-x-maid'),'ja-x-maid');
  for(const id of ['zh-Hans-x-nacho','en-x-nacho','ja-x-nacho']) { assert.equal(resolveLocale(id),id); assert.ok(PARODY_NOTICE_IDS.includes(id)); assert.match(LOCALE_NAMES[id],/♡$/); }
  assert.equal(resolveLocale('en-x-memes'),'en-x-memes');
  assert.match(translate('zh-Hans-x-memes','emptyPantry'),/绷不住/);
  assert.match(translate('en-x-memes','emptyPantry'),/Bro/);
  assert.equal(resolveLocale('ja-x-chuuni'),'ja-x-chuuni');
  assert.match(translate('zh-Hans-x-chuuni','emptyPantry'),/封印/);
  assert.match(translate('ja-x-chuuni','emptyPantry'),/封印/);
  assert.match(translate('zh-Hans-x-jiahao','clear'), /羁绊/);
  assert.equal(LOCALE_NAMES['tlh-x-lab'],'tlhIngan Hol');
  assert.equal(LOCALE_NAMES['en-x-upside'],upsideDown('Upside-down English'));
  assert.equal(resolveLocale('tlh-x-lab'),'tlh-x-lab');
  assert.equal(resolveLocale('en-x-upside'),'en-x-upside');
  assert.equal(resolveLocale('lzh-x-classic'),'lzh-x-classic');
  assert.equal(resolveLocale('eo'),'eo');
  assert.equal(resolveLocale('jbo'),'jbo');
  assert.equal(resolveLocale('yue-Hant-HK'),'yue');
  assert.equal(resolveLocale('en-x-lolcat'),'en-x-lolcat');
  assert.equal(resolveLocale('en-x-pirate'),'en-x-pirate');
  assert.equal(resolveLocale('en-x-bard'),'en-x-bard');
  assert.equal(resolveLocale('ang-x-lab'),'ang-x-lab');
  assert.equal(resolveLocale('en-x-anglish'),'en-x-anglish');
  assert.equal(LOCALE_NAMES['en-x-american'],'SUPER AMERICA 🇺🇸');
  assert.equal(LOCALE_NAMES['zh-Hans-x-sino'],'超级中国 🇨🇳');
  assert.equal(resolveLocale('en-x-american'),'en-x-american');
  assert.equal(resolveLocale('zh-Hans-x-sino'),'zh-Hans-x-sino');
  assert.equal(resolveLocale('zh-Hans-x-libai'),'zh-Hans-x-libai');
  assert.equal(resolveLocale('en-x-sga'),'en-x-sga');
  assert.equal(resolveLocale('en-x-emoji'),'en-x-emoji');
  assert.equal(resolveLocale('en-x-morse'),'en-x-morse');
  assert.equal(resolveLocale('zh-Hans-x-mars'),'zh-Hans-x-mars');
  assert.equal(resolveLocale('zh-Hans-x-waste'),'zh-Hans-x-waste');
  assert.equal(morse('SOS'),'... --- ...');
  assert.equal(morse('Morse Code'),LOCALE_NAMES['en-x-morse']);
  assert.equal(martianText('火星文 {n}'),'吙煋攵 {n}');
  assert.equal(galactic('ABC 12 {n}'),'ᔑʖᓵ 12 {n}');
  assert.equal(LOCALE_NAMES['en-x-sga'],galactic('Standard Galactic Alphabet'));
  assert.match(translate('zh-Hans-x-libai','emptyPantry'),/举箸/);
  assert.match(translate('en-x-bard','emptyPantry'),/Alas/);
  assert.match(translate('en-x-pirate','emptyPantry'),/Arrr/);
  assert.equal(translate('en-x-lolcat','done'),'Kthx');
  assert.equal(translate('yue','search'),'搵食材');
  assert.equal(translate('eo','done'),'Farita');
  assert.equal(translate('lzh-x-classic','emptyPantry'),'庖中無食矣。');
  assert.equal(upsideDown('hello 12'),'12 ollǝɥ');
  assert.equal(translate('en-x-upside','items',{n:5}),'sɯǝʇᴉ 5');
  assert.equal(resolveLocale('zh-HK'),'zh-Hant');
  assert.equal(resolveLocale('pt-BR'),'pt');
  assert.equal(resolveLocale('ar-SA'),'ar');
  assert.equal(resolveLocale('en-US'),'en');
  assert.equal(resolveLocale('xx-ZZ'),'en');
  assert.equal(translate('zh-Hans','items',{n:5}),'5 项');
  assert.equal(countryLabel('Japan','ja'),'日本');
});

test('project token vocabulary is fixed and matches the documented indexed table', () => {
  const vocabulary=require('../docs/token-vocabulary.json');
  assert.equal(TOKEN_VOCAB_VERSION,vocabulary.version);
  assert.deepEqual(TOKEN_VOCABULARY,vocabulary.tokens);
  assert.equal(tokenIdText('Token ID'),LOCALE_NAMES['en-x-token']);
  assert.equal(tokenIdText('Pantry'),'['+vocabulary.tokens.indexOf('Pantry')+']');
  assert.equal(binaryText('AI'),'01000001 01001001');
  assert.equal(hexText('AI'),'41 49');
  assert.equal(base64Text('AI'),'QUk=');
  assert.equal(brailleText('braille'),'⠃⠗⠁⠊⠇⠇⠑');
  assert.deepEqual(JSON.parse(translate('en-x-ai','items',{n:5})),{count:5});
});

test('single language ordering and opt-in style notices', () => { const ids=orderedLocaleIds(()=>0); const other=orderedLocaleIds(()=>0.999999); assert.deepEqual([...ids].sort(),Object.keys(LOCALE_NAMES).sort()); assert.deepEqual(ids,other); assert.equal(ids[0],'en'); assert.deepEqual(ids.slice(-2),['zh-Hans','zh-Hant']); assert.deepEqual(other.slice(-2),CHINESE_LANGUAGE_IDS); assert.ok(matchesLocale('en-x-upside','Upside-down English')); assert.ok(matchesLocale('zh-Hant','繁體')); assert.ok(matchesLocale('fr','French')); assert.ok(!matchesLocale('fr','zzzznotalanguage')); assert.ok(PARODY_NOTICE_IDS.includes('en-x-rally')); assert.ok(PARODY_NOTICE_IDS.includes('ja-x-nhk')); assert.ok(PARODY_NOTICE_IDS.includes('en-x-xqc')); assert.match(translate('en-x-xqc','emptyPantry'),/WHAT THE HELL/); });

test('pronunciation options preserve template values and distinguish accent models',()=>{assert.equal(resolveLocale('zh-Latn-x-pinyin'),'zh-Latn-x-pinyin'); assert.equal(resolveLocale('ja-x-kana'),'ja-x-kana'); assert.equal(ipaText('color {n}','uk'),'ˈkʌlə {n}'); assert.equal(ipaText('color {n}','us'),'ˈkʌlər {n}'); assert.equal(translate('ja-x-kana','ingredients'),'しょくざい');});
